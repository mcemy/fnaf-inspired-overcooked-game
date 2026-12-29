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
import { Pix } from "../pixel.js";
import { textPix } from "../font.js";
import { label, grow, range, picture } from "../story/kit.js";
import { giveCertificate, openCertificate } from "../certificates.js";
import {
  POWERUPS,
  SHADY,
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
  playLevel,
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
  { id: "shady", label: "SUSPEITOS", open: addShady },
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
      addButton(t(label), k.vec2(243 + i * 142, 64), () => show(id), {
        width: 134,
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
      const play = once(() => playLevel(next, session, goTo));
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

// ---------- Suspeitos: a prateleira torta (SHADY, em src/shop.js) ----------
// Baratos demais. LEVAR compra e já liga; se não couber, tira o mais antigo.
// O primeiro que alguém leva rende o certificado de Suspeito (src/certificates.js).
const SHELF = { x: 64, y: 92 };
const SICK = { w: "M", l: "G", B: "g", Y: "G", C: "M", t: "v", r: "V", o: "v" };
const shadyX = (i) => 108 + i * 142;

function shelfArt() {
  const p = new Pix(436, 169).rect(0, 0, 435, 168, "k");
  p.shade(0, 0, 435, 168, "m", (x, y) => 0.8 - Math.hypot((x + 32 - 250) / 230, (y + 46 - 120) / 90));
  // Teia de aranha no canto e os fios da luz
  range(14).forEach((i) => p.line(0, i * 0, 26 - i * 2, i * 2, "h"));
  [10, 18, 26].forEach((r) => range(r + 1).forEach((i) => p.px(i, r - i, "s")));
  [[28, 60], [408, 62]].forEach(([x, y]) => p.line(x, 1, x, y + 10, "s", 1));
  // A tábua torta
  const [x0, y0, x1, y1] = [8, 72, 428, 80];
  p.poly([[x0, y0], [x1, y1], [x1, y1 + 7], [x0, y0 + 7]], "d")
    .poly([[x0, y0], [x1, y1], [x1, y1 + 2], [x0, y0 + 2]], "T")
    .poly([[x0, y0 + 7], [x1, y1 + 7], [x1, y1 + 9], [x0, y0 + 9]], "k");
  SHADY.forEach((item, i) => {
    const x = shadyX(i) - 32;
    const y = 74 + i * 2.6;
    const art = grow(textPix(item.icon).recolor(SICK), 4).outlined("k", 1);
    p.stamp(art, Math.round(x - art.width / 2), Math.round(y - art.height + 5));
    // Etiqueta pendurada com o preço
    const tag = new Pix(34, 16).rect(0, 0, 33, 15, "w", 2);
    label(tag, `${ICON.coin} ${item.price}`, 17, 8, { c: "k" });
    p.stamp(tag.outlined("k", 1), Math.round(x + 14), Math.round(y - 18));
    label(p, t(item.name), x, 100, { c: "M" });
    item.info.forEach((line, j) => label(p, t(line), x, 114 + j * 11, { c: "l" }));
  });
  return p.shade(0, 0, 435, 14, "k", 0.4);
}

function addShady({ waiting }) {
  addHint(t("Sem troca, sem garantia, sem nota."), waiting);
  k.add([
    k.z(20),
    {
      draw() {
        drawSpriteAt(picture("shady-shelf", shelfArt), SHELF.x, SHELF.y);
        // Quantos a pessoa tem, do lado de cada um
        SHADY.forEach((item, i) => {
          const stock = stockOf(item.id);
          if (!stock) return;
          drawText({
            text: `x${stock}`,
            pos: k.vec2(shadyX(i) * PX - 62, 236 + i * 5),
            scale: 2,
            color: isActive(item.id) ? YELLOW : GRAY,
            outline: true,
          });
        });
      },
    },
  ]);
  SHADY.forEach((item, i) => {
    const pos = k.vec2(shadyX(i) * PX, 388);
    addButton(t("LEVAR"), pos, () => {
      if (!buyPowerup(item.id)) {
        tooExpensive(item.price, pos);
        return;
      }
      bought("+1", pos.sub(0, 60));
      if (giveCertificate("suspect")) k.wait(0.9, () => openCertificate("suspect"));
    }, { width: 148, height: 40, tone: "orange", first: i === 1 });
  });
}
