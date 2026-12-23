// ==================== DEVICE & ORIENTATION ====================
export const isMobile =
  /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini|Mobi/i.test(
    navigator.userAgent,
  ) ||
  (navigator.maxTouchPoints > 0 &&
    window.matchMedia("(pointer: coarse)").matches);

// O index.html usa essa classe para escolher entre o layout de celular e o de
// computador (a largura da tela enganava: celular deitado passa de 768 px)
document.documentElement.classList.toggle("mobile", isMobile);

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
  if (isMobile && portrait) focusHandlers?.onHidden?.();
}

window.addEventListener("resize", updateOrientation);
window.addEventListener("orientationchange", updateOrientation);

document.addEventListener("visibilitychange", () => {
  if (document.hidden) focusHandlers?.onHidden?.();
  else focusHandlers?.onVisible?.();
});

export function initDevice() {
  updateOrientation();
}

// ==================== MOBILE CONTROLS ====================
export const mobileInput = { x: 0, y: 0, action: false };
const mobileControls = document.getElementById("mobileControls");

export function setMobileControlsVisible(visible) {
  mobileControls.classList.toggle("active", isMobile && visible);
}

// Tocar duas vezes rápido (no botão de ação, por exemplo) ampliava a página no Safari e não tinha como voltar.
// O canvas já bloqueia isso; aqui bloqueia no resto da página. Os botões usam pointer events, que continuam chegando.
document.addEventListener("touchstart", (e) => e.preventDefault(), {
  passive: false,
});
document.addEventListener("gesturestart", (e) => e.preventDefault()); // pinça no iPhone

if (isMobile) {
  const joystick = document.getElementById("joystick");
  const joystickStick = document.getElementById("joystickStick");
  let joystickPointer = null;
  let joystickCenter = { x: 0, y: 0 };
  let joystickRange = 30;

  function moveJoystick(e) {
    const dx = e.clientX - joystickCenter.x;
    const dy = e.clientY - joystickCenter.y;
    const dist = Math.hypot(dx, dy);
    const clamp = dist > joystickRange ? joystickRange / dist : 1;

    mobileInput.x = (dx * clamp) / joystickRange;
    mobileInput.y = (dy * clamp) / joystickRange;
    joystickStick.style.transform = `translate(${dx * clamp}px, ${dy * clamp}px)`;
  }

  // Segue só o dedo que começou no joystick, para não pular quando o outro polegar toca no botão
  function releaseJoystick(e) {
    if (e.pointerId !== joystickPointer) return;
    joystickPointer = null;
    mobileInput.x = 0;
    mobileInput.y = 0;
    joystickStick.style.transform = "";
  }

  joystick.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    if (joystickPointer !== null) return;

    joystickPointer = e.pointerId;
    joystick.setPointerCapture(e.pointerId);
    const rect = joystick.getBoundingClientRect();
    joystickCenter = {
      x: rect.left + rect.width / 2,
      y: rect.top + rect.height / 2,
    };
    joystickRange = (rect.width - joystickStick.offsetWidth) / 2;
    moveJoystick(e);
  });

  joystick.addEventListener("pointermove", (e) => {
    if (e.pointerId === joystickPointer) moveJoystick(e);
  });
  joystick.addEventListener("pointerup", releaseJoystick);
  joystick.addEventListener("pointercancel", releaseJoystick);
  joystick.addEventListener("lostpointercapture", releaseJoystick);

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
