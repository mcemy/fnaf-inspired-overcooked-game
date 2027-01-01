import { OPTIONS, json, overLimit, route, withDatabase } from "./_lib/server.js";

// ==================== PONTE ENTRE REDES QUE NÃO SE ENXERGAM ====================
// GET /api/turn -> { iceServers }, para o src/net.js
//
// No 4G/5G a operadora costuma impedir que dois celulares se liguem direto. Aí a partida
// passa por um servidor no meio (TURN), o da Cloudflare. A chave fica só aqui: o jogo
// recebe uma senha que vence sozinha. Criada em dash.cloudflare.com, em Realtime > TURN,
// e guardada na Vercel nas variáveis abaixo. Sem elas, o jogo tenta só a ligação direta.
const SECONDS = 24 * 60 * 60;
const PER_MINUTE = 30;

export { OPTIONS };

export const GET = route((request) => {
  const id = process.env.TURN_KEY_ID;
  const token = process.env.TURN_KEY_API_TOKEN;
  if (!id || !token) return json({ error: "Ponte ainda não configurada" }, 503);

  return withDatabase(async (db) => {
    if (await overLimit(db, request, "turn:v1", PER_MINUTE)) return json({ error: "Calma aí!" }, 429);
    const res = await fetch(`https://rtc.live.cloudflare.com/v1/turn/keys/${id}/credentials/generate-ice-servers`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify({ ttl: SECONDS }),
      signal: AbortSignal.timeout(4000),
    });
    if (!res.ok) {
      console.error("[turn] a Cloudflare respondeu", res.status);
      return json({ error: "Ponte fora do ar" }, 502);
    }
    const { iceServers } = await res.json();
    return json({ iceServers: [iceServers].flat() });
  });
});
