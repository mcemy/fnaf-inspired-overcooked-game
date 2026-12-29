import {
  k,
  C,
  PX,
  WHITE,
  ORANGE,
  YELLOW,
  GREEN,
  GRAY,
  RED,
  atPixel,
  drawText,
  drawSpriteAt,
  frameAt,
} from "../engine.js";
import { ICON } from "../icons.js";
import { t } from "../i18n.js";
import { GAME_WIDTH } from "../config.js";
import { playSfx, playMusic } from "../audio.js";
import { box, drawFreddy } from "../draw.js";
import { PREVIEW, sceneSprite, refreshTheme } from "../themes.js";
import { addBackdrop, addPanel, addLabel, addButton, showFeedback } from "../ui.js";
import { onArrows, onBack, onTabs } from "../nav.js";
import {
  POWERUPS,
  MAX_ACTIVE,
  coins,
  skins,
  themes,
  stockOf,
  isActive,
  setActive,
  buyPowerup,
} from "../shop.js";
import {
  enterScene,
  bindSession,
  startLevelForAll,
  makeGoOnce,
  addCoinCounter,
} from "./common.js";

const CX = GAME_WIDTH / 2;
const CARD_HEIGHT = 162;
const ROWS = [176, 346];
const TABS = [
  { id: "skins", label: "SKINS", open: addSkins },
  { id: "themes", label: "FUNDOS", open: addThemes },
  { id: "powerups", label: "POWER-UPS", open: addPowerups },
];

const price = (n) => `${ICON.coin} ${n}`;
const priceColor = (n) => (coins() >= n ? YELLOW : GRAY);

export function registerShopScene() {
  // ==================== SHOP SCENE ====================
  // next: argumentos do nível que vem depois da loja, para jogar direto daqui
  // back: tela para onde o VOLTAR leva
  // result: entre um nível e outro, o VOLTAR reabre este resultado ({ scene, data })
  // session: sala aberta. Se o host começar um nível, quem está na loja vai junto.
  // waiting: entre um nível e outro, quem não é host espera o host começar
  k.scene("shop", ({
    next = null,
    back = "menu",
    result = null,
    session = null,
    waiting = false,
    tab = next || waiting ? "powerups" : "skins",
  } = {}) => {
    enterScene({ inGame: false });
    bindSession(session);
    playMusic("menu");
    addBackdrop();
    addPanel(900, 456, k.vec2(CX, 264));

    addLabel(t("LOJA"), k.vec2(116, 64), { scale: 2, color: ORANGE });
    addCoinCounter();

    const goTo = makeGoOnce();
    const show = (other) => {
      if (other !== tab) goTo("shop", { tab: other, next, back, result, session, waiting });
    };
    const current = TABS.findIndex(({ id }) => id === tab);
    TABS.forEach(({ id, label }, i) => {
      addButton(t(label), k.vec2(CX + (i - 1) * 154, 64), () => show(id), {
        width: 146,
        height: 36,
        tone: tab === id ? "green" : "dim",
      });
    });
    TABS[current].open({ session, waiting, short: Boolean(next) });

    let left = false;
    const once = (go) => () => {
      if (left) return;
      left = true;
      go();
    };
    const leave = once(() => (result ? goTo(result.scene, result.data) : goTo(back, { session })));
    if (next) {
      const play = once(() => (session ? startLevelForAll(session, next) : goTo("game", next)));
      const text = next.endless ? t("JOGAR DE NOVO") : t("JOGAR NÍVEL {n}", { n: next.level });
      addButton(t("VOLTAR"), k.vec2(622, 460), leave, { width: 160, height: 40, tone: "dim" });
      addButton(text, k.vec2(816, 460), play, { width: 212, height: 40, tone: "green" });
    } else {
      addButton(t("VOLTAR"), k.vec2(816, 460), leave, { width: 212, height: 40, tone: "dim" });
    }
    const step = (by) => show(TABS[(current + by + TABS.length) % TABS.length].id);
    onArrows({ left: () => step(-1), right: () => step(1) });
    onTabs(step);
    onBack(leave);
  });
}

// Na espera entre níveis, a dica reveza com o aviso de que falta o host
function addHint(text, waiting) {
  k.add([
    k.z(11),
    {
      draw() {
        const notice = waiting && frameAt(0.5, 2);
        drawText({
          text: notice ? t("Esperando o host começar...") : text,
          pos: k.vec2(76, 460),
          anchor: "left",
          color: notice ? YELLOW : GRAY,
        });
      },
    },
  ]);
}

function bought(text, pos) {
  playSfx("coins");
  showFeedback(text, pos, { color: YELLOW, scale: 2, duration: 1.2 });
}

function tooExpensive(cost, pos) {
  playSfx("error");
  showFeedback(t("Faltam {n} {coin}", { n: cost - coins() }), pos, {
    color: RED,
    duration: 1.2,
  });
}

// ---------- Skins e fundos: o cartão inteiro é o botão ----------
// art desenha o conteúdo; as duas linhas de baixo são o nome e o preço (ou "usar")
function addCard({ shelf, item, pos, width, message, art, onChange, first = false }) {
  const wearing = () => shelf.current() === item.id;
  const press = () => {
    if (shelf.owns(item.id)) {
      shelf.use(item.id);
      playSfx("interaction");
    } else if (shelf.buy(item.id)) {
      bought(message, pos);
    } else {
      tooExpensive(item.price, pos);
    }
    onChange?.();
  };
  const card = addButton("", pos, press, { width, height: CARD_HEIGHT, tone: "dim", first });
  card.onUpdate(() => (card.tone = wearing() ? "green" : "dim"));

  k.add([
    k.z(21),
    {
      draw() {
        const sink = card.pressed ? 4 : 0;
        atPixel(pos, () => {
          k.pushTransform();
          k.pushTranslate(pos.x, pos.y + sink);
          art({ wearing: wearing(), hovering: card.isHot() });
          k.popTransform();
        });
      },
    },
  ]);
}

function priceTag(shelf, item) {
  if (shelf.current() === item.id) return [`${ICON.check} ${t("EM USO")}`, WHITE];
  if (shelf.owns(item.id)) return [t("USAR"), GREEN];
  return [price(item.price), priceColor(item.price)];
}

// short: com dois botões embaixo, só cabe a dica curta
function addSkins({ session, waiting, short }) {
  addHint(t(short ? "Sua skin também aparece no online!" : "Jogue para ganhar moedas. Sua skin também aparece no online!"), waiting);
  skins.list.forEach((skin, i) => {
    addCard({
      shelf: skins,
      item: skin,
      first: i === 0,
      pos: k.vec2(CX + ((i % 5) - 2) * 174, ROWS[Math.floor(i / 5)]),
      width: 166,
      message: t("SKIN NOVA!"),
      onChange: () => session?.updateSkin(),
      art({ wearing, hovering }) {
        // Quem está com o mouse em cima (ou em uso) dá uma voltinha
        drawFreddy({ skin: skin.id, moving: wearing || hovering, y: -22, offset: i });
        const [text, color] = priceTag(skins, skin);
        drawText({ text: t(skin.name), pos: k.vec2(0, 26), outline: true });
        drawText({ text, pos: k.vec2(0, 54), color, outline: true });
      },
    });
  });
}

function addThemes({ waiting, short }) {
  addHint(t(short ? "Os animatrônicos entram na festa!" : "Muda a pizzaria toda, e os animatrônicos entram na festa!"), waiting);
  themes.list.forEach((theme, i) => {
    // Metade da largura e da altura do desenho, no tamanho da tela
    const [width, height] = [(PREVIEW.width * PX) / 2, (PREVIEW.height * PX) / 2];
    addCard({
      shelf: themes,
      item: theme,
      first: i === 0,
      pos: k.vec2(CX + ((i % 3) - 1) * 290, ROWS[Math.floor(i / 3)]),
      width: 282,
      message: t("FUNDO NOVO!"),
      onChange: refreshTheme,
      art() {
        box(-width - 2, -72, width * 2 + 4, height * 2 + 4, C.ink);
        drawSpriteAt(sceneSprite("preview", theme.id), -width, -70);
        const [text, color] = priceTag(themes, theme);
        drawText({ text: t(theme.name), pos: k.vec2(-width, 60), anchor: "left", outline: true });
        drawText({ text, pos: k.vec2(width, 60), anchor: "right", color, outline: true });
      },
    });
  });
}

// ---------- Power-ups: comprar e usar são botões separados ----------
function addPowerups({ waiting, short }) {
  const hint = short
    ? "Até {n} em uso, gasta 1 por nível."
    : "Solo e online, cada um com os seus. Até {n} em uso, gasta 1 por nível.";
  addHint(t(hint, { n: MAX_ACTIVE }), waiting);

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
            // Quantos a pessoa tem
            drawText({
              text: `x${stock}`,
              pos: k.vec2(left + 24, pos.y),
              scale: 2,
              color: YELLOW,
              outline: true,
            });
          }
        },
      },
    ]);

    const buy = addButton(price(item.price), k.vec2(pos.x - 62, pos.y + 44), () => {
      if (buyPowerup(item.id)) bought("+1", pos);
      else tooExpensive(item.price, pos);
    }, { width: 114, height: 40, first: i === 0 });
    buy.onUpdate(() => (buy.tone = coins() >= item.price ? "green" : "dim"));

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
      use.label.text = on ? t("EM USO") : t("USAR");
      use.tone = on ? "orange" : stockOf(item.id) ? "blue" : "dim";
    });
  });
}
