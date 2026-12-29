import { Pix } from "./pixel.js";

// ==================== COELHO NA CADEIRA (desenhos) ====================
// Pelúcia velha, amarelo esverdeado, quase do tamanho do Freddy. Fica numa cadeira e,
// nos apagões, sai andando na direção de alguém (src/animatronics.js).
// Cada pose é um esqueleto simples: cabeça, tronco, braços e pernas.
const W = 44;
const H = 54;
const range = (n) => Array.from({ length: n }, (_, i) => i);

function head(p, cx, cy, { tilt = 0, look = [0, 0], back = false } = {}) {
  // Orelhas: a esquerda em pé, a direita dobrada; tilt inclina as duas
  const t = tilt * 3;
  p.poly([[cx - 7, cy - 5], [cx - 3, cy - 5], [cx - 3 + t, cy - 19], [cx - 6 + t, cy - 20], [cx - 8 + t, cy - 17]], "j");
  if (!back) p.line(cx - 5, cy - 6, cx - 5 + t, cy - 17, "R");
  p.poly([[cx + 2, cy - 5], [cx + 6, cy - 5], [cx + 6 + t, cy - 13], [cx + 12 + t, cy - 10], [cx + 13 + t, cy - 7], [cx + 10 + t, cy - 7], [cx + 4 + t, cy - 14]], "j");
  if (!back) p.line(cx + 4, cy - 6, cx + 4 + t, cy - 12, "R");
  p.ell(cx - 9, cy - 7, cx + 9, cy + 8, "j").shade(cx - 9, cy + 3, cx + 9, cy + 8, "J", 0.5, ["j"]);
  if (back) {
    // De costas: só a nuca, com a costura descendo
    p.line(cx, cy - 6, cx, cy + 6, "J");
    range(5).forEach((i) => p.px(cx - 1, cy - 5 + i * 3, "K").px(cx + 1, cy - 5 + i * 3, "K"));
    return p;
  }
  p.ell(cx - 7, cy + 1, cx + 7, cy + 8, "q");
  // Olhos enormes, pupila de um pixel
  [cx - 6, cx + 2].forEach((x) => p.ell(x, cy - 4, x + 4, cy + 1, "w").px(x + 2 + look[0], cy - 2 + look[1], "k"));
  p.rect(cx - 1, cy + 1, cx + 1, cy + 1, "R");
  // Sorriso cheio de dentes
  p.rect(cx - 6, cy + 3, cx + 6, cy + 6, "k").px(cx - 7, cy + 2, "k").px(cx + 7, cy + 2, "k");
  range(7).forEach((i) => p.px(cx - 6 + i * 2, cy + 3, "w").px(cx - 5 + i * 2, cy + 6, "l"));
  p.rect(cx - 4, cy + 4, cx + 4, cy + 5, "m");
  // Costura na testa
  p.line(cx - 4, cy - 6, cx + 4, cy - 6, "J").px(cx - 3, cy - 7, "K").px(cx, cy - 7, "K").px(cx + 3, cy - 7, "K");
  return p;
}

const limb = (p, x0, y0, x1, y1, w = 3) => p.line(x0, y0, x1, y1, "j", w);
const paw = (p, x, y) => p.ell(x - 2, y - 2, x + 2, y + 2, "j").px(x, y + 1, "J");
function foot(p, x, y, sole = false) {
  p.ell(x - 4, y - 3, x + 4, y + 1, "j").shade(x - 4, y, x + 4, y + 1, "J", 0.6, ["j"]);
  if (sole) p.ell(x - 2, y - 2, x + 2, y, "q");
  return p;
}
function body(p, x0, y0, x1, y1, back = false) {
  p.ell(x0, y0, x1, y1, "j").shade(x0, (y0 + y1) / 2 + 2, x1, y1, "J", 0.5, ["j"]);
  if (back) p.ell((x0 + x1) / 2 - 2, y1 - 6, (x0 + x1) / 2 + 2, y1 - 2, "q");
  else p.ell(x0 + 3, y0 + 3, x1 - 3, y1 - 1, "q").shade(x0, (y0 + y1) / 2 + 3, x1, y1, "j", 0.4, ["q"]);
  return p;
}
const dirt = (p) => p.shade(0, 0, p.width - 1, p.height - 1, "J", (x, y) => ((x * 5 + y * 3) % 11 === 0 ? 0.6 : 0), ["j", "q"]);

// Em pé. A ordem é a dos quadros do sprite "coelho".
const POSES = [
  // Andando, um passo e o outro
  (p) => {
    limb(p, 18, 38, 15, 49, 4); foot(p, 15, 52); limb(p, 25, 38, 28, 45, 4); foot(p, 29, 47);
    body(p, 13, 26, 30, 42); limb(p, 15, 30, 9, 38); paw(p, 9, 38); limb(p, 28, 30, 34, 24); paw(p, 34, 24);
    head(p, 22, 18, { look: [1, 0] });
  },
  (p) => {
    limb(p, 18, 38, 15, 45, 4); foot(p, 14, 47); limb(p, 25, 38, 28, 49, 4); foot(p, 29, 52);
    body(p, 13, 27, 30, 43); limb(p, 15, 31, 9, 25); paw(p, 9, 25); limb(p, 28, 31, 34, 39); paw(p, 34, 39);
    head(p, 22, 19, { look: [1, 0] });
  },
  // Agachado, as mãos nos joelhos, espiando
  (p) => {
    limb(p, 16, 44, 12, 49, 4); foot(p, 12, 52); limb(p, 28, 44, 32, 49, 4); foot(p, 32, 52);
    body(p, 12, 34, 32, 50); limb(p, 14, 38, 13, 46); paw(p, 13, 46); limb(p, 30, 38, 31, 46); paw(p, 31, 46);
    head(p, 22, 29, { look: [0, -1], tilt: -1 });
  },
  // Congelado de braços abertos
  (p) => {
    limb(p, 18, 38, 13, 49, 4); foot(p, 13, 52); limb(p, 26, 38, 31, 49, 4); foot(p, 31, 52);
    body(p, 13, 26, 31, 42); limb(p, 15, 30, 5, 22); paw(p, 5, 22); limb(p, 29, 30, 39, 22); paw(p, 39, 22);
    head(p, 22, 18, { tilt: 1 });
  },
  // Torto, um braço pendurado e o outro acenando
  (p) => {
    limb(p, 18, 38, 17, 49, 4); foot(p, 17, 52); limb(p, 26, 38, 27, 49, 4); foot(p, 27, 52);
    body(p, 13, 26, 31, 42); limb(p, 15, 30, 10, 45); paw(p, 10, 46); limb(p, 29, 30, 36, 16); paw(p, 36, 15);
    head(p, 20, 18, { tilt: -1, look: [-1, 1] });
  },
  // Sentado no chão, pernas para a frente
  (p) => {
    body(p, 13, 32, 31, 47); limb(p, 15, 36, 8, 47); paw(p, 8, 48); limb(p, 29, 36, 36, 47); paw(p, 36, 48);
    foot(p, 17, 52, true); foot(p, 27, 52, true);
    head(p, 22, 25, { tilt: 1, look: [0, 1] });
  },
  // De costas, olhando a parede
  (p) => {
    limb(p, 18, 38, 18, 49, 4); foot(p, 18, 52); limb(p, 26, 38, 26, 49, 4); foot(p, 26, 52);
    limb(p, 15, 30, 11, 42); paw(p, 11, 42); limb(p, 29, 30, 33, 42); paw(p, 33, 42);
    body(p, 13, 26, 31, 42, true);
    head(p, 22, 18, { back: true });
  },
];
// Quadros andando, e as poses em que ele pode congelar quando a luz volta
export const RABBIT_WALK = [0, 1];
export const RABBIT_FROZEN = [2, 3, 4, 5, 6];

export function rabbitFrames() {
  return POSES.map((draw) => {
    const p = new Pix(W, H);
    draw(p);
    return dirt(p).outlined("k", 1);
  });
}

// A cadeira, vazia (pose -1) ou com ele sentado: 0 parado, 1 cabeça de lado,
// 2 debruçado olhando para cima
function chair(pose) {
  const p = new Pix(W, H + 6);
  const o = 6;
  const empty = pose < 0;
  const tilt = pose === 1 ? 1 : 0;
  p.rect(9, 10 + o, 11, 47 + o, "d").rect(32, 10 + o, 34, 47 + o, "d").rect(8, 9 + o, 35, 12 + o, "d").rect(9, 10 + o, 34, 10 + o, "T").rect(9, 20 + o, 34, 21 + o, "b");
  if (!empty) {
    const low = pose === 2 ? 3 : 0;
    body(p, 13, 24 + o + low, 31, 39 + o);
    limb(p, 15, 28 + o + low, 9, 37 + o); paw(p, 8, 38 + o); limb(p, 29, 28 + o + low, 35, 37 + o); paw(p, 36, 38 + o);
  }
  p.rect(6, 37 + o, 37, 40 + o, "T").rect(6, 37 + o, 37, 37 + o, "S").rect(6, 41 + o, 37, 41 + o, "d");
  p.rect(7, 41 + o, 9, 53 + o, "d").rect(34, 41 + o, 36, 53 + o, "d");
  if (!empty) {
    limb(p, 17, 38 + o, 17, 44 + o, 4); foot(p, 17, 47 + o, true); limb(p, 27, 38 + o, 27, 44 + o, 4); foot(p, 27, 47 + o, true);
    head(p, 22 + tilt * 2, 17 + o + (pose === 2 ? 4 : 0), { tilt, look: pose === 2 ? [0, -1] : [tilt, 0] });
  }
  return dirt(p).outlined("k", 1);
}
// Quadro 0: vazia; 1 a 3: com ele sentado
export const chairFrames = () => [-1, 0, 1, 2].map(chair);

// Jumpscare: o rosto enche a tela, de boca aberta. jaw 0: a boca quase fechando
// (o pesadelo alterna os dois quadros).
export function scaryRabbit(jaw = 1) {
  const p = new Pix(130, 130);
  const up = (1 - jaw) * 8;
  // Orelhas: a esquerda em pé, a direita dobrada para o lado
  p.ell(28, 0, 46, 52, "j").rect(35, 6, 39, 44, "R");
  p.ell(78, 6, 96, 48, "j").rect(85, 12, 89, 42, "R");
  p.poly([[82, 12], [94, 8], [124, 22], [126, 34], [116, 34], [100, 22]], "j").line(98, 15, 120, 27, "R", 3);
  p.ell(8, 30, 122, 128, "j").shade(8, 100, 122, 128, "J", 0.55, ["j"]);
  // Costura na testa
  p.line(36, 42, 94, 40, "J", 2);
  range(8).forEach((i) => p.rect(39 + i * 7, 37, 40 + i * 7, 45, "K"));
  // Olhos enormes em órbitas escuras, pupila pequena
  [[18, 48], [74, 48]].forEach(([x, y]) => {
    p.ell(x - 2, y - 2, x + 40, y + 34, "J").ell(x, y, x + 38, y + 32, "k").ell(x + 2, y + 2, x + 36, y + 30, "w").shade(x + 2, y + 20, x + 36, y + 30, "l", 0.6, ["w"]);
    p.rect(x + 17, y + 13, x + 20, y + 16, "k");
  });
  p.ell(57, 80, 73, 89, "R").rect(61, 82, 64, 83, "P");
  // Boca escancarada, duas fileiras de dentes
  p.ell(20, 90, 110, 126 - up, "k").ell(32, 100, 98, 124 - up, "m").ell(48, 108, 82, 124 - up, "i");
  range(10).forEach((i) => {
    const x = 26 + i * 8;
    p.poly([[x, 93], [x + 7, 93], [x + 3, 104 + (i % 2) * 3]], i % 3 === 1 ? "l" : "w");
  });
  range(7).forEach((i) => {
    const x = 38 + i * 8;
    p.poly([[x, 123 - up], [x + 7, 123 - up], [x + 3, 113 - up - (i % 2) * 3]], i % 4 === 2 ? "l" : "w");
  });
  p.shade(0, 0, 129, 129, "J", (x, y) => ((x * 5 + y * 3) % 13 === 0 ? 0.7 : 0), ["j"]);
  return p.outlined("k", 0);
}

// ==================== FILHOTES (só no pesadelo) ====================
// Miniatura do Freddy do pesadelo. frame 1: bracinhos para cima.
export function cub(frame = 0) {
  const p = new Pix(18, 20);
  p.ell(1, 2, 5, 6, "d").ell(12, 2, 16, 6, "d").ell(2, 3, 15, 14, "d").shade(2, 9, 15, 14, "b", 0.5, ["d"]);
  p.rect(5, 0, 12, 1, "k").rect(3, 2, 14, 2, "k");
  p.rect(4, 6, 6, 8, "k").rect(11, 6, 13, 8, "k").px(5, 7, "t").px(12, 7, "t");
  p.rect(4, 10, 13, 13, "k");
  range(5).forEach((i) => p.px(4 + i * 2, 10, "c").px(5 + i * 2, 13, "c"));
  p.rect(5, 14, 12, 18, "d").rect(7, 15, 10, 17, "h").rect(7, 16, 10, 16, "k");
  if (frame) p.rect(1, 10, 3, 14, "b").rect(14, 10, 16, 14, "b");
  else p.rect(1, 13, 4, 16, "b").rect(13, 13, 16, 16, "b");
  p.rect(5, 18, 7, 19, "b").rect(10, 18, 12, 19, "b");
  return p.outlined("k", 1);
}
