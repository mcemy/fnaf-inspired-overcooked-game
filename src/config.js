import { ICON } from "./icons.js";

// ==================== CONFIG ====================
export const GAME_WIDTH = 1000;
export const GAME_HEIGHT = 500;
export const HUD_HEIGHT = 44;
export const KITCHEN_RIGHT = 785;
// Receitas entregues para 1, 2 e 3 estrelas no nível 1 (jogando sozinho)
export const STAR_THRESHOLDS = [10, 13, 16];
export const OVEN_COOK_TIME = 5;
export const OVEN_BURN_TIME = 8;
export const INTERACT_RANGE = 100;
export const PLAYER_SPEED = 280;
export const STATION_SIZE = 84;
// Esbarrar num animatrônico tira pontos. Esbarrar de novo antes de passar
// HIT_STREAK_WINDOW segundos tira mais, até HIT_PENALTY_MAX.
export const HIT_PENALTY = 30;
export const HIT_PENALTY_MAX = 90;
export const HIT_STREAK_WINDOW = 10;
// Encostar no Riff (ou no som dele) tira sempre o mesmo tanto
export const RIFF_PENALTY = 10;

// Online: até 8 no computador; se alguém estiver no celular, a sala vai até 2
export const MAX_PLAYERS = 8;
export const MAX_PLAYERS_MOBILE = 2;

// "Conta" estilo fliperama: até 4 letras/números
export const NAME_LENGTH = 4;
export const NAME_CHARS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";

// Tempo dos pedidos = tempo da receita * orderTimeFactor.
// A cada nível: turno mais longo, metas maiores, pizzas novas e mais animatrônicos.
// stars: receitas entregues para 1, 2 e 3 estrelas (jogando sozinho).
// blackout: as luzes apagam de tempos em tempos (segundos), e o Gancho sai para caçar.
export const LEVELS = [
  {
    maxTime: 180,
    orderTimeFactor: 1,
    maxOrders: 3,
    spawnInterval: 10,
    stars: [10, 13, 16],
    animatronics: [{ type: "taylor", speed: 70 }],
  },
  {
    maxTime: 210,
    orderTimeFactor: 0.9,
    maxOrders: 3,
    spawnInterval: 9,
    stars: [12, 15, 18],
    animatronics: [{ type: "taylor", speed: 85 }, { type: "caixinha" }, { type: "riff" }],
  },
  {
    maxTime: 240,
    orderTimeFactor: 0.8,
    maxOrders: 4,
    spawnInterval: 8,
    stars: [14, 17, 20],
    animatronics: [
      { type: "taylor", speed: 100 },
      { type: "caixinha" },
      { type: "turbo" },
      { type: "riff" },
    ],
  },
  {
    maxTime: 270,
    orderTimeFactor: 0.75,
    maxOrders: 4,
    spawnInterval: 7,
    stars: [13, 16, 19],
    intro: "{bolt} AS LUZES VÃO APAGAR: CUIDADO COM O GANCHO!",
    blackout: { first: 12, every: [18, 26], duration: 5 },
    animatronics: [
      { type: "taylor", speed: 110 },
      { type: "caixinha" },
      { type: "turbo" },
      { type: "riff" },
      { type: "gancho" },
    ],
  },
  {
    maxTime: 300,
    orderTimeFactor: 0.7,
    maxOrders: 5,
    spawnInterval: 6,
    stars: [12, 15, 18],
    intro: "{moon} NOITE FINAL: TODO MUNDO ACORDOU!",
    blackout: { first: 10, every: [14, 20], duration: 6 },
    animatronics: [
      { type: "taylor", speed: 120 },
      { type: "caixinha" },
      { type: "caixinha", x: 90, delay: 3 },
      { type: "turbo" },
      { type: "turbo", delay: 4 },
      { type: "riff" },
      { type: "gancho" },
    ],
  },
];

// Com mais gente na cozinha: mais pedidos ao mesmo tempo, pedidos chegando
// mais rápido e metas de estrela maiores.
// Devolve o mesmo formato que endlessSettings (src/endless.js):
// tier: tamanho do cardápio (1 a 5) · cookTime e burnTime: tempos do forno
// pointsFactor: quanto as pizzas valem · rage: braveza extra da Taylor
export function levelSettings(level, playerCount) {
  const base = LEVELS[level - 1];
  const extra = Math.max(0, playerCount - 1);
  return {
    ...base,
    tier: level,
    cookTime: OVEN_COOK_TIME,
    burnTime: OVEN_BURN_TIME,
    pointsFactor: 1,
    rage: 0,
    intro: base.intro ? [base.intro] : [],
    stations: stationLayout(playerCount, level),
    maxOrders: base.maxOrders + Math.floor(extra / 2),
    spawnInterval: base.spawnInterval / (1 + 0.3 * extra),
    thresholds: base.stars.map((n) => Math.round(n * (1 + 0.4 * extra))),
  };
}

export const INGREDIENT_ICONS = {
  dough: ICON.dough,
  sauce: ICON.sauce,
  cheese: ICON.cheese,
  pepperoni: ICON.pepperoni,
  mushroom: ICON.mushroom,
  corn: ICON.corn,
  pepper: ICON.pepper,
};

// from: a partir de qual nível a pizza aparece nos pedidos
export const RECIPES = [
  {
    name: "Margherita",
    ingredients: ["dough", "sauce", "cheese"],
    time: 45,
    points: 100,
    from: 1,
  },
  {
    name: "Queijo Duplo",
    ingredients: ["dough", "sauce", "cheese", "cheese"],
    time: 45,
    points: 140,
    from: 1,
  },
  {
    name: "Bacon",
    ingredients: ["dough", "sauce", "cheese", "pepperoni"],
    time: 50,
    points: 150,
    from: 1,
  },
  {
    name: "Cogumelo",
    ingredients: ["dough", "sauce", "cheese", "mushroom"],
    time: 50,
    points: 150,
    from: 2,
  },
  {
    name: "Milho",
    ingredients: ["dough", "sauce", "cheese", "corn"],
    time: 50,
    points: 150,
    from: 2,
  },
  {
    name: "Supreme",
    ingredients: ["dough", "sauce", "cheese", "pepperoni", "mushroom"],
    time: 60,
    points: 200,
    from: 3,
  },
  {
    name: "Branca",
    ingredients: ["dough", "cheese", "mushroom", "corn"],
    time: 55,
    points: 180,
    from: 3,
  },
  {
    name: "Apimentada",
    ingredients: ["dough", "sauce", "cheese", "pepperoni", "pepper"],
    time: 60,
    points: 210,
    from: 4,
  },
  {
    name: "Bacon Duplo",
    ingredients: ["dough", "sauce", "cheese", "pepperoni", "pepperoni"],
    time: 55,
    points: 190,
    from: 4,
  },
  {
    name: "Especial da Casa",
    ingredients: [
      "dough",
      "sauce",
      "cheese",
      "cheese",
      "pepperoni",
      "mushroom",
      "corn",
      "pepper",
    ],
    time: 80,
    points: 320,
    from: 5,
  },
  {
    name: "Diabólica",
    ingredients: ["dough", "sauce", "pepper", "pepper", "pepperoni"],
    time: 60,
    points: 240,
    from: 5,
  },
];

// from: a partir de qual nível a estação aparece na cozinha
const STATIONS = [
  { x: 75, y: 110, type: "dough", name: "Massa" },
  { x: 210, y: 110, type: "sauce", name: "Molho" },
  { x: 345, y: 110, type: "cheese", name: "Queijo" },
  { x: 480, y: 110, type: "pepperoni", name: "Bacon" },
  { x: 615, y: 110, type: "mushroom", name: "Cogumelo" },
  { x: 75, y: 310, type: "oven", name: "Forno 1" },
  { x: 210, y: 310, type: "oven", name: "Forno 2" },
  { x: 480, y: 310, type: "delivery", name: "Entrega" },
  { x: 615, y: 310, type: "trash", name: "Lixo" },
  { x: 740, y: 110, type: "corn", name: "Milho", from: 2 },
  { x: 740, y: 310, type: "pepper", name: "Pimenta", from: 4 },
];

// Mesma ordem em todos os aparelhos (o online troca estações pelo índice).
// A partir de 3 jogadores entra um terceiro forno no espaço vazio.
export function stationLayout(playerCount, level = 1) {
  const list = STATIONS.filter((s) => (s.from ?? 1) <= level);
  if (playerCount >= 3) {
    list.push({ x: 345, y: 310, type: "oven", name: "Forno 3" });
  }
  return list;
}

// Cor de cada jogador online (cartola, nome e círculo no chão), da src/palette.js
export const PLAYER_COLORS = [
  "orange",
  "sky",
  "lime",
  "pink",
  "yellow",
  "purple",
  "cyan",
  "tomato",
];
