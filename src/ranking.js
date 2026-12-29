import { k } from "./engine.js";
import { isApp, siteUrl } from "./platform.js";

// ==================== RANKING ====================
// O de todo mundo fica no servidor (api/ranking.js). Cada aparelho também guarda
// as próprias partidas, para mostrar quando não dá para falar com o servidor.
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
  if (stored) {
    return { solo: stored.solo ?? [], coop: stored.coop ?? [], endless: stored.endless ?? [] };
  }

  // Versões antigas guardavam só o recorde, sem nome
  const ranking = { solo: [], coop: [], endless: [] };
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

// ==================== RANKING GLOBAL ====================
const API = isApp ? siteUrl("/api/ranking") : "/api/ranking";
const TIMEOUT = 6000;
const MAX_PENDING = 20;
const MAX_MINE = 50;

async function request(url, options) {
  const res = await fetch(url, { ...options, signal: AbortSignal.timeout(TIMEOUT) });
  // Sem a função no ar (npm run dev), a resposta é uma página, e não JSON
  const body = await res.json();
  return { ok: res.ok, status: res.status, body };
}

// Partidas deste aparelho que já estão no ranking global: { runId: id público }
const myRuns = () => k.getData("globalRuns", null) ?? {};
const pendingRuns = () => k.getData("globalPending", null) ?? [];

function rememberRun(runId, id) {
  const runs = Object.entries({ ...myRuns(), [runId]: id }).slice(-MAX_MINE);
  k.setData("globalRuns", Object.fromEntries(runs));
}

function enqueue(run) {
  const others = pendingRuns().filter((p) => p.runId !== run.runId);
  k.setData("globalPending", [...others, run].slice(-MAX_PENDING));
}

// Quem já jogava antes do ranking global leva as partidas solo junto
function enqueueOldRuns() {
  if (k.getData("globalMigrated", false)) return;
  k.setData("globalMigrated", true);
  getRanking().solo.forEach(({ runId, names, score, stars }) => {
    const name = names?.[0] ?? "";
    if (/^[A-Z0-9]{1,4}$/.test(name)) enqueue({ mode: "solo", runId, name, score, stars: stars ?? 0 });
  });
}

// Manda o que está na fila. O que falhar por causa da rede fica para a próxima.
async function sendPending() {
  const positions = {};
  for (const run of pendingRuns()) {
    const { ok, status, body } = await request(API, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(run),
    });
    if (!ok && status !== 400) throw new Error(body.error);
    if (ok) {
      rememberRun(run.runId, body.id);
      positions[run.runId] = body.position;
    }
    // Se a pontuação subiu durante o envio, a versão nova continua na fila
    k.setData(
      "globalPending",
      pendingRuns().filter((p) => p.runId !== run.runId || p.score !== run.score),
    );
  }
  return positions;
}

// Um envio de cada vez
let sending = Promise.resolve();
export function syncGlobal() {
  enqueueOldRuns();
  const next = sending.catch(() => {}).then(sendPending);
  sending = next;
  return next;
}

// Registra as linhas de uma partida (uma por jogador deste aparelho) e devolve a melhor
// posição entre elas no mundo, ou null se não deu
export async function submitGlobal(...runs) {
  const valid = runs.filter((run) => run.score > 0 && run.name);
  if (!valid.length) return null;
  valid.forEach(enqueue);
  try {
    const positions = await syncGlobal();
    return best(valid.map(({ runId }) => positions[runId]));
  } catch {
    return null;
  }
}

// A melhor de várias posições (null: fora do ranking)
export function best(positions) {
  const placed = positions.filter(Boolean);
  return placed.length ? Math.min(...placed) : null;
}

// Os 10 melhores do mundo: [{ id, name, score, stars, mine }]
// day: o dia do desafio (src/daily.js), só no modo "daily"
export async function fetchGlobal(mode, day = null) {
  const { ok, body } = await request(`${API}?mode=${mode}${day ? `&day=${day}` : ""}`);
  if (!ok) throw new Error(body.error);
  const mine = new Set(Object.values(myRuns()));
  return body.entries.map((entry) => ({ ...entry, mine: mine.has(entry.id) }));
}
