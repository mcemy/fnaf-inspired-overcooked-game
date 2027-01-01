import Peer from "peerjs";
import {
  MAX_PLAYERS,
  MAX_PLAYERS_MOBILE,
  NAME_CHARS,
  NAME_LENGTH,
} from "./config.js";
import { t } from "./i18n.js";
import { currentSkin, isSkin } from "./shop.js";
import { hostRelay, joinRelay } from "./relay.js";

// ==================== SALAS ONLINE (PeerJS) ====================
// Quem cria a sala é o "host": o jogo roda no navegador dele e os outros se
// conectam direto nele (WebRTC). O servidor público e gratuito do PeerJS só
// apresenta os navegadores um ao outro; a partida não passa por ele. Se a rede não deixa
// os dois se ligarem direto (4G/5G, por exemplo), a partida passa pelo site (src/relay.js).
//
// O código da sala vira o ID do host no PeerJS, com um prefixo para não
// misturar com outros apps que usam o mesmo servidor.
const ID_PREFIX = "fnaf-pizza-kitchen-v1-";
// Sobe quando as mensagens mudarem, para versões diferentes não se misturarem
const PROTOCOL = 6;

// Sem I e O para não confundir com 1 e 0
export const CODE_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ";
export const CODE_LENGTH = 5;

const CONNECT_TIMEOUT = 15000;
// Entrar pode demorar mais: o celular do host some do servidor de salas quando a pessoa
// sai do jogo (para mandar o código, por exemplo) e só volta quando ela volta
const JOIN_TIMEOUT = 35000;
const SEARCH_TIME = 20000;
const SEARCH_RETRY_DELAY = 1000;
// A sala existe, mas quem criou ainda está fora do jogo: espera mais
const AWAY_TIMEOUT = 90000;
// Direto é mais rápido: a ponte só entra se isso demorar
const RELAY_AFTER = 2500;
// Sem resposta nesse tempo, chama de novo (o host podia estar com o jogo congelado)
const ATTEMPT_TIMEOUT = 10000;
// O servidor gratuito às vezes engasga (timeout, queda): tenta de novo antes de mostrar erro
const SERVER_RETRIES = 2;
const RETRY_DELAY = 800;
const RETRYABLE = new Set(["network", "server-error", "socket-error", "socket-closed"]);
const HEARTBEAT_EVERY = 2000;
const HEARTBEAT_TIMEOUT = 10000;
// Na sala de espera dá para sair um pouco do jogo sem cair
const LOBBY_TIMEOUT = 60000;
// Entre duas batidas passou muito mais que o normal: o celular tinha congelado o jogo
const FROZEN_AFTER = HEARTBEAT_EVERY * 3;

// Só para os aparelhos descobrirem o próprio endereço. Os servidores que passavam a partida
// de um para o outro, no padrão do PeerJS, saíram do ar: esse papel é do src/relay.js.
const PEER_OPTIONS = {
  debug: 1,
  config: { iceServers: [{ urls: ["stun:stun.l.google.com:19302", "stun:stun.cloudflare.com:3478"] }] },
};

// Sessão aberta, para avisar os outros quando a página fecha
let current = null;
window.addEventListener("pagehide", () => current?.close());

function randomCode() {
  let code = "";
  for (let i = 0; i < CODE_LENGTH; i++) {
    code += CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)];
  }
  return code;
}

export function normalizeCode(text = "") {
  return [...text.toUpperCase()]
    .filter((c) => CODE_CHARS.includes(c))
    .join("")
    .slice(0, CODE_LENGTH);
}

function cleanName(name = "") {
  const clean = [...String(name).toUpperCase()]
    .filter((c) => NAME_CHARS.includes(c))
    .join("")
    .slice(0, NAME_LENGTH);
  return clean || "????";
}

function friendlyError(err) {
  switch (err?.type) {
    case "peer-unavailable":
      return t("Sala não encontrada. Quem criou está com o jogo aberto?");
    case "browser-incompatible":
      return t("Esse navegador não suporta o modo online.");
    case "network":
    case "server-error":
    case "socket-error":
    case "socket-closed":
      return t("Sem conexão com o servidor de salas. Verifica a internet.");
    case "unavailable-id":
      return t("Não deu pra criar a sala. Tenta de novo.");
    default:
      return t("A conexão falhou. Tenta de novo.");
  }
}

class Session {
  constructor(role, peer) {
    this.role = role;
    this.peer = peer;
    this.code = "";
    this.selfId = peer?.id ?? "";
    this.players = [];
    // Cada cena troca os handlers: { players, message, left, closed }
    this.handlers = {};
    this.inGame = false;
    this.closed = false;
    // Normal ou História, escolhido pelo host: { story, level }
    this.mode = null;
  }

  emit(event, ...args) {
    this.handlers[event]?.(...args);
  }

  // Com alguém no celular a sala vai até 2; só no computador, até 8
  get capacity() {
    return this.players.some((p) => p.mobile) ? MAX_PLAYERS_MOBILE : MAX_PLAYERS;
  }
}

// Chama onFrozen se o jogo ficou congelado desde a última batida: nesse tempo ninguém
// foi ouvido, então não dá para dizer que os outros caíram
function startHeartbeat(onFrozen, beat) {
  let last = Date.now();
  return setInterval(() => {
    const now = Date.now();
    if (now - last > FROZEN_AFTER) onFrozen(now);
    last = now;
    beat(now);
  }, HEARTBEAT_EVERY);
}

const silenceLimit = (s) => (s.inGame ? HEARTBEAT_TIMEOUT : LOBBY_TIMEOUT);

// ==================== HOST ====================
export function createRoom({ name, mobile }) {
  return new Promise((resolve, reject) => {
    let attempts = 0;
    let serverRetries = SERVER_RETRIES;
    let settled = false;
    let pending = null;

    const timer = setTimeout(() => {
      if (settled) return;
      settled = true;
      pending?.destroy();
      reject(new Error(friendlyError({ type: "network" })));
    }, CONNECT_TIMEOUT);

    function attempt() {
      const code = randomCode();
      const peer = new Peer(ID_PREFIX + code, PEER_OPTIONS);
      pending = peer;

      // Só na primeira vez: "open" se repete quando a sala volta ao servidor depois de uma
      // queda, e aí o código abaixo destruiria a sala aberta
      peer.once("open", () => {
        if (settled) {
          peer.destroy();
          return;
        }
        settled = true;
        clearTimeout(timer);
        resolve(startHost(peer, code, { name, mobile }));
      });

      peer.on("error", (err) => {
        if (settled) return;
        peer.destroy();
        // Código já usado por outra sala: sorteia outro
        if (err.type === "unavailable-id" && attempts++ < 4) {
          attempt();
          return;
        }
        if (RETRYABLE.has(err.type) && serverRetries-- > 0) {
          setTimeout(() => !settled && attempt(), RETRY_DELAY);
          return;
        }
        settled = true;
        clearTimeout(timer);
        reject(new Error(friendlyError(err)));
      });
    }

    attempt();
  });
}

function startHost(peer, code, { name, mobile }) {
  const s = new Session("host", peer);
  current = s;
  s.code = code;
  s.players = [
    {
      id: peer.id,
      name: cleanName(name),
      color: 0,
      skin: currentSkin(),
      mobile: !!mobile,
      host: true,
    },
  ];

  // id do jogador -> { conn, lastSeen }
  const conns = new Map();

  s.broadcast = (msg) => {
    conns.forEach(({ conn }) => {
      if (conn.open) conn.send(msg);
    });
  };
  s.sendTo = (id, msg) => {
    const entry = conns.get(id);
    if (entry?.conn.open) entry.conn.send(msg);
  };
  s.send = () => {};

  function publishPlayers() {
    s.broadcast({ t: "players", players: s.players });
    s.emit("players", s.players);
  }

  function changeSkin(id, skin) {
    const player = s.players.find((p) => p.id === id);
    if (!player || !isSkin(skin) || player.skin === skin) return;
    player.skin = skin;
    publishPlayers();
  }
  // Trocou de skin na loja sem sair da sala
  s.updateSkin = () => changeSkin(peer.id, currentSkin());

  function drop(id) {
    const entry = conns.get(id);
    if (!entry) return;
    conns.delete(id);
    entry.conn.close();
    s.players = s.players.filter((p) => p.id !== id);
    s.emit("left", id);
    publishPlayers();
  }

  // O motivo vai sem traduzir: quem recebe mostra no próprio idioma
  function refuse(conn, reason) {
    conn.send({ t: "reject", reason });
    setTimeout(() => conn.close(), 400);
  }

  function admit(conn, hello) {
    const count = s.players.length;
    if (hello.v !== PROTOCOL) {
      return refuse(conn, "Versão diferente do jogo. Recarrega a página.");
    }
    if (s.inGame) {
      return refuse(conn, "A partida já começou. Espera voltarem pra sala.");
    }
    if (hello.mobile && count >= MAX_PLAYERS_MOBILE) {
      return refuse(conn, "No celular o online é de até 2 pessoas.");
    }
    if (count >= s.capacity) {
      return refuse(
        conn,
        s.capacity === MAX_PLAYERS_MOBILE
          ? "Sala cheia: tem gente no celular, então o limite é 2."
          : "Sala cheia ({max} jogadores).",
      );
    }

    const used = new Set(s.players.map((p) => p.color));
    let color = 0;
    while (used.has(color)) color++;

    s.players.push({
      id: conn.peer,
      name: cleanName(hello.name),
      color,
      skin: isSkin(hello.skin) ? hello.skin : "classic",
      mobile: !!hello.mobile,
      host: false,
    });
    conns.set(conn.peer, { conn, lastSeen: Date.now() });
    conn.send({ t: "welcome", code, selfId: conn.peer, players: s.players, mode: s.mode });
    publishPlayers();
  }

  // Chegou direto ou pela ponte: daqui em diante é igual
  const attend = (conn) => {
    conn.on("data", (msg) => {
      if (!msg || typeof msg !== "object") return;
      const entry = conns.get(conn.peer);
      if (!entry) {
        if (msg.t === "hello") admit(conn, msg);
        return;
      }
      entry.lastSeen = Date.now();
      if (msg.t === "skin") changeSkin(conn.peer, msg.skin);
      else if (msg.t !== "ping") s.emit("message", msg, conn.peer);
    });
    conn.on("close", () => drop(conn.peer));
    conn.on("error", () => drop(conn.peer));
  };
  peer.on("connection", attend);
  const relay = hostRelay(code, attend);

  // Cair do servidor de salas não derruba quem já entrou, só impede gente nova:
  // tenta voltar sozinho
  const reconnect = () => {
    if (!s.closed && !peer.destroyed && peer.disconnected) peer.reconnect();
  };
  peer.on("disconnected", () => setTimeout(reconnect, 1500));

  // Ao voltar para o jogo ou trocar de rede, a conexão com o servidor pode ter morrido sem
  // o navegador avisar, e a sala não seria encontrada: abre outra, com o mesmo código.
  // Quem já está na sala não é afetado.
  const refresh = () => {
    if (document.hidden || s.closed || peer.destroyed) return;
    peer.disconnect();
    reconnect();
  };
  document.addEventListener("visibilitychange", refresh);
  window.addEventListener("online", refresh);
  peer.on("error", (err) => console.warn("[sala]", err.type, err));

  s.heartbeat = startHeartbeat(
    (now) => conns.forEach((entry) => (entry.lastSeen = now)),
    (now) => {
      conns.forEach((entry, id) => {
        if (now - entry.lastSeen > silenceLimit(s)) drop(id);
      });
      s.broadcast({ t: "ping" });
    },
  );

  s.close = () => {
    if (s.closed) return;
    s.closed = true;
    clearInterval(s.heartbeat);
    document.removeEventListener("visibilitychange", refresh);
    window.removeEventListener("online", refresh);
    conns.forEach(({ conn }) => conn.close());
    conns.clear();
    relay.close();
    peer.destroy();
    if (current === s) current = null;
  };

  return s;
}

// ==================== CLIENTE ====================
// Tenta direto e, se demorar, também pela ponte: vale a que abrir primeiro.
// onAway: a sala existe, mas quem criou está fora do jogo
export function joinRoom(code, { name, mobile, onAway = () => {} }) {
  return new Promise((resolve, reject) => {
    let peer = null;
    let relay = null;
    let chosen = null;
    let settled = false;
    let session = null;
    let away = false;
    let serverRetries = SERVER_RETRIES;
    let searchUntil = Date.now() + SEARCH_TIME;

    function finish() {
      settled = true;
      clearTimeout(timer);
      clearTimeout(relayTimer);
    }

    function fail(message) {
      if (settled) return;
      finish();
      peer?.destroy();
      relay?.close();
      reject(new Error(message));
    }

    const timeUp = () =>
      fail(
        t(
          away
            ? "Quem criou a sala saiu do jogo. Pede pra abrir o jogo de novo."
            : "A sala não respondeu. Confere o código e tenta de novo.",
        ),
      );
    let timer = setTimeout(timeUp, JOIN_TIMEOUT);

    const relayTimer = setTimeout(() => {
      relay = joinRelay(code, {
        onAway() {
          if (away || settled) return;
          away = true;
          searchUntil = Date.now() + AWAY_TIMEOUT;
          clearTimeout(timer);
          timer = setTimeout(timeUp, AWAY_TIMEOUT);
          onAway();
        },
      });
      // Se a ponte fechar antes de entrar, a ligação direta continua tentando
      use(relay, null, () => {});
    }, RELAY_AFTER);

    // owner: o Peer dono da ligação direta (a ponte não tem)
    function use(conn, owner, onLost) {
      conn.on("open", () => {
        if (settled || chosen) {
          conn.close();
          return;
        }
        chosen = conn;
        conn.send({
          t: "hello",
          name: cleanName(name),
          skin: currentSkin(),
          mobile: !!mobile,
          v: PROTOCOL,
        });
      });

      conn.on("data", (msg) => {
        if (!msg || typeof msg !== "object" || conn !== chosen) return;
        if (session) {
          session.receive(msg);
        } else if (msg.t === "welcome") {
          if (settled) return;
          finish();
          if (owner) relay?.close();
          else peer?.destroy();
          session = startClient(owner, conn, code, msg);
          resolve(session);
        } else if (msg.t === "reject") {
          fail(t(msg.reason, { max: MAX_PLAYERS }));
        }
      });

      const lost = () => {
        if (session) {
          if (conn === chosen) session.lost(t("O host encerrou a sala."));
          return;
        }
        if (conn === chosen) chosen = null;
        if (!settled) onLost();
      };
      conn.on("close", lost);
      conn.on("error", lost);
    }

    function searchAgain(oldPeer) {
      if (Date.now() >= searchUntil) return false;
      peer = null;
      oldPeer.destroy();
      setTimeout(() => !settled && attempt(), SEARCH_RETRY_DELAY);
      return true;
    }

    function attempt() {
      const attemptPeer = new Peer(PEER_OPTIONS);
      peer = attemptPeer;

      attemptPeer.on("error", (err) => {
        if (settled) {
          console.warn("[sala]", err.type, err);
          return;
        }
        // A ponte já abriu, ou esta tentativa foi trocada por outra
        if (attemptPeer !== peer || chosen) return;
        if (RETRYABLE.has(err.type) && serverRetries-- > 0) {
          attemptPeer.destroy();
          setTimeout(() => !settled && attempt(), RETRY_DELAY);
          return;
        }
        // O host pode estar voltando para o jogo: procura mais um pouco
        if (err.type === "peer-unavailable") {
          if (!searchAgain(attemptPeer)) fail(friendlyError(err));
          return;
        }
        // Sem o servidor de salas ainda dá para entrar pela ponte, até o tempo acabar
        console.warn("[sala] sem ligação direta:", err.type);
      });

      attemptPeer.on("open", () => {
        const conn = attemptPeer.connect(ID_PREFIX + code, {
          reliable: true,
          serialization: "json",
        });
        const again = () => {
          if (!settled && !chosen && attemptPeer === peer) searchAgain(attemptPeer);
        };
        setTimeout(again, ATTEMPT_TIMEOUT);
        use(conn, attemptPeer, again);
      });
    }

    attempt();
  });
}

function startClient(peer, conn, code, welcome) {
  const s = new Session("client", peer);
  current = s;
  s.code = code;
  s.selfId = welcome.selfId;
  s.players = welcome.players;
  // Normal ou História: quem escolhe é o host ({ story, level })
  s.mode = welcome.mode ?? null;

  let lastSeen = Date.now();

  s.send = (msg) => {
    if (conn.open) conn.send(msg);
  };
  s.broadcast = () => {};
  s.sendTo = () => {};
  s.updateSkin = () => s.send({ t: "skin", skin: currentSkin() });

  s.receive = (msg) => {
    lastSeen = Date.now();
    if (msg.t === "ping") return;
    if (msg.t === "players") {
      s.players = msg.players;
      s.emit("players", s.players);
      return;
    }
    if (msg.t === "mode") {
      s.mode = msg.mode;
      return;
    }
    // Na partida, quem some cai mais rápido do que na sala de espera
    if (msg.t === "start" || msg.t === "go") s.inGame = true;
    else if (msg.t === "lobby") s.inGame = false;
    s.emit("message", msg);
  };

  s.lost = (reason) => {
    if (s.closed) return;
    s.close();
    s.emit("closed", reason);
  };

  s.heartbeat = startHeartbeat(
    (now) => (lastSeen = now),
    (now) => {
      if (now - lastSeen > silenceLimit(s)) s.lost(t("Perdemos a conexão com a sala."));
      else s.send({ t: "ping" });
    },
  );

  s.close = () => {
    if (s.closed) return;
    s.closed = true;
    clearInterval(s.heartbeat);
    conn.close();
    // Pela ponte não tem Peer
    peer?.destroy();
    if (current === s) current = null;
  };

  return s;
}
