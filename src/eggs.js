import { k, C, PX, drawSpriteAt, frameAt } from "./engine.js";
import { Pix } from "./pixel.js";
import { ACTORS, load } from "./sprites.js";
import { fredbear } from "./nightmare-art.js";
import { freddy, crop, label, glow, range } from "./story/kit.js";
import { box } from "./draw.js";
import { t } from "./i18n.js";
import { isMidnight, isFriday13 } from "./dates.js";

// ==================== QUADROS NA PAREDE ====================
// Cinco quadrinhos entre as estações de cima. A cada apagão eles mudam: primeiro os
// rostos de sempre, depois chorando, depois o recado. E volta ao começo.
const GAPS = [71, 138.5, 206, 273.5, 338.5];
const FRAME_BG = ["B", "g", "i", "V", "N"];
const MESSAGE = ["IT'S", "ME", "IT'S", "ME", "?"];
const CRY_DARK = { w: "k", B: "k", Y: "k", C: "k" };
const CRY_DIM = { d: "b", y: "a", v: "V", R: "v", r: "i", t: "i", o: "d", S: "T", T: "d", l: "s" };

function framePic(kind, i) {
  const p = new Pix(26, 26)
    .rect(0, 0, 25, 25, "k")
    .rect(1, 1, 24, 24, "a")
    .rect(3, 3, 22, 22, "d")
    .rect(4, 4, 21, 21, kind === 2 ? "m" : FRAME_BG[i]);
  const inner = new Pix(18, 18);
  const faces = [
    () => crop(freddy("classic", 0), 5, 4, 22, 21),
    () => crop(ACTORS.taylor[0], 11, 0, 28, 17),
    () => crop(ACTORS.riff[0], 8, 9, 25, 26),
    () => crop(ACTORS.turbo[0], 22, 4, 39, 21),
    () => crop(ACTORS.gancho[0], 14, 5, 31, 22),
  ];
  if (kind < 2) inner.stamp(faces[i](), 0, 0);
  if (kind === 1) {
    inner.data = inner.data.map((c) => (c ? CRY_DARK[c] ?? CRY_DIM[c] ?? c : "k"));
    // Olhos vazios e as lágrimas escorrendo
    [[5, 9], [11, 9]].forEach(([x, y]) =>
      inner.rect(x, y - 1, x + 2, y + 1, "k").px(x + 1, y, "w").rect(x + 1, y + 2, x + 1, 17, "C"),
    );
  }
  if (kind === 2) label(inner, MESSAGE[i], 9, 9, { c: "t" });
  return p.stamp(inner, 4, 4);
}

const picName = (kind) => `wall-pics-${kind}`;
let picsReady = false;
function loadPics() {
  if (picsReady) return;
  picsReady = true;
  range(3).forEach((kind) => load(picName(kind), range(5).map((i) => framePic(kind, i))));
}

// lights(): "on" / "warn" / "dark", o mesmo estado do apagão da partida
export function addWallPictures({ lights }) {
  loadPics();
  // À meia-noite já começam com o recado
  let blackouts = isMidnight() ? 2 : 0;
  let last = lights();
  return k.add([
    k.z(1),
    {
      update() {
        const now = lights();
        if (last === "dark" && now !== "dark") blackouts++;
        last = now;
      },
      draw() {
        const kind = blackouts % 3;
        GAPS.forEach((x, i) => drawSpriteAt(picName(kind), Math.round(x - 13) * PX, 54, { frame: i }));
      },
    },
  ]);
}

// ==================== ALGUÉM NA JANELA ====================
// Uma janela no canto do menu. Quem fica parado muito tempo vê alguém olhando de
// fora; qualquer tecla, toque ou botão e ele some.
const WINDOW = { x: 446, y: 94 };
export const WATCH_AFTER = 45;
const WATCH_MIDNIGHT = 12;

function windowPic(watched) {
  const p = new Pix(54, 80);
  const at = (x, y) => [x - WINDOW.x, y - WINDOW.y];
  const rect = (x0, y0, x1, y1, c) => p.rect(...at(x0, y0), ...at(x1, y1), c);
  rect(448, 94, 498, 170, "k");
  rect(450, 96, 496, 168, "d");
  rect(453, 99, 493, 165, "N");
  p.shade(...at(453, 99), ...at(493, 165), "k", 0.4);
  range(14).forEach((i) => p.px(...at(455 + ((i * 11) % 37), 101 + ((i * 7) % 24)), "s"));
  if (watched) {
    const q = new Pix(41, 67).stamp(fredbear(0).recolor({ "*": "k" }), -8, 16);
    p.stamp(q, ...at(453, 99));
  }
  rect(472, 99, 474, 165, "d");
  rect(453, 128, 493, 130, "d");
  rect(446, 168, 499, 172, "T");
  rect(446, 172, 499, 173, "k");
  if (watched) {
    glow(p, ...at(466, 136), "w", "t");
    glow(p, ...at(481, 136), "w", "t");
    // A mão no vidro
    rect(486, 148, 491, 154, "u");
    rect(486, 143, 487, 148, "u");
    rect(489, 142, 490, 148, "u");
    rect(484, 146, 485, 150, "u");
  }
  return p;
}

export function addWindowWatcher() {
  load("menu-window", [windowPic(false), windowPic(true)]);
  const after = isMidnight() ? WATCH_MIDNIGHT : WATCH_AFTER;
  let still = 0;
  const wake = () => (still = 0);
  k.onKeyPress(wake);
  k.onMousePress(wake);
  k.onMouseMove(wake);
  k.onGamepadButtonPress(wake);
  k.onGamepadStick?.("left", (stick) => stick.len() > 0.3 && wake());
  return k.add([
    k.z(2),
    {
      update() {
        still += k.dt();
      },
      draw() {
        drawSpriteAt("menu-window", WINDOW.x * PX, WINDOW.y * PX, { frame: still >= after ? 1 : 0 });
      },
    },
  ]);
}

// ==================== QUADRO DE PEDIDOS COM DEFEITO ====================
// De vez em quando o quadro de pedidos dá defeito por alguns segundos: os nomes viram
// bobagem e uns riscos piscam no painel. Os ingredientes continuam certos.
export const BROKEN_NAMES = ["Manteiga Exótica", "Pizza de Água", "Erro 87"];
const BROKEN_CHANCE = 1 / 8;
const BROKEN_FRIDAY = 1 / 2;
export const BROKEN_TIME = 6;

// Quando vai dar defeito nesta partida (segundos de jogo), ou null se não vai
export const brokenAt = (length) =>
  Math.random() < (isFriday13() ? BROKEN_FRIDAY : BROKEN_CHANCE) ? 20 + Math.random() * Math.max(5, length - 40) : null;

export const brokenName = (i) => t(BROKEN_NAMES[i % BROKEN_NAMES.length]);
export const brokenColor = (i) => (i % BROKEN_NAMES.length === 2 ? C.tomato : C.mint);

// Riscos piscando por cima do painel de pedidos
export function drawGlitch(left, top, width, height) {
  const seed = frameAt(12, 1000);
  range(14).forEach((i) => {
    const x = left + (((i * 29 + seed * 7) % 80) / 80) * (width - 16);
    const y = top + (((i * 37 + seed * 13) % 150) / 150) * height;
    box(Math.round(x / PX) * PX, Math.round(y / PX) * PX, PX * 9, PX, i % 2 ? C.mint : C.haze);
  });
}
