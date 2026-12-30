import { Pix } from "../pixel.js";
import { t } from "../i18n.js";
import { CUTSCENES } from "../story.js";
import { blockFred } from "./blocks.js";
import { put, grow, range, big, spr, picture } from "./kit.js";
// Carrega a pelúcia dourada
import "../apparitions.js";

// ==================== A NINA E A TV ====================
// Começo do final secreto (src/finale.js), antes da festa: a Nina, em casa, vê na TV
// o comercial da pizzaria, que corta para o plantão sobre os sumiços. Aí a TV chia,
// a sala apaga e a pelúcia no sofá fica olhando para ela.
// Estilo Atari, como os flashbacks: tela de 250x125 em dobro, com linhas de TV.

const tiny = () => new Pix(250, 125).rect(0, 0, 249, 124, "k");
// Linhas de TV: uma linha sim, outra não, um tom mais escura
const DARKER = { y: "a", a: "o", o: "t", t: "r", r: "i", i: "m", c: "y", w: "l", l: "s", s: "h", h: "p", p: "u", u: "n", n: "k", A: "O", L: "A", O: "K", d: "b", b: "K", T: "d", S: "T", B: "N", Y: "B", N: "n", v: "V", V: "D", K: "k", E: "u", e: "E", R: "v", D: "k" };
// extra: o que entra já em dobro (a pelúcia, com pixels menores que o resto)
function onTv(p, extra) {
  const q = grow(p, 2);
  extra(q);
  for (let y = 1; y < q.height; y += 2) for (let x = 0; x < q.width; x++) q.px(x, y, DARKER[q.get(x, y)] ?? "k");
  return q;
}

// Diminui um desenho, pulando algumas linhas e colunas
function shrink(art, by) {
  const q = new Pix(Math.round(art.width * by), Math.round(art.height * by));
  q.data.forEach((_, i) => (q.data[i] = art.get(Math.floor((i % q.width) / by), Math.floor(Math.floor(i / q.width) / by))));
  return q;
}

// ---------- Quem está na sala ----------
// A pelúcia dourada do jogo, a 3/4 do tamanho. As pupilas olham para a Nina.
// dark: a sala apagou, ela some no escuro e só os olhos continuam acesos.
function plush(dark) {
  const small = shrink(spr("golden-plush"), 0.75);
  const p = dark ? small.recolor({ A: "O", L: "A", O: "K", p: "n" }) : small;
  [10, 17].forEach((x) => p.rect(x, 15, x + 1, 16, "w"));
  return p;
}

// A Nina de costas, em pé: maria-chiquinhas e o vestido roxo
function nina() {
  const p = new Pix(22, 34);
  p.rect(5, 2, 16, 13, "K").rect(0, 6, 4, 15, "K").rect(17, 6, 21, 15, "K").rect(4, 6, 5, 8, "R").rect(16, 6, 17, 8, "R");
  p.rect(8, 14, 13, 15, "d").rect(4, 16, 17, 27, "v").rect(2, 17, 4, 24, "v").rect(17, 17, 19, 24, "v").rect(2, 25, 4, 26, "d").rect(17, 25, 19, 26, "d");
  p.rect(4, 26, 17, 27, "V").rect(6, 28, 9, 31, "d").rect(12, 28, 15, 31, "d").rect(5, 31, 9, 33, "w").rect(12, 31, 16, 33, "w");
  return p.outlined("k");
}

// Videogame antigo no chão: caixa preta com a frente de madeira, o cartucho e o controle
function oldConsole() {
  const p = new Pix(40, 16);
  p.poly([[3, 2], [26, 2], [28, 12], [1, 12]], "E").rect(1, 9, 28, 12, "d").rect(1, 9, 28, 9, "T").rect(1, 12, 28, 12, "b");
  range(5).forEach((i) => p.rect(5 + i * 4, 4, 6 + i * 4, 6, i === 2 ? "E" : "l"));
  p.rect(11, 0, 18, 4, "t").rect(12, 1, 17, 2, "y");
  p.rect(31, 10, 38, 14, "E").rect(34, 5, 35, 10, "s").rect(33, 3, 36, 5, "k").rect(32, 11, 33, 12, "r");
  p.line(31, 12, 28, 13, "k");
  return p.outlined("k");
}

// Bloquinhos de montar: uma torrezinha pela metade e peças soltas
const BRICK = { r: ["r", "i"], b: ["Y", "B"], y: ["y", "a"], g: ["G", "g"] };
function brick(p, x, y, c, w = 6) {
  const [top, side] = BRICK[c];
  p.rect(x, y, x + w - 1, y + 3, top).rect(x, y + 3, x + w - 1, y + 3, side);
  for (let i = 1; i < w - 1; i += 3) p.rect(x + i, y - 1, x + i + 1, y - 1, top);
  return p;
}
function toys() {
  const p = new Pix(52, 18);
  brick(p, 2, 13, "r", 9).px(2, 16, "k");
  brick(p, 3, 9, "b", 7);
  brick(p, 2, 5, "y", 9);
  brick(p, 18, 13, "g");
  brick(p, 27, 10, "r");
  brick(p, 34, 14, "b", 9);
  brick(p, 45, 11, "y");
  return p.outlined("k");
}

// ---------- A sala ----------
const SCREEN = [40, 13, 86, 40];
const CLASSIC = { A: "d", O: "b", L: "S", v: "k", V: "p" };
const note = (p, x, y) => p.rect(x, y, x, y + 5, "k").rect(x - 2, y + 4, x, y + 5, "k").rect(x, y, x + 2, y, "k");

// O comercial: o Freddy inteiro, cortado pela tela (cabeça, ombros e a gravata),
// olhando para a Nina, com as notas da musiquinha
function adFreddy(p) {
  const [x0, y0, x1, y1] = SCREEN;
  p.rect(x0, y0, x1, y1, "o");
  const f = blockFred().recolor(CLASSIC);
  [10, 20].forEach((x) => f.rect(x, 14, x + 1, 15, "k").rect(x + 1, 15, x + 2, 16, "l"));
  for (let y = 0; y < f.height; y++) {
    for (let x = 0; x < f.width; x++) {
      const [px, py] = [48 + x, 11 + y];
      if (f.get(x, y) && px >= x0 && px <= x1 && py >= y0 && py <= y1) p.px(px, py, f.get(x, y));
    }
  }
  [[44, 17], [46, 28], [82, 20]].forEach(([x, y]) => note(p, x, y));
}
// O comercial mostra a pizzaria: céu azul, a fachada vermelha, a placa e os balões
function adPizzeria(p) {
  const [x0, y0, x1, y1] = SCREEN;
  p.rect(x0, y0, x1, y1, "Y").rect(x0, 37, x1, y1, "l").rect(x0, 36, x1, 36, "s");
  p.rect(47, 27, 79, 36, "r").rect(45, 25, 81, 26, "i");
  p.rect(50, 29, 55, 33, "C").rect(71, 29, 76, 33, "C").rect(60, 29, 66, 36, "K").rect(63, 32, 63, 33, "y");
  const sign = big("PIZZA", 1, "r");
  p.rect(48, 15, 78, 24, "k").rect(49, 16, 77, 23, "y");
  p.stamp(sign, Math.round(63 - sign.width / 2), 14);
  p.line(84, 24, 84, 36, "w").rect(82, 18, 86, 23, "t").line(42, 26, 42, 36, "w").rect(40, 20, 44, 25, "R");
}
// Plantão do jornal: o apresentador, a foto de uma criança sumida e a faixa vermelha
function news(p) {
  const [x0, y0, x1, y1] = SCREEN;
  p.rect(x0, y0, x1, y1, "N").rect(x0, y0 + 15, x1, y1, "B");
  p.rect(46, 26, 59, 33, "E").rect(51, 26, 54, 28, "w").rect(52, 27, 53, 31, "r");
  p.rect(49, 18, 56, 25, "P").rect(49, 17, 56, 19, "b").rect(50, 21, 51, 22, "k").rect(54, 21, 55, 22, "k").rect(51, 24, 54, 24, "d");
  p.rect(63, 17, 81, 30, "l").rect(64, 18, 80, 29, "w");
  p.rect(69, 20, 74, 24, "s").rect(67, 25, 76, 29, "s");
  p.stamp(big("?", 1, "r"), 76, 15);
  p.rect(x0, 30, x1, y1, "r").rect(x0, 30, x1, 30, "t");
  const headline = big(t("SUMIÇOS"), 1, "w");
  p.stamp(headline, Math.round((x0 + x1) / 2 - headline.width / 2), 27);
}
// Chiado. seed muda os pontinhos, para ele mexer
function snow(p, seed) {
  const [x0, y0, x1, y1] = SCREEN;
  const [w, h] = [x1 - x0, y1 - y0];
  p.rect(x0, y0, x1, y1, "s");
  range(220).forEach((n) => {
    const i = n + seed * 53;
    if (i) p.rect(x0 + ((i * 37) % w), y0 + ((i * 13) % h), x0 + ((i * 37) % w) + (i % 2), y0 + ((i * 13) % h), i % 3 ? "k" : "w");
  });
}
// Os cantos redondos da tela
function roundCorners(p) {
  const [x0, y0, x1, y1] = SCREEN;
  const glass = new Pix(250, 125).rect(x0, y0, x1, y1, "x", 3);
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (!glass.get(x, y)) p.px(x, y, "k");
}

const SHOWS = { freddy: adFreddy, pizzeria: adPizzeria, news };
// show: freddy, pizzeria, news ou snow (a sala apagada; seed mexe o chiado)
function room(show, seed = 0) {
  const p = tiny();
  const lit = show !== "snow";
  // Parede listrada e rodapé
  range(13).forEach((i) => p.rect(i * 20, 0, i * 20 + 9, 66, lit ? "h" : "p").rect(i * 20 + 10, 0, i * 20 + 19, 66, lit ? "s" : "h"));
  p.rect(0, 66, 249, 69, "b");
  // Chão escuro, com pontinhos
  p.rect(0, 70, 249, 124, "n");
  range(90).forEach((i) => p.rect((i * 67) % 246, 72 + ((i * 29) % 52), (i * 67) % 246 + 2, 72 + ((i * 29) % 52), i % 3 ? "N" : "u"));
  // Tapete
  range(11).forEach((i) => {
    const w = 62 - Math.abs(5 - i) ** 2 * 1.6;
    p.rect(112 - w, 88 + i * 3, 112 + w, 90 + i * 3, i % 5 === 0 || i === 10 ? "t" : "o");
  });
  // Móvel
  p.rect(30, 46, 112, 74, "b").rect(33, 49, 109, 58, "d").rect(33, 61, 109, 71, "d").rect(64, 52, 78, 53, "T").rect(64, 65, 78, 66, "T").rect(32, 75, 36, 79, "K").rect(106, 75, 110, 79, "K");
  // TV antiga de madeira: a tela de cantos redondos e, do lado, os dois botões e o alto-falante
  p.line(64, 6, 54, -4, "s").line(74, 6, 84, -4, "s").rect(66, 4, 72, 7, "E");
  p.rect(34, 7, 108, 45, "b").rect(36, 9, 106, 43, "d").rect(36, 9, 106, 10, "T");
  p.rect(39, 12, 87, 41, "k", 3).rect(40, 13, 86, 40, "E", 3);
  p.rect(90, 12, 104, 41, "b");
  [[97, 18], [97, 28]].forEach(([x, y]) => p.rect(x - 3, y - 3, x + 3, y + 3, "k", 2).rect(x - 2, y - 2, x + 2, y + 2, "l", 1).rect(x - 2, y + 1, x + 2, y + 2, "s", 1).rect(x, y - 2, x, y, "k"));
  range(3).forEach((i) => p.rect(92, 34 + i * 2, 102, 34 + i * 2, "K"));
  p.rect(38, 46, 41, 47, "K").rect(101, 46, 104, 47, "K");
  if (lit) SHOWS[show](p);
  roundCorners(p);
  // Poltrona azul: encosto com almofada, assento, os braços e a sombra da pelúcia
  p.rect(164, 30, 216, 58, "B").rect(168, 34, 212, 54, "Y").rect(168, 52, 212, 54, "B");
  p.rect(160, 55, 220, 61, "Y").rect(160, 61, 220, 72, "B").rect(160, 72, 220, 80, "N");
  p.rect(150, 44, 164, 80, "B").rect(150, 44, 164, 47, "Y").rect(162, 47, 164, 80, "N");
  p.rect(216, 44, 230, 80, "B").rect(216, 44, 230, 47, "Y").rect(216, 47, 218, 80, "N");
  p.rect(154, 81, 159, 86, "K").rect(221, 81, 226, 86, "K");
  p.rect(178, 57, 202, 60, "B");
  // A sala apaga: só a tela, chiando, continua acesa
  if (!lit) {
    p.data = p.recolor({ h: "u", s: "p", p: "n", b: "K", d: "b", T: "d", o: "i", t: "m", B: "N", Y: "N", N: "n", K: "k", u: "n", E: "u", e: "p" }).data;
    snow(p, seed);
    roundCorners(p);
  }
  // O videogame, com o fio até a TV, e os brinquedos dela perto da poltrona
  p.line(60, 80, 62, 74, "k");
  const game = oldConsole();
  put(p, lit ? game : game.recolor({ E: "u", d: "b", T: "d", l: "h", t: "i", y: "a", s: "h", r: "i" }), 70, 92);
  const bricks = toys();
  put(p, lit ? bricks : bricks.recolor({ r: "i", i: "m", Y: "B", B: "N", y: "a", a: "o", G: "g", g: "F" }), 196, 104);
  put(p, nina(), 104, 112);
  return onTv(p, (q) => put(q, plush(!lit), 380, 118));
}

// ---------- A cena ----------
const art = (show, seed = 0) => () => picture(`tv-${show}-${seed}`, () => room(show, seed));
// O chiado mexe: três desenhos se revezando bem rápido
const STATIC = range(36).map((i) => ({ art: art("snow", i % 3), time: 0.08, full: true, ...(i === 0 ? { sfx: "tvStatic" } : {}) }));

CUTSCENES.tv = {
  album: { name: "A TV", frame: 0 },
  frames: [
    { art: art("freddy"), time: 2.1, full: true, sfx: "tvJingle", music: null },
    { art: art("pizzeria"), time: 2.1, full: true },
    { art: art("news"), time: 4.6, full: true, sfx: "tvNews" },
    ...STATIC,
    { art: art("snow"), time: 1.2, full: true },
  ],
};
