import { Pix } from "../pixel.js";

// ==================== GENTE EM BLOCOS ====================
// Estilo Atari, dos flashbacks (src/scenes/flashback.js) e da cena da TV (src/story/tv.js)
// frame: 0 e 1 parado, 2 a 5 andando. pizza: levando na bandeja
export function blockFred({ frame = 0, pizza: tray = false, candle = false, sad = false } = {}) {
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
export function blockKid({ hair = "b", shirt = "t", skin = "P", mood = "happy", hat = null, arms = false, tails = false }) {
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
