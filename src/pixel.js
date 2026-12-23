import { BY_LETTER } from "./palette.js";

// ==================== PIXEL ART ====================
// Uma grade de pixels em que cada casinha guarda a letra de uma cor da paleta.
// Nada aqui suaviza borda: ou o pixel é pintado, ou não é.

// Matriz de Bayer 4x4: decide quais pixels acendem num degradê pontilhado
const BAYER = [
  [0, 8, 2, 10],
  [12, 4, 14, 6],
  [3, 11, 1, 9],
  [15, 7, 13, 5],
];
export const dithered = (x, y, amount) =>
  (BAYER[y & 3][x & 3] + 0.5) / 16 < amount;

export class Pix {
  constructor(width, height) {
    this.width = width;
    this.height = height;
    this.data = new Array(width * height).fill(null);
  }

  // Desenho em texto: uma letra da paleta por pixel, "." é transparente
  static from(art) {
    const rows = art.trim().split("\n").map((row) => row.trim());
    const p = new Pix(Math.max(...rows.map((r) => r.length)), rows.length);
    rows.forEach((row, y) => [...row].forEach((c, x) => c !== "." && p.px(x, y, c)));
    return p;
  }

  get(x, y) {
    if (x < 0 || y < 0 || x >= this.width || y >= this.height) return null;
    return this.data[y * this.width + x];
  }

  px(x, y, c) {
    x = Math.round(x);
    y = Math.round(y);
    if (x < 0 || y < 0 || x >= this.width || y >= this.height) return this;
    this.data[y * this.width + x] = c;
    return this;
  }

  // Cantos incluídos: rect(0, 0, 3, 3) pinta 4x4. cut tira os cantos (degrau).
  rect(x0, y0, x1, y1, c, cut = 0) {
    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        const corner = Math.min(x - x0, x1 - x) + Math.min(y - y0, y1 - y);
        if (corner >= cut) this.px(x, y, c);
      }
    }
    return this;
  }

  frame(x0, y0, x1, y1, c) {
    return this.rect(x0, y0, x1, y0, c)
      .rect(x0, y1, x1, y1, c)
      .rect(x0, y0, x0, y1, c)
      .rect(x1, y0, x1, y1, c);
  }

  // Elipse que preenche a caixa (cantos incluídos), sempre simétrica
  ell(x0, y0, x1, y1, c) {
    const cx = (x0 + x1) / 2;
    const cy = (y0 + y1) / 2;
    const rx = (x1 - x0 + 1) / 2;
    const ry = (y1 - y0 + 1) / 2;
    for (let y = Math.floor(y0); y <= y1; y++) {
      for (let x = Math.floor(x0); x <= x1; x++) {
        if (((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1) this.px(x, y, c);
      }
    }
    return this;
  }

  line(x0, y0, x1, y1, c, thick = 1) {
    const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
    for (let i = 0; i <= steps; i++) {
      const x = Math.round(x0 + ((x1 - x0) * i) / steps);
      const y = Math.round(y0 + ((y1 - y0) * i) / steps);
      this.rect(x, y, x + thick - 1, y + thick - 1, c);
    }
    return this;
  }

  poly(points, c) {
    const ys = points.map((p) => p[1]);
    for (let y = Math.floor(Math.min(...ys)); y <= Math.max(...ys); y++) {
      const cuts = [];
      points.forEach(([ax, ay], i) => {
        const [bx, by] = points[(i + 1) % points.length];
        const cy = y + 0.5;
        if (ay <= cy !== by <= cy) cuts.push(ax + ((cy - ay) / (by - ay)) * (bx - ax));
      });
      cuts.sort((a, b) => a - b);
      for (let i = 0; i + 1 < cuts.length; i += 2) {
        for (let x = Math.round(cuts[i]); x < Math.round(cuts[i + 1]); x++) this.px(x, y, c);
      }
    }
    return this;
  }

  // Pontilha a cor só por cima do que já está pintado (sombra e brilho)
  shade(x0, y0, x1, y1, c, amountAt, only = null) {
    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        const cur = this.get(x, y);
        if (cur === null || (only && !only.includes(cur))) continue;
        const amount = typeof amountAt === "function" ? amountAt(x, y) : amountAt;
        if (dithered(x, y, amount)) this.px(x, y, c);
      }
    }
    return this;
  }

  stamp(other, x, y, { flip = false } = {}) {
    for (let j = 0; j < other.height; j++) {
      for (let i = 0; i < other.width; i++) {
        const c = other.get(flip ? other.width - 1 - i : i, j);
        if (c !== null) this.px(x + i, y + j, c);
      }
    }
    return this;
  }

  // { y: "l" } troca todo amarelo por prata; "*" troca o que sobrar
  recolor(map) {
    const p = new Pix(this.width, this.height);
    p.data = this.data.map((c) => (c === null ? null : (map[c] ?? map["*"] ?? c)));
    return p;
  }

  // Contorno de 1 px em volta do desenho; cresce a grade em `grow` para caber
  outlined(c = "k", grow = 0) {
    const p = new Pix(this.width + grow * 2, this.height + grow * 2);
    const at = (x, y) => this.get(x - grow, y - grow);
    for (let y = 0; y < p.height; y++) {
      for (let x = 0; x < p.width; x++) {
        const own = at(x, y);
        const near = at(x - 1, y) ?? at(x + 1, y) ?? at(x, y - 1) ?? at(x, y + 1);
        p.data[y * p.width + x] = own ?? (near === null ? null : c);
      }
    }
    return p;
  }

  toCanvas() {
    return sheet([this]);
  }
}

// Junta quadros do mesmo tamanho, lado a lado
export function sheet(frames) {
  const { width, height } = frames[0];
  const canvas = document.createElement("canvas");
  canvas.width = width * frames.length;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  frames.forEach((frame, f) => {
    const img = ctx.createImageData(width, height);
    frame.data.forEach((letter, i) => {
      if (letter === null) return;
      const rgb = BY_LETTER[letter];
      if (!rgb) throw new Error(`Cor fora da paleta: ${letter}`);
      img.data.set([...rgb, 255], i * 4);
    });
    ctx.putImageData(img, f * width, 0);
  });
  return canvas;
}
