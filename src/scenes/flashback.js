import { k, C, PX, drawText, drawSpriteAt, frameAt } from "../engine.js";
import { t } from "../i18n.js";
import { Pix } from "../pixel.js";
import { load } from "../sprites.js";
import { playSfx, playMusic } from "../audio.js";
import { pads } from "../gamepad.js";
import { isMobile, mobileInput, setMobileControlsVisible } from "../device.js";
import { onBack, onConfirm } from "../nav.js";
import { big, put, range, picture } from "../story/kit.js";
import { enterScene, makeGoOnce } from "./common.js";

// ==================== FLASHBACKS ====================
// Três minijogos bem simples, estilo Atari: você é o Freddy dourado e só anda para os
// lados. Às vezes aparecem depois de um game over, e quem não viu até passar dos níveis
// 3, 6 e 9 vê ali. Só no solo, na História. Tela de 250x125, com pixels de 4.
const SEEN_KEY = "flashbacks";
export const FLASHBACKS = [1, 2, 3];
export const seenFlashbacks = () => {
  const list = k.getData(SEEN_KEY, null);
  return Array.isArray(list) ? list : [];
};
const markSeen = (id) => k.setData(SEEN_KEY, [...new Set([...seenFlashbacks(), id])]);
// O próximo que a pessoa ainda não viu (ou null)
export const nextFlashback = () => FLASHBACKS.find((id) => !seenFlashbacks().includes(id)) ?? null;

const TINY = 4;
const SPEED = 46;
const tiny = () => new Pix(250, 125).rect(0, 0, 249, 124, "k");

// ---------- Em blocos ----------
// frame: 0 e 1 parado, 2 a 5 andando. pizza: levando na bandeja
function blockFred({ frame = 0, pizza: tray = false, candle = false, sad = false } = {}) {
  const p = new Pix(30, 48);
  const walking = frame >= 2;
  const step = walking ? frame - 2 : 0;
  const up = walking ? (step % 2 ? 0 : 1) : frame;
  const y = 2 + up;
  const legs = walking ? [[0, 3], [0, 0], [3, 0], [0, 0]][step] : [0, 0];
  // Cartola
  p.rect(9, y, 20, y + 6, "v").rect(9, y + 6, 20, y + 6, "V").rect(6, y + 7, 23, y + 8, "v");
  // Orelhas e cabeça
  p.rect(2, y + 6, 7, y + 11, "A").rect(4, y + 8, 5, y + 10, "O").rect(22, y + 6, 27, y + 11, "A").rect(24, y + 8, 25, y + 10, "O");
  p.rect(5, y + 9, 24, y + 22, "A");
  p.rect(7, y + 11, 12, y + 15, "k").rect(17, y + 11, 22, y + 15, "k").rect(10, y + 12, 11, y + 13, "l").rect(20, y + 12, 21, y + 13, "l");
  p.rect(12, y + 16, 17, y + 17, "k").rect(9, y + 19, 20, y + 20, sad ? "A" : "k");
  if (sad) p.rect(11, y + 19, 18, y + 19, "k").px(10, y + 20, "k").px(19, y + 20, "k");
  p.rect(5, y + 22, 24, y + 22, "O");
  // Gravata, corpo e barriga
  p.rect(7, y + 23, 22, y + 35, "A").rect(10, y + 27, 19, y + 34, "L").rect(10, y + 23, 13, y + 26, "v").rect(16, y + 23, 19, y + 26, "v").rect(14, y + 24, 15, y + 25, "V");
  // Pernas
  [[8, 0], [17, 1]].forEach(([x, i]) => p.rect(x, y + 36, x + 4, 45 - legs[i], "A").rect(x - 1, 43 - legs[i], x + 4, 45 - legs[i], "O"));
  if (tray) {
    p.rect(3, y + 25, 6, y + 30, "A").rect(23, y + 25, 26, y + 30, "A").rect(1, y + 31, 28, y + 32, "l").rect(4, y + 28, 25, y + 30, "y").rect(8, y + 29, 10, y + 29, "r").rect(14, y + 28, 16, y + 28, "r").rect(20, y + 29, 22, y + 29, "r");
    if (candle) p.rect(14, y + 23, 15, y + 27, "w").rect(14, y + 20, 15, y + 22, "o").px(14, y + 21, "y");
  } else [[3, 0], [23, 1]].forEach(([x, i]) => p.rect(x, y + 24, x + 3, y + 33 + (walking ? (step % 4 === i * 2 ? 1 : -1) : 0), "A"));
  return p.outlined("k");
}
const BLOCK_SIT = `
..........kkkkkkkkkkkk..........
.........kvvvvvvvvvvvvk.........
.........kvvvvvvvvvvvvk.........
.........kvvvvvvvvvvvvk.........
.........kvvvvvvvvvvvvk.........
.........kvvvvvvvvvvvvk.........
...kkkkkkkVVVVVVVVVVVVkkkkkkk...
..kAAAvvvvvvvvvvvvvvvvvvvvAAAk..
.kAAAAvvvvvvvvvvvvvvvvvvvvAAAAk.
.kAOOOAAAAAAAAAAAAAAAAAAAAOOOAk.
.kAOOAAkkkkkkAAAAAAkkkkkkAAOOAk.
..kAAAAkkkkkkAAAAAAkkkkkkAAAAk..
...kkAAkkkkkkAAAAAAkkkkkkAAkk...
....kAAkkkkkkAAAAAAkkkkkkAAk....
....kAAkkkkkkAAAAAAkkkkkkAAk....
....kAAAAAAAAAkkkkAAAAAAAAAk....
....kAAAAAAAAAkkkkAAAAAAAAAk....
....kAAAAAkkkkkkkkkkkkAAAAAk....
....kAAAAAkkkkkkkkkkkkAAAAAk....
....kAAAAAAAAAAAAAAAAAAAAAAk....
....kAAAAAAAAAAAAAAAAAAAAAAk....
.....kOOOOOOOOOOOOOOOOOOOOk.....
.kkkkkkkAvvvvvvAAvvvvvvAkkkkkkk.
kAAAAAAAAvvvvvvVVvvvvvvAAAAAAAAk
kAAAAAAAAvvvvvvVVvvvvvvAAAAAAAAk
kAAAAAAAAvvvvvvAAvvvvvvAAAAAAAAk
kAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAk
kAAAAAAAAAAAAAAkkAAAAAAAAAAAAAAk
kOOOOOOOAAAAAAAkkAAAAAAAOOOOOOOk
.kkkkkkkkkkkkkAAAAkkkkkkkkkkkkk.
...kkLLLLLLLLkAkkAkLLLLLLLLkk...
....kAAAAAAAAkAkkAkAAAAAAAAk....
....kAAAAAAAAkOOOOkAAAAAAAAk....
....kAAAAAAAAkOOOOkAAAAAAAAk....
....kAAAAAAAAkkkkkkAAAAAAAAk....
....kAAAAAAAAkk..kkAAAAAAAAk....
....kOOOOOOOOkk..kkOOOOOOOOk....
.....kkkkkkkkk....kkkkkkkkk.....
`;
function blockKid({ hair = "b", shirt = "t", skin = "P", mood = "happy", hat = null, arms = false, tails = false }) {
  const p = new Pix(24, 34);
  p.rect(6, 6, 17, 17, skin).rect(5, 5, 18, 9, hair).rect(5, 5, 6, 13, hair).rect(17, 5, 18, 13, hair);
  if (tails) p.rect(1, 9, 4, 17, hair).rect(19, 9, 22, 17, hair);
  p.rect(8, 11, 9, 13, "k").rect(14, 11, 15, 13, "k");
  if (mood === "happy") p.rect(8, 15, 15, 15, "k").rect(9, 16, 14, 16, "i");
  else p.rect(9, 15, 14, 15, "k").px(8, 16, "k").px(15, 16, "k").rect(8, 14, 8, 16, "C");
  p.rect(7, 18, 16, 28, shirt).rect(8, 29, 10, 32, "p").rect(13, 29, 15, 32, "p");
  if (arms) p.rect(3, 12, 5, 20, shirt).rect(18, 12, 20, 20, shirt);
  else p.rect(4, 19, 6, 25, shirt).rect(17, 19, 19, 25, shirt);
  if (hat) p.poly([[7, 5], [17, 5], [12, -1]], hat);
  return p.outlined("k");
}

// Medidas de cada desenho, em pixels da tela pequena
const SIZES = {};
const loadBlock = (name, frames) => {
  const first = [frames].flat()[0];
  SIZES[name] = [first.width, first.height];
  load(name, frames);
};
const walk = (opts) => range(6).map((frame) => blockFred({ ...opts, frame }));
loadBlock("block-fred", walk({}));
loadBlock("block-fred-pizza", walk({ pizza: true }));
loadBlock("block-fred-candle", walk({ pizza: true, candle: true }));
loadBlock("block-fred-dark", blockFred({ pizza: true, candle: true, sad: true }).recolor({ A: "O", L: "A", v: "V", y: "a" }));
loadBlock("block-sit", (() => {
  const p = Pix.from(BLOCK_SIT);
  [[9, 12], [21, 12]].forEach(([x, y]) => p.rect(x, y, x + 1, y + 1, "l"));
  return p;
})());

function blockTable(p, x, y, { food = false } = {}) {
  p.rect(x, y, x + 33, y + 4, "t").rect(x, y + 5, x + 33, y + 6, "i").rect(x + 4, y + 7, x + 7, y + 19, "b").rect(x + 26, y + 7, x + 29, y + 19, "b");
  range(4).forEach((i) => p.rect(x + 4 + i * 8, y, x + 7 + i * 8, y + 4, "w"));
  if (food) p.rect(x + 9, y - 3, x + 24, y - 1, "y").rect(x + 12, y - 2, x + 13, y - 2, "r").rect(x + 19, y - 2, x + 20, y - 2, "r").rect(x + 8, y - 1, x + 25, y - 1, "T");
  return p;
}
const HEART = Pix.from(".tt.tt.\nttttttt\nttttttt\n.ttttt.\n..ttt..\n...t...");
const label = (p, text, x, y, c, anchor = "center") => {
  const art = big(text, 1, c);
  const left = anchor === "left" ? x : x - art.width / 2;
  return p.stamp(art, Math.round(left), Math.round(y - art.height / 2));
};

// ---------- 1. O primeiro cozinheiro ----------
// Ele leva pizza para as mesas, e todo mundo fica feliz
const KIDS = [[112, { hair: "b", shirt: "Y" }], [160, { hair: "a", shirt: "R" }], [208, { hair: "K", shirt: "G", skin: "d" }]];
function firstCook(fed) {
  const p = tiny();
  range(16).forEach((i) => p.rect(i * 16, 18, i * 16 + 7, 25, "B").rect(i * 16 + 8, 10, i * 16 + 15, 17, "B"));
  p.rect(0, 26, 249, 27, "Y").rect(0, 102, 249, 103, "d");
  range(16).forEach((i) => p.rect(i * 16, 104, i * 16 + 7, 111, "b").rect(i * 16 + 8, 112, i * 16 + 15, 119, "b"));
  // Balcão com as pizzas
  p.rect(0, 74, 30, 101, "g").rect(0, 74, 30, 76, "G").rect(4, 70, 24, 73, "y").rect(4, 73, 24, 73, "T").rect(9, 71, 10, 72, "r").rect(17, 71, 18, 72, "r");
  KIDS.forEach(([x, look], i) => {
    const happy = fed.includes(i);
    put(p, blockKid({ ...look, arms: happy, mood: happy ? "happy" : "sad" }), x + 17, 94);
    blockTable(p, x, 83, { food: happy });
    if (happy) p.stamp(HEART, x + 14, 46);
  });
  label(p, t("MESAS {n}/3", { n: fed.length }), 6, 6, "y", "left");
  return p;
}

// ---------- 2. O pedido ----------
// Ele leva a pizza de aniversário, e a luz sempre apaga antes de chegar
function corridor(lit, party = false) {
  const p = tiny();
  range(5).forEach((i) => {
    const x = 24 + i * 50;
    const on = i < lit;
    p.rect(x - 1, 0, x, 7, "h").rect(x - 7, 8, x + 6, 10, on ? "g" : "p").rect(x - 3, 11, x + 2, 13, on ? "c" : "u");
    if (on) for (let y = 14; y < 102; y++) p.rect(x - Math.round(5 + (y - 14) * 0.22), y, x + Math.round(4 + (y - 14) * 0.22), y, y % 2 ? "u" : "p");
  });
  p.rect(0, 102, 249, 103, "h");
  if (party) return guests(p);
  put(p, blockKid({ hair: "K", shirt: "v", skin: "d", hat: "y", tails: true, mood: "sad" }), 219, 94);
  blockTable(p, 202, 83);
  label(p, t("MESA: ???"), 6, 118, "h", "left");
  return p;
}
// Na festa, cada segredo trouxe um convidado para a mesa, e ela espera de braços para cima
const GUESTS = [[126, "v", "coelho"], [140, "r", "orelha"], [154, "y", "crista", "t"], [168, "w", "orelha"], [182, "w", "caixa"], [196, "T", "crista", "t"], [209, "o", "orelha"], [222, "d", "orelha"]];
function guests(p) {
  range(3).forEach((i) => blockTable(p, 118 + i * 32, 83));
  p.rect(118, 83, 215, 87, "t");
  range(12).forEach((i) => p.rect(121 + i * 8, 83, 124 + i * 8, 87, "w"));
  GUESTS.forEach(([x, c, ears, c2 = c]) => {
    const g = new Pix(16, 24).rect(2, 8, 13, 23, c).rect(4, 12, 5, 14, "k").rect(10, 12, 11, 14, "k").rect(5, 17, 10, 17, "k");
    if (ears === "coelho") g.rect(3, 0, 5, 7, c).rect(10, 0, 12, 7, c);
    if (ears === "orelha") g.rect(1, 5, 4, 8, c).rect(11, 5, 14, 8, c);
    if (ears === "crista") g.rect(6, 4, 9, 7, c2);
    if (ears === "caixa") g.rect(1, 17, 14, 23, "v").rect(7, 17, 8, 23, "w");
    put(p, g.outlined("k"), x, 82);
  });
  put(p, blockKid({ hair: "K", shirt: "v", skin: "d", hat: "y", tails: true, arms: true }), 100, 102);
  label(p, t("CONVIDADOS: {n}/8", { n: 8 }), 6, 118, "y", "left");
  return p;
}
function darkness() {
  const p = tiny().rect(0, 102, 249, 103, "n");
  for (let y = 40; y < 102; y++) for (let x = 120; x < 224; x++) if (Math.hypot(x - 172, y - 70) < 31) p.px(x, y, (x + y) % 2 ? "u" : "n");
  [[212, 76], [218, 76]].forEach(([x, y]) => p.rect(x, y, x + 1, y + 1, "l"));
  return p;
}

// ---------- 3. O depósito ----------
// A pizzaria fecha, e ele fica sozinho com a pelúcia. Na parede, o primeiro "IT'S ME".
function storage(written) {
  const p = tiny();
  range(16).forEach((i) => range(5).forEach((j) => p.rect(i * 18 - (j % 2) * 9, j * 10 + 12, i * 18 + 16 - (j % 2) * 9, j * 10 + 20, "n")));
  p.rect(0, 102, 249, 103, "h");
  p.rect(12, 46, 44, 101, "b").rect(15, 49, 41, 101, "K").line(8, 60, 46, 70, "T", 4).line(8, 86, 46, 74, "T", 4);
  p.rect(190, 40, 242, 43, "d").rect(194, 26, 210, 39, "T").rect(200, 26, 203, 39, "d").rect(216, 30, 236, 39, "S").rect(224, 30, 227, 39, "T");
  p.rect(206, 82, 238, 101, "T").rect(219, 82, 224, 101, "d");
  if (written) p.stamp(big("IT'S ME", 2, "r"), 74, 18);
  const toy = new Pix(15, 18);
  toy.rect(4, 0, 10, 2, "k").rect(2, 3, 12, 3, "k").rect(1, 4, 3, 6, "A").rect(11, 4, 13, 6, "A").rect(3, 4, 11, 10, "A").rect(4, 6, 5, 7, "k").rect(9, 6, 10, 7, "k").rect(5, 8, 9, 9, "L").rect(2, 11, 12, 16, "A").rect(5, 12, 9, 15, "L");
  put(p, toy.outlined("k", 1), 152, 102);
  range(24).forEach((i) => p.px((i * 53) % 250, 8 + ((i * 37) % 90), "p"));
  return p;
}

// Cada flashback: onde ele começa, o desenho dele e o que acontece a cada passo.
// step(state, dt) devolve true quando acabou. party: a festa (src/story/party.js), com a luz acesa.
const PLAYS = {
  1: () => ({
    x: 62,
    min: 10,
    carrying: true,
    fed: [],
    back: (s) => picture(`flash1-${[...s.fed].sort().join("")}`, () => firstCook(s.fed)),
    sprite: (s) => (s.carrying ? "block-fred-pizza" : "block-fred"),
    step(s) {
      if (s.carrying) {
        const i = KIDS.findIndex(([x], n) => !s.fed.includes(n) && Math.abs(s.x - (x + 17)) < 12);
        if (i >= 0) {
          s.fed = [...s.fed, i];
          s.carrying = false;
          playSfx("deliver");
        }
      } else if (s.x < 34 && s.fed.length < 3) {
        s.carrying = true;
        playSfx("interaction");
      }
      return s.fed.length === 3;
    },
  }),
  2: ({ party }) => ({
    x: 34,
    min: 20,
    max: party ? 72 : 196,
    lit: 5,
    back: (s) => (s.dark ? picture("flash2-dark", darkness) : picture(`flash2-${s.lit}-${party}`, () => corridor(s.lit, party))),
    sprite: (s) => (s.dark ? "block-fred-dark" : "block-fred-candle"),
    step(s) {
      if (s.dark) return true;
      if (!party) {
        const lit = Math.max(0, Math.min(5, 5 - Math.floor((s.x - 40) / 28)));
        if (lit < s.lit) playSfx("powerdown");
        s.lit = lit;
        if (s.x >= 172 || lit === 0) {
          s.dark = true;
          s.x = 172;
          playSfx("glitch");
        }
        return false;
      }
      if (s.x >= 70) {
        playSfx("star");
        return true;
      }
      return false;
    },
  }),
  3: () => ({
    x: 40,
    min: 20,
    max: 130,
    back: (s) => picture(`flash3-${Boolean(s.sat)}`, () => storage(s.sat)),
    sprite: (s) => (s.sat ? "block-sit" : "block-fred"),
    step(s) {
      if (!s.sat && s.x >= 118) {
        s.sat = true;
        s.x = 108;
        playSfx("glitch");
      }
      return Boolean(s.sat);
    },
  }),
};

const moveX = () => {
  let x = 0;
  if (k.isKeyDown("left") || k.isKeyDown("a")) x -= 1;
  if (k.isKeyDown("right") || k.isKeyDown("d")) x += 1;
  x += mobileInput.x;
  pads.forEach(({ stick }) => (x += stick.x));
  return Math.max(-1, Math.min(1, x));
};

export function registerFlashbackScene() {
  // id: 1, 2 ou 3 · next: { scene, data } para onde vai depois · party: a festa do final
  k.scene("flashback", ({ id, next, party = false }) => {
    enterScene({ inGame: false });
    playMusic(null);
    if (isMobile) setMobileControlsVisible(true);
    k.onSceneLeave(() => setMobileControlsVisible(false));
    const goTo = makeGoOnce();
    const s = PLAYS[id]({ party });
    let ending = null;
    const finish = () => {
      if (!party) markSeen(id);
      goTo(next.scene, next.data);
    };
    onBack(finish);
    onConfirm(finish);
    // Toque em qualquer lugar fora do joystick: o canto de baixo à direita pula
    k.onMousePress(() => {
      const at = k.mousePos();
      if (at.x > 860 && at.y > 450) finish();
    });

    k.add([
      {
        update() {
          const dt = k.dt();
          if (ending !== null) {
            if ((ending -= dt) <= 0) finish();
            return;
          }
          const dir = s.dark || s.sat ? 0 : moveX();
          s.moving = Math.abs(dir) > 0.2;
          s.x = Math.max(s.min ?? 10, Math.min(s.max ?? 240, s.x + dir * SPEED * dt));
          if (s.step(s, dt)) ending = s.dark ? 2.5 : s.sat ? 3 : 1.6;
        },
        draw() {
          drawSpriteAt(s.back(s), 0, 0, { scale: TINY / PX });
          const sprite = s.sprite(s);
          const frame = sprite === "block-fred-dark" || sprite === "block-sit" ? 0 : s.moving ? 2 + frameAt(8, 4) : frameAt(2, 2);
          // Os pés na linha 101 da tela pequena
          const [width, height] = SIZES[sprite];
          drawSpriteAt(sprite, (s.x - width / 2) * TINY, (102 - height) * TINY, { scale: TINY / PX, frame });
          // Linhas de TV velha
          for (let y = TINY / 2; y < 500; y += TINY) k.drawRect({ pos: k.vec2(0, y), width: 1000, height: TINY / 2, color: C.ink, opacity: 0.13 });
          if (s.dark) drawText({ text: "?", pos: k.vec2(500, 472), color: C.haze });
          drawText({ text: t("PULAR »"), pos: k.vec2(986, 484), anchor: "right", color: C.haze });
        },
      },
    ]);
  });
}
