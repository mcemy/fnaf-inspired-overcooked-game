import { k, ORANGE, RED, YELLOW, GRAY } from "../engine.js";
import {
  GAME_WIDTH,
  NAME_CHARS,
  NAME_LENGTH,
  STAR_THRESHOLDS,
} from "../config.js";
import { isMobile } from "../device.js";
import { playSfx, startMusic } from "../audio.js";
import { drawFreddy } from "../draw.js";
import {
  addBackdrop,
  addLightFlicker,
  addPanel,
  addLabel,
  addButton,
  addCodeInput,
  createInputGroup,
} from "../ui.js";
import { getPlayerName, setPlayerName, newRunId } from "../ranking.js";
import { joinRoom, normalizeCode, CODE_CHARS, CODE_LENGTH } from "../net.js";
import { enterScene, makeGoOnce } from "./common.js";

const CX = GAME_WIDTH / 2;
const DIM_BUTTON = k.rgb(90, 84, 120);

// Link de convite: ?sala=ABCDE já abre a tela de entrar com o código
let inviteCode = normalizeCode(
  new URLSearchParams(window.location.search).get("sala") ?? "",
);
if (inviteCode) {
  window.history.replaceState(null, "", window.location.pathname);
}

// Solo: pede a conta de 4 letras só na primeira vez (é o nome do ranking).
// Online: o nome é preenchido sempre antes de entrar ou criar a sala.
function goTo(next, args = {}) {
  startMusic();
  if (next === "create") {
    k.go("name", { next: "create" });
  } else if (next === "join") {
    k.go("join", args);
  } else if (!getPlayerName()) {
    k.go("name", { next });
  } else {
    continueTo(next);
  }
}

function continueTo(next) {
  if (next === "solo") {
    playSfx("start");
    k.go("game", { level: 1, totalScore: 0, stars: [], runId: newRunId() });
  } else if (next === "create") {
    k.go("lobby", { create: true });
  } else {
    k.go("menu");
  }
}

export function registerMenuScenes() {
  // ==================== MENU SCENE ====================
  k.scene("menu", ({ notice = "" } = {}) => {
    enterScene({ inGame: false });

    if (inviteCode) {
      const code = inviteCode;
      inviteCode = "";
      goTo("join", { code });
      return;
    }

    addBackdrop({ dim: 0.45 });
    addLightFlicker();

    // Freddy grandão balançando
    k.add([
      k.pos(200, 300),
      k.scale(4.2),
      k.z(5),
      {
        draw() {
          drawFreddy({ bob: Math.sin(k.time() * 2) * 1.5 });
        },
      },
    ]);

    addLabel("FNAF PIZZA KITCHEN", k.vec2(620, 60), { size: 46, color: ORANGE });
    addLabel("🍕 Estilo Overcooked! 🐻", k.vec2(620, 102), { size: 22 });

    addPanel(500, 124, k.vec2(620, 184));
    const instructions = [
      isMobile
        ? "🕹️ Joystick - Mover  ·  ⚡ - Usar estação"
        : "WASD / Setas - Mover  ·  ESPAÇO - Usar estação",
      "Massa → molho → recheio → forno → entrega",
      `${STAR_THRESHOLDS[0]} receitas ⭐  ·  ${STAR_THRESHOLDS[1]} ⭐⭐  ·  ${STAR_THRESHOLDS[2]} ⭐⭐⭐`,
      "Desvie dos animatrônicos! 🤖",
    ];
    instructions.forEach((line, i) => {
      addLabel(line, k.vec2(620, 145 + i * 26), { size: 16 });
    });

    const goOnce = makeGoOnce();
    let busy = false;
    const action = (next) => () => {
      if (busy) return;
      busy = true;
      if (next === "name") goOnce("name", { next: "menu" });
      else if (next === "ranking") goOnce("ranking");
      else goTo(next);
    };

    addButton("JOGAR SOZINHO", k.vec2(620, 290), action("solo"), {
      width: 320,
      height: 54,
      size: 26,
    });
    addButton("CRIAR SALA", k.vec2(510, 354), action("create"), {
      width: 210,
      height: 48,
      size: 20,
      color: k.rgb(214, 128, 20),
    });
    addButton("ENTRAR NA SALA", k.vec2(730, 354), action("join"), {
      width: 210,
      height: 48,
      size: 20,
      color: k.rgb(52, 120, 196),
    });

    const name = getPlayerName();
    addButton("🏆 RANKING", k.vec2(510, 412), action("ranking"), {
      width: 210,
      height: 42,
      size: 18,
      color: DIM_BUTTON,
    });
    addButton(name ? `👤 ${name}  ✏️` : "👤 CRIAR CONTA", k.vec2(730, 412), action("name"), {
      width: 210,
      height: 42,
      size: 18,
      color: DIM_BUTTON,
    });

    if (notice) {
      const label = addLabel(notice, k.vec2(620, 465), { size: 16, color: RED });
      k.wait(6, () => label.destroy());
    } else if (!isMobile) {
      addLabel("ESPAÇO - Jogar sozinho", k.vec2(620, 465), {
        size: 15,
        color: GRAY,
      });
    }

    k.onKeyPress("space", action("solo"));
    k.onKeyPress("enter", action("solo"));
  });

  // ==================== NAME SCENE (conta de 4 letras) ====================
  // Primeira partida solo pede a conta; "criar sala" passa sempre por aqui
  k.scene("name", ({ next = "menu" } = {}) => {
    enterScene({ inGame: false });
    addBackdrop({ dim: 0.55 });
    addPanel(560, 410, k.vec2(CX, 250));

    const creating = next === "create";
    addLabel(creating ? "CRIAR SALA" : "SUA CONTA", k.vec2(CX, 80), {
      size: 34,
      color: ORANGE,
    });
    addLabel(
      creating
        ? "Seu nome aparece em cima do seu Freddy"
        : "Até 4 letras ou números, igual fliperama",
      k.vec2(CX, 116),
      { size: 16, color: GRAY },
    );

    const error = addLabel("", k.vec2(CX, 322), { size: 16, color: RED });
    const back = () => k.go("menu");
    const confirm = (value) => {
      if (!value) {
        error.text = "Escolhe pelo menos 1 letra";
        return;
      }
      setPlayerName(value);
      playSfx("start");
      continueTo(next);
    };

    const input = addCodeInput({
      length: NAME_LENGTH,
      charset: NAME_CHARS,
      initial: getPlayerName(),
      pos: k.vec2(CX, 222),
      onSubmit: confirm,
      onCancel: back,
      onChange: () => (error.text = ""),
    });
    // Com nome salvo, é só confirmar ou começar a digitar por cima
    input.focus(true);

    addButton("VOLTAR", k.vec2(CX - 115, 380), back, {
      width: 200,
      color: DIM_BUTTON,
    });
    addButton(
      creating ? "CRIAR" : "CONFIRMAR",
      k.vec2(CX + 115, 380),
      () => confirm(input.value()),
      { width: 200 },
    );
    addLabel(
      isMobile
        ? "Toque na tela pra abrir o teclado, ou use ▲▼"
        : "Digite no teclado  ·  ENTER - Confirmar  ·  ESC - Voltar",
      k.vec2(CX, 432),
      { size: 14, color: GRAY },
    );
  });

  // ==================== JOIN SCENE (ID da sala + nome) ====================
  k.scene("join", ({ code = "" } = {}) => {
    enterScene({ inGame: false });
    addBackdrop({ dim: 0.55 });
    addPanel(760, 430, k.vec2(CX, 250));

    addLabel("ENTRAR NA SALA", k.vec2(CX, 66), { size: 34, color: ORANGE });
    addLabel("Coloque o ID que o host passou e o seu nome", k.vec2(CX, 102), {
      size: 16,
      color: GRAY,
    });

    const status = addLabel("", k.vec2(CX, 338), { size: 16, color: RED });
    let connecting = false;
    let left = false;
    k.onSceneLeave(() => {
      left = true;
    });

    const back = () => k.go("menu");
    const clearStatus = () => {
      if (!connecting) status.text = "";
    };
    const fail = (message) => {
      playSfx("error");
      status.text = message;
      status.color = RED;
    };

    const connect = () => {
      if (connecting) return;
      const roomCode = codeInput.value();
      const name = nameInput.value();
      if (roomCode.length < CODE_LENGTH) {
        codeInput.focus();
        fail(`O ID da sala tem ${CODE_LENGTH} letras`);
        return;
      }
      if (!name) {
        nameInput.focus();
        fail("Coloca seu nome (até 4 letras)");
        return;
      }

      setPlayerName(name);
      connecting = true;
      codeInput.setEnabled(false);
      nameInput.setEnabled(false);
      status.text = "Conectando...";
      status.color = YELLOW;

      joinRoom(roomCode, { name, mobile: isMobile })
        .then((session) => {
          if (left) {
            session.close();
            return;
          }
          playSfx("start");
          k.go("lobby", { session });
        })
        .catch((err) => {
          if (left) return;
          connecting = false;
          codeInput.setEnabled(true);
          nameInput.setEnabled(true);
          fail(err.message);
        });
    };

    // Lado a lado: primeiro o ID, depois o nome
    const group = createInputGroup();
    const slot = { slotWidth: 56, slotHeight: 66, textSize: 40 };
    const codeInput = addCodeInput({
      ...slot,
      length: CODE_LENGTH,
      charset: CODE_CHARS,
      initial: normalizeCode(code),
      pos: k.vec2(CX - 150, 220),
      label: "ID DA SALA",
      group,
      onSubmit: connect,
      onCancel: back,
      onChange: clearStatus,
      // Terminou o ID: segue direto pro nome
      onComplete: () => nameInput.focus(true),
    });
    const nameInput = addCodeInput({
      ...slot,
      length: NAME_LENGTH,
      charset: NAME_CHARS,
      initial: getPlayerName(),
      pos: k.vec2(CX + 210, 220),
      label: "SEU NOME",
      group,
      onSubmit: connect,
      onCancel: back,
      onChange: clearStatus,
    });

    // Veio pelo link de convite: o ID já está pronto, falta o nome
    if (codeInput.value().length === CODE_LENGTH) nameInput.focus(true);

    addButton("VOLTAR", k.vec2(CX - 115, 396), back, {
      width: 200,
      color: DIM_BUTTON,
    });
    addButton("ENTRAR", k.vec2(CX + 115, 396), connect, { width: 200 });
    addLabel(
      isMobile
        ? "Toque num campo pra abrir o teclado, ou use ▲▼"
        : "Digite no teclado  ·  TAB - Trocar campo  ·  ENTER - Entrar  ·  ESC - Voltar",
      k.vec2(CX, 448),
      { size: 14, color: GRAY },
    );
  });
}
