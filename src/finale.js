import { k } from "./engine.js";
import { SECRETS, foundSecrets } from "./secrets.js";
import { nightmareStars } from "./progress.js";

// ==================== FINAL SECRETO ====================
// Só no solo. Com os 8 segredos e uma estrela no Pesadelo, a próxima vez que o menu abre
// leva para a festa (src/scenes/menu.js, src/story/party.js). Depois dela o menu ganha
// a estrela dourada e o cliente "???" passa a se chamar Nina.
const PARTY_KEY = "party";
export const partyDone = () => k.getData(PARTY_KEY, false) === true;
export const finishParty = () => k.setData(PARTY_KEY, true);
export const partyReady = () => !partyDone() && foundSecrets().length >= SECRETS.length && (nightmareStars() ?? 0) >= 1;
