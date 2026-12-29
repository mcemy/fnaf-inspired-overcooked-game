import { OVEN_COOK_TIME, OVEN_BURN_TIME, stationLayout } from "./config.js";
import { nightmareStars } from "./progress.js";

// ==================== PESADELO ====================
// Fase secreta: quem acha a pelúcia dourada e clica duas vezes nela (src/secrets.js)
// cai aqui e, dali em diante, tem a fase na tela de escolher o nível. Tudo roxo e quase
// sempre no escuro, com o elenco inteiro solto: cinco minutos sem descanso. Só no solo,
// e fora do ranking.
// Mesmo formato que levelSettings (src/config.js). As cores estão em src/themes.js e
// src/costumes.js.
export const NIGHTMARE = "nightmare";
// Segundos de "IT'S ME" na tela antes de começar
export const NIGHTMARE_INTRO = 1.4;

export function nightmareSettings() {
  return {
    tier: 4,
    maxTime: 300,
    orderTimeFactor: 0.75,
    maxOrders: 5,
    spawnInterval: 5,
    thresholds: [6, 9, 12],
    animatronics: [
      { type: "riff" },
      { type: "gancho" },
      { type: "taylor", speed: 110 },
      { type: "turbo" },
      { type: "caixinha" },
      // O chefe: chega no último minuto. Preto, para quem já tem as 3 estrelas daqui.
      { type: "fredbear", black: nightmareStars() === 3 },
    ],
    cookTime: OVEN_COOK_TIME,
    burnTime: OVEN_BURN_TIME,
    pointsFactor: 2,
    rage: 0.2,
    // Ao contrário dos outros níveis: a luz é que aparece de vez em quando
    blackout: { first: 4, every: [1, 2.5], duration: 13 },
    stations: stationLayout(1, 4),
    intro: ["{coin} As pizzas valem o dobro. Boa noite!"],
  };
}
