import { Pix } from "../pixel.js";
import { ACTORS } from "../sprites.js";
import { t } from "../i18n.js";
import { kid, worker } from "./art.js";
import { freddy, big, put, shadow, screen, crop, grow, range, label, bubble, confetti } from "./kit.js";

// ==================== FINAL DO NÍVEL 10 ====================
// O relógio chega às 6 da manhã, a banda cerca o cozinheiro e descobre quem ele é.
// Entra antes da tela de vitória (src/scenes/results.js).
const PARTY = [["y", "t"], ["Y", "w"], ["R", "v"], ["G", "y"]];

// ---------- O salão de dia, com bandeirinhas ----------
export function clubHall({ day = false, sign = null } = {}) {
  const p = screen("k");
  for (let x = 0; x < 500; x++) p.rect(x, 0, x, 132, Math.floor(x / 12) % 2 ? "i" : "r");
  p.shade(0, 0, 499, 132, "m", (x, y) => 0.5 - y / 130);
  p.rect(0, 118, 499, 132, "k");
  for (let x = 0; x < 500; x += 7) range(2).forEach((y) => p.rect(x, 119 + y * 6, x + 6, 124 + y * 6, (x / 7 + y) % 2 ? "w" : "k"));
  p.rect(0, 116, 499, 118, "y").rect(0, 132, 499, 133, "k");
  for (let y = 134; y < 250; y++) {
    const depth = 1 + (y - 134) / 80;
    const row = Math.floor(Math.log(depth) * 11);
    for (let x = 0; x < 500; x++) p.px(x, y, (Math.floor((x - 250) / (26 * depth) + 100) + row) % 2 ? "S" : "T");
  }
  p.shade(0, 134, 499, 250, "d", (x, y) => 0.35 - (y - 134) / 80);
  // Janelas: amanhecendo ou de noite
  [70, 382].forEach((x) => {
    p.rect(x - 3, 27, x + 50, 92, "k").rect(x - 1, 29, x + 48, 90, "d").rect(x + 2, 32, x + 45, 87, day ? "Y" : "N");
    if (day) {
      p.shade(x + 2, 32, x + 45, 87, "R", (a, b) => (b - 40) / 50)
        .shade(x + 2, 60, x + 45, 87, "y", (a, b) => (b - 62) / 26)
        .ell(x + 14, 72, x + 34, 92, "c")
        .rect(x + 2, 88, x + 45, 90, "d");
    } else {
      p.shade(x + 2, 32, x + 45, 87, "n", 0.5).px(x + 10, 40, "w").px(x + 34, 52, "w").px(x + 22, 66, "c").ell(x + 28, 36, x + 38, 46, "c").ell(x + 25, 35, x + 35, 45, "N");
    }
    p.rect(x + 23, 32, x + 24, 87, "d").rect(x + 2, 58, x + 45, 59, "d").rect(x - 4, 91, x + 51, 94, "T").rect(x - 4, 95, x + 51, 95, "k");
  });
  // Bandeirinhas
  const FLAGS = [["t", "r"], ["y", "a"], ["Y", "B"], ["G", "g"], ["R", "v"]];
  range(33).forEach((i) => {
    const x = i * 15 + 2;
    const sag = Math.round(Math.abs(Math.sin((x / 500) * Math.PI * 3)) * 9) + 11;
    p.rect(x - 2, sag - 1, x + 13, sag - 1, "l")
      .poly([[x, sag], [x + 11, sag], [x + 5, sag + 11]], FLAGS[i % 5][0])
      .poly([[x + 6, sag], [x + 11, sag], [x + 6, sag + 9]], FLAGS[i % 5][1]);
  });
  if (sign) {
    const word = big(sign, 2, "t");
    const w = word.width + 20;
    const x = Math.round(250 - w / 2);
    p.line(x + 6, 40, x + 6, 22, "l").line(x + w - 6, 40, x + w - 6, 22, "l");
    p.stamp(new Pix(w, 27).rect(0, 0, w - 1, 26, "c", 1).rect(0, 24, w - 1, 26, "S", 1).stamp(word, 11, 1).outlined("k", 1), x, 38);
  }
  return p;
}

export function pizza(p, c, y, { candles = 0 } = {}) {
  p.ell(c - 18, y - 2, c + 18, y + 11, "k").ell(c - 17, y - 1, c + 17, y + 10, "s").ell(c - 15, y - 1, c + 15, y + 8, "T").ell(c - 13, y, c + 13, y + 6, "y");
  [[-9, 2], [-1, 1], [7, 2], [-5, 4], [4, 4]].forEach(([a, b]) => p.rect(c + a, y + b, c + a + 2, y + b + 1, "r"));
  range(candles).forEach((i) => {
    const x = c - (candles - 1) * 2.5 + i * 5;
    p.rect(x, y - 6, x + 1, y + 1, ["Y", "R", "w", "G", "v"][i % 5]).rect(x, y - 9, x + 1, y - 7, "y").px(x, y - 10, "o");
  });
  return p;
}

// Mesa comprida de festa, com toalha xadrez
export function longTable(p, x, y, w, { pizzas = [], cloth = ["t", "r"], h = 46 } = {}) {
  const top = new Pix(w + 2, h + 4);
  for (let a = 1; a <= w; a++) {
    for (let b = 1; b < h; b++) {
      const upper = b < 15;
      const check = (Math.floor(a / 7) + Math.floor(b / (upper ? 4 : 6))) % 2;
      top.px(a, b, check ? (upper ? cloth[0] : cloth[1]) : upper ? "w" : "l");
    }
  }
  // Barra em ondas
  for (let a = 1; a <= w; a++) for (let b = h - 4; b < h; b++) if (Math.abs((a % 14) - 7) > (h - b) * 1.7 + 1) top.px(a, b, null);
  top.rect(1, 15, w, 15, "s");
  p.shade(x, y + h - 2, x + w, y + h + 6, "k", 0.45);
  p.stamp(top.outlined("k"), x, y);
  pizzas.forEach((c) => pizza(p, c, y + 2));
  return p;
}

// ---------- 1. O relógio ----------
// Os números rolam como num relógio de fichas
export function clock(time, turning) {
  const p = screen("k");
  p.shade(0, 0, 499, 211, turning ? "N" : "n", (x, y) => 0.9 - Math.hypot((x - 250) / 280, (y - 104) / 130));
  if (turning) {
    range(16).forEach((i) => {
      const a = (i / 16) * Math.PI * 2;
      p.poly([[250, 104], [250 + Math.cos(a) * 420, 104 + Math.sin(a) * 420], [250 + Math.cos(a + 0.18) * 420, 104 + Math.sin(a + 0.18) * 420]], "B");
    });
    p.shade(0, 0, 499, 211, "k", (x, y) => 1.2 - Math.hypot((x - 250) / 190, (y - 100) / 80));
  }
  const digit = (ch, x, c) => {
    p.rect(x, 52, x + 57, 145, "k").rect(x + 1, 53, x + 56, 144, "p").rect(x + 3, 55, x + 54, 142, "u").rect(x + 3, 98, x + 54, 99, "k");
    const art = big(ch, 9, c);
    p.stamp(art, x + 29 - Math.round((art.width - 9) / 2), 45);
    p.rect(x + 3, 98, x + 54, 98, "k").rect(x - 2, 94, x + 1, 103, "s").rect(x + 56, 94, x + 59, 103, "s");
  };
  const [a, b, c] = time;
  const color = turning ? "y" : "w";
  digit(a, 118, color);
  p.rect(186, 78, 193, 85, color).rect(186, 112, 193, 119, color);
  digit(b, 202, color);
  digit(c, 270, color);
  label(p, "AM", 356, 128, { by: 3, c: turning ? "y" : "s" });
  return p;
}

// 6:00, com sinos, confete e as crianças comemorando
export function six() {
  const p = clock("600", true);
  range(90).forEach((i) => {
    const [x, y] = [(i * 137) % 500, 14 + ((i * 89) % 150)];
    if (x > 108 && x < 406 && y > 44 && y < 150) return;
    p.rect(x, y, x + (i % 2 ? 3 : 1), y + (i % 2 ? 1 : 3), ["t", "y", "Y", "G", "R", "w", "o"][i % 7]);
  });
  // Crianças comemorando, de costas para a luz
  const looks = [{ hair: "b", shirt: "t" }, { hair: "k", shirt: "y", skin: "d", hat: PARTY[2] }, { hair: "a", shirt: "R", hat: PARTY[0] }, { hair: "K", shirt: "G" }, { hair: "o", shirt: "Y", hat: PARTY[3] }, { hair: "k", shirt: "v", skin: "d" }, { hair: "i", shirt: "g", hat: PARTY[1] }, { hair: "K", shirt: "o" }];
  range(13).forEach((i) => put(p, kid({ ...looks[i % 8], arms: true, mood: i % 2 ? "happy" : "wow" }), 20 + i * 38, 214 + (i % 2) * 5));
  [[52, 30], [430, 30]].forEach(([x, y], i) => {
    const bell = new Pix(30, 30);
    bell.ell(6, 4, 23, 26, "a").rect(3, 20, 26, 23, "a").rect(3, 24, 26, 24, "d").rect(13, 0, 16, 4, "d").ell(11, 24, 18, 29, "d").shade(6, 4, 12, 20, "c", 0.6, ["a"]);
    p.stamp(bell.outlined("k", 1), x, y, { flip: Boolean(i) });
  });
  return p;
}

// ---------- 2. A banda cerca o "Freddy" antes de descobrir quem ele é ----------
export function ring() {
  const p = clubHall({ day: true });
  p.shade(190, 10, 310, 206, "c", (x, y) => (Math.abs(x - 250) < 24 + y / 8 ? 0.28 : 0));
  [[118, 22], [180, 16], [332, 24]].forEach(([x, w]) => shadow(p, x, 199, w));
  put(p, ACTORS.riff[0], 118, 200);
  put(p, ACTORS.taylor[0], 180, 198);
  put(p, ACTORS.gancho[0], 336, 200, true);
  shadow(p, 250, 201, 28);
  put(p, grow(freddy("classic", 0), 2), 250, 202);
  // Gotas de suor
  [[222, 116], [282, 122]].forEach(([x, y]) => p.ell(x, y, x + 3, y + 5, "C").px(x + 1, y - 1, "C"));
  return p;
}

// ---------- 3. Ele tira a cabeça da fantasia ----------
const headOff = () => crop(freddy("classic", 0), 0, 0, 27, 21);
export function unmask() {
  const p = clubHall({ day: true });
  [[96, 22], [160, 18], [352, 24], [416, 16]].forEach(([x, w]) => shadow(p, x, 199, w));
  put(p, ACTORS.riff[0], 96, 200);
  put(p, ACTORS.taylor[0], 160, 198);
  put(p, ACTORS.gancho[0], 352, 200, true);
  put(p, kid({ hair: "k", shirt: "y", skin: "d", hat: PARTY[2], mood: "wow", legs: "B" }), 416, 200);
  // Ele, com a cabeça da fantasia na mão
  p.shade(190, 10, 310, 206, "c", (x, y) => (Math.abs(x - 250) < 24 + y / 8 ? 0.28 : 0));
  shadow(p, 250, 199, 28);
  put(p, grow(worker({ costume: true, reach: true, mood: "happy" }), 2), 244, 202);
  p.stamp(grow(headOff(), 2), 262, 112);
  ["", "!", "!?", "?!"].forEach((s, i) => label(p, s, [100, 162, 348, 416][i], [140, 150, 136, 150][i], { by: 2, c: "y", outline: true }));
  bubble(p, 92, 120, t("Você é gente?!"));
  return p;
}

// ---------- 4. Todo mundo comendo pizza ----------
export function dinner() {
  const p = clubHall({ day: true, sign: t("OBRIGADO!") });
  put(p, ACTORS.gancho[0], 80, 172);
  put(p, ACTORS.taylor[0], 142, 168);
  put(p, kid({ hair: "a", shirt: "R", hat: PARTY[0], long: true }), 194, 168);
  put(p, ACTORS.riff[0], 328, 172, true);
  put(p, worker({ costume: true, mood: "happy", frame: 0 }), 246, 172);
  put(p, kid({ hair: "k", shirt: "y", skin: "d", hat: PARTY[2] }), 384, 168);
  put(p, kid({ hair: "b", shirt: "G", hat: PARTY[1] }), 430, 168);
  longTable(p, 30, 158, 440, { pizzas: [88, 170, 330, 412] });
  put(p, headOff(), 281, 171);
  confetti(p, 40, 120);
  return p;
}
