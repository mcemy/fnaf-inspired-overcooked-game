// ==================== PALETA (40 cores) ====================
// Pizzaria dos anos 80 de madrugada. Tudo no jogo usa só estas cores.
// A letra é como a cor aparece nos desenhos em texto (src/icons.js).
export const PALETTE = {
  // neutros arroxeados
  ink: ["k", "#0d0b14"],
  night: ["n", "#171224"],
  dusk: ["u", "#261d3a"],
  plum: ["p", "#3d2f58"],
  haze: ["h", "#5f4f80"],
  steel: ["s", "#8d83aa"],
  silver: ["l", "#bfbace"],
  white: ["w", "#f6f1e6"],
  // quentes
  maroon: ["m", "#3f1420"],
  wine: ["i", "#741d2c"],
  red: ["r", "#c22f35"],
  tomato: ["t", "#ec5540"],
  orange: ["o", "#f5852a"],
  amber: ["a", "#ffb02e"],
  yellow: ["y", "#ffd95a"],
  cream: ["c", "#ffeeb0"],
  // madeira e pelúcia
  bark: ["K", "#2e1a16"],
  brown: ["b", "#5a3220"],
  wood: ["d", "#8a5030"],
  tan: ["T", "#b87a48"],
  sand: ["S", "#dca870"],
  peach: ["P", "#f2cfa0"],
  // verdes
  forest: ["F", "#143c32"],
  green: ["g", "#2a7a48"],
  lime: ["G", "#6cc24a"],
  mint: ["M", "#b4e878"],
  // azuis
  navy: ["N", "#16284e"],
  blue: ["B", "#2a5aa0"],
  sky: ["Y", "#4aa6e0"],
  cyan: ["C", "#9be4f0"],
  // neon
  purple: ["v", "#a05ad0"],
  pink: ["R", "#f07fb0"],
  // só do Riff do pesadelo
  violet: ["V", "#4a1f86"],
  abyss: ["D", "#240e48"],
  // dourados (o Freddy dourado e os olhos no escuro)
  mustard: ["A", "#ba9828"],
  oldgold: ["O", "#80641a"],
  honey: ["L", "#e2c448"],
  // Só do coelho na cadeira: amarelo esverdeado (src/rabbit-art.js)
  moss: ["J", "#6c6b24"],
  olive: ["j", "#a9a638"],
  pear: ["q", "#d6d272"],
  // Tinta de jornal (src/news.js)
  soot: ["E", "#47444d"],
  lead: ["e", "#85818a"],
};

const toRgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));

// letra -> [r, g, b]
export const BY_LETTER = Object.fromEntries(
  Object.values(PALETTE).map(([letter, hex]) => [letter, toRgb(hex)]),
);

// nome -> [r, g, b]
export const RGB = Object.fromEntries(
  Object.entries(PALETTE).map(([name, [, hex]]) => [name, toRgb(hex)]),
);
