import { k, BLACK, WHITE, RED } from "./engine.js";

// ==================== DRAWING HELPERS ====================
export function drawCheckerFloor(x, y, width, height, tile = 50) {
  for (let row = 0; row * tile < height; row++) {
    for (let col = 0; col * tile < width; col++) {
      k.drawRect({
        pos: k.vec2(x + col * tile, y + row * tile),
        width: Math.min(tile, width - col * tile),
        height: Math.min(tile, height - row * tile),
        color: (row + col) % 2 === 0 ? k.rgb(42, 40, 56) : k.rgb(70, 68, 86),
      });
    }
  }
}

// Bordas escurecidas em faixas finas que não se sobrepõem
export function drawVignette(x, y, width, height, strength = 0.5) {
  const bands = 16;
  const bandSize = 4;
  for (let i = 0; i < bands; i++) {
    const opacity = strength * (1 - i / bands) ** 2;
    const inset = i * bandSize;
    const innerWidth = width - inset * 2;
    const innerHeight = height - inset * 2;
    const strips = [
      [x + inset, y + inset, innerWidth, bandSize],
      [x + inset, y + height - inset - bandSize, innerWidth, bandSize],
      [x + inset, y + inset + bandSize, bandSize, innerHeight - bandSize * 2],
      [
        x + width - inset - bandSize,
        y + inset + bandSize,
        bandSize,
        innerHeight - bandSize * 2,
      ],
    ];
    strips.forEach(([sx, sy, w, h]) => {
      k.drawRect({
        pos: k.vec2(sx, sy),
        width: w,
        height: h,
        color: BLACK,
        opacity,
      });
    });
  }
}

// Freddy desenhado com formas simples; (0, 0) fica no centro do corpo.
// accent pinta a cartola (cor de cada jogador no online).
export function drawFreddy({
  facing = 1,
  bob = 0,
  scary = false,
  accent = null,
} = {}) {
  const brown = k.rgb(150, 92, 48);
  const dark = k.rgb(92, 54, 26);
  const light = k.rgb(214, 162, 104);
  const black = k.rgb(18, 14, 18);
  const edge = { width: 1.5, color: dark };
  const y = bob;

  k.drawEllipse({
    pos: k.vec2(0, 23),
    radiusX: 16,
    radiusY: 5,
    color: BLACK,
    opacity: 0.35,
  });

  // Pernas e corpo
  k.drawRect({
    pos: k.vec2(-9, 13 + y),
    width: 7,
    height: 9,
    radius: 2,
    color: dark,
  });
  k.drawRect({
    pos: k.vec2(2, 13 + y),
    width: 7,
    height: 9,
    radius: 2,
    color: dark,
  });
  k.drawRect({
    pos: k.vec2(0, 5 + y),
    width: 28,
    height: 22,
    radius: 9,
    anchor: "center",
    color: brown,
    outline: edge,
  });
  k.drawEllipse({
    pos: k.vec2(0, 8 + y),
    radiusX: 9,
    radiusY: 6.5,
    color: light,
  });

  // Gravata borboleta
  k.drawTriangle({
    p1: k.vec2(0, -4 + y),
    p2: k.vec2(-6, -7 + y),
    p3: k.vec2(-6, -1 + y),
    color: black,
  });
  k.drawTriangle({
    p1: k.vec2(0, -4 + y),
    p2: k.vec2(6, -7 + y),
    p3: k.vec2(6, -1 + y),
    color: black,
  });

  // Orelhas e cabeça
  [-11, 11].forEach((x) => {
    k.drawCircle({
      pos: k.vec2(x, -26 + y),
      radius: 5,
      color: brown,
      outline: edge,
    });
    k.drawCircle({ pos: k.vec2(x, -26 + y), radius: 2.5, color: dark });
  });
  k.drawCircle({
    pos: k.vec2(0, -15 + y),
    radius: 14,
    color: brown,
    outline: edge,
  });
  k.drawEllipse({
    pos: k.vec2(0, -8 + y),
    radiusX: 8,
    radiusY: 5.5,
    color: light,
  });
  k.drawEllipse({
    pos: k.vec2(0, -11 + y),
    radiusX: 3,
    radiusY: 2,
    color: black,
  });

  if (scary) {
    k.drawRect({
      pos: k.vec2(0, -4 + y),
      width: 12,
      height: 6,
      radius: 1,
      anchor: "center",
      color: black,
    });
    [-4.5, -1.5, 1.5, 4.5].forEach((x) => {
      k.drawRect({
        pos: k.vec2(x, -6.5 + y),
        width: 2,
        height: 2,
        anchor: "center",
        color: WHITE,
      });
    });
    [-5.5, 5.5].forEach((x) => {
      k.drawCircle({ pos: k.vec2(x, -19 + y), radius: 4, color: black });
      k.drawCircle({
        pos: k.vec2(x, -19 + y),
        radius: 1.6,
        color: RED,
        opacity: 0.5,
      });
      k.drawCircle({ pos: k.vec2(x, -19 + y), radius: 0.9, color: WHITE });
    });
  } else {
    [-5.5, 5.5].forEach((x) => {
      k.drawCircle({ pos: k.vec2(x, -19 + y), radius: 3.6, color: WHITE });
      k.drawCircle({
        pos: k.vec2(x + facing * 1.2, -19 + y),
        radius: 1.8,
        color: k.rgb(40, 80, 170),
      });
    });
  }

  // Cartola (preta no solo, na cor do jogador no online)
  const hat = accent ?? black;
  const hatEdge = accent ? { width: 1, color: black } : undefined;
  k.drawRect({
    pos: k.vec2(0, -28 + y),
    width: 18,
    height: 3,
    anchor: "center",
    color: hat,
    outline: hatEdge,
  });
  k.drawRect({
    pos: k.vec2(0, -34 + y),
    width: 11,
    height: 10,
    anchor: "center",
    color: hat,
    outline: hatEdge,
  });
  if (accent) {
    // Faixa escura para a cartola colorida não virar um bloco só
    k.drawRect({
      pos: k.vec2(0, -31 + y),
      width: 11,
      height: 2.5,
      anchor: "center",
      color: black,
      opacity: 0.6,
    });
  }
}

// Mini Freddy em outra posição/escala (lista da sala, por exemplo)
export function drawFreddyAt(pos, scale, options) {
  k.pushTransform();
  k.pushTranslate(pos.x, pos.y);
  k.pushScale(scale, scale);
  drawFreddy(options);
  k.popTransform();
}
