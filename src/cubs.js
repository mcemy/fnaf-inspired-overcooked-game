import { k, PX, drawSpriteAt, frameAt, drawText, snap } from "./engine.js";
import { load } from "./sprites.js";
import { ICON } from "./icons.js";
import { cub } from "./rabbit-art.js";

// ==================== FILHOTES (só no pesadelo) ====================
// De vez em quando três miniaturas do Freddy sobem num forno vazio e ele fica travado.
// Quem chega perto espanta os três; se ninguém for, eles descem sozinhos depois de
// um tempo. Nunca sobem num forno com pizza, para não queimar a de ninguém.
// Quem decide é quem roda a partida; o pesadelo é só no solo.
const FIRST = 25;
const EVERY = [20, 30];
const STAY = 8;
// Distância do meio do forno em que eles se assustam
const NEAR = 90;
const RUN = 0.5;
// Onde cada um fica em cima do forno: o pé, em relação ao meio dele
const SEATS = [[-30, -38], [6, -46], [38, -30]];
// Os olhos, em relação ao pé de cada um
const EYES = [[-8, -28], [6, -28]];

export function createCubs() {
  load("cubs", [cub(0), cub(1)]);
  return { at: -1, from: -1, left: FIRST, run: 0 };
}

const close = (pos, oven) => Math.hypot(pos.x - oven.pos.x, pos.y - oven.pos.y) < NEAR;

function leave(c) {
  c.from = c.at;
  c.at = -1;
  c.run = RUN;
  c.left = k.rand(...EVERY);
}

// ovens: [{ index, pos, empty }] · people: posições de quem está jogando
// Devolve "climb" quando sobem, "scared" quando alguém espanta
export function updateCubs(c, dt, ovens, people) {
  c.run = Math.max(0, c.run - dt);
  c.left -= dt;
  if (c.at < 0) {
    if (c.left > 0) return null;
    const free = ovens.filter((o) => o.empty && !people.some((pos) => close(pos, o)));
    if (!free.length) {
      c.left = 3;
      return null;
    }
    c.at = k.choose(free).index;
    c.left = STAY;
    return "climb";
  }
  const oven = ovens.find((o) => o.index === c.at);
  if (people.some((pos) => close(pos, oven))) {
    leave(c);
    return "scared";
  }
  if (c.left <= 0) leave(c);
  return null;
}

// Em cima do forno, balançando os bracinhos, com o cadeado na frente. Espantados,
// pulam cada um para um lado e somem.
export function drawCubs(c, stations) {
  if (c.at >= 0) {
    const { pos } = stations[c.at];
    SEATS.forEach(([dx, dy], i) => {
      drawSpriteAt("cubs", snap(pos.x + dx) - 10 * PX, snap(pos.y + dy) - 22 * PX, { frame: frameAt(5, 2, i) });
    });
    drawText({ text: ICON.lock, pos: k.vec2(pos.x, pos.y + 6), scale: 2, outline: true });
  } else if (c.run > 0 && c.from >= 0) {
    const { pos } = stations[c.from];
    const t = 1 - c.run / RUN;
    SEATS.forEach(([dx, dy], i) => {
      const x = pos.x + dx + (i - 1) * 70 * t;
      const y = pos.y + dy - 50 * t + 120 * t * t;
      drawSpriteAt("cubs", snap(x) - 10 * PX, snap(y) - 22 * PX, { frame: 1, opacity: 1 - t });
    });
  }
}

// Os olhinhos vermelhos, para brilharem no escuro
export function cubEyes(c, stations) {
  if (c.at < 0) return [];
  const { pos } = stations[c.at];
  return SEATS.flatMap(([dx, dy]) => EYES.map(([ex, ey]) => k.vec2(snap(pos.x + dx + ex), snap(pos.y + dy + ey))));
}
