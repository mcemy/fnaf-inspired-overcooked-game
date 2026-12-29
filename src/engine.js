import kaplay from "kaplay";
// Antes do Kaplay: decide o layout da página, e o Kaplay mede o canvas ao abrir
import "./device.js";
import { GAME_WIDTH, GAME_HEIGHT, PLAYER_COLORS } from "./config.js";
import { RGB } from "./palette.js";
import { buildFonts } from "./font.js";
import { isIcon } from "./icons.js";

// ==================== KAPLAY INIT ====================
// As contas do jogo continuam em 1000x500, mas o desenho sai em 500x250 e só
// depois é ampliado (src/crt.js). Assim todo pixel tem o mesmo tamanho.
export const PX = 2;
const pixelDensity = Math.min(window.devicePixelRatio || 1, 2);

export const k = kaplay({
  canvas: document.getElementById("game-canvas"),
  width: GAME_WIDTH,
  height: GAME_HEIGHT,
  background: RGB.ink,
  letterbox: true,
  stretch: false,
  crisp: true,
  texFilter: "nearest",
  pixelDensity,
  // Tamanho interno = width * pixelDensity * scale = 500, em qualquer tela
  scale: 1 / PX / pixelDensity,
  global: false,
});

// ==================== CORES ====================
export const C = Object.fromEntries(
  Object.entries(RGB).map(([name, rgb]) => [name, k.rgb(...rgb)]),
);

export const WHITE = C.white;
export const BLACK = C.ink;
export const INK = C.ink;
export const ORANGE = C.orange;
export const GREEN = C.lime;
export const RED = C.tomato;
export const YELLOW = C.yellow;
export const BLUE = C.sky;
export const PURPLE = C.purple;
export const GRAY = C.steel;

// Mensagens da rede levam cores pelo nome
const COLORS = { WHITE, BLACK, INK, ORANGE, GREEN, RED, YELLOW, BLUE, PURPLE, GRAY, PINK: C.pink };

export function toColor(color) {
  if (typeof color === "string") return COLORS[color] ?? WHITE;
  return color ?? WHITE;
}

export function playerColor(index) {
  const name = PLAYER_COLORS[index];
  return name ? C[name] : null;
}

// ==================== PIXELS INTEIROS ====================
export const snap = (n) => Math.round(n / PX) * PX;

// Desenha um objeto do Kaplay no pixel inteiro mais próximo da posição dele
export function atPixel(pos, draw) {
  k.pushTransform();
  k.pushTranslate(snap(pos.x) - pos.x, snap(pos.y) - pos.y);
  draw();
  k.popTransform();
}

// ==================== TEXTO ====================
const fonts = buildFonts(k);
const ICON_COLOR = { color: k.rgb(255, 255, 255), override: true };
// A cor do texto não tinge os ícones
const keepIcons = (_, ch) => (isIcon(ch) ? ICON_COLOR : undefined);

const ANCHORS = { left: 0, center: 0.5, right: 1 };

// scale: 1 (normal), 2 (título), 3... sempre múltiplo inteiro, para não borrar.
// anchor alinha na horizontal; na vertical, pos é sempre o meio do texto.
function layout({ text, scale = 1, outline = false, color, opacity = 1, align = "left", width }) {
  const font = outline ? fonts.outlined : fonts.plain;
  const formatted = k.formatText({
    text: String(text),
    font,
    size: font.size * PX * scale,
    // O contorno de uma letra encosta no da outra
    letterSpacing: outline ? -PX * scale : 0,
    lineSpacing: outline ? 0 : PX * scale,
    align,
    width,
    color: toColor(color),
    opacity,
    transform: keepIcons,
    pos: k.vec2(0),
  });
  // Com várias linhas centralizadas, cada uma pode cair em meio pixel
  formatted.chars.forEach((ch) => {
    const half = (ch.width * ch.scale.x) / 2;
    ch.pos.x = Math.floor((ch.pos.x - half) / PX + 0.01) * PX + half;
  });
  return formatted;
}

export function drawText({ pos, anchor = "center", ...opt }) {
  const formatted = layout(opt);
  const x = snap(pos.x - formatted.width * ANCHORS[anchor]);
  const y = snap(pos.y - formatted.height / 2);
  formatted.opt.pos = k.vec2(x, y);
  k.drawFormattedText(formatted);
  return formatted;
}

export function textWidth(text, scale = 1) {
  return layout({ text, scale }).width;
}

// Altura do texto já quebrado em linhas (width)
export const textHeight = (opt) => layout(opt).height;

// ==================== SPRITES ====================
// (x, y) é o canto de cima à esquerda, em coordenadas do jogo
export function drawSpriteAt(sprite, x, y, { frame = 0, flipX = false, scale = 1, color, opacity = 1 } = {}) {
  k.drawSprite({
    sprite,
    frame,
    flipX,
    pos: k.vec2(x, y),
    scale: k.vec2(PX * scale),
    color,
    opacity,
  });
}

export const frameAt = (fps, count, offset = 0) =>
  Math.floor(k.time() * fps + offset) % count;
