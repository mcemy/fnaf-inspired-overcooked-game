import {
  k,
  WHITE,
  BLACK,
  ORANGE,
  GREEN,
  RED,
  YELLOW,
  GRAY,
  fontFor,
  playerColor,
} from "../engine.js";
import { GAME_WIDTH, MAX_PLAYERS, MAX_PLAYERS_MOBILE } from "../config.js";
import { isMobile } from "../device.js";
import { playSfx } from "../audio.js";
import { drawFreddyAt } from "../draw.js";
import {
  addBackdrop,
  addLightFlicker,
  addPanel,
  addLabel,
  addButton,
  showFeedback,
} from "../ui.js";
import { getPlayerName, newRunId } from "../ranking.js";
import { createRoom } from "../net.js";
import {
  enterScene,
  bindSession,
  startLevelForAll,
  leaveRoom,
} from "./common.js";

const CX = GAME_WIDTH / 2;
const DIM_BUTTON = k.rgb(90, 84, 120);

export function registerLobbyScene() {
  // ==================== LOBBY SCENE (sala de espera) ====================
  k.scene("lobby", ({ session = null, create = false } = {}) => {
    enterScene({ inGame: false });
    addBackdrop({ dim: 0.55 });
    addLightFlicker();

    if (session) {
      showRoom(session);
    } else if (create) {
      createNewRoom();
    } else {
      k.go("menu");
    }
  });
}

function createNewRoom() {
  addPanel(500, 220, k.vec2(CX, 250));
  addLabel("CRIAR SALA", k.vec2(CX, 180), { size: 30, color: ORANGE });
  const status = addLabel("Criando sala...", k.vec2(CX, 236), {
    size: 20,
    color: YELLOW,
  });
  addButton("VOLTAR", k.vec2(CX, 305), () => k.go("menu"), {
    width: 200,
    color: DIM_BUTTON,
  });
  k.onKeyPress("escape", () => k.go("menu"));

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

  let knownPlayers = session.players.length;
  bindSession(session, {
    players(list) {
      if (list.length > knownPlayers) playSfx("interaction");
      knownPlayers = list.length;
    },
  });

  addLabel("SALA ONLINE", k.vec2(CX, 44), { size: 30, color: ORANGE });

  // Código grandão para passar para os amigos
  k.add([
    k.z(11),
    {
      draw() {
        k.drawText({
          text: "ID DA SALA",
          pos: k.vec2(CX, 80),
          size: 14,
          anchor: "center",
          color: GRAY,
        });
        k.drawText({
          text: session.code.split("").join(" "),
          pos: k.vec2(CX, 118),
          size: 52,
          font: "pixel",
          anchor: "center",
          color: YELLOW,
        });
      },
    },
  ]);

  const link = `${window.location.origin}${window.location.pathname}?sala=${session.code}`;
  const copyButton = addButton(
    "📋 COPIAR LINK DE CONVITE",
    k.vec2(CX, 166),
    () => {
      // Sem HTTPS o navegador não deixa copiar: aí mostra o link na tela
      const copy = navigator.clipboard
        ? navigator.clipboard.writeText(link)
        : Promise.reject(new Error("sem clipboard"));
      copy
        .then(() => {
          copyButton.label.text = "✓ LINK COPIADO!";
          k.wait(2, () => (copyButton.label.text = "📋 COPIAR LINK DE CONVITE"));
        })
        .catch(() => {
          showFeedback(link, k.vec2(CX, 196), { size: 14, duration: 4, rise: false });
        });
    },
    { width: 300, height: 34, size: 16, color: DIM_BUTTON },
  );

  // Lista de jogadores: 2 colunas de 4
  const SLOT_W = 330;
  const SLOT_H = 44;
  const slotPos = (i) =>
    k.vec2(CX + (i % 2 === 0 ? -175 : 175), 222 + Math.floor(i / 2) * 52);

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

          k.drawRect({
            pos,
            width: SLOT_W,
            height: SLOT_H,
            radius: 10,
            anchor: "center",
            color: player ? k.rgb(36, 30, 52) : BLACK,
            opacity: player ? 0.95 : open ? 0.35 : 0.15,
            outline: {
              width: player ? 3 : 1,
              color: accent ?? k.rgb(70, 64, 92),
            },
          });

          if (!player) {
            k.drawText({
              text: open ? "esperando..." : "—",
              pos,
              size: 15,
              anchor: "center",
              color: GRAY,
              opacity: open ? 0.5 + Math.sin(k.time() * 3 + i) * 0.2 : 0.25,
            });
            continue;
          }

          drawFreddyAt(pos.add(-SLOT_W / 2 + 26, 4), 0.55, {
            accent,
            bob: Math.sin(k.time() * 3 + i) * 1,
          });
          k.drawText({
            text: player.name,
            pos: pos.add(-SLOT_W / 2 + 52, 1),
            size: 24,
            font: fontFor(24),
            anchor: "left",
            color: WHITE,
          });

          const tags = [];
          // Minúsculo: o Kaplay corta o acento de letras maiúsculas como Ê
          if (player.id === session.selfId) tags.push("você");
          if (player.host) tags.push("HOST");
          if (player.mobile) tags.push("📱");
          k.drawText({
            text: tags.join("  "),
            pos: pos.add(SLOT_W / 2 - 12, 1),
            size: 13,
            anchor: "right",
            color: accent ?? GRAY,
          });
        }

        const count = session.players.length;
        const mobileLimit = capacity === MAX_PLAYERS_MOBILE;
        k.drawText({
          text: isHost
            ? `${count}/${capacity} jogadores${mobileLimit ? "  ·  📱 com celular na sala o limite é 2" : ""}`
            : "Esperando o host começar...",
          pos: k.vec2(CX, 424),
          size: 16,
          anchor: "center",
          color: isHost ? GRAY : YELLOW,
          opacity: isHost ? 1 : 0.6 + Math.sin(k.time() * 4) * 0.4,
        });
      },
    },
  ]);

  const leave = () => leaveRoom(session);

  if (!isHost) {
    addButton("SAIR DA SALA", k.vec2(CX, 466), leave, {
      width: 240,
      height: 44,
      size: 20,
      color: DIM_BUTTON,
    });
    k.onKeyPress("escape", leave);
    return;
  }

  const start = () => {
    if (session.players.length < 2) {
      playSfx("error");
      showFeedback("Chama pelo menos mais 1 pessoa! 👥", k.vec2(CX, 400), {
        color: "ORANGE",
        size: 18,
        rise: false,
        duration: 1.6,
      });
      return;
    }
    playSfx("start");
    startLevelForAll(session, {
      level: 1,
      totalScore: 0,
      stars: [],
      runId: newRunId(),
    });
  };

  addButton("ENCERRAR", k.vec2(CX - 130, 466), leave, {
    width: 220,
    height: 44,
    size: 20,
    color: DIM_BUTTON,
  });
  const startButton = addButton("INICIAR", k.vec2(CX + 130, 466), start, {
    width: 220,
    height: 44,
    size: 22,
  });
  // Apagado até ter pelo menos 2 pessoas
  startButton.onUpdate(() => {
    startButton.color = session.players.length < 2 ? DIM_BUTTON : GREEN;
  });

  k.onKeyPress("enter", start);
  k.onKeyPress("escape", leave);
}
