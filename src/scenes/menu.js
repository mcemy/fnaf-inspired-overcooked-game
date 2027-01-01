import { k, C, PX, ORANGE, RED, YELLOW, GRAY, drawText, drawSpriteAt, frameAt } from "../engine.js";
import {
  GAME_WIDTH,
  NAME_CHARS,
  NAME_LENGTH,
} from "../config.js";
import { isMobile, isTV } from "../device.js";
import { usingPad } from "../gamepad.js";
import { playSfx, playMusic } from "../audio.js";
import { ICON } from "../icons.js";
import { t } from "../i18n.js";
import { STAGE, LIDS, NOSE } from "../sprites.js";
import { setSetting, isCalm } from "../settings.js";
import { desktop } from "../platform.js";
import {
  addBackdrop,
  addLightFlicker,
  addPanel,
  addLabel,
  addButton,
  addCornerButton,
  addCodeInput,
  createInputGroup,
  openOptions,
  addKeyHint,
  padTypingHint,
} from "../ui.js";
import { isModalOpen, onBack, onConfirm } from "../nav.js";
import { dressedFreddy } from "../costumes.js";
import { addMenuSecrets, SECRET_NAME, nameScare, RIFF_NAME, riffPasses, noseSound, addKonami } from "../secrets.js";
import { partyDone, partyReady, finishParty } from "../finale.js";
import { addWindowWatcher, addComeBack } from "../eggs.js";
import { isFriday13 } from "../dates.js";
import { getPlayerName, setPlayerName, newRunId } from "../ranking.js";
import { joinRoom, normalizeCode, CODE_CHARS, CODE_LENGTH } from "../net.js";
import { enterScene, makeGoOnce } from "./common.js";

const CX = GAME_WIDTH / 2;

// "Mesma tela" é para jogar na sala, em volta da TV. O app de PC também tem: ligado na
// TV por HDMI, ele não tem como saber que aquela tela é uma TV.
const HAS_SAME_SCREEN = isTV || desktop !== null;

// Link de convite: ?sala=ABCDE já abre a tela de entrar com o código
// Quem chegou por um convite vai direto para a sala (main.js não mostra a tela da chuva)
export const hasInvite = () => !!inviteCode;
let inviteCode = normalizeCode(
  new URLSearchParams(window.location.search).get("sala") ?? "",
);
if (inviteCode) {
  window.history.replaceState(null, "", window.location.pathname);
}

// Jogar sozinho e criar sala passam pela tela do nome (vai pro ranking e pra
// cima do Freddy); entrar na sala pede o nome junto com o ID.
function goTo(next, args = {}) {
  if (next === "join") k.go("join", args);
  else k.go("name", { next });
}

function continueTo(next) {
  // Sozinho e criando sala, a pessoa escolhe entre Normal e História (src/scenes/mode.js)
  if (next === "solo" || next === "create") {
    k.go("mode", { next });
  } else if (next === "endless") {
    k.go("game", { runId: newRunId(), endless: true });
  } else {
    k.go("menu");
  }
}

export function registerMenuScenes() {
  // ==================== MENU SCENE ====================
  k.scene("menu", ({ notice = "", options = false } = {}) => {
    enterScene({ inGame: false });
    playMusic("menu");

    if (inviteCode) {
      const code = inviteCode;
      inviteCode = "";
      goTo("join", { code });
      return;
    }

    // Achou tudo: o final secreto começa aqui (src/finale.js)
    if (partyReady()) {
      finishParty();
      // A Nina vendo TV, o flashback da festa chegando e a festa
      const party = { scene: "cutscene", data: { ids: ["party"], next: { scene: "menu" } } };
      k.go("cutscene", { ids: ["tv"], next: { scene: "flashback", data: { id: 2, party: true, next: party } } });
      return;
    }

    addBackdrop("spotlight");
    // Quem fica parado muito tempo vê uma sombra no canto (src/eggs.js)
    addWindowWatcher();
    addComeBack();
    addLightFlicker(undefined, { often: isFriday13() });
    addFreddy();

    // Letreiro; de vez em quando falha, como neon velho
    const TX = 680;
    const gold = partyDone();
    k.add([
      k.z(11),
      {
        draw() {
          const color = !isCalm() && k.time() % 7 > 6.6 && frameAt(18, 2) === 0 ? C.wood : ORANGE;
          drawText({ text: "FNAF", pos: k.vec2(TX, 92), scale: 4, color, outline: true });
          drawText({ text: "PIZZA KITCHEN", pos: k.vec2(TX, 150), scale: 3, color, outline: true });
          // A estrela dourada de quem levou a pizza até a festa (src/finale.js)
          if (gold) [500, 784].forEach((x) => drawSpriteAt("star-big", x, 48));
        },
      },
    ]);

    const goOnce = makeGoOnce();
    let busy = false;
    const action = (next) => () => {
      if (busy || isModalOpen()) return;
      busy = true;
      if (next === "local") goOnce("mode", { next });
      else if (["ranking", "shop"].includes(next)) goOnce(next);
      else goTo(next);
    };

    addButton(t("JOGAR SOZINHO"), k.vec2(TX, 236), action("solo"), {
      width: 424,
      height: 64,
      scale: 2,
      first: true,
    });
    if (HAS_SAME_SCREEN) {
      addButton(`${ICON.infinity} ${t("INFINITO")}`, k.vec2(TX - 108, 302), action("endless"), {
        width: 208,
        height: 48,
        tone: "red",
      });
      addButton(t("{players} MESMA TELA"), k.vec2(TX + 108, 302), action("local"), {
        width: 208,
        height: 48,
      });
    } else {
      addButton(`${ICON.infinity} ${t("MODO INFINITO")}`, k.vec2(TX, 302), action("endless"), {
        width: 424,
        height: 48,
        tone: "red",
      });
    }
    addButton(t("CRIAR SALA"), k.vec2(TX - 108, 362), action("create"), {
      width: 208,
      height: 48,
      tone: "orange",
    });
    addButton(t("ENTRAR NA SALA"), k.vec2(TX + 108, 362), action("join"), {
      width: 208,
      height: 48,
      tone: "blue",
    });
    addButton(t("{cart} LOJA"), k.vec2(TX - 108, 420), action("shop"), {
      width: 208,
      height: 44,
      tone: "dim",
    });
    addButton(`${ICON.trophy} RANKING`, k.vec2(TX + 108, 420), action("ranking"), {
      width: 208,
      height: 44,
      tone: "dim",
    });
    addCornerButton(ICON.gear, 1, showOptions);
    // Álbum: segredos achados e cenas para ver de novo (src/scenes/album.js)
    addCornerButton(ICON.star, 2, () => !isModalOpen() && goOnce("album"));
    // Em tela cheia o app de PC não tem o X da janela
    if (desktop) addCornerButton(ICON.door, 3, () => desktop.quit());
    if (options) showOptions();

    if (notice) {
      const label = addLabel(notice, k.vec2(TX, 466), { color: RED, outline: true });
      k.wait(6, () => label.destroy());
    }

    onConfirm(action("solo"));
  });

  function showOptions() {
    openOptions({
      // Remonta a tela no outro idioma, com as opções ainda abertas
      onLanguage: () => k.go("menu", { options: true }),
      extra: [
        {
          label: `${ICON.warn}  Tutorial`,
          button: t("VER DE NOVO"),
          onPress: () => {
            setSetting("tutorialDone", false);
            return t("LIGADO");
          },
        },
        {
          label: t("{phone}  Progresso"),
          button: t("LEVAR"),
          onPress: () => k.go("transfer"),
        },
      ],
    });
  }

  // Freddy de corpo inteiro: respira, pisca e acompanha o mouse com os olhos.
  // De vez em quando, por um instante, o olhar muda...
  // Apertar o nariz dele apita, como o do pôster no jogo original.
  function addFreddy() {
    const left = 106;
    const top = 38;
    const look = k.vec2(0);
    let squeeze = 0;
    const secrets = addMenuSecrets({ isBusy: isModalOpen });
    addKonami({ isBusy: isModalOpen });

    const nose = k.add([
      k.rect(NOSE.width * PX, NOSE.height * PX),
      k.pos(left + NOSE.x * PX, top + NOSE.y * PX),
      k.opacity(0),
      k.area(),
    ]);
    nose.onHover(() => !isModalOpen() && k.setCursor("pointer"));
    nose.onHoverEnd(() => k.setCursor("default"));
    nose.onClick(() => {
      if (isModalOpen()) return;
      squeeze = 0.2;
      playSfx(noseSound());
      secrets.honk();
    });

    k.add([
      k.z(5),
      {
        update() {
          squeeze = Math.max(0, squeeze - k.dt());
          // Sem mouse, ele olha para os botões
          const mouse = usingPad() ? k.vec2(680, 260) : k.mousePos();
          const target = mouse.sub(left + 130, top + 124).scale(1 / 60);
          target.x = k.clamp(target.x, -4, 4);
          target.y = k.clamp(target.y, -2, 3);
          const ease = Math.min(1, k.dt() * 10);
          look.x += (target.x - look.x) * ease;
          look.y += (target.y - look.y) * ease;
        },
        draw() {
          if (secrets.isGolden()) {
            secrets.drawGolden(left, top);
            return;
          }
          const breath = frameAt(1.6, 2) * PX;
          const headY = top + breath;
          drawSpriteAt("stage-body", left, top);
          drawSpriteAt(dressedFreddy("stage-face"), left, headY);
          if (squeeze > 0) drawSpriteAt("stage-nose", left + NOSE.x * PX, headY + NOSE.y * PX);

          const time = k.time();
          const blink = squeeze > 0 || time % 4.3 > 4.15;
          const lids = blink ? 1 : time % 13 > 12.75 ? 2 : 0;
          STAGE.eyes.forEach(([x, y]) => {
            drawSpriteAt(
              "stage-iris",
              left + (x + 5 + Math.round(look.x)) * PX,
              headY + (y + 4 + Math.round(look.y)) * PX,
            );
          });
          drawSpriteAt("stage-lids", left + LIDS.x * PX, headY + LIDS.y * PX, { frame: lids });
          drawSpriteAt("stage-mic", left, headY);
        },
      },
    ]);
  }

  // ==================== NAME SCENE ====================
  // Antes de jogar sozinho ou criar sala: nome de até 4 letras/números,
  // já preenchido com o último usado
  const NAME_SCREENS = {
    solo: {
      title: "JOGAR SOZINHO",
      subtitle: "Seu nome vai pro ranking",
      confirm: "ESCOLHER NÍVEL",
    },
    endless: {
      title: "MODO INFINITO",
      subtitle: "Sem níveis e sem relógio: pode acontecer de tudo",
      confirm: "JOGAR",
    },
    create: {
      title: "CRIAR SALA",
      subtitle: "Seu nome aparece em cima do seu Freddy",
      confirm: "CRIAR",
    },
  };

  k.scene("name", ({ next = "solo" } = {}) => {
    enterScene({ inGame: false });
    addBackdrop();
    addPanel(560, 410, k.vec2(CX, 250));

    const screen = NAME_SCREENS[next] ?? NAME_SCREENS.solo;
    addLabel(t(screen.title), k.vec2(CX, 80), { scale: 2, color: ORANGE });
    addLabel(t(screen.subtitle), k.vec2(CX, 116), { color: GRAY });
    const error = addLabel("", k.vec2(CX, 338), { color: RED });
    const back = () => k.go("menu");
    const confirm = (value) => {
      if (!value) {
        error.text = t("Escolhe pelo menos 1 letra");
        return;
      }
      // O ano da festa: um susto, e o nome não fica salvo. Digitar de novo apaga ele.
      if (value === SECRET_NAME) {
        nameScare(k.vec2(CX, 180));
        input.focus(true);
        return;
      }
      setPlayerName(value);
      playSfx("start");
      // RIFF: a sombra dele passa no fundo antes de seguir
      if (value === RIFF_NAME) {
        riffPasses();
        k.wait(2.9, () => continueTo(next));
        return;
      }
      continueTo(next);
    };

    const input = addCodeInput({
      length: NAME_LENGTH,
      charset: NAME_CHARS,
      initial: getPlayerName(),
      pos: k.vec2(CX, 240),
      label: t("SEU NOME"),
      onSubmit: confirm,
      onChange: () => (error.text = ""),
    });
    onBack(back);
    // Com nome salvo, é só confirmar ou começar a digitar por cima
    input.focus(true);

    addButton(t("VOLTAR"), k.vec2(CX - 115, 390), back, {
      width: 200,
      tone: "dim",
    });
    addButton(
      t(screen.confirm),
      k.vec2(CX + 115, 390),
      () => confirm(input.value()),
      { width: 200 },
    );
    addKeyHint(t("ENTER: confirmar · ESC: voltar"), 432, {
      pad: padTypingHint,
      touch: t("Use as setas para escolher as letras"),
    });
  });

  // ==================== JOIN SCENE (ID da sala + nome) ====================
  k.scene("join", ({ code = "" } = {}) => {
    enterScene({ inGame: false });
    addBackdrop();
    addPanel(760, 430, k.vec2(CX, 250));

    addLabel(t("ENTRAR NA SALA"), k.vec2(CX, 66), { scale: 2, color: ORANGE });
    addLabel(t("Coloque o ID que o host passou e o seu nome"), k.vec2(CX, 102), {
      color: GRAY,
    });

    const status = addLabel("", k.vec2(CX, 338), { color: RED });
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
        fail(t("O ID da sala tem {n} letras", { n: CODE_LENGTH }));
        return;
      }
      if (!name) {
        nameInput.focus();
        fail(t("Coloca seu nome (até 4 letras)"));
        return;
      }

      setPlayerName(name);
      connecting = true;
      codeInput.setEnabled(false);
      nameInput.setEnabled(false);
      status.text = t("Conectando...");
      status.color = YELLOW;

      joinRoom(roomCode, {
        name,
        mobile: isMobile,
        onAway() {
          if (!left) status.text = t("Achamos a sala! Esperando quem criou voltar pro jogo...");
        },
      })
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
    const slot = { slotWidth: 56, slotHeight: 66 };
    const codeInput = addCodeInput({
      ...slot,
      length: CODE_LENGTH,
      charset: CODE_CHARS,
      initial: normalizeCode(code),
      pos: k.vec2(CX - 150, 220),
      label: t("ID DA SALA"),
      group,
      onSubmit: connect,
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
      label: t("SEU NOME"),
      group,
      onSubmit: connect,
      onChange: clearStatus,
    });
    onBack(back);

    // Veio pelo link de convite: o ID já está pronto, falta o nome
    if (codeInput.value().length === CODE_LENGTH) nameInput.focus(true);

    addButton(t("VOLTAR"), k.vec2(CX - 115, 396), back, {
      width: 200,
      tone: "dim",
    });
    addButton(t("ENTRAR"), k.vec2(CX + 115, 396), connect, { width: 200 });
    addKeyHint(t("TAB: trocar campo · ENTER: entrar · ESC: voltar"), 448, {
      pad: padTypingHint,
      touch: t("Use as setas para escolher as letras"),
    });
  });
}
