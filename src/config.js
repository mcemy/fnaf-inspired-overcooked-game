import { ICON } from "./icons.js";

// ==================== CONFIG ====================
export const GAME_WIDTH = 1000;
export const GAME_HEIGHT = 500;
export const HUD_HEIGHT = 44;
export const KITCHEN_RIGHT = 785;
// Receitas entregues para 1, 2 e 3 estrelas no nível 1 (jogando sozinho)
export const STAR_THRESHOLDS = [7, 13, 16];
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
// Na mesma tela, cada um com um controle (o teclado vale como um deles)
export const MAX_LOCAL = 4;

// "Conta" estilo fliperama: até 4 letras/números
export const NAME_LENGTH = 4;
export const NAME_CHARS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";

// Tempo dos pedidos = tempo da receita * orderTimeFactor.
// Do 1 ao 5, cada nível apresenta um animatrônico. Do 6 ao 9 eles se revezam, no máximo
// três por vez, e só no 10 vem todo mundo junto.
// stars: receitas entregues para 1, 2 e 3 estrelas (jogando sozinho). A primeira é fácil
// de propósito: é ela que abre o próximo nível.
// blackout: as luzes apagam de tempos em tempos (segundos), e o Gancho sai para caçar.
// Do 6 em diante cada nível também tem um tema: cookTime e burnTime mudam o forno,
// shift troca as estações de lugar e rage deixa a Taylor mais brava.
// host: quem aparece no cartão do nível, na tela de escolher.
export const LEVELS = [
  {
    maxTime: 180,
    orderTimeFactor: 1,
    maxOrders: 3,
    spawnInterval: 10,
    stars: [7, 13, 16],
    animatronics: [{ type: "taylor", speed: 70 }],
    host: "taylor",
  },
  {
    maxTime: 210,
    orderTimeFactor: 0.9,
    maxOrders: 3,
    spawnInterval: 9,
    stars: [8, 15, 18],
    intro: ["{box} CAIXINHA: tranca as estações e dá susto!"],
    animatronics: [
      { type: "taylor", speed: 80 },
      { type: "caixinha" },
    ],
    host: "caixinha",
  },
  {
    maxTime: 240,
    orderTimeFactor: 0.8,
    maxOrders: 4,
    spawnInterval: 8,
    stars: [9, 17, 20],
    intro: ["{note} RIFF: o som da guitarra não deixa passar!"],
    animatronics: [
      { type: "taylor", speed: 90 },
      { type: "caixinha" },
      { type: "riff" },
    ],
    host: "riff",
  },
  {
    maxTime: 270,
    orderTimeFactor: 0.75,
    maxOrders: 4,
    spawnInterval: 7,
    stars: [10, 16, 19],
    intro: ["{warn} TURBO: saia da frente quando a faixa piscar!"],
    animatronics: [
      { type: "taylor", speed: 100 },
      { type: "riff" },
      { type: "turbo" },
    ],
    host: "turbo",
  },
  {
    maxTime: 300,
    orderTimeFactor: 0.7,
    maxOrders: 5,
    spawnInterval: 6,
    stars: [9, 15, 18],
    intro: ["{bolt} AS LUZES VÃO APAGAR: CUIDADO COM O GANCHO!"],
    blackout: { first: 12, every: [18, 26], duration: 5 },
    animatronics: [
      { type: "taylor", speed: 100 },
      { type: "caixinha" },
      { type: "gancho" },
    ],
    host: "gancho",
  },
  {
    maxTime: 240,
    orderTimeFactor: 0.75,
    maxOrders: 5,
    spawnInterval: 5,
    stars: [10, 16, 19],
    intro: ["{players} HORA DO RUSH: mais pedidos!"],
    animatronics: [
      { type: "taylor", speed: 110 },
      { type: "riff" },
    ],
    host: "riff",
  },
  {
    maxTime: 240,
    orderTimeFactor: 0.75,
    maxOrders: 4,
    spawnInterval: 6,
    stars: [11, 17, 20],
    intro: ["{fire} FORNO TURBINADO: assa e queima mais rápido!"],
    cookTime: 3,
    burnTime: 4.5,
    animatronics: [
      { type: "caixinha" },
      { type: "turbo" },
      { type: "riff" },
    ],
    host: "turbo",
  },
  {
    maxTime: 240,
    orderTimeFactor: 0.75,
    maxOrders: 4,
    spawnInterval: 6,
    stars: [10, 16, 19],
    intro: ["{warn} TROCARAM A COZINHA DE LUGAR!"],
    shift: 2,
    blackout: { first: 12, every: [16, 22], duration: 6 },
    animatronics: [
      { type: "turbo" },
      { type: "gancho" },
    ],
    host: "gancho",
  },
  {
    maxTime: 270,
    orderTimeFactor: 0.7,
    maxOrders: 5,
    spawnInterval: 6,
    stars: [9, 15, 18],
    intro: ["{anger} A TAYLOR TROUXE A IRMÃ: SÃO DUAS!"],
    rage: 0.2,
    animatronics: [
      { type: "taylor", speed: 105 },
      { type: "taylor", speed: 125, x: 60, y: 395 },
      { type: "caixinha" },
    ],
    host: "taylor",
  },
  {
    maxTime: 300,
    orderTimeFactor: 0.7,
    maxOrders: 5,
    spawnInterval: 6,
    stars: [8, 13, 16],
    intro: ["{moon} NOITE FINAL: TODO MUNDO ACORDOU!"],
    shift: 3,
    rage: 0.2,
    blackout: { first: 10, every: [14, 20], duration: 6 },
    animatronics: [
      { type: "taylor", speed: 120 },
      { type: "caixinha" },
      { type: "turbo" },
      { type: "riff" },
      { type: "gancho" },
    ],
    host: "freddy",
  },
  // ---------- Hora extra (src/overtime.js) ----------
  // Os efeitos do modo infinito, mas presos no relógio do nível: todo aparelho vê a
  // mesma coisa na mesma hora, no online e na mesma tela.
  // skates: velocidade de quem anda · promo: a cada quantos segundos o sabor da
  // promoção muda · swap: a cada quantos segundos a cozinha troca de lugar ·
  // dizzy: quando os controles invertem (primeira vez, a cada quanto, quanto dura)
  {
    name: "PATINS",
    maxTime: 240,
    orderTimeFactor: 0.7,
    maxOrders: 5,
    spawnInterval: 5,
    stars: [10, 17, 21],
    intro: ["{shoe} PATINS: todo mundo anda bem mais rápido!"],
    skates: 1.45,
    animatronics: [
      { type: "taylor", speed: 120 },
      { type: "turbo" },
      { type: "riff" },
    ],
    host: "freddy",
  },
  {
    name: "PROMOÇÃO",
    maxTime: 270,
    orderTimeFactor: 0.75,
    maxOrders: 5,
    spawnInterval: 5,
    stars: [9, 15, 19],
    intro: ["{clipboard} PROMOÇÃO: só querem um sabor, e ele vai mudando!"],
    promo: 30,
    animatronics: [
      { type: "taylor", speed: 110 },
      { type: "caixinha" },
      { type: "gancho" },
    ],
    host: "freddy",
  },
  {
    name: "COZINHA\nMALUCA",
    maxTime: 270,
    orderTimeFactor: 0.75,
    maxOrders: 4,
    spawnInterval: 6,
    stars: [9, 15, 18],
    intro: ["{warn} COZINHA MALUCA: as estações trocam de lugar!"],
    swap: 40,
    animatronics: [
      { type: "taylor", speed: 110 },
      { type: "caixinha" },
      { type: "turbo" },
    ],
    host: "freddy",
  },
  {
    name: "TONTURA",
    maxTime: 270,
    orderTimeFactor: 0.75,
    maxOrders: 4,
    spawnInterval: 6,
    stars: [9, 15, 18],
    intro: ["{stun} TONTURA: de vez em quando, os controles invertem!"],
    dizzy: { first: 25, every: 35, time: 8 },
    animatronics: [
      { type: "taylor", speed: 110 },
      { type: "riff" },
      { type: "gancho" },
    ],
    host: "freddy",
  },
  {
    name: "TURNO\nDOBRADO",
    maxTime: 300,
    orderTimeFactor: 0.7,
    maxOrders: 5,
    spawnInterval: 6,
    stars: [8, 13, 16],
    intro: ["{moon} TURNO DOBRADO: tudo isso junto!"],
    skates: 1.3,
    promo: 40,
    swap: 55,
    dizzy: { first: 35, every: 45, time: 6 },
    rage: 0.2,
    blackout: { first: 14, every: [18, 26], duration: 5 },
    animatronics: [
      { type: "taylor", speed: 120 },
      { type: "caixinha" },
      { type: "turbo" },
      { type: "riff" },
      { type: "gancho" },
    ],
    host: "freddy",
  },
];

// O primeiro final: depois dele vem a hora extra (níveis 11 a 15)
export const FINALE = 10;

// Com mais gente na cozinha: mais pedidos ao mesmo tempo, pedidos chegando
// mais rápido e metas de estrela maiores.
// Devolve o mesmo formato que endlessSettings (src/endless.js) e nightmareSettings:
// tier: tamanho do cardápio · cookTime e burnTime: tempos do forno
// pointsFactor: quanto as pizzas valem · rage: braveza extra da Taylor
export function levelSettings(level, playerCount) {
  const base = LEVELS[level - 1];
  const extra = Math.max(0, playerCount - 1);
  return {
    cookTime: OVEN_COOK_TIME,
    burnTime: OVEN_BURN_TIME,
    pointsFactor: 1,
    rage: 0,
    intro: [],
    ...base,
    tier: level,
    stations: rearrange(stationLayout(playerCount, level), (places) => [
      ...places.slice(base.shift ?? 0),
      ...places.slice(0, base.shift ?? 0),
    ]),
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
// O cliente "???" (segredo): às vezes, a partir do nível com milho, chega um pedido sem
// nome. É a Nina, e é sempre a mesma pizza de aniversário. Paga muito bem.
// Nos pedidos ele tem o índice -1 (recipeOf).
export const MYSTERY = {
  name: "???",
  ingredients: ["dough", "sauce", "cheese", "cheese", "corn"],
  time: 60,
  points: 500,
  from: 2,
};
export const MYSTERY_CHANCE = 0.05;
export const recipeOf = (index) => (index < 0 ? MYSTERY : RECIPES[index]);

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
  {
    name: "Três Queijos",
    ingredients: ["dough", "sauce", "cheese", "cheese", "cheese"],
    time: 55,
    points: 190,
    from: 6,
  },
  {
    name: "Vegetariana",
    ingredients: ["dough", "sauce", "cheese", "mushroom", "corn", "pepper"],
    time: 65,
    points: 250,
    from: 7,
  },
  {
    name: "Caipira",
    ingredients: ["dough", "cheese", "pepperoni", "corn", "corn"],
    time: 60,
    points: 230,
    from: 8,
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

// Troca as estações de lugar sem misturar as fileiras: os ingredientes continuam em
// cima, e fornos, entrega e lixo embaixo. order recebe os x de uma fileira e devolve
// a nova ordem.
export function rearrange(stations, order) {
  const places = new Map();
  [...new Set(stations.map((s) => s.y))].forEach((y) => {
    const row = stations.filter((s) => s.y === y);
    const xs = order(row.map((s) => s.x));
    row.forEach((s, i) => places.set(s, xs[i]));
  });
  return stations.map((s) => ({ ...s, x: places.get(s) }));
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
