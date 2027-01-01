import { isApp, SITE } from "./platform.js";

// ==================== PONTE DAS SALAS ONLINE ====================
// Quando dois aparelhos não conseguem se ligar direto, a partida passa pelo site
// (api/relay.js). RelayConn imita a conexão do PeerJS, e o src/net.js usa as duas igual.
const BASE = (isApp ? SITE : window.location.origin).replace(/^http/, "ws");
// A Vercel fecha a conexão aos 5 minutos: troca por uma nova antes, sem parar o jogo
const RENEW_AFTER = 4 * 60 * 1000;
const OPEN_TIMEOUT = 8000;
const MAX_RETRY_DELAY = 5000;
const KNOCK_EVERY = 1500;
// Guarda os últimos recados para repetir os que se perderem numa queda
const KEEP = 150;
const RESEND_EVERY = 400;
// Internet lenta: pula posições velhas em vez de fazer fila (a próxima já traz tudo)
const CONGESTED = 48 * 1024;
const SKIPPABLE = new Set(["s", "in", "ping"]);

export const randomId = () =>
  [...crypto.getRandomValues(new Uint8Array(24))].map((n) => (n % 36).toString(36)).join("");

// Uma ligação com a ponte, que volta sozinha quando cai
class Line {
  constructor(room, who, token = "") {
    this.url = `${BASE}/api/relay?${new URLSearchParams({ room, who, token })}`;
    this.socket = null;
    this.next = null;
    this.closed = false;
    this.retryDelay = 500;
    // onMessage(de quem, recado) · onReady() · onGone(quem, a sala existe?)
    this.onMessage = this.onReady = this.onGone = () => {};
    this.refresh = () => !document.hidden && this.connect();
    document.addEventListener("visibilitychange", this.refresh);
    window.addEventListener("online", this.refresh);
    this.connect();
  }

  connect() {
    if (this.closed) return;
    clearTimeout(this.timer);
    this.next?.close();
    const socket = new WebSocket(this.url);
    this.next = socket;
    const timeout = setTimeout(() => socket.close(), OPEN_TIMEOUT);

    socket.onmessage = ({ data }) => {
      if (this.closed) return;
      const msg = JSON.parse(data);
      if (msg.ready) {
        clearTimeout(timeout);
        if (this.next !== socket) return socket.close();
        // Só larga a antiga agora, com a nova pronta
        const old = this.socket;
        this.socket = socket;
        this.next = null;
        this.retryDelay = 500;
        old?.close();
        clearTimeout(this.timer);
        this.timer = setTimeout(() => this.connect(), RENEW_AFTER);
        this.onReady();
      } else if (msg.gone) this.onGone(msg.gone, msg.exists);
      else this.onMessage(msg.from, msg.m);
    };
    socket.onclose = () => {
      clearTimeout(timeout);
      if (this.socket === socket) this.socket = null;
      else if (this.next === socket) this.next = null;
      else return;
      if (this.closed || this.next) return;
      clearTimeout(this.timer);
      this.timer = setTimeout(() => this.connect(), this.retryDelay);
      this.retryDelay = Math.min(this.retryDelay * 2, MAX_RETRY_DELAY);
    };
  }

  get congested() {
    return !this.socket || this.socket.bufferedAmount > CONGESTED;
  }

  post(msg) {
    if (this.socket?.readyState === WebSocket.OPEN) this.socket.send(JSON.stringify(msg));
  }

  close(lastWords) {
    if (this.closed) return;
    if (lastWords) this.post(lastWords);
    this.closed = true;
    clearTimeout(this.timer);
    document.removeEventListener("visibilitychange", this.refresh);
    window.removeEventListener("online", this.refresh);
    this.next?.close();
    this.socket?.close();
  }
}

class RelayConn {
  constructor(line, peer) {
    this.line = line;
    this.peer = peer;
    this.open = false;
    this.ended = false;
    this.handlers = {};
    this.sent = []; // [número, recado]
    this.lastSent = 0;
    this.lastHeard = 0;
    this.askedAt = 0;
  }

  on(event, handler) {
    (this.handlers[event] ??= []).push(handler);
  }

  emit(event, data) {
    this.handlers[event]?.forEach((handler) => handler(data));
  }

  post(m) {
    this.line.post({ to: this.peer, m });
  }

  send(msg) {
    if (!this.open || (SKIPPABLE.has(msg.t) && this.line.congested)) return;
    const n = ++this.lastSent;
    this.sent.push([n, msg]);
    if (this.sent.length > KEEP) this.sent.shift();
    this.post({ n, d: msg });
  }

  // Pede de novo o que veio depois do último recado que chegou
  askAgain(force) {
    if (!force && Date.now() - this.askedAt < RESEND_EVERY) return;
    this.askedAt = Date.now();
    this.post({ k: "again", n: this.lastHeard });
  }

  receive(m) {
    if (this.ended) return;
    if (m.k === "opened") this.opened();
    else if (m.k === "close") this.finish();
    else if (m.k === "again") {
      // first: o que faltava antes dele já foi esquecido
      this.sent.filter(([n]) => n > m.n).forEach(([n, d], i) => this.post({ n, d, first: i === 0 }));
    } else if (m.n > this.lastHeard) {
      if (m.n > this.lastHeard + 1 && !m.first) return this.askAgain();
      this.lastHeard = m.n;
      this.emit("data", m.d);
    }
  }

  opened() {
    if (this.open || this.ended) return;
    this.open = true;
    this.emit("open");
  }

  finish() {
    if (this.ended) return;
    this.ended = true;
    this.open = false;
    this.emit("close");
  }

  close() {
    if (this.ended) return;
    this.post({ k: "close" });
    this.finish();
  }
}

// Host: atende quem não conseguiu chegar direto. onConnection recebe cada RelayConn.
export function hostRelay(room, onConnection) {
  const token = randomId();
  const conns = new Map();
  const line = new Line(room, "host", token);
  line.onReady = () => conns.forEach((conn) => conn.askAgain(true));
  line.onMessage = (from, m) => {
    let conn = conns.get(from);
    if (m.k === "open") {
      if (!conn) {
        conn = new RelayConn(line, from);
        conns.set(from, conn);
        conn.on("close", () => conns.delete(from));
        onConnection(conn);
        conn.opened();
      }
      conn.post({ k: "opened" });
    } else if (conn) conn.receive(m);
    // Alguém que já caiu da sala e ainda não sabe
    else if (m.k !== "close") line.post({ to: from, m: { k: "close" } });
  };

  return {
    close() {
      conns.forEach((conn) => conn.close());
      line.close({ end: true });
    },
  };
}

// Quem entra: bate na porta até o host atender ("open").
// onAway: a sala existe, mas quem criou está fora do jogo.
export function joinRelay(room, { onAway }) {
  const line = new Line(room, randomId());
  const conn = new RelayConn(line, "host");
  const knock = () => conn.post({ k: "open" });
  const knocking = setInterval(knock, KNOCK_EVERY);
  line.onReady = () => (conn.open ? conn.askAgain(true) : knock());
  line.onMessage = (_, m) => conn.receive(m);
  line.onGone = (_, exists) => !conn.open && exists && onAway();
  conn.on("open", () => clearInterval(knocking));
  conn.on("close", () => {
    clearInterval(knocking);
    line.close();
  });
  return conn;
}
