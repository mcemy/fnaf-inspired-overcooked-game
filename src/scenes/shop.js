import { k, WHITE, ORANGE, YELLOW, GREEN, GRAY, RED, atPixel, drawText } from "../engine.js";
import { ICON } from "../icons.js";
import { t } from "../i18n.js";
import { GAME_WIDTH } from "../config.js";
import { playSfx, playMusic } from "../audio.js";
import { drawFreddy } from "../draw.js";
import { addBackdrop, addPanel, addLabel, addButton, showFeedback } from "../ui.js";
import {
  SKINS,
  POWERUPS,
  MAX_ACTIVE,
  wallet,
  currentSkin,
  ownsSkin,
  buySkin,
  wearSkin,
  stockOf,
  isActive,
  setActive,
  buyPowerup,
} from "../shop.js";
import { enterScene, makeGoOnce } from "./common.js";

const CX = GAME_WIDTH / 2;
const CARD_HEIGHT = 162;
const ROWS = [176, 346];

const price = (n) => `${ICON.ticket} ${n}`;
const priceColor = (n) => (wallet().tickets >= n ? YELLOW : GRAY);

export function registerShopScene() {
  // ==================== SHOP SCENE ====================
  // next: argumentos do nível que vem depois da loja (null: veio do menu)
  k.scene("shop", ({ next = null, tab = next ? "powerups" : "skins" } = {}) => {
    enterScene({ inGame: false });
    playMusic("menu");
    addBackdrop();
    addPanel(900, 456, k.vec2(CX, 264));

    addLabel(t("LOJA"), k.vec2(116, 64), { scale: 2, color: ORANGE });
    k.add([
      k.z(11),
      {
        draw() {
          drawText({
            text: `${ICON.ticket} ${wallet().tickets}`,
            pos: k.vec2(924, 64),
            scale: 2,
            anchor: "right",
            color: YELLOW,
          });
        },
      },
    ]);

    const goTo = makeGoOnce();
    const show = (other) => {
      if (other !== tab) goTo("shop", { tab: other, next });
    };
    [["skins", "SKINS"], ["powerups", "POWER-UPS"]].forEach(([id, text], i) => {
      addButton(text, k.vec2(CX + (i ? 86 : -86), 64), () => show(id), {
        width: 160,
        height: 36,
        tone: tab === id ? "green" : "dim",
      });
    });

    if (tab === "skins") addSkins();
    else addPowerups();

    const leave = () => (next ? goTo("game", next) : goTo("menu"));
    addButton(next ? t("JOGAR NÍVEL {n}", { n: next.level }) : t("VOLTAR"), k.vec2(816, 460), leave, {
      width: 212,
      height: 40,
      tone: next ? "green" : "dim",
    });
    const other = () => show(tab === "skins" ? "powerups" : "skins");
    k.onKeyPress("left", other);
    k.onKeyPress("right", other);
    k.onKeyPress("escape", leave);
  });
}

function addHint(text) {
  k.add([
    k.z(11),
    {
      draw() {
        drawText({ text, pos: k.vec2(76, 460), anchor: "left", color: GRAY });
      },
    },
  ]);
}

function bought(text, pos) {
  playSfx("tickets");
  showFeedback(text, pos, { color: YELLOW, scale: 2, duration: 1.2 });
}

function tooExpensive(cost, pos) {
  playSfx("error");
  showFeedback(t("Faltam {n} {ticket}", { n: cost - wallet().tickets }), pos, {
    color: RED,
    duration: 1.2,
  });
}

// ---------- Skins: o cartão inteiro é o botão ----------
function addSkins() {
  addHint(t("Jogue para ganhar tickets. Sua skin também aparece no online!"));

  SKINS.forEach((skin, i) => {
    const pos = k.vec2(CX + ((i % 5) - 2) * 174, ROWS[Math.floor(i / 5)]);
    const card = addButton(
      "",
      pos,
      () => {
        if (ownsSkin(skin.id)) {
          wearSkin(skin.id);
          playSfx("interaction");
        } else if (buySkin(skin.id)) {
          bought(t("SKIN NOVA!"), pos);
        } else {
          tooExpensive(skin.price, pos);
        }
      },
      { width: 166, height: CARD_HEIGHT, tone: "dim" },
    );
    card.onUpdate(() => (card.tone = currentSkin() === skin.id ? "green" : "dim"));

    k.add([
      k.z(21),
      {
        draw() {
          const wearing = currentSkin() === skin.id;
          atPixel(pos.add(0, card.pressed ? 4 : 0), () => {
            k.pushTransform();
            k.pushTranslate(pos.x, pos.y + (card.pressed ? 4 : 0));
            // Quem está com o mouse em cima (ou em uso) dá uma voltinha
            drawFreddy({ skin: skin.id, moving: wearing || card.isHovering(), y: -22, offset: i });
            drawText({ text: t(skin.name), pos: k.vec2(0, 26), outline: true });
            const [text, color] = wearing
              ? [`${ICON.check} ${t("EM USO")}`, WHITE]
              : ownsSkin(skin.id)
                ? [t("USAR"), GREEN]
                : [price(skin.price), priceColor(skin.price)];
            drawText({ text, pos: k.vec2(0, 54), color, outline: true });
            k.popTransform();
          });
        },
      },
    ]);
  });
}

// ---------- Power-ups: comprar e ligar são botões separados ----------
function addPowerups() {
  addHint(t("Valem no jogo solo. Até {n} ligados: gasta um de cada por nível.", { n: MAX_ACTIVE }));

  POWERUPS.forEach((item, i) => {
    const pos = k.vec2(CX + ((i % 3) - 1) * 290, ROWS[Math.floor(i / 3)]);
    addPanel(278, CARD_HEIGHT, pos);

    k.add([
      k.z(21),
      {
        draw() {
          const left = pos.x - 122;
          drawText({ text: item.icon, pos: k.vec2(left + 24, pos.y - 34), scale: 3 });
          drawText({ text: t(item.name), pos: k.vec2(left + 60, pos.y - 56), anchor: "left", color: ORANGE });
          drawText({ text: t(item.info), pos: k.vec2(left + 60, pos.y - 20), anchor: "left" });
          const stock = stockOf(item.id);
          if (stock) {
            drawText({ text: `x${stock}`, pos: k.vec2(pos.x + 122, pos.y - 56), anchor: "right", color: YELLOW });
          }
        },
      },
    ]);

    const buy = addButton(price(item.price), k.vec2(pos.x - 62, pos.y + 44), () => {
      if (buyPowerup(item.id)) bought("+1", pos);
      else tooExpensive(item.price, pos);
    }, { width: 114, height: 40 });
    buy.onUpdate(() => (buy.tone = wallet().tickets >= item.price ? "green" : "dim"));

    const use = addButton("", k.vec2(pos.x + 62, pos.y + 44), () => {
      const on = !isActive(item.id);
      if (setActive(item.id, on)) {
        playSfx("interaction");
        return;
      }
      playSfx("error");
      const reason = stockOf(item.id) ? t("Só {n} por vez!", { n: MAX_ACTIVE }) : t("Compre primeiro!");
      showFeedback(reason, pos, { color: RED, duration: 1.2 });
    }, { width: 114, height: 40 });
    use.onUpdate(() => {
      const on = isActive(item.id);
      use.label.text = on ? t("LIGADO") : t("LIGAR");
      use.tone = on ? "orange" : stockOf(item.id) ? "blue" : "dim";
    });
  });
}
