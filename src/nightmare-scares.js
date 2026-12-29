import { Pix, dithered } from "./pixel.js";
import { ball } from "./nightmare-art.js";
import { load } from "./sprites.js";
import { scaryRabbit } from "./rabbit-art.js";

// ==================== JUMPSCARES DOS NIGHTMARES ====================
// O rosto que pula na tela. open: 0 com a boca fechando, 1 escancarada: alternar os dois
// faz a mandíbula bater. SCARE.middle é a altura do meio do rosto.
export const SCARE = { width: 130, height: 176, middle: 100 };
const TOP = 34;

// As contas começam na testa: y negativo é onde ficam orelhas e cartola
class Sheet extends Pix {
  constructor() {
    super(SCARE.width, SCARE.height);
  }
  px(x, y, c) {
    return super.px(x, y + TOP, c);
  }
  // Uma peça com contorno grosso, por cima do que já existe
  part(draw, thick = 1) {
    let q = new Sheet();
    draw(q);
    for (let i = 0; i < thick; i++) q = q.outlined("k");
    q.data.forEach((c, i) => c !== null && (this.data[i] = c));
    return this;
  }
  ball(...at) {
    return this.part((q) => ball(q, ...at), 2);
  }
}
const triangle = (p, x, y, w, h, c = "w") => p.part((q) => q.poly([[x, y], [x + w, y], [x + w / 2, y + h]], c).poly([[x + w * 0.6, y], [x + w, y], [x + w / 2, y + h]], c === "w" ? "l" : "s"));
// Fileira de dentes numa curva. h negativo aponta para cima; os caninos são maiores
function row(p, x0, x1, y, count, h, { bend = 8, c = "w" } = {}) {
  const w = (x1 - x0) / count;
  for (let i = 0; i < count; i++) {
    const side = (i + 0.5) / count - 0.5;
    const canine = i === 1 || i === count - 2 ? 1.45 : i % 2 ? 1.1 : 0.85;
    triangle(p, x0 + i * w, y - bend * (side * 2) ** 2, w - 1, h * canine, c);
  }
}
// Olho aceso no fundo do buraco. side: 1 no da esquerda
function eye(p, x, y, side, lid, [c, core]) {
  p.part((q) => q.ell(x, y, x + 34, y + 30, "k"), 2);
  p.ell(x + 5, y + 5, x + 29, y + 26, "n");
  // Brilho pontilhado em volta
  for (let j = -9; j <= 9; j++) for (let i = -9; i <= 9; i++) if (Math.hypot(i, j) < 9 && dithered(x + i, y + j + 40, 0.75 - Math.hypot(i, j) / 11)) p.px(x + 17 + i, y + 17 + j, c);
  p.ell(x + 13, y + 13, x + 21, y + 21, c).ell(x + 15, y + 15, x + 19, y + 19, core).rect(x + 17, y + 17, x + 17, y + 17, "k");
  const at = (v) => (side > 0 ? x + v : x + 34 - v);
  // A pálpebra não passa da beirada da cabeça
  const brow = new Sheet().poly([[at(-4), y - 3], [at(38), y - 3], [at(38), y + 13], [at(20), y + 7], [at(-4), y + 1]], lid).outlined("k");
  brow.data.forEach((c, i) => {
    const row = Math.floor(i / SCARE.width), col = i % SCARE.width;
    if (c && [-5, 0, 5].every((d) => p.get(col + d, row)) && p.get(col, row - 4)) p.data[i] = c;
  });
  return p;
}
// Pele arrancada, com placa e parafusos
function gash(p, points) {
  p.part((q) => q.poly(points, "h"), 2);
  const xs = points.map((v) => v[0]), ys = points.map((v) => v[1]);
  const [x, y] = [Math.min(...xs), Math.min(...ys)], [w, h] = [Math.max(...xs) - x, Math.max(...ys) - y];
  for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) if (p.get(i, j + TOP) === "h") {
    if ((j - y) % 6 === 2) p.px(i, j, "p");
    else if ((j - y) % 6 === 3) p.px(i, j, "s");
  }
  return p.ell(x + w * 0.4, y + h * 0.4, x + w * 0.4 + 4, y + h * 0.4 + 4, "l").px(x + w * 0.4 + 2, y + h * 0.4 + 2, "k");
}
const crack = (p, pts) => { pts.slice(1).forEach(([x, y], i) => p.line(...pts[i], x, y, "k", i ? 1 : 2)); return p; };
const wire = (p, pts, c) => p.part((q) => pts.slice(1).forEach(([x, y], i) => q.line(...pts[i], x, y, c, 2)));

// Mandíbula, garganta e as duas fileiras de dentes de baixo
function maw(p, open, low, { x0 = 20, x1 = 109 } = {}) {
  const o = open * 14;
  p.ball(x0, 66 + o, x1, 124 + o, low);
  p.part((q) => q.ell(x0 + 3, 48, x1 - 3, 114 + o, "k"), 1);
  p.ell(x0 + 18, 74, x1 - 18, 110 + o, "m").ell(x0 + 28, 88, x1 - 28, 110 + o, "i").ell(x0 + 32, 96, x1 - 32, 112 + o, "r");
  // Hastes da mandíbula e a boca de metal, lá dentro
  p.part((q) => q.rect(x0 + 2, 58, x0 + 7, 88 + o, "s").rect(x1 - 7, 58, x1 - 2, 88 + o, "h"));
  row(p, x0 + 24, x1 - 24, 80, 7, 8, { bend: 3, c: "l" });
  row(p, x0 + 24, x1 - 24, 106 + o, 7, -8, { bend: 6, c: "l" });
  row(p, x0 + 6, x1 - 5, 116 + o, 9, -17, { bend: 14 });
}
const PURPLE = ["R", "v", "V"], YELLOW = ["y", "L", "A"], ORANGE = ["a", "o", "d"], RED = ["t", "r", "i"], WHITE = ["w", "l", "s"];
const nose = (p, x0 = 50, x1 = 79, y = 38) => p.ell(x0, y, x1, y + 17, "k").ell(x0 + 6, y + 3, x0 + 13, y + 6, "h");

function taylor(open) {
  const p = new Sheet();
  [[28, -20, 34], [57, -32, 61], [86, -20, 86]].forEach(([x, y, stem]) => p.part((q) => q.rect(stem, y + 26, stem + 5, 12, "s")).ball(x, y, x + 15, y + 32, YELLOW));
  maw(p, open, ORANGE);
  p.ball(8, 0, 121, 74, YELLOW);
  p.ball(16, 42, 113, 76, ORANGE);
  p.ball(38, 34, 91, 66, ORANGE).ell(52, 46, 57, 49, "K").ell(73, 46, 78, 49, "K");
  row(p, 20, 111, 74, 10, 19, { bend: 9 });
  eye(p, 18, 12, 1, "O", ["l", "w"]); eye(p, 77, 12, -1, "O", ["r", "c"]);
  gash(p, [[30, 2], [46, -2], [52, 8], [44, 14], [36, 10], [26, 16]]); gash(p, [[100, 44], [118, 38], [116, 54], [106, 60]]);
  crack(p, [[74, 2], [70, 12], [78, 20], [73, 30]]); crack(p, [[14, 40], [24, 46], [20, 54], [30, 58]]);
  wire(p, [[8, 30], [-2, 22], [4, 12]], "B"); wire(p, [[118, 24], [126, 14], [120, 4]], "r");
  return p;
}
function riff(open) {
  const p = new Sheet();
  p.ball(26, -34, 46, 20, PURPLE).part((q) => q.ell(32, -26, 40, 12, "V"));
  p.part((q) => q.line(86, 10, 92, -8, "s", 5)).ball(80, -4, 100, 16, PURPLE);
  p.ball(88, -30, 128, -8, PURPLE).part((q) => q.ell(98, -24, 120, -14, "V"));
  maw(p, open, ["v", "V", "D"]);
  p.ball(10, 2, 119, 74, PURPLE);
  p.ball(24, 40, 105, 77, WHITE);
  row(p, 22, 109, 75, 10, 19, { bend: 9 });
  eye(p, 20, 14, 1, "V", ["R", "w"]); eye(p, 75, 14, -1, "V", ["R", "w"]);
  nose(p);
  gash(p, [[94, 44], [116, 36], [114, 54], [104, 66], [98, 58]]); gash(p, [[46, 0], [66, 2], [60, 12], [50, 10]]);
  crack(p, [[80, 4], [74, 14], [82, 20], [76, 32]]); crack(p, [[14, 44], [22, 50], [18, 60]]);
  [[-6, 46, 22, 52], [-6, 58, 22, 58]].forEach(([a, b, c, d]) => p.line(a, b, c, d, "k").line(129 - a, b, 129 - c, d, "k"));
  wire(p, [[10, 28], [0, 18], [6, 6]], "r"); wire(p, [[118, 24], [127, 16], [122, 6]], "B");
  return p;
}
function gancho(open) {
  const p = new Sheet();
  p.part((q) => q.poly([[0, -34], [48, 0], [36, 34], [8, 22]], "r").poly([[10, -18], [38, 4], [32, 22], [14, 14]], "m"), 2);
  p.part((q) => q.poly([[129, -34], [81, 0], [93, 34], [121, 22]], "r").poly([[119, -18], [91, 4], [97, 22], [115, 14]], "h").line(100, 0, 112, 8, "s", 2), 2);
  p.part((q) => q.poly([[40, 8], [42, -16], [54, -2], [60, -26], [70, -4], [82, -18], [88, 8]], "t"), 2);
  maw(p, open, ["r", "i", "m"]);
  p.ball(12, 0, 117, 72, RED);
  p.part((q) => q.poly([[18, 34], [-2, 50], [10, 52], [2, 66], [16, 64], [14, 78], [36, 66]], "r"), 2).part((q) => q.poly([[111, 34], [131, 50], [119, 52], [127, 66], [113, 64], [115, 78], [93, 66]], "i"), 2);
  p.rect(20, 36, 34, 62, "r").rect(95, 36, 109, 62, "i");
  p.ball(28, 34, 101, 77, ["S", "T", "d"]);
  row(p, 22, 109, 75, 10, 20, { bend: 9 });
  eye(p, 20, 10, 1, "i", ["y", "c"]); eye(p, 75, 10, -1, "i", ["y", "c"]);
  // O tapa-olho, arrebentado e levantado
  p.part((q) => q.line(16, 2, 118, 20, "n", 3).poly([[80, -8], [112, -2], [108, 14], [92, 16], [80, 8]], "n"), 1).line(86, -3, 102, 0, "h");
  nose(p, 48, 81, 30);
  gash(p, [[34, 54], [48, 50], [52, 62], [42, 70], [34, 66]]); gash(p, [[100, 48], [114, 44], [112, 58], [104, 62]]);
  crack(p, [[58, 0], [64, 10], [58, 18], [66, 28]]);
  wire(p, [[14, 26], [2, 20], [6, 8]], "B"); wire(p, [[70, -20], [78, -32], [88, -28]], "r");
  return p;
}
function turbo(open) {
  const p = new Sheet();
  p.ball(2, -14, 38, 22, WHITE).ell(11, -5, 29, 13, "v").ball(91, -14, 127, 22, WHITE); gash(p, [[102, -6], [118, -4], [116, 12], [104, 12]]);
  maw(p, open, ["v", "V", "D"]);
  p.ball(10, 0, 119, 74, WHITE);
  p.ball(16, 38, 113, 77, PURPLE);
  p.ell(18, 42, 36, 58, "t").ell(93, 42, 111, 58, "t");
  row(p, 20, 109, 75, 10, 19, { bend: 9 });
  eye(p, 20, 12, 1, "s", ["Y", "C"]); eye(p, 75, 12, -1, "s", ["Y", "C"]);
  nose(p, 50, 79, 34);
  p.part((q) => q.rect(40, -32, 89, -2, "n").rect(28, -2, 101, 5, "n").rect(40, -12, 89, -4, "v").rect(44, -28, 48, -14, "p"), 2);
  gash(p, [[92, 8], [110, 14], [114, 28], [104, 26], [98, 18]]); crack(p, [[24, 10], [34, 16], [28, 24]]); crack(p, [[86, 50], [94, 60], [88, 66], [96, 72]]);
  wire(p, [[10, 34], [0, 26], [6, 14]], "B"); wire(p, [[118, 34], [127, 28], [122, 14]], "r");
  return p;
}
function caixinha(open) {
  const p = new Sheet(), o = open * 12;
  p.part((q) => q.rect(54, 100, 75, 140, "n"));
  p.ball(10, -16, 119, 118 + o, ["w", "w", "l"]);
  [(x) => x, (x) => 129 - x].forEach((x) => {
    const box = (a, b) => [Math.min(x(a), x(b)), Math.max(x(a), x(b))];
    const [l, r] = box(20, 58); p.part((q) => q.ell(l, 6, r, 50, "k"), 1);
    const [l2, r2] = box(34, 44); p.ell(l2, 24, r2, 34, "s").ell(l2 + 2, 26, r2 - 2, 32, "w");
    const [l3, r3] = box(34, 45); p.rect(l3, 48, r3, 78, "v").rect(x(34), 48, x(34), 78, "V").rect(x(45), 48, x(45), 78, "V");
  });
  // Sorriso de orelha a orelha
  const grin = new Pix(130, 176).ell(14, 34 + TOP, 115, 112 + o + TOP, "k").ell(8, 6 + TOP, 121, 74 + TOP, null);
  grin.data.forEach((c, i) => c && (p.data[i] = c));
  const throat = new Pix(130, 176).ell(34, 60 + TOP, 95, 108 + o + TOP, "m").ell(20, 26 + TOP, 109, 88 + TOP, null);
  throat.data.forEach((c, i) => c && (p.data[i] = c));
  row(p, 22, 109, 77, 13, 13, { bend: 17 }); row(p, 30, 101, 109 + o, 11, -13, { bend: 16 });
  crack(p, [[78, -14], [70, 2], [80, 10], [72, 20]]); crack(p, [[70, 2], [60, 6]]); crack(p, [[108, 60], [98, 70], [106, 80]]);
  // Garras chegando pelos lados
  [(x) => x, (x) => 129 - x].forEach((x) => [[2, 64], [10, 54], [18, 62], [26, 78]].forEach(([a, y]) => p.part((q) => q.poly([[x(a - 4), 134], [x(a - 4), y + 14], [x(a), y], [x(a + 4), y + 14], [x(a + 4), 134]].map(([u, v]) => [u, v]), "n"), 1).line(x(a), y + 2, x(a), y + 20, "w", 2)));
  return p;
}
function fredbear(open, { tone = ["L", "A", "O"], low = ["A", "O", "K"], muzzle = ["y", "L", "A"], hat = PURPLE, lid = "O", inner = "O" } = {}) {
  const p = new Sheet();
  [0, 93].forEach((x) => p.ball(x, -18, x + 36, 18, tone).ell(x + 9, -9, x + 27, 10, inner));
  maw(p, open, low, { x0: 16, x1: 113 });
  p.ball(6, -4, 123, 74, tone);
  p.ball(20, 40, 109, 80, muzzle);
  row(p, 16, 115, 76, 11, 21, { bend: 10 });
  eye(p, 18, 10, 1, lid, ["r", "c"]); eye(p, 77, 10, -1, lid, ["r", "c"]);
  nose(p, 46, 83, 34);
  p.part((q) => q.rect(42, -34, 87, -8, hat[1]).rect(30, -8, 99, -1, hat[1]).rect(42, -16, 87, -10, hat[2]).rect(46, -32, 51, -18, hat[0]).rect(30, -8, 99, -7, hat[0]), 2);
  gash(p, [[92, 2], [110, 10], [114, 24], [102, 22], [96, 14]]); gash(p, [[14, 44], [30, 40], [36, 54], [26, 66], [16, 58]]);
  crack(p, [[64, 0], [58, 10], [66, 18], [60, 30]]); crack(p, [[98, 46], [106, 56], [98, 62], [108, 70]]);
  wire(p, [[8, 30], [-2, 20], [4, 10]], "r"); wire(p, [[120, 30], [128, 22], [124, 10]], "B");
  return p;
}
const black = (open) => fredbear(open, { tone: ["h", "u", "n"], low: ["p", "n", "k"], muzzle: ["h", "p", "u"], hat: ["c", "y", "a"], lid: "n", inner: "n" });
function cupcake(open) {
  const p = new Sheet(), o = open * 10;
  p.part((q) => q.rect(59, -18, 70, 12, "w").rect(66, -18, 70, 12, "l"), 2).part((q) => q.poly([[65, -34], [76, -18], [70, -8], [59, -8], [54, -18]], "o").poly([[65, -24], [70, -14], [65, -9], [60, -14]], "y"), 2);
  p.part((q) => q.poly([[16, 54], [113, 54], [102, 134], [27, 134]], "d").poly([[92, 54], [113, 54], [102, 134], [90, 134]], "b"), 2);
  [30, 44, 58, 72, 86].forEach((x) => p.line(x, 112, x + 2, 134, "b", 2));
  p.part((q) => q.ell(20, 50, 109, 112 + o, "k"), 1).ell(36, 72, 93, 108 + o, "m").ell(48, 86, 81, 108 + o, "r");
  row(p, 24, 106, 110 + o, 9, -18, { bend: 14 });
  p.ball(4, 0, 125, 66, PURPLE);
  p.part((q) => q.poly([[8, 46], [121, 46], [118, 62], [108, 58], [98, 72], [86, 60], [74, 70], [62, 60], [50, 72], [38, 60], [26, 70], [16, 58]], "v"), 1).rect(12, 40, 117, 50, "v");
  row(p, 22, 108, 66, 10, 19, { bend: 4 });
  [[18, 1], [77, -1]].forEach(([x]) => p.part((q) => q.ell(x, 12, x + 34, 48, "k"), 1).ell(x + 3, 15, x + 31, 45, "w").ell(x + 10, 22, x + 24, 38, "o").ell(x + 13, 26, x + 21, 34, "k").rect(x + 15, 28, x + 16, 29, "w"));
  gash(p, [[52, 4], [72, 2], [76, 12], [64, 18], [56, 14]]); crack(p, [[100, 6], [106, 14], [100, 20]]);
  return p;
}
// O coelho é o mesmo de sempre (src/rabbit-art.js), na altura dos outros
const coelho = (f) => new Pix(SCARE.width, SCARE.height).stamp(scaryRabbit(f), 0, TOP);
export const SCARES = { taylor, cupcake, riff, gancho, turbo, caixinha, fredbear, black, coelho };

// Os dois quadros de cada um (boca fechando e escancarada), desenhados na primeira vez
const loaded = new Set();
export function scareSprite(who) {
  const name = `nightmare-scare-${who}`;
  if (!loaded.has(name)) {
    loaded.add(name);
    load(name, [SCARES[who](0), SCARES[who](1)]);
  }
  return name;
}
// A mandíbula bate a cada 0,06 segundo
export const jawFrame = (age) => Math.floor(age / 0.06) % 2;
