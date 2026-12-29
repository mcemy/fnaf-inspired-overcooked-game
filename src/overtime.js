import { RECIPES, rearrange } from "./config.js";

// ==================== HORA EXTRA (níveis 11 a 15) ====================
// Os efeitos do modo infinito (src/endless.js), mas sem sorteio: tudo sai do tempo de
// partida. Como o relógio chega a todo mundo pela rede, cada aparelho calcula sozinho
// e todos veem a mesma coisa ao mesmo tempo. A configuração está em LEVELS
// (src/config.js): skates, promo, swap e dizzy.
export const isOvertime = (cfg) => Boolean(cfg.skates || cfg.promo || cfg.swap || cfg.dizzy);

// O sabor da promoção: pula pelo cardápio de 5 em 5, para não vir um parecido com o
// anterior (com 14 pizzas, passa por todas antes de repetir)
export function promoAt(cfg, elapsed) {
  if (!cfg.promo) return null;
  const menu = RECIPES.filter((r) => r.from <= cfg.tier);
  return menu[(Math.floor(elapsed / cfg.promo) * 5 + 3) % menu.length];
}

// Quantas vezes a cozinha já trocou de lugar
export const swapsAt = (cfg, elapsed) => (cfg.swap ? Math.floor(elapsed / cfg.swap) : 0);

export function dizzyAt(cfg, elapsed) {
  const d = cfg.dizzy;
  if (!d || elapsed < d.first) return false;
  return (elapsed - d.first) % d.every < d.time;
}

// O que vale agora, no formato de director.mod (src/endless.js)
export function overtimeMods(cfg, elapsed) {
  const mods = {};
  if (cfg.skates) mods.speed = cfg.skates;
  if (cfg.promo) mods.only = promoAt(cfg, elapsed);
  if (dizzyAt(cfg, elapsed)) mods.dizzy = true;
  return mods;
}

// A cozinha depois de n trocas: cada fileira anda n casas para o lado
export function swappedKitchen(stations, n) {
  return rearrange(stations, (xs) => {
    const step = n % xs.length;
    return [...xs.slice(step), ...xs.slice(0, step)];
  });
}
