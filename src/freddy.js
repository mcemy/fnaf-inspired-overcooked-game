import { Pix } from "./pixel.js";
import { PALETTE } from "./palette.js";
import { PLAYER_COLORS } from "./config.js";
import { load, range } from "./sprites.js";

// ==================== FREDDY E AS SKINS ====================
// Quadros: 0-1 parado, 2-5 andando. Olha para a direita; o jogo espelha.
export const FREDDY = { width: 28, height: 38, originX: 14, originY: 25, idle: 2, walk: 4 };

// Desenha dos dois lados: do jeito que está e espelhado
const mirrored = (p, draw) => {
  draw((x) => x);
  draw((x) => p.width - 1 - x);
};
const span = (fx, a, b) => [Math.min(fx(a), fx(b)), Math.max(fx(a), fx(b))];

// ---------- Peças de roupa ----------
function bowTie(p, h, color = "k", knot = "i") {
  p.rect(10, 23 + h, 12, 25 + h, color).rect(15, 23 + h, 17, 25 + h, color).rect(13, 24 + h, 14, 24 + h, knot);
}

function topHat(p, h, color) {
  p.rect(7, 7 + h, 20, 8 + h, color);
  p.rect(10, 1 + h, 17, 6 + h, color);
  p.rect(10, 5 + h, 17, 6 + h, color === "k" ? "i" : "k");
  if (color === "k") p.rect(11, 2 + h, 11, 4 + h, "p").rect(8, 7 + h, 12, 7 + h, "p");
  else p.rect(11, 2 + h, 11, 4 + h, "w");
}

function eyes(p, h, iris = "B", glow = "C", white = "w") {
  [9, 16].forEach((x) => {
    p.rect(x, 11 + h, x + 3, 14 + h, white);
    p.rect(x + 2, 12 + h, x + 3, 14 + h, iris).px(x + 3, 12 + h, glow);
  });
}

// Metade de cima de uma elipse, até a linha "bottom" (toucas e bandanas)
function cap(p, x0, y0, x1, y1, bottom, color) {
  const whole = new Pix(p.width, p.height).ell(x0, y0, x1, y1, color);
  for (let y = y0; y <= bottom; y++) {
    for (let x = x0; x <= x1; x++) if (whole.get(x, y)) p.px(x, y, color);
  }
}

// Troca as cores só do pescoço para baixo
function dress(p, body, colors) {
  for (let y = 21 + body; y < p.height; y++) {
    for (let x = 0; x < p.width; x++) {
      const c = colors[p.get(x, y)];
      if (c) p.px(x, y, c);
    }
  }
}

// ---------- Skins ----------
// fur: troca as cores da pelúcia (d: base, b: sombra, S: barriga e focinho, T: brilho e patas)
// accent: a cor de destaque no solo; no online vira a cor do jogador
// behind e wear: desenham atrás do corpo e por cima dele.
//   body e h são o balanço do corpo e da cabeça naquele quadro.
const LOOKS = {
  classic: {
    accent: "k",
    wear(p, { h, accent }) {
      bowTie(p, h);
      topHat(p, h, accent);
    },
  },

  chef: {
    accent: "t",
    wear(p, { body, h, accent }) {
      // Avental e lenço
      p.rect(9, 25 + body, 18, 32 + body, "w", 1).shade(9, 29 + body, 18, 32 + body, "l", 0.5, ["w"]);
      p.rect(11, 28 + body, 16, 28 + body, "s");
      p.rect(8, 22 + body, 19, 23 + body, accent).rect(12, 24 + body, 15, 25 + body, accent);
      // Touca estufada
      p.ell(6, 1 + h, 13, 7 + h, "w").ell(14, 1 + h, 21, 7 + h, "w").rect(10, 1 + h, 17, 5 + h, "w");
      p.rect(8, 5 + h, 19, 8 + h, "w").rect(8, 8 + h, 19, 9 + h, accent);
      p.shade(6, 4 + h, 21, 7 + h, "l", 0.45, ["w"]);
    },
  },

  pirate: {
    accent: "r",
    wear(p, { body, h, accent, step }) {
      // Camisa listrada e cinto
      p.shade(7, 21 + body, 20, 32 + body, "c", (x, y) => ((y - body) % 4 < 2 ? 1 : 0), ["d", "b", "S", "T"]);
      p.shade(7, 21 + body, 20, 32 + body, "N", 1, ["d", "b", "S", "T"]);
      p.rect(7, 30 + body, 20, 31 + body, "K").rect(12, 29 + body, 15, 32 + body, "y").rect(13, 30 + body, 14, 31 + body, "K");
      // Bandana com nó atrás
      cap(p, 4, 5 + h, 23, 22 + h, 10 + h, accent);
      [[9, 7], [13, 9], [17, 7], [20, 9], [7, 9]].forEach(([x, y]) => p.px(x, y + h, "w"));
      p.poly([[5, 9 + h], [0, 7 + h + (step % 2)], [1, 12 + h]], accent).poly([[5, 10 + h], [2, 16 + h - (step % 2)], [6, 14 + h]], accent);
      // Tapa-olho
      p.line(8, 9 + h, 15, 11 + h, "k");
      p.rect(15, 11 + h, 20, 15 + h, "k", 1);
    },
  },

  ninja: {
    accent: "t",
    fur: { d: "N", b: "n", S: "N", T: "h" },
    behind(p, { h, accent, step }) {
      // Pontas da faixa ao vento
      const wave = [0, 1, 0, -1][step];
      p.line(6, 9 + h, 1, 11 + h + wave, accent, 2).line(6, 10 + h, 2, 16 + h - wave, accent, 2);
    },
    wear(p, { body, h, accent }) {
      // Só os olhos de fora
      p.rect(7, 11 + h, 21, 15 + h, "d", 1).rect(13, 11 + h, 15, 14 + h, "d");
      eyes(p, h, "K", "K");
      p.rect(8, 16 + h, 20, 16 + h, "B");
      p.rect(6, 8 + h, 21, 10 + h, accent).rect(11, 8 + h, 16, 10 + h, "l").px(13, 9 + h, "s").px(14, 9 + h, "s");
      // Quimono cruzado e faixa
      p.line(9, 22 + body, 15, 28 + body, "Y").line(18, 22 + body, 14, 26 + body, "Y");
      p.rect(7, 28 + body, 20, 29 + body, accent).rect(9, 30 + body, 10, 32 + body, accent);
    },
  },

  zombie: {
    accent: "i",
    fur: { d: "g", b: "F", S: "G", T: "F" },
    wear(p, { body, h, accent }) {
      // Cérebro à mostra
      cap(p, 8, 4 + h, 19, 14 + h, 8 + h, "R");
      p.line(13, 4 + h, 14, 8 + h, "i").px(10, 6 + h, "i").px(11, 7 + h, "i").px(17, 6 + h, "i").px(16, 7 + h, "i");
      p.rect(8, 9 + h, 19, 9 + h, "F");
      // Um olho saltado, o outro fundo, e a boca costurada
      p.ell(8, 10 + h, 13, 15 + h, "c").rect(11, 12 + h, 12, 13 + h, "r");
      p.rect(16, 11 + h, 19, 14 + h, "k").px(18, 12 + h, "y");
      [11, 13, 15, 17].forEach((x) => p.rect(x, 18 + h, x, 20 + h, "F"));
      // Costelas no rasgo e gravata em trapos
      p.rect(11, 26 + body, 17, 31 + body, "m", 1);
      [26, 28, 30].forEach((y) => p.rect(11, y + body, 17, y + body, "c"));
      p.rect(14, 26 + body, 14, 31 + body, "c");
      p.rect(10, 23 + h, 12, 25 + h, accent).rect(15, 23 + h, 17, 24 + h, accent).px(16, 26 + h, accent);
    },
  },

  robot: {
    accent: "t",
    fur: { d: "s", b: "h", S: "l", T: "h", w: "k", B: "t", C: "y" },
    wear(p, { body, h, accent, step }) {
      // Antena com luz
      p.rect(13, 4 + h, 14, 7 + h, "h").ell(12, 1 + h, 15, 4 + h, accent).px(13, 2 + h, "w");
      p.rect(9, 8 + h, 18, 8 + h, "h");
      // Parafusos nas orelhas e grade na boca
      p.rect(4, 9 + h, 6, 10 + h, "k").rect(21, 9 + h, 23, 10 + h, "k");
      p.rect(10, 18 + h, 18, 21 + h, "k", 1);
      [11, 13, 15, 17].forEach((x) => p.rect(x, 19 + h, x, 20 + h, "l"));
      // Painel com luzes e emendas
      p.rect(9, 24 + body, 18, 30 + body, "u", 1);
      ["t", "y", "G"].forEach((c, i) => p.rect(10 + i * 3, 25 + body, 11 + i * 3, 26 + body, (i + step) % 3 === 0 ? "w" : c));
      p.rect(10, 28 + body, 17, 28 + body, accent === "k" ? "Y" : accent);
      p.rect(7, 32 + body, 20, 32 + body, "k").rect(7, 22 + body, 20, 22 + body, "k");
    },
  },

  astronaut: {
    accent: "o",
    behind(p, { body }) {
      // Mochila de oxigênio
      p.rect(2, 20 + body, 8, 31 + body, "h", 1).rect(3, 21 + body, 4, 30 + body, "s");
    },
    wear(p, { body, h, accent }) {
      dress(p, body, { d: "w", b: "l", S: "w", T: "l" });
      p.rect(7, 28 + body, 20, 28 + body, "s");
      p.rect(10, 24 + body, 17, 27 + body, "h", 1).px(12, 25 + body, "t").px(14, 25 + body, "y").px(16, 25 + body, "G").rect(11, 26 + body, 16, 26 + body, "C");
      p.rect(3, 24 + body, 6, 25 + body, accent).rect(21, 24 + body, 24, 25 + body, accent);
      // Capacete de vidro: só a borda e os reflexos
      const inside = (x, y, grow) => ((x - 13.5) / (12 + grow)) ** 2 + ((y - h - 13) / (10.5 + grow)) ** 2 <= 1;
      for (let y = 1; y < 26; y++) {
        for (let x = 0; x < p.width; x++) {
          if (inside(x, y, 0) && !inside(x, y, -1.3)) p.px(x, y, y - h > 20 ? "s" : "l");
          else if (!inside(x, y, 0) && y < 21 + body) p.px(x, y, null);
          else if (inside(x, y, 0) && p.get(x, y) === null) p.px(x, y, "N");
        }
      }
      p.line(19, 5 + h, 22, 8 + h, "w").px(23, 10 + h, "w").line(6, 7 + h, 8, 5 + h, "C");
      p.rect(7, 22 + h, 20, 23 + h, accent);
    },
  },

  king: {
    accent: "r",
    behind(p, { body, accent, step }) {
      // Capa
      const swing = [0, 1, 0, -1][step];
      p.poly([[3, 21 + body], [25, 21 + body], [27 + swing, 35], [1 + swing, 35]], accent);
      p.rect(1 + swing, 33, 26 + swing, 34, "w");
      [3, 8, 13, 18, 23].forEach((x) => p.px(x + swing, 33, "k"));
    },
    wear(p, { body, h }) {
      // Gola de arminho com medalha
      p.rect(5, 21 + body, 22, 23 + body, "w", 1);
      [7, 11, 16, 20].forEach((x, i) => p.px(x, 21 + body + (i % 2), "k"));
      p.ell(12, 24 + body, 15, 27 + body, "y").px(13, 25 + body, "o");
      // Coroa
      p.rect(8, 6 + h, 19, 8 + h, "y").rect(8, 8 + h, 19, 8 + h, "a");
      [[8, 9], [13, 14], [18, 19]].forEach(([a, b]) => p.rect(a, 2 + h, b, 5 + h, "y"));
      [[10, 4], [12, 4], [15, 4], [17, 4]].forEach(([x, y]) => p.rect(x, y + h, x, 5 + h, "y"));
      p.px(8, 2 + h, "c").px(13, 2 + h, "c").px(18, 2 + h, "c");
      p.rect(9, 7 + h, 10, 7 + h, "t").rect(13, 7 + h, 14, 7 + h, "Y").rect(17, 7 + h, 18, 7 + h, "G");
    },
  },

  shadow: {
    accent: "k",
    // Contorno roxo, para não sumir no piso escuro
    outline: "v",
    fur: { d: "u", b: "n", S: "p", T: "p", w: "w", B: "w", C: "w" },
    wear(p, { h, accent }) {
      bowTie(p, h, "v", "R");
      topHat(p, h, accent);
      // Sorriso aceso
      p.rect(10, 18 + h, 18, 20 + h, "k", 1);
      [11, 13, 15, 17].forEach((x) => p.rect(x, 18 + h, x, 19 + h, "w"));
    },
  },

  golden: {
    // Cartola e gravata pretas, como o Freddy dourado do menu
    accent: "k",
    fur: { d: "A", b: "O", S: "L", T: "L", w: "k", B: "k", C: "w" },
    wear(p, { h, accent, frame }) {
      bowTie(p, h, accent, "w");
      topHat(p, h, accent);
      // Brilhos em volta
      const spots = [[2, 4], [25, 6], [1, 18], [26, 19], [24, 2], [3, 14]];
      [spots[frame], spots[(frame + 3) % 6]].forEach(([x, y]) => p.px(x, y, "w"));
    },
  },
};

const TRAY_COLORS = { raw: ["P", "c", "t"], cooked: ["T", "y", "r"], burnt: ["K", "p", "k"] };

function freddy(look, frame, accent, tray) {
  const carrying = tray !== "none";
  const walking = frame >= 2;
  const step = walking ? frame - 2 : 0;
  const lift = walking ? [[0, 0], [2, 0], [0, 0], [0, 2]][step] : [0, 0];
  const h = walking ? -(step % 2) : frame;
  const body = walking ? h : 0;
  const pose = { body, h, step, frame, accent, carrying };

  const bear = new Pix(FREDDY.width, FREDDY.height);

  // Pernas
  [[8, 0], [15, 1]].forEach(([x, i]) => {
    bear.rect(x, 30 + body, x + 4, 34 - lift[i], "b");
    bear.rect(x - 1, 34 - lift[i], x + 5, 36 - lift[i], "d", 1);
  });

  // Tronco
  bear.rect(7, 21 + body, 20, 32 + body, "d", 2);
  bear.ell(9, 23 + body, 18, 32 + body, "S");
  bear.shade(7, 28 + body, 20, 32 + body, "T", 0.5, ["S"]);
  bear.shade(7, 21 + body, 9, 32 + body, "b", 0.4, ["d"]);

  // Braços: balançam andando, seguram a bandeja quando carrega alguma coisa
  mirrored(bear, (fx) => {
    const right = fx(0) !== 0;
    const [a, b] = span(fx, 3, 6);
    if (carrying) {
      bear.rect(a, 22 + body, b, 27 + body, "d", 1);
      return;
    }
    const swing = walking ? [0, 1, 0, -1][step] * (right ? -1 : 1) : 0;
    bear.rect(a, 22 + body + swing, b, 29 + body + swing, "d", 1);
    bear.rect(a, 28 + body + swing, b, 30 + body + swing, "T", 1);
  });

  // Orelhas e cabeça
  mirrored(bear, (fx) => {
    const [a, b] = span(fx, 3, 8);
    bear.ell(a, 7 + h, b, 12 + h, "d");
    const [c, d] = span(fx, 5, 6);
    bear.rect(c, 9 + h, d, 10 + h, "S");
  });
  bear.ell(5, 7 + h, 22, 22 + h, "d");
  bear.shade(5, 17 + h, 22, 22 + h, "b", 0.5, ["d"]);
  bear.shade(8, 8 + h, 14, 11 + h, "T", 0.4, ["d"]);

  // Focinho
  bear.ell(9, 15 + h, 19, 22 + h, "S");
  bear.rect(12, 15 + h, 16, 16 + h, "k").px(13, 15 + h, "s");
  bear.rect(13, 17 + h, 14, 18 + h, "b");
  bear.rect(11, 19 + h, 17, 19 + h, "b");

  // Olhos (deslocados para a direita: é para lá que ele olha)
  eyes(bear, h);
  [9, 16].forEach((x) => bear.rect(x - 1, 10 + h, x + 3, 10 + h, "b"));

  const p = new Pix(FREDDY.width, FREDDY.height);
  look.behind?.(p, pose);
  p.stamp(look.fur ? bear.recolor(look.fur) : bear, 0, 0);
  look.wear(p, pose);

  if (carrying) {
    const [crust, top, dots] = TRAY_COLORS[tray];
    p.ell(4, 23 + body, 23, 30 + body, "k").ell(5, 24 + body, 22, 29 + body, crust);
    p.ell(7, 24 + body, 20, 28 + body, top);
    [[9, 25], [13, 26], [17, 25]].forEach(([x, dy]) => p.rect(x, dy + body, x + 1, dy + body, dots));
    p.rect(2, 29 + body, 25, 31 + body, "k", 1).rect(3, 30 + body, 24, 30 + body, "l");
    const paw = look.fur?.T ?? "T";
    p.rect(3, 28 + body, 5, 30 + body, paw).rect(22, 28 + body, 24, 30 + body, paw);
  }

  return p.outlined(look.outline ?? "k");
}

// ---------- Sprites ----------
export const TRAYS = ["none", "raw", "cooked", "burnt"];
export const FRAMES = FREDDY.idle + FREDDY.walk;

// Cada combinação de skin e cor é desenhada na primeira vez que aparece.
// hat: -1 é a cor da própria skin (solo); de 0 em diante, a cor de cada jogador.
const ready = new Set();
export function freddySprite(skin, hat) {
  const name = `freddy-${skin}-${hat}`;
  if (!ready.has(name)) {
    ready.add(name);
    const look = LOOKS[skin] ?? LOOKS.classic;
    const accent = hat < 0 ? look.accent : PALETTE[PLAYER_COLORS[hat]][0];
    load(name, TRAYS.flatMap((tray) => range(FRAMES).map((f) => freddy(look, f, accent, tray))));
  }
  return name;
}
freddySprite("classic", -1);
