import { k, PX, ORANGE, drawSpriteAt, drawText, frameAt, snap } from "./engine.js";
import { KITCHEN_RIGHT } from "./config.js";
import { Pix } from "./pixel.js";
import { load, range } from "./sprites.js";
import { ICON } from "./icons.js";
import { fallInLove } from "./animatronics.js";
import { drawBar, drawCharacter, drawShadow, walkFrame } from "./draw.js";

// ==================== KHALID, TODDY E PABLIN ====================
// De vez em quando um deles começa o nível do lado de alguém. Parecem bichos como outros
// quaisquer, até um animatrônico ir para cima do dono: aí o golpe não vale, e depois eles
// precisam de um tempo para se recuperar.
//
// cat:     Khalid, um gato laranja. Fica de pé e puxa a cimitarra
// dog:     Toddy, um pinscher marrom. Não usa arma: abaixa o peito e late
// rooster: Pablin, um galo garnizé. Não usa arma: dá bicada. Já a Taylor ele não bica:
//          quando ela chega perto do dono, ele vai até ela e ela se apaixona
//
// A regra para quem joga: sem barra em cima do bicho, ele defende qualquer golpe. Depois,
// a barra enche em REST segundos, e nos primeiros SAFE_TIME ninguém encosta no dono.
//
// Quem decide tudo é quem roda a partida (solo ou host); os outros só recebem a posição.
const PET_CHANCE = 0.1;
const REST = 7;
const SAFE_TIME = 3;
// Depois do golpe ele ainda fica um pouco em guarda
const SLASH_TIME = 0.4;
// Toddy late três vezes, no ritmo do som "woof" (src/audio.js)
const BARK_TIME = 0.34;
const BARKS = 3;
const STAND_TIME = 1.5;
const SPEED = 380;
// Indo até a Taylor ele nunca anda mais devagar que isto, senão não alcança a que tem pressa
const DATE_SPEED = 260;
// A que distância do dono a Taylor chama a atenção do Pablin, e quanto dura a paixão
const CRUSH_RANGE = 150;
const LOVE_TIME = 5;
const DATE_GAP = 52;

// Olham para a direita. Quadros: 0-1 parado, 2-5 andando, 6 em guarda, 7 golpe.
const FRAMES = { idle: 2, walk: 4, guard: 6, slash: 7 };
// heel: distância até o dono. margin: até onde chega perto da parede. reach: onde para no golpe.
const PETS = {
  cat: { width: 36, height: 33, originX: 13, originY: 20, heel: 48, margin: 30, reach: 26 },
  dog: { width: 44, height: 37, originX: 17, originY: 24, heel: 56, margin: 42, reach: 14 },
  rooster: { width: 46, height: 48, originX: 21, originY: 35, heel: 54, margin: 40, reach: 26 },
};

// Um sorteio só: a chance é a mesma para todos, e nunca vem mais de um
export const pickPet = () => Object.keys(PETS)[Math.floor(Math.random() / PET_CHANCE)] ?? null;

// ---------- Khalid ----------
// Lâmina curva: larga perto da ponta, com o fio claro do lado de fora
function scimitar(raised) {
  const p = new Pix(PETS.cat.width, PETS.cat.height);
  if (raised) {
    p.poly([[22, 17], [25, 18], [29, 13], [31, 7], [28, 1], [27, 7], [24, 12]], "l");
    p.line(25, 17, 28, 13, "w").line(29, 11, 29, 6, "w").px(28, 4, "w");
    p.line(20, 17, 25, 19, "a");
  } else {
    p.poly([[24, 19], [24, 23], [29, 24], [33, 21], [34, 15], [31, 18], [28, 20]], "l");
    p.line(25, 22, 29, 23, "w").line(30, 22, 32, 20, "w").px(33, 18, "w");
    p.rect(23, 17, 23, 24, "a");
  }
  return p.outlined("k");
}

// (x, y) é o canto da cabeça. mood: calm, brave ou meow
function catHead(p, x, y, mood) {
  p.poly([[x + 1, y + 11], [x + 1, y], [x + 8, y + 6]], "o").rect(x + 3, y + 4, x + 4, y + 5, "P");
  p.poly([[x + 10, y + 6], [x + 17, y], [x + 17, y + 11]], "o").rect(x + 14, y + 4, x + 15, y + 5, "P");
  p.ell(x, y + 5, x + 18, y + 18, "o").shade(x, y + 14, x + 18, y + 18, "d", 0.4, ["o"]);
  // Listras da testa e da bochecha
  [7, 9, 11].forEach((dx, i) => p.rect(x + dx, y + 5, x + dx, y + 7 + (i % 2), "d"));
  p.rect(x, y + 12, x + 2, y + 12, "d").rect(x + 1, y + 14, x + 3, y + 14, "d");
  // Focinho, nariz e boca
  p.ell(x + 9, y + 12, x + 18, y + 17, "c").rect(x + 13, y + 12, x + 14, y + 12, "R");
  if (mood === "meow") p.rect(x + 11, y + 14, x + 16, y + 16, "m").px(x + 11, y + 14, "w").px(x + 16, y + 14, "w");
  else p.rect(x + 12, y + 15, x + 15, y + 15, "b");
  // Olhos verdes, com a sobrancelha de quem não está brincando na hora da briga
  [5, 12].forEach((dx, i) => {
    p.rect(x + dx, y + 9, x + dx + 2, y + 11, "G").rect(x + dx + 1, y + 9, x + dx + 1, y + 11, "k");
    if (mood !== "calm") p.line(x + dx - 1, y + (i ? 8 : 7), x + dx + 3, y + (i ? 7 : 8), "K");
  });
}

function catSitting(p, wag) {
  // Rabo enrolado no chão
  p.line(7, 29, 2, 29, "o", 2).line(2, 29, 1, 26 - wag, "o", 2).rect(1, 24 - wag, 2, 25 - wag, "c");
  // Costas, coxa e peito
  p.ell(5, 16, 19, 31, "o").ell(5, 23, 14, 31, "o").ell(12, 20, 19, 29, "c");
  [18, 21, 24].forEach((y) => p.rect(5, y, 7, y, "d"));
  p.line(8, 25, 12, 25, "d").line(13, 26, 13, 29, "d");
  // Patas da frente juntinhas
  p.rect(14, 26, 15, 30, "o").rect(18, 26, 19, 30, "o");
  p.rect(9, 30, 12, 31, "c").rect(14, 30, 16, 31, "c").rect(18, 30, 20, 31, "c");
  p.rect(7, 20, 19, 22, "r").rect(15, 22, 16, 23, "y");
  catHead(p, 4, 2 + wag, "calm");
}

function catWalking(p, step) {
  const y = -(step % 2);
  // Rabo em pé
  p.line(3, 21 + y, 1, 16 + y, "o", 2).line(1, 16 + y, 2 + (step % 2), 11 + y, "o", 2).rect(2 + (step % 2), 9 + y, 3 + (step % 2), 11 + y, "c");
  // Quatro patas, trocando em diagonal
  const swing = [2, 0, -2, 0][step];
  [[5, 1], [9, -1], [16, 1], [20, -1]].forEach(([x, dir], i) => {
    const dx = x + swing * dir;
    p.rect(dx, 26 + y, dx + 2, 30, i % 2 ? "d" : "o").rect(dx, 30, dx + 3, 31, "c");
  });
  // Corpo comprido e listrado
  p.ell(3, 18 + y, 24, 28 + y, "o").shade(3, 25 + y, 24, 28 + y, "d", 0.4, ["o"]);
  [6, 9, 12].forEach((x) => p.rect(x, 18 + y, x, 21 + y, "d"));
  p.rect(16, 25 + y, 26, 26 + y, "r").rect(22, 27 + y, 23, 28 + y, "y");
  catHead(p, 13, 7 + y, "calm");
}

function catStanding(p, slashing) {
  // Rabo, com a ponta clara
  p.line(6, 26, 2, 24, "o", 2).line(2, 24, 1, 19, "o", 2).line(1, 19, 2, 17, "c", 2);
  // Pernas e patas
  [8, 14].forEach((x) => p.rect(x, 26, x + 2, 29, "o").ell(x - 1, 28, x + 3, 31, "c"));
  // Corpo, barriga e coleira
  p.ell(6, 17, 18, 29, "o").ell(10, 19, 17, 28, "c").rect(7, 19, 17, 20, "r");
  catHead(p, 3, 1, slashing ? "meow" : "brave");
  // O braço da frente segura a cimitarra
  p.stamp(scimitar(!slashing), 0, 0);
  p.line(17, 21, 20, 20, "o", 2).ell(19, slashing ? 19 : 18, 22, slashing ? 22 : 21, "c");
}

// ---------- Toddy ----------
// Pinscher marrom: orelhas enormes em pé, manchas cor de caramelo na sobrancelha, no focinho,
// no peito e nas patas, coleira preta pespontada com um guizo dourado
function dogHead(p, x, y, mood) {
  // Orelhas, a de trás primeiro
  p.poly([[x + 8, y + 9], [x + 10, y], [x + 13, y - 3], [x + 15, y + 2], [x + 14, y + 10]], "b");
  p.line(x + 12, y + 1, x + 12, y + 6, "d");
  p.poly([[x - 1, y + 11], [x - 2, y + 2], [x, y - 3], [x + 5, y + 2], [x + 8, y + 10]], "b");
  p.poly([[x + 1, y + 9], [x, y + 3], [x + 1, y], [x + 4, y + 4], [x + 5, y + 9]], "d");
  // Cabeça e focinho fino
  p.ell(x, y + 6, x + 14, y + 18, "b");
  p.poly([[x + 9, y + 9], [x + 16, y + 11], [x + 21, y + 13], [x + 21, y + 17], [x + 9, y + 18]], "b");
  p.poly([[x + 7, y + 16], [x + 13, y + 14], [x + 20, y + 16], [x + 20, y + 18], [x + 8, y + 19]], "T");
  p.rect(x + 19, y + 12, x + 21, y + 14, "d").px(x + 19, y + 12, "S").px(x + 21, y + 14, "K");
  if (mood === "bark") p.rect(x + 11, y + 17, x + 18, y + 20, "m", 1).px(x + 12, y + 17, "w").px(x + 17, y + 17, "w");
  else p.line(x + 12, y + 17, x + 18, y + 17, "K");
  // Olhos, com a pinta de caramelo em cima
  [4, 10].forEach((dx, i) => {
    p.rect(x + dx, y + 10, x + dx + 3, y + 13, "w").rect(x + dx + 1, y + 10, x + dx + 3, y + 13, "d");
    p.rect(x + dx + 2, y + 11, x + dx + 2, y + 12, "k").px(x + dx + 1, y + 10, "w");
    if (mood === "calm") p.rect(x + dx + 1, y + 8, x + dx + 2, y + 8, "T");
    else p.line(x + dx, y + (i ? 9 : 8), x + dx + 3, y + (i ? 8 : 9), "T");
  });
}

// Coleira de (x0, y0) a (x1, y1), com o guizo pendurado
function dogCollar(p, x0, y0, x1, y1) {
  p.line(x0, y0, x1, y1, "k", 2);
  for (let i = 1; i < x1 - x0; i += 3) p.px(x0 + i, y0 + ((y1 - y0) * i) / (x1 - x0), "s");
  p.rect(x1 - 2, y1 + 2, x1 - 1, y1 + 3, "y").px(x1 - 1, y1 + 3, "a").rect(x1 - 5, y1 + 2, x1 - 4, y1 + 2, "l");
}

function dogSitting(p, wag) {
  // Rabinho curto
  p.line(6, 29, 3, 27 - wag * 2, "b", 2);
  // Costas, coxa e peito
  p.poly([[13, 16], [23, 18], [24, 34], [6, 34], [6, 27]], "b").ell(4, 24, 16, 35, "b");
  p.ell(18, 23, 24, 31, "T").line(9, 27, 13, 30, "K").shade(4, 24, 16, 35, "d", 0.2, ["b"]);
  // Patas
  p.rect(17, 27, 19, 32, "b").rect(22, 27, 24, 32, "b");
  p.rect(17, 31, 19, 35, "T").rect(22, 31, 24, 35, "T").rect(18, 35, 21, 35, "T").rect(23, 35, 26, 35, "T");
  p.rect(7, 34, 14, 35, "T");
  dogHead(p, 8, 4 + wag, "calm");
  dogCollar(p, 11, 24 + wag, 23, 25 + wag);
}

function dogWalking(p, step) {
  const y = -(step % 2);
  p.line(4, 21 + y, 1, 18 + y - (step % 2), "b", 2);
  // Pernas finas, trocando em diagonal: marrons em cima, caramelo embaixo
  const swing = [2, 0, -2, 0][step];
  [[4, 1], [10, -1], [19, 1], [25, -1]].forEach(([x, dir]) => {
    const dx = x + swing * dir;
    p.line(x, 26 + y, dx, 29, "b", 3).rect(dx, 32, dx + 1, 35, "T").rect(dx, 35, dx + 3, 35, "T");
  });
  // Corpo enxuto, com a barriga recolhida
  p.poly([[3, 21 + y], [8, 18 + y], [24, 17 + y], [28, 21 + y], [27, 29 + y], [21, 30 + y], [12, 27 + y], [4, 28 + y]], "b");
  p.ell(3, 19 + y, 11, 29 + y, "b").ell(23, 23 + y, 28, 30 + y, "T");
  p.shade(6, 18 + y, 24, 20 + y, "d", 0.3, ["b"]);
  dogHead(p, 20, 4 + y, "calm");
  dogCollar(p, 19, 20 + y, 28, 26 + y);
}

// Peito no chão, bumbum para cima: é assim que ele chama para a briga
function dogBowing(p, barking) {
  p.line(7, 13, 4, barking ? 8 : 9, "b", 2);
  // Pernas de trás esticadas
  [5, 11].forEach((x) => p.rect(x, 22, x + 2, 31, "b").rect(x, 30, x + 1, 35, "T").rect(x, 35, x + 3, 35, "T"));
  // Costas descendo até o peito, que quase encosta no chão
  p.poly([[4, 16], [9, 12], [15, 13], [29, 24], [29, 34], [21, 34], [13, 26], [5, 26]], "b").ell(3, 13, 14, 27, "b");
  p.shade(6, 13, 20, 17, "d", 0.3, ["b"]);
  // Patas da frente deitadas
  p.line(22, 31, 28, 32, "b", 3).rect(27, 32, 34, 35, "T", 1).rect(33, 35, 36, 35, "T");
  p.line(30, 34, 31, 35, "d").line(34, 34, 34, 35, "d");
  const y = barking ? 8 : 11;
  dogHead(p, 18, y, barking ? "bark" : "brave");
  dogCollar(p, 17, y + 15, 26, y + 20);
}

// ---------- Pablin ----------
// Peito estufado, corpo acobreado, crista e barbela vermelhas, rabo preto-azulado e pernas
// claras. (hx, hy) é quanto a cabeça sai do lugar; lift, quanto cada pé sobe.
function pablin(p, { hx = 0, hy = 0, lift = [0, 0], open = false, wings = false }) {
  // Rabo: penas compridas em arco, com brilho azul e verde
  const plume = (points, shine) => {
    [["k", 5, -1], ["N", 3, 0], [shine, 1, 0]].forEach(([color, thick, shift]) => {
      points.slice(1).forEach(([x, y], n) => {
        const [fromX, fromY] = points[n];
        p.line(fromX + shift, fromY + shift, x + shift, y + shift, color, thick);
      });
    });
  };
  plume([[15, 32], [9, 32], [6, 38]], "B");
  plume([[14, 30], [7, 27], [3, 29], [2, 34]], "g");
  plume([[14, 28], [8, 21], [4, 20], [2, 25]], "B");
  plume([[15, 26], [12, 16], [8, 11], [4, 10], [1, 13]], "g");

  // Pernas claras, com espora
  [[18, 0], [25, 1]].forEach(([x, i]) => {
    p.rect(x - 1, 37, x + 3, 41 - lift[i], "d");
    p.rect(x, 41 - lift[i], x + 1, 45 - lift[i], "l").px(x - 1, 43 - lift[i], "w");
    p.rect(x - 1, 46 - lift[i], x + 4, 46 - lift[i], "w");
  });

  // Corpo, com as penas alaranjadas caindo para o rabo e o peito estufado
  p.ell(11, 25, 30, 40, "d").ell(18, 22, 34, 39, "d");
  p.shade(11, 35, 34, 40, "i", 0.4, ["d"]).shade(27, 24, 34, 35, "o", 0.3, ["d"]);
  // Asa: fechada, ou aberta na hora de estufar
  if (wings) {
    p.poly([[14, 32], [25, 30], [21, 18], [13, 13], [11, 21]], "i").line(14, 17, 18, 29, "d").line(18, 18, 22, 29, "d");
  } else {
    p.ell(14, 28, 27, 37, "i").shade(14, 28, 27, 32, "d", 0.5, ["i"]).line(15, 33, 23, 34, "b").line(15, 35, 21, 36, "b");
  }
  [[13, 26], [11, 28], [15, 27], [13, 31]].forEach(([x, y]) => p.line(x, y, x - 2, y + 7, "o"));

  // Pescoço de cobre, comprido, do peito até a cabeça
  const [x, y] = [23 + hx, 12 + hy];
  p.poly([[18, 30], [x - 1, y + 4], [x + 8, y + 4], [33, 30], [26, 34]], "o");
  p.poly([[18, 30], [x - 1, y + 4], [x + 2, y + 4], [22, 32]], "d");
  p.line(x + 3, y + 6, 23, 31, "d").line(x + 6, y + 8, 28, 31, "d").line(x + 4, y + 7, 26, 30, "a");
  // Cristona em pé, serrilhada: quatro pontas largas, separadas até a base
  p.rect(x - 3, y - 3, x + 10, y + 2, "r", 1);
  [[-4, -7], [0, -10], [4, -11], [8, -8]].forEach(([dx, top]) => {
    p.rect(x + dx, y + top + 4, x + dx + 2, y - 3, "r");
    p.rect(x + dx, y + top + 1, x + dx + 1, y + top + 3, "r").px(x + dx, y + top, "r");
    p.rect(x + dx, y + top + 2, x + dx, y - 4, "t");
  });
  p.line(x - 2, y - 2, x + 9, y - 2, "t");
  // Cabeça e barbela
  p.ell(x, y, x + 9, y + 8, "o").ell(x + 3, y + 1, x + 9, y + 7, "r").rect(x + 1, y + 5, x + 2, y + 6, "w");
  p.poly([[x + 9, y + 2], [x + 14, y + 5], [x + 9, y + (open ? 4 : 6)]], "a");
  if (open) p.poly([[x + 9, y + 6], [x + 13, y + 8], [x + 9, y + 8]], "a");
  p.ell(x + 6, y + 6, x + 10, y + 12, "r").rect(x + 7, y + 8, x + 7, y + 10, "R");
  p.rect(x + 5, y + 2, x + 7, y + 4, "y").rect(x + 6, y + 3, x + 7, y + 4, "k");
}

const roosterIdle = (p, beat) => pablin(p, { hy: beat });
// Galinha andando: a cabeça vai, o corpo alcança
const roosterWalking = (p, step) =>
  pablin(p, { hx: [0, 2, 0, 2][step], hy: step % 2, lift: [[0, 0], [3, 0], [0, 0], [0, 3]][step] });
const roosterFighting = (p, pecking) =>
  pablin(p, pecking ? { hx: 7, hy: 12, open: true, wings: true } : { hx: -1, wings: true });

// ---------- Sprites ----------
const POSES = {
  cat: [catSitting, catWalking, catStanding],
  dog: [dogSitting, dogWalking, dogBowing],
  rooster: [roosterIdle, roosterWalking, roosterFighting],
};
Object.entries(POSES).forEach(([kind, [sit, walk, stand]]) => {
  load(kind, range(FRAMES.slash + 1).map((frame) => {
    const p = new Pix(PETS[kind].width, PETS[kind].height);
    if (frame < FRAMES.idle) sit(p, frame);
    else if (frame < FRAMES.guard) walk(p, frame - FRAMES.idle);
    else stand(p, frame === FRAMES.slash);
    return p.outlined("k");
  }));
});

// Rastro do golpe: uma lua fina na frente dele
const ARC = { width: 18, height: 32 };
load("pet-arc", range(2).map((frame) => {
  const p = new Pix(ARC.width, ARC.height);
  p.ell(-18, 0, 16 - frame, 31, frame ? "C" : "w").ell(-20, 0, 12 - frame, 31, null);
  return p;
}));

// Latido: ondas saindo da boca, a de fora só no segundo quadro
const WAVES = { width: 16, height: 22 };
load("pet-bark", range(2).map((frame) => {
  const p = new Pix(WAVES.width, WAVES.height);
  [[3, 7], [8, 4], [13, 0]].slice(0, 2 + frame).forEach(([x, top], i) => {
    const bottom = WAVES.height - 1 - top;
    p.line(x - 2, top, x, top + 3, "c").line(x, top + 3, x, bottom - 3, i ? "c" : "w").line(x, bottom - 3, x - 2, bottom, "c");
  });
  return p.outlined("k");
}));

// ---------- Comportamento ----------
export function createPet(kind, owner) {
  return {
    kind,
    owner: owner.pid,
    x: owner.pos.x - PETS[kind].heel,
    y: owner.pos.y - 4,
    facing: 1,
    moving: false,
    stand: 0,
    rest: 0,
    // Pablin de olho numa Taylor. inLove: ela já se apaixonou
    crush: null,
    inLove: false,
    // Só nos aparelhos que recebem a posição pela rede
    target: null,
  };
}

// Anda até (x, y), mais rápido quanto mais longe. Devolve true quando já está lá.
function walkTo(pet, x, y, dt, slowest = 80) {
  const way = k.vec2(x - pet.x, y - pet.y);
  const dist = way.len();
  if (dist < 8) return true;
  const step = Math.min(1, (Math.min(SPEED, slowest + dist * 5) * dt) / dist);
  pet.x += way.x * step;
  pet.y += way.y * step;
  if (Math.abs(way.x) > 4) pet.facing = Math.sign(way.x);
  pet.moving = true;
  return false;
}

// Fica um passo atrás do dono, sem passar das paredes
function follow(pet, owner, dt) {
  const { heel, margin } = PETS[pet.kind];
  const x = k.clamp(owner.pos.x - owner.facing * heel, margin, KITCHEN_RIGHT - margin);
  if (walkTo(pet, x, owner.pos.y - 4, dt)) pet.facing = owner.facing;
}

const isNear = (a, owner) => Math.hypot(a.x - owner.pos.x, a.y - owner.pos.y) < CRUSH_RANGE;

// Já ajudou: a barra começa a encher, e o dono tem um tempinho para sair de perto
function recover(pet, owner) {
  pet.crush = null;
  pet.inLove = false;
  pet.rest = REST;
  owner.hitCooldown = Math.max(owner.hitCooldown, SAFE_TIME);
  owner.shockCooldown = Math.max(owner.shockCooldown, SAFE_TIME);
}

// De que lado da Taylor ele para: o mais perto, a não ser que ali seja parede
function sideOf(pet, taylor) {
  const room = PETS[pet.kind].margin + DATE_GAP;
  if (taylor.x < room) return 1;
  if (taylor.x > KITCHEN_RIGHT - room) return -1;
  return pet.x < taylor.x ? -1 : 1;
}

// Vai até a Taylor, ela se apaixona, e ele fica do lado dela até passar
function flirt(pet, owner, dt) {
  const taylor = pet.crush;
  if (pet.inLove && taylor.state !== "love") {
    recover(pet, owner);
    return false;
  }
  const side = sideOf(pet, taylor);
  if (!walkTo(pet, taylor.x + side * DATE_GAP, taylor.y, dt, DATE_SPEED)) return false;
  pet.facing = -side;
  if (pet.inLove) return false;
  pet.inLove = true;
  fallInLove(taylor, LOVE_TIME, side);
  return true;
}

// Devolve true no instante em que o Pablin conquista a Taylor
export function updatePet(pet, owner, dt, animatronics) {
  pet.stand = Math.max(0, pet.stand - dt);
  pet.rest = Math.max(0, pet.rest - dt);
  pet.moving = false;
  if (pet.stand > 0) return false;

  if (pet.kind === "rooster" && !pet.crush && pet.rest === 0) {
    pet.crush =
      animatronics.find((a) => a.type === "taylor" && a.state !== "love" && isNear(a, owner)) ?? null;
  }
  if (pet.crush) return flirt(pet, owner, dt);
  follow(pet, owner, dt);
  return false;
}

// Um animatrônico vai acertar p. Devolve "block" se o bicho chegou antes, "love" se era a
// Taylor e o Pablin estava por perto, ou null se o golpe vale.
export function defend(pet, attacker, p) {
  if (pet.owner !== p.pid || pet.rest > 0) return null;
  const side = attacker.x < p.pos.x ? -1 : 1;
  if (pet.kind === "rooster" && attacker.type === "taylor") {
    pet.crush = attacker;
    pet.inLove = true;
    fallInLove(attacker, LOVE_TIME, sideOf(pet, attacker));
    return "love";
  }
  // Até namorando ele larga tudo e volta para defender
  recover(pet, p);
  pet.stand = STAND_TIME;
  pet.facing = side;
  pet.x = p.pos.x + side * PETS[pet.kind].reach;
  pet.y = p.pos.y + 4;
  return "block";
}

// Khalid dá um golpe só, Toddy late três vezes e Pablin bica sem parar
function isStriking(kind, stand) {
  const elapsed = STAND_TIME - stand;
  if (kind === "cat") return elapsed < SLASH_TIME;
  if (kind === "dog") return elapsed < BARK_TIME * BARKS && elapsed % BARK_TIME < BARK_TIME * 0.6;
  return frameAt(9, 2) === 0;
}

export function drawPet({ kind, x, y, facing, moving, stand, rest, crush }) {
  const at = { x: snap(x), y: snap(y) };
  const striking = stand > 0 && isStriking(kind, stand);
  const frame =
    stand > 0
      ? striking ? FRAMES.slash : FRAMES.guard
      : walkFrame(moving, FRAMES.idle, FRAMES.walk);
  const top = at.y - PETS[kind].originY * PX;
  drawShadow(at.x, at.y + 23);
  drawCharacter(kind, PETS[kind], frame, facing, at);
  if (crush) {
    drawText({ text: ICON.heart, pos: k.vec2(at.x, top - 10 - frameAt(4, 2) * 4), scale: 2, outline: true });
  } else if (striking && kind !== "rooster") {
    const [sprite, { width }, ahead, rise] = kind === "cat" ? ["pet-arc", ARC, 26, 34] : ["pet-bark", WAVES, 48, 20];
    const left = facing > 0 ? at.x + ahead : at.x - ahead - width * PX;
    drawSpriteAt(sprite, left, at.y - rise, { frame: frameAt(14, 2), flipX: facing < 0 });
  }
  // Recuperando o fôlego: quando enche e some, ele defende de novo
  if (rest > 0) drawBar(at.x - 18, top - 14, 36, 6, 1 - rest / REST, ORANGE);
}

// ---------- Rede ----------
export const petSnap = (pet) => [
  pet.kind,
  pet.owner,
  Math.round(pet.x),
  Math.round(pet.y),
  pet.facing,
  pet.moving ? 1 : 0,
  Math.round(pet.stand * 100) / 100,
  Math.round(pet.rest * 10) / 10,
  pet.crush ? 1 : 0,
];

export function applyPetSnap(pet, [kind, owner, x, y, facing, moving, stand, rest, crush]) {
  const next = pet ?? { x, y };
  return Object.assign(next, { kind, owner, target: { x, y }, facing, moving: !!moving, stand, rest, crush });
}

export function smoothPet(pet, dt) {
  if (!pet.target) return;
  const amount = 1 - Math.exp(-dt * 14);
  pet.x += (pet.target.x - pet.x) * amount;
  pet.y += (pet.target.y - pet.y) * amount;
}
