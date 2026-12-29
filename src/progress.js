import { k } from "./engine.js";
import { LEVELS, STAR_THRESHOLDS, FINALE } from "./config.js";
import { getRanking } from "./ranking.js";

// ==================== PROGRESSO NO SOLO ====================
// Passar de um nível abre o seguinte. Fica salvo no aparelho:
// { reached: último nível aberto, stars: melhor resultado de cada nível,
//   nightmare: o mesmo para a fase secreta, só depois de achada }
const KEY = "progress";

// Quem já jogava antes desta tela: cada nível dá no máximo 3 estrelas, então o
// total da melhor partida diz quantos níveis a pessoa passou, no mínimo
function fromOldRuns() {
  const best = Math.max(0, ...getRanking().solo.map((run) => run.stars ?? 0));
  const passed = Math.ceil(best / STAR_THRESHOLDS.length);
  return { reached: Math.min(LEVELS.length, passed + 1), stars: [] };
}

// Antes da hora extra o progresso parava no nível 10: quem tem estrela nele já passou,
// e encontra o 11 aberto
function withOvertime(saved) {
  if (saved.reached !== FINALE || !(saved.stars?.[FINALE - 1] > 0)) return saved;
  return { ...saved, reached: FINALE + 1 };
}

export const progress = () => withOvertime(k.getData(KEY, null) ?? fromOldRuns());

export const reachedLevel = () => progress().reached;
export const bestStars = (level) => progress().stars[level - 1] ?? 0;

export function recordLevel(level, stars) {
  const { reached, stars: best, ...rest } = progress();
  k.setData(KEY, {
    ...rest,
    reached: Math.min(LEVELS.length, Math.max(reached, level + 1)),
    stars: LEVELS.map((_, i) => Math.max(best[i] ?? 0, i === level - 1 ? stars : 0)),
  });
}

// null: ainda não achou a fase secreta (src/nightmare.js)
export const nightmareStars = () => progress().nightmare ?? null;

export function recordNightmare(stars) {
  k.setData(KEY, { ...progress(), nightmare: Math.max(nightmareStars() ?? 0, stars) });
}
