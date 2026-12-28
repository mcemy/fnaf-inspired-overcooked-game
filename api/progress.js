import { OPTIONS, json, overLimit, redis, route, withDatabase } from "./_lib/server.js";
import { randomInt } from "node:crypto";

// ==================== LEVAR O PROGRESSO PARA OUTRO APARELHO ====================
// POST /api/progress              -> guarda o progresso e devolve um código
// GET  /api/progress?code=ABCDEF  -> devolve o que foi guardado
//
// Fica guardado só por alguns minutos, o tempo de digitar o código no outro aparelho.
const CODE = /^[A-HJ-NP-Z]{6}$/;
const LETTERS = "ABCDEFGHJKLMNPQRSTUVWXYZ";
const SECONDS = 15 * 60;
const MAX_SIZE = 16 * 1024;
const PER_MINUTE = 15;

const keyOf = (code) => `progress:v1:${code}`;
const newCode = () => Array.from({ length: 6 }, () => LETTERS[randomInt(LETTERS.length)]).join("");

export { OPTIONS };

export const GET = route((request) => {
  const code = new URL(request.url).searchParams.get("code") ?? "";
  if (!CODE.test(code)) return json({ error: "Código inválido" }, 400);

  return withDatabase(async (db) => {
    if (await overLimit(db, request, "progress:v1", PER_MINUTE)) return json({ error: "Calma aí!" }, 429);
    const [saved] = await redis(db, [["GET", keyOf(code)]]);
    return saved ? json({ data: JSON.parse(saved) }) : json({ error: "Código não encontrado" }, 404);
  });
});

export const POST = route(async (request) => {
  const text = await request.text();
  let data = null;
  try {
    data = text.length <= MAX_SIZE ? JSON.parse(text) : null;
  } catch {
    // Não era JSON: cai no erro abaixo
  }
  if (!data || typeof data !== "object" || Array.isArray(data)) return json({ error: "Progresso inválido" }, 400);

  return withDatabase(async (db) => {
    if (await overLimit(db, request, "progress:v1", PER_MINUTE)) return json({ error: "Calma aí!" }, 429);
    // NX: não passa por cima do código de outra pessoa
    for (let i = 0; i < 4; i++) {
      const code = newCode();
      const [saved] = await redis(db, [["SET", keyOf(code), JSON.stringify(data), "NX", "EX", SECONDS]]);
      if (saved) return json({ code, minutes: SECONDS / 60 });
    }
    return json({ error: "Tenta de novo" }, 503);
  });
});
