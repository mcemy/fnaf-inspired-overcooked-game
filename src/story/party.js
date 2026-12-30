import { Pix } from "../pixel.js";
import { t } from "../i18n.js";
import { ACTORS } from "../sprites.js";
import { CUTSCENES } from "../story.js";
import { balloon } from "./art.js";
import { clubHall, longTable } from "./ending.js";
import { freddy, spr, put, shadow, screen, grow, range, confetti, picture } from "./kit.js";
// Carrega os bichos e a pelúcia
import "../pets.js";
import "../apparitions.js";

// ==================== A FESTA ====================
// O final secreto (src/finale.js): depois do flashback da festa (src/scenes/flashback.js,
// com party), o salão de novo, agora com a Nina e um convidado para cada segredo.

// ---------- A Nina ----------
// Olha para a frente. pose: parada, triste, feliz (braços para cima)
export function nina({ pose = "parada", frame = 0 } = {}) {
  const p = new Pix(34, 44);
  const up = pose === "feliz";
  // Maria-chiquinhas
  [[1, 9], [24, 32]].forEach(([a, b]) => p.ell(a, 12 + frame, b, 25 + frame, "K").shade(a, 18, b, 26, "k", 0.4, ["K"]));
  // Pernas, vestido e braços
  p.rect(12, 37, 14, 40, "d").rect(19, 37, 21, 40, "d").rect(11, 40, 15, 42, "w").rect(18, 40, 22, 42, "w").rect(11, 42, 15, 42, "t").rect(18, 42, 22, 42, "t");
  p.poly([[12, 26], [22, 26], [27, 38], [7, 38]], "v").shade(7, 32, 27, 38, "V", 0.35, ["v"]);
  p.rect(12, 26, 21, 27, "w").rect(7, 37, 26, 37, "R");
  [[14, 33], [19, 35], [17, 30]].forEach(([x, y]) => p.px(x, y, "y"));
  if (up) p.line(9, 28, 5, 18, "v", 3).line(22, 28, 26, 18, "v", 3).rect(4, 14, 7, 17, "d").rect(27, 14, 30, 17, "d");
  else p.line(10, 27, 7, 33, "v", 2).line(23, 27, 26, 33, "v", 2).rect(6, 34, 8, 36, "d").rect(26, 34, 28, 36, "d");
  // Rosto
  p.ell(8, 9, 25, 27, "d").shade(8, 26, 25, 27, "b", 0.5, ["d"]);
  const hair = new Pix(34, 44).ell(7, 6, 26, 26, "K");
  for (let y = 6; y < 15; y++) for (let x = 6; x < 28; x++) if (hair.get(x, y) && (y < 12 || x < 10 || x > 23 || (y < 14 && x % 4 === 0))) p.px(x, y, "K");
  [[11, 0], [19, 1]].forEach(([x, i]) => {
    p.rect(x, 16, x + 3, 20, "w").rect(x + (i ? 0 : 1), 17, x + (i ? 2 : 3), 20, "k").px(x + (i ? 0 : 1), 17, "w");
  });
  if (pose === "triste") p.line(10, 14, 14, 13, "k").line(19, 13, 23, 14, "k").rect(15, 24, 18, 24, "K").px(14, 25, "K").px(19, 25, "K").rect(12, 21, 12, 23, "C");
  else if (up) p.rect(13, 22, 20, 22, "k").rect(14, 23, 19, 24, "i").rect(15, 23, 18, 23, "w").px(10, 22, "R").px(23, 22, "R");
  else p.rect(14, 23, 19, 23, "K").px(13, 22, "K").px(20, 22, "K").px(10, 22, "R").px(23, 22, "R");
  // Laços e o chapéu de festa
  [[7, 14], [24, 14]].forEach(([x, y]) => p.rect(x, y, x + 2, y + 2, "y"));
  p.poly([[11, 10], [23, 10], [17, 0]], "y");
  [3, 6, 9].forEach((y) => p.shade(9, y, 25, y, "R", 1, ["y"]));
  p.ell(16, 0, 18, 2, "w");
  return p.outlined("k");
}

// A pelúcia dourada, com o brilho nos olhos
function plush() {
  const body = spr("golden-plush");
  const p = new Pix(body.width, body.height).stamp(body, 0, 0);
  [[14, 20], [24, 20]].forEach(([x, y]) => p.rect(x, y, x + 1, y + 1, "w"));
  return p;
}

// ---------- 1. "Você trouxe!" ----------
function party() {
  const p = clubHall({ sign: t("FELIZ ANIVERSÁRIO, NINA!") });
  // Os oito convidados, atrás da mesa
  put(p, ACTORS.gancho[0], 40, 158);
  put(p, ACTORS.riff[0], 92, 160);
  put(p, ACTORS.taylor[0], 140, 156);
  put(p, spr("cat"), 180, 158);
  put(p, spr("dog"), 316, 158, true);
  put(p, spr("rooster"), 354, 156, true);
  put(p, ACTORS.caixinha[4], 400, 164);
  put(p, ACTORS.turbo[0], 452, 160, true);
  longTable(p, 14, 147, 472, { pizzas: [60, 128, 382, 446], cloth: ["v", "V"], h: 42 });
  // Na frente: ele entrega a pizza
  p.shade(150, 120, 350, 211, "c", (x, y) => 0.5 - Math.hypot((x - 250) / 100, (y - 178) / 52) * 0.5);
  shadow(p, 214, 205, 30);
  shadow(p, 288, 205, 28);
  put(p, grow(freddy("golden", 0, "cooked"), 2), 214, 208);
  range(5).forEach((i) => p.rect(196 + i * 8, 176, 197 + i * 8, 183, ["Y", "R", "w", "G", "v"][i]).rect(196 + i * 8, 172, 197 + i * 8, 175, "y").px(196 + i * 8, 171, "o"));
  put(p, grow(nina({ pose: "feliz" }), 2), 290, 208);
  [[22, 104, "t", "r"], [476, 108, "Y", "B"], [52, 92, "y", "a"], [446, 94, "R", "v"]].forEach(([x, y, a, b]) => put(p, balloon(a, b), x, y));
  put(p, plush(), 440, 211);
  return confetti(p, 60, 110);
}

// ---------- 2. "Pedido entregue." ----------
// Todo mundo vai sumindo em luz, e os balões sobem
function light() {
  const p = screen("k");
  p.shade(0, 0, 499, 211, "O", (x, y) => 0.75 - Math.hypot((x - 250) / 330, (y - 180) / 200));
  p.shade(0, 0, 499, 211, "A", (x, y) => 0.7 - Math.hypot((x - 250) / 240, (y - 190) / 150));
  p.shade(0, 0, 499, 211, "y", (x, y) => 0.75 - Math.hypot((x - 250) / 160, (y - 196) / 100));
  p.shade(0, 0, 499, 211, "c", (x, y) => 0.8 - Math.hypot((x - 250) / 96, (y - 200) / 56));
  [[60, 110, "t", "r"], [118, 76, "Y", "B"], [176, 122, "G", "g"], [214, 66, "R", "v"], [288, 74, "y", "a"], [330, 118, "v", "V"], [388, 82, "t", "r"], [440, 116, "Y", "B"]].forEach(([x, y, a, b]) => put(p, balloon(a, b), x, y));
  put(p, plush(), 250, 200);
  range(40).forEach((i) => p.px((i * 131) % 500, 16 + ((i * 71) % 150), i % 3 ? "c" : "w"));
  return p;
}

// Sem before/after: só no final secreto (e depois no álbum)
CUTSCENES.party = {
  album: { name: "A festa", frame: 0 },
  frames: [
    { art: () => picture("party", party), text: "\"Você trouxe!\"", time: 4, sfx: "levelComplete" },
    { art: () => picture("party-light", light), text: "Pedido entregue.", time: 4, sfx: "star" },
  ],
};
