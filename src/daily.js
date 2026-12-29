import { k } from "./engine.js";
import { LEVELS, levelSettings } from "./config.js";

// ==================== DESAFIO DO DIA ====================
// Um turno igual para todo mundo: a data (em UTC, a mesma no mundo todo) sorteia um
// nível de 3 a 10 e uma regra da hora extra (src/overtime.js). Tem ranking próprio,
// que recomeça todo dia (modo "daily" em api/ranking.js). Dá para tentar de novo: a
// linha do aparelho só sobe se a pontuação subir.

// A regra do dia vem pronta dos níveis 11 a 14, onde ela já foi testada
const TWISTS = [
  { key: "skates", from: 11, name: "patins" },
  { key: "promo", from: 12, name: "promoção" },
  { key: "swap", from: 13, name: "cozinha maluca" },
  { key: "dizzy", from: 14, name: "tontura" },
];

export const todayKey = (date = new Date()) => date.toISOString().slice(0, 10);

// Sorteio que só depende do texto: o mesmo dia dá o mesmo desafio em todo aparelho
function seeded(text) {
  let h = 2166136261;
  for (const c of text) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    return ((h ^= h >>> 16) >>> 0) / 4294967296;
  };
}

export function dailyChallenge(day = todayKey()) {
  const random = seeded(`fnaf-pizza:${day}`);
  const level = 3 + Math.floor(random() * 8);
  const twist = TWISTS[Math.floor(random() * TWISTS.length)];
  return { day, level, twist };
}

// A configuração do turno: o nível base, sozinho, com a regra do dia
export function dailySettings(day) {
  const { level, twist } = dailyChallenge(day);
  return { ...levelSettings(level, 1), [twist.key]: LEVELS[twist.from - 1][twist.key] };
}

// Cada aparelho tem uma linha por dia no ranking
export function dailyRunId(day) {
  let device = k.getData("dailyId", "") || "";
  if (!device) {
    device = Math.random().toString(36).slice(2, 10);
    k.setData("dailyId", device);
  }
  return `daily-${day}-${device}`;
}

// Começa o desafio de hoje
export function playDaily() {
  const { day, level } = dailyChallenge();
  k.go("game", { level, daily: day, runId: dailyRunId(day) });
}
