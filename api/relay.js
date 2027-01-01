import http from "node:http";
import { randomUUID } from "node:crypto";
import { WebSocketServer } from "ws";
import { database, overLimit, redis } from "./_lib/server.js";

// ==================== PONTE DAS SALAS ONLINE ====================
// wss://.../api/relay?room=ABCDE&who=host&token=...   -> quem criou a sala
// wss://.../api/relay?room=ABCDE&who=<id sorteado>    -> quem entra
//
// No 4G/5G, e em muito Wi-Fi, dois celulares não conseguem se ligar direto. Aí a partida
// passa por aqui: o que chega em { to, m } sai para o outro como { from, m } (src/relay.js).
//
// Cada conexão fica em uma cópia desta função, e a Vercel pode pôr os dois jogadores em
// cópias diferentes: nesse caso o recado vai de uma para a outra pelo Redis.
const ROOM = /^[A-HJ-NP-Z]{5}$/;
const WHO = /^(host|[a-z0-9]{16,40})$/;
const TOKEN = /^[a-z0-9]{16,40}$/;
const MAX_SIZE = 32 * 1024;
const PER_SECOND = 120;
const CONNECTIONS_PER_MINUTE = 90;
// A sala guarda o lugar de quem criou por este tempo desde a última conexão
const ROOM_SECONDS = 60 * 60;

const sockets = new Map();
const roomKey = (room) => `relay:v1:${room}`;
const inbox = (room, who) => `${roomKey(room)}:${who}`;
const tell = (ws, msg) => ws.readyState === ws.OPEN && ws.send(JSON.stringify(msg));

// Recados vindos das outras cópias. Resolve quando a assinatura está valendo.
async function listen(db, channel, signal, onMessage) {
  const res = await fetch(`${db.url}/subscribe/${encodeURIComponent(channel)}`, {
    method: "POST",
    headers: { Authorization: `Bearer ${db.token}`, Accept: "text/event-stream" },
    signal,
  });
  if (!res.ok) throw new Error(`Redis respondeu ${res.status}`);

  const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
  let started;
  const ready = new Promise((resolve, reject) => (started = { resolve, reject }));
  (async () => {
    let text = "";
    for (;;) {
      const { value, done } = await reader.read();
      if (done) throw new Error("O Redis encerrou a assinatura");
      text += value;
      const lines = text.split("\n");
      text = lines.pop();
      for (const line of lines) {
        // data: subscribe,<canal>,1 · data: message,<canal>,<recado>
        const data = line.match(/^data: ?(\w+),[^,]*,(.*)$/);
        if (data?.[1] === "subscribe") started.resolve();
        else if (data?.[1] === "message") onMessage(JSON.parse(data[2]));
      }
    }
  })().catch((err) => {
    started.reject(err);
    if (!signal.aborted) console.error("[ponte]", err.message);
  });
  return ready;
}

async function welcome(ws, request, { room, who, token }) {
  const db = database();
  const key = inbox(room, who);
  const id = randomUUID();
  const stop = new AbortController();
  ws.on("close", () => {
    stop.abort();
    if (sockets.get(key) === ws) sockets.delete(key);
  });

  if (db) {
    const headers = new Headers({ "x-forwarded-for": request.headers["x-forwarded-for"] ?? "?" });
    if (await overLimit(db, { headers }, "relay:v1", CONNECTIONS_PER_MINUTE)) return ws.close(4029, "Calma aí!");
    if (who === "host") {
      // Só quem criou a sala pode voltar para o lugar de host
      const [, owner] = await redis(db, [
        ["SET", roomKey(room), token, "NX", "EX", ROOM_SECONDS],
        ["GET", roomKey(room)],
        ["EXPIRE", roomKey(room), ROOM_SECONDS],
      ]);
      if (owner !== token) return ws.close(4003, "Essa sala é de outra pessoa");
    }
    // Sem a assinatura, a ponte ainda serve para quem caiu nesta mesma cópia
    await listen(db, key, AbortSignal.any([stop.signal, AbortSignal.timeout(300000)]), (msg) => {
      // A mesma pessoa voltou por outra conexão: esta aqui já era
      if (msg.moved) msg.moved !== id && ws.terminate();
      else tell(ws, msg);
    }).catch((err) => console.error("[ponte] sem assinatura:", err.message));
    if (ws.readyState !== ws.OPEN) return;
    redis(db, [["PUBLISH", key, JSON.stringify({ moved: id })]]).catch(() => {});
  }

  const old = sockets.get(key);
  sockets.set(key, ws);
  if (old && old !== ws) old.close(4000, "Conexão nova");

  let second = 0;
  let count = 0;
  ws.on("message", async (data) => {
    const now = Math.floor(Date.now() / 1000);
    if (now !== second) [second, count] = [now, 0];
    if (++count > PER_SECOND) return;
    try {
      const msg = JSON.parse(data);
      // O host encerrou a sala: libera o código
      if (msg.end) {
        if (who === "host" && db) await redis(db, [["DEL", roomKey(room)]]);
        return;
      }
      // Quem entra só fala com o host
      const to = who === "host" ? msg.to : "host";
      if (typeof to !== "string" || !WHO.test(to) || to === who) return;
      const out = { from: who, m: msg.m };
      const local = sockets.get(inbox(room, to));
      if (local?.readyState === local?.OPEN && local) return void tell(local, out);
      if (!db) return tell(ws, { gone: to, exists: false });
      const [heard, exists] = await redis(db, [
        ["PUBLISH", inbox(room, to), JSON.stringify(out)],
        ["EXISTS", roomKey(room)],
      ]);
      // exists: a sala está aberta, mas quem criou saiu um pouco do jogo
      if (!heard) tell(ws, { gone: to, exists: exists === 1 });
    } catch (err) {
      console.error("[ponte]", err.message);
    }
  });
  tell(ws, { ready: true });
}

const server = http.createServer((request, response) => {
  response.writeHead(426, { "Content-Type": "application/json", "Cache-Control": "no-store" });
  response.end(JSON.stringify({ error: "Só por WebSocket" }));
});

new WebSocketServer({ server, maxPayload: MAX_SIZE }).on("connection", (ws, request) => {
  ws.on("error", () => {});
  const params = new URL(request.url, "http://localhost").searchParams;
  const [room, who, token] = ["room", "who", "token"].map((name) => params.get(name) ?? "");
  if (!ROOM.test(room) || !WHO.test(who) || (who === "host" && !TOKEN.test(token))) return ws.close(4000, "Sala inválida");
  welcome(ws, request, { room, who, token }).catch((err) => {
    console.error("[ponte]", err.message);
    ws.close(1011, "Ponte fora do ar");
  });
});

export default server;
