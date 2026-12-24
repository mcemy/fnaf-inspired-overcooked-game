import { k, C, PX, snap, drawSpriteAt, frameAt } from "./engine.js";
import { SHADE } from "./sprites.js";
import { FREDDY, FRAMES, TRAYS, freddySprite } from "./freddy.js";

// ==================== DRAWING HELPERS ====================
// Retângulo que ignora tamanho zero (barras vazias)
export function box(x, y, width, height, color, opacity = 1) {
  if (width <= 0 || height <= 0) return;
  k.drawRect({ pos: k.vec2(x, y), width, height, color, opacity });
}

// Caixa de interface: cantos em degrau, borda reta e sombra em bloco sólido.
// (x, y) é o centro.
export function drawBox(
  x,
  y,
  width,
  height,
  { fill = C.night, border = C.ink, line = PX * 2, shadow = 0, light = null, dark = null } = {},
) {
  const w = snap(width / 2) * 2;
  const h = snap(height / 2) * 2;
  const left = snap(x - w / 2);
  const top = snap(y - h / 2);
  const stepped = (inset, color, dy = 0) => {
    const cut = PX * 2;
    box(left + inset + cut, top + inset + dy, w - (inset + cut) * 2, h - inset * 2, color);
    box(left + inset, top + inset + cut + dy, w - inset * 2, h - (inset + cut) * 2, color);
  };
  if (shadow) stepped(0, C.ink, shadow);
  stepped(0, border);
  stepped(line, fill);
  const cut = line + PX * 2;
  if (light) box(left + cut, top + line, w - cut * 2, PX, light);
  if (dark) box(left + cut, top + h - line - PX * 2, w - cut * 2, PX * 2, dark);
}

// Barra de progresso com moldura (x, y: canto de cima à esquerda)
export function drawBar(x, y, width, height, progress, color) {
  box(x - PX, y - PX, width + PX * 2, height + PX * 2, C.ink);
  box(x, y, width, height, C.plum);
  box(x, y, snap(width * k.clamp(progress, 0, 1)), height, color);
}

// Cobre uma área com pontilhado escuro. level: 0 (leve) a 3 (preto)
export function drawShade(x, y, width, height, level) {
  const tileW = SHADE.width * PX;
  const tileH = SHADE.height * PX;
  for (let dy = 0; dy < height; dy += tileH) {
    for (let dx = 0; dx < width; dx += tileW) {
      const w = Math.min(tileW, width - dx);
      const h = Math.min(tileH, height - dy);
      k.drawSprite({
        sprite: "shade",
        frame: level,
        pos: k.vec2(x + dx, y + dy),
        quad: k.quad(0, 0, w / tileW, h / tileH),
        width: w,
        height: h,
      });
    }
  }
}

// ==================== PERSONAGENS ====================
// Desenha um sprite com o ponto (originX, originY) dele em cima do (0, 0)
export function drawCharacter(name, spec, frame, facing, { x = 0, y = 0, scale = 1 } = {}) {
  const flipX = facing < 0;
  const originX = flipX ? spec.width - spec.originX : spec.originX;
  drawSpriteAt(name, x - originX * PX * scale, y - spec.originY * PX * scale, {
    frame,
    flipX,
    scale,
  });
}

export function drawShadow(x = 0, y = 23) {
  drawSpriteAt("shadow", snap(x) - 26, snap(y) - 8);
}

// Parado respira (2 quadros), andando tem 4 quadros
export function walkFrame(moving, idle, walk, offset = 0) {
  return moving ? idle + frameAt(11, walk) : frameAt(2, idle, offset);
}

// skin: uma das de src/shop.js. hat: -1 no solo; 0 a 7, a cor de cada jogador.
// tray: o que ele leva na bandeja (none, raw, cooked, burnt)
export function drawFreddy({ skin = "classic", facing = 1, moving = false, hat = -1, tray = "none", x = 0, y = 0, offset = 0 } = {}) {
  const frame = walkFrame(moving, FREDDY.idle, FREDDY.walk, offset);
  drawShadow(x, y + 23);
  drawCharacter(freddySprite(skin, hat), FREDDY, TRAYS.indexOf(tray) * FRAMES + frame, facing, { x, y });
}

// Só a cabeça, para as listas de jogadores. (x, y) é o centro.
export function drawFreddyHead({ skin = "classic", hat = -1, x, y, offset = 0 }) {
  const [top, rows] = [1, 21];
  const width = FREDDY.width * PX;
  const height = rows * PX;
  k.drawSprite({
    sprite: freddySprite(skin, hat),
    frame: frameAt(2, FREDDY.idle, offset),
    pos: k.vec2(snap(x - width / 2), snap(y - height / 2)),
    quad: k.quad(0, top / FREDDY.height, 1, rows / FREDDY.height),
    width,
    height,
  });
}
