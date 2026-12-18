import { k } from "./engine.js";

// ==================== RANKING (salvo no navegador, estilo fliperama) ====================
// Cada aparelho tem o seu ranking, como uma máquina de fliperama.
const MAX_ENTRIES = 10;

// O getData do Kaplay devolve null (e não o padrão) quando o padrão é vazio
export function getPlayerName() {
  return k.getData("playerName", "") || "";
}

export function setPlayerName(name) {
  k.setData("playerName", name);
}

export function newRunId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
}

export function getRanking() {
  const stored = k.getData("ranking", null);
  if (stored) return { solo: stored.solo ?? [], coop: stored.coop ?? [] };

  // Versões antigas guardavam só o recorde, sem nome
  const ranking = { solo: [], coop: [] };
  const legacy = k.getData("highScore", 0);
  if (legacy > 0) {
    ranking.solo.push({
      runId: "legacy",
      names: ["???"],
      score: legacy,
      stars: null,
      date: 0,
    });
  }
  return ranking;
}

// Uma partida ocupa uma linha só: "tentar de novo" continua a mesma partida
// e só atualiza a linha se a pontuação subir. Devolve a posição (1 a 10) ou null.
export function recordRun({ runId, mode, names, score, stars }) {
  if (score <= 0) return null;

  const ranking = getRanking();
  const list = ranking[mode];
  let entry = list.find((e) => e.runId === runId);

  if (entry) {
    if (score > entry.score) {
      Object.assign(entry, { score, stars, names, date: Date.now() });
    }
  } else {
    entry = { runId, names, score, stars, date: Date.now() };
    list.push(entry);
  }

  list.sort((a, b) => b.score - a.score || a.date - b.date);
  ranking[mode] = list.slice(0, MAX_ENTRIES);
  k.setData("ranking", ranking);

  const position = ranking[mode].indexOf(entry);
  return position === -1 ? null : position + 1;
}

export function bestScore(mode = "solo") {
  return getRanking()[mode][0]?.score ?? 0;
}
