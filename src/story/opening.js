import { Pix, dithered } from "../pixel.js";
import { ACTORS, STAGE, LIDS, freddyFace } from "../sprites.js";
import { PLAYER_COLORS } from "../config.js";
import { sceneSprite } from "../themes.js";
import { ICON } from "../icons.js";
import { textPix } from "../font.js";
import { t } from "../i18n.js";
import { backOf, kid, worker, manager, hall, curtain, foxCorner, poster, table, micStand, balloon, spark, STAGE_BOX, VIEW } from "./art.js";
import { spr, freddy, big, put, shadow, screen, crop, range, bubble, confetti, dim, dark, glow } from "./kit.js";

// ==================== ABERTURA ====================
// Um comercial alegre da pizzaria, que vai ficando estranho. Cada função devolve um
// quadro de 500x250; as falas entram por cima, na cutscene (src/story/scenes.js).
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

// ---------- 1. O show ----------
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

// ---------- 2. A pane ----------
export function broken() {
  const p = new Pix(VIEW.width, VIEW.height);
  curtain(p, 0, 0, 499, 249, ["i", "m", "k"], 12);
  p.shade(0, 0, 499, 249, "i", (x, y) => 0.8 - Math.hypot((x - 250) / 230, (y - 110) / 130), ["m", "k"]);
  p.rect(0, 192, 499, 211, "d").rect(0, 192, 499, 192, "S");
  for (let x = -400; x < 900; x += 34) p.line(250 + (x - 250) * 0.8, 193, x, 211, "b");
  p.shade(0, 193, 499, 211, "b", (x) => Math.abs(x - 250) / 300 - 0.1, ["d"]);
  // A banda, de lado, parou de tocar
  [[86, 18], [414, 16]].forEach(([x, w]) => shadow(p, x, 206, w));
  put(p, ACTORS.riff[0], 86, 206);
  put(p, ACTORS.taylor[0], 414, 206, true);
  // O Freddy grande, com a cabeça caída para o lado
  const [left, top] = [185, 28];
  p.stamp(spr("stage-body"), left, top);
  const head = new Pix(150, 218);
  head.stamp(freddyFace(), 10, 0);
  STAGE.eyes.forEach(([x, y], i) => head.stamp(spr("stage-iris"), 10 + x + (i ? 1 : 9), y + (i ? 1 : 7)));
  head.stamp(spr("stage-lids", 2), 10 + LIDS.x, LIDS.y);
  const slope = 0.16;
  for (let y = 0; y < 218; y++) {
    for (let x = -10; x < 180; x++) {
      const v = y - Math.round((x - 75) * slope);
      const c = head.get(x + Math.round((v - 100) * slope), v);
      if (c) p.px(left - 6 + x, top + 4 + y, c);
    }
  }
  p.stamp(spr("stage-mic"), left, top);
  // Pescoço aberto: molas, fios e faíscas
  [[232, 128, 218, 142, "t"], [240, 130, 236, 148, "Y"], [266, 134, 280, 146, "G"]].forEach(([a, b, c, d, color]) =>
    p.line(a, b, c, d, "k", 3).line(a, b, c, d, color, 1),
  );
  spark(p, 214, 122, 17);
  spark(p, 286, 140, 22);
  spark(p, 300, 66, 13);
  spark(p, 196, 84, 10);
  [[180, 150], [322, 118], [330, 160], [172, 104], [308, 176], [204, 168]].forEach(([x, y], i) =>
    p.rect(x, y, x + 1, y + (i % 2 ? 3 : 1), i % 2 ? "y" : "o"),
  );
  // Fumaça
  [[262, 26, 12], [274, 14, 15], [250, 10, 10]].forEach(([x, y, r]) =>
    p.shade(x - r, y - r, x + r, y + r, "s", (a, b) => 0.7 - (Math.hypot(a - x, b - y) / r) * 0.7),
  );
  return p;
}

// Uma criança levanta da mesa e pergunta
export function whereIs() {
  const p = room({ closed: true });
  crowd(p, { empty: 0 });
  const q = dim(p);
  // Luz só em quem levantou e virou para a gente
  const x = 172;
  for (let y = 120; y < 212; y++) {
    for (let a = 0; a < 500; a++) if (Math.hypot((a - x) / 46, (y - 196) / 16) < 1) q.px(a, y, p.get(a, y));
  }
  shadow(q, x, 200, 14);
  put(q, kid({ hair: "k", shirt: "y", skin: "d", hat: PARTY[2], mood: "sad", legs: "B" }), x, 201);
  bubble(q, x + 10, 134, t("Cadê o Freddy?"));
  return q;
}

// ---------- 3. O gerente ----------
// who: quem está de costas (na hora extra, o funcionário ainda de fantasia)
export function boss(who = null) {
  const p = new Pix(VIEW.width, VIEW.height).rect(0, 0, 499, 249, "n");
  // Corredor escuro, com a porta aberta para o salão
  for (let y = 0; y < 150; y += 8) for (let x = -((y / 8) % 2) * 9; x < 500; x += 18) p.rect(x, y, x + 16, y + 6, "u");
  p.rect(0, 146, 499, 149, "k").rect(0, 150, 499, 249, "u");
  for (let x = -300; x < 900; x += 42) p.line(250 + (x - 250) * 0.5, 150, x, 249, "n");
  [158, 170, 188, 214].forEach((y) => p.rect(0, y, 499, y, "n"));
  const [l, r, top, b] = [206, 294, 28, 150];
  p.rect(l - 7, top - 7, r + 7, b, "k").rect(l - 5, top - 5, r + 5, b, "d").rect(l, top, r, b, "y");
  p.shade(l, top, r, b, "c", (x, y) => 1.1 - Math.hypot((x - 250) / 50, (y - 80) / 70));
  // A luz se abre no chão, e a sombra dele vem junto
  const lit = (y) => 44 + (y - 150) * 1.5;
  for (let y = 150; y < 212; y++) {
    for (let x = 0; x < 500; x++) {
      if (Math.abs(x - 250) < lit(y) && dithered(x, y, 0.85 - (y - 150) / 110)) p.px(x, y, y < 172 ? "a" : "d");
    }
  }
  for (let y = 150; y < 212; y++) {
    const w = 12 + (y - 150) * 0.55;
    for (let x = 0; x < 500; x++) if (Math.abs(x - 250) < w) p.px(x, y, "k");
  }
  p.stamp(manager(), 214, 50);
  // Placa do depósito para onde ele aponta
  const sign = textPix(t("DEPÓSITO"), "k");
  p.rect(344, 62, 344 + sign.width + 16, 80, "k")
    .rect(345, 63, 343 + sign.width + 16, 79, "a")
    .stamp(sign, 349, 64)
    .stamp(textPix("→", "k"), 351 + sign.width, 64);
  p.rect(352, 90, 424, 149, "k").rect(355, 93, 421, 149, "p").rect(360, 98, 416, 120, "u").rect(412, 124, 416, 128, "a");
  // O funcionário, de costas
  shadow(p, 128, 204, 16);
  put(p, who ?? worker({ back: true }), 128, 205);
  return p;
}

// ---------- 4. O depósito ----------
// Boné de cada cor de jogador (PLAYER_COLORS, src/config.js): frente, sombra e brilho
const CAPS = {
  orange: ["o", "d", "y"],
  sky: ["Y", "B", "C"],
  lime: ["G", "g", "M"],
  pink: ["R", "v", "w"],
  yellow: ["y", "a", "c"],
  purple: ["v", "V", "R"],
  cyan: ["C", "Y", "w"],
  tomato: ["t", "r", "o"],
};
// golden: os olhos dourados acesos no fundo.
// crew: [skin, cor] de cada pessoa, na História com mais gente
export function storage(golden, crew = null) {
  const p = screen("k");
  for (let y = 0; y < 156; y += 8) for (let x = -((y / 8) % 2) * 9; x < 500; x += 18) p.rect(x, y, x + 16, y + 6, "u");
  p.rect(0, 156, 499, 249, "p");
  for (let x = -300; x < 900; x += 42) p.line(220 + (x - 220) * 0.5, 156, x, 249, "u");
  [164, 178, 198].forEach((y) => p.rect(0, y, 499, y, "u"));
  // Prateleiras com cabeças de reserva e caixas
  const [l, r] = crew ? [40, 134] : [66, 160];
  [66, 116].forEach((y) => p.rect(l - 4, y, r + 4, y + 4, "d").rect(l - 4, y, r + 4, y, "T").rect(l - 4, y + 5, r + 4, y + 5, "k"));
  [l, r - 3].forEach((x) => p.rect(x, 34, x + 3, 160, "b"));
  const off = (q) => q.recolor({ B: "k", C: "k", w: "k", Y: "k" });
  p.stamp(off(crop(ACTORS.riff[0], 6, 0, 32, 27)), l + 8, 39).stamp(off(crop(ACTORS.gancho[0], 12, 0, 48, 24)), l + 46, 42);
  [[l + 7, 92, 30, 24, "T", "d"], [l + 40, 98, 20, 18, "S", "T"], [l + 62, 90, 26, 26, "T", "d"]].forEach(([x, y, w, h, c, d]) =>
    p.rect(x, y, x + w - 1, y + h - 1, "k").rect(x + 1, y + 1, x + w - 2, y + h - 2, c).rect(x + 1, y + 1, x + w - 2, y + 3, d).rect(x + w / 2 - 2, y + 1, x + w / 2 + 1, y + h - 2, d),
  );
  // Arara com as fantasias. Com muita gente, elas ficam mais juntas.
  const suits = crew ?? [["classic", 0]];
  const mid = crew ? 252 : 244;
  const half = crew ? 98 : 50;
  const gap = suits.length > 4 ? Math.floor(176 / (suits.length - 1)) : 44;
  p.rect(mid - half, 72, mid + half, 74, "l").rect(mid - half, 72, mid + half, 72, "w");
  [mid - half + 2, mid + half - 4].forEach((x) => p.rect(x, 74, x + 2, 186, "s").rect(x - 8, 185, x + 10, 187, "s"));
  const spot = (i) => Math.round(mid + (i - (suits.length - 1) / 2) * gap);
  suits.forEach(([skin], i) => {
    const x = spot(i);
    p.line(x, 74, x, 82, "l").line(x, 82, x - 11, 88, "l").line(x, 82, x + 11, 88, "l");
    put(p, off(freddy(skin, 0)), x, 126);
  });
  if (!crew) {
    [[-30, "r", "i"], [30, "Y", "B"]].forEach(([dx, c, d]) =>
      put(p, new Pix(20, 40).rect(3, 4, 16, 36, c, 2).rect(9, 4, 9, 36, d).line(9, 0, 3, 5, "l").line(10, 0, 16, 5, "l").outlined("k"), mid + dx, 116),
    );
  }
  // Lâmpada e o cone de luz: fora dele, tudo some no escuro
  const lamp = [[mid - 8, 16], [mid + 8, 16], [mid + 17, 27], [mid - 16, 27]];
  p.rect(mid, 0, mid, 16, "k").poly(lamp, "g").ell(mid - 5, 24, mid + 5, 33, "c");
  dark(p, [[crew ? 210 : 196, 112, crew ? 200 : 184, 118]], { edge: 0.78, soft: 2.4 });
  p.poly(lamp, "g").ell(mid - 5, 24, mid + 5, 33, "c").rect(mid - 14, 25, mid + 14, 26, "G");
  suits.forEach(([, color], i) => {
    const x = spot(i) - (crew ? 0 : 26);
    shadow(p, x, 193, 15);
    const cap = CAPS[PLAYER_COLORS[color]] ?? CAPS.orange;
    put(p, worker({ reach: true, frame: i, cap, mood: i % 2 ? "happy" : "worried" }), x, 195);
  });
  // No fundo, no escuro
  p.rect(400, 60, 499, 211, "k");
  p.shade(360, 10, 400, 211, "k", (x) => (x - 360) / 40);
  if (golden) {
    [[430, 132], [452, 126]].forEach(([x, y]) => {
      p.rect(x - 7, y - 7, x + 7, y + 7, "k").shade(x - 7, y - 7, x + 7, y + 7, "O", (a, b) => 0.9 - Math.hypot(a - x, b - y) / 8);
      p.rect(x - 2, y - 2, x + 2, y + 2, "A", 1).rect(x - 1, y - 1, x + 1, y + 1, "y").px(x, y, "w");
    });
  }
  return p;
}

// ---------- 5. Por dentro da máscara ----------
function kitchen() {
  const p = new Pix(500, 250);
  p.stamp(spr(sceneSprite("kitchen", "classic")), 0, 22);
  for (let x = 0; x < 392; x += 32) p.stamp(spr("belt"), x, 100);
  const top = [[75, "dough"], [210, "sauce"], [345, "cheese"], [480, "pepperoni"], [615, "mushroom"], [740, "corn"]];
  top.forEach(([x, type]) => p.stamp(spr(`station-${type}`), Math.round(x / 2) - 21, 34));
  [[75, "oven", 2], [210, "oven", 4], [480, "delivery", 0], [615, "trash", 0]].forEach(([x, type, f]) =>
    p.stamp(spr(`station-${type}`, f), Math.round(x / 2) - 21, 134),
  );
  return p;
}

// A cozinha vista pelos dois furos dos olhos. drop: a cabeça ainda descendo (0 é no lugar)
// view: o que se vê pelos furos (os sonhos, src/story/dreams.js); sem ela, a cozinha
export function mask(drop = 0, view = null) {
  const p = new Pix(VIEW.width, VIEW.height);
  if (view) p.stamp(view, 0, 0);
  else p.stamp(kitchen(), 54, -4);
  const q = new Pix(VIEW.width, VIEW.height).rect(0, 0, 499, 249, "K");
  // Espuma remendada
  for (let y = 0; y < 250; y++) {
    for (let x = 0; x < 500; x++) if (dithered(x, y, 0.55 - Math.hypot((x - 250) / 330, (y - 112) / 170) * 0.7)) q.px(x, y, "b");
  }
  const holes = [[142, 104], [358, 104]];
  const [rx, ry] = [92, 74];
  const inside = (x, y, grow) => holes.some(([cx, cy]) => ((x - cx) / (rx + grow)) ** 2 + ((y - cy) / (ry + grow)) ** 2 <= 1);
  for (let y = 0; y < 250; y++) {
    for (let x = 0; x < 500; x++) {
      if (inside(x, y, 0)) q.px(x, y, null);
      else if (inside(x, y, 3)) q.px(x, y, "k");
      else if (inside(x, y, 9)) q.px(x, y, y > 104 ? "T" : "d");
      else if (inside(x, y, 12)) q.px(x, y, "k");
    }
  }
  // Ferragem: nariz, molas e parafusos
  q.rect(238, 62, 261, 212, "k").rect(240, 62, 259, 212, "h").rect(240, 62, 243, 212, "s").rect(256, 62, 259, 212, "p");
  [78, 108, 138, 168].forEach((y) => q.ell(246, y, 253, y + 7, "k").ell(247, y + 1, 252, y + 6, "l").line(248, y + 5, 251, y + 2, "h"));
  [[26, 22], [474, 22], [26, 188], [474, 188]].forEach(([x, y]) =>
    q.ell(x - 7, y - 7, x + 7, y + 7, "k").ell(x - 6, y - 6, x + 6, y + 6, "s").ell(x - 5, y - 5, x + 3, y + 3, "l").line(x - 3, y + 3, x + 3, y - 3, "h", 2),
  );
  [[60, 196], [410, 196]].forEach(([x, y]) => range(8).forEach((i) => q.line(x + i * 4, y + (i % 2 ? 8 : 0), x + (i + 1) * 4, y + (i % 2 ? 0 : 8), "l", 1)));
  [[200, 20], [286, 20]].forEach(([x, y]) => q.rect(x, y, x + 14, y + 9, "d").frame(x, y, x + 14, y + 9, "k").rect(x + 2, y + 4, x + 12, y + 4, "S"));
  // A beirada dos furos escurece a vista
  p.shade(0, 0, 499, 249, "k", (x, y) => {
    const d = Math.min(...holes.map(([cx, cy]) => Math.hypot((x - cx) / rx, (y - cy) / ry)));
    return (d - 0.82) * 4;
  });
  p.stamp(q, 0, -drop);
  return p;
}

// ---------- 6. O turno ----------
export function served() {
  const p = room();
  // O lugar do Freddy ficou vazio, só com o microfone
  [[186, 20], [250, 8], [316, 16]].forEach(([x, w]) => shadow(p, x, FLOOR, w));
  put(p, ACTORS.riff[7], 188, FLOOR);
  put(p, micStand(), 250, FLOOR + 1);
  put(p, ACTORS.taylor[4], 316, FLOOR, true);
  // Os clientes viram para ele e comemoram
  const looks = [{ hair: "K", shirt: "g" }, { hair: "a", shirt: "R", hat: PARTY[0], long: true }, { hair: "b", shirt: "o", hat: PARTY[1] }, { hair: "k", shirt: "y", skin: "d", hat: PARTY[2], long: true }, { hair: "l", shirt: "p" }, { hair: "o", shirt: "G", hat: PARTY[3] }];
  [[30, 0], [72, 1], [382, 3], [424, 2], [466, 5]].forEach(([x, i]) => put(p, kid({ ...looks[i], arms: true, mood: i % 2 ? "happy" : "wow" }), x, 179));
  put(p, table({ width: 96 }), 52, 210);
  put(p, table({ width: 120 }), 424, 210);
  shadow(p, 226, 204, 16);
  put(p, freddy("classic", 3, "cooked"), 226, 205);
  confetti(p);
  return p;
}

// A banda para e vira a cabeça para ele, toda junta
export function stare() {
  const p = room({ gap: 9 });
  const q = dim(p);
  // eyes: no desenho original, sem espelhar
  const band = [[ACTORS.riff[0], 190, FLOOR, [[16, 16], [24, 16]]], [ACTORS.taylor[0], 312, FLOOR - 1, [[19, 9]]]];
  const eyes = [];
  shadow(q, 250, FLOOR, 8);
  put(q, dim(micStand()), 250, FLOOR + 1);
  band.forEach(([art, x, foot, spots]) => {
    shadow(q, x, foot, 16);
    put(q, dim(art), x, foot, true);
    spots.forEach(([a, b]) => eyes.push([Math.round(x - art.width / 2) + art.width - 1 - a, foot - art.height + 1 + b]));
  });
  // Escuro em volta, e luz só na banda e nele
  dark(q, [[250, 110, 150, 75], [92, 186, 50, 40]], { soft: 1.5 });
  shadow(q, 92, 204, 16);
  put(q, freddy("classic", 0, "none"), 92, 205);
  // Vermelhos, encarando
  eyes.forEach(([x, y]) => glow(q, x, y, "t", "r"));
  // O Gancho espia pela cortina
  glow(q, 442, 78, "y", "a");
  return q;
}
