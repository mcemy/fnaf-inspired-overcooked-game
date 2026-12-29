import { isMobile, isTV, setTouchPaused } from "./device.js";
import { ICON } from "./icons.js";

// ==================== CONTROLES (gamepad) ====================
// Lê os controles direto do navegador, uma vez por quadro (pollPads, chamado pela
// src/ui.js em toda cena). O Kaplay também lê, mas junta todos num só: aqui cada
// controle fica separado, para dar um a cada jogador.
//
// Os botões têm o nome da posição, igual em qualquer marca:
// south é o A do Xbox e o X do PlayStation; east, o B e o O.
const BUTTONS = {
  0: "south", 1: "east", 2: "west", 3: "north",
  4: "l1", 5: "r1", 8: "select", 9: "start",
  12: "up", 13: "down", 14: "left", 15: "right",
};
const DEAD_ZONE = 0.25;
// O quanto inclinar o analógico para valer como um passo no menu
const STEP_AT = 0.6;
// Segurando a direção no menu, ela repete (segundos)
const REPEAT_FIRST = 0.4;
const REPEAT_NEXT = 0.11;

// índice do navegador -> { index, family, down, pressed, stick, step }
// pressed: botões apertados neste quadro · stick: analógico e direcional juntos
// step: direção para andar no menu neste quadro, ou null
export const pads = new Map();

// ---------- Marca, para mostrar o botão certo ----------
function familyOf(id) {
  if (/054c|playstation|dualshock|dualsense|sony/i.test(id)) return "playstation";
  if (/057e|nintendo|pro controller|joy-con/i.test(id)) return "nintendo";
  return "xbox";
}

const COMMON = { start: ICON.padStart, select: ICON.padSelect, dpad: ICON.padDpad };
const LABELS = {
  xbox: { south: ICON.padA, east: ICON.padB, west: ICON.padX, north: ICON.padY, ...COMMON },
  playstation: { south: ICON.padCross, east: ICON.padCircle, west: ICON.padSquare, north: ICON.padTriangle, ...COMMON },
  // Na Nintendo o A e o B (e o X e o Y) ficam trocados de lugar
  nintendo: { south: ICON.padB, east: ICON.padA, west: ICON.padY, north: ICON.padX, ...COMMON },
};
// Ícones dos botões, para usar nos textos: t("{south} pular", padIcons())
export const padIcons = (index = lastPad) => LABELS[pads.get(index)?.family ?? "xbox"];

// ---------- Leitura ----------
// Controle que o navegador não reconhece: o direcional costuma vir num eixo só, com
// um valor para cada uma das 8 direções (fora dessa faixa, está solto)
function hatDirection(value) {
  if (value === undefined || Math.abs(value) > 1.05) return { x: 0, y: 0 };
  const angle = (Math.round(((value + 1) * 7) / 2) * Math.PI) / 4;
  return { x: Math.round(Math.sin(angle)), y: Math.round(-Math.cos(angle)) };
}

function readStick(raw, down) {
  let [x = 0, y = 0] = raw.axes;
  const tilt = Math.hypot(x, y);
  // Desconta a zona morta: analógico gasto não anda sozinho
  const scale = tilt < DEAD_ZONE ? 0 : Math.min(1, (tilt - DEAD_ZONE) / (1 - DEAD_ZONE)) / tilt;
  const hat = raw.mapping === "standard" ? { x: 0, y: 0 } : hatDirection(raw.axes[9]);
  x = x * scale + (down.has("right") - down.has("left")) + hat.x;
  y = y * scale + (down.has("down") - down.has("up")) + hat.y;
  const length = Math.max(1, Math.hypot(x, y));
  return { x: x / length, y: y / length };
}

function stepOf({ x, y }) {
  if (Math.max(Math.abs(x), Math.abs(y)) < STEP_AT) return null;
  if (Math.abs(x) > Math.abs(y)) return x < 0 ? "left" : "right";
  return y < 0 ? "up" : "down";
}

function update(pad, raw, dt) {
  const down = new Set();
  raw.buttons.forEach((button, i) => button.pressed && BUTTONS[i] && down.add(BUTTONS[i]));
  pad.pressed = new Set([...down].filter((name) => !pad.down.has(name)));
  pad.down = down;
  pad.stick = readStick(raw, down);

  const direction = stepOf(pad.stick);
  pad.step = null;
  if (direction !== pad.direction) {
    pad.direction = direction;
    pad.step = direction;
    pad.repeatIn = REPEAT_FIRST;
  } else if (direction) {
    pad.repeatIn -= dt;
    if (pad.repeatIn <= 0) {
      pad.step = direction;
      pad.repeatIn = REPEAT_NEXT;
    }
  }
  if (pad.pressed.size) pressedAt = performance.now();
  if (pad.pressed.size || direction) {
    lastPad = pad.index;
    useDevice("pad");
  }
}

export function pollPads(dt) {
  const found = [...(navigator.getGamepads?.() ?? [])].filter((raw) => raw?.connected);
  found.forEach((raw) => {
    if (!pads.has(raw.index)) {
      pads.set(raw.index, {
        index: raw.index,
        family: familyOf(raw.id),
        down: new Set(),
        direction: null,
        repeatIn: 0,
      });
    }
    update(pads.get(raw.index), raw, dt);
  });

  [...pads.keys()].forEach((index) => {
    if (found.some((raw) => raw.index === index)) return;
    pads.delete(index);
    const inUse = device === "pad" && index === lastPad;
    if (inUse) useDevice(isMobile ? "touch" : "keyboard");
    lostHandler?.(index, inUse);
  });
}

// fn(index, inUse): um controle desligou. inUse: era o que estavam usando.
let lostHandler = null;
export const onPadLost = (fn) => (lostHandler = fn);

// ==================== ÚLTIMO APARELHO USADO ====================
// "keyboard", "mouse", "touch" ou "pad": decide as dicas na tela e se o botão
// selecionado aparece
let device = isMobile ? "touch" : "keyboard";
let lastPad = null;
let pressedAt = -Infinity;
const listeners = new Set();

export const usingPad = () => device === "pad";
export const padJustPressed = () => performance.now() - pressedAt < 400;
export const usingTouch = () => device === "touch";
// Na TV, as dicas são sempre as do controle
export const showPadHints = () => usingPad() || isTV;
export const onDeviceChange = (fn) => listeners.add(fn);

function useDevice(next) {
  if (next === device) return;
  device = next;
  // Com o controle na mão, o joystick na tela só atrapalha. Tocou na tela, ele volta.
  setTouchPaused(device === "pad");
  listeners.forEach((fn) => fn(device));
}

window.addEventListener("keydown", () => useDevice("keyboard"), { capture: true });
window.addEventListener("touchstart", () => useDevice("touch"), { capture: true, passive: true });
["pointermove", "pointerdown"].forEach((type) =>
  window.addEventListener(type, (e) => e.pointerType === "mouse" && useDevice("mouse"), { capture: true }),
);

// ==================== QUEM CONTROLA QUEM ====================
// Cada jogador deste aparelho tem um input: "all" (sozinho ou no online: qualquer
// coisa vale), "device" (teclado e toque) ou o índice de um controle.
export const usesDevice = (input) => input === "all" || input === "device";

export function padsOf(input) {
  if (input === "all") return [...pads.values()];
  return pads.has(input) ? [pads.get(input)] : [];
}

// ==================== VIBRAÇÃO ====================
// Treme os controles de um jogador (input como em padsOf) nos sustos e trombadas.
// O Chrome e o WebView do Android têm vibrationActuator; o iPhone e alguns controles
// não, e aí não acontece nada.
export function rumble(input, { strong = 0.8, weak = 0.5, ms = 250 } = {}) {
  const raw = navigator.getGamepads?.() ?? [];
  padsOf(input).forEach(({ index }) => {
    const actuator = raw[index]?.vibrationActuator;
    if (!actuator?.playEffect) return;
    actuator
      .playEffect("dual-rumble", { duration: ms, strongMagnitude: strong, weakMagnitude: weak })
      .catch(() => {});
  });
}

// O controle deste jogador está desligado
export const isUnplugged = (input) => typeof input === "number" && !pads.has(input);
