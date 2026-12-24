import { createHash } from "node:crypto";

// ==================== RANKING GLOBAL (função da Vercel) ====================
// GET  /api/ranking?mode=solo  -> os 10 melhores de todo mundo
// POST /api/ranking            -> registra a pontuação de uma partida
//
// Os dados ficam num Redis (Upstash), fora do site: um deploy novo não apaga nada.
// As variáveis abaixo são criadas pela Vercel ao conectar o banco ao projeto.
// Cada modo tem o próprio ranking. O número é o máximo de estrelas de uma partida:
// no infinito não há último nível, então o teto é bem folgado.
const MAX_STARS = { solo: 15, coop: 15, endless: 3000 };
const MODES = new Set(Object.keys(MAX_STARS));
const TOP = 10;
// Guarda mais que o top 10 para poder dizer "você ficou em 37º"
const KEEP = 500;
const MAX_SCORE = 500000;
const POSTS_PER_MINUTE = 30;

const json = (body, status = 200) =>
  Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

const boardKey = (mode) => `ranking:v1:${mode}`;
const runsKey = (mode) => `ranking:v1:${mode}:runs`;
const hash = (text) => createHash("sha256").update(text).digest("hex").slice(0, 16);

function database() {
  const url = process.env.KV_REST_API_URL ?? process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.KV_REST_API_TOKEN ?? process.env.UPSTASH_REDIS_REST_TOKEN;
  return url && token ? { url, token } : null;
}

// Vários comandos numa ida só; devolve o resultado de cada um
async function redis(db, commands) {
  const res = await fetch(`${db.url}/pipeline`, {
    method: "POST",
    headers: { Authorization: `Bearer ${db.token}` },
    body: JSON.stringify(commands),
    signal: AbortSignal.timeout(5000),
  });
  if (!res.ok) throw new Error(`Redis respondeu ${res.status}`);
  return (await res.json()).map(({ result, error }) => {
    if (error) throw new Error(error);
    return result;
  });
}

// Roda a rota com o banco, e transforma falha em resposta (o jogo mostra o
// ranking do aparelho enquanto isso)
async function withDatabase(action) {
  const db = database();
  if (!db) return json({ error: "Ranking global ainda não configurado" }, 503);
  try {
    return await action(db);
  } catch (err) {
    console.error("[ranking]", err);
    return json({ error: "Ranking global fora do ar" }, 502);
  }
}

export function GET(request) {
  const mode = new URL(request.url).searchParams.get("mode");
  if (!MODES.has(mode)) return json({ error: "Modo inválido" }, 400);

  return withDatabase(async (db) => {
    const [flat] = await redis(db, [
      ["ZRANGE", boardKey(mode), 0, TOP - 1, "REV", "WITHSCORES"],
    ]);
    const ids = flat.filter((_, i) => i % 2 === 0);
    if (ids.length === 0) return json({ entries: [] });

    const [runs] = await redis(db, [["HMGET", runsKey(mode), ...ids]]);
    const entries = ids.map((id, i) => {
      const run = runs[i] ? JSON.parse(runs[i]) : {};
      return {
        id,
        name: run.name ?? "????",
        stars: run.stars ?? null,
        score: Number(flat[i * 2 + 1]),
      };
    });
    return json({ entries });
  });
}

function parseRun(body) {
  const { mode, runId, name, score, stars } = body ?? {};
  const valid =
    MODES.has(mode) &&
    typeof runId === "string" && runId.length >= 6 && runId.length <= 120 &&
    typeof name === "string" && /^[A-Z0-9]{1,4}$/.test(name) &&
    Number.isInteger(score) && score > 0 && score <= MAX_SCORE &&
    Number.isInteger(stars) && stars >= 0 && stars <= MAX_STARS[mode];
  return valid ? { mode, runId, name, score, stars } : null;
}

export async function POST(request) {
  const run = parseRun(await request.json().catch(() => null));
  if (!run) return json({ error: "Pontuação inválida" }, 400);

  return withDatabase(async (db) => {
    // Limite por conexão. O IP só vira uma chave embaralhada que some em 1 minuto
    const ip = request.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "?";
    const limitKey = `ranking:v1:limit:${hash(ip)}`;
    const [posts] = await redis(db, [
      ["INCR", limitKey],
      ["EXPIRE", limitKey, 60, "NX"],
    ]);
    if (posts > POSTS_PER_MINUTE) return json({ error: "Calma aí!" }, 429);

    // O id público não revela o runId: só quem jogou consegue atualizar a linha
    const id = hash(run.runId);
    const key = boardKey(run.mode);
    const runs = runsKey(run.mode);

    // GT: a mesma partida só atualiza a linha se a pontuação subir
    const [changed] = await redis(db, [["ZADD", key, "GT", "CH", run.score, id]]);
    if (changed) {
      await redis(db, [["HSET", runs, id, JSON.stringify({ name: run.name, stars: run.stars })]]);
    }

    const [rank, total] = await redis(db, [["ZREVRANK", key, id], ["ZCARD", key]]);
    if (total > KEEP) {
      const [extra] = await redis(db, [["ZRANGE", key, 0, total - KEEP - 1]]);
      await redis(db, [["ZREM", key, ...extra], ["HDEL", runs, ...extra]]);
    }
    return json({ id, position: rank + 1 });
  });
}
