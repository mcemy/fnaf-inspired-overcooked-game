import { k, ORANGE, GREEN, RED, YELLOW, GRAY, WHITE } from "../engine.js";
import { t } from "../i18n.js";
import { GAME_WIDTH } from "../config.js";
import { playSfx, playMusic } from "../audio.js";
import {
  addBackdrop,
  addButton,
  addCodeInput,
  addKeyHint,
  addLabel,
  addPanel,
  padTypingHint,
} from "../ui.js";
import { onBack, onConfirm } from "../nav.js";
import { TRANSFER_CODE, receiveProgress, sendProgress } from "../transfer.js";
import { enterScene, makeGoOnce } from "./common.js";

const CX = GAME_WIDTH / 2;

// ==================== LEVAR O PROGRESSO (src/transfer.js) ====================
// step: null (escolher), "send" (mostra o código) ou "receive" (digita o código)
export function registerTransferScene() {
  k.scene("transfer", ({ step = null } = {}) => {
    enterScene({ inGame: false });
    playMusic("menu");
    addBackdrop();
    addPanel(700, 410, k.vec2(CX, 250));
    addLabel(t("LEVAR O PROGRESSO"), k.vec2(CX, 80), { scale: 2, color: ORANGE });

    const goTo = makeGoOnce();
    const toStep = (next) => () => goTo("transfer", { step: next });
    let left = false;
    k.onSceneLeave(() => (left = true));
    const STEPS = { send: showSend, receive: showReceive };
    (STEPS[step] ?? showChoice)({ goTo, toStep, isOver: () => left });
  });
}

const errorText = (err) =>
  t(err?.status === 404 ? "Código não encontrado. Confere se já não venceu?" : "Não deu para falar com o servidor. Tenta de novo.");

function showChoice({ goTo, toStep }) {
  addLabel(t("Moedas, skins, níveis e recordes no site e no app."), k.vec2(CX, 120), { color: GRAY });
  addLabel(t("Nada se perde: fica o melhor dos dois aparelhos."), k.vec2(CX, 146), { color: GRAY });
  addButton(t("MEU PROGRESSO ESTÁ AQUI"), k.vec2(CX, 220), toStep("send"), { width: 420, first: true });
  addButton(t("QUERO TRAZER PARA CÁ"), k.vec2(CX, 294), toStep("receive"), { width: 420, tone: "blue" });
  const back = () => goTo("menu");
  addButton(t("VOLTAR"), k.vec2(CX, 390), back, { width: 200, tone: "dim" });
  onBack(back);
}

function showSend({ goTo, toStep, isOver }) {
  const hint = addLabel(t("Gerando o código..."), k.vec2(CX, 130), { color: YELLOW });
  const label = addLabel("", k.vec2(CX, 226), { scale: 5, color: YELLOW });
  const footer = addLabel("", k.vec2(CX, 304), { color: GRAY });
  sendProgress()
    .then(({ code, minutes }) => {
      if (isOver()) return;
      playSfx("star");
      hint.text = t("No outro aparelho, abra as opções e digite:");
      hint.color = WHITE;
      label.text = code.split("").join(" ");
      footer.text = t("Vale por {n} minutos", { n: minutes });
    })
    .catch((err) => {
      if (isOver()) return;
      playSfx("error");
      hint.text = errorText(err);
      hint.color = RED;
    });
  const done = () => goTo("menu");
  addButton(t("PRONTO"), k.vec2(CX, 390), done, { width: 200, first: true });
  onConfirm(done);
  onBack(toStep(null));
}

function showReceive({ goTo, toStep, isOver }) {
  const status = addLabel("", k.vec2(CX, 338), { color: RED });
  let busy = false;
  const receive = (code) => {
    if (busy) return;
    if (code.length < TRANSFER_CODE.length) {
      playSfx("error");
      status.text = t("O código tem {n} letras", { n: TRANSFER_CODE.length });
      status.color = RED;
      return;
    }
    busy = true;
    status.text = t("Buscando") + "...";
    status.color = YELLOW;
    receiveProgress(code)
      .then(() => {
        if (isOver()) return;
        playSfx("victory");
        status.text = t("{check} Progresso trazido!");
        status.color = GREEN;
        k.wait(1.6, () => goTo("menu"));
      })
      .catch((err) => {
        if (isOver()) return;
        busy = false;
        playSfx("error");
        status.text = errorText(err);
        status.color = RED;
      });
  };
  const input = addCodeInput({
    ...TRANSFER_CODE,
    pos: k.vec2(CX, 234),
    label: t("CÓDIGO DO OUTRO APARELHO"),
    slotWidth: 58,
    slotHeight: 68,
    onSubmit: receive,
    onChange: () => !busy && (status.text = ""),
  });
  const back = toStep(null);
  addButton(t("VOLTAR"), k.vec2(CX - 115, 390), back, { width: 200, tone: "dim" });
  addButton(t("TRAZER"), k.vec2(CX + 115, 390), () => receive(input.value()), { width: 200 });
  addKeyHint(t("ENTER: confirmar · ESC: voltar"), 436, {
    pad: padTypingHint,
    touch: t("Toque na tela pra abrir o teclado, ou use as setas"),
  });
  onBack(back);
}
