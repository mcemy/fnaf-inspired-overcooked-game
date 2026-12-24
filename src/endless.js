import { OVEN_COOK_TIME, OVEN_BURN_TIME, stationLayout } from "./config.js";

// ==================== MODO INFINITO ====================
// Cada nível é sorteado: duração, cardápio, lugar das estações, animatrônicos e
// surpresas. Quanto mais longe, mais difícil. Perdeu, acabou a partida.
const pick = (list) => list[Math.floor(Math.random() * list.length)];
const between = (min, max) => min + Math.floor(Math.random() * (max - min + 1));

function shuffled(list) {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = between(0, i);
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

// Cada fileira embaralha entre os próprios lugares: os ingredientes continuam
// em cima, e fornos, entrega e lixo embaixo
function shuffledKitchen(tier) {
  const stations = stationLayout(1, tier);
  return [110, 310].flatMap((rowY) => {
    const row = stations.filter((s) => s.y === rowY);
    const places = shuffled(row.map((s) => s.x));
    return row.map((s, i) => ({ ...s, x: places[i] }));
  });
}

// from: a partir de qual nível a surpresa pode aparecer
const TWISTS = [
  {
    from: 2,
    text: "{players} HORA DO RUSH: mais pedidos!",
    apply: (cfg) => {
      cfg.spawnInterval *= 0.7;
      cfg.maxOrders = Math.min(5, cfg.maxOrders + 1);
    },
  },
  {
    from: 2,
    text: "{fire} FORNO TURBINADO: assa e queima mais rápido!",
    apply: (cfg) => {
      cfg.cookTime = 3.5;
      cfg.burnTime = 5;
    },
  },
  {
    from: 2,
    text: "{ticket} DIA DE GORJETA: pizzas valem 50% a mais!",
    apply: (cfg) => {
      cfg.pointsFactor = 1.5;
    },
  },
  {
    from: 3,
    text: "{anger} A TAYLOR ACORDOU BRAVA!",
    apply: (cfg) => {
      cfg.rage = 0.5;
    },
  },
  {
    from: 3,
    text: "{bolt} AS LUZES VÃO APAGAR: CUIDADO COM O GANCHO!",
    apply: (cfg) => {
      cfg.blackout = { first: 10, every: [14, 22], duration: 6 };
      cfg.animatronics.push({ type: "gancho" });
    },
  },
];

// Quem pode aparecer além da Taylor (no máximo dois iguais, e um Riff só)
const CAST = [
  { type: "caixinha" },
  { type: "riff" },
  { type: "turbo" },
  { type: "caixinha", x: 90, delay: 3 },
  { type: "turbo", delay: 4 },
];

export function endlessSettings(round) {
  // Tamanho do cardápio, de 1 a 5, como os níveis normais
  const tier = Math.min(5, Math.ceil(round / 2) + between(0, 1));
  const maxTime = pick([90, 105, 120, 135, 150]);
  const perMinute = Math.min(3.2, 2.4 + round * 0.05);
  const goal = Math.round((maxTime / 60) * perMinute);
  const crowd = Math.min(CAST.length - 1, Math.floor(round / 3) + between(0, 1));

  const cfg = {
    tier,
    maxTime,
    orderTimeFactor: Math.max(0.65, 1 - round * 0.03),
    maxOrders: Math.min(5, 3 + Math.floor(round / 5)),
    spawnInterval: Math.max(5.5, 9 - round * 0.3),
    thresholds: [goal, goal + 2, goal + 4],
    animatronics: [
      { type: "taylor", speed: Math.min(130, 70 + round * 5) },
      ...shuffled(CAST).slice(0, crowd),
    ],
    cookTime: OVEN_COOK_TIME,
    burnTime: OVEN_BURN_TIME,
    pointsFactor: 1,
    rage: 0,
    blackout: null,
    stations: shuffledKitchen(tier),
  };

  const twists = shuffled(TWISTS.filter((twist) => round >= twist.from));
  const count = round >= 6 ? 2 : 1;
  cfg.intro = twists.slice(0, count).map(({ text, apply }) => {
    apply(cfg);
    return text;
  });
  return cfg;
}
