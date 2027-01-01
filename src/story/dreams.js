import { Pix } from "../pixel.js";
import { t } from "../i18n.js";
import { ACTORS, PIX } from "../sprites.js";
import { CUTSCENES } from "../story.js";
import { table } from "./art.js";
import { put, shadow, screen, label, dim, glow, grow, range, picture } from "./kit.js";
import { mask } from "./opening.js";
// Carrega o desenho do Freddy dourado caído
import "../apparitions.js";

// ==================== SONHOS ====================
// Depois dos níveis 2, 5 e 8, uns 5 segundos vistos de dentro da máscara, como entre as
// noites de FNAF 2: parado no palco, de madrugada, só dá para virar a cabeça.

// O salão visto do palco, de madrugada
function nightHall() {
  const p = screen("k");
  for (let y = 0; y < 120; y++) for (let x = 0; x < 500; x++) p.px(x, y, Math.floor(x / 14) % 2 ? "n" : "u");
  for (let x = 0; x < 500; x += 8) p.rect(x, 108, x + 7, 114, (x / 8) % 2 ? "p" : "k").rect(x, 115, x + 7, 121, (x / 8) % 2 ? "k" : "p");
  for (let y = 122; y < 250; y++) {
    const depth = 1 + (y - 122) / 80;
    for (let x = 0; x < 500; x++) p.px(x, y, (Math.floor((x - 250) / (24 * depth) + 100) + Math.floor(Math.log(depth) * 12)) % 2 ? "u" : "n");
  }
  // Porta com a placa de saída e mesas largadas no escuro
  p.rect(330, 50, 384, 121, "k").rect(333, 53, 381, 121, "n").rect(356, 53, 357, 121, "k").rect(338, 34, 376, 47, "k").rect(339, 35, 375, 46, "F");
  label(p, t("SAÍDA"), 357, 40.5, { c: "G" });
  const night = (art) => dim(dim(dim(art)));
  [[96, 160, 70], [190, 176, 80], [300, 168, 74], [420, 188, 90]].forEach(([x, y, w]) => put(p, night(table({ width: w, pizza: false })), x, y));
  return p;
}
// Olhos vermelhos acesos num boneco já desenhado: spots em pixels do boneco
const eyes = (p, art, x, foot, spots, flip = false) =>
  spots.forEach(([a, b]) => {
    const left = Math.round(x - art.width / 2);
    glow(p, left + (flip ? art.width - 2 - a * 2 : a * 2 + 1), foot - art.height + 1 + b * 2 + 1, "t", "r");
  });

// 1. O salão vazio, chiado e "ERR"
function dream1() {
  const p = nightHall();
  label(p, "ERR", 134, 62, { by: 2, c: "t" });
  range(70).forEach((i) => p.rect((i * 83) % 470, 24 + ((i * 47) % 170), ((i * 83) % 470) + 3 + (i % 5) * 4, 24 + ((i * 47) % 170), i % 4 ? "h" : "s"));
  return mask(0, p);
}
// 2. A banda do lado, toda virada para a gente
function dream2() {
  const p = nightHall();
  const night = (art) => dim(dim(art));
  const riff = grow(night(ACTORS.riff[0]), 2);
  const taylor = grow(night(ACTORS.taylor[0]), 2);
  put(p, riff, 104, 186);
  put(p, taylor, 186, 182, true);
  eyes(p, riff, 104, 186, [[16, 16], [24, 16]]);
  eyes(p, taylor, 186, 182, [[19, 9]], true);
  return mask(0, p);
}
// 3. O Freddy dourado sentado no chão, bem na frente
function dream3() {
  const p = nightHall();
  const body = [PIX["golden-fallen"]].flat()[0];
  const fallen = new Pix(body.width, body.height).stamp(body, 0, 0);
  [[14, 22], [24, 17]].forEach(([x, y]) => fallen.rect(x, y, x + 1, y + 1, "w"));
  const gold = grow(fallen, 2);
  shadow(p, 358, 177, 58);
  put(p, gold, 358, 178);
  label(p, "IT'S ME", 140, 92, { by: 3, c: "r" });
  label(p, "IT'S ME", 172, 116, { c: "i" });
  label(p, "IT'S ME", 108, 60, { c: "i" });
  return mask(0, p);
}

[[2, dream1], [5, dream2], [8, dream3]].forEach(([after, draw], i) => {
  CUTSCENES[`dream-${i + 1}`] = {
    before: after + 1,
    dream: true,
    album: { name: `Sonho ${i + 1}`, frame: 0 },
    frames: [{ art: () => picture(`dream-${i + 1}`, draw), time: 5, sfx: "glitch" }],
  };
});
