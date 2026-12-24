import { k } from "./engine.js";
import { Pix, sheet, dithered } from "./pixel.js";
import { PALETTE } from "./palette.js";
import { PLAYER_COLORS, GAME_WIDTH, GAME_HEIGHT, HUD_HEIGHT, KITCHEN_RIGHT } from "./config.js";

// ==================== SPRITES ====================
// Tudo é desenhado uma vez, ao abrir o jogo, e guardado pelo Kaplay numa
// spritesheet só. Medidas em pixels de verdade (o dobro disso na tela do jogo).

export const load = (name, frames) => {
  const list = Array.isArray(frames) ? frames : [frames];
  k.loadSprite(name, sheet(list), { sliceX: list.length });
};
export const range = (n) => Array.from({ length: n }, (_, i) => i);

// ==================== TAYLOR ====================
// Quadros: 0-1 parada, 2-5 andando. O último de cada par abre o bico.
export const TAYLOR = { width: 36, height: 38, originX: 16, originY: 25, idle: 2, walk: 4 };

function taylor(frame) {
  const p = new Pix(36, 38);
  const walking = frame >= 2;
  const step = walking ? frame - 2 : 0;
  const lift = walking ? [[0, 0], [2, 0], [0, 0], [0, 2]][step] : [0, 0];
  const y = walking ? -(step % 2) : 0;
  const open = walking ? step % 2 : frame;

  // Pernas de metal com pés laranja
  [[11, 0], [18, 1]].forEach(([x, i]) => {
    p.rect(x, 30, x + 1, 34 - lift[i], "s");
    p.rect(x - 2, 35 - lift[i], x + 4, 36 - lift[i], "o").px(x, 35 - lift[i], "a");
  });

  // Rabo
  p.poly([[0, 17 + y], [8, 22 + y], [8, 29 + y]], "a");
  p.poly([[1, 23 + y], [9, 25 + y], [9, 31 + y]], "o");

  // Corpo, barriga e o rasgo na fantasia
  p.ell(6, 17 + y, 24, 33 + y, "y");
  p.ell(13, 21 + y, 24, 32 + y, "c");
  p.shade(6, 26 + y, 24, 33 + y, "a", 0.5, ["y"]);
  p.shade(13, 28 + y, 24, 33 + y, "y", 0.5, ["c"]);
  p.rect(9, 25 + y, 12, 28 + y, "s").px(10, 26 + y, "k").px(12, 28 + y, "k").px(9, 28 + y, "h");

  // Prato com a fatia de pizza
  p.rect(23, 25 + y, 28, 26 + y, "a");
  p.poly([[26, 23 + y], [35, 23 + y], [32, 14 + y]], "y");
  p.rect(26, 22 + y, 34, 23 + y, "T");
  p.rect(30, 20 + y, 31, 21 + y, "r").px(32, 18 + y, "r");
  p.rect(24, 24 + y, 35, 25 + y, "l").rect(26, 26 + y, 33, 26 + y, "s");

  // Asa
  p.ell(12, 21 + y, 19, 30 + y, "a");
  p.shade(12, 26 + y, 19, 30 + y, "o", 0.5, ["a"]);

  // Crista, cabeça
  [[13, 3], [16, 1], [19, 3]].forEach(([x, cy]) => p.ell(x - 2, cy + y, x + 2, cy + 5 + y, "t"));
  p.ell(9, 5 + y, 24, 19 + y, "y");
  p.shade(9, 14 + y, 24, 19 + y, "a", 0.45, ["y"]);
  p.shade(11, 6 + y, 16, 9 + y, "c", 0.4, ["y"]);

  // Olho fundo, bico e barbela
  p.rect(16, 8 + y, 20, 12 + y, "k", 1).px(19, 9 + y, "w").px(18, 10 + y, "R");
  p.rect(15, 6 + y, 20, 6 + y, "d");
  p.ell(20, 15 + y + open, 23, 20 + y + open, "r");
  if (open) p.rect(22, 14 + y, 27, 15 + y, "m");
  p.poly([[22, 15 + y + open], [28, 15 + y + open], [22, 18 + y + open]], "d");
  p.poly([[22, 9 + y], [31, 14 + y], [22, 14 + y]], "o");
  p.rect(23, 11 + y, 25, 11 + y, "a");

  return p.outlined("k");
}
load("taylor", range(6).map(taylor));

// ==================== CAIXINHA ====================
// Quadros: 0-3 andando (pulinho), 4-7 bloqueando (mola esticada, manivela girando)
export const CAIXINHA = { width: 36, height: 48, originX: 18, originY: 35, walk: 4, block: 4 };

function caixinha(frame) {
  const p = new Pix(36, 48);
  const blocking = frame >= 4;
  const f = frame % 4;
  const hop = blocking ? 0 : [0, 2, 3, 1][f];
  const top = 31 - hop;
  const stretch = blocking ? [9, 11, 12, 10][f] : [3, 4, 5, 3][f];

  // Mola
  const headY = top - stretch - 11;
  for (let y = headY + 9; y < top; y++) {
    const x = y % 2 === 0 ? 15 : 16;
    p.rect(x, y, x + 4, y, y % 2 === 0 ? "l" : "s");
  }

  // Manivela
  const [mx, my] = [[-4, 0], [0, -4], [3, 0], [0, 4]][f];
  p.line(31, top + 8, 31 + mx * 0.7, top + 8 + my, "l", 2);
  p.rect(30 + mx, top + 7 + my, 32 + mx, top + 9 + my, "t");

  // Caixa
  p.rect(7, top, 28, top + 15, "v");
  p.rect(7, top, 28, top + 1, "R");
  [11, 22].forEach((x) => p.rect(x, top + 2, x + 2, top + 15, "y"));
  p.rect(16, top + 6, 19, top + 9, "y").rect(17, top + 5, 18, top + 10, "y");
  p.shade(7, top + 11, 28, top + 15, "p", 0.5, ["v"]);
  p.shade(7, top + 11, 28, top + 15, "a", 0.5, ["y"]);

  // Chapéu de bobo
  p.poly([[17, headY + 4], [10, headY - 3], [4, headY + 2], [10, headY + 6]], "t");
  p.poly([[18, headY + 4], [25, headY - 3], [31, headY + 2], [25, headY + 6]], "C");
  p.ell(2, headY + 1, 5, headY + 4, "y").ell(30, headY + 1, 33, headY + 4, "y");

  // Cabeça
  p.ell(10, headY, 25, headY + 13, "P");
  p.rect(11, headY, 17, headY + 2, "t").rect(18, headY, 24, headY + 2, "C");
  p.shade(10, headY + 9, 25, headY + 13, "S", 0.5, ["P"]);
  [13, 20].forEach((x) => {
    p.rect(x, headY + 4, x + 2, headY + 7, "k");
    p.px(x + 1, headY + 5, blocking ? "t" : "w");
    if (blocking) p.px(x + 1, headY + 6, "t").px(x, headY + 5, "r");
  });
  p.rect(11, headY + 8, 12, headY + 8, "R").rect(23, headY + 8, 24, headY + 8, "R");
  p.rect(14, headY + 9, 21, headY + (blocking ? 11 : 10), "m");
  [14, 16, 18, 20].forEach((x) => p.px(x, headY + 9, "w"));

  return p.outlined("k");
}
load("caixinha", range(8).map(caixinha));

// ==================== TURBO ====================
// Rato robô de skate. Quadros alternam rabo e rodinhas.
export const TURBO = { width: 46, height: 36, originX: 22, originY: 23, dash: 2 };

function turbo(frame) {
  const p = new Pix(46, 36);
  const bob = frame;

  // Rabo
  p.line(12, 23 + bob, 6, 20 + frame * 2, "R", 2);
  p.line(6, 20 + frame * 2, 2, 13 + frame * 2, "R", 2);

  // Skate
  p.rect(7, 29, 36, 31, "r", 1).rect(9, 29, 34, 29, "t");
  [11, 29].forEach((x) => {
    p.ell(x, 31, x + 4, 35, "s");
    p.px(x + (frame ? 1 : 3), 33, "k").px(x + 2, 33, "w");
  });

  // Corpo
  p.ell(10, 13 + bob, 32, 29 + bob, "h");
  p.ell(18, 18 + bob, 31, 29 + bob, "l");
  p.shade(10, 22 + bob, 32, 29 + bob, "p", 0.5, ["h"]);
  p.rect(13, 19 + bob, 16, 21 + bob, "s").px(14, 20 + bob, "k");

  // Orelhas, cabeça, focinho
  [[16, 1], [27, 0]].forEach(([x, y]) => {
    p.ell(x, y + bob, x + 9, y + 9 + bob, "h");
    p.ell(x + 2, y + 2 + bob, x + 7, y + 7 + bob, "R");
  });
  p.ell(20, 6 + bob, 37, 21 + bob, "h");
  p.ell(30, 12 + bob, 41, 19 + bob, "s");
  p.shade(20, 16 + bob, 37, 21 + bob, "p", 0.4, ["h"]);
  p.rect(41, 13 + bob, 43, 15 + bob, "R");
  p.rect(33, 18 + bob, 36, 19 + bob, "w");
  p.rect(28, 9 + bob, 33, 13 + bob, "k", 1).rect(30, 10 + bob, 32, 11 + bob, "t").px(32, 10 + bob, "y");

  // Bandana
  p.rect(20, 20 + bob, 33, 21 + bob, "t");
  p.poly([[20, 21 + bob], [12, 19 + bob + frame], [14, 25 + bob], [20, 24 + bob]], "r");

  return p.outlined("k");
}
load("turbo", range(2).map(turbo));

// ==================== RIFF ====================
// Coelho guitarrista. Quadros: 0-1 parado, 2-5 andando, 6-9 tocando (bate a cabeça).
export const RIFF = { width: 44, height: 50, originX: 18, originY: 37, idle: 2, walk: 4, play: 4 };

function riff(frame) {
  const p = new Pix(44, 50);
  const playing = frame >= 6;
  const walking = frame >= 2 && !playing;
  const step = walking ? frame - 2 : 0;
  const lift = walking ? [[0, 0], [2, 0], [0, 0], [0, 2]][step] : [0, 0];
  const y = walking ? -(step % 2) : 0;
  const beat = playing ? (frame - 6) % 2 : 0;
  const head = y + (playing ? beat * 2 : frame === 1 ? 1 : 0);

  // Pernas e pés
  [[12, 0], [20, 1]].forEach(([x, i]) => {
    p.rect(x, 38, x + 3, 45 - lift[i], "h");
    p.ell(x - 2, 44 - lift[i], x + 6, 48 - lift[i], "v");
  });

  // Orelhas: a de trás em pé, a da frente dobrada na ponta
  p.ell(9, 1 + head, 14, 16 + head, "v").ell(11, 4 + head, 12, 13 + head, "R");
  p.ell(19, 3 + head, 24, 16 + head, "v").ell(21, 7 + head, 22, 13 + head, "R");
  p.ell(21, 2 + head + beat, 29, 7 + head + beat, "v");

  // Corpo e barriga
  p.ell(8, 25 + y, 27, 42 + y, "v");
  p.ell(14, 28 + y, 27, 41 + y, "l");
  p.shade(8, 35 + y, 27, 42 + y, "h", 0.5, ["v"]);

  // Cabeça, focinho e dentes
  p.ell(7, 11 + head, 27, 27 + head, "v");
  p.shade(7, 22 + head, 27, 27 + head, "h", 0.45, ["v"]);
  p.ell(17, 18 + head, 30, 26 + head, "l");
  p.rect(26, 18 + head, 28, 19 + head, "k");
  if (playing) p.rect(21, 23 + head, 27, 25 + head, "m");
  p.rect(23, 23 + head, 26, 24 + head + beat, "w").px(24, 24 + head + beat, "s");
  [13, 21].forEach((x) => {
    p.rect(x, 14 + head, x + 4, 18 + head, "k", 1);
    p.px(x + 3, 15 + head, "w").px(x + 2, 16 + head, "t").px(x + 3, 16 + head, "t");
  });
  p.rect(12, 12 + head, 17, 12 + head, "p").rect(21, 12 + head, 25, 12 + head, "p");

  // Gravata borboleta
  p.poly([[16, 26 + y], [21, 28 + y], [16, 31 + y]], "t").poly([[27, 26 + y], [22, 28 + y], [27, 31 + y]], "t");
  p.rect(21, 27 + y, 22, 29 + y, "r");

  // Guitarra em V: braço, mão em ponta, as duas asas, captador e cordas.
  // Tem contorno próprio, para não sumir em cima da barriga.
  const g = y - (playing ? beat : 0);
  const guitar = new Pix(44, 50);
  guitar.line(22, 32 + g, 36, 25 + g, "d", 3);
  guitar.poly([[35, 24 + g], [42, 19 + g], [42, 25 + g], [37, 29 + g]], "r");
  guitar.px(38, 24 + g, "y").px(40, 23 + g, "y");
  guitar.poly([[26, 30 + g], [3, 29 + g], [1, 34 + g], [16, 37 + g], [7, 45 + g], [12, 48 + g], [28, 35 + g]], "r");
  guitar.line(4, 30 + g, 24, 31 + g, "t").line(17, 38 + g, 9, 45 + g, "t");
  guitar.line(18, 34 + g, 20, 37 + g, "k", 2);
  guitar.line(15, 37 + g, 37, 25 + g, "w");
  p.stamp(guitar.outlined("k"), 0, 0);

  // Mão no braço da guitarra e mão que toca
  p.ell(27, 29 + g, 32, 34 + g, "v");
  const strum = playing ? [0, 3, 1, 4][frame - 6] : 1;
  p.line(8, 29 + y, 13, 34 + y + strum, "h", 3);
  p.ell(12, 33 + y + strum, 17, 38 + y + strum, "v");

  return p.outlined("k");
}
load("riff", range(10).map(riff));

// Onda de som que barra o corredor. Quadro 0: aviso (só a borda, pontilhada); 1-4: tocando.
export const WAVE = { width: 96, height: 108, play: 4 };

function soundWave(frame) {
  const { width, height } = WAVE;
  const p = new Pix(width, height);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const d = Math.hypot((x + 0.5) / (width / 2) - 1, (y + 0.5) / (height / 2) - 1);
      if (d > 1) continue;
      if (frame === 0) {
        if (d > 0.95 && (x + y) % 6 < 3) p.px(x, y, "R");
        continue;
      }
      // Anéis que crescem do centro para a borda
      const ring = (d * 2 - (frame - 1) / WAVE.play + 1) % 1;
      if (d > 0.96) p.px(x, y, "R");
      else if (ring < 0.16) p.px(x, y, "v");
      else if (dithered(x, y, 0.2)) p.px(x, y, "v");
    }
  }
  return p;
}
load("riff-wave", range(1 + WAVE.play).map(soundWave));

// ==================== GANCHO ====================
// Raposa pirata que ataca no apagão. Quadros: 0-1 parado (ofegante), 2-5 correndo.
export const GANCHO = { width: 56, height: 50, originX: 24, originY: 37, idle: 2, walk: 4 };

function gancho(frame) {
  const p = new Pix(56, 50);
  const running = frame >= 2;
  const step = running ? frame - 2 : 0;
  const y = running ? [0, -2, 0, -1][step] : frame;
  // Correndo ele se inclina: a cabeça vai na frente do corpo
  const lean = running ? 4 : 0;
  const hx = lean;
  const hy = y + (running ? 2 : 0);

  // Rabo peludo com a ponta clara
  const wag = running ? [0, 2, 0, -2][step] : frame;
  p.ell(1, 21 + y + wag, 15, 32 + y + wag, "r").ell(0, 19 + y + wag, 7, 27 + y + wag, "c");
  p.shade(1, 27 + y + wag, 15, 32 + y + wag, "i", 0.5, ["r"]);

  // Pernas: a de trás só no metal, a da frente ainda com pelo
  const [back, front] = running ? [[-7, 6], [-2, 1], [5, -6], [0, -2]][step] : [0, 0];
  p.line(17, 37 + y, 16 + back, 44, "s", 2).line(16 + back, 44, 19 + back, 46, "s", 2);
  p.rect(15 + back, 46, 21 + back, 47, "h");
  p.line(25, 37 + y, 25 + front, 43, "r", 4);
  p.ell(23 + front, 43, 32 + front, 48, "i");

  // Corpo, barriga e rasgos com o metal por baixo
  p.ell(12, 20 + y, 30, 40 + y, "r");
  p.ell(19, 24 + y, 30, 38 + y, "S");
  p.shade(12, 31 + y, 30, 40 + y, "i", 0.5, ["r"]);
  p.shade(19, 32 + y, 30, 38 + y, "T", 0.5, ["S"]);
  p.rect(14, 26 + y, 17, 30 + y, "u").rect(14, 27 + y, 17, 27 + y, "s").rect(14, 29 + y, 17, 29 + y, "s");
  // Calça rasgada e cinto
  p.rect(13, 35 + y, 29, 39 + y, "d", 1);
  [13, 17, 21, 25].forEach((x) => p.poly([[x, 39 + y], [x + 4, 39 + y], [x + 2, 43 + y]], "d"));
  p.rect(13, 34 + y, 29, 35 + y, "K").rect(22, 34 + y, 24, 35 + y, "y");

  // Braço de trás solto
  p.line(14, 24 + y, 9, 31 + y, "i", 3).ell(6, 30 + y, 11, 35 + y, "i");

  // Cabeça: orelhas pontudas, topete, focinho comprido
  p.poly([[14 + hx, 12 + hy], [13 + hx, 1 + hy], [21 + hx, 7 + hy]], "r").poly([[15 + hx, 10 + hy], [15 + hx, 4 + hy], [19 + hx, 8 + hy]], "m");
  p.poly([[25 + hx, 8 + hy], [31 + hx, 1 + hy], [32 + hx, 12 + hy]], "r").poly([[27 + hx, 8 + hy], [30 + hx, 4 + hy], [31 + hx, 10 + hy]], "m");
  p.ell(12 + hx, 6 + hy, 33 + hx, 24 + hy, "r");
  p.shade(12 + hx, 17 + hy, 33 + hx, 24 + hy, "i", 0.45, ["r"]);
  p.shade(15 + hx, 7 + hy, 23 + hx, 11 + hy, "t", 0.5, ["r"]);
  p.poly([[20 + hx, 5 + hy], [22 + hx, 1 + hy], [23 + hx, 5 + hy], [26 + hx, 2 + hy], [26 + hx, 7 + hy]], "t");
  // Boca aberta com os dentes
  const jaw = running ? 1 + (step % 2) : 0;
  p.poly([[25 + hx, 18 + hy], [40 + hx, 19 + hy], [38 + hx, 23 + hy + jaw], [27 + hx, 24 + hy + jaw]], "S");
  p.poly([[26 + hx, 18 + hy], [40 + hx, 18 + hy], [38 + hx, 21 + hy + jaw], [28 + hx, 21 + hy + jaw]], "m");
  p.poly([[23 + hx, 12 + hy], [34 + hx, 12 + hy], [43 + hx, 16 + hy], [42 + hx, 19 + hy], [25 + hx, 19 + hy]], "S");
  p.rect(41 + hx, 14 + hy, 44 + hx, 16 + hy, "k");
  [28, 31, 34, 37].forEach((x) => p.rect(x + hx, 19 + hy, x + 1 + hx, 20 + hy, "w"));
  // Olho aceso e tapa-olho
  p.rect(17 + hx, 11 + hy, 22 + hx, 15 + hy, "k", 1).rect(19 + hx, 12 + hy, 21 + hx, 14 + hy, "y").px(21 + hx, 13 + hy, "k");
  p.line(12 + hx, 14 + hy, 25 + hx, 8 + hy, "k").rect(25 + hx, 9 + hy, 31 + hx, 15 + hy, "k", 1).px(27 + hx, 11 + hy, "h");
  p.line(31 + hx, 9 + hy, 33 + hx, 7 + hy, "k");

  // Braço do gancho, esticado para a frente
  const reach = running ? [0, 1, 2, 1][step] : 0;
  const [ax, ay] = running ? [38 + reach, 26 + y] : [34, 31 + y];
  p.line(26, 25 + y, ax - 3, ay - 1, "r", 4);
  p.rect(ax - 1, ay - 2, ax + 3, ay + 4, "k").rect(ax, ay - 1, ax + 2, ay + 3, "a");
  const hook = new Pix(56, 50);
  hook.rect(ax + 4, ay, ax + 7, ay + 1, "l");
  hook.line(ax + 7, ay, ax + 10, ay + 2, "l", 2).line(ax + 11, ay + 3, ax + 11, ay + 6, "l", 2);
  hook.line(ax + 10, ay + 7, ax + 7, ay + 8, "s", 2).rect(ax + 5, ay + 5, ax + 6, ay + 7, "w");
  p.stamp(hook.outlined("k"), 0, 0);

  return p.outlined("k");
}
load("gancho", range(GANCHO.idle + GANCHO.walk).map(gancho));

// ==================== CLOSES (menu e jumpscares) ====================
// A cabeça é a mesma nos dois; (ox, oy) é onde ela começa
const EYES = [[29, 52], [69, 52]];

function freddyHead(p, ox, oy, scary, squeezed = false) {
  const ell = (a, b, c, d, color) => p.ell(a + ox, b + oy, c + ox, d + oy, color);
  const rect = (a, b, c, d, color, cut) => p.rect(a + ox, b + oy, c + ox, d + oy, color, cut);
  const line = (a, b, c, d, color, thick) => p.line(a + ox, b + oy, c + ox, d + oy, color, thick);
  const shade = (a, b, c, d, color, amount, only) =>
    p.shade(a + ox, b + oy, c + ox, d + oy, color, (x, y) => amount(x - ox, y - oy), only);

  // Orelhas
  [[6, 30], [91, 30]].forEach(([x, y]) => {
    ell(x, y, x + 22, y + 22, "d");
    ell(x + 5, y + 5, x + 17, y + 17, "S");
    shade(x, y + 10, x + 22, y + 22, "b", () => 0.45, ["d"]);
  });

  // Cabeça
  ell(16, 28, 103, 114, "d");
  shade(16, 28, 103, 114, "b", (x, y) => ((x - 48) ** 2 + (y - 56) ** 2) / 4600 - 0.1, ["d"]);
  shade(28, 34, 70, 60, "T", (x, y) => 0.6 - ((x - 46) ** 2 + (y - 46) ** 2) / 500, ["d"]);

  // Olhos: no susto já vêm prontos; no menu a íris é outro sprite, que se mexe
  EYES.forEach(([x, y], i) => {
    ell(x - 3, y - 3, x + 24, y + 22, "b");
    ell(x, y, x + 21, y + 19, scary ? "k" : "w");
    if (!scary) return;
    ell(x + 7, y + 6, x + 14, y + 13, "r");
    ell(x + 9, y + 8, x + 12, y + 11, "y");
    const [a, b] = i ? [6, -4] : [-4, 6];
    line(x, y - 7 + a, x + 21, y - 7 + b, "K", 3);
  });

  // Focinho, nariz e boca
  ell(34, 68, 85, 108, "S");
  shade(34, 68, 85, 108, "T", (x, y) => (y - 78) / 40, ["S"]);
  if (squeezed) {
    ell(45, 71, 74, 80, "k");
    rect(50, 73, 58, 73, "s");
  } else {
    ell(48, 66, 71, 80, "k");
    rect(52, 69, 57, 70, "s");
  }
  [[42, 88], [40, 93], [46, 95], [77, 88], [79, 93], [73, 95]].forEach(([x, y]) => rect(x, y, x, y, "b"));
  if (scary) {
    ell(34, 84, 85, 118, "k");
    ell(42, 100, 77, 118, "m");
    for (let i = 0; i < 6; i++) {
      rect(39 + i * 7, 86 + (i === 0 || i === 5 ? 3 : 0), 44 + i * 7, 93, "c", 1);
      if (i > 0 && i < 5) rect(39 + i * 7, 108, 44 + i * 7, 114, "c", 1);
    }
  } else {
    line(59, 80, 59, 90, "b", 2);
    line(46, 92, 59, 96, "b", 2);
    line(60, 96, 73, 92, "b", 2);
  }

  // Cartola
  ell(28, 24, 91, 36, "k");
  rect(38, 0, 81, 30, "k", 2);
  rect(38, 21, 81, 27, "i");
  rect(43, 3, 46, 19, "u");
  rect(48, 3, 49, 19, "n");
  rect(34, 28, 56, 29, "u");
}

function bowTie(p, x, y) {
  p.poly([[x, y], [x - 22, y - 11], [x - 22, y + 13]], "k");
  p.poly([[x, y], [x + 22, y - 11], [x + 22, y + 13]], "k");
  p.rect(x - 5, y - 4, x + 4, y + 5, "i", 2);
}

// Rosto do game over
function freddyScare() {
  const p = new Pix(120, 150);
  p.ell(10, 112, 109, 190, "d").ell(32, 124, 87, 190, "S");
  p.shade(10, 112, 109, 149, "b", (x, y) => Math.abs(x - 60) / 90 + (y - 112) / 160, ["d"]);
  bowTie(p, 60, 121);
  freddyHead(p, 0, 0, true);
  return p.outlined("k");
}
load("freddy-scare", freddyScare());

// Freddy de corpo inteiro da tela inicial. A cabeça fica separada do corpo
// para balançar com a respiração.
export const STAGE = { width: 130, height: 218, eyes: EYES.map(([x, y]) => [x + 5, y]) };

function freddyBody() {
  const p = new Pix(STAGE.width, STAGE.height);
  // Pernas e pés
  [[37, 0], [70, 0]].forEach(([x]) => {
    p.rect(x, 172, x + 22, 205, "b", 2);
    p.ell(x - 5, 198, x + 27, 216, "d");
    p.shade(x - 5, 208, x + 27, 216, "b", 0.5, ["d"]);
  });
  // Braço solto; o outro segura o microfone (freddyMic)
  p.ell(10, 122, 32, 170, "b").ell(11, 122, 30, 166, "d");
  p.ell(11, 160, 31, 180, "k").ell(12, 161, 30, 179, "T");
  p.shade(12, 170, 30, 179, "d", 0.5, ["T"]);
  // Tronco e barriga
  p.ell(23, 100, 106, 190, "k").ell(24, 101, 105, 189, "d");
  p.shade(24, 101, 105, 189, "b", (x, y) => ((x - 54) ** 2 + (y - 132) ** 2) / 3600 - 0.12, ["d"]);
  p.ell(38, 122, 91, 183, "S");
  p.shade(38, 122, 91, 183, "T", (x, y) => (y - 140) / 60, ["S"]);
  [150, 162].forEach((y) => p.rect(64, y, 66, y + 2, "k").px(64, y, "s"));
  return p.outlined("k");
}

function freddyFace(squeezed) {
  const p = new Pix(STAGE.width, 136);
  freddyHead(p, 5, 0, false, squeezed);
  bowTie(p, 65, 121);
  return p.outlined("k");
}
// Braço dobrado com o microfone, na frente do corpo e do rosto
function freddyMic() {
  const p = new Pix(STAGE.width, STAGE.height);
  // Braço até o cotovelo
  p.ell(95, 120, 119, 166, "k").ell(96, 121, 118, 165, "d");
  p.shade(96, 146, 118, 165, "b", 0.5, ["d"]);
  // Microfone: cabo e a bola de grade
  p.line(103, 116, 114, 152, "k", 8).line(104, 117, 114, 151, "u", 6).line(105, 117, 115, 151, "h", 1);
  p.ell(91, 94, 111, 114, "k").ell(92, 95, 110, 113, "s");
  p.shade(92, 95, 110, 113, "h", (x, y) => (x + y - 200) / 24, ["s"]);
  p.shade(92, 95, 104, 106, "l", (x, y) => 1 - ((x - 97) ** 2 + (y - 100) ** 2) / 40, ["s"]);
  for (let i = 0; i < 19; i += 3) p.shade(92, 95 + i, 110, 95 + i, "p", 0.5, ["s", "h", "l"]);
  p.line(97, 114, 110, 110, "k", 4).line(98, 115, 110, 111, "a", 2);
  // Mão fechada no cabo
  p.ell(98, 126, 120, 146, "k").ell(99, 127, 119, 145, "T");
  p.shade(99, 137, 119, 145, "d", 0.5, ["T"]);
  [132, 137].forEach((y) => p.rect(99, y, 105, y, "d"));
  return p.outlined("k");
}
load("stage-body", freddyBody());
load("stage-mic", freddyMic());
load("stage-face", freddyFace(false));
// Pedaço do rosto com o nariz apertado, por cima do normal
export const NOSE = { x: 48, y: 64, width: 34, height: 20 };
load("stage-nose", new Pix(NOSE.width, NOSE.height).stamp(freddyFace(true), -NOSE.x, -NOSE.y));
load("stage-iris", new Pix(12, 13).ell(0, 0, 11, 12, "B").ell(3, 3, 8, 9, "k").rect(2, 2, 4, 4, "w"));

// Pálpebras e sobrancelhas, por cima da íris: 0 aberto, 1 piscando, 2 "aquele" olhar
export const LIDS = { x: 28, y: 40, width: 74, height: 38 };
load("stage-lids", range(3).map((mode) => {
  const p = new Pix(LIDS.width, LIDS.height);
  STAGE.eyes.forEach(([ex, ey]) => {
    const x = ex - LIDS.x;
    const y = ey - LIDS.y;
    if (mode === 1) {
      p.ell(x, y, x + 21, y + 19, "d");
      p.rect(x + 1, y + 11, x + 20, y + 12, "K");
    } else if (mode === 2) {
      p.ell(x, y, x + 21, y + 19, "k").ell(x + 8, y + 7, x + 13, y + 12, "r").rect(x + 10, y + 9, x + 11, y + 10, "c");
    } else {
      for (let j = 0; j < 4; j++) {
        for (let i = 0; i < 22; i++) {
          if (((i - 10.5) / 11) ** 2 + ((j - 9.5) / 10) ** 2 <= 1) p.px(x + i, y + j, j === 3 ? "b" : "d");
        }
      }
    }
    p.rect(x, y - 9, x + 21, y - 7, "K");
  });
  return p;
}));

function scaryTaylor() {
  const p = new Pix(130, 130);
  // Crista
  [[34, 14], [50, 4], [68, 2], [84, 12]].forEach(([x, y]) => p.ell(x, y, x + 22, y + 34, "r"));
  p.shade(30, 0, 110, 40, "i", 0.35, ["r"]);
  // Cabeça
  p.ell(14, 20, 115, 128, "y");
  p.shade(14, 20, 115, 128, "a", (x, y) => ((x - 60) ** 2 + (y - 60) ** 2) / 4200 - 0.15, ["y"]);
  p.shade(14, 80, 115, 128, "o", (x, y) => (y - 90) / 70, ["a", "y"]);
  // Fantasia rasgada, metal por baixo
  p.poly([[90, 34], [108, 50], [100, 58], [106, 70], [92, 60], [84, 46]], "h");
  p.line(90, 44, 100, 56, "l", 2).line(94, 40, 104, 62, "s", 1);
  // Olhos
  [[28, 42], [76, 42]].forEach(([x, y], i) => {
    p.ell(x - 3, y - 3, x + 29, y + 27, "d");
    p.ell(x, y, x + 26, y + 24, "k");
    p.ell(x + 8, y + 7, x + 17, y + 16, "t");
    p.ell(x + 11, y + 10, x + 14, y + 13, "c");
    p.line(x - 2, y - 6 + (i ? 9 : -2), x + 28, y - 6 + (i ? -2 : 9), "b", 3);
  });
  // Bico escancarado
  p.ell(32, 72, 97, 127, "k");
  p.ell(44, 98, 85, 126, "m");
  p.poly([[26, 84], [65, 60], [104, 84], [65, 94]], "o");
  p.poly([[40, 80], [65, 64], [80, 74], [60, 78]], "a");
  p.poly([[36, 116], [65, 130], [94, 116], [65, 112]], "o");
  for (let i = 0; i < 6; i++) {
    const x = 36 + i * 10;
    p.poly([[x, 88], [x + 8, 88], [x + 4, 99]], "c");
    if (i > 0 && i < 5) p.poly([[x, 117], [x + 8, 117], [x + 4, 107]], "c");
  }
  return p.outlined("k");
}
load("taylor-scare", scaryTaylor());

function scaryGancho() {
  const p = new Pix(130, 130);
  // Orelhas rasgadas e topete
  p.poly([[16, 52], [8, 2], [50, 26]], "r").poly([[21, 44], [17, 14], [41, 29]], "m");
  p.poly([[80, 26], [122, 2], [114, 52]], "r").poly([[89, 29], [113, 14], [109, 44]], "m");
  p.poly([[48, 26], [54, 6], [62, 20], [70, 3], [74, 20], [84, 10], [82, 30]], "t");
  // Cabeça
  p.ell(12, 20, 117, 112, "r");
  p.shade(12, 20, 117, 112, "i", (x, y) => ((x - 65) ** 2 + (y - 54) ** 2) / 4000 - 0.2, ["r"]);
  // Pelo rasgado, metal por baixo
  p.poly([[18, 60], [32, 54], [38, 70], [30, 86], [20, 78]], "h");
  p.line(22, 62, 34, 66, "l", 2).line(22, 72, 34, 76, "l", 2).line(28, 56, 28, 84, "s", 1);
  // Olho aceso
  p.ell(28, 38, 58, 64, "m").ell(31, 41, 55, 62, "k").ell(37, 46, 49, 58, "y").ell(41, 49, 46, 55, "k").rect(39, 48, 40, 49, "w");
  p.line(26, 34, 58, 42, "K", 4);
  // Tapa-olho
  p.line(10, 58, 74, 30, "k", 3).line(98, 34, 118, 48, "k", 3);
  p.poly([[70, 34], [104, 34], [104, 54], [92, 68], [80, 68], [70, 54]], "k").rect(75, 38, 88, 39, "h").rect(74, 40, 75, 48, "p");
  // Focinho e boca escancarada
  p.ell(34, 62, 97, 104, "S");
  p.shade(34, 62, 97, 104, "T", (x, y) => (y - 72) / 44, ["S"]);
  p.ell(54, 58, 77, 72, "k").rect(59, 61, 64, 62, "s");
  p.ell(26, 80, 105, 134, "k").ell(36, 96, 95, 134, "m").ell(48, 114, 83, 134, "i");
  for (let i = 0; i < 8; i++) {
    const x = 31 + i * 9;
    const top = 88 - Math.round(Math.sin(((i + 0.5) / 8) * Math.PI) * 6);
    p.poly([[x, top], [x + 8, top], [x + 4, top + 15]], "c");
    if (i > 0 && i < 7) p.poly([[x, 129], [x + 8, 129], [x + 4, 114]], "c");
  }
  // O gancho, na frente do rosto
  const hook = new Pix(130, 130);
  hook.rect(104, 104, 129, 129, "a", 2).rect(104, 104, 129, 108, "y", 2);
  hook.line(114, 104, 114, 82, "l", 7).line(114, 82, 106, 70, "l", 7).line(106, 70, 92, 70, "l", 7);
  hook.line(92, 70, 86, 80, "s", 6).poly([[85, 80], [93, 80], [87, 96]], "s");
  hook.line(116, 100, 116, 84, "w", 1).line(104, 72, 95, 72, "w", 1);
  p.stamp(hook.outlined("k").outlined("k"), 0, 0);
  return p.outlined("k");
}
load("gancho-scare", scaryGancho());

function scaryCaixinha() {
  const p = new Pix(130, 130);
  // Mola do pescoço
  for (let y = 104; y < 130; y += 6) p.line(48, y, 82, y + 3, "l", 3).line(48, y + 3, 82, y + 5, "h", 1);
  // Chapéu de bobo, com um guizo em cada ponta
  p.poly([[66, 42], [44, 4], [4, 22], [16, 50], [30, 40]], "t").poly([[64, 42], [86, 4], [126, 22], [114, 50], [100, 40]], "C");
  p.shade(4, 4, 65, 50, "r", (x, y) => (y - 6) / 60, ["t"]).shade(65, 4, 126, 50, "Y", (x, y) => (y - 6) / 60, ["C"]);
  [[4, 42], [112, 42], [36, 0], [80, 0]].forEach(([x, y]) => p.ell(x, y, x + 13, y + 13, "y").ell(x + 2, y + 2, x + 6, y + 6, "c").rect(x + 6, y + 8, x + 7, y + 12, "K"));
  // Rosto
  p.ell(20, 28, 109, 118, "P");
  p.shade(20, 28, 109, 118, "S", (x, y) => ((x - 65) ** 2 + (y - 64) ** 2) / 3400 - 0.25, ["P"]);
  p.poly([[24, 40], [65, 30], [65, 44], [28, 50]], "t").poly([[106, 40], [65, 30], [65, 44], [102, 50]], "C");
  // Rachaduras na pintura
  p.line(84, 46, 92, 58, "b").line(92, 58, 88, 66, "b").line(92, 58, 99, 62, "b");
  // Olhos fundos, um maior que o outro
  p.ell(28, 48, 60, 80, "k").ell(39, 59, 50, 70, "t").ell(42, 62, 47, 67, "y");
  p.ell(72, 52, 98, 76, "k").ell(81, 60, 90, 69, "t").ell(84, 63, 87, 66, "y");
  p.line(26, 44, 56, 50, "b", 4).line(76, 50, 102, 46, "b", 4);
  // Sorriso de orelha a orelha
  p.ell(26, 80, 104, 122, "k");
  p.ell(36, 98, 94, 124, "m");
  for (let i = 0; i < 9; i++) {
    const x = 29 + i * 8;
    const curve = Math.round(Math.sin(((i + 0.5) / 9) * Math.PI) * 6);
    p.rect(x, 86 + curve, x + 6, 95 + curve, "c", 1);
    if (i > 0 && i < 8) p.rect(x, 108 + Math.round(curve / 2), x + 6, 116 + Math.round(curve / 2), "c", 1);
  }
  // Bochechas e nariz
  p.ell(20, 76, 33, 88, "R").ell(97, 74, 109, 86, "R");
  p.ell(56, 68, 73, 83, "k").ell(57, 69, 72, 82, "t").shade(57, 76, 72, 82, "r", 0.5, ["t"]).rect(60, 71, 63, 73, "P");
  return p.outlined("k");
}
load("caixinha-scare", scaryCaixinha());

// ==================== ESTAÇÕES ====================
const ST = 42;
// Bancada de frente: tampo em cima, frente embaixo
function bench(top, front, trim) {
  const p = new Pix(ST, ST);
  p.rect(0, 0, ST - 1, ST - 1, "k", 1);
  p.rect(1, 1, ST - 2, 28, top);
  p.rect(1, 1, ST - 2, 2, trim);
  p.rect(1, 29, ST - 2, 40, front);
  p.rect(1, 29, ST - 2, 29, "k");
  return p;
}

function crate(icon) {
  const p = bench("d", "b", "T");
  // Bandeja funda de metal, onde fica o ingrediente
  p.rect(4, 4, 37, 27, "k", 1).rect(5, 5, 36, 26, "s", 1).rect(6, 7, 35, 26, "u", 1);
  p.shade(6, 7, 35, 26, "p", (x, y) => (y - 7) / 30, ["u"]);
  icon(p);
  return p;
}

const INGREDIENTS = {
  dough: (p) => {
    [[8, 14], [22, 14], [15, 7]].forEach(([x, y]) => {
      p.ell(x - 1, y - 1, x + 12, y + 10, "k").ell(x, y, x + 11, y + 9, "P");
      p.ell(x + 1, y + 1, x + 7, y + 5, "c");
      p.shade(x, y + 5, x + 11, y + 9, "S", 0.5, ["P"]);
    });
  },
  sauce: (p) => {
    [[7, 13], [23, 13], [15, 8]].forEach(([x, y]) => {
      p.ell(x - 1, y - 1, x + 12, y + 11, "k").ell(x, y, x + 11, y + 10, "t");
      p.shade(x, y + 5, x + 11, y + 10, "r", 0.6, ["t"]);
      p.rect(x + 2, y + 3, x + 3, y + 5, "P");
      p.rect(x + 3, y, x + 8, y + 1, "G").rect(x + 5, y - 2, x + 6, y, "g");
    });
  },
  cheese: (p) => {
    p.poly([[6, 20], [35, 9], [35, 20]], "y");
    p.rect(7, 19, 34, 25, "a").rect(7, 19, 34, 19, "c");
    p.ell(24, 13, 28, 17, "o").ell(31, 16, 34, 18, "o");
    p.ell(11, 21, 15, 24, "o").ell(25, 21, 28, 23, "o").px(19, 22, "o");
  },
  pepperoni: (p) => {
    [8, 14, 20].forEach((y, i) => {
      for (let x = 7; x <= 34; x++) {
        const w = Math.round(Math.sin((x + i * 5) * 0.55) * 1.4);
        p.rect(x, y + w - 1, x, y + w + 4, "k");
        p.px(x, y + w, "r").px(x, y + w + 1, "t").px(x, y + w + 2, "P").px(x, y + w + 3, "r");
      }
    });
  },
  mushroom: (p) => {
    [[7, 12], [22, 12], [14, 6]].forEach(([x, y]) => {
      p.rect(x + 3, y + 6, x + 8, y + 12, "k").rect(x + 4, y + 6, x + 7, y + 11, "c");
      p.rect(x + 7, y + 6, x + 7, y + 11, "S");
      p.rect(x - 1, y + 1, x + 12, y + 8, "k", 3).rect(x + 1, y - 1, x + 10, y + 1, "k", 1);
      p.rect(x, y + 1, x + 11, y + 7, "T", 2).rect(x + 2, y, x + 9, y + 1, "S");
      p.rect(x + 2, y + 2, x + 5, y + 3, "P").rect(x + 1, y + 7, x + 10, y + 7, "d");
    });
  },
  corn: (p) => {
    [[7, 8], [20, 8]].forEach(([x, y]) => {
      p.ell(x, y - 1, x + 11, y + 17, "k").ell(x + 1, y, x + 10, y + 16, "y");
      for (let j = y + 1; j < y + 13; j += 2) p.shade(x + 1, j, x + 10, j, "a", 0.5, ["y"]);
      p.poly([[x + 1, y + 6], [x + 5, y + 17], [x + 1, y + 17]], "G");
      p.poly([[x + 11, y + 6], [x + 11, y + 17], [x + 6, y + 17]], "g");
    });
  },
  pepper: (p) => {
    [[8, 8], [19, 10]].forEach(([x, y]) => {
      p.line(x + 11, y + 1, x + 8, y + 7, "k", 7).line(x + 8, y + 7, x + 1, y + 11, "k", 5);
      p.line(x + 12, y + 2, x + 9, y + 7, "t", 5).line(x + 9, y + 8, x + 2, y + 12, "r", 3);
      p.line(x + 13, y + 3, x + 11, y + 7, "P", 1);
      p.rect(x + 12, y, x + 17, y + 2, "G", 1).rect(x + 14, y - 2, x + 15, y, "g");
    });
  },
};
Object.entries(INGREDIENTS).forEach(([type, icon]) => load(`station-${type}`, crate(icon)));

function wholePizza(p, x, y, burnt) {
  p.ell(x - 1, y - 1, x + 22, y + 13, "k");
  p.ell(x, y, x + 21, y + 12, burnt ? "K" : "T");
  p.ell(x + 2, y + 1, x + 19, y + 10, burnt ? "p" : "y");
  [[5, 3], [12, 2], [9, 6], [15, 6], [4, 7]].forEach(([dx, dy]) =>
    p.ell(x + dx, y + dy, x + dx + 3, y + dy + 2, burnt ? "k" : "r"),
  );
}

// Forno: 0 vazio, 1-3 assando (fogo mexendo), 4 pronta, 5 queimada
function oven(frame) {
  const p = new Pix(ST, ST);
  p.rect(0, 0, ST - 1, ST - 1, "k", 1);
  p.rect(1, 1, ST - 2, 40, "h");
  p.rect(1, 1, ST - 2, 2, "s");
  p.shade(1, 24, ST - 2, 40, "p", (x, y) => (y - 24) / 24, ["h"]);
  // Boca do forno em arco
  p.ell(4, 4, 37, 40, "k").rect(4, 21, 37, 27, "k").rect(1, 28, ST - 2, 40, "p");
  p.rect(1, 28, ST - 2, 28, "k");
  for (let x = 1; x < ST - 1; x += 8) p.rect(x, 29, x, 34, "h");
  p.rect(1, 34, ST - 2, 34, "u");
  const cooking = frame >= 1 && frame <= 3;
  if (cooking) {
    p.shade(6, 6, 35, 27, "m", 1, ["k"]);
    range(10).forEach((i) => {
      const tall = 5 + ((i * 7 + frame * 5) % 9);
      p.poly([[6 + i * 3, 28], [8 + i * 3, 28 - tall], [10 + i * 3, 28]], "o");
      p.poly([[7 + i * 3, 28], [8 + i * 3, 28 - tall / 2], [9 + i * 3, 28]], "y");
    });
    p.rect(3, 3, 4, 4, "t");
  } else {
    p.rect(3, 3, 4, 4, frame === 4 ? "G" : "K");
  }
  if (frame >= 1) wholePizza(p, 10, 13, frame === 5);
  if (cooking) p.shade(10, 20, 32, 27, "o", 0.35, ["T", "y", "k"]);
  if (frame === 0) p.rect(8, 25, 33, 26, "u").rect(8, 22, 33, 22, "n");
  return p;
}
load("station-oven", range(6).map(oven));

function delivery() {
  const p = bench("g", "F", "G");
  p.rect(4, 5, 37, 26, "F", 1);
  // Janela para o salão, com o prato embaixo da tampa
  p.ell(8, 21, 33, 27, "k").ell(9, 21, 32, 26, "l");
  p.ell(11, 8, 30, 34, "k").rect(9, 24, 32, 34, "F").ell(9, 21, 32, 26, "l");
  p.ell(12, 9, 29, 33, "w").rect(12, 23, 29, 34, "l").rect(1, 27, 40, 28, "g");
  p.shade(20, 9, 29, 22, "l", 0.6, ["w"]);
  p.rect(12, 22, 29, 23, "s");
  p.rect(19, 5, 22, 8, "k").rect(20, 6, 21, 8, "y");
  p.rect(15, 13, 16, 17, "C");
  p.rect(1, 29, ST - 2, 40, "F").rect(1, 29, ST - 2, 29, "k");
  return p;
}
load("station-delivery", delivery());

function trash() {
  const p = bench("p", "u", "h");
  p.rect(3, 4, 38, 27, "n", 1);
  p.rect(9, 10, 32, 30, "k", 1).rect(10, 11, 31, 28, "s");
  [13, 18, 23, 28].forEach((x) => p.rect(x, 13, x, 26, "h"));
  p.shade(24, 11, 31, 28, "h", 0.5, ["s"]);
  p.rect(7, 6, 34, 10, "k", 1).rect(8, 7, 33, 9, "l").rect(17, 4, 24, 6, "k").rect(18, 5, 23, 6, "l");
  p.rect(1, 29, ST - 2, 40, "u").rect(1, 29, ST - 2, 29, "k");
  return p;
}
load("station-trash", trash());

// Moldura que pisca em volta da estação (amarela: ao alcance; roxa: alvo da caixinha)
const frameSprite = (c) => {
  const p = new Pix(ST + 4, ST + 4);
  const n = ST + 3;
  p.frame(0, 0, n, n, c).frame(1, 1, n - 1, n - 1, c);
  [[0, 0], [n, 0], [0, n], [n, n]].forEach(([x, y]) => p.px(x, y, null));
  return p;
};
load("station-frame", [frameSprite("y"), frameSprite("v")]);

// Estrela da tela de resultado: 0 cheia, 1 vazia
function bigStar(full) {
  const p = new Pix(38, 38);
  const points = range(10).map((i) => {
    const r = i % 2 ? 7.5 : 17.5;
    const angle = (i * Math.PI) / 5 - Math.PI / 2;
    return [19 + Math.cos(angle) * r, 20 + Math.sin(angle) * r];
  });
  p.poly(points, full ? "y" : "u");
  if (full) {
    p.shade(0, 0, 37, 37, "a", (x, y) => (x + y - 34) / 30, ["y"]);
    p.shade(0, 0, 37, 37, "c", (x, y) => (32 - x - y) / 14, ["y"]);
    p.rect(15, 17, 16, 20, "K").rect(21, 17, 22, 20, "K").rect(16, 23, 21, 23, "K");
  }
  return p.outlined(full ? "k" : "p");
}
load("star-big", [bigStar(true), bigStar(false)]);

// ==================== TEXTURAS ====================
// Sombra pontilhada embaixo dos personagens
load("shadow", new Pix(26, 8).ell(0, 0, 25, 7, "k").shade(0, 0, 25, 7, null, 0.5));
// Círculo do próprio jogador no online, uma cor por jogador
load("ring", PLAYER_COLORS.map((name) => {
  const c = PALETTE[name][0];
  const p = new Pix(36, 14).ell(0, 0, 35, 13, c);
  for (let y = 0; y < 14; y++) {
    for (let x = 0; x < 36; x++) {
      const inside = ((x - 17.5) / 15.5) ** 2 + ((y - 6.5) / 4.8) ** 2 <= 1;
      if (inside && !dithered(x, y, 0.3)) p.px(x, y, null);
    }
  }
  return p;
}));

// Pontilhados de escuridão (mais transparente -> mais fechado) para cobrir áreas
export const SHADE = { width: 64, height: 50, levels: 4 };
load("shade", [0.25, 0.5, 0.75, 1].map((amount) =>
  new Pix(SHADE.width, SHADE.height)
    .rect(0, 0, SHADE.width - 1, SHADE.height - 1, "k")
    .shade(0, 0, SHADE.width - 1, SHADE.height - 1, null, 1 - amount),
));

// Borda pontilhada do facho de luz no apagão: escuro por fora, aberto no meio
// (beam-big é o da lanterna da loja)
export const BEAM = 120;
export const BEAM_BIG = 176;
const beam = (size) => range(2).map((f) => {
  const p = new Pix(size, size);
  const r = size / 2;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const d = Math.hypot(x + 0.5 - r, y + 0.5 - r) + f;
      const amount = (d - (r - 18)) / 16;
      if (amount > 0 && dithered(x, y, amount)) p.px(x, y, "k");
    }
  }
  return p;
});
load("beam", beam(BEAM));
load("beam-big", beam(BEAM_BIG));

const noiseAt = (x, y) => {
  const n = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453;
  return n - Math.floor(n);
};

function floorTiles(p, x0, y0, x1, y1, tile, [light, dark, grout]) {
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      const col = Math.floor((x - x0) / tile);
      const row = Math.floor((y - y0) / tile);
      const ix = (x - x0) % tile;
      const iy = (y - y0) % tile;
      const base = (col + row) % 2 === 0 ? dark : light;
      const joint = ix === tile - 1 || iy === tile - 1;
      const other = base === light ? dark : light;
      // Sujeira: alguns pixels da outra cor
      const c = joint ? grout : noiseAt(x, y) > 0.965 ? other : base;
      p.px(x, y, c);
    }
  }
}

function brickWall(p, x0, y0, x1, y1, [brick, dark, joint]) {
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      const row = Math.floor((y - y0) / 6);
      const off = row % 2 ? 7 : 0;
      const gap = (y - y0) % 6 === 5 || (x + off) % 14 === 13;
      const shade = noiseAt(Math.floor((x + off) / 14), row) > 0.7;
      p.px(x, y, gap ? joint : shade ? dark : brick);
    }
  }
}

function vignette(p, x0, y0, x1, y1, size, strength) {
  p.shade(x0, y0, x1, y1, "k", (x, y) => {
    const d = Math.min(x - x0, x1 - x, y - y0, y1 - y);
    return d >= size ? 0 : strength * (1 - d / size) ** 1.6;
  });
}

// ==================== CENÁRIOS ====================
const W = GAME_WIDTH / 2;
const H = GAME_HEIGHT / 2;

function kitchen() {
  const w = Math.ceil(KITCHEN_RIGHT / 2);
  const h = H - HUD_HEIGHT / 2;
  const p = new Pix(w, h);
  floorTiles(p, 0, 0, w - 1, h - 1, 24, ["p", "u", "n"]);
  // Parede do fundo, com rodapé
  brickWall(p, 0, 0, w - 1, 13, ["i", "m", "K"]);
  p.rect(0, 14, w - 1, 15, "o").rect(0, 16, w - 1, 17, "k");
  p.shade(0, 18, w - 1, 25, "k", (x, y) => 0.7 - (y - 18) / 11);
  // Ralo e manchas de molho
  p.rect(300, 175, 315, 186, "k", 1);
  range(4).forEach((i) => p.rect(302, 177 + i * 2, 313, 177 + i * 2, "h"));
  [[60, 190], [214, 118], [356, 62]].forEach(([x, y]) => {
    p.ell(x, y, x + 9, y + 4, "m").ell(x + 8, y + 3, x + 12, y + 5, "m");
  });
  vignette(p, 0, 0, w - 1, h - 1, 26, 0.85);
  return p;
}
load("kitchen", kitchen());

// Esteira no chão, entre as duas fileiras (4 quadros: as setas andam)
export const BELT = { width: 32, height: 10, frames: 4 };
load("belt", range(BELT.frames).map((f) => {
  const p = new Pix(BELT.width, BELT.height).rect(0, 0, 31, 9, "k").rect(0, 1, 31, 8, "u");
  range(5).forEach((i) => {
    const x = i * 8 + f * 2 - 8;
    p.line(x, 2, x + 2, 4, "h", 2).line(x + 2, 5, x, 7, "h", 2);
  });
  return p.rect(0, 0, 31, 0, "s").rect(0, 9, 31, 9, "k");
}));

// Tela inicial: palco com um holofote no Freddy
function spotlight() {
  const p = new Pix(W, H);
  const [cx, cy] = [118, 150];
  const light = new Pix(W, H);
  floorTiles(p, 0, 0, W - 1, H - 1, 25, ["u", "n", "n"]);
  floorTiles(light, 0, 0, W - 1, H - 1, 25, ["h", "p", "u"]);
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const d = Math.hypot((x - cx) / 112, (y - cy) / 108);
      if (dithered(x, y, (1.05 - d) * 2.4)) p.px(x, y, light.get(x, y));
    }
  }
  vignette(p, 0, 0, W - 1, H - 1, 40, 0.9);
  // Palco de madeira: tábuas em cima, frente com as luzes
  const [left, right, top, edge] = [6, 230, 216, 238];
  for (let y = top; y < edge; y++) {
    const slope = (edge - y) * 0.35;
    for (let x = Math.ceil(left + slope); x <= right - slope; x++) {
      // As frestas abrem na direção de quem olha
      const plank = (((x - cx) / (1 + (y - top) * 0.012)) + 400) % 20;
      p.px(x, y, plank < 1 ? "K" : "d");
    }
  }
  p.shade(left, top, right, edge, "T", (x, y) => 0.8 - Math.hypot((x - cx) / 80, (y - 228) / 14), ["d"]);
  p.shade(left, top, right, edge, "b", (x) => Math.abs(x - cx) / 110 - 0.35, ["d"]);
  p.rect(left, edge, right, 249, "k").rect(left + 1, edge, right - 1, edge + 1, "S").rect(left + 1, edge + 2, right - 1, 249, "b");
  range(12).forEach((i) => p.rect(left + 7 + i * 19, edge + 5, left + 9 + i * 19, edge + 7, "y").px(left + 8 + i * 19, edge + 5, "c"));
  // Bandeirinhas em três arcos; param antes dos botões do canto
  const count = 27;
  const ropeY = (x) => 2 + Math.round(Math.abs(Math.sin((x / 432) * Math.PI * 3)) * 9);
  for (let x = 0; x < 432; x++) p.px(x, ropeY(x), "s");
  range(count).forEach((i) => {
    const x = 3 + i * 16;
    const y = ropeY(x + 6) + 1;
    const [face, dark] = [["t", "r"], ["y", "a"], ["Y", "B"], ["G", "g"]][i % 4];
    p.poly([[x, y], [x + 12, y], [x + 6, y + 13]], face);
    p.poly([[x + 7, y], [x + 12, y], [x + 7, y + 11]], dark);
  });
  // Sombra dele no palco
  for (let y = 226; y < edge; y++) {
    for (let x = 48; x < 188; x++) {
      const d = Math.hypot((x - cx) / 70, (y - 236) / 9);
      if (dithered(x, y, (1 - d) * 3)) p.px(x, y, "k");
    }
  }
  return p;
}
load("spotlight", spotlight());

// Fundo das outras telas: a cozinha vazia, bem no escuro
function backroom() {
  const p = new Pix(W, H);
  brickWall(p, 0, 0, W - 1, 109, ["u", "n", "k"]);
  floorTiles(p, 0, 110, W - 1, H - 1, 25, ["p", "u", "k"]);
  p.rect(0, 106, W - 1, 109, "k").rect(0, 105, W - 1, 105, "h");
  p.shade(0, 0, W - 1, H - 1, "k", 0.45);
  vignette(p, 0, 0, W - 1, H - 1, 70, 1);
  return p;
}
load("backroom", backroom());
