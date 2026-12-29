import { k, PX } from "./engine.js";
import { GAME_WIDTH, GAME_HEIGHT } from "./config.js";
import { isMobile, isTV } from "./device.js";
import { settings, setSetting, isCalm } from "./settings.js";

// ==================== AMPLIAÇÃO, CRT E TRANSIÇÃO ====================
// Um shader só, na hora de ampliar o desenho de 500x250 para a tela:
//   - ampliação: bordas de pixel nítidas mesmo quando a conta não dá inteira
//   - CRT (opcional): curvatura leve, linhas de varredura e chiado
//   - transição entre telas: abre em blocos pontilhados

const SHADER = `
uniform vec2 u_size;
uniform vec2 u_zoom;
uniform float u_crt;
uniform float u_static;
uniform float u_time;
uniform float u_open;

float hash(vec2 p) {
  p = fract(p * vec2(0.1031, 0.1030));
  p += dot(p, p.yx + 33.33);
  return fract((p.x + p.y) * p.x);
}

float bayer(vec2 p) {
  vec2 a = floor(mod(p, 2.0));
  vec2 b = floor(mod(p / 2.0, 2.0));
  float fine = mod(a.x * 2.0 + a.y * 3.0, 4.0);
  float coarse = mod(b.x * 2.0 + b.y * 3.0, 4.0);
  return (fine * 4.0 + coarse + 0.5) / 16.0;
}

// A mistura entre dois pixels vizinhos ocupa só 1 pixel da tela
vec3 upscale(sampler2D tex, vec2 uv) {
  vec2 p = uv * u_size - 0.5;
  vec2 i = floor(p);
  vec2 f = clamp((p - i - 0.5) * max(u_zoom, 1.0) + 0.5, 0.0, 1.0);
  vec2 a = (i + 0.5) / u_size;
  vec2 b = (i + 1.5) / u_size;
  vec3 top = mix(texture2D(tex, a).rgb, texture2D(tex, vec2(b.x, a.y)).rgb, f.x);
  vec3 bottom = mix(texture2D(tex, vec2(a.x, b.y)).rgb, texture2D(tex, b).rgb, f.x);
  return mix(top, bottom, f.y);
}

vec4 frag(vec2 pos, vec2 uv, vec4 color, sampler2D tex) {
  vec3 ink = vec3(0.051, 0.043, 0.078);
  float edge = 1.0;

  if (u_crt > 0.5) {
    vec2 c = uv * 2.0 - 1.0;
    c *= 1.0 + vec2(0.008, 0.016) * c.yx * c.yx;
    uv = c * 0.5 + 0.5;
    edge = step(max(abs(c.x), abs(c.y)), 1.0);
    // Chiado forte rasga a imagem em faixas
    float band = floor(uv.y * 40.0);
    float tear = step(0.75, hash(vec2(band, floor(u_time * 18.0))));
    uv.x += tear * u_static * (hash(vec2(band, floor(u_time * 30.0))) - 0.5) * 0.12;
  }

  uv = clamp(uv, 0.0, 1.0);
  vec2 cell = floor(uv * u_size);
  vec3 col = upscale(tex, uv);

  if (u_crt > 0.5) {
    float row = fract(uv.y * u_size.y);
    col *= 1.0 - 0.26 * smoothstep(0.5, 0.95, row);
    float n = hash(cell + vec2(floor(u_time * 24.0) * 7.0, floor(u_time * 24.0) * 3.0));
    col += (n - 0.5) * 0.035;
    col = mix(col, vec3(n * 0.8), clamp(u_static, 0.0, 1.0) * 0.6);
    // Faixa clara que desce devagar, como filmagem de monitor antigo
    float roll = fract(uv.y + u_time * 0.07);
    col *= 1.0 + 0.05 * smoothstep(0.9, 1.0, roll);
    vec2 v = uv * (1.0 - uv);
    col *= 0.82 + 0.25 * pow(clamp(v.x * v.y * 16.0, 0.0, 1.0), 0.3);
    col *= 1.09;
  }

  if (u_open < 1.0) {
    vec2 block = floor(cell / 5.0);
    float sweep = abs(uv.x - 0.5) * 0.9;
    col = mix(ink, col, step(sweep + bayer(block) * 0.55, u_open));
  }

  return vec4(mix(ink, col, edge), 1.0);
}
`;

// O Kaplay compila tudo em "mediump", que em celular não tem precisão para achar
// a borda dos pixels. Pede a precisão alta quando a placa de vídeo tem.
function loadPreciseShader(name, source) {
  const gl = k.canvas.getContext("webgl");
  const high = gl.getShaderPrecisionFormat(gl.FRAGMENT_SHADER, gl.HIGH_FLOAT);
  const original = gl.shaderSource;
  if (high?.precision > 0) {
    gl.shaderSource = (shader, src) =>
      original.call(gl, shader, src.replace("precision mediump float", "precision highp float"));
  }
  k.loadShader(name, null, source);
  delete gl.shaderSource;
}

const SIZE = k.vec2(GAME_WIDTH / PX, GAME_HEIGHT / PX);
const TRANSITION = 0.45;
let openedAt = 0;
let staticLevel = 0;
let staticFade = 1;

export const isCrtOn = () => settings.crt ?? (!isMobile && !isTV);
export const toggleCrt = () => setSetting("crt", !isCrtOn());

// Chiado de câmera: começa em `amount` e some em `seconds`
export function burstStatic(amount, seconds = 0.5) {
  // Chiado é tela piscando: com menos flashes, fica bem mais fraco
  if (isCalm()) amount *= 0.25;
  staticLevel = Math.max(staticLevel, amount);
  staticFade = amount / seconds;
}

export function openScreen() {
  openedAt = k.time();
}

// Quantos pixels da tela cada pixel do jogo ocupa
function zoom() {
  const { width, height } = k.canvas;
  const scale = Math.min(width / SIZE.x, height / SIZE.y);
  return k.vec2(scale, scale);
}

loadPreciseShader("screen", SHADER);
k.usePostEffect("screen", () => {
  staticLevel = Math.max(0, staticLevel - staticFade * k.dt());
  return {
    u_size: SIZE,
    u_zoom: zoom(),
    u_crt: isCrtOn() ? 1 : 0,
    u_static: staticLevel,
    // Volta ao começo de vez em quando para não perder precisão
    u_time: k.time() % 100,
    u_open: Math.min(1, (k.time() - openedAt) / TRANSITION) * 1.05,
  };
});
