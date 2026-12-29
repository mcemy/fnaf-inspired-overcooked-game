import { Pix } from "../pixel.js";
import { ACTORS } from "../sprites.js";
import { ICON } from "../icons.js";
import { textPix } from "../font.js";
import { t } from "../i18n.js";
import { backOf, hall, foxCorner, poster, table, micStand, balloon, STAGE_BOX } from "./art.js";
import { freddy, big, put, shadow } from "./kit.js";

// ==================== ABERTURA ====================
// Um comercial alegre da pizzaria, que vai ficando estranho.
const PARTY = [["y", "t"], ["Y", "w"], ["R", "v"], ["G", "y"]];
const CROWD = [
  { x: 48, y: 196, w: 88, people: [[-34, { hair: "K", shirt: "g", big: true }], [-6, { hair: "a", shirt: "R", hat: PARTY[0] }], [26, { hair: "i", shirt: "B", big: true, long: true }]] },
  { x: 250, y: 204, w: 92, people: [[-34, { hair: "b", shirt: "o", hat: PARTY[1] }], [0, { hair: "k", shirt: "y", skin: "d", hat: PARTY[2], long: true }], [34, { hair: "k", shirt: "t", skin: "d", big: true }]] },
  { x: 452, y: 196, w: 88, people: [[-32, { hair: "l", shirt: "p", big: true }], [0, { hair: "o", shirt: "G", hat: PARTY[3] }], [30, { hair: "K", shirt: "Y", skin: "S", long: true }]] },
];
const FLOOR = STAGE_BOX.floor + 9;

// Mesas na frente, com as pessoas sentadas de costas para a gente
function crowd(p, { arms = false, empty = null } = {}) {
  CROWD.forEach(({ x, y, w, people }) => {
    put(p, table({ width: w }), x, y);
    people
      .filter(([dx]) => !(x === 250 && dx === empty))
      .forEach(([dx, look]) => put(p, backOf({ ...look, arms }), x + dx, y + 11));
  });
}

// O salão: palco no meio, pôster na parede e o canto do Gancho fechado
function room(options = {}) {
  const p = hall(options);
  p.stamp(poster(freddy("classic"), textPix(t("COMA PIZZA!"), "y")), 26, 30);
  p.stamp(foxCorner(textPix(t("FECHADO"), "r"), options), 398, 24);
  return p;
}

// 1. O show: Riff, Freddy e Taylor no palco
export function show() {
  const p = room();
  // Holofotes cruzados
  [[150, 214], [350, 286]].forEach(([from, to]) =>
    p.shade(128, 38, 372, FLOOR, "y", (x, y) => {
      const c = from + ((to - from) * (y - 20)) / 120;
      return Math.abs(x - c) < 12 + (y - 20) / 6 ? 0.32 : 0;
    }),
  );
  [[186, 20], [250, 13], [316, 16]].forEach(([x, w]) => shadow(p, x, FLOOR, w));
  put(p, ACTORS.riff[7], 188, FLOOR);
  put(p, freddy("classic", 1), 246, FLOOR);
  put(p, micStand(), 264, FLOOR + 1);
  put(p, ACTORS.taylor[3], 316, FLOOR - 3, true);
  [[196, 78], [214, 62], [284, 70], [322, 84]].forEach(([x, y]) => p.stamp(textPix(ICON.note, "w"), x, y));
  // Faixa
  const word = big(t("REABRIMOS!"), 2, "t");
  const w = word.width + 22;
  const x = Math.round(250 - w / 2);
  p.line(x, 16, x - 26, 9, "l").line(x + w, 16, x + w + 26, 9, "l");
  p.stamp(new Pix(w, 27).rect(0, 0, w - 1, 26, "c", 1).rect(0, 24, w - 1, 26, "S", 1).stamp(word, 12, 1).outlined("k", 1), x, 11);
  [[116, "t", "r"], [104, "y", "a"], [386, "Y", "B"]].forEach(([bx, c, d], i) => put(p, balloon(c, d), bx, 120 + i * 3));
  crowd(p);
  return p;
}
