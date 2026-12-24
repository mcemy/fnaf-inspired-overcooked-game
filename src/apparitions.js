import { Pix } from "./pixel.js";
import { C, PX, snap } from "./engine.js";
import { load, range, freddyScare, GOLDEN_FUR } from "./sprites.js";
import { box, drawCharacter, drawShadow } from "./draw.js";

// ==================== APARIÇÕES ====================
// Os desenhos dos segredos (src/secrets.js)

// ---------- Sombra do Riff ----------
// De pé, de frente e sem a guitarra: um vulto preto em que só os olhos e os dentes
// brilham. Quadros: 0-1 parado, 2 com a imagem rasgada.
export const RIFF_SHADOW = { width: 44, height: 60, originX: 22, originY: 47, idle: 2, torn: 2 };

function riffShadow(frame) {
  const p = new Pix(RIFF_SHADOW.width, RIFF_SHADOW.height);
  const h = frame % 2;

  // Pernas e pés
  [[15, 12], [25, 24]].forEach(([leg, foot]) => {
    p.rect(leg, 44, leg + 3, 55, "k");
    p.ell(foot, 53, foot + 7, 58, "k");
  });
  // Braços compridos, caídos ao lado do corpo
  [[9, 7], [31, 33]].forEach(([x, hand]) => {
    p.rect(x, 31, x + 3, 45, "k", 1);
    p.ell(hand, 43, hand + 4, 49, "k");
  });
  // Tronco, com a gravata quase sumindo no escuro
  p.ell(13, 28, 30, 48, "k");
  p.poly([[22, 31], [17, 28], [17, 35]], "u").poly([[22, 31], [27, 28], [27, 35]], "u");

  // Orelhas: uma em pé, a outra com a ponta caída
  p.ell(13, 1 + h, 19, 18 + h, "k").rect(16, 5 + h, 16, 13 + h, "u");
  p.ell(25, 3 + h, 31, 18 + h, "k").rect(28, 8 + h, 28, 13 + h, "u");
  p.ell(27, 2 + h, 36, 8 + h, "k");
  // Cabeça e bochechas
  p.ell(11, 12 + h, 32, 29 + h, "k").ell(12, 20 + h, 31, 31 + h, "k");
  p.shade(11, 12 + h, 20, 18 + h, "u", (x, y) => 0.7 - (x + y - 24 - h) / 14);

  // Olhos e sorriso acesos
  [15, 24].forEach((x) => p.ell(x, 17 + h, x + 4, 22 + h, "w"));
  p.line(15, 25 + h, 17, 27 + h, "w").line(28, 25 + h, 26, 27 + h, "w").rect(17, 27 + h, 26, 27 + h, "w");
  p.rect(19, 27 + h, 21, 30 + h, "w").rect(22, 27 + h, 24, 30 + h, "w").rect(22, 28 + h, 22, 30 + h, "s");

  if (frame !== RIFF_SHADOW.torn) return p;
  // Faixas que escorregam para o lado, como numa fita ruim
  const torn = new Pix(p.width, p.height);
  for (let y = 0; y < p.height; y++) {
    const slip = [0, 5, 0, -4, 0, 3][Math.floor(y / 5) % 6];
    for (let x = 0; x < p.width; x++) if (p.get(x, y)) torn.px(x + slip, y, p.get(x, y));
  }
  return torn;
}
load("riff-shadow", range(3).map(riffShadow));

// ---------- Pelúcia dourada ----------
// Sentada no chão. O ponto de luz dos olhos é desenhado à parte: segue alguém.
export const PLUSH = { width: 30, height: 34, originX: 15, originY: 21 };
const PLUSH_EYES = [6, 19];
const PLUSH_EYE_Y = 9;

function plush() {
  const p = new Pix(PLUSH.width, PLUSH.height);
  // Orelhas, corpo e barriga
  [[3, 5], [20, 22]].forEach(([x, inner]) => p.ell(x, 5, x + 6, 11, "a").ell(inner, 7, inner + 2, 9, "c"));
  p.ell(8, 18, 21, 31, "a").shade(8, 25, 21, 31, "o", 0.5);
  p.ell(11, 21, 18, 30, "c");
  // Braços moles e pernas curtas, com a sola virada para a frente
  [[4, 21], [20, 21]].forEach(([x, y]) => p.ell(x, y, x + 5, y + 8, "a").shade(x, y + 5, x + 5, y + 8, "o", 0.5));
  [3, 18].forEach((x) => p.ell(x, 25, x + 8, 32, "o").ell(x, 24, x + 8, 31, "a").ell(x + 2, 26, x + 6, 30, "c"));

  // Cabeça grande e focinho
  p.ell(4, 6, 25, 22, "a");
  p.shade(4, 17, 25, 22, "o", 0.5, ["a"]).shade(7, 8, 13, 11, "y", 0.5, ["a"]);
  p.ell(9, 14, 20, 21, "c");
  p.rect(13, 14, 16, 15, "k").px(14, 14, "s");
  // Boca e costuras de linha
  p.rect(14, 16, 14, 18, "b").rect(11, 19, 18, 19, "b");
  [11, 14, 18].forEach((x) => p.px(x, 20, "b"));
  [23, 25, 27, 29].forEach((y) => p.px(14, y, "d"));
  [[22, 11], [23, 13], [22, 15]].forEach(([x, y]) => p.px(x, y, "d").px(x + 1, y, "d"));

  // Olhos de botão
  PLUSH_EYES.forEach((x) => p.rect(x, PLUSH_EYE_Y, x + 4, PLUSH_EYE_Y + 4, "k", 1));

  // Gravata e cartola roxas
  p.rect(10, 22, 12, 25, "v").rect(17, 22, 19, 25, "v").rect(13, 23, 16, 24, "h");
  p.rect(9, 6, 20, 7, "v").rect(11, 1, 18, 5, "v").rect(11, 5, 18, 5, "k").rect(12, 2, 12, 3, "R");

  return p.outlined("k");
}
load("golden-plush", plush());

// target: para onde ela olha
export function drawPlush({ x, y }, target) {
  drawShadow(x, y + 23);
  drawCharacter("golden-plush", PLUSH, 0, 1, { x, y });
  const top = y + (PLUSH_EYE_Y - PLUSH.originY) * PX;
  const angle = Math.atan2(target.y - top, target.x - x);
  const look = (amount) => Math.round(1.5 + amount * 1.2) * PX;
  PLUSH_EYES.forEach((eye) => {
    const left = x + (eye - PLUSH.originX) * PX;
    box(snap(left + look(Math.cos(angle))), snap(top + look(Math.sin(angle))), PX * 2, PX * 2, C.white);
  });
}

// O rosto que pula de dentro dela: olhos vazios, com um ponto de luz
load("golden-scare", freddyScare().recolor({ ...GOLDEN_FUR, r: "k", y: "w" }));
