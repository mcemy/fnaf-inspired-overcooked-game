import { Pix, dithered } from "../pixel.js";
import { ACTORS } from "../sprites.js";
import { sceneSprite } from "../themes.js";
import { ICON } from "../icons.js";
import { textPix } from "../font.js";
import { t } from "../i18n.js";
import { curtain } from "./art.js";
import { spr, big, put, shadow, screen, crop, grow, range, label, dim, dark } from "./kit.js";

// ==================== CHEGADAS (níveis 1 a 5) ====================
// Cada animatrônico entra numa cena curta e depois no cartão com o nome dele.
// Ficam no lugar do aviso de texto do começo do nível (intro, em src/config.js).

// ---------- A cozinha, como no jogo ----------
const TOP = [[37, "dough", "Massa"], [105, "sauce", "Molho"], [172, "cheese", "Queijo"], [240, "pepperoni", "Bacon"], [307, "mushroom", "Cogumelo"], [370, "corn", "Milho"]];
const LOW = [[37, "oven", "Forno 1", 0], [105, "oven", "Forno 2", 2], [240, "delivery", "Entrega", 0], [307, "trash", "Lixo", 0], [370, "pepper", "Pimenta", 0]];
function station(p, [x, type, name, frame = 0], y) {
  p.stamp(spr(`station-${type}`, frame), x - 21, y - 21);
  return label(p, t(name), x, y + 16, { outline: true });
}
function kitchen() {
  const p = screen("k").stamp(spr(sceneSprite("kitchen", "classic")), 0, 22);
  range(13).forEach((i) => p.stamp(crop(spr("belt"), 0, 0, Math.min(31, 391 - i * 32), 9), i * 32, 100));
  TOP.forEach((s) => station(p, s, 55));
  LOW.forEach((s) => station(p, s, 155));
  return p;
}

// ---------- Cartão: o nome entra com raios atrás do personagem ----------
export function card(actor, name, { rays, color, at = 150, by = 3, flip = false, foot = 200 }) {
  const p = screen(rays[1]);
  const [cx, cy] = [at, 118];
  for (let y = 0; y < 250; y++) {
    for (let x = 0; x < 500; x++) {
      const ray = Math.floor((Math.atan2(y - cy, x - cx) / Math.PI) * 11 + 40) % 2;
      if (ray) p.px(x, y, rays[0]);
    }
  }
  p.shade(0, 0, 499, 249, rays[2], (x, y) => Math.hypot((x - cx) / 330, (y - cy) / 170) - 0.3);
  p.shade(0, 0, 499, 249, rays[3], (x, y) => 0.5 - Math.hypot((x - cx) / 130, (y - cy) / 100));
  shadow(p, cx, foot, 46);
  put(p, grow(actor, by), cx, foot + 2, flip);
  const word = big(name, name.length > 7 ? 4 : 5, color).outlined("k", 2).outlined("k", 1);
  const left = Math.min(488 - word.width, Math.max(at + 78, 372 - word.width / 2));
  p.stamp(new Pix(word.width, word.height).stamp(word, 0, 0).recolor({ "*": "k" }), left + 4, 74 + 5).stamp(word, left, 74);
  return p;
}

// ---------- Taylor: pelas portas de vaivém da cozinha ----------
export function taylorIn() {
  const p = screen("u");
  for (let y = 0; y < 150; y += 8) for (let x = -((y / 8) % 2) * 9; x < 500; x += 18) p.rect(x, y, x + 16, y + 6, "p");
  p.shade(0, 0, 499, 150, "u", (x) => Math.abs(x - 250) / 300);
  p.rect(0, 150, 499, 249, "d");
  for (let x = -300; x < 900; x += 36) p.line(250 + (x - 250) * 0.55, 150, x, 249, "b");
  [160, 174, 194].forEach((y) => p.rect(0, y, 499, y, "b"));
  // Luz do salão entrando pela porta aberta
  p.rect(176, 26, 324, 151, "k").rect(180, 30, 320, 151, "y").shade(180, 30, 320, 151, "c", (x, y) => 1 - Math.hypot((x - 250) / 80, (y - 90) / 80));
  for (let y = 150; y < 212; y++) {
    for (let x = 0; x < 500; x++) if (Math.abs(x - 250) < 70 + (y - 150) * 1.4 && dithered(x, y, 0.8 - (y - 150) / 100)) p.px(x, y, "a");
  }
  const leaf = (x0, x1, dy) => {
    p.poly([[x0, 30], [x1, 30 + dy], [x1, 151 + dy], [x0, 151]], "k");
    const [a, b] = [Math.min(x0, x1) + 2, Math.max(x0, x1) - 2];
    const edge = x1 + (x1 < x0 ? 2 : -2);
    p.poly([[x0, 32], [edge, 32 + dy], [edge, 149 + dy], [x0, 149]], "s");
    p.ell((a + b) / 2 - 8, 56, (a + b) / 2 + 8, 82, "k").ell((a + b) / 2 - 6, 58, (a + b) / 2 + 6, 80, "C");
    p.rect(a + 2, 124, b - 2, 138, "h");
  };
  leaf(180, 146, 12);
  leaf(320, 354, 12);
  const w = textPix(t("COZINHA"), "y");
  const half = Math.max(34, Math.ceil(w.width / 2) + 4);
  p.rect(250 - half, 11, 250 + half, 27, "k").rect(251 - half, 12, 249 + half, 26, "r").stamp(w, 250 - Math.floor(w.width / 2), 13);
  // Penas voando
  [[196, 70, 1], [292, 58, 0], [214, 112, 0], [306, 104, 1]].forEach(([x, y, f]) =>
    p.stamp(Pix.from(f ? "..ww\n.www\nwww.\nl..." : "ww..\nwww.\n.www\n...l").outlined("k", 1), x, y),
  );
  shadow(p, 250, 196, 34);
  put(p, grow(ACTORS.taylor[3], 2), 256, 198, true);
  return p;
}

// ---------- Caixinha: a caixa de música no escuro da cozinha ----------
const note = (c) => textPix(ICON.note, "w").recolor({ Y: c, B: "V", C: "w" });
export function boxIn() {
  const p = kitchen();
  const q = dim(dim(p));
  dark(q, [[250, 150, 120, 96]], { edge: 0.5, soft: 1.4 });
  for (let y = 20; y < 212; y++) {
    for (let x = 0; x < 500; x++) if (Math.abs(x - 250) < 10 + (y - 20) * 0.27 && y < 192 && dithered(x, y, 0.22)) q.px(x, y, "c");
  }
  for (let y = 176; y < 208; y++) {
    for (let x = 180; x < 320; x++) if (((x - 250) / 62) ** 2 + ((y - 192) / 14) ** 2 < 1) q.px(x, y, dithered(x, y, 0.5) ? "S" : "T");
  }
  shadow(q, 250, 196, 36);
  put(q, grow(ACTORS.caixinha[0], 2), 250, 198);
  [[196, 96, "v"], [292, 78, "R"], [306, 116, "v"], [206, 58, "R"]].forEach(([x, y, c]) => q.stamp(note(c), x, y));
  return q;
}

// ---------- Riff: silhueta na frente das caixas de som ----------
export function riffIn() {
  const p = screen("n");
  curtain(p, 0, 0, 499, 160, ["V", "D", "k"], 14);
  p.rect(0, 160, 499, 249, "K").rect(0, 160, 499, 161, "d");
  for (let x = -300; x < 900; x += 40) p.line(250 + (x - 250) * 0.6, 162, x, 249, "k");
  const amp = (x, y) => {
    p.rect(x, y, x + 63, y + 59, "k").rect(x + 2, y + 2, x + 61, y + 57, "u").rect(x + 2, y + 2, x + 61, y + 9, "h");
    range(5).forEach((i) => p.rect(x + 8 + i * 9, y + 4, x + 10 + i * 9, y + 7, i === 4 ? "t" : "l"));
    p.ell(x + 8, y + 12, x + 55, y + 56, "k").ell(x + 11, y + 15, x + 52, y + 53, "p").ell(x + 20, y + 24, x + 43, y + 44, "k").ell(x + 26, y + 29, x + 37, y + 39, "h");
  };
  [[40, 108], [40, 48], [106, 108], [330, 108], [396, 108], [396, 48]].forEach(([x, y]) => amp(x, y));
  // Luz por trás dele: só a silhueta
  p.shade(120, 0, 380, 200, "v", (x, y) => 0.75 - Math.hypot((x - 250) / 100, (y - 110) / 100));
  p.shade(160, 20, 340, 200, "R", (x, y) => 0.55 - Math.hypot((x - 250) / 70, (y - 110) / 74));
  range(9).forEach((i) => p.shade(0, 0, 499, 160, "R", (x, y) => (Math.abs(x - 250 - (i - 4) * (160 - y) * 0.42) < 2 ? 0.35 : 0)));
  shadow(p, 250, 200, 40);
  put(p, grow(ACTORS.riff[0].recolor({ "*": "k" }), 3), 250, 204);
  [[232, 90], [256, 90]].forEach(([x, y]) => p.rect(x, y, x + 2, y + 2, "t").px(x + 1, y + 1, "w"));
  return p;
}

// ---------- Turbo: passa voando pela faixa que pisca ----------
export function turboIn() {
  const p = kitchen();
  p.stamp(crop(kitchen(), 0, 0, 107, 249), 392, 0);
  range(22).forEach((i) => p.poly([[i * 24 - 6, 112], [i * 24 + 6, 112], [i * 24 - 2, 122], [i * 24 - 14, 122]], "y"));
  p.rect(0, 111, 499, 111, "k").rect(0, 122, 499, 122, "k").rect(0, 190, 499, 190, "k").rect(0, 201, 499, 201, "k");
  range(24).forEach((i) => p.poly([[i * 24 - 6, 191], [i * 24 + 6, 191], [i * 24 - 2, 201], [i * 24 - 14, 201]], "y"));
  p.rect(0, 123, 499, 189, "n").shade(0, 123, 499, 189, "V", (x, y) => 0.5 - Math.abs(y - 156) / 60);
  range(26).forEach((i) => {
    const y = 126 + ((i * 23) % 62);
    const x = (i * 97) % 330;
    const w = 40 + ((i * 31) % 90);
    p.rect(x, y, x + w, y, i % 3 ? "h" : "w");
  });
  const turbo = grow(ACTORS.turbo[1], 2);
  // Rastro: duas cópias apagadas atrás dele
  [[232, "V"], [262, "h"]].forEach(([x, c]) => put(p, turbo.recolor({ "*": c }), x, 192));
  put(p, turbo, 306, 192);
  label(p, t("VRUUUUM!"), 412, 140, { by: 2, c: "y", outline: true });
  return p;
}

// ---------- Gancho: o Pirate Cove, com a cortina de estrelas e a placa na frente ----------
const STAR = ["...w...", "...w...", "wwwwwww", ".wwwww.", "..www..", ".ww.ww.", ".w...w."];
function star(p, x, y, c = "w") {
  STAR.forEach((row, b) => [...row].forEach((on, a) => on === "w" && p.px(x + a - 3, y + b - 3, c)));
}
// gap: a abertura da cortina [esquerda, direita]. sign: a placa "up" ou caída
function cove({ gap = null, sign = "up" } = {}) {
  const p = screen("k");
  // Parede, faixa xadrez e piso
  for (let x = 0; x < 500; x++) p.rect(x, 0, x, 150, Math.floor(x / 12) % 2 ? "u" : "n");
  for (let x = 0; x < 500; x += 7) range(2).forEach((y) => p.rect(x, 139 + y * 6, x + 6, 144 + y * 6, (x / 7 + y) % 2 ? "l" : "k"));
  p.rect(0, 137, 499, 138, "v").rect(0, 151, 499, 152, "k");
  for (let y = 153; y < 250; y++) {
    const depth = 1 + (y - 153) / 70;
    const row = Math.floor(Math.log(depth) * 9);
    for (let x = 0; x < 500; x++) p.px(x, y, (Math.floor((x - 250) / (26 * depth) + 100) + row) % 2 ? "h" : "p");
  }
  // Palco redondo
  shadow(p, 250, 199, 150);
  p.ell(112, 166, 388, 204, "k").ell(114, 166, 386, 201, "V").ell(114, 160, 386, 192, "k").ell(116, 160, 384, 190, "d").shade(116, 160, 384, 190, "b", 0.35, ["d"]);
  range(15).forEach((i) => {
    const a = Math.PI * (0.08 + (i / 14) * 0.84);
    const [x, y] = [Math.round(250 - Math.cos(a) * 131), Math.round(178 + Math.sin(a) * 18)];
    p.rect(x, y, x + 2, y + 2, "y");
  });
  // Cortina de estrelas, com ou sem abertura
  const box = new Pix(500, 250);
  curtain(box, 138, 46, 362, 178, ["v", "V", "D"], 12);
  [[156, 74], [186, 104], [160, 138], [212, 70], [214, 140], [190, 164], [288, 72], [318, 100], [342, 72], [290, 136], [340, 142], [312, 162], [240, 108], [264, 156], [262, 84]].forEach(([x, y]) => star(box, x, y, "w"));
  p.rect(136, 46, 364, 178, "k").stamp(box, 0, 0);
  const open = (y) => {
    if (!gap) return null;
    const bow = Math.sin(((y - 46) / 132) * Math.PI) * 5;
    return [Math.round(gap[0] - bow), Math.round(gap[1] + bow)];
  };
  for (let y = 58; y < 179; y++) {
    const o = open(y);
    if (o) p.rect(o[0], y, o[1], y, "k").rect(o[0] - 4, y, o[0] - 1, y, "v").rect(o[1] + 1, y, o[1] + 4, y, "v");
    else p.rect(250, y, 250, y, "k");
  }
  // Moldura de madeira e o letreiro
  [[126, 137], [363, 374]].forEach(([a, b]) => p.rect(a - 1, 40, b + 1, 182, "k").rect(a, 41, b, 181, "d").rect(a, 41, a + 2, 181, "T").rect(b - 2, 41, b, 181, "b"));
  p.rect(120, 34, 380, 58, "k").rect(121, 35, 379, 57, "V").rect(121, 35, 379, 36, "v");
  for (let x = 121; x < 379; x += 20) p.ell(x, 48, x + 18, 64, "V").shade(x, 58, x + 18, 64, "D", 0.5, ["V"]);
  const word = big("PIRATE COVE", 2, "y");
  const w = word.width + 22;
  const x0 = Math.round(250 - w / 2);
  p.stamp(new Pix(w, 28).rect(0, 0, w - 1, 27, "b", 2).rect(1, 1, w - 2, 3, "T").rect(0, 24, w - 1, 27, "K", 1).stamp(word, 11, 1).outlined("k", 1), x0, 22);
  // Leme na parede, barril e baú
  const wheel = new Pix(56, 56);
  const spokes = (r) =>
    range(8).forEach((i) => {
      const a = (i / 8) * Math.PI * 2;
      wheel.line(28, 28, 28 + Math.cos(a) * r, 28 + Math.sin(a) * r, "T", 3);
    });
  spokes(25);
  wheel.ell(10, 10, 46, 46, "d").ell(15, 15, 41, 41, null);
  spokes(15);
  wheel.ell(23, 23, 33, 33, "a").ell(26, 26, 30, 30, "b");
  p.stamp(wheel.outlined("k", 1), 36, 56);
  const barrel = new Pix(40, 48).ell(2, 0, 37, 10, "d").rect(2, 5, 37, 42, "d", 3).ell(2, 36, 37, 46, "d");
  [9, 16, 23, 30].forEach((x) => barrel.rect(x, 6, x, 44, "b"));
  barrel.rect(1, 13, 38, 16, "s").rect(1, 33, 38, 36, "s").ell(4, 1, 35, 8, "b").shade(28, 6, 38, 44, "b", 0.5, ["d"]);
  p.stamp(barrel.outlined("k", 1), 416, 140);
  // A placa: em pé ou derrubada. Cresce com o texto (em inglês é outro tamanho)
  const sorry = big(t("DESCULPE!"), 1, "t");
  const out = big(t("FORA DE SERVIÇO"), 1, "k");
  const bw = Math.max(118, out.width + 14, sorry.width + 14);
  const board = new Pix(bw, 40).rect(0, 0, bw - 1, 39, "c", 2).rect(0, 35, bw - 1, 39, "S", 1);
  board.stamp(sorry, Math.round(bw / 2 - sorry.width / 2), 4).stamp(out, Math.round(bw / 2 - out.width / 2), 18);
  if (sign === "up") {
    shadow(p, 180, 207, 50);
    p.line(150, 200, 144, 208, "b", 3).line(210, 200, 216, 208, "b", 3);
    p.stamp(board.outlined("k", 1), Math.round(179 - bw / 2), 162);
  } else {
    // Caída no chão, vista de lado
    const flat = new Pix(bw + 32, 22);
    for (let y = 0; y < 18; y++) for (let x = 0; x < bw; x++) flat.px(x + Math.round((18 - y) * 0.9) + 4, y + 1, board.get(x, Math.floor(y * 2.2)) ?? "c");
    p.stamp(flat.outlined("k", 1), Math.round(121 - bw / 2), 190);
  }
  return { p, open };
}
// A cortina esconde o lado esquerdo dele: ele sai pela abertura, para a direita
function foxIn(p, open, art, x, foot) {
  const left = Math.round(x - art.width / 2);
  const top = foot - art.height + 1;
  for (let y = 0; y < art.height; y++) {
    for (let a = 0; a < art.width; a++) {
      const c = art.get(a, y);
      const o = open(Math.min(178, Math.max(58, top + y)));
      if (c && left + a >= o[0]) p.px(left + a, top + y, c);
    }
  }
}
const NIGHT = { r: "i", t: "m", i: "m", T: "d", S: "T", d: "b", b: "K" };
export const coveClosed = () => cove().p;
export function covePeek() {
  const { p, open } = cove({ gap: [226, 288] });
  // No escuro, ele põe a cara e o gancho para fora
  const q = dim(p);
  foxIn(q, open, grow(ACTORS.gancho[0], 2).recolor(NIGHT), 272, 184);
  dark(q, [[250, 120, 215, 130]], { edge: 0.8, soft: 2.2 });
  return q;
}
export function coveOut() {
  const { p, open } = cove({ gap: [196, 318], sign: "down" });
  const q = dim(p);
  shadow(q, 290, 188, 52);
  foxIn(q, open, grow(ACTORS.gancho[3], 2), 290, 190);
  dark(q, [[250, 122, 215, 130]], { edge: 0.8, soft: 2.2 });
  return q;
}
