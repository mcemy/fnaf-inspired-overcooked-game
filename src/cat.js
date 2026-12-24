import { k, PX, ORANGE, drawSpriteAt, frameAt, snap } from "./engine.js";
import { KITCHEN_RIGHT } from "./config.js";
import { Pix } from "./pixel.js";
import { load, range } from "./sprites.js";
import { drawBar, drawCharacter, drawShadow, walkFrame } from "./draw.js";

// ==================== KHALID ====================
// Um gato laranja que de vez em quando começa o nível do lado de alguém. Parece um gato
// como outro qualquer, até um animatrônico ir para cima do dono: aí ele fica de pé, puxa a
// cimitarra e o golpe não vale. Depois precisa de um tempo para afiar a lâmina.
// Quem decide tudo é quem roda a partida (solo ou host); os outros só recebem a posição.
export const CAT_CHANCE = 0.1;
const REST = 7;
// Depois do golpe ele ainda fica um pouco de pé, em guarda
const SLASH_TIME = 0.4;
const STAND_TIME = 1.5;
const SPEED = 380;
// Distância até o dono
const HEEL = 48;

// ---------- Desenho ----------
// Menor que o Freddy. Olha para a direita. Quadros: 0-1 sentado, 2-5 andando de quatro,
// 6 de pé em guarda, 7 golpe.
const CAT = { width: 36, height: 33, originX: 13, originY: 20, idle: 2, walk: 4, guard: 6, slash: 7 };

// Lâmina curva: larga perto da ponta, com o fio claro do lado de fora
function scimitar(raised) {
  const p = new Pix(CAT.width, CAT.height);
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
function head(p, x, y, mood) {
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

function sitting(p, wag) {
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
  head(p, 4, 2 + wag, "calm");
}

function walking(p, step) {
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
  head(p, 13, 7 + y, "calm");
}

function standing(p, slashing) {
  // Rabo, com a ponta clara
  p.line(6, 26, 2, 24, "o", 2).line(2, 24, 1, 19, "o", 2).line(1, 19, 2, 17, "c", 2);
  // Pernas e patas
  [8, 14].forEach((x) => p.rect(x, 26, x + 2, 29, "o").ell(x - 1, 28, x + 3, 31, "c"));
  // Corpo, barriga e coleira
  p.ell(6, 17, 18, 29, "o").ell(10, 19, 17, 28, "c").rect(7, 19, 17, 20, "r");
  head(p, 3, 1, slashing ? "meow" : "brave");
  // O braço da frente segura a cimitarra
  p.stamp(scimitar(!slashing), 0, 0);
  p.line(17, 21, 20, 20, "o", 2).ell(19, slashing ? 19 : 18, 22, slashing ? 22 : 21, "c");
}

function cat(frame) {
  const p = new Pix(CAT.width, CAT.height);
  if (frame < CAT.idle) sitting(p, frame);
  else if (frame < CAT.guard) walking(p, frame - CAT.idle);
  else standing(p, frame === CAT.slash);
  return p.outlined("k");
}
load("cat", range(CAT.slash + 1).map(cat));

// Rastro do golpe: uma lua fina na frente dele
const ARC = { width: 18, height: 32 };
load("cat-arc", range(2).map((frame) => {
  const p = new Pix(ARC.width, ARC.height);
  p.ell(-18, 0, 16 - frame, 31, frame ? "C" : "w").ell(-20, 0, 12 - frame, 31, null);
  return p;
}));

// ---------- Comportamento ----------
export function createCat(owner) {
  return {
    owner: owner.pid,
    x: owner.pos.x - HEEL,
    y: owner.pos.y - 4,
    facing: 1,
    moving: false,
    stand: 0,
    rest: 0,
    // Só nos aparelhos que recebem a posição pela rede
    target: null,
  };
}

export function updateCat(cat, owner, dt) {
  cat.stand = Math.max(0, cat.stand - dt);
  cat.rest = Math.max(0, cat.rest - dt);
  cat.moving = false;
  if (cat.stand > 0) return;

  // Fica um passo atrás do dono, sem passar das paredes
  const x = k.clamp(owner.pos.x - owner.facing * HEEL, 30, KITCHEN_RIGHT - 30);
  const goal = k.vec2(x, owner.pos.y - 4);
  const way = goal.sub(cat.x, cat.y);
  const dist = way.len();
  if (dist < 8) {
    cat.facing = owner.facing;
    return;
  }
  const step = Math.min(1, (Math.min(SPEED, 80 + dist * 5) * dt) / dist);
  cat.x += way.x * step;
  cat.y += way.y * step;
  if (Math.abs(way.x) > 4) cat.facing = Math.sign(way.x);
  cat.moving = true;
}

// Um animatrônico vai acertar p: devolve true se o gato chegou antes
export function defend(cat, attacker, p) {
  if (cat.owner !== p.pid || cat.rest > 0) return false;
  cat.rest = REST;
  cat.stand = STAND_TIME;
  cat.facing = attacker.x < p.pos.x ? -1 : 1;
  cat.x = p.pos.x + cat.facing * 26;
  cat.y = p.pos.y + 4;
  return true;
}

export function drawCat({ x, y, facing, moving, stand, rest }) {
  const at = { x: snap(x), y: snap(y) };
  const slashing = stand > STAND_TIME - SLASH_TIME;
  const frame = slashing ? CAT.slash : stand > 0 ? CAT.guard : walkFrame(moving, CAT.idle, CAT.walk);
  drawShadow(at.x, at.y + 23);
  drawCharacter("cat", CAT, frame, facing, at);
  if (slashing) {
    const left = facing > 0 ? at.x + 24 : at.x - 24 - ARC.width * PX;
    drawSpriteAt("cat-arc", left, at.y - 34, { frame: frameAt(14, 2), flipX: facing < 0 });
  } else if (rest > 0 && !stand) {
    // Afiando a lâmina: quando enche, ele defende de novo
    drawBar(at.x - 14, at.y - 48, 28, 4, 1 - rest / REST, ORANGE);
  }
}

// ---------- Rede ----------
export const catSnap = (cat) => [
  cat.owner,
  Math.round(cat.x),
  Math.round(cat.y),
  cat.facing,
  cat.moving ? 1 : 0,
  Math.round(cat.stand * 100) / 100,
  Math.round(cat.rest * 10) / 10,
];

export function applyCatSnap(cat, [owner, x, y, facing, moving, stand, rest]) {
  const next = cat ?? { x, y };
  return Object.assign(next, { owner, target: { x, y }, facing, moving: !!moving, stand, rest });
}

export function smoothCat(cat, dt) {
  if (!cat.target) return;
  const amount = 1 - Math.exp(-dt * 14);
  cat.x += (cat.target.x - cat.x) * amount;
  cat.y += (cat.target.y - cat.y) * amount;
}
