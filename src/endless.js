import {
  OVEN_COOK_TIME,
  OVEN_BURN_TIME,
  RECIPES,
  rearrange,
  stationLayout,
} from "./config.js";
import { ICON } from "./icons.js";

// ==================== MODO INFINITO ====================
// Uma partida só, sem níveis e sem relógio. Cada pedido perdido custa uma vida, e a
// cada PIZZAS_PER_LIFE entregas uma volta. De tempos em tempos acontece um evento
// sorteado, e a cozinha vai ficando cada vez mais corrida.
export const LIVES = 5;
export const PIZZAS_PER_LIFE = 10;

const between = (min, max) => min + Math.random() * (max - min);
const mix = (a, b, amount) => a + (b - a) * amount;
const pick = (list) => list[Math.floor(Math.random() * list.length)];

export function shuffled(list) {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

const MAX_TIER = Math.max(...RECIPES.map((r) => r.from));

// Mesmo formato que levelSettings (src/config.js). O diretor muda tudo no caminho.
export function endlessSettings() {
  return {
    tier: 2,
    maxTime: Infinity,
    orderTimeFactor: 1,
    maxOrders: 3,
    spawnInterval: 9.5,
    thresholds: [],
    // O Gancho fica escondido até a luz apagar
    animatronics: [{ type: "taylor", speed: 90 }, { type: "gancho" }],
    cookTime: OVEN_COOK_TIME,
    burnTime: OVEN_BURN_TIME,
    pointsFactor: 1,
    rage: 0,
    // Só apaga quando o evento manda
    blackout: { first: Infinity, every: null, duration: 10 },
    stations: stationLayout(1, MAX_TIER),
    intro: ["Cada pedido perdido custa 1 {heart}", "De resto, pode acontecer de tudo!"],
  };
}

export const shuffleKitchen = (stations) => rearrange(stations, shuffled);

// Quem ainda pode entrar na cozinha, em ordem sorteada
const GUESTS = [
  { type: "caixinha" },
  { type: "riff" },
  { type: "turbo" },
  { type: "caixinha", x: 90, delay: 3 },
  { type: "turbo", delay: 4 },
];

// ---------- Eventos ----------
// from: segundos de partida até ele poder aparecer · time: quanto dura
// mods: o que muda enquanto ele dura (game.js lê com director.mod)
// (pickMods: quando depende de sorteio) · start: o que faz na hora, com as ações da
// cozinha · can: se faz sentido agora
const EVENTS = [
  { icon: ICON.players, text: "{players} HORA DO RUSH: chuva de pedidos!", time: 18, mods: { orders: 0.5 } },
  { icon: ICON.fire, text: "{fire} FORNO TURBINADO: assa e queima mais rápido!", time: 30, mods: { oven: 0.6 } },
  { icon: ICON.coin, text: "{coin} HORA DA GORJETA: pizzas valem o dobro!", time: 25, mods: { points: 2 } },
  { icon: ICON.anger, text: "{anger} A TAYLOR ACORDOU BRAVA!", time: 20, mods: { rage: 1 } },
  { icon: ICON.shoe, text: "{shoe} PATINS: você tá voando!", time: 15, mods: { speed: 1.45 } },
  { icon: ICON.stun, text: "{stun} TONTURA: os controles inverteram!", time: 8, from: 40, mods: { dizzy: true } },
  { icon: ICON.moon, text: "{moon} ELES DORMIRAM: aproveita!", time: 12, from: 40, mods: { asleep: true } },
  {
    icon: ICON.clipboard,
    text: "{clipboard} PROMOÇÃO: só querem {name}!",
    time: 25,
    pickMods: (cfg) => ({ only: pick(RECIPES.filter((r) => r.from <= cfg.tier)) }),
  },
  { icon: ICON.bolt, text: "{bolt} APAGÃO: O GANCHO TÁ SOLTO!", time: 12, from: 30, start: (kitchen) => kitchen.darken() },
  { icon: ICON.warn, text: "{warn} TROCARAM A COZINHA DE LUGAR!", from: 50, start: (kitchen) => kitchen.swap() },
  { icon: ICON.coin, text: "{coin} CHUVA DE MOEDAS: pega todas!", time: 10, start: (kitchen) => kitchen.dropCoins() },
  {
    icon: ICON.heart,
    text: "{heart} PRESENTE DA CASA: +1 vida!",
    can: (kitchen) => kitchen.lives() < LIVES,
    start: (kitchen) => kitchen.heal(),
  },
  { text: null, from: 60, start: (kitchen) => kitchen.haunt() },
];

// kitchen: o que os eventos podem fazer (game.js) · announce(text, vars): aviso na tela
export function createDirector({ cfg, kitchen, announce }) {
  const guests = shuffled(GUESTS);
  const running = [];
  let clock = 0;
  let nextIn = 14;
  let guestIn = 35;
  let last = null;

  // Tudo começa tranquilo e aperta sem parar: metade do caminho em uns 4 minutos
  function speedUp() {
    const pace = 1 - Math.exp(-clock / 340);
    cfg.tier = Math.min(MAX_TIER, 2 + Math.floor(clock / 45));
    cfg.orderTimeFactor = mix(1, 0.6, pace);
    cfg.spawnInterval = mix(9.5, 4.8, pace);
    cfg.maxOrders = 3 + Math.floor(pace * 2.5);
    cfg.rage = pace * 0.4;
  }

  function startEvent() {
    const event = pick(
      EVENTS.filter(
        (e) => e !== last && clock >= (e.from ?? 0) && !running.some((r) => r.event === e) && (e.can?.(kitchen) ?? true),
      ),
    );
    last = event;
    event.start?.(kitchen);
    const mods = { ...event.mods, ...event.pickMods?.(cfg) };
    if (event.time) running.push({ event, icon: event.icon, timeLeft: event.time, mods });
    if (event.text) announce(event.text, { name: mods.only?.name });
  }

  return {
    // Eventos valendo agora, para o placar: { icon, timeLeft }
    running,
    clock: () => clock,
    mod: (name, normal) => running.find((e) => name in e.mods)?.mods[name] ?? normal,
    update(dt) {
      clock += dt;
      speedUp();
      for (let i = running.length - 1; i >= 0; i--) {
        running[i].timeLeft -= dt;
        if (running[i].timeLeft <= 0) running.splice(i, 1);
      }

      guestIn -= dt;
      if (guestIn <= 0 && guests.length) {
        guestIn = between(50, 70);
        kitchen.invite(guests.shift());
        announce("{warn} CHEGOU MAIS UM NA COZINHA!");
        nextIn = Math.max(nextIn, 5);
      }

      nextIn -= dt;
      if (nextIn > 0 || running.length > 1) return;
      nextIn = between(14, 22);
      startEvent();
    },
  };
}
