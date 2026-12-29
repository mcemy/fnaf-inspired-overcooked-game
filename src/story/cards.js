import { sceneSprite } from "../themes.js";
import { t } from "../i18n.js";
import { show } from "./opening.js";
import { spr, freddy, crop, put, shadow, label, screen, picture } from "./kit.js";

// ==================== DESENHOS DA TELA NORMAL OU HISTÓRIA ====================
// Os dois têm 179x76 e entram no quadro de cada cartão (src/scenes/mode.js).

// Normal: a cozinha, com o Freddy já levando uma pizza
const SHELF = [[37, "dough", "Massa"], [105, "sauce", "Molho"], [172, "cheese", "Queijo"], [240, "pepperoni", "Bacon"]];
export const normalCard = () =>
  picture("card-normal", () => {
    const p = screen("k").stamp(spr(sceneSprite("kitchen", "classic")), 0, 22);
    SHELF.forEach(([x, type, name]) => {
      p.stamp(spr(`station-${type}`), x - 21, 34);
      label(p, t(name), x, 71, { outline: true });
    });
    const art = crop(p, 62, 24, 240, 99);
    shadow(art, 88, 70, 14);
    return put(art, freddy("classic", 1, "cooked"), 88, 71);
  });

// História: o show no palco, o começo da abertura
export const storyCard = () => picture("card-story", () => crop(show(), 160, 60, 338, 135));
