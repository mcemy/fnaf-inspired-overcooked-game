import { desktop, isAndroidApp } from "./platform.js";

// ==================== DEVICE & ORIENTATION ====================
// TV ou TV Box: Android sem tela de toque, ou navegador que se diz de TV
export const isTV =
  (/Android/i.test(navigator.userAgent) && navigator.maxTouchPoints === 0) ||
  /\bTV\b|SmartTV|GoogleTV|Web0S|BRAVIA|AFT[A-Z]/i.test(navigator.userAgent);

export const isMobile =
  !isTV &&
  (/Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini|Mobi/i.test(
    navigator.userAgent,
  ) ||
    (navigator.maxTouchPoints > 0 &&
      window.matchMedia("(pointer: coarse)").matches));

// O index.html usa essas classes para escolher entre o layout de celular, o de
// computador e o de TV (a largura da tela enganava: celular deitado passa de 768 px)
document.documentElement.classList.toggle("mobile", isMobile);
document.documentElement.classList.toggle("tv", isTV);

// ==================== TELA CHEIA ====================
// O app do Android já abre em tela cheia, e o iPhone não deixa a página pedir
export const canFullscreen = !isTV && !isAndroidApp && (desktop !== null || document.fullscreenEnabled === true);

// Pela opção do jogo, ou pelo F11 e pelo site instalado (display-mode)
const displayMode = window.matchMedia("(display-mode: fullscreen)");
const pageFullscreen = () => document.fullscreenElement !== null || displayMode.matches;
// No app de PC o navegador não conta que está em tela cheia: vê se a janela cobre a tela toda
const coversScreen = () => window.innerWidth >= screen.width - 1 && window.innerHeight >= screen.height - 1;
export const isFullscreen = () => (desktop ? coversScreen() : pageFullscreen());

// O index.html tira a moldura
const updateFullscreen = () => document.documentElement.classList.toggle("fullscreen", isFullscreen());
updateFullscreen();
window.addEventListener("resize", updateFullscreen);
document.addEventListener("fullscreenchange", updateFullscreen);
displayMode.addEventListener("change", updateFullscreen);

export async function toggleFullscreen() {
  const on = !isFullscreen();
  if (desktop) return desktop.setFullscreen(on);
  if (!on) return document.exitFullscreen();
  await document.documentElement.requestFullscreen();
  // ESC é o botão de pausa: sem isto, o navegador usaria para sair da tela cheia
  // (segurar ESC continua saindo)
  await navigator.keyboard?.lock?.(["Escape"]).catch(() => {});
}

let portrait = false;
// A cena de jogo registra o que fazer quando a aba some ou o celular fica em pé
let focusHandlers = null;

export const isPortrait = () => portrait;

export function setFocusHandlers(handlers) {
  focusHandlers = handlers;
}

const orientationOverlay = document.getElementById("orientationOverlay");

function updateOrientation() {
  portrait = window.innerHeight > window.innerWidth;
  orientationOverlay.classList.toggle("active", isMobile && portrait);
  if (isMobile && portrait) {
    releaseJoystick();
    focusHandlers?.onHidden?.();
  }
}

window.addEventListener("resize", updateOrientation);
window.addEventListener("orientationchange", updateOrientation);

document.addEventListener("visibilitychange", () => {
  if (document.hidden) {
    releaseJoystick();
    focusHandlers?.onHidden?.();
  } else focusHandlers?.onVisible?.();
});
window.addEventListener("blur", () => releaseJoystick());

export function initDevice() {
  updateOrientation();
}

// ==================== MOBILE CONTROLS ====================
export const mobileInput = { x: 0, y: 0, action: false };
const mobileControls = document.getElementById("mobileControls");

// wanted: a cena usa o joystick · paused: estão jogando com um controle de verdade
let touchWanted = false;
let touchPaused = false;
export const touchControlsShown = () => isMobile && touchWanted && !touchPaused;

function updateTouchControls() {
  releaseJoystick();
  mobileControls.classList.toggle("active", touchControlsShown());
}

export function setMobileControlsVisible(visible) {
  touchWanted = visible;
  updateTouchControls();
}

export function setTouchPaused(paused) {
  touchPaused = paused;
  updateTouchControls();
}

// Tocar duas vezes rápido (no botão de ação, por exemplo) ampliava a página no Safari e não tinha como voltar.
// O canvas já bloqueia isso; aqui bloqueia no resto da página. Os botões usam pointer events, que continuam chegando.
document.addEventListener("touchstart", (e) => e.preventDefault(), {
  passive: false,
});
document.addEventListener("gesturestart", (e) => e.preventDefault()); // pinça no iPhone

// O dedo pode encostar em qualquer ponto do stickZone (canto de baixo, à esquerda).
// Dentro do desenho, o joystick fica parado; fora dele, vai até o dedo.
const stickZone = document.getElementById("stickZone");
const joystick = document.getElementById("joystick");
const joystickStick = document.getElementById("joystickStick");
let finger = null; // identifier do toque que está no joystick
let stickCenter = { x: 0, y: 0 };
let stickRange = 30;

function releaseJoystick() {
  finger = null;
  mobileInput.x = 0;
  mobileInput.y = 0;
  joystick.classList.remove("away");
  joystick.style.transform = "";
  joystickStick.style.transform = "";
}

function moveJoystick(touch) {
  const dx = touch.clientX - stickCenter.x;
  const dy = touch.clientY - stickCenter.y;
  const dist = Math.hypot(dx, dy);
  const clamp = dist > stickRange ? stickRange / dist : 1;

  mobileInput.x = (dx * clamp) / stickRange;
  mobileInput.y = (dy * clamp) / stickRange;
  joystickStick.style.transform = `translate(${dx * clamp}px, ${dy * clamp}px)`;
}

function grabJoystick(touch) {
  releaseJoystick();
  finger = touch.identifier;

  const rect = joystick.getBoundingClientRect();
  const radius = rect.width / 2;
  const rest = { x: rect.left + radius, y: rect.top + radius };
  stickRange = (rect.width - joystickStick.offsetWidth) / 2;
  stickCenter = rest;
  if (Math.hypot(touch.clientX - rest.x, touch.clientY - rest.y) > radius) {
    // Nunca passa do lugar de descanso para fora, senão sairia da tela
    stickCenter = {
      x: Math.max(touch.clientX, rest.x),
      y: Math.min(touch.clientY, rest.y),
    };
    joystick.classList.add("away");
    joystick.style.transform = `translate(${stickCenter.x - rest.x}px, ${stickCenter.y - rest.y}px)`;
  }
  moveJoystick(touch);
}

if (isMobile) {
  // O celular às vezes não avisa que o dedo saiu (gesto do sistema, notificação...) e o
  // Freddy andava sozinho para sempre. e.touches traz todos os dedos que estão mesmo na
  // tela: se o do joystick não está lá, solta. Roda antes do grabJoystick (capture).
  const dropLostFinger = (e) => {
    if (finger === null) return;
    const held = [...e.touches].some((t) => t.identifier === finger && t.target === stickZone);
    if (!held) releaseJoystick();
  };
  ["touchstart", "touchmove", "touchend", "touchcancel"].forEach((type) =>
    document.addEventListener(type, dropLostFinger, { capture: true, passive: true }),
  );

  // O dedo mais novo sempre assume o joystick
  stickZone.addEventListener("touchstart", (e) => grabJoystick(e.changedTouches[0]), {
    passive: true,
  });
  stickZone.addEventListener("touchmove", (e) => {
    const touch = [...e.changedTouches].find((t) => t.identifier === finger);
    if (touch) moveJoystick(touch);
  }, { passive: true });

  document
    .getElementById("actionButton")
    .addEventListener("pointerdown", (e) => {
      e.preventDefault();
      mobileInput.action = true;
    });
}

// Remove loading indicator
window.addEventListener("load", () => {
  const loading = document.querySelector(".loading");
  if (loading) loading.remove();
});

// ==================== NATIVE KEYBOARD (celular) ====================
// No celular não tem teclado físico: um <input> invisível abre o teclado do sistema.
// O foco precisa acontecer dentro do toque, então escutamos o canvas direto.
let hiddenInput = null;
let keyboardTarget = null;

function ensureHiddenInput() {
  if (hiddenInput) return hiddenInput;
  hiddenInput = document.createElement("input");
  Object.assign(hiddenInput, {
    type: "text",
    autocomplete: "off",
    autocapitalize: "characters",
    spellcheck: false,
  });
  hiddenInput.setAttribute("autocorrect", "off");
  Object.assign(hiddenInput.style, {
    position: "fixed",
    left: "0",
    top: "0",
    width: "1px",
    height: "1px",
    opacity: "0",
    fontSize: "16px",
    userSelect: "text",
    webkitUserSelect: "text",
    pointerEvents: "none",
  });
  hiddenInput.addEventListener("input", () => {
    const typed = hiddenInput.value;
    hiddenInput.value = "";
    for (const ch of typed) keyboardTarget?.onChar(ch);
  });
  hiddenInput.addEventListener("keydown", (e) => {
    if (e.key === "Backspace") keyboardTarget?.onBackspace();
    if (e.key === "Enter") {
      hiddenInput.blur();
      keyboardTarget?.onEnter();
    }
  });
  document.body.appendChild(hiddenInput);
  return hiddenInput;
}

const canvas = document.getElementById("game-canvas");
canvas.addEventListener("pointerup", () => {
  if (!keyboardTarget) return;
  const input = ensureHiddenInput();
  input.value = "";
  input.focus();
});

// target: { onChar, onBackspace, onEnter } ou null para desligar
export function setNativeKeyboardTarget(target) {
  if (!isMobile) return;
  keyboardTarget = target;
  if (!target) hiddenInput?.blur();
}
