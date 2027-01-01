import { createHash } from "node:crypto";

// ==================== O QUE AS FUNÇÕES DA VERCEL TÊM EM COMUM ====================
// Pasta com "_" na frente não vira rota.
//
// Os dados ficam num Redis (Upstash), fora do site: um deploy novo não apaga nada.
// As variáveis abaixo são criadas pela Vercel ao conectar o banco ao projeto.
export const json = (body, status = 200) =>
  Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

export const hash = (text) => createHash("sha256").update(text).digest("hex").slice(0, 16);

export function database() {
  const url = process.env.KV_REST_API_URL ?? process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.KV_REST_API_TOKEN ?? process.env.UPSTASH_REDIS_REST_TOKEN;
  return url && token ? { url, token } : null;
}

// Vários comandos numa ida só; devolve o resultado de cada um
export async function redis(db, commands) {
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

// Roda a rota com o banco, e transforma falha em resposta (o jogo se vira sem ela)
export async function withDatabase(action) {
  const db = database();
  if (!db) return json({ error: "Banco ainda não configurado" }, 503);
  try {
    return await action(db);
  } catch (err) {
    console.error("[api]", err);
    return json({ error: "Banco fora do ar" }, 502);
  }
}

// Limite por conexão e por minuto. O IP só vira uma chave embaralhada que some depois.
export async function overLimit(db, request, name, perMinute) {
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "?";
  const key = `${name}:limit:${hash(ip)}`;
  const [count] = await redis(db, [
    ["INCR", key],
    ["EXPIRE", key, 60, "NX"],
  ]);
  return count > perMinute;
}

// ==================== CHAMADAS DOS APPS ====================
// O app Android abre em https://localhost e o de PC em app://fnaf-pizza (apps/): para o
// navegador são outros sites, e sem isto ele não deixa ler a resposta.
const APP_ORIGINS = new Set(["https://localhost", "app://fnaf-pizza"]);

function allowApps(request, response) {
  const origin = request.headers.get("origin");
  response.headers.append("Vary", "Origin");
  if (!APP_ORIGINS.has(origin)) return response;
  response.headers.set("Access-Control-Allow-Origin", origin);
  response.headers.set("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  response.headers.set("Access-Control-Allow-Headers", "Content-Type");
  response.headers.set("Access-Control-Max-Age", "86400");
  return response;
}

export const route = (handler) => async (request) => allowApps(request, await handler(request));
// Antes de um POST com JSON, o navegador do app pergunta se pode
export const OPTIONS = route(() => new Response(null, { status: 204 }));
