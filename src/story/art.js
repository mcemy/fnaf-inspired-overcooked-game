import { Pix, dithered } from "../pixel.js";

// ==================== CENÁRIOS E GENTE DA HISTÓRIA ====================
export const VIEW = { width: 500, height: 250 };
const range = (n) => Array.from({ length: n }, (_, i) => i);

// ---------- Gente ----------
// Sentada, de costas, olhando o palco. y é a altura do ombro
export function backOf({ hair = "b", shirt = "B", skin = "P", hat = null, long = false, big = false, arms = false }) {
  const p = new Pix(32, 40);
  const s = big ? 1 : 0;
  // Ombros e braços
  p.ell(7 - s, 23 - s, 24 + s, 44, shirt).shade(7 - s, 30, 24 + s, 40, "k", 0.25);
  if (arms) [[4, 8], [27, 23]].forEach(([a, b]) => p.line(b, 27, a, 14, shirt, 3).rect(a, 11, a + 2, 14, skin));
  // Orelhas, cabeça e cabelo
  p.ell(8 - s, 15, 11, 19, skin).ell(20, 15, 23 + s, 19, skin);
  p.ell(9 - s, 9 - s, 22 + s, 23, hair);
  p.rect(13, 22, 18, 24, skin);
  if (long) p.ell(8 - s, 12, 23 + s, 28, hair);
  p.shade(9 - s, 16, 22 + s, 28, "k", 0.22, [hair]);
  if (hat) {
    p.poly([[11, 11 - s], [21, 11 - s], [16, 0]], hat[0]);
    [3, 6, 9].forEach((y) => p.shade(8, y, 24, y, hat[1], 1, [hat[0]]));
    p.ell(15, 0, 17, 2, "w");
  }
  return p.outlined("k");
}

// De frente. mood: happy, sad ou wow. arms: comemorando
export function kid({ hair = "b", shirt = "t", skin = "P", hat = null, mood = "happy", arms = false, long = false, legs = null }) {
  const p = new Pix(32, 40);
  if (long) p.ell(6, 10, 25, 30, hair);
  p.rect(10, 26, 21, legs ? 33 : 39, shirt, 2).rect(12, 25, 19, 27, skin);
  if (legs) p.rect(11, 34, 14, 37, legs).rect(17, 34, 20, 37, legs).rect(10, 37, 14, 38, "K").rect(17, 37, 21, 38, "K");
  if (arms) [[3, 9], [26, 20]].forEach(([a, b]) => p.line(b, 28, a, 17, shirt, 3).rect(a, 13, a + 2, 17, skin));
  else [[7, 9], [22, 24]].forEach(([a, b]) => p.rect(a, 28, b, 35, shirt).rect(a, 36, b, 38, skin));
  p.ell(7, 10, 24, 26, skin).shade(7, 25, 24, 26, { P: "S", S: "T", d: "b" }[skin] ?? "S", 0.5, [skin]);
  // Franja
  const top = new Pix(32, 40).ell(6, 7, 25, 25, hair);
  for (let y = 7; y < 15; y++) for (let x = 6; x < 26; x++) if (top.get(x, y) && (y < 13 || x < 8 || x > 23)) p.px(x, y, hair);
  [[11, 0], [18, 1]].forEach(([x, i]) => {
    p.rect(x, 16, x + 2, 19, "w").rect(x + (i ? 0 : 1), 17, x + (i ? 1 : 2), 19, "k");
    if (mood === "sad") p.line(x - 1, 15 - (i ? 1 : -0), x + 3, 15 - (i ? -0 : 1), "K");
  });
  if (mood === "happy") p.rect(13, 21, 18, 21, "K").rect(14, 22, 17, 23, "i");
  else if (mood === "wow") p.ell(14, 21, 17, 24, "i");
  else p.rect(14, 22, 17, 22, "K").px(13, 23, "K").px(18, 23, "K");
  if (hat) {
    p.poly([[10, 11], [22, 11], [16, 0]], hat[0]);
    [3, 6, 9].forEach((y) => p.shade(8, y, 24, y, hat[1], 1, [hat[0]]));
    p.ell(15, 0, 17, 2, "w");
  }
  return p.outlined("k");
}

// O funcionário sem a máscara: boné e avental da pizzaria. Mesmo tamanho do Freddy.
// head: false deixa só o corpo com a fantasia · costume: do pescoço para baixo já é urso
export function worker({ frame = 0, back = false, reach = false, costume = false, mood = "worried", cap: [cap1, cap2, cap3] = ["o", "d", "y"] } = {}) {
  const p = new Pix(32, 42);
  const h = frame % 2;
  const [suit, dark, belly] = costume ? ["d", "b", "S"] : ["r", "i", "w"];
  [[10, 0], [17, 1]].forEach(([x]) => p.rect(x, 33, x + 4, 38, costume ? "b" : "N").rect(x - 1, 38, x + 5, 40, costume ? "d" : "K", 1));
  p.rect(9, 24, 22, 35, suit, 2).shade(9, 24, 11, 35, dark, 0.5, [suit]);
  if (back) p.rect(12, 24, 13, 33, "w").rect(18, 24, 19, 33, "w").rect(10, 30, 21, 31, "w");
  else if (costume) p.ell(11, 26, 20, 35, belly);
  else p.rect(11, 27, 20, 36, "w", 1).shade(11, 32, 20, 36, "l", 0.5, ["w"]).rect(13, 30, 18, 30, "s");
  const arm = (x, up) => {
    if (up) p.line(x, 26, x + (x > 16 ? 6 : -6), 20, suit, 3).rect(x + (x > 16 ? 6 : -6), 17, x + (x > 16 ? 9 : -3), 20, costume ? "T" : "P");
    else p.rect(x, 25, x + 3, 30, suit).rect(x, 31, x + 3, 33, costume ? "T" : "P");
  };
  arm(5, false);
  arm(23, reach);
  // Cabeça
  p.ell(8, 9 + h, 23, 24 + h, "P");
  p.ell(6, 15 + h, 9, 19 + h, "P");
  if (back) p.ell(8, 9 + h, 23, 22 + h, "K").rect(12, 22 + h, 19, 24 + h, "P");
  else {
    p.rect(8, 12 + h, 10, 18 + h, "K");
    [13, 19].forEach((x) => p.rect(x, 14 + h, x + 2, 18 + h, "w").rect(x + 1, 15 + h, x + 2, 17 + h, "k"));
    if (mood === "worried") p.line(12, 13 + h, 15, 12 + h, "K").line(19, 12 + h, 22, 13 + h, "K").rect(15, 21 + h, 19, 21 + h, "K").px(14, 22 + h, "K");
    else p.rect(12, 12 + h, 15, 12 + h, "K").rect(19, 12 + h, 22, 12 + h, "K").rect(14, 20 + h, 20, 20 + h, "K").rect(15, 21 + h, 19, 22 + h, "i");
  }
  // Boné da pizzaria
  const cap = new Pix(32, 42).ell(7, 4 + h, 24, 20 + h, cap1);
  for (let y = 4 + h; y < 11 + h; y++) for (let x = 7; x < 25; x++) if (cap.get(x, y)) p.px(x, y, cap1);
  p.shade(7, 4 + h, 12, 10 + h, cap2, 0.4, [cap1]).shade(14, 4 + h, 20, 6 + h, cap3, 0.5, [cap1]);
  if (back) p.rect(12, 9 + h, 19, 10 + h, cap2).rect(13, 10 + h, 18, 10 + h, "K");
  else p.rect(16, 10 + h, 28, 11 + h, cap1 === "o" ? "t" : cap2).rect(8, 10 + h, 16, 11 + h, cap2).poly([[14, 6 + h], [19, 6 + h], [16, 10 + h]], "y").px(16, 7 + h, "r");
  return p.outlined("k");
}

// Só a silhueta, contra a luz da porta
export function manager() {
  const p = new Pix(74, 100);
  // Pernas, barriga e ombros
  p.rect(22, 72, 31, 97, "k").rect(37, 72, 46, 97, "k").rect(17, 95, 31, 99, "k", 1).rect(37, 95, 51, 99, "k", 1);
  p.ell(14, 34, 54, 80, "k").rect(18, 28, 50, 60, "k", 5);
  // Um braço na prancheta e o outro apontando
  p.line(19, 34, 9, 52, "k", 7).line(10, 54, 20, 60, "k", 6);
  p.line(48, 32, 66, 38, "k", 6).rect(64, 38, 73, 40, "k").rect(63, 36, 69, 43, "k", 1);
  p.poly([[4, 46], [22, 42], [26, 62], [8, 66]], "k");
  // Cabeça e chapéu
  p.rect(28, 20, 40, 32, "k").ell(23, 6, 45, 28, "k");
  p.rect(16, 11, 52, 13, "k", 1).rect(24, 0, 44, 11, "k", 2);
  // Fio de luz nas beiradas
  const lit = new Pix(p.width, p.height).stamp(p, 0, 0);
  for (let y = 0; y < p.height; y++) for (let x = 0; x < p.width; x++) if (p.get(x, y) && !p.get(x - 1, y) && dithered(x, y, 0.7)) lit.px(x, y, "d");
  // Gravata torta
  lit.poly([[33, 32], [37, 32], [36, 52], [33, 56], [31, 50]], "n");
  return lit;
}

// ---------- Salão ----------
const FLAGS = [["t", "r"], ["y", "a"], ["Y", "B"], ["G", "g"], ["R", "v"]];
function flags(p, x0, x1, y, drop) {
  for (let x = x0; x <= x1; x++) p.px(x, y + Math.round(Math.sin(((x - x0) / (x1 - x0)) * Math.PI) * drop), "l");
  range(Math.floor((x1 - x0) / 15)).forEach((i) => {
    const x = x0 + 2 + i * 15;
    const top = y + 1 + Math.round(Math.sin(((x + 6 - x0) / (x1 - x0)) * Math.PI) * drop);
    const [face, dark] = FLAGS[i % 5];
    p.poly([[x, top], [x + 11, top], [x + 5, top + 12]], face).poly([[x + 6, top], [x + 11, top], [x + 6, top + 10]], dark);
  });
}
export function curtain(p, x0, y0, x1, y1, [light, base, dark], fold = 7) {
  for (let x = x0; x <= x1; x++) {
    const phase = (x - x0) % fold;
    p.rect(x, y0, x, y1, phase === 0 ? dark : phase < 3 ? base : phase === 3 ? light : base);
    if (phase > 4) p.shade(x, y0, x, y1, dark, 0.5);
  }
  return p;
}
export const STAGE_BOX = { left: 128, right: 372, floor: 136 };

// closed: cortina do palco fechada
export function hall({ closed = false } = {}) {
  const p = new Pix(VIEW.width, VIEW.height);
  const { left, right, floor } = STAGE_BOX;
  // Parede listrada, faixa xadrez e piso
  for (let x = 0; x < 500; x++) p.rect(x, 0, x, 118, Math.floor(x / 10) % 2 ? "N" : "B");
  p.shade(0, 0, 499, 118, "N", (x, y) => 0.55 - y / 110);
  for (let x = 0; x < 500; x += 6) for (let y = 0; y < 2; y++) p.rect(x, 106 + y * 6, x + 5, 111 + y * 6, (x / 6 + y) % 2 ? "w" : "k");
  p.rect(0, 104, 499, 105, "r").rect(0, 118, 499, 119, "k");
  for (let y = 120; y < 250; y++) {
    // Piso em perspectiva: as fileiras engordam perto da gente
    const depth = 1 + (y - 120) / 90;
    const row = Math.floor(Math.log(depth) * 11);
    for (let x = 0; x < 500; x++) p.px(x, y, (Math.floor((x - 250) / (26 * depth) + 100) + row) % 2 ? "S" : "T");
  }
  p.shade(0, 120, 499, 250, "d", (x, y) => 0.5 - (y - 120) / 60);
  p.shade(0, 120, 499, 250, "b", (x) => Math.abs(x - 250) / 420 - 0.32);

  // Palco
  p.rect(left - 8, 14, right + 8, floor + 26, "k");
  curtain(p, left - 6, 16, right + 6, floor, closed ? ["t", "r", "i"] : ["i", "m", "k"]);
  if (!closed) p.shade(left, 30, right, floor, "i", (x, y) => 0.9 - Math.hypot((x - 250) / 120, (y - 90) / 70), ["m", "k"]);
  p.rect(left - 6, floor, right + 6, floor + 13, "d").rect(left - 6, floor, right + 6, floor, "S");
  for (let x = left; x < right; x += 17) p.rect(250 + Math.round((x - 250) * 1.02), floor + 1, 250 + Math.round((x - 250) * 1.02), floor + 13, "b");
  p.shade(left, floor + 1, right, floor + 13, "T", (x) => 0.7 - Math.abs(x - 250) / 130, ["d"]);
  p.rect(left - 6, floor + 14, right + 6, floor + 25, "b").rect(left - 6, floor + 14, right + 6, floor + 15, "a");
  for (let x = left; x < right + 4; x += 12) p.ell(x, floor + 18, x + 3, floor + 21, "y").px(x + 1, floor + 18, "w");
  if (!closed) {
    curtain(p, left - 6, 16, left + 16, floor, ["t", "r", "i"], 6);
    curtain(p, right - 16, 16, right + 6, floor, ["t", "r", "i"], 6);
    p.rect(left - 6, 84, left + 13, 87, "y").rect(right - 13, 84, right + 6, 87, "y");
    range(24).forEach((i) => p.rect(left + 17 - Math.floor(i / 3), 88 + i * 2, left + 17, 89 + i * 2, "m").rect(right - 17, 88 + i * 2, right - 17 + Math.floor(i / 3), 89 + i * 2, "m"));
  }
  // Bandô com franja dourada
  p.rect(left - 6, 16, right + 6, 27, "r");
  range(11).forEach((i) => {
    const x = left - 6 + i * 23.4;
    p.ell(x, 16, x + 22, 38, "y").ell(x, 14, x + 22, 36, "r").shade(x, 22, x + 22, 36, "i", 0.4, ["r"]);
  });
  p.rect(left - 6, 14, right + 6, 17, "a");
  return p;
}

// Cantinho do Gancho: cortina roxa fechada. gap: abertura por onde ele espia
export function foxCorner(sign, { gap = 0 } = {}) {
  const p = new Pix(90, 116);
  p.rect(0, 0, 89, 115, "k").rect(2, 2, 87, 10, "d").rect(2, 2, 87, 3, "T").rect(2, 11, 6, 113, "d").rect(83, 11, 87, 113, "d");
  curtain(p, 7, 11, 82, 108, ["v", "V", "D"], 8);
  if (gap) p.rect(44 - gap, 20, 44 + gap, 108, "k", 3);
  p.rect(44, 11, 44, 108, "k").rect(2, 109, 87, 113, "b");
  [[16, 30], [66, 24], [26, 84], [62, 78], [14, 62], [72, 52]].forEach(([x, y]) => p.rect(x, y - 2, x, y + 2, "y").rect(x - 2, y, x + 2, y, "y").px(x, y, "w"));
  const w = sign.width + 8;
  const x = Math.round(45 - w / 2);
  p.line(45, 40, x + 3, 50, "l").line(45, 40, x + w - 4, 50, "l");
  p.rect(x, 50, x + w - 1, 64, "k").rect(x + 1, 51, x + w - 2, 63, "c").stamp(sign, x + 4, 50);
  return p;
}

export function poster(face, title) {
  const p = new Pix(74, 62).rect(0, 0, 73, 61, "k").rect(1, 1, 72, 60, "a").rect(3, 3, 70, 58, "y");
  p.shade(3, 3, 70, 58, "a", (x, y) => ((Math.atan2(y - 34, x - 36) * 6) % 2 + 2) % 2 > 1 ? 1 : 0);
  p.stamp(face, Math.round(37 - face.width / 2), 5);
  p.rect(3, 44, 70, 58, "r").stamp(title, Math.round(37 - title.width / 2), 45);
  return p;
}

// Mesa com toalha xadrez e a pizza em cima
export function table({ pizza = true, width = 86 } = {}) {
  const p = new Pix(width + 4, 46);
  p.ell(2, 4, width + 1, 26, "w");
  p.shade(2, 4, width + 1, 26, "t", (x, y) => ((Math.floor(x / 5) + Math.floor(y / 3)) % 2 ? 1 : 0), ["w"]);
  const top = new Pix(p.width, p.height).stamp(p, 0, 0);
  range(14).forEach((i) => range(p.width).forEach((x) => p.get(x, 15) && x > 1 + i / 3 && x < width + 2 - i / 3 && p.px(x, 15 + i + Math.round(Math.sqrt(Math.max(0, 1 - ((x - width / 2 - 1.5) / (width / 2)) ** 2)) * 11), (Math.floor(x / 5) + Math.floor(i / 5)) % 2 ? "r" : "l")));
  p.stamp(top, 0, 0);
  if (pizza) {
    const c = width / 2 + 1;
    p.ell(c - 18, 6, c + 18, 21, "s").ell(c - 16, 6, c + 16, 19, "T").ell(c - 14, 7, c + 14, 17, "y");
    [[-9, 9], [0, 8], [8, 10], [-3, 13], [6, 14], [-11, 13]].forEach(([x, y]) => p.ell(c + x, y, c + x + 3, y + 2, "r"));
  }
  return p.outlined("k");
}

export function micStand() {
  const p = new Pix(12, 44);
  p.rect(5, 8, 6, 40, "l").rect(1, 40, 10, 42, "s", 1).ell(3, 1, 8, 8, "s").shade(3, 1, 8, 8, "h", 0.5);
  return p.outlined("k");
}

export function balloon(c, dark) {
  const p = new Pix(18, 50);
  p.ell(2, 1, 15, 17, c).shade(2, 9, 15, 17, dark, 0.5, [c]).rect(5, 4, 6, 7, "w").poly([[7, 17], [11, 17], [9, 21]], dark);
  range(28).forEach((i) => p.px(9 + Math.round(Math.sin(i / 5) * 1.4), 21 + i, "l"));
  return p.outlined("k");
}

export function spark(p, x, y, size, colors = ["w", "y", "o"]) {
  const [core, mid, out] = colors;
  range(8).forEach((i) => {
    const angle = (i / 8) * Math.PI * 2 + 0.3;
    const far = i % 2 ? size : size * 0.55;
    p.line(x, y, x + Math.cos(angle) * far, y + Math.sin(angle) * far, i % 2 ? out : mid);
  });
  p.rect(x - 2, y - 2, x + 2, y + 2, mid, 1).rect(x - 1, y - 1, x + 1, y + 1, core);
  return p;
}
