// Ponto de entrada: monta o jogo e registra as cenas.
// Cada parte mora em src/ (config, desenho, rede, cenas...).
import { k } from "./src/engine.js";
import { initDevice } from "./src/device.js";
import "./src/audio.js";
import "./src/sprites.js";
import "./src/touch.js";
import "./src/zoom.js";
import { registerMenuScenes } from "./src/scenes/menu.js";
import { registerLobbyScene } from "./src/scenes/lobby.js";
import { registerGameScene } from "./src/scenes/game.js";
import { registerResultScenes } from "./src/scenes/results.js";
import { registerRankingScene } from "./src/scenes/ranking.js";
import { registerShopScene } from "./src/scenes/shop.js";
import { registerLevelsScene } from "./src/scenes/levels.js";
import { syncGlobal } from "./src/ranking.js";

registerMenuScenes();
registerLobbyScene();
registerGameScene();
registerResultScenes();
registerRankingScene();
registerShopScene();
registerLevelsScene();

// ==================== START ====================
initDevice();
k.go("menu");
// Manda para o ranking global o que ficou na fila (partida jogada sem internet)
syncGlobal().catch(() => {});
