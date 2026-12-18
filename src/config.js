// ==================== CONFIG ====================
export const GAME_WIDTH = 1000;
export const GAME_HEIGHT = 500;
export const HUD_HEIGHT = 44;
export const KITCHEN_RIGHT = 785;
// Receitas entregues necessárias para 1, 2 e 3 estrelas (jogando sozinho)
export const STAR_THRESHOLDS = [2, 4, 6];
export const OVEN_COOK_TIME = 5;
export const OVEN_BURN_TIME = 8;
export const INTERACT_RANGE = 100;
export const PLAYER_SPEED = 280;
export const STATION_SIZE = 85;

// Online: até 8 no computador; se alguém estiver no celular, a sala vai até 2
export const MAX_PLAYERS = 8;
export const MAX_PLAYERS_MOBILE = 2;

// "Conta" estilo fliperama: até 4 letras/números
export const NAME_LENGTH = 4;
export const NAME_CHARS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";

// Tempo dos pedidos = tempo da receita * orderTimeFactor
export const LEVELS = [
  {
    maxTime: 180,
    orderTimeFactor: 1,
    maxOrders: 3,
    spawnInterval: 10,
    animatronics: [{ type: "faxineiro", speed: 70 }],
  },
  {
    maxTime: 150,
    orderTimeFactor: 0.7,
    maxOrders: 3,
    spawnInterval: 8,
    animatronics: [{ type: "faxineiro", speed: 90 }, { type: "caixinha" }],
  },
  {
    maxTime: 120,
    orderTimeFactor: 0.5,
    maxOrders: 4,
    spawnInterval: 6,
    animatronics: [
      { type: "faxineiro", speed: 110 },
      { type: "caixinha" },
      { type: "turbo" },
    ],
  },
];

// Com mais gente na cozinha: mais pedidos ao mesmo tempo, pedidos chegando
// mais rápido e metas de estrela maiores
export function levelSettings(level, playerCount) {
  const base = LEVELS[level - 1];
  const extra = Math.max(0, playerCount - 1);
  return {
    ...base,
    maxOrders: base.maxOrders + Math.floor(extra / 2),
    spawnInterval: base.spawnInterval / (1 + 0.3 * extra),
    thresholds: STAR_THRESHOLDS.map((n) => Math.round(n * (1 + 0.4 * extra))),
  };
}

export const INGREDIENT_ICONS = {
  dough: "🫓",
  sauce: "🍅",
  cheese: "🧀",
  pepperoni: "🥓",
  mushroom: "🍄",
};

export const RECIPES = [
  {
    name: "Margherita",
    ingredients: ["dough", "sauce", "cheese"],
    time: 45,
    points: 100,
  },
  {
    name: "Queijo Duplo",
    ingredients: ["dough", "sauce", "cheese", "cheese"],
    time: 45,
    points: 140,
  },
  {
    name: "Bacon",
    ingredients: ["dough", "sauce", "cheese", "pepperoni"],
    time: 50,
    points: 150,
  },
  {
    name: "Cogumelo",
    ingredients: ["dough", "sauce", "cheese", "mushroom"],
    time: 50,
    points: 150,
  },
  {
    name: "Supreme",
    ingredients: ["dough", "sauce", "cheese", "pepperoni", "mushroom"],
    time: 60,
    points: 200,
  },
];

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
];

// A partir de 3 jogadores entra um terceiro forno no espaço vazio
export function stationLayout(playerCount) {
  if (playerCount < 3) return STATIONS;
  return [...STATIONS, { x: 345, y: 310, type: "oven", name: "Forno 3" }];
}

// Cor de cada jogador online (gravata, cartola, nome e círculo no chão)
export const PLAYER_COLORS = [
  [255, 165, 0],
  [80, 170, 255],
  [90, 205, 90],
  [255, 105, 180],
  [255, 221, 87],
  [190, 120, 255],
  [60, 220, 210],
  [235, 64, 52],
];
