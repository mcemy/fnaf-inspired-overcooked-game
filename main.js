// Ponto de entrada: monta o jogo e registra as cenas.
// Cada parte mora em src/ (config, desenho, rede, cenas...).
import { k } from "./src/engine.js";
import { initDevice } from "./src/device.js";
import "./src/audio.js";
import "./src/sprites.js";
import "./src/touch.js";
import "./src/zoom.js";
import { registerMenuScenes, hasInvite } from "./src/scenes/menu.js";
import { registerLobbyScene } from "./src/scenes/lobby.js";
import { registerLocalScene } from "./src/scenes/local.js";
import { registerGameScene } from "./src/scenes/game.js";
import { registerResultScenes } from "./src/scenes/results.js";
import { registerRankingScene } from "./src/scenes/ranking.js";
import { registerShopScene } from "./src/scenes/shop.js";
import { registerLevelsScene } from "./src/scenes/levels.js";
import { registerTransferScene } from "./src/scenes/transfer.js";
import { registerModeScene } from "./src/scenes/mode.js";
import { registerCutsceneScene } from "./src/scenes/cutscene.js";
import { registerAlbumScene } from "./src/scenes/album.js";
import { registerFlashbackScene } from "./src/scenes/flashback.js";
import "./src/story/scenes.js";
import "./src/story/dreams.js";
import "./src/story/party.js";
import "./src/story/tv.js";
import { RAIN_CHANCE } from "./src/story/eggs.js";
import { syncGlobal } from "./src/ranking.js";
import { startApp } from "./src/app.js";

registerMenuScenes();
registerLobbyScene();
registerLocalScene();
registerGameScene();
registerResultScenes();
registerRankingScene();
registerShopScene();
registerLevelsScene();
registerTransferScene();
registerModeScene();
registerCutsceneScene();
registerAlbumScene();
registerFlashbackScene();

// ==================== START ====================
initDevice();
startApp();
// De vez em quando, antes do menu, a banda esperando na chuva (src/story/eggs.js)
if (!hasInvite() && Math.random() < RAIN_CHANCE) k.go("cutscene", { ids: ["rain"], next: { scene: "menu" } });
else k.go("menu");
// Manda para o ranking global o que ficou na fila (partida jogada sem internet)
syncGlobal().catch(() => {});
