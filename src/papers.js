import { Pix, dithered } from "./pixel.js";
import { BY_LETTER } from "./palette.js";
import { textPix } from "./font.js";

// ==================== PAPÉIS ====================
// Jornal, carta de demissão e cheque. Ficam um pouco tortos, mas as letras não:
// cada uma só sobe ou desce um degrau, e continua fácil de ler.
export const SCREEN = { width: 500, height: 250 };

const scaled = (art, by) => {
  const p = new Pix(art.width * by, art.height * by);
  for (let y = 0; y < p.height; y++) for (let x = 0; x < p.width; x++) p.data[y * p.width + x] = art.get(Math.floor(x / by), Math.floor(y / by));
  return p;
};

// Um papel de w x h com o canto em (x, y), inclinado: desce slope pixels a cada pixel
class Paper {
  constructor(target, x, y, slope) {
    Object.assign(this, { target, x, y, slope });
  }
  at(u, v) {
    return [this.x + u - Math.round(v * this.slope), this.y + v + Math.round(u * this.slope)];
  }
  // draw pinta num Pix reto; aqui ele entra inclinado
  sheet(w, h, draw) {
    const flat = new Pix(w, h);
    draw(flat);
    const { target, slope } = this;
    for (let y = 0; y < target.height; y++) {
      for (let x = 0; x < target.width; x++) {
        const [dx, dy] = [x - this.x, y - this.y];
        const v = dy - Math.round(dx * slope);
        const c = flat.get(dx + Math.round(v * slope), v);
        if (c !== null) target.px(x, y, c);
      }
    }
    return this;
  }
  write(text, u, v, { color = "k", scale = 1, bold = false, align = "left", gap = 0 } = {}) {
    const glyphs = [...text].map((ch) => scaled(textPix(ch, color), scale));
    const width = glyphs.reduce((sum, g) => sum + g.width + gap, 0);
    let at = u - (align === "center" ? Math.round(width / 2) : align === "right" ? width : 0);
    glyphs.forEach((g) => {
      const [x, y] = this.at(at, v);
      this.target.stamp(g, x, y);
      if (bold) this.target.stamp(g, x + 1, y);
      at += g.width + gap;
    });
    return width;
  }
}

export function wrap(text, width) {
  const lines = [""];
  text.split(" ").forEach((word) => {
    const next = lines.at(-1) ? `${lines.at(-1)} ${word}` : word;
    if (textPix(next).width <= width) lines[lines.length - 1] = next;
    else lines.push(word);
  });
  return lines;
}

const light = (c) => {
  const [r, g, b] = BY_LETTER[c];
  return (r * 0.3 + g * 0.59 + b * 0.11) / 255;
};
// Foto impressa em preto e branco, com os pontinhos de jornal
const TONES = ["k", "E", "e", "l", "w"];
const LEVELS = TONES.map(light);
export function printed(art) {
  const p = new Pix(art.width, art.height);
  for (let y = 0; y < art.height; y++) {
    for (let x = 0; x < art.width; x++) {
      const c = art.get(x, y);
      if (c === null) continue;
      const value = Math.min(0.94, light(c) * 1.12);
      let i = LEVELS.findIndex((n) => n > value);
      if (i < 1) i = 1;
      const part = (value - LEVELS[i - 1]) / (LEVELS[i] - LEVELS[i - 1]);
      p.px(x, y, TONES[part > 0.75 ? i : part < 0.25 ? i - 1 : dithered(x, y, part) ? i : i - 1]);
    }
  }
  return p;
}

// Texto que não dá para ler: palavras de risquinho
function scribbles(p, x0, y0, x1, y1, seed) {
  let n = seed;
  const next = () => (n = (n * 73 + 41) % 101) / 101;
  for (let y = y0; y <= y1; y += 5) {
    const last = y + 5 > y1 || next() < 0.12;
    const end = last ? x0 + (x1 - x0) * (0.35 + next() * 0.4) : x1;
    for (let x = x0; x < end; ) {
      const word = 4 + Math.floor(next() * 14);
      p.rect(x, y, Math.min(end, x + word), y + 1, "e");
      x += word + 3;
    }
  }
}

// ---------- Jornal ----------
export const PHOTO = { width: 250, height: 84 };
export function newspaper({ title, edition, price, headline, subtitle, story, photo }) {
  const p = new Pix(SCREEN.width, SCREEN.height).rect(0, 0, 499, 249, "k");
  const paper = new Paper(p, -6, 5, -0.018);
  const [w, h] = [512, 262];
  const [left, right, top] = [18, w - 18, 73];
  const textX = left + PHOTO.width + 12;
  paper.sheet(w, h, (q) => {
    q.rect(0, 0, w - 1, h - 1, "l");
    // Beirada encardida
    q.shade(0, 0, w - 1, h - 1, "e", (x, y) => 0.55 - Math.min(x, w - 1 - x, y) / 14);
    q.rect(left, 25, right, 26, "k").rect(left, 28, right, 28, "k");
    q.rect(textX - 6, top, textX - 6, h, "e");
    q.rect(left - 2, top - 2, left + PHOTO.width + 1, top + PHOTO.height + 1, "k").stamp(printed(photo), left, top);
    const below = top + PHOTO.height + 8;
    [[0, 78, 17], [86, 164, 52], [172, 250, 88]].forEach(([a, b, seed]) => scribbles(q, left + a, below, left + b, h - 8, seed));
    scribbles(q, textX, 144, textX + 98, h - 8, 31);
    scribbles(q, textX + 108, 144, right, h - 8, 66);
  });
  paper.write(edition, left, 10, { color: "E" });
  paper.write(price, right, 10, { align: "right", color: "E" });
  paper.write(title, w / 2, 1, { scale: 2, align: "center", gap: 1 });
  paper.write(headline, w / 2, 24, { scale: 3, bold: true, align: "center" });
  paper.write(subtitle, w / 2, 57, { align: "center", color: "E" });
  wrap(story, right - textX).forEach((line, i) => paper.write(line, textX, top - 3 + i * 12));
  return p;
}

// ---------- Carta de demissão ----------
export const SLIP = { width: 290, height: 97 };
export function pinkSlip({ title, bye, nameLabel, name, reasons, thanks }) {
  const { width: w, height: h } = SLIP;
  const p = new Pix(w + 14, h + 20);
  const paper = new Paper(p, 6, 3, 0.04);
  paper.sheet(w, h, (q) => {
    q.rect(0, 0, w - 1, h - 1, "R");
    // Picote de onde ela foi arrancada
    for (let x = 0; x < w; x += 6) q.rect(x, 0, x + 2, 1, null);
    q.frame(4, 5, w - 5, h - 5, "i").rect(4, 5, w - 5, 29, "i");
    q.rect(54, 46, 126, 46, "i");
    reasons.forEach((_, i) => {
      const y = 51 + i * 13;
      q.rect(16, y, 24, y + 8, "w").frame(16, y, 24, y + 8, "m");
      q.line(18, y + 2, 22, y + 6, "r").line(22, y + 2, 18, y + 6, "r");
    });
  });
  paper.write(title, 14, 4, { scale: 2, color: "w" });
  paper.write(bye, w - 14, 11, { color: "P", align: "right" });
  paper.write(nameLabel, 16, 34, { color: "m" });
  paper.write(name, 58, 34, { bold: true, gap: 1 });
  reasons.forEach((reason, i) => paper.write(reason, 30, 49 + i * 13));
  paper.write(thanks, w - 14, h - 18, { color: "m", align: "right" });
  return p.outlined("k");
}

// ---------- Cheque de hora extra ----------
export const CHECK = { width: 330, height: 140 };
export function overtimeCheck({ title, number, payLabel, name, amountLabel, amount, extra, memo, signLabel, stamp }) {
  const { width: w, height: h } = CHECK;
  const p = new Pix(w + 18, h + 26);
  const paper = new Paper(p, 6, 16, -0.03);
  paper.sheet(w, h, (q) => {
    q.rect(0, 0, w - 1, h - 1, "M");
    // Papel de segurança: ondinhas claras, só na beirada e atrás da assinatura
    for (let x = 0; x < w; x++) for (let y = 34; y < h; y += 8) q.px(x, y + Math.round(Math.sin(x / 7) * 2), "G");
    [[12, 39, 226, 118]].forEach(([a, b, c, d]) => q.rect(a, b, c, d, "M"));
    q.frame(3, 3, w - 4, h - 4, "g").frame(5, 5, w - 6, h - 6, "g").rect(6, 6, w - 7, 30, "g");
    q.rect(58, 55, 220, 55, "F").rect(58, 77, 220, 77, "F");
    // Quadro do valor e assinatura
    q.rect(236, 40, w - 14, 70, "w").frame(236, 40, w - 14, 70, "F");
    q.rect(232, 110, w - 14, 110, "F");
    q.line(240, 108, 250, 94, "N").line(250, 94, 253, 107, "N").line(253, 107, 262, 98, "N").line(262, 98, 266, 107, "N").line(266, 107, 276, 96, "N").line(276, 96, 282, 106, "N").line(282, 106, 306, 101, "N");
  });
  paper.write(title, 14, 6, { scale: 2, color: "w" });
  paper.write(number, w - 14, 13, { color: "M", align: "right" });
  paper.write(payLabel, 14, 43, { color: "F" });
  paper.write(name, 62, 43, { bold: true, gap: 1 });
  paper.write(amountLabel, 14, 65, { color: "F" });
  paper.write(amount, 62, 65);
  paper.write(extra, 62, 80);
  paper.write(memo, 14, h - 23, { color: "F" });
  paper.write(stamp, (236 + w - 14) / 2 + 1, 41, { scale: 2, align: "center" });
  paper.write(signLabel, (232 + w - 14) / 2, 111, { color: "F", align: "center" });
  return p.outlined("k");
}

// ---------- Carimbo ----------
export function stampMark(text) {
  const label = scaled(textPix(text, "r"), 2);
  const [w, h] = [label.width + 14, 30];
  const p = new Pix(w + 12, h + 24);
  const paper = new Paper(p, 6, 18, -0.13);
  paper.sheet(w, h, (q) => q.rect(0, 0, w - 1, h - 1, "r", 2).rect(2, 2, w - 3, h - 3, null, 2).frame(4, 4, w - 5, h - 5, "r"));
  paper.write(text, 8, 3, { scale: 2, color: "r" });
  // Tinta falhando
  for (let y = 0; y < p.height; y++) for (let x = 0; x < p.width; x++) if ((x * 7 + y * 13 + ((x * y) % 5)) % 23 === 0) p.px(x, y, null);
  return p;
}
