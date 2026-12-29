import { k } from "./engine.js";
import { t } from "./i18n.js";
import { Pix, dithered } from "./pixel.js";
import { BY_LETTER } from "./palette.js";
import { ACTORS } from "./sprites.js";
import { settings } from "./settings.js";
import { discover } from "./secrets.js";
import { freddy, put, crop, label, picture, range } from "./story/kit.js";
import { balloon } from "./story/art.js";

// ==================== NOTÍCIA DE JORNAL ====================
// Às vezes, por alguns segundos, o quadro "PEDIDOS" vira um recorte de jornal com uma de
// quatro manchetes: a inauguração, a festa sem luz, a pizzaria fechada e "REABRIMOS!".
// Ver uma conta como segredo. Cada pessoa vê o seu, inclusive no online.
const CHANCE = 0.12;
const SHOW_AT = [30, 90];
const SHOW_TIME = 6;
// Onde o quadro de pedidos fica (canto de cima à esquerda, em pixels do desenho)
export const NEWS_AT = { x: 784, y: 44 };

// Foto impressa em preto e branco, com os pontinhos de jornal
const light = (c) => {
  const [r, g, b] = BY_LETTER[c];
  return (r * 0.3 + g * 0.59 + b * 0.11) / 255;
};
const TONES = ["k", "E", "e", "l", "w"];
const LEVELS = TONES.map(light);
function printed(art) {
  const p = new Pix(art.width, art.height);
  for (let y = 0; y < art.height; y++) {
    for (let x = 0; x < art.width; x++) {
      const c = art.get(x, y);
      if (c === null) continue;
      const value = Math.min(0.94, light(c) * 1.12);
      let i = LEVELS.findIndex((n) => n > value);
      if (i < 1) i = 1;
      const part = (value - LEVELS[i - 1]) / (LEVELS[i] - LEVELS[i - 1]);
      p.px(x, y, TONES[part > 0.75 ? i : part < 0.25 ? i - 1 : dithered(x, y, part) ? i : i - 1]);
    }
  }
  return p;
}
const shot = (draw) => {
  const q = new Pix(85, 59).rect(0, 0, 84, 58, "p");
  draw(q);
  return printed(q);
};

// Olha para a frente. pose: parada, triste, feliz (braços para cima), sentada
function nina({ pose = "parada", hat = true, frame = 0, crownless = false } = {}) {
  const p = new Pix(34, 44);
  const up = pose === "feliz";
  // Maria-chiquinhas
  [[1, 9], [24, 32]].forEach(([a, b]) => p.ell(a, 12 + frame, b, 25 + frame, "K").shade(a, 18, b, 26, "k", 0.4, ["K"]));
  // Pernas, vestido e braços
  if (pose !== "sentada") p.rect(12, 37, 14, 40, "d").rect(19, 37, 21, 40, "d").rect(11, 40, 15, 42, "w").rect(18, 40, 22, 42, "w").rect(11, 42, 15, 42, "t").rect(18, 42, 22, 42, "t");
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
  else if (up || pose === "sentada") p.rect(13, 22, 20, 22, "k").rect(14, 23, 19, 24, "i").rect(15, 23, 18, 23, "w").px(10, 22, "R").px(23, 22, "R");
  else p.rect(14, 23, 19, 23, "K").px(13, 22, "K").px(20, 22, "K").px(10, 22, "R").px(23, 22, "R");
  // Laços e o chapéu de festa
  [[7, 14], [24, 14]].forEach(([x, y]) => p.rect(x, y, x + 2, y + 2, "y"));
  if (hat && !crownless) {
    p.poly([[11, 10], [23, 10], [17, 0]], "y");
    [3, 6, 9].forEach((y) => p.shade(9, y, 25, y, "R", 1, ["y"]));
    p.ell(16, 0, 18, 2, "w");
  }
  return p.outlined("k");
}

// A skin Dourado, de cartola e gravata pretas
const goldSkin = () => freddy("golden", 0, "cooked").recolor({ v: "u", D: "k", V: "k", R: "h", p: "k" });
const wallpaper = (q, a, b) => range(12).forEach((i) => q.rect(i * 8, 0, i * 8 + 3, 40, i % 2 ? a : b));

// [manchete, legenda, foto]
const NEWS = [
  [["PIZZARIA NOVA", "ABRE HOJE!"], ["O cozinheiro", "é um urso."], (q) => {
    wallpaper(q, "r", "t");
    q.rect(0, 41, 84, 58, "T");
    put(q, goldSkin(), 42, 52);
    [[14, "Y"], [70, "t"]].forEach(([x, c]) => put(q, balloon(c, "k"), x, 46));
  }],
  [["FESTA ACABA", "NO ESCURO"], ["Faltou luz, e", "a pizza não veio."], (q) => {
    q.rect(0, 0, 84, 58, "k");
    q.shade(0, 0, 84, 58, "h", (x, y) => 0.8 - Math.hypot((x - 42) / 30, (y - 30) / 26));
    q.rect(20, 42, 64, 46, "l").rect(20, 47, 64, 58, "s");
    put(q, nina({ pose: "triste" }), 42, 46);
    q.rect(20, 42, 64, 46, "l");
  }],
  [["PIZZARIA", "FECHA AS", "PORTAS"], ["Ninguém achou", "o cozinheiro."], (q) => {
    q.rect(0, 0, 84, 40, "h").rect(0, 41, 84, 58, "u").rect(20, 8, 64, 52, "k").rect(22, 10, 62, 52, "s").rect(42, 10, 42, 52, "k");
    q.line(14, 16, 70, 34, "T", 5).line(14, 42, 70, 26, "T", 5);
  }],
  [["REABRIMOS!"], ["Desta vez é", "seguro. Eu acho."], (q) => {
    wallpaper(q, "i", "r");
    q.rect(0, 41, 84, 58, "T");
    put(q, freddy("classic", 0), 42, 54);
    put(q, crop(ACTORS.riff[0], 4, 0, 40, 45), 14, 54);
    put(q, ACTORS.taylor[0], 70, 54, true);
  }],
];

// O recorte inteiro, do tamanho do quadro de pedidos
function clip([title, text, photo]) {
  const p = new Pix(108, 228).rect(0, 0, 107, 227, "k");
  p.rect(5, 2, 105, 225, "o").rect(6, 3, 104, 224, "l");
  p.shade(6, 4, 104, 223, "s", (x, y) => 0.24 - Math.min(x - 6, 104 - x, y - 4, 223 - y) / 40);
  label(p, t("GAZETA DA FATIA"), 55, 13, { c: "E" });
  p.rect(10, 20, 100, 21, "k");
  title.forEach((line, i) => label(p, t(line), 55, 31 + i * 13, { c: "k" }));
  const y = 38 + title.length * 13;
  p.rect(12, y, 98, y + 60, "k").stamp(shot(photo), 13, y + 1);
  text.forEach((line, i) => label(p, t(line), 55, y + 71 + i * 11, { c: "E" }));
  const below = y + 76 + text.length * 11;
  range(Math.max(0, Math.floor((218 - below) / 6))).forEach((i) => p.rect(12, below + i * 6, 98 - ((i * 17) % 30), below + i * 6 + 1, "e"));
  return p;
}
export const newsSprite = (which) => picture(`news-${which}`, () => clip(NEWS[which]));

// isFrozen: jogo parado. Devolve o nome do desenho enquanto o jornal está no quadro.
export function addNews({ nightmare, isFrozen }) {
  let showIn = !nightmare && settings.tutorialDone && k.chance(CHANCE) ? k.rand(...SHOW_AT) : Infinity;
  let left = 0;
  let sprite = null;
  k.add([
    {
      update() {
        if (isFrozen()) return;
        if (left > 0) {
          left -= k.dt();
          if (left <= 0) sprite = null;
          return;
        }
        if ((showIn -= k.dt()) > 0) return;
        showIn = Infinity;
        left = SHOW_TIME;
        sprite = newsSprite(Math.floor(Math.random() * NEWS.length));
        discover(k.vec2(392, 300), "news");
      },
    },
  ]);
  return { showing: () => sprite };
}
