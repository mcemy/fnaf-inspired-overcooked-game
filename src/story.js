import { k } from "./engine.js";
import { LEVELS } from "./config.js";
import { progress } from "./progress.js";

// ==================== MODO HISTÓRIA ====================
// Normal vai direto para a cozinha. História passa pelas cutscenes (src/scenes/cutscene.js)
// e lembra onde a pessoa parou: jogando sozinha ("solo") e com mais gente ("crew"),
// cada um no seu lugar. Com mais gente, vale o de quem cria a partida.
const MODE_KEY = "mode";
const SEEN_KEY = "scenes";

// A tela de escolha já abre no último modo que a pessoa usou
export const lastMode = () => (k.getData(MODE_KEY, null) === "story" ? "story" : "normal");
export const rememberMode = (mode) => k.setData(MODE_KEY, mode);

// Próximo nível da história
export function storyLevel(kind) {
  const level = progress().story?.[kind];
  return Number.isInteger(level) && level >= 1 && level <= LEVELS.length ? level : 1;
}

// Passou do último nível: a história recomeça do 1
export function recordStory(kind, passed) {
  const all = progress();
  const next = passed >= LEVELS.length ? 1 : passed + 1;
  k.setData("progress", { ...all, story: { ...all.story, [kind]: next } });
}

// ==================== CUTSCENES ====================
// id -> { before ou after: o nível em que ela entra antes ou depois, frames: [...] }
// Cada quadro: { art: () => nome do sprite (500x250), text, small, time, sfx }
// text e small passam pelo t() na hora de mostrar.
export const CUTSCENES = {};

// As cenas que entram antes de um nível, na ordem em que foram registradas
// Os sonhos (dream) vêm primeiro: são o fim da noite anterior
export const scenesBefore = (level) => {
  const ids = Object.keys(CUTSCENES).filter((id) => CUTSCENES[id].before === level);
  return [...ids.filter((id) => CUTSCENES[id].dream), ...ids.filter((id) => !CUTSCENES[id].dream)];
};

// As que entram depois de um nível (o final do 10 vem antes da tela de vitória)
export const scenesAfter = (level) =>
  Object.keys(CUTSCENES).filter((id) => CUTSCENES[id].after === level);

// Já vistas: ficam para rever no álbum
export const seenScenes = () => {
  const list = k.getData(SEEN_KEY, null);
  return Array.isArray(list) ? list : [];
};
export function markSeen(id) {
  const list = seenScenes();
  if (!list.includes(id)) k.setData(SEEN_KEY, [...list, id]);
}
