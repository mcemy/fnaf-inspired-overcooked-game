import {
  k,
  C,
  PX,
  WHITE,
  ORANGE,
  RED,
  YELLOW,
  GRAY,
  playerColor,
  drawText,
  drawSpriteAt,
  frameAt,
} from "../engine.js";
import { ICON } from "../icons.js";
import { t } from "../i18n.js";
import { GAME_WIDTH, MAX_PLAYERS, MAX_PLAYERS_MOBILE } from "../config.js";
import { isMobile } from "../device.js";
import { playSfx, playMusic } from "../audio.js";
import { drawBox, drawFreddyHead } from "../draw.js";
import {
  addBackdrop,
  addLightFlicker,
  addPanel,
  addLabel,
  addButton,
  showFeedback,
} from "../ui.js";
import { onBack, onConfirm } from "../nav.js";
import { siteUrl } from "../platform.js";
import { getPlayerName, newRunId } from "../ranking.js";
import { createRoom } from "../net.js";
import { encode } from "uqr";
import { Pix } from "../pixel.js";
import { PIX, load } from "../sprites.js";
import { storyLevel } from "../story.js";
import {
  enterScene,
  bindSession,
  playLevel,
  leaveRoom,
} from "./common.js";

const CX = GAME_WIDTH / 2;
// Na sala aberta, o QR fica na coluna da esquerda e o resto um pouco para a direita
const MID = 636;
const QR = { x: 144, y: 224 };

// QR code do link de convite, em pixels da paleta (1 módulo = by pixels)
function qrSprite(code, link) {
  const name = `qr-${code}`;
  if (!PIX[name]) {
    const { data, size } = encode(link, { ecc: "M", border: 2 });
    const by = Math.max(2, Math.floor(100 / size));
    const p = new Pix(size * by, size * by);
    for (let y = 0; y < p.height; y++) {
      for (let x = 0; x < p.width; x++) p.px(x, y, data[Math.floor(y / by)][Math.floor(x / by)] ? "k" : "w");
    }
    load(name, p);
  }
  return name;
}

export function registerLobbyScene() {
  // ==================== LOBBY SCENE (sala de espera) ====================
  // story: quem cria a sala escolheu a História (src/scenes/mode.js)
  k.scene("lobby", ({ session = null, create = false, story = false } = {}) => {
    enterScene({ inGame: false });
    playMusic("menu");
    addBackdrop();
    addLightFlicker();

    if (session) {
      showRoom(session);
    } else if (create) {
      createNewRoom(story);
    } else {
      k.go("menu");
    }
  });
}

function createNewRoom(story) {
  addPanel(500, 220, k.vec2(CX, 250));
  addLabel(t("CRIAR SALA"), k.vec2(CX, 180), { scale: 2, color: ORANGE });
  const status = addLabel(t("Criando sala..."), k.vec2(CX, 236), {
    color: YELLOW,
  });
  addButton(t("VOLTAR"), k.vec2(CX, 305), () => k.go("menu"), {
    width: 200,
    tone: "dim",
  });
  onBack(() => k.go("menu"));

  let left = false;
  k.onSceneLeave(() => {
    left = true;
  });

  createRoom({ name: getPlayerName(), mobile: isMobile })
    .then((session) => {
      if (left) {
        session.close();
        return;
      }
      session.mode = { story, level: 1 };
      k.go("lobby", { session });
    })
    .catch((err) => {
      if (left) return;
      playSfx("error");
      status.text = err.message;
      status.color = RED;
    });
}

function showRoom(session) {
  const isHost = session.role === "host";
  session.inGame = false;
  // O modo é do host. A história pode ter andado desde a última vez na sala.
  if (isHost) {
    const story = session.mode?.story ?? false;
    session.mode = { story, level: story ? storyLevel("crew") : 1 };
    session.broadcast({ t: "mode", mode: session.mode });
  }
  const modeText = () =>
    session.mode?.story ? t("HISTÓRIA · NÍVEL {n}", { n: session.mode.level }) : "NORMAL";

  let knownPlayers = session.players.length;
  bindSession(session, {
    players(list) {
      if (list.length > knownPlayers) playSfx("interaction");
      knownPlayers = list.length;
    },
  });

  addLabel(t("SALA ONLINE"), k.vec2(MID, 40), { scale: 2, color: ORANGE, outline: true });

  // Código grandão para passar para os amigos
  k.add([
    k.z(11),
    {
      draw() {
        drawText({ text: t("ID DA SALA"), pos: k.vec2(MID, 74), color: GRAY, outline: true });
        drawText({
          text: session.code.split("").join(" "),
          pos: k.vec2(MID, 114),
          scale: 4,
          color: YELLOW,
          outline: true,
        });
      },
    },
  ]);

  // No app, o convite abre o jogo no site
  const link = siteUrl(`/?sala=${session.code}`);
  const copyText = t("{clipboard} COPIAR LINK DE CONVITE");
  const copyButton = addButton(
    copyText,
    k.vec2(MID, 170),
    () => {
      // Sem HTTPS o navegador não deixa copiar: aí mostra o link na tela
      const copy = navigator.clipboard
        ? navigator.clipboard.writeText(link)
        : Promise.reject(new Error("sem clipboard"));
      copy
        .then(() => {
          copyButton.label.text = t("{check} LINK COPIADO!");
          k.wait(2, () => (copyButton.label.text = copyText));
        })
        .catch(() => {
          showFeedback(link, k.vec2(MID, 198), { duration: 4, rise: false });
        });
    },
    { width: 320, height: 36, tone: "dim" },
  );

  // Na TV, copiar o link quase não ajuda: quem está no sofá entra pelo QR, com o celular
  const qr = qrSprite(session.code, link);
  k.add([
    k.z(11),
    {
      draw() {
        const size = PIX[qr][0].width * PX;
        drawBox(QR.x, QR.y, size + 16, size + 16, { fill: WHITE, border: ORANGE, shadow: 6 });
        drawSpriteAt(qr, QR.x - size / 2, QR.y - size / 2);
        drawText({ text: t("ENTRE PELO CELULAR"), pos: k.vec2(QR.x, 352), color: YELLOW, outline: true });
        drawText({ text: t("aponte a câmera aqui"), pos: k.vec2(QR.x, 376), color: YELLOW, outline: true });
      },
    },
  ]);

  // Lista de jogadores: 2 colunas de 4
  const SLOT_W = 328;
  const SLOT_H = 48;
  const slotPos = (i) =>
    k.vec2(MID + (i % 2 === 0 ? -170 : 170), 228 + Math.floor(i / 2) * 52);

  k.add([
    k.z(11),
    {
      draw() {
        const capacity = session.capacity;
        for (let i = 0; i < MAX_PLAYERS; i++) {
          const pos = slotPos(i);
          const player = session.players[i];
          const open = i < capacity;
          const accent = player ? playerColor(player.color) : null;

          drawBox(pos.x, pos.y, SLOT_W, SLOT_H, {
            fill: player ? C.dusk : C.night,
            border: accent ?? (open ? C.haze : C.dusk),
            line: player ? 4 : 2,
          });

          if (!player) {
            const dots = ".".repeat(1 + frameAt(2, 3, i));
            drawText({
              text: open ? t("esperando") + dots : "—",
              pos,
              color: open ? C.haze : C.plum,
            });
            continue;
          }

          drawFreddyHead({ skin: player.skin, hat: player.color, x: pos.x - SLOT_W / 2 + 38, y: pos.y, offset: i });
          drawText({
            text: player.name,
            pos: pos.add(-SLOT_W / 2 + 74, 0),
            scale: 2,
            anchor: "left",
            color: WHITE,
          });

          const tags = [];
          if (player.id === session.selfId) tags.push(t("VOCÊ"));
          if (player.host) tags.push("HOST");
          if (player.mobile) tags.push(ICON.phone);
          drawText({
            text: tags.join("  "),
            pos: pos.add(SLOT_W / 2 - 14, 0),
            anchor: "right",
            color: accent ?? GRAY,
          });
        }

        const count = session.players.length;
        const mobileLimit = capacity === MAX_PLAYERS_MOBILE;
        if (!isHost && frameAt(2, 3) === 0) return;
        drawText({
          text: isHost
            ? t(
                mobileLimit
                  ? "{n}/{max} jogadores · {phone} com celular na sala o limite é 2"
                  : "{n}/{max} jogadores · {mode}",
                { n: count, max: capacity, mode: modeText() },
              )
            : `${t("Esperando o host começar...")} · ${modeText()}`,
          pos: k.vec2(MID, 426),
          color: isHost ? GRAY : YELLOW,
          outline: true,
        });
      },
    },
  ]);

  const leave = () => leaveRoom(session);
  // Dá para comprar sem sair da sala
  const shop = () => k.go("shop", { session, back: "lobby" });
  const addShop = (x) =>
    addButton(t("{cart} LOJA"), k.vec2(x, 466), shop, { width: 160, height: 44, tone: "blue" });

  if (!isHost) {
    addButton(t("SAIR DA SALA"), k.vec2(MID - 88, 466), leave, {
      width: 220,
      height: 44,
      tone: "dim",
    });
    addShop(MID + 112);
    onBack(leave);
    return;
  }

  const start = () => {
    if (session.players.length < 2) {
      playSfx("error");
      showFeedback(t("Chama pelo menos mais 1 pessoa! {players}"), k.vec2(MID, 400), {
        color: "ORANGE",
        rise: false,
        duration: 1.6,
      });
      return;
    }
    playSfx("start");
    const { story, level } = session.mode ?? {};
    // No Normal, o host escolhe o nível entre os que já abriu jogando sozinho
    if (!story) {
      k.go("levels", { session });
      return;
    }
    playLevel({ level, totalScore: 0, stars: [], runId: newRunId(), story: true }, session);
  };

  addShop(MID);
  addButton(t("ENCERRAR"), k.vec2(MID - 190, 466), leave, {
    width: 200,
    height: 44,
    tone: "dim",
  });
  const startButton = addButton(t("INICIAR"), k.vec2(MID + 190, 466), start, {
    width: 200,
    height: 44,
    first: true,
  });
  // Apagado até ter pelo menos 2 pessoas
  startButton.onUpdate(() => {
    startButton.tone = session.players.length < 2 ? "dim" : "green";
  });

  onConfirm(start);
  onBack(leave);
}
