import { Pix } from "../pixel.js";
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
