import { Pix, dithered } from "./pixel.js";

// ==================== NIGHTMARES ====================
// Os animatrônicos da fase secreta, redondos e do tamanho dos de hoje.
// Quadros: 0-1 parado, 2-5 andando.
export const NIGHT = { width: 54, height: 60, originX: 22, originY: 47 };
export const BOSS = { width: 56, height: 68, originX: 28, originY: 55 };

// Bola com volume: luz em cima na esquerda, sombra embaixo na direita. tone: [luz, cor, sombra]
export function ball(q, x0, y0, x1, y1, [light, base, dark]) {
  const [cx, cy, rx, ry] = [(x0 + x1) / 2, (y0 + y1) / 2, (x1 - x0 + 1) / 2, (y1 - y0 + 1) / 2];
  const big = x1 - x0 > 14;
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      const [nx, ny] = [(x - cx) / rx, (y - cy) / ry];
      if (nx * nx + ny * ny > 1) continue;
      const slope = nx * 0.55 + ny * 0.85;
      const down = big ? dithered(x, y, (slope - 0.3) * 2.6) : slope > 0.55;
      const up = big ? dithered(x, y, (-slope - 0.6) * 3) : slope < -0.6;
      q.px(x, y, down ? dark : up ? light : base);
    }
  }
  return q;
}
// Uma folha do tamanho do sprite: cada peça ganha contorno e cobre a de trás
function paper({ width, height }) {
  const p = new Pix(width, height);
  p.part = (draw) => {
    const q = new Pix(width, height);
    draw(q);
    return p.stamp(q.outlined("k"), 0, 0);
  };
  p.ball = (...at) => p.part((q) => ball(q, ...at));
  p.art = (x, y, art) => p.stamp(Pix.from(art), x, y);
  return p;
}
// Rasgos com o metal por baixo, e fio cortado
const TEAR = "\n.kkk.\nkhshk\nkhhsk\n.kkk.";
const RIP = "\nkk.\n.kk\n..k";
const wire = (p, x, y, dir, c) => p.px(x, y, c).px(x + dir, y - 1, c).px(x + dir * 2, y - 1, c).px(x + dir * 3, y - 2, c).px(x + dir * 3, y - 3, c);
// Dentes pontudos, numa fileira curva. up: os de baixo
const fangs = (p, x0, x1, y, { bend = 2, up = false, long = 3, c = "w" } = {}) => {
  const mid = (x0 + x1) / 2;
  for (let x = x0; x + 1 <= x1; x += 3) {
    const top = Math.round(y - bend * ((x + 0.5 - mid) / (mid - x0)) ** 2);
    const dir = up ? -1 : 1;
    for (let i = 0; i < long; i++) p.px(x, top + i * dir, c);
    for (let i = 0; i < long - 1; i++) p.px(x + 1, top + i * dir, i === long - 2 ? "l" : c);
  }
  return p;
};
// Olho fundo e aceso, com a pálpebra caindo para o nariz. side: 1 no da esquerda
const eye = (p, x, y, side, lid, c, glow = "w") => {
  p.ell(x, y, x + 6, y + 5, "k");
  for (let i = 0; i < 7; i++) p.rect(side > 0 ? x + i : x + 6 - i, y - 1, side > 0 ? x + i : x + 6 - i, y - 1 + Math.floor(i / 3), lid);
  return p.rect(x + 2 + (side > 0 ? 1 : 0), y + 2, x + 3 + (side > 0 ? 1 : 0), y + 3, c).px(x + 3, y + 3, glow);
};
const claws = (p, x, y) => [0, 2, 4].forEach((i) => p.px(x + i, y, "w").px(x + i, y + 1, "w").px(x + i, y + 2, "l"));

const bobOf = (f) => (f < 2 ? f : f % 2);
const liftOf = (f) => (f < 2 ? [0, 0] : [[2, 0], [0, 0], [0, 2], [0, 0]][f - 2]);
const METAL = ["w", "l", "s"];

// Pernas, braços e tronco. hands: os antebraços, que o Riff desenha por conta própria
function body(p, f, tone, { feet = tone, legs = tone, oneMetal = false, hands = [true, true] } = {}) {
  const [left, right] = liftOf(f);
  [[15, 11, left, false], [24, 23, right, oneMetal]].forEach(([leg, foot, lift, metal]) => {
    p.ball(leg, 47 - lift, leg + 5, 55 - lift, metal ? METAL : legs);
    p.ball(foot, 54 - lift, foot + 9, 58 - lift, metal ? METAL : feet);
  });
  [8, 30].forEach((x, i) => {
    if (hands[i]) {
      p.part((q) => q.rect(x + 1, 42, x + 3, 45, "h"));
      p.ball(x - 1, 44, x + 4, 50, tone);
      claws(p, x - 1, 51);
    }
    p.ball(x, 36, x + 5, 42, tone);
  });
  return p.ball(13, 36, 30, 50, tone);
}
const ribs = (p) => {
  p.ell(17, 39, 26, 48, "k");
  [41, 43, 45].forEach((y) => p.rect(18, y, 25, y, "s"));
  return p.rect(21, 40, 22, 47, "l").rect(18, 47, 25, 47, "k");
};
const bow = (p, y, tone) => p.ball(15, y, 20, y + 4, tone).ball(23, y, 28, y + 4, tone).part((q) => q.rect(20, y + 1, 23, y + 3, tone[2], 1));
// Boca aberta: mandíbula atrás, o escuro, e a cabeça por cima com os dentes
function jaw(p, dy, tone, { x0 = 13, x1 = 30, y = 26 } = {}) {
  p.ball(x0, y + 2 + dy, x1, y + 12 + dy, tone);
  p.part((q) => q.ell(x0, y - 2 + dy, x1, y + 8 + dy, "k"));
  p.ell(x0 + 4, y + 2 + dy, x1 - 4, y + 7 + dy, "m");
  return fangs(p, x0 + 2, x1 - 1, y + 9 + dy, { up: true, bend: 3 });
}

const PURPLE = ["R", "v", "V"];
// playing: tocando, com a cabeça batendo no ritmo e a mão nas cordas (quadros 0 a 3)
export function riff(f = 0, playing = false) {
  const p = paper(NIGHT), dy = playing ? [0, 2, 3, 1][f % 4] : bobOf(f), strum = playing ? [-2, 0, 2, 0][f % 4] : 0;
  body(p, playing ? 0 : f, PURPLE, { oneMetal: true, hands: [false, false] });
  ribs(p);
  // Orelhas: uma em pé, a outra partida e pendurada no metal
  p.ball(12, 0 + dy, 17, 16 + dy, PURPLE).rect(14, 4 + dy, 15, 11 + dy, "V");
  p.part((q) => q.line(27, 13 + dy, 29, 7 + dy, "s", 2));
  p.ball(26, 10 + dy, 31, 16 + dy, PURPLE);
  p.part((q) => ball(q, 28, 2 + dy, 39, 7 + dy, PURPLE)).rect(32, 4 + dy, 36, 5 + dy, "V");
  jaw(p, dy, ["v", "V", "D"]);
  p.ball(10, 12 + dy, 33, 28 + dy, PURPLE);
  p.part((q) => ball(q, 13, 21 + dy, 30, 28 + dy, ["w", "l", "s"]));
  fangs(p, 14, 30, 28 + dy);
  eye(p, 13, 15 + dy, 1, "V", "R"); eye(p, 24, 15 + dy, -1, "V", "R");
  p.ell(19, 21 + dy, 24, 24 + dy, "k").art(28, 21 + dy, TEAR).art(19, 12 + dy, RIP).art(11, 21 + dy, RIP);
  wire(p, 9, 18 + dy, -1, "r"); wire(p, 34, 18 + dy, 1, "B");
  bow(p, 37, ["t", "r", "i"]);
  // Guitarra em V
  p.part((q) => q.poly([[2, 42], [6, 40], [18, 47], [16, 52]], "r").poly([[5, 58], [12, 48], [18, 47], [17, 52], [10, 59]], "r").line(17, 48, 34, 38, "d", 2).rect(34, 34, 38, 38, "i", 1));
  p.line(5, 42, 14, 47, "t").line(9, 57, 14, 51, "i").line(12, 50, 34, 38, "l");
  p.ball(13, 45 + strum, 17, 49 + strum, PURPLE).ball(26 + (playing ? strum : 0), 40, 30 + (playing ? strum : 0), 44, PURPLE);
  return p;
}

const YELLOW = ["y", "L", "A"];
const ORANGE = ["a", "o", "d"];
// O cupcake dela: cobertura roxa escorrida, vela e dentes. Também pula sozinho nos sustos
export function cupcake() {
  const p = paper({ width: 20, height: 26 });
  p.part((q) => q.rect(9, 4, 10, 10, "w"));
  p.part((q) => q.ell(8, 0, 11, 5, "o").rect(9, 2, 10, 4, "a"));
  p.part((q) => q.poly([[3, 14], [17, 14], [15, 25], [5, 25]], "d").rect(5, 16, 5, 23, "T").rect(14, 16, 15, 23, "b"));
  p.ball(1, 8, 18, 17, PURPLE);
  // Olhos arregalados e a boca
  [3, 11].forEach((x) => p.ell(x, 10, x + 5, 15, "k").ell(x + 1, 11, x + 4, 14, "w").rect(x + 2, 12, x + 3, 13, "o").px(x + 2, 12, "k"));
  p.rect(4, 18, 15, 22, "k", 1);
  [4, 7, 10, 13].forEach((x) => p.rect(x, 18, x + 1, 18, "w").px(x, 19, "w").rect(x + 1, 22, x + 2, 22, "w").px(x + 2, 21, "w"));
  return p.px(9, 8, "R").art(13, 8, RIP);
}
// withCupcake: false quando o cupcake está voando
export function taylor(f = 0, withCupcake = true) {
  const p = paper(NIGHT), dy = bobOf(f);
  body(p, f, YELLOW, { feet: ORANGE, legs: ORANGE, hands: [true, false] });
  // Joelhos de metal, e a perna amarela em cima
  p.part((q) => ball(q, 14, 45, 20, 50, YELLOW)).part((q) => ball(q, 23, 45, 29, 50, YELLOW));
  p.ball(13, 36, 30, 49, YELLOW);
  // Babador rasgado, com letras roxas
  p.part((q) => q.poly([[14, 37], [30, 37], [29, 45], [26, 44], [23, 48], [20, 45], [17, 47], [14, 43]], "w"));
  p.art(16, 39, "\nvvv.v.vvv\nvv.v.v.v.\nv..vvv.v.\nvvvv.v.v.").px(15, 38, "R").px(28, 42, "t").px(22, 45, "B");
  // Três penas, presas por hastes
  [[13, 3, -1], [20, 0, 0], [27, 3, 1]].forEach(([x, y, side]) => p.rect(x + 1 - side, y + 8 + dy, x + 2 - side, 13 + dy, "s").ball(x, y + dy, x + 3, y + 8 + dy, YELLOW));
  jaw(p, dy, ORANGE);
  p.ball(10, 10 + dy, 33, 28 + dy, YELLOW);
  p.part((q) => ball(q, 11, 20 + dy, 32, 28 + dy, ORANGE));
  p.part((q) => ball(q, 16, 18 + dy, 27, 25 + dy, ORANGE)).rect(16, 24 + dy, 27, 25 + dy, "o").px(19, 21 + dy, "K").px(24, 21 + dy, "K");
  fangs(p, 14, 30, 28 + dy, { long: 4 });
  // Um olho branco e um vermelho
  eye(p, 12, 14 + dy, 1, "O", "l"); eye(p, 25, 14 + dy, -1, "O", "r");
  p.art(14, 11 + dy, TEAR).art(27, 11 + dy, RIP).art(12, 23 + dy, RIP);
  wire(p, 9, 17 + dy, -1, "B"); wire(p, 34, 17 + dy, 1, "r");
  // Braço esticado, com a bandeja na palma
  p.ball(32, 42, 41, 48, YELLOW);
  p.part((q) => q.rect(31, 41, 47, 42, "s")).rect(31, 41, 47, 41, "l");
  if (withCupcake) p.stamp(cupcake(), 29, 15);
  [36, 39, 42].forEach((x) => p.px(x, 40, "w").px(x, 41, "l").px(x, 42, "l"));
  return p;
}

const RED = ["t", "r", "i"];
export function gancho(f = 0) {
  const p = paper(NIGHT), dy = bobOf(f);
  body(p, f, RED, { feet: METAL, legs: METAL });
  ribs(p);
  // Calça rasgada
  p.part((q) => q.poly([[14, 47], [30, 47], [31, 53], [28, 51], [26, 54], [22, 50], [18, 54], [16, 51], [13, 53]], "b")).rect(14, 47, 29, 47, "K").rect(21, 47, 22, 48, "a");
  // Gancho no lugar da mão
  p.rect(28, 50, 35, 54, null);
  p.part((q) => q.rect(30, 49, 33, 50, "a").rect(31, 51, 32, 52, "s").line(32, 53, 34, 55, "l").line(35, 55, 37, 53, "l").rect(37, 50, 37, 52, "l"));
  // Orelhas pontudas e topete
  p.part((q) => q.poly([[6, 3 + dy], [17, 9 + dy], [15, 20 + dy], [9, 17 + dy]], "r").poly([[9, 7 + dy], [14, 11 + dy], [13, 16 + dy], [11, 15 + dy]], "m"));
  p.part((q) => q.poly([[38, 3 + dy], [27, 9 + dy], [29, 20 + dy], [35, 17 + dy]], "r").poly([[35, 7 + dy], [30, 11 + dy], [31, 16 + dy], [33, 15 + dy]], "h"));
  p.part((q) => q.poly([[17, 14 + dy], [17, 7 + dy], [21, 11 + dy], [22, 5 + dy], [25, 11 + dy], [28, 8 + dy], [27, 15 + dy]], "t"));
  jaw(p, dy, ["r", "i", "m"]);
  p.ball(10, 11 + dy, 33, 27 + dy, RED);
  // Pelo das bochechas, espetado
  p.part((q) => q.poly([[12, 19 + dy], [5, 24 + dy], [10, 24 + dy], [8, 28 + dy], [16, 26 + dy]], "r")).part((q) => q.poly([[32, 19 + dy], [39, 24 + dy], [34, 24 + dy], [36, 28 + dy], [28, 26 + dy]], "i"));
  p.rect(12, 19 + dy, 15, 25 + dy, "r").rect(29, 19 + dy, 31, 25 + dy, "r");
  p.part((q) => ball(q, 14, 19 + dy, 29, 28 + dy, ["S", "T", "d"]));
  fangs(p, 14, 30, 28 + dy);
  eye(p, 12, 14 + dy, 1, "i", "y", "c");
  p.line(12, 11 + dy, 33, 18 + dy, "k").ell(25, 14 + dy, 31, 20 + dy, "k").rect(26, 15 + dy, 28, 15 + dy, "h");
  p.ell(18, 18 + dy, 25, 22 + dy, "k").rect(20, 19 + dy, 21, 19 + dy, "s").art(19, 11 + dy, RIP).art(29, 22 + dy, TEAR);
  wire(p, 7, 21 + dy, -1, "B"); wire(p, 36, 21 + dy, 1, "B");
  return p;
}

export function turbo(f = 0) {
  const p = paper(NIGHT), dy = bobOf(f), white = ["w", "l", "s"];
  // Tudo 4 pixels para cima, por causa do skate
  const q0 = paper(NIGHT);
  body(q0, 0, white, { feet: PURPLE });
  q0.ell(17, 39, 26, 49, "v").ell(18, 41, 25, 48, "k").rect(19, 43, 24, 43, "s").rect(19, 45, 24, 45, "s");
  p.stamp(q0, 0, -4);
  [8, 32].forEach((x) => p.ball(x, 56, x + 3, 59, ["w", "s", "h"]));
  p.part((q) => q.rect(4, 55, 39, 56, "r").rect(5, 56, 38, 56, "i").rect(2, 53, 4, 54, "r").rect(39, 53, 41, 54, "r"));
  const up = dy - 4;
  [[8, "v"], [28, "h"]].forEach(([x, inner]) => p.ball(x, 11 + up, x + 7, 18 + up, white).ell(x + 2, 13 + up, x + 5, 16 + up, inner));
  jaw(p, up, ["v", "V", "D"]);
  p.ball(10, 12 + up, 33, 28 + up, white);
  p.part((q) => ball(q, 11, 20 + up, 32, 28 + up, PURPLE));
  p.ell(11, 21 + up, 14, 24 + up, "t").ell(29, 21 + up, 32, 24 + up, "t");
  fangs(p, 14, 30, 28 + up);
  eye(p, 13, 15 + up, 1, "s", "Y", "C"); eye(p, 24, 15 + up, -1, "s", "Y", "C");
  p.ell(19, 20 + up, 24, 23 + up, "k").rect(20, 20 + up, 21, 20 + up, "s").art(27, 12 + up, TEAR).art(12, 14 + up, RIP).art(27, 24 + up, RIP);
  p.part((q) => q.rect(17, 5 + up, 26, 12 + up, "n").rect(14, 12 + up, 29, 13 + up, "n").rect(17, 10 + up, 26, 11 + up, "v").rect(18, 6 + up, 19, 8 + up, "p"));
  bow(p, 33, ["h", "p", "u"]);
  wire(p, 35, 20 + up, 1, "r"); wire(p, 8, 20 + up, -1, "B");
  return p;
}
// O balão dele também morde
export function balloon() {
  const p = paper({ width: 16, height: 30 });
  p.part((q) => ball(q, 1, 1, 14, 17, RED).rect(7, 18, 8, 19, "i"));
  p.line(7, 20, 10, 29, "l").ell(3, 6, 6, 9, "k").ell(9, 6, 12, 9, "k").px(5, 8, "w").px(10, 8, "w").ell(3, 10, 12, 14, "k");
  [4, 6, 8, 10].forEach((x) => p.px(x, 11, "w").px(x + 1, 13, "w"));
  return p;
}

// closed: andando, com a tampa abaixada. Só os olhos e as garras aparecem na fresta
export function caixinha(f = 0, closed = false) {
  const p = paper(NIGHT), dy = bobOf(f);
  if (closed) {
    const hop = f % 2;
    p.part((q) => q.rect(9, 40 - hop, 34, 58 - hop, "l", 2).rect(9, 40 - hop, 11, 56 - hop, "w").rect(32, 40 - hop, 34, 57 - hop, "s").rect(19, 40 - hop, 24, 58 - hop, "v").rect(23, 40 - hop, 24, 58 - hop, "V"));
    p.part((q) => q.ell(8, 34 - hop, 35, 47 - hop, "k"));
    fangs(p, 12, 33, 45 - hop, { up: true, bend: 2 });
    p.rect(15, 38 - hop, 17, 40 - hop, "w").rect(26, 38 - hop, 28, 40 - hop, "w").px(16, 39 - hop, "k").px(27, 39 - hop, "k");
    p.part((q) => ball(q, 7, 28 - hop * 2, 36, 36 - hop * 2, PURPLE)).part((q) => q.rect(20, 24 - hop * 2, 23, 28 - hop * 2, "v", 1));
    fangs(p, 10, 34, 36 - hop * 2, { bend: -1 });
    [10, 13, 30, 33].forEach((x) => p.rect(x, 43 - hop, x, 46 - hop, "w").px(x, 47 - hop, "l"));
    return p.art(12, 51 - hop, TEAR).art(27, 53 - hop, RIP);
  }
  p.part((q) => ball(q, 9, 37, 34, 42, ["v", "V", "D"]));
  // Corpo fino, só ossos
  p.part((q) => q.rect(20, 28, 23, 46, "n"));
  [33, 36].forEach((y) => p.part((q) => q.ell(16, y, 27, y + 1, "n")).rect(17, y, 19, y, "w").rect(24, y, 26, y, "w"));
  // Braços compridos, com listras e garras
  [(x) => x, (x) => 43 - x].forEach((x) => {
    p.part((q) => q.line(x(17), 34, x(7), 29, "n", 2).line(x(7), 29, x(5), 19, "n", 2));
    [22, 26].forEach((y) => p.rect(Math.min(x(5), x(6)), y, Math.max(x(5), x(7)), y, "w"));
    [3, 5, 7].forEach((a, i) => p.rect(x(a), 12 + (i % 2 ? -1 : 0), x(a), 18, "w").px(x(a), 11 + (i % 2 ? -1 : 0), "l"));
  });
  // Máscara
  p.ball(11, 5 + dy, 32, 28 + dy, ["w", "w", "l"]);
  p.ell(12, 10 + dy, 19, 17 + dy, "k").ell(24, 10 + dy, 31, 17 + dy, "k").rect(15, 13 + dy, 16, 14 + dy, "w").rect(27, 13 + dy, 28, 14 + dy, "w");
  p.rect(15, 18 + dy, 16, 22 + dy, "v").rect(27, 18 + dy, 28, 22 + dy, "v");
  p.stamp(new Pix(NIGHT.width, NIGHT.height).ell(13, 16 + dy, 30, 27 + dy, "k").ell(12, 13 + dy, 31, 21 + dy, null), 0, 0);
  fangs(p, 16, 28, 23 + dy, { bend: 1, long: 2 }); fangs(p, 17, 27, 26 + dy, { up: true, bend: 1, long: 2 });
  p.line(23, 5 + dy, 21, 8 + dy, "s").line(21, 8 + dy, 23, 10 + dy, "s");
  // A caixa também morde
  p.part((q) => q.rect(9, 43, 34, 58, "l", 2).rect(9, 43, 11, 56, "w").rect(32, 43, 34, 57, "s").rect(19, 43, 24, 58, "v").rect(23, 43, 24, 58, "V"));
  p.part((q) => q.ell(8, 40, 35, 47, "k"));
  fangs(p, 10, 34, 41, { bend: -2 }); fangs(p, 12, 33, 48, { up: true, bend: 2 });
  p.art(12, 51, TEAR).art(27, 53, RIP);
  return p;
}

// Fredbear do pesadelo: o maior, com uma boca na barriga
export function fredbear(f = 0, { tone = ["L", "A", "O"], low = ["A", "O", "K"], hat = PURPLE, muzzle = ["y", "L", "A"], inner = "O", lid = "O" } = {}) {
  const p = paper(BOSS), dy = bobOf(f), [left, right] = liftOf(f);
  [[17, 12, left], [31, 30, right]].forEach(([leg, foot, lift]) => p.ball(leg, 54 - lift, leg + 7, 63 - lift, tone).ball(foot, 61 - lift, foot + 13, 66 - lift, tone));
  [[6, 5], [42, 43]].forEach(([x, low2]) => {
    p.part((q) => q.rect(x + 2, 46, x + 5, 50, "h"));
    p.ball(low2, 48, low2 + 7, 56, tone).ball(x, 38, x + 7, 47, tone);
    [0, 3, 6].forEach((i) => p.rect(low2 + i, 57, low2 + i, 60, "w").px(low2 + i, 61, "l"));
  });
  p.ball(13, 37, 42, 59, tone);
  p.ell(17, 44, 38, 56, "k").ell(21, 48, 34, 54, "m");
  fangs(p, 19, 37, 46, { bend: -2, long: 4 }); fangs(p, 19, 37, 55, { up: true, bend: 2, long: 4 });
  // Orelhas, mandíbula e cabeça
  [9, 37].forEach((x) => p.ball(x, 8 + dy, x + 9, 17 + dy, tone).ell(x + 2, 10 + dy, x + 7, 15 + dy, inner));
  p.ball(14, 29 + dy, 41, 42 + dy, low);
  p.part((q) => q.ell(13, 24 + dy, 42, 38 + dy, "k"));
  p.ell(19, 30 + dy, 36, 37 + dy, "m");
  fangs(p, 16, 40, 39 + dy, { up: true, bend: 4, long: 4 });
  p.ball(12, 10 + dy, 43, 31 + dy, tone);
  p.part((q) => ball(q, 17, 22 + dy, 38, 32 + dy, muzzle));
  fangs(p, 15, 41, 31 + dy, { bend: 3, long: 4 });
  p.ell(23, 21 + dy, 32, 26 + dy, "k").rect(25, 22 + dy, 27, 22 + dy, "h");
  [[15, 1], [33, -1]].forEach(([x, side]) => {
    p.ell(x, 14 + dy, x + 8, 21 + dy, "k").ell(x + 3, 17 + dy, x + 5, 19 + dy, "t").px(x + 4, 18 + dy, "w");
    for (let i = 0; i < 9; i++) p.rect(side > 0 ? x + i : x + 8 - i, 13 + dy, side > 0 ? x + i : x + 8 - i, 13 + dy + Math.floor(i / 3), lid);
  });
  p.art(35, 11 + dy, TEAR).art(13, 23 + dy, TEAR).art(22, 11 + dy, RIP).art(37, 26 + dy, RIP).art(38, 41, TEAR).art(5, 51, RIP);
  p.part((q) => q.rect(22, 1 + dy, 33, 8 + dy, hat[1], 1).rect(18, 9 + dy, 37, 10 + dy, hat[1]).rect(22, 7 + dy, 33, 8 + dy, hat[2]).rect(23, 2 + dy, 24, 6 + dy, hat[0]));
  p.ball(18, 38, 25, 43, hat).ball(30, 38, 37, 43, hat).part((q) => q.rect(25, 39, 30, 42, hat[2], 1));
  wire(p, 11, 21 + dy, -1, "r"); wire(p, 44, 21 + dy, 1, "B"); wire(p, 45, 10 + dy, 1, "r");
  return p;
}
export const BLACK = { tone: ["h", "u", "n"], low: ["u", "n", "k"], hat: ["c", "y", "a"], muzzle: ["h", "p", "u"], inner: "n", lid: "n" };

export const NIGHTMARES = { taylor, riff, gancho, turbo, caixinha };
