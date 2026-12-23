import { Pix } from "./pixel.js";
import { ICON_ART } from "./icons.js";
import { textPix } from "./font.js";
import { t, language } from "./i18n.js";
import { onSettingChange } from "./settings.js";

// ==================== PIXEL ART DA PÁGINA ====================
// Controles do celular, aviso de virar a tela e ícone da aba: ficam fora do
// canvas do jogo, mas usam os mesmos desenhos e a mesma paleta.
const byId = (id) => document.getElementById(id);

function put(parent, pix) {
  const canvas = pix.toCanvas();
  canvas.className = "pixels";
  parent.append(canvas);
}

function disc(size, face, light, dark) {
  const p = new Pix(size, size);
  const n = size - 1;
  p.ell(0, 0, n, n, "k").ell(2, 2, n - 2, n - 2, dark).ell(2, 2, n - 2, n - 5, light);
  return p.ell(3, 4, n - 3, n - 6, face);
}

function joystickBase() {
  const size = 56;
  const p = new Pix(size, size);
  p.ell(0, 0, 55, 55, "k").ell(2, 2, 53, 53, "o").ell(4, 4, 51, 51, "k");
  // Miolo pontilhado: deixa ver um pouco da cozinha
  const hole = new Pix(size, size).ell(5, 5, 50, 50, "u");
  hole.data.forEach((c, i) => {
    if (c) p.data[i] = ((i % size) + Math.floor(i / size)) % 2 ? "u" : null;
  });
  const arrows = [["up", 23, 5], ["down", 23, 41], ["left", 5, 23], ["right", 41, 23]];
  arrows.forEach(([name, x, y]) => p.stamp(ICON_ART[name].recolor({ w: "o" }), x, y));
  return p;
}

function actionFrame(pressed) {
  const p = new Pix(50, 50);
  if (!pressed) p.ell(0, 4, 49, 49, "k");
  p.stamp(disc(46, "g", "G", "F"), 2, pressed ? 4 : 0);
  const bolt = ICON_ART.bolt;
  // Raio em 2x, para dar para ver embaixo do polegar
  const big = new Pix(20, 20);
  for (let y = 0; y < 20; y++) for (let x = 0; x < 20; x++) big.px(x, y, bolt.get(x >> 1, y >> 1));
  return p.stamp(big.outlined("k", 1), 15, pressed ? 16 : 12);
}

function zoomSign(plus) {
  const p = new Pix(18, 18).rect(4, 7, 13, 10, "w");
  if (plus) p.rect(7, 4, 10, 13, "w");
  return p.outlined("k");
}

function turnPhone() {
  const lines = [textPix(t("VIRE O CELULAR!"), "o"), textPix(t("O jogo é na horizontal."), "c")];
  const width = Math.max(...lines.map((l) => l.width));
  const p = new Pix(width, 86);
  const cx = Math.floor(width / 2);
  // Celular em pé -> seta -> celular deitado
  p.rect(cx - 40, 4, cx - 22, 36, "l", 1).rect(cx - 38, 7, cx - 24, 31, "N").rect(cx - 32, 33, cx - 30, 34, "h");
  p.stamp(textPix("→", "y"), cx - 11, 14);
  p.rect(cx + 6, 11, cx + 38, 29, "l", 1).rect(cx + 9, 13, cx + 33, 27, "N").rect(cx + 35, 19, cx + 36, 21, "h");
  p.stamp(ICON_ART.pizza, cx + 16, 15);
  lines.forEach((l, i) => p.stamp(l, Math.floor((width - l.width) / 2), 50 + i * 17));
  return p;
}

const joystick = byId("joystick");
const base = joystickBase().toCanvas();
base.className = "pixels";
joystick.prepend(base);
put(byId("joystickStick"), disc(28, "o", "y", "d"));
put(byId("actionButton"), actionFrame(false));
put(byId("actionButton"), actionFrame(true));
put(byId("zoomIn"), zoomSign(true));
put(byId("zoomOut"), zoomSign(false));

// Textos da página que mudam com o idioma
function translatePage() {
  document.documentElement.lang = language() === "en" ? "en" : "pt-BR";
  const overlay = byId("orientationOverlay");
  overlay.replaceChildren();
  put(overlay, turnPhone());
  const labels = {
    orientationOverlay: "Vire o celular: o jogo é na horizontal",
    actionButton: "Usar estação",
    zoomIn: "Aumentar zoom",
    zoomOut: "Diminuir zoom",
  };
  Object.entries(labels).forEach(([id, text]) => byId(id).setAttribute("aria-label", t(text)));
}
translatePage();
onSettingChange((name) => name === "lang" && translatePage());

document.querySelector('link[rel="icon"]').href = ICON_ART.pizza.toCanvas().toDataURL();
