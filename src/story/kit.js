import { Pix, dithered } from "../pixel.js";
import { PIX, load } from "../sprites.js";
import { freddySprite, FRAMES, TRAYS } from "../freddy.js";
import { textPix } from "../font.js";
import { language } from "../i18n.js";

// ==================== FERRAMENTAS DOS DESENHOS DA HISTÓRIA ====================
// As cenas são montadas com os mesmos desenhos do jogo (src/sprites.js guarda os quadros
// em PIX). Tudo em pixels de verdade: a tela inteira tem 500x250.
export const W = 500;
export const H = 250;
export const range = (n) => Array.from({ length: n }, (_, i) => i);

// Quadro de um sprite que já foi carregado
export function spr(name, frame = 0) {
  const list = PIX[name];
  if (!list) throw new Error(`Sprite ainda não carregado: ${name}`);
  return list[frame];
}

// O Freddy de cozinha. hat: -1 é a cor da própria skin
export const freddy = (skin = "classic", frame = 0, tray = "none", hat = -1) =>
  spr(freddySprite(skin, hat), TRAYS.indexOf(tray) * FRAMES + frame);

export function crop(art, x0, y0, x1, y1) {
  const q = new Pix(x1 - x0 + 1, y1 - y0 + 1);
  q.data.forEach((_, i) => (q.data[i] = art.get(x0 + (i % q.width), y0 + Math.floor(i / q.width))));
  return q;
}

// Aumenta sem borrar: cada pixel vira um quadrado de by x by
export function grow(art, by) {
  const p = new Pix(art.width * by, art.height * by);
  p.data.forEach((_, i) => (p.data[i] = art.get(Math.floor((i % p.width) / by), Math.floor(i / p.width / by))));
  return p;
}

export const big = (text, by, c) => grow(textPix(text, c), by);
// O pé do desenho fica em (x, foot)
export const put = (p, art, x, foot, flip = false) =>
  p.stamp(art, Math.round(x - art.width / 2), foot - art.height + 1, { flip });
export const shadow = (p, x, y, w = 13) =>
  p.shade(x - w, y - 3, x + w, y + 3, "k", (a, b) => (((a - x) / w) ** 2 + ((b - y) / 3) ** 2 < 1 ? 0.6 : 0));
export const screen = (c = "k") => new Pix(W, H).rect(0, 0, W - 1, H - 1, c);

// Cada desenho é feito na primeira vez que aparece, no idioma da pessoa (alguns têm
// letreiros escritos). Devolve o nome do sprite.
const made = new Set();
export function picture(name, draw) {
  const key = `story-${name}-${language()}`;
  if (!made.has(key)) {
    made.add(key);
    load(key, draw());
  }
  return key;
}

// Texto com o meio em (x, y)
export function label(p, text, x, y, { c = "w", by = 1, anchor = "center", outline = false } = {}) {
  let art = big(String(text), by, c);
  if (outline) art = art.outlined("k", 1);
  const left = anchor === "left" ? x : anchor === "right" ? x - art.width : x - art.width / 2;
  return p.stamp(art, Math.round(left), Math.round(y - art.height / 2));
}

// Balão de fala; o rabinho sai de baixo, à esquerda
export function bubble(p, x, y, text, { tail = 12, tone = "w", ink = "k" } = {}) {
  const list = Array.isArray(text) ? text : [text];
  const w = Math.max(...list.map((l) => textPix(l).width)) + 14;
  const h = 6 + list.length * 12;
  const q = new Pix(w + 2, h + 12);
  q.rect(1, 1, w, h, tone, 2).poly([[tail, h], [tail + 10, h], [tail, h + 9]], tone);
  list.forEach((l, i) => q.stamp(textPix(l, ink), 8, 3 + i * 12));
  return p.stamp(q.outlined("k"), x, y);
}

export function confetti(p, n = 70, y1 = 184) {
  const colors = ["t", "y", "Y", "G", "R", "w", "o"];
  range(n).forEach((i) => {
    const [x, y] = [(i * 137) % 500, 14 + ((i * 89) % (y1 - 14))];
    p.rect(x, y, x + (i % 2 ? 3 : 1), y + (i % 2 ? 1 : 3), colors[i % 7]);
  });
  return p;
}

// Escurece trocando cada cor por uma mais escura (sem pontinhos em cima do texto)
const DIM = { y: "a", a: "d", c: "S", o: "d", w: "l", l: "s", s: "h", h: "p", p: "u", u: "n", v: "V", V: "D", r: "i", i: "m", t: "r", R: "v", b: "K", d: "b", S: "T", T: "d", P: "T", B: "N", Y: "B", C: "Y", g: "F", G: "g", M: "G", N: "n", m: "k", n: "k" };
export const dim = (p) => p.recolor(DIM);

// Tudo no escuro, menos os círculos de luz [x, y, rx, ry]
export function dark(p, lights, { edge = 0.55, soft = 1.6, c = "k" } = {}) {
  for (let y = 0; y < p.height; y++) {
    for (let x = 0; x < p.width; x++) {
      const d = lights.length ? Math.min(...lights.map(([a, b, rx, ry]) => Math.hypot((x - a) / rx, (y - b) / ry))) : 9;
      if (dithered(x, y, (d - edge) * soft)) p.px(x, y, c);
    }
  }
  return p;
}

// Olho aceso no escuro
export const glow = (p, x, y, c = "w", halo = "y") =>
  p.rect(x - 1, y - 1, x + 1, y + 1, c).px(x - 2, y, halo).px(x + 2, y, halo).px(x, y - 2, halo).px(x, y + 2, halo);
