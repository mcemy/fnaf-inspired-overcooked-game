import { k, YELLOW, drawText } from "../engine.js";
import { STAR_THRESHOLDS } from "../config.js";
import { ICON } from "../icons.js";
import { openScreen } from "../crt.js";
import {
  mobileInput,
  setMobileControlsVisible,
  setFocusHandlers,
} from "../device.js";
import { addSoundButton, setTypingActive } from "../ui.js";
import { startNav } from "../nav.js";
import { refreshTheme } from "../themes.js";
import { coins } from "../shop.js";
import { CUTSCENES, scenesBefore } from "../story.js";

// ==================== SHARED SCENE HELPERS ====================
// Moedas da pessoa, no canto do painel da loja e da escolha de nível
export function addCoinCounter() {
  k.add([
    k.z(11),
    {
      draw() {
        drawText({
          text: `${ICON.coin} ${coins()}`,
          pos: k.vec2(924, 64),
          scale: 2,
          anchor: "right",
          color: YELLOW,
        });
      },
    },
  ]);
}

export function enterScene({ inGame, theme }) {
  mobileInput.action = false;
  refreshTheme(theme);
  setFocusHandlers(null);
  setTypingActive(false);
  startNav({ inGame });
  setMobileControlsVisible(inGame);
  k.setCursor("default");
  addSoundButton();
  openScreen();
  // Abriu e está rodando: os apps confirmam a versão baixada (GameUpdate.java e update.cjs)
  k.wait(1, () => (window.gameReady = true));
}

export function starsFor(recipes, thresholds = STAR_THRESHOLDS) {
  return thresholds.filter((needed) => recipes >= needed).length;
}

export function starRow(count) {
  return ICON.star.repeat(count) + ICON.starEmpty.repeat(STAR_THRESHOLDS.length - count);
}

// Evita trocar de cena duas vezes (clique e tecla ao mesmo tempo)
export function makeGoOnce() {
  let going = false;
  return (scene, args) => {
    if (going) return;
    going = true;
    k.go(scene, args);
  };
}

// Quem não é host segue o host de uma cena para outra.
// Se a sala cair, todo mundo volta para o menu com o aviso.
export function bindSession(session, handlers = {}) {
  if (!session) return;
  session.handlers = {
    ...handlers,
    message(msg, from) {
      if (session.role === "client") {
        if (msg.t === "start") {
          k.go("game", { ...msg, session });
          return;
        }
        if (msg.t === "go") {
          k.go(msg.scene, { ...msg.data, session });
          return;
        }
        if (msg.t === "lobby") {
          k.go("lobby", { session });
          return;
        }
      }
      handlers.message?.(msg, from);
    },
    closed(reason) {
      handlers.closed?.(reason);
      k.go("menu", { notice: reason });
    },
  };
}

// Host: começa um nível para todo mundo da sala
export function startLevelForAll(session, data) {
  const args = { ...data, roster: session.players };
  session.inGame = true;
  session.broadcast({ t: "start", ...args });
  k.go("game", { ...args, session });
}

// Começa um nível. Na História, as cutscenes dele entram antes (src/scenes/cutscene.js).
// Online, só o host chama, e a sala inteira vai junto. again: é o mesmo nível de novo
// (tentar de novo, repetir), e aí a cena não se repete.
export function playLevel(data, session = null, goTo = k.go) {
  const { again, ...level } = data;
  const ids = level.story && !again ? scenesBefore(level.level) : [];
  if (!ids.length) {
    if (session) startLevelForAll(session, level);
    else goTo("game", level);
    return;
  }
  // A chegada do animatrônico já apresentou ele: o nível não repete o aviso de texto
  const arrived = ids.some((id) => CUTSCENES[id].arrival);
  playScenes(ids, { scene: "game", data: { ...level, arrived } }, session, goTo);
}

// Toca as cutscenes e segue para next ({ scene, data }). Online, só o host chama.
export function playScenes(ids, next, session = null, goTo = k.go) {
  const args = { ids, next };
  if (session) {
    session.inGame = true;
    session.broadcast({ t: "go", scene: "cutscene", data: args });
    k.go("cutscene", { ...args, session });
  } else {
    goTo("cutscene", args);
  }
}

// Host: leva todo mundo de volta para a sala
export function backToLobby(session) {
  session.inGame = false;
  session.broadcast({ t: "lobby" });
  k.go("lobby", { session });
}

export function leaveRoom(session, notice) {
  session?.close();
  k.go("menu", notice ? { notice } : {});
}
