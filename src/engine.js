import kaplay from "kaplay";
import pixelFontUrl from "@fontsource/tiny5/files/tiny5-latin-400-normal.woff2?url";
import bodyFontUrl from "@fontsource/fredoka/files/fredoka-latin-600-normal.woff2?url";
import { GAME_WIDTH, GAME_HEIGHT, PLAYER_COLORS } from "./config.js";

// ==================== KAPLAY INIT ====================
// O Kaplay desenha em 1x por padrão, o que borra tudo em telas de alta densidade (celular)
const pixelDensity = Math.min(window.devicePixelRatio || 1, 3);

export const k = kaplay({
  canvas: document.getElementById("game-canvas"),
  width: GAME_WIDTH,
  height: GAME_HEIGHT,
  background: [20, 18, 31],
  letterbox: true,
  stretch: false,
  font: "body",
  pixelDensity,
  global: false,
});

// Fonte pixel só fica nítida em tamanhos grandes; textos pequenos usam uma fonte lisa.
// As letras são geradas proporcionais à densidade da tela para não esticar no celular.
k.loadFont("body", bodyFontUrl, {
  size: Math.round(40 * pixelDensity),
  filter: "linear",
});
k.loadFont("pixel", pixelFontUrl, {
  size: Math.round(48 * pixelDensity),
  filter: "linear",
});
export const fontFor = (size) => (size >= 24 ? "pixel" : "body");

export const WHITE = k.rgb(255, 255, 255);
export const BLACK = k.rgb(0, 0, 0);
export const INK = k.rgb(20, 16, 24);
export const ORANGE = k.rgb(255, 165, 0);
export const GREEN = k.rgb(76, 175, 80);
export const RED = k.rgb(235, 64, 52);
export const YELLOW = k.rgb(255, 221, 87);
export const BLUE = k.rgb(100, 200, 255);
export const PURPLE = k.rgb(200, 120, 255);
export const GRAY = k.rgb(170, 170, 185);

// Mensagens da rede levam cores pelo nome
const COLORS = {
  WHITE,
  BLACK,
  INK,
  ORANGE,
  GREEN,
  RED,
  YELLOW,
  BLUE,
  PURPLE,
  GRAY,
};

export function toColor(color) {
  if (typeof color === "string") return COLORS[color] ?? WHITE;
  return color ?? WHITE;
}

export function playerColor(index) {
  const rgb = PLAYER_COLORS[index];
  return rgb ? k.rgb(...rgb) : null;
}
