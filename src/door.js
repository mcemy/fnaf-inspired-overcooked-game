import { k, C, PX, YELLOW, WHITE, drawText, drawSpriteAt, frameAt } from "./engine.js";
import { t } from "./i18n.js";
import { Pix } from "./pixel.js";
import { load } from "./sprites.js";
import { textPix } from "./font.js";
import { drawBox } from "./draw.js";
import { playSfx } from "./audio.js";
import { SECRETS, foundSecrets } from "./secrets.js";
import { nightmareStars } from "./progress.js";
import { picture } from "./story/kit.js";

// ==================== PORTA DOS FUNCIONÁRIOS ====================
// Final secreto, só no solo. Quem já achou algum segredo vê a porta na cozinha, trancada:
// chegando perto, ela mostra quantas cadeiras da festa ainda estão vazias (uma por
// segredo). Com os 8 segredos e uma estrela no Pesadelo, ela abre, a fantasia fica
// dourada, e entrar leva para a festa (src/story/party.js). Depois dela a porta some, o
// menu ganha a estrela dourada e o cliente "???" passa a se chamar Nina.
const PARTY_KEY = "party";
export const partyDone = () => k.getData(PARTY_KEY, false) === true;
export const finishParty = () => k.setData(PARTY_KEY, true);
export const doorOpen = () => foundSecrets().length >= SECRETS.length && (nightmareStars() ?? 0) >= 1;

// Na fileira de baixo, no lugar do Forno 3 (que só existe com 3 pessoas)
const AT = { x: 290, y: 224 };
const FOOT = k.vec2(344, 362);
const NEAR = 90;
// Entra quem sobe até a soleira
const inside = (pos) => Math.abs(pos.x - FOOT.x) < 26 && pos.y < FOOT.y + 4;

function staffDoor(open) {
  const p = new Pix(54, 66);
  p.rect(0, 0, 53, 65, "k").rect(2, 2, 51, 65, open ? "a" : "d").rect(5, 5, 48, 65, "k");
  if (open) {
    p.rect(6, 6, 47, 65, "y").shade(6, 6, 47, 65, "c", (x, y) => 1.1 - Math.hypot((x - 27) / 20, (y - 36) / 30)).poly([[6, 6], [14, 12], [14, 65], [6, 65]], "O");
    return p;
  }
  p.rect(6, 6, 47, 65, "p").rect(6, 6, 47, 7, "h").rect(10, 32, 43, 60, "u").rect(11, 33, 42, 34, "k");
  p.rect(9, 12, 44, 28, "k").rect(10, 13, 43, 27, "a");
  const sign = textPix(t("EQUIPE"), "k");
  p.stamp(sign, 27 - Math.floor(sign.width / 2), 14);
  return p.rect(39, 44, 43, 48, "y").rect(40, 49, 42, 53, "k");
}
const chair = (full) => {
  const c = full ? "a" : "h";
  return new Pix(9, 12).rect(1, 0, 2, 10, c).rect(1, 5, 7, 6, c).rect(6, 6, 7, 10, c).rect(1, 1, 2, 4, full ? "y" : "s").outlined("k");
};
load("door-chair", [chair(false), chair(true)]);
load("door-spark", Pix.from(".y.\nywy\n.y."));

// people: quem joga neste aparelho · onEnter: entrou pela porta aberta
export function addStaffDoor({ people, isFrozen, onEnter }) {
  const found = foundSecrets().length;
  if (!found || partyDone()) return;
  const open = doorOpen();
  const empty = SECRETS.length - found;
  const sprite = picture(`staff-door-${open}`, () => staffDoor(open));
  let near = false;
  let entered = false;
  let golden = false;

  k.add([
    k.z(6),
    {
      update() {
        if (isFrozen() || entered) return;
        near = people.some((p) => p.pos.dist(FOOT) < NEAR);
        if (!open || !near) return;
        // A fantasia fica dourada
        if (!golden) {
          golden = true;
          people.forEach((p) => (p.skin = "golden"));
          playSfx("star");
        }
        if (people.some((p) => inside(p.pos))) {
          entered = true;
          onEnter();
        }
      },
      draw() {
        if (open) {
          // Luz saindo da porta, pelo chão
          k.drawPolygon({
            pts: [k.vec2(292, 352), k.vec2(396, 352), k.vec2(514, 500), k.vec2(174, 500)],
            color: C.amber,
            opacity: 0.22,
          });
        }
        drawSpriteAt(sprite, AT.x, AT.y);
        if (open) [0, 1, 2].forEach((i) => frameAt(3, 2, i) && drawSpriteAt("door-spark", 300 + i * 32, 264 + i * 20));
      },
    },
  ]);

  // Aviso embaixo da cozinha, quando alguém chega perto
  k.add([
    k.z(96),
    {
      draw() {
        if (!near || entered) return;
        if (open) {
          drawBox(392, 476, 400, 40, { fill: C.night, border: C.yellow, shadow: PX * 2 });
          drawText({ text: t("A porta abriu."), pos: k.vec2(392, 476), color: YELLOW });
          return;
        }
        drawBox(392, 472, 500, 44, { fill: C.night, border: C.yellow, shadow: PX * 2 });
        for (let i = 0; i < SECRETS.length; i++) drawSpriteAt("door-chair", 156 + i * 22, 460, { frame: i < found ? 1 : 0 });
        const text = !empty
          ? t("Falta uma estrela no Pesadelo.")
          : empty === 1
            ? t("1 cadeira ainda vazia")
            : t("{n} cadeiras ainda vazias", { n: empty });
        drawText({ text, pos: k.vec2(340, 472), anchor: "left", color: WHITE });
      },
    },
  ]);
}
