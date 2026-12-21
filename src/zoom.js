// ==================== ZOOM (celular) ====================
// Botões "+" e "−" na lateral: aproximam a câmera do jogo.
// Se o navegador tiver ampliado a página mesmo assim, o "−" desfaz isso primeiro.
import { k } from "./engine.js";
import { isMobile } from "./device.js";

const LEVELS = [1, 1.25, 1.5, 1.75, 2];
const MARGIN = 10;
let level = 0;

const controls = document.getElementById("zoomControls");
const zoomInButton = document.getElementById("zoomIn");
const zoomOutButton = document.getElementById("zoomOut");
const viewportMeta = document.querySelector('meta[name="viewport"]');
const baseViewport = viewportMeta.content;
let viewportToggle = false;

const pageScale = () => window.visualViewport?.scale ?? 1;
const pageZoomed = () => pageScale() > 1.01;

// O Kaplay zera a câmera a cada troca de cena, então toda cena chama de novo
export function applyZoom() {
  k.setCamScale(LEVELS[level]);
}

// O Safari ignora user-scalable=no; reescrever a meta viewport faz ele voltar a escala para 1
function resetPageZoom() {
  viewportToggle = !viewportToggle;
  viewportMeta.content = viewportToggle
    ? `${baseViewport}, minimum-scale=1.0`
    : baseViewport;
  window.scrollTo(0, 0);
}

function updateButtons() {
  zoomInButton.classList.toggle("off", level === LEVELS.length - 1);
  zoomOutButton.classList.toggle("off", level === 0 && !pageZoomed());
}

// Com a página ampliada, um elemento fixo pode sair da tela: segue a parte visível
function place() {
  const vv = window.visualViewport;
  const s = 1 / pageScale();
  const left = (vv?.offsetLeft ?? 0) + MARGIN * s;
  const top =
    (vv?.offsetTop ?? 0) +
    ((vv?.height ?? window.innerHeight) - controls.offsetHeight * s) / 2;
  controls.style.transform = `translate(${left}px, ${top}px) scale(${s})`;
  updateButtons();
}

function onPress(button, action) {
  button.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    action();
    applyZoom();
    updateButtons();
  });
}

if (isMobile) {
  controls.classList.add("active");

  onPress(zoomInButton, () => {
    level = Math.min(level + 1, LEVELS.length - 1);
  });
  onPress(zoomOutButton, () => {
    if (pageZoomed()) resetPageZoom();
    else level = Math.max(level - 1, 0);
  });

  window.visualViewport?.addEventListener("resize", place);
  window.visualViewport?.addEventListener("scroll", place);
  window.addEventListener("resize", place);
  place();
}
