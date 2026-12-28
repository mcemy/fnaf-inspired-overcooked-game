import { k } from "./engine.js";
import { unlockAudio } from "./audio.js";
import { isTV } from "./device.js";
import { pads, pollPads, usingPad, onDeviceChange, onPadLost } from "./gamepad.js";

// ==================== NAVEGAÇÃO SEM MOUSE ====================
// Um botão fica selecionado e anda com o direcional do controle ou com as setas do
// teclado (e do controle remoto da TV). A/X confirma e B/O volta.
//
// Cada cena diz o que fazer com onBack, onConfirm... e os botões entram sozinhos,
// pelo addButton (src/ui.js).
const nav = {};
// Quem ainda segura o botão da tela anterior não aperta nada sem querer
const SETTLE = 0.3;

export function startNav({ inGame = false } = {}) {
  Object.assign(nav, {
    inGame,
    age: 0,
    buttons: [],
    focused: null,
    // A pessoa já andou pela tela. Antes disso, vale sempre o botão principal, mesmo que
    // ele apareça depois dos outros.
    moved: false,
    // Janela por cima de tudo (opções) e menu por cima do jogo (pausa): enquanto
    // estão abertos, só os botões deles contam
    modal: null,
    layer: null,
    // No teclado, o selecionado só aparece depois da primeira seta. Na TV, sempre.
    keys: isTV,
    // Campo de texto na tela: recebe o controle no lugar dos botões
    typing: null,
    takeover: null,
    back: null,
    confirm: null,
    start: null,
    tabs: null,
    arrows: {},
  });
  onPadLost(null);

  k.onUpdate(() => {
    pollPads(k.dt());
    nav.age += k.dt();
    pads.forEach(handlePad);
  });
  ["up", "down", "left", "right"].forEach((direction) =>
    k.onKeyPressRepeat(direction, () => pressArrow(direction)),
  );
  k.onKeyPress(["enter", "space"], pressConfirm);
  k.onKeyPress("escape", () => goBack("keyboard"));
}

// ---------- O que cada cena registra ----------
// fn(source): ESC, B/O ou o botão de voltar do Android ("keyboard", "pad", "system")
export const onBack = (fn) => (nav.back = fn);
// ENTER ou espaço, sem nenhum botão selecionado
export const onConfirm = (fn) => (nav.confirm = fn);
// Start do controle (sem isto, vale como confirmar)
export const onStart = (fn) => (nav.start = fn);
// L1 e R1: fn(-1) ou fn(1)
export const onTabs = (fn) => (nav.tabs = fn);
// Setas do teclado com outro uso na cena, enquanto não há botão selecionado
export const onArrows = (handlers) => (nav.arrows = handlers);
// A cena cuida sozinha dos controles: fn(pad) a cada quadro, para cada um
export const takeOverPads = (fn) => (nav.takeover = fn);
export const setTyping = (input) => (nav.typing = input);

// ---------- Janela e menu por cima ----------
export const isModalOpen = () => nav.modal !== null;
export const currentModal = () => nav.modal;

let before = {};
export function setModal(modal) {
  // Fechou: a seleção volta para o botão que abriu
  if (modal) before = { focused: nav.focused, moved: nav.moved };
  Object.assign(nav, modal ? { focused: null, moved: false } : before);
  nav.modal = modal;
}

export function closeModal() {
  if (!nav.modal) return false;
  nav.modal.destroy();
  setModal(null);
  return true;
}

export function setLayer(layer) {
  nav.layer = layer;
  nav.focused = null;
  nav.moved = false;
}

// ---------- Botão selecionado ----------
export const registerButton = (button) => nav.buttons.push(button);

const scope = () => nav.modal ?? nav.layer;

function candidates() {
  nav.buttons = nav.buttons.filter((button) => button.exists());
  const inside = scope();
  // Durante a partida o direcional é do Freddy
  if (!inside && nav.inGame) return [];
  return nav.buttons.filter((button) => !button.hidden && (!inside || button.parent === inside));
}

const isShown = () => (usingPad() || nav.keys) && !nav.takeover;

function currentFocus() {
  if (nav.typing && !nav.modal) return null;
  const list = candidates();
  if (!nav.moved || !list.includes(nav.focused)) {
    nav.focused =
      list.find((button) => button.first) ?? list.find((button) => !button.corner) ?? list[0] ?? null;
  }
  return nav.focused;
}

export const isFocusShown = () => isShown() && currentFocus() !== null;
export const isFocused = (button) => isShown() && currentFocus() === button;

// O vizinho mais perto naquela direção, preferindo quem está alinhado
function neighbor(from, direction) {
  const across = direction === "left" || direction === "right";
  const sign = direction === "left" || direction === "up" ? -1 : 1;
  const [main, side] = across ? ["x", "y"] : ["y", "x"];
  const half = (button, axis) => (axis === "x" ? button.width : button.height) / 2;

  let best = null;
  let bestScore = Infinity;
  candidates().forEach((button) => {
    if (button === from) return;
    const ahead = (button.pos[main] - from.pos[main]) * sign - half(button, main) - half(from, main);
    const offset = Math.abs(button.pos[side] - from.pos[side]);
    const aside = Math.max(0, offset - half(button, side) - half(from, side));
    // Para os lados, só vale quem está mais ou menos na mesma fileira
    if (ahead < -8 || (across && aside > 40)) return;
    const score = Math.max(0, ahead) + aside * 3 + offset * 0.2;
    if (score < bestScore) [best, bestScore] = [button, score];
  });
  return best;
}

function moveFocus(direction) {
  const from = currentFocus();
  const next = from && neighbor(from, direction);
  if (!next) return;
  nav.focused = next;
  nav.moved = true;
  next.onFocus?.();
}

function pressFocused() {
  currentFocus()?.press();
}

// ---------- Entradas ----------
export function goBack(source) {
  if (closeModal()) return true;
  if (!nav.back) return false;
  nav.back(source);
  return true;
}

function pressArrow(direction) {
  if ((nav.typing || nav.takeover) && !nav.modal) return;
  if (!nav.keys && !scope() && nav.arrows[direction]) {
    nav.arrows[direction]();
    return;
  }
  // A primeira seta só mostra onde está
  if (nav.keys) moveFocus(direction);
  nav.keys = true;
}

function pressConfirm() {
  if ((nav.typing || nav.takeover) && !nav.modal) return;
  if (nav.keys && currentFocus()) pressFocused();
  else if (!scope()) nav.confirm?.();
}

function handlePad(pad) {
  const { pressed, step } = pad;
  if (pressed.size) unlockAudio();
  if (nav.takeover && !nav.modal) {
    if (nav.age > SETTLE) nav.takeover(pad);
    return;
  }
  const typing = nav.modal ? null : nav.typing;
  if (step) typing ? typing.onStep(step) : moveFocus(step);
  if (nav.age < SETTLE || pressed.size === 0) return;

  if (pressed.has("east")) goBack("pad");
  else if (typing) typing.onPad(pressed);
  else if (pressed.has("start")) (nav.start ?? pressFocused)();
  else if (pressed.has("south")) pressFocused();
  else if (pressed.has("l1")) nav.tabs?.(-1);
  else if (pressed.has("r1")) nav.tabs?.(1);
}

onDeviceChange((device) => {
  if (device === "mouse" || device === "touch") nav.keys = false;
});
