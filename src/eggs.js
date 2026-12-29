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

// ==================== A SOMBRA NO CANTO ====================
// Quem fica parado muito tempo no menu vê uma sombra aparecer devagar no canto da
// parede, do lado dos botões, com os olhos acesos. Qualquer tecla, toque ou botão e
// ela some.
const SHADE = { x: 444, y: 100 };
// Onde ficam os olhos no desenho do Fredbear (src/nightmare-art.js)
const EYES = [[21, 21], [36, 21]];
export const WATCH_AFTER = 45;
const WATCH_MIDNIGHT = 12;
const FADE = 2.5;

function shadePics() {
  const body = fredbear(0).recolor({ "*": "k" });
  const eyes = new Pix(body.width, body.height);
  EYES.forEach(([x, y]) => glow(eyes, x, y, "w", "t"));
  return [body, eyes];
}

export function addWindowWatcher() {
  load("menu-shade", shadePics());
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
        const shown = (still - after) / FADE;
        if (shown <= 0) return;
        const [x, y] = [SHADE.x * PX, SHADE.y * PX];
        drawSpriteAt("menu-shade", x, y, { frame: 0, opacity: Math.min(0.9, shown) });
        // Os olhos acendem depois que a sombra já está lá
        if (shown > 0.8) drawSpriteAt("menu-shade", x, y, { frame: 1 });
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
