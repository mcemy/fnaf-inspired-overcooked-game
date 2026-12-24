import { k, C, PX, drawSpriteAt, frameAt, snap } from "./engine.js";
import { Pix, dithered } from "./pixel.js";
import { GAME_WIDTH, GAME_HEIGHT, HUD_HEIGHT, KITCHEN_RIGHT } from "./config.js";
import { load, range } from "./sprites.js";
import { box } from "./draw.js";
import { currentTheme } from "./shop.js";

// ==================== FUNDOS DA PIZZARIA ====================
// Cada tema muda a cozinha, a tela inicial e o fundo das outras telas. É só
// visual: cada pessoa vê o seu, inclusive no online.
// As cores são letras da paleta: [clara, escura, junta].
const W = GAME_WIDTH / 2;
const H = GAME_HEIGHT / 2;
const KITCHEN = { width: Math.ceil(KITCHEN_RIGHT / 2), height: H - HUD_HEIGHT / 2 };

// ---------- Texturas ----------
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

// ---------- Varal de enfeites ----------
// arcs: quantas barrigas a corda faz; drop: quanto ela desce; gap: espaço entre enfeites
const KITCHEN_ROPE = { width: KITCHEN.width, arcs: 6, drop: 3, gap: 16 };
const MENU_ROPE = { width: 432, arcs: 3, drop: 9, gap: 16 };
const ropeY = ({ width, arcs, drop }, x) =>
  2 + Math.round(Math.abs(Math.sin((x / width) * Math.PI * arcs)) * drop);

// Canto de cima à esquerda de cada enfeite
const hooks = (rope) =>
  range(Math.floor(rope.width / rope.gap)).map((i) => {
    const x = 3 + i * rope.gap;
    return [x, ropeY(rope, x + 6) + 1];
  });

function garland(p, rope, { cord = "s", item }) {
  for (let x = 0; x < rope.width; x++) p.px(x, ropeY(rope, x), cord);
  hooks(rope).forEach(([x, y], i) => item(p, x, y, i));
}

const FLAGS = [["t", "r"], ["y", "a"], ["Y", "B"], ["G", "g"]];
function flag(p, x, y, i) {
  const [face, dark] = FLAGS[i % 4];
  p.poly([[x, y], [x + 12, y], [x + 6, y + 13]], face);
  p.poly([[x + 7, y], [x + 12, y], [x + 7, y + 11]], dark);
}

// Bandeirinha de São João: retângulo com o corte em V embaixo
function juneFlag(p, x, y, i) {
  const [face, dark] = [...FLAGS, ["R", "v"], ["w", "l"]][i % 6];
  p.rect(x + 1, y, x + 10, y + 10, face).rect(x + 8, y, x + 10, y + 10, dark);
  range(4).forEach((n) => p.rect(x + 2 + n, y + 10 - n, x + 9 - n, y + 10 - n, null));
}

function miniPumpkin(p, x, y, i) {
  if (i % 3 === 2) {
    p.stamp(BATS[0].recolor({ h: "p" }), x - 2, y + 1);
    return;
  }
  p.rect(x + 5, y, x + 6, y + 1, "g");
  p.ell(x + 1, y + 2, x + 10, y + 9, "o").rect(x + 5, y + 2, x + 6, y + 3, "a");
  p.rect(x + 3, y + 5, x + 4, y + 5, "K").rect(x + 7, y + 5, x + 8, y + 5, "K").rect(x + 3, y + 7, x + 8, y + 7, "K");
}

const BULBS = ["t", "y", "Y", "G"];
function pine(p, x, y, i) {
  // Galhos em volta da corda, com uma lâmpada pendurada
  range(16).forEach((n) => p.rect(x + n - 3, y - 2 + (n % 3 === 0 ? 0 : 1), x + n - 3, y + 1 + (n % 2), n % 4 ? "g" : "F"));
  p.rect(x + 5, y + 3, x + 6, y + 3, "l").rect(x + 4, y + 4, x + 7, y + 7, BULBS[i % 4], 1).px(x + 5, y + 5, "w");
}

function goldStar(p, x, y, i) {
  const [face, dark] = i % 2 ? ["l", "s"] : ["y", "a"];
  p.rect(x + 5, y, x + 5, y + 1, "s");
  p.rect(x + 5, y + 2, x + 6, y + 10, face).rect(x + 1, y + 5, x + 10, y + 6, face);
  p.rect(x + 3, y + 4, x + 8, y + 8, face, 1).rect(x + 6, y + 6, x + 8, y + 8, dark, 1);
}

const EGGS = [["R", "w", "v"], ["Y", "y", "w"], ["y", "t", "w"], ["G", "w", "R"]];
function egg(p, x, y, i) {
  const [shell, stripe, dots] = EGGS[i % 4];
  p.ell(x + 2, y, x + 9, y + 10, shell);
  p.shade(x, y + 3, x + 11, y + 4, stripe, 1, [shell]);
  p.shade(x, y + 7, x + 11, y + 7, dots, 0.5, [shell]);
  p.px(x + 4, y + 2, "w");
}

// ---------- Enfeites de chão ----------
const BATS = [
  `
  hh.........hh
  hhh..h.h..hhh
  .hhhhhhhhhhh.
  .hhhhyhyhhhh.
  ..h.hhhhh.h..
  .....hhh.....`,
  `
  .....h.h.....
  ...hhhhhhh...
  .hhhhyhyhhhh.
  hhhhhhhhhhhhh
  hh...hhh...hh
  h...........h`,
].map((art) => Pix.from(art).outlined("k", 1));

function pumpkin() {
  const p = new Pix(28, 24);
  p.rect(13, 1, 15, 6, "g").rect(15, 1, 17, 2, "G");
  p.ell(1, 5, 26, 23, "o").ell(8, 5, 19, 23, "a");
  p.shade(1, 16, 26, 23, "d", 0.5, ["o", "a"]);
  p.poly([[6, 14], [11, 14], [9, 9]], "K").poly([[17, 14], [22, 14], [19, 9]], "K");
  p.rect(8, 12, 9, 13, "y").rect(18, 12, 19, 13, "y");
  p.rect(6, 17, 21, 20, "K", 1).rect(8, 18, 19, 19, "y").rect(10, 17, 11, 18, "a").rect(16, 19, 17, 20, "a");
  return p.outlined("k", 1);
}

function ghost() {
  const p = new Pix(18, 24);
  p.ell(1, 1, 16, 18, "w").rect(1, 10, 16, 20, "w");
  [1, 5, 9, 13].forEach((x) => p.rect(x, 21, x + 2, 22, "w"));
  p.shade(10, 1, 16, 22, "l", 0.6, ["w"]);
  p.ell(4, 7, 6, 11, "k").ell(10, 7, 12, 11, "k").ell(6, 13, 10, 17, "k");
  return p.outlined("k", 1);
}

function web(p, x0, y0, dir) {
  const ends = [[0, 34], [14, 30], [26, 20], [34, 0]];
  ends.forEach(([x, y]) => p.line(x0, y0, x0 + x * dir, y0 + y, "s"));
  [0.35, 0.65, 0.95].forEach((r) => {
    ends.slice(1).forEach(([x, y], i) => {
      const [px, py] = ends[i];
      p.line(x0 + px * r * dir, y0 + py * r, x0 + x * r * dir, y0 + y * r, "h");
    });
  });
}

function pineTree() {
  const p = new Pix(38, 50);
  p.rect(17, 42, 21, 46, "b").rect(12, 45, 26, 49, "r").rect(12, 45, 26, 46, "t");
  [[30, 18, 13], [20, 14, 14], [9, 10, 14]].forEach(([y, half, tall]) => {
    p.poly([[19, y - 4], [19 - half, y + tall], [19 + half + 1, y + tall]], "g");
    p.shade(19, y - 4, 19 + half, y + tall, "F", 0.6, ["g"]);
    range(half).forEach((i) => i % 3 !== 1 && p.rect(19 - half + i * 2, y + tall - 1, 20 - half + i * 2, y + tall - 1, "w"));
  });
  [[12, 38, "t"], [22, 40, "y"], [27, 36, "Y"], [16, 28, "y"], [24, 29, "t"], [17, 17, "Y"], [22, 20, "R"]].forEach(
    ([x, y, c]) => p.rect(x, y, x + 2, y + 2, c, 1).px(x, y, "w"),
  );
  p.rect(18, 0, 20, 7, "y").rect(15, 2, 23, 4, "y").px(19, 3, "w");
  return p.outlined("k", 1);
}

function gift(width, height, color, dark, ribbon) {
  const p = new Pix(width, height + 5);
  const mid = Math.floor(width / 2);
  p.rect(1, 6, width - 2, height + 3, color).rect(1, 6, width - 2, 8, dark);
  p.rect(mid - 1, 6, mid + 1, height + 3, ribbon);
  p.ell(mid - 6, 1, mid - 1, 5, ribbon).ell(mid + 1, 1, mid + 6, 5, ribbon).rect(mid - 1, 3, mid + 1, 5, "w");
  return p.outlined("k");
}

function snowman() {
  const p = new Pix(26, 34);
  p.ell(3, 15, 22, 33, "w").ell(6, 5, 19, 18, "w");
  p.shade(13, 5, 22, 33, "C", 0.5, ["w"]);
  p.rect(6, 5, 19, 6, "k").rect(8, 0, 17, 5, "n").rect(8, 4, 17, 4, "r");
  p.rect(9, 10, 10, 11, "k").rect(15, 10, 16, 11, "k").rect(12, 12, 17, 13, "o");
  p.rect(6, 16, 19, 18, "r").rect(16, 18, 18, 23, "t");
  p.rect(12, 22, 13, 23, "k").rect(12, 27, 13, 28, "k");
  return p.outlined("k", 1);
}

function clock() {
  const p = new Pix(28, 28);
  p.ell(0, 0, 27, 27, "a").ell(2, 2, 25, 25, "K").ell(3, 3, 24, 24, "c");
  [[13, 4], [13, 21], [4, 13], [21, 13]].forEach(([x, y]) => p.rect(x, y, x + 1, y + 1, "K"));
  // Quase meia-noite
  p.rect(13, 7, 14, 14, "K").line(13, 14, 9, 6, "r", 1).rect(13, 13, 14, 14, "r");
  return p.outlined("k", 1);
}

function balloons() {
  const p = new Pix(40, 48);
  [[2, 8, "a", "y"], [14, 1, "y", "c"], [25, 9, "l", "w"]].forEach(([x, y, face, shine]) => {
    p.line(x + 6, y + 16, 20, 46, "s");
    p.ell(x, y, x + 12, y + 15, face).rect(x + 5, y + 16, x + 7, y + 17, face);
    p.rect(x + 3, y + 3, x + 4, y + 6, shine);
    p.shade(x + 6, y + 6, x + 12, y + 15, face === "l" ? "s" : "o", 0.4, [face]);
  });
  return p.rect(17, 44, 23, 47, "r", 1).outlined("k", 1);
}

function champagne() {
  const p = new Pix(38, 38);
  p.rect(5, 12, 14, 36, "g", 1).rect(8, 4, 11, 12, "g").rect(8, 2, 11, 6, "a").rect(6, 13, 6, 34, "G");
  p.rect(5, 20, 14, 28, "c").rect(8, 23, 11, 25, "r");
  [20, 29].forEach((x) => {
    p.rect(x, 16, x + 6, 25, "C", 1).rect(x, 19, x + 6, 24, "y", 1).px(x + 2, 21, "w").px(x + 4, 20, "w");
    p.rect(x + 3, 26, x + 3, 34, "l").rect(x + 1, 35, x + 5, 36, "l");
  });
  return p.outlined("k", 1);
}

function bonfire() {
  const p = new Pix(40, 40);
  p.ell(8, 8, 31, 36, "r").poly([[10, 22], [15, 3], [20, 16], [25, 0], [30, 22]], "r");
  p.ell(12, 15, 27, 36, "o").poly([[13, 24], [17, 9], [21, 20], [24, 8], [27, 24]], "o");
  p.ell(15, 22, 24, 36, "y");
  [[2, 29, 34, 36], [36, 29, 4, 36]].forEach(([x0, y0, x1, y1]) => p.line(x0, y0, x1, y1, "b", 4));
  p.rect(1, 29, 4, 32, "S", 1).rect(36, 29, 39, 32, "S", 1);
  return p.outlined("k", 1);
}

function hay() {
  const p = new Pix(38, 38);
  p.rect(1, 17, 36, 36, "a", 1).rect(2, 18, 35, 20, "y");
  p.shade(1, 21, 36, 36, "d", (x, y) => (noiseAt(x >> 1, y) > 0.55 ? 1 : 0), ["a"]);
  [10, 26].forEach((x) => p.rect(x, 17, x + 1, 36, "r"));
  // Milho e chapéu de palha em cima
  p.ell(4, 6, 9, 17, "y").poly([[2, 9], [6, 18], [2, 18]], "G").poly([[11, 9], [7, 18], [11, 18]], "g");
  p.ell(14, 12, 35, 17, "S").ell(19, 6, 30, 15, "S").rect(19, 12, 30, 13, "r");
  return p.outlined("k", 1);
}

function bunny() {
  const p = new Pix(26, 36);
  [[7, 0], [14, 0]].forEach(([x]) => p.ell(x, 1, x + 4, 14, "w").rect(x + 2, 4, x + 2, 12, "R"));
  p.ell(3, 18, 22, 35, "w").ell(5, 9, 20, 23, "w");
  p.shade(13, 9, 22, 35, "l", 0.45, ["w"]);
  p.rect(9, 14, 10, 16, "k").rect(15, 14, 16, 16, "k").rect(12, 17, 13, 18, "R");
  p.ell(8, 24, 17, 34, "c").ell(3, 32, 9, 35, "w").ell(16, 32, 22, 35, "w");
  return p.outlined("k", 1);
}

function basket() {
  const p = new Pix(38, 34);
  p.ell(6, 1, 31, 30, "T").ell(9, 4, 28, 30, null);
  [[5, 11, 0], [13, 8, 1], [21, 10, 2]].forEach(([x, y, i]) => egg(p, x, y, i));
  p.rect(3, 20, 34, 32, "d", 1).rect(2, 18, 35, 20, "S");
  p.shade(3, 21, 34, 32, "b", (x, y) => (((x >> 2) + (y >> 1)) % 2 ? 1 : 0), ["d"]);
  return p.outlined("k", 1);
}

// Pontos de cor espalhados no chão, sem cobrir as juntas
function sprinkle(p, letters, amount) {
  for (let y = 22; y < p.height - 2; y += 2) {
    for (let x = 2; x < p.width - 2; x += 2) {
      const n = noiseAt(x * 3.1, y * 1.7);
      if (n < amount) p.rect(x, y, x + (n * 5000 > 5 ? 1 : 0), y, letters[(x * 7 + y * 3) % letters.length]);
    }
  }
}

// ---------- Temas ----------
// decorate: enfeites da cozinha (as estações cobrem o meio); prop: o que fica no
// palco da tela inicial; air: o que se mexe na cozinha durante a partida
const corner = (p, left, right) => {
  p.stamp(left, 4, p.height - left.height - 3);
  p.stamp(right, p.width - right.width - 5, p.height - right.height - 3);
};

const ART = {
  classic: {
    wall: ["i", "m", "K"],
    floor: ["p", "u", "n"],
    trim: "o",
    back: { wall: ["u", "n", "k"], floor: ["p", "u", "k"] },
    stage: { dark: ["u", "n", "n"], light: ["h", "p", "u"] },
    garland: { item: flag },
    decorate(p) {
      // Manchas de molho
      [[60, 190], [214, 118], [356, 62]].forEach(([x, y]) => {
        p.ell(x, y, x + 9, y + 4, "m").ell(x + 8, y + 3, x + 12, y + 5, "m");
      });
    },
  },
  halloween: {
    wall: ["u", "n", "k"],
    floor: ["K", "n", "k"],
    trim: "o",
    back: { wall: ["K", "k", "k"], floor: ["b", "K", "k"] },
    stage: { dark: ["K", "k", "k"], light: ["d", "b", "K"] },
    garland: { cord: "h", item: miniPumpkin },
    decorate(p) {
      garland(p, KITCHEN_ROPE, this.garland);
      web(p, 0, 18, 1);
      web(p, p.width - 1, 18, -1);
      corner(p, pumpkin(), ghost());
      p.stamp(pumpkin(), 334, p.height - 28);
    },
    prop: pumpkin,
    air: "bats",
  },
  christmas: {
    wall: ["i", "m", "K"],
    floor: ["F", "n", "k"],
    trim: "w",
    back: { wall: ["m", "K", "k"], floor: ["F", "n", "k"] },
    stage: { dark: ["m", "K", "k"], light: ["r", "i", "m"] },
    garland: { cord: "F", item: pine },
    decorate(p) {
      garland(p, KITCHEN_ROPE, this.garland);
      // Neve acumulada no rodapé e nos cantos
      for (let x = 0; x < p.width; x++) p.rect(x, 16, x, 16 + Math.round(noiseAt(x >> 2, 3) * 3), "w");
      range(34).forEach((i) => p.ell(i * 12 - 8, p.height - 5 - Math.round(noiseAt(i, 9) * 3), i * 12 + 10, p.height + 6, i % 3 ? "w" : "l"));
      corner(p, pineTree(), snowman());
      p.stamp(gift(18, 14, "t", "r", "y"), 44, p.height - 24);
      p.stamp(gift(14, 10, "Y", "B", "w"), 64, p.height - 20);
    },
    prop: pineTree,
    air: "snow",
  },
  newyear: {
    wall: ["N", "N", "n"],
    floor: ["n", "k", "b"],
    trim: "a",
    back: { wall: ["n", "k", "k"], floor: ["n", "k", "b"] },
    stage: { dark: ["n", "k", "k"], light: ["B", "N", "n"] },
    garland: { cord: "a", item: goldStar },
    decorate(p) {
      // Cidade acesa do lado de fora
      p.rect(0, 0, p.width - 1, 13, "N");
      range(28).forEach((i) => {
        const top = 3 + Math.round(noiseAt(i, 1) * 7);
        p.rect(i * 15, top, i * 15 + 11, 13, "k");
        range(3).forEach((n) => noiseAt(i, n + 4) > 0.4 && p.rect(i * 15 + 2 + n * 3, top + 2, i * 15 + 3 + n * 3, top + 3, "y"));
      });
      garland(p, KITCHEN_ROPE, this.garland);
      sprinkle(p, ["y", "a", "l", "t", "Y"], 0.012);
      p.stamp(clock(), 192, 20);
      corner(p, champagne(), balloons());
    },
    prop: balloons,
    air: "fireworks",
  },
  june: {
    wall: ["d", "b", "K"],
    floor: ["d", "b", "K"],
    trim: "y",
    back: { wall: ["b", "K", "k"], floor: ["d", "b", "K"] },
    stage: { dark: ["N", "n", "n"], light: ["B", "N", "n"] },
    garland: { cord: "c", item: juneFlag },
    decorate(p) {
      garland(p, KITCHEN_ROPE, this.garland);
      sprinkle(p, ["a", "S"], 0.01);
      corner(p, bonfire(), hay());
    },
    prop: hay,
    air: "embers",
  },
  easter: {
    wall: ["R", "v", "p"],
    floor: ["g", "F", "F"],
    trim: "w",
    back: { wall: ["p", "u", "n"], floor: ["g", "F", "k"] },
    stage: { dark: ["p", "u", "u"], light: ["R", "v", "p"] },
    garland: { cord: "w", item: egg },
    decorate(p) {
      garland(p, KITCHEN_ROPE, this.garland);
      // Florzinhas na grama
      range(46).forEach((i) => {
        const x = Math.round(noiseAt(i, 2) * (p.width - 12)) + 6;
        const y = Math.round(noiseAt(i, 5) * (p.height - 40)) + 26;
        const c = ["w", "R", "y"][i % 3];
        p.rect(x - 1, y, x + 1, y, c).rect(x, y - 1, x, y + 1, c).px(x, y, c === "y" ? "o" : "a");
      });
      corner(p, basket(), bunny());
    },
    prop: basket,
    air: "petals",
  },
  // Não está à venda: é o da fase secreta (src/nightmare.js), sem tela inicial
  nightmare: {
    wall: ["p", "u", "k"],
    floor: ["h", "p", "u"],
    trim: "v",
    back: { wall: ["p", "u", "k"], floor: ["h", "p", "n"] },
    decorate(p) {
      p.shade(0, 26, p.width - 1, p.height - 1, "v", 0.32, ["h"]);
      // Olhos entre os tijolos
      [[22, 5], [88, 8], [131, 4], [207, 7], [262, 4], [318, 8], [371, 5]].forEach(([x, y]) => {
        p.rect(x - 2, y - 2, x + 9, y + 3, "k", 1);
        [x, x + 6].forEach((eye) => p.rect(eye, y, eye + 1, y + 1, "w"));
      });
      // Garras no chão
      [[52, 84], [196, 200], [300, 88], [352, 196]].forEach(([x, y]) => {
        range(4).forEach((i) => p.line(x + i * 6, y + (i % 2) * 2, x + i * 6 - 7, y + 17 - (i % 2) * 3, "n", 2));
      });
      sprinkle(p, ["v", "n"], 0.012);
    },
    air: "dust",
  },
};

// ---------- Cenários ----------
const SCENES = {
  kitchen(art, dark = art === ART.classic ? 0.85 : 0) {
    const { width: w, height: h } = KITCHEN;
    const p = new Pix(w, h);
    floorTiles(p, 0, 0, w - 1, h - 1, 24, art.floor);
    // Parede do fundo, com rodapé
    brickWall(p, 0, 0, w - 1, 13, art.wall);
    p.rect(0, 14, w - 1, 15, art.trim).rect(0, 16, w - 1, 17, "k");
    p.shade(0, 18, w - 1, 25, "k", (x, y) => 0.7 - (y - 18) / 11);
    // Ralo
    p.rect(300, 175, 315, 186, "k", 1);
    range(4).forEach((i) => p.rect(302, 177 + i * 2, 313, 177 + i * 2, "h"));
    // Nos temas, os enfeites dos cantos ficam por cima do escuro das beiradas
    if (art !== ART.classic) vignette(p, 0, 0, w - 1, h - 1, 26, 0.6);
    art.decorate(p);
    if (dark) vignette(p, 0, 0, w - 1, h - 1, 26, dark);
    return p;
  },

  // Pedaços dos dois cantos da cozinha, para o cartão da loja
  preview(art) {
    const whole = SCENES.kitchen(art, 0);
    const p = new Pix(PREVIEW.width, PREVIEW.height);
    const half = PREVIEW.width / 2;
    for (let y = 0; y < p.height; y++) {
      for (let x = 0; x < p.width; x++) {
        const fromX = x < half ? x : whole.width - p.width + x;
        p.px(x, y, whole.get(fromX, y < 18 ? y : whole.height - p.height + y));
      }
    }
    return p;
  },

  // Tela inicial: palco com um holofote no Freddy
  spotlight(art) {
    const p = new Pix(W, H);
    const [cx, cy] = [118, 150];
    const light = new Pix(W, H);
    floorTiles(p, 0, 0, W - 1, H - 1, 25, art.stage.dark);
    floorTiles(light, 0, 0, W - 1, H - 1, 25, art.stage.light);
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
    // Enfeites em três arcos; param antes dos botões do canto
    garland(p, MENU_ROPE, art.garland);
    // Sombra dele no palco
    for (let y = 226; y < edge; y++) {
      for (let x = 48; x < 188; x++) {
        const d = Math.hypot((x - cx) / 70, (y - 236) / 9);
        if (dithered(x, y, (1 - d) * 3)) p.px(x, y, "k");
      }
    }
    const prop = art.prop?.();
    if (prop) p.stamp(prop, 228 - prop.width, 236 - prop.height);
    return p;
  },

  // Fundo das outras telas: a cozinha vazia, bem no escuro
  backroom(art) {
    const p = new Pix(W, H);
    brickWall(p, 0, 0, W - 1, 109, art.back.wall);
    floorTiles(p, 0, 110, W - 1, H - 1, 25, art.back.floor);
    p.rect(0, 106, W - 1, 109, "k").rect(0, 105, W - 1, 105, "h");
    p.shade(0, 0, W - 1, H - 1, "k", 0.45);
    vignette(p, 0, 0, W - 1, H - 1, 70, 1);
    return p;
  },
};
export const PREVIEW = { width: 126, height: 58 };

// O tema em uso fica à mão, para não ler o que está salvo a cada quadro.
// Toda troca de tela (e a loja, na hora da compra) atualiza. forced: tema que vale só
// naquela tela, no lugar do da pessoa.
let active = currentTheme();
export const activeTheme = () => active;
export function refreshTheme(forced = null) {
  active = forced ?? currentTheme();
}

// Cada cenário é desenhado na primeira vez que aparece
const ready = new Set();
export function sceneSprite(scene, theme = active) {
  const name = `${scene}-${theme}`;
  if (!ready.has(name)) {
    ready.add(name);
    load(name, SCENES[scene](ART[theme] ?? ART.classic));
  }
  return name;
}
sceneSprite("spotlight");
sceneSprite("backroom");
sceneSprite("kitchen");
load("bat", BATS);

// ==================== O QUE SE MEXE NA COZINHA ====================
// Tudo sai do relógio, sem guardar nada: poucos pontinhos, no chão, para enfeitar
// sem atrapalhar quem está cozinhando.
const FLOOR = { top: HUD_HEIGHT + 34, height: GAME_HEIGHT - HUD_HEIGHT - 34 };
const wrap = (value, max) => ((value % max) + max) % max;

function drift(count, speed, colors, { size = 2, sway = 14 } = {}) {
  const time = k.time();
  for (let i = 0; i < count; i++) {
    const seed = noiseAt(i, 11);
    const y = wrap(noiseAt(i, 7) * FLOOR.height + time * speed * (0.6 + seed * 0.8), FLOOR.height);
    const x = wrap(seed * KITCHEN_RIGHT + Math.sin(time * 0.8 + i) * sway, KITCHEN_RIGHT - 6);
    const big = i % 3 === 0 ? size + 2 : size;
    box(snap(x), snap(FLOOR.top + y), big, big, colors[i % colors.length]);
  }
}

const AIR = {
  snow: () => {
    drift(34, 34, [C.white, C.silver, C.cyan]);
    // Lâmpadas do varal piscando em duplas
    hooks(KITCHEN_ROPE).forEach(([x, y], i) => {
      if (frameAt(1.5, 2) === i % 2) return;
      box((x + 4) * PX, HUD_HEIGHT + (y + 4) * PX, 4 * PX, 4 * PX, [C.wine, C.wood, C.navy, C.forest][i % 4]);
    });
  },
  dust: () => drift(26, -16, [C.purple, C.plum, C.purple]),
  petals: () => drift(16, 22, [C.pink, C.white], { sway: 40 }),
  bats: () => {
    for (let i = 0; i < 3; i++) {
      // Cada um atravessa a cozinha e some por um tempo
      const x = wrap(k.time() * (70 + i * 22) + i * 700, 1900) - 60;
      if (x > KITCHEN_RIGHT - 30) continue;
      const y = 180 + i * 110 + Math.sin(k.time() * 2 + i * 2) * 26;
      drawSpriteAt("bat", snap(x), snap(y), { frame: frameAt(8, 2, i) });
    }
  },
  embers: () => {
    // Sobem da fogueira, no canto de baixo
    for (let i = 0; i < 12; i++) {
      const age = wrap(k.time() * (0.35 + noiseAt(i, 3) * 0.3) + noiseAt(i, 8), 1);
      const x = 50 + Math.sin(age * 5 + i) * 18 + (i % 5) * 6 - 12;
      const size = age < 0.5 ? 4 : 2;
      box(snap(x), snap(426 - age * 130), size, size, age < 0.3 ? C.yellow : age < 0.7 ? C.orange : C.red);
    }
  },
  fireworks: () => {
    drift(12, 26, [C.yellow, C.silver, C.tomato, C.sky]);
    // Um estouro por vez, em lugares sorteados, sempre atrás de tudo
    const shot = Math.floor(k.time() / 1.6);
    const age = (k.time() / 1.6 - shot) * 1.6;
    if (age > 0.9) return;
    const x = 60 + noiseAt(shot, 1) * (KITCHEN_RIGHT - 120);
    const y = 200 + noiseAt(shot, 2) * 220;
    const color = [C.yellow, C.tomato, C.sky, C.lime, C.pink][shot % 5];
    for (let i = 0; i < 12; i++) {
      const angle = (i / 12) * Math.PI * 2;
      [age * 80, age * 48].forEach((r, ring) => {
        if (age > 0.6 && (i + ring) % 2) return;
        box(snap(x + Math.cos(angle) * r), snap(y + Math.sin(angle) * r), 4 - ring * 2, 4 - ring * 2, ring ? C.white : color);
      });
    }
  },
};

export function drawThemeAir() {
  AIR[ART[active]?.air]?.();
}
