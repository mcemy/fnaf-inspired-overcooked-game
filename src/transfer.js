import { k } from "./engine.js";
import { LEVELS, NAME_CHARS, NAME_LENGTH, STAR_THRESHOLDS } from "./config.js";
import { isApp, siteUrl } from "./platform.js";
import { progress } from "./progress.js";
import { seenScenes } from "./story.js";
import { getPlayerName, getRanking, setPlayerName } from "./ranking.js";
import { ALL_POWERUPS, SKINS, THEMES, wallet } from "./shop.js";
import { settings, setSetting } from "./settings.js";
import { CERTIFICATES, earnedCertificates } from "./certificates.js";

// ==================== PROGRESSO EM OUTRO APARELHO ====================
// O progresso fica em cada aparelho. Um código curto leva uma cópia do site para o app
// (ou o contrário), passando pelo servidor (api/progress.js) por alguns minutos.
//
// Aqui ninguém perde nada: junta os dois lados e fica com o melhor de cada um. As moedas
// não somam, senão bastaria levar e trazer para dobrar.
const API = isApp ? siteUrl("/api/progress") : "/api/progress";
const TIMEOUT = 8000;
export const TRANSFER_CODE = { length: 6, charset: "ABCDEFGHJKLMNPQRSTUVWXYZ" };

const MAX_RUNS = 10;
const MAX_MINE = 50;
const MODES = ["solo", "coop", "endless"];

async function request(url, options) {
  const res = await fetch(url, { ...options, signal: AbortSignal.timeout(TIMEOUT) });
  const body = await res.json();
  if (!res.ok) throw Object.assign(new Error(body.error), { status: res.status });
  return body;
}

// Guarda uma cópia e devolve { code, minutes }
export function sendProgress() {
  return request(API, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      name: getPlayerName(),
      wallet: wallet(),
      progress: progress(),
      secrets: k.getData("secrets", null),
      scenes: seenScenes(),
      certificates: earnedCertificates(),
      ranking: getRanking(),
      globalRuns: k.getData("globalRuns", null),
      tutorialDone: settings.tutorialDone,
    }),
  });
}

export async function receiveProgress(code) {
  const { data } = await request(`${API}?code=${code}`);
  merge(data ?? {});
}

// ---------- Juntar ----------
// O que chega vem da internet: só entra o que tem o formato certo
const count = (value, max) => (Number.isInteger(value) && value > 0 ? Math.min(value, max) : 0);
const list = (value) => (Array.isArray(value) ? value : []);
const record = (value) => (value && typeof value === "object" && !Array.isArray(value) ? value : {});
const union = (mine, theirs, known) => known.filter((id) => mine.includes(id) || list(theirs).includes(id));
const isName = (value) => typeof value === "string" && [...value].every((c) => NAME_CHARS.includes(c)) && value.length <= NAME_LENGTH;
const isRunId = (value) => typeof value === "string" && value.length <= 120;
const isSceneId = (value) => typeof value === "string" && /^[a-z0-9-]{1,40}$/.test(value);

function merge(data) {
  if (!getPlayerName() && isName(data.name)) setPlayerName(data.name);
  mergeWallet(record(data.wallet));
  mergeLevels(record(data.progress));
  mergeRanking(record(data.ranking));

  // Cutscenes já vistas, para o álbum. Pode chegar uma que esta versão ainda não tem.
  const scenes = [...new Set([...seenScenes(), ...list(data.scenes).filter(isSceneId)])].slice(0, 100);
  if (scenes.length) k.setData("scenes", scenes);

  const secrets = ["shadow", "message", "golden", "nightmare", "phone", "mystery", "name", "news"];
  const found = union(k.getData("secrets", null) ?? [], data.secrets, secrets);
  if (found.length) k.setData("secrets", found);

  // Partidas que já estão no ranking global, para aparecerem destacadas aqui também
  const runs = Object.entries(record(data.globalRuns)).filter((pair) => pair.every(isRunId));
  const mine = Object.entries(k.getData("globalRuns", null) ?? {});
  k.setData("globalRuns", Object.fromEntries([...runs, ...mine].slice(-MAX_MINE)));

  if (data.tutorialDone === true) setSetting("tutorialDone", true);

  // Certificados: fica o que já tinha aqui, e chegam os que faltam
  const theirs = record(data.certificates);
  const certs = { ...earnedCertificates() };
  CERTIFICATES.forEach(({ id }) => {
    const c = record(theirs[id]);
    if (!certs[id] && count(c.n, 9999) && isName(c.name)) certs[id] = { n: c.n, name: c.name };
  });
  if (Object.keys(certs).length) k.setData("certificates", certs);
}

function mergeWallet(theirs) {
  const mine = wallet();
  const ids = (items) => items.map(({ id }) => id);
  const stock = record(theirs.stock);
  k.setData("wallet", {
    ...mine,
    tickets: Math.max(mine.tickets, count(theirs.tickets, 1e6)),
    skins: union(mine.skins, theirs.skins, ids(SKINS)),
    themes: union(mine.themes, theirs.themes, ids(THEMES)),
    stock: Object.fromEntries(ids(ALL_POWERUPS).map((id) => [id, Math.max(mine.stock[id] ?? 0, count(stock[id], 999))])),
  });
}

function mergeLevels(theirs) {
  const mine = progress();
  const maxStars = STAR_THRESHOLDS.length;
  const merged = {
    ...mine,
    reached: Math.max(mine.reached, count(theirs.reached, LEVELS.length)),
    stars: LEVELS.map((_, i) => Math.max(mine.stars[i] ?? 0, count(list(theirs.stars)[i], maxStars))),
  };
  // Onde parou na História: o mais adiantado
  const story = record(theirs.story);
  merged.story = Object.fromEntries(
    ["solo", "crew"].map((kind) => [kind, Math.max(count(mine.story?.[kind], LEVELS.length), count(story[kind], LEVELS.length), 1)]),
  );
  // Fase secreta: 0 já quer dizer que achou
  if (Number.isInteger(theirs.nightmare)) {
    merged.nightmare = Math.max(mine.nightmare ?? 0, count(theirs.nightmare, maxStars));
  }
  k.setData("progress", merged);
}

function mergeRanking(theirs) {
  const mine = getRanking();
  const merged = {};
  MODES.forEach((mode) => {
    const valid = list(theirs[mode]).filter(
      (run) => isRunId(run?.runId) && count(run.score, 5e5) && list(run.names).length && run.names.every((name) => name === "???" || isName(name)),
    );
    const byRun = new Map();
    [...valid, ...mine[mode]].forEach(({ runId, names, score, stars, date }) => {
      const seen = byRun.get(runId);
      if (seen && seen.score >= score) return;
      byRun.set(runId, { runId, names, score, stars: Number.isInteger(stars) ? stars : null, date: Number(date) || 0 });
    });
    merged[mode] = [...byRun.values()].sort((a, b) => b.score - a.score || a.date - b.date).slice(0, MAX_RUNS);
  });
  k.setData("ranking", merged);
}
