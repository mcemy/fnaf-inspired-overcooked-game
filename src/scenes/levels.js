import { k, C, ORANGE, YELLOW, GRAY, RED, PURPLE, atPixel, drawText, drawSpriteAt, frameAt } from "../engine.js";
import { ICON } from "../icons.js";
import { t } from "../i18n.js";
import { GAME_WIDTH, LEVELS, levelSettings } from "../config.js";
import { settings } from "../settings.js";
import { playSfx, playMusic } from "../audio.js";
import { box, drawFreddy } from "../draw.js";
import { drawAnimatronic, eyePositions } from "../animatronics.js";
import { addBackdrop, addPanel, addLabel, addButton, showFeedback } from "../ui.js";
import { onArrows, onBack, onConfirm, onTabs } from "../nav.js";
import { newRunId } from "../ranking.js";
import { reachedLevel, bestStars, nightmareStars } from "../progress.js";
import { nightmareSettings } from "../nightmare.js";
import { drawPlush } from "../apparitions.js";
import { enterScene, makeGoOnce, starRow, addCoinCounter, playLevel } from "./common.js";
import { Pix } from "../pixel.js";
import { textPix } from "../font.js";
import { freddy, spr, put, shadow, grow, range, picture } from "../story/kit.js";
import { manager } from "../story/art.js";

const CX = GAME_WIDTH / 2;
const COLUMNS = 5;
const ROWS = [176, 346];
const CARD = { width: 138, height: 162, gap: 146 };
// A fase secreta fica fixa na direita, num cartão da altura das duas fileiras, em
// todas as páginas
const SECRET = LEVELS.length + 1;
const TALL = { width: CARD.width, height: ROWS[1] - ROWS[0] + CARD.height };
const MIDDLE = (ROWS[0] + ROWS[1]) / 2;
const cardX = (column) => CX + (column - COLUMNS / 2) * CARD.gap;
// 10 níveis por página. Página com 5 ou menos: cartões altos, numa fileira só.
const PAGE = COLUMNS * 2;
const PAGES = Math.ceil(LEVELS.length / PAGE);
const pageOf = (level) => Math.floor((level - 1) / PAGE);
const levelsOf = (page) => LEVELS.map((_, i) => i + 1).filter((level) => pageOf(level) === page);
// Arrastar o dedo mais que isso passa a página
const SWIPE = 70;

export function registerLevelsScene() {
  // ==================== ESCOLHER O NÍVEL ====================
  // Só dá para jogar até onde a pessoa já chegou. No Normal com mais gente, quem cria a
  // partida escolhe aqui também, entre os que já abriu: session (sala online, só o host)
  // ou roster (mesma tela, src/scenes/local.js).
  k.scene("levels", ({ session = null, roster = null } = {}) => {
    const crew = Boolean(session || roster);
    const people = session ? session.players.length : roster ? roster.length : 1;
    enterScene({ inGame: false });
    playMusic("menu");
    addBackdrop();
    addPanel(900, 456, k.vec2(CX, 264));
    addLabel(t("ESCOLHA O NÍVEL"), k.vec2(CX, 64), { scale: 2, color: ORANGE });
    addCoinCounter();

    const reached = reachedLevel();
    // Já começa no último aberto, na página dele. O tutorial é no nível 1.
    let selected = settings.tutorialDone ? reached : 1;
    let page = pageOf(selected);

    const secretFound = nightmareStars() !== null;

    const goTo = makeGoOnce();
    const play = (level) => {
      if (level === null) return;
      // O pesadelo é só de quem joga sozinho
      if (level === SECRET && crew) {
        playSfx("error");
        showFeedback(t("Só jogando sozinho!"), k.vec2(cardX(COLUMNS), MIDDLE), { color: RED, duration: 1.4 });
        return;
      }
      playSfx("start");
      const data = { level, totalScore: 0, stars: [], runId: newRunId() };
      if (level === SECRET) goTo("game", { nightmare: true });
      else if (session) playLevel(data, session);
      else if (roster) playLevel({ ...data, local: true, roster }, null, goTo);
      else goTo("game", data);
    };
    const isOpen = (level) => (level === SECRET ? secretFound : level >= 1 && level <= reached);
    const select = (level) => {
      if (level === selected || !isOpen(level)) return;
      if (level !== SECRET && pageOf(level) !== page) showPage(pageOf(level), level);
      selected = level;
      playSfx("blip");
    };

    // ---------- Páginas ----------
    // Os cartões de cada página ficam numa camada que é trocada inteira
    let layer = null;
    function showPage(next, choose = null) {
      layer?.destroy();
      page = next;
      layer = k.add([k.pos(0, 0), k.z(20)]);
      const levels = levelsOf(page);
      const tall = levels.length <= COLUMNS && page > 0;
      // Na página nova vale o último aberto dela (ou o pedido, ou a fase secreta)
      const open = levels.filter((level) => isOpen(level));
      selected = choose ?? (selected === SECRET ? SECRET : open.at(-1) ?? (secretFound ? SECRET : null));
      levels.forEach((level, i) => {
        const pos = tall ? k.vec2(cardX(i), MIDDLE) : k.vec2(cardX(i % COLUMNS), ROWS[Math.floor(i / COLUMNS)]);
        addLevelCard({ level, pos, size: tall ? TALL : CARD, tall });
      });
    }
    const flip = (step) => {
      const next = page + step;
      if (next < 0 || next >= PAGES) return;
      playSfx("blip");
      showPage(next);
    };

    function addLevelCard({ level, pos, size, tall }) {
      const { host } = LEVELS[level - 1];
      const locked = level > reached;
      const press = () => {
        if (!locked) {
          play(level);
          return;
        }
        playSfx("error");
        showFeedback(t("Passe do nível {n} primeiro!", { n: level - 1 }), pos, {
          color: RED,
          duration: 1.4,
        });
      };
      const card = addButton("", pos, () => tap(press), { ...size, tone: "dim", first: level === selected, parent: layer });
      card.onHover(() => select(level));
      card.onFocus = () => select(level);
      card.onUpdate(() => (card.tone = level === selected ? "green" : "dim"));
      addCardArt({ parent: layer, card, pos, level, host, locked, size, tall, isSelected: () => level === selected });
    }

    // ---------- Teclado: as setas andam pelos cartões e passam a página nas pontas ----------
    const next = () => {
      if (selected === SECRET || selected === null) {
        if (page < PAGES - 1) flip(1);
        return;
      }
      const after = selected + 1;
      select(isOpen(after) && pageOf(after) === page ? after : SECRET);
    };
    const previous = () => {
      const open = levelsOf(page).filter((level) => isOpen(level));
      if (selected === SECRET || selected === null) select(open.at(-1) ?? null);
      else if (selected > 1) select(selected - 1);
    };
    const jump = (rows) => {
      if (selected === SECRET || selected === null) return;
      const to = selected + rows * COLUMNS;
      if (pageOf(to) === page && to >= 1 && to < SECRET) select(to);
    };

    // ---------- Toque: arrastar para o lado passa a página ----------
    // Um toque que vira arrasto não aperta o cartão onde começou
    let downAt = null;
    let pending = null;
    const tap = (fn) => (k.isMouseDown() ? (pending = fn) : fn());
    k.onMousePress(() => (downAt = k.mousePos()));
    k.onMouseRelease(() => {
      const dx = downAt ? k.mousePos().x - downAt.x : 0;
      const fn = pending;
      [downAt, pending] = [null, null];
      if (Math.abs(dx) > SWIPE) flip(dx < 0 ? 1 : -1);
      else fn?.();
    });

    showPage(page, selected);

    const secretPos = k.vec2(cardX(COLUMNS), MIDDLE);
    const pressSecret = () => {
      if (secretFound) {
        play(SECRET);
        return;
      }
      playSfx("glitch");
      showFeedback(t("Tem alguém\nnos cantos\nda cozinha"), secretPos, {
        color: YELLOW,
        duration: 2.5,
        rise: false,
      });
    };
    const secretCard = addButton("", secretPos, () => tap(pressSecret), { ...TALL, tone: "dim" });
    secretCard.onHover(() => select(SECRET));
    secretCard.onFocus = () => select(SECRET);
    secretCard.onUpdate(() => (secretCard.tone = selected === SECRET ? "green" : "dim"));
    addSecretArt({ card: secretCard, pos: secretPos, found: secretFound });

    // Setas dos lados e bolinhas das páginas (só com mais de uma)
    if (PAGES > 1) {
      [-1, 1].forEach((step) => {
        const arrow = addButton("", k.vec2(CX + step * 454, MIDDLE), () => flip(step), { width: 36, height: 84, tone: "dim" });
        arrow.onUpdate(() => (arrow.tone = page + step >= 0 && page + step < PAGES ? "orange" : "dim"));
        k.add([
          k.z(21),
          {
            draw() {
              const usable = arrow.tone === "orange";
              const x = arrow.pos.x - step * 6;
              const y = arrow.pos.y + (arrow.pressed ? 4 : 0);
              k.drawTriangle({
                p1: k.vec2(x - step * 8, y - 14),
                p2: k.vec2(x - step * 8, y + 14),
                p3: k.vec2(x + step * 10, y),
                color: usable ? C.white : C.haze,
              });
            },
          },
        ]);
      });
      k.add([
        k.z(11),
        {
          draw() {
            for (let i = 0; i < PAGES; i++) box(686 + i * 22, 62, 8, 8, i === page ? YELLOW : C.haze);
          },
        },
      ]);
    }

    k.add([
      k.z(11),
      {
        draw() {
          if (selected === null) return;
          const secret = selected === SECRET;
          const { maxTime, thresholds } = secret ? nightmareSettings() : levelSettings(selected, people);
          const clock = `${Math.floor(maxTime / 60)}:${String(maxTime % 60).padStart(2, "0")}`;
          const goal = t(secret ? "{moon} PESADELO · meta: {n} receitas pra {star}" : "NÍVEL {level} · meta: {n} receitas pra {star}", {
            level: selected,
            n: thresholds[0],
          });
          drawText({
            text: `${goal} · ${ICON.clock} ${clock}`,
            pos: k.vec2(76, 460),
            anchor: "left",
            color: YELLOW,
          });
        },
      },
    ]);

    // Com mais gente, volta para a sala (a loja fica lá)
    const back = () => (session ? goTo("lobby", { session }) : roster ? goTo("local") : goTo("menu"));
    const shop = () => goTo("shop", { tab: "powerups", back: "levels" });
    if (!crew) addButton(t("{cart} LOJA"), k.vec2(682, 460), shop, { width: 156, height: 40, tone: "blue" });
    addButton(t("VOLTAR"), k.vec2(844, 460), back, { width: 156, height: 40, tone: "dim" });

    const arrows = { left: previous, right: next, up: () => jump(-1), down: () => jump(1) };
    onArrows(arrows);
    k.onKeyPress("a", arrows.left);
    k.onKeyPress("d", arrows.right);
    k.onKeyPress("w", arrows.up);
    k.onKeyPress("s", arrows.down);
    k.onKeyPress(["q", "pageup"], () => flip(-1));
    k.onKeyPress(["e", "pagedown"], () => flip(1));
    // L1 e R1 no controle
    onTabs(flip);
    onConfirm(() => play(selected));
    onBack(back);
  });
}

// Aberto: número, quem espera lá dentro e as melhores estrelas.
// Trancado: tudo escuro, só com os olhos brilhando.
function addCardArt({ parent, card, pos, level, host, locked, size, tall, isSelected }) {
  const freddy = host === "freddy";
  const actor = { type: host, x: 0, y: 0, dir: 1, facing: 1, state: "walk", moving: false };
  const eyes = freddy ? [k.vec2(-6, -20), k.vec2(8, -20)] : eyePositions(actor);

  const { width, height } = size;
  parent.add([
    k.z(21),
    {
      draw() {
        const sink = card.pressed ? 4 : 0;
        atPixel(pos, () => {
          k.pushTransform();
          k.pushTranslate(pos.x, pos.y + sink);
          if (tall) {
            drawOvertime(level, locked, height);
          } else if (locked) {
            box(-width / 2 + 4, -height / 2 + 4, width - 8, height - 8, C.ink);
            // Piscam cada um no seu tempo
            if (frameAt(4, 18, level * 5)) eyes.forEach((eye) => drawEye(eye.x, eye.y + 14));
            drawText({ text: ICON.lock, pos: k.vec2(0, height / 2 - 23) });
          } else {
            k.pushTransform();
            k.pushTranslate(0, 14);
            if (freddy) drawFreddy({ skin: "shadow", moving: isSelected() });
            else drawAnimatronic({ ...actor, moving: isSelected() });
            k.popTransform();
            drawText({ text: starRow(bestStars(level)), pos: k.vec2(0, height / 2 - 23), outline: true });
          }
          drawText({
            text: level,
            pos: k.vec2(-58, -height / 2 + 23),
            scale: 2,
            anchor: "left",
            color: locked ? GRAY : undefined,
            outline: true,
          });
          k.popTransform();
        });
      },
    },
  ]);
}

// Interrogações espalhadas pelo cartão: [x, y, tamanho]
const MARKS = [[-36, -122, 3], [30, -134, 2], [6, -84, 6], [-44, -42, 2], [42, -30, 4], [-22, 2, 4], [34, 36, 2], [-46, 60, 3], [18, 78, 5], [-20, 118, 2], [48, 116, 3]];

// Escondida: só interrogações. Achada: a pelúcia, de olho no mouse.
function addSecretArt({ card, pos, found }) {
  const { width, height } = TALL;
  k.add([
    k.z(21),
    {
      draw() {
        const sink = card.pressed ? 4 : 0;
        atPixel(pos, () => {
          k.pushTransform();
          k.pushTranslate(pos.x, pos.y + sink);
          box(-width / 2 + 4, -height / 2 + 4, width - 8, height - 8, C.ink);
          if (found) {
            drawText({ text: ICON.moon, pos: k.vec2(0, -112), scale: 3 });
            drawText({ text: t("PESADELO"), pos: k.vec2(0, -58), color: PURPLE });
            drawPlush({ x: 0, y: 30 }, k.mousePos().sub(pos));
            drawText({ text: starRow(nightmareStars()), pos: k.vec2(0, 128), outline: true });
          } else {
            MARKS.forEach(([x, y, scale], i) => {
              // De vez em quando uma delas acende
              const lit = frameAt(3, MARKS.length * 2) === (i * 7) % (MARKS.length * 2);
              drawText({ text: "?", pos: k.vec2(x, y), scale, color: lit ? YELLOW : i % 3 ? C.haze : PURPLE });
            });
          }
          k.popTransform();
        });
      },
    },
  ]);
}

function drawEye(x, y) {
  box(x - 4, y - 2, 8, 4, C.wine);
  box(x - 2, y - 4, 4, 8, C.wine);
  box(x - 2, y - 2, 4, 4, RED);
}

// ==================== CARTÕES DA HORA EXTRA ====================
// Os níveis 11 a 15 não têm um animatrônico na porta: cada um mostra o que muda.
// Cada desenho tem 68x80, com o meio em (34, 44).
const skates = (p, x, y) =>
  [-7, 3].forEach((dx) => p.rect(x + dx - 1, y, x + dx + 6, y + 1, "t").rect(x + dx - 1, y + 2, x + dx + 1, y + 4, "k").rect(x + dx + 4, y + 2, x + dx + 6, y + 4, "k").px(x + dx, y + 3, "w").px(x + dx + 5, y + 3, "w"));
const OVERTIME_ART = {
  11(p, x, y) {
    range(6).forEach((i) => p.rect(x - 30 + (i % 3) * 4, y - 30 + i * 11, x - 14 + (i % 2) * 6, y - 30 + i * 11, i % 2 ? "Y" : "C"));
    put(p, freddy("classic", 4), x + 5, y + 21);
    skates(p, x + 5, y + 21);
    shadow(p, x + 5, y + 28, 14);
  },
  12(p, x, y) {
    p.stamp(grow(textPix(ICON.pizza), 4).outlined("k", 1), x - 22, y - 26);
    const tag = new Pix(34, 18).rect(0, 0, 33, 17, "t", 2).rect(1, 1, 32, 16, "r", 2);
    const two = textPix("2x1", "y");
    tag.stamp(two, 17 - Math.floor(two.width / 2), 3);
    p.stamp(tag.outlined("k", 1), x - 8, y + 8);
  },
  13(p, x, y) {
    p.stamp(spr("station-sauce"), x - 30, y - 34).stamp(spr("station-oven", 2), x - 12, y + 2);
    const arc = (cx, cy, from, to, tip) => {
      range(16).forEach((i) => {
        const a = from + ((to - from) * i) / 15;
        p.rect(cx + Math.cos(a) * 13 - 1, cy + Math.sin(a) * 13 - 1, cx + Math.cos(a) * 13 + 1, cy + Math.sin(a) * 13 + 1, "y");
      });
      p.poly(tip, "y");
    };
    arc(x + 14, y - 12, -Math.PI / 2, 0.1, [[x + 20, y - 11], [x + 33, y - 11], [x + 27, y - 3]]);
    arc(x - 16, y + 16, Math.PI / 2, Math.PI + 0.1, [[x - 35, y + 16], [x - 23, y + 16], [x - 29, y + 8]]);
  },
  14(p, x, y) {
    // De cabeça para baixo
    const a = freddy("classic", 0);
    const f = new Pix(a.width, a.height);
    range(a.height).forEach((j) => range(a.width).forEach((i) => f.px(i, j, a.get(a.width - 1 - i, a.height - 1 - j))));
    put(p, f, x, y + 18);
    range(26).forEach((i) => {
      const [r, turn] = [i * 0.9, i * 0.62];
      const [a1, b1] = [x + Math.cos(turn) * r * 1.15, y - 2 + Math.sin(turn) * r * 1.15];
      if (r > 14) p.rect(a1 - 1, b1 - 1, a1 + 1, b1 + 1, i % 2 ? "v" : "R");
    });
    [[-20, -30], [18, -28], [-24, 24], [22, 22]].forEach(([dx, dy]) => p.stamp(textPix(ICON.star), x + dx - 5, y + dy - 6));
  },
  15(p, x, y) {
    p.rect(x - 32, y - 40, x + 32, y + 32, "k").rect(x - 18, y - 36, x + 18, y + 32, "y").shade(x - 18, y - 36, x + 18, y + 32, "a", (a, b) => Math.hypot((a - x) / 18, (b - y) / 36) - 0.4);
    const m = manager();
    const small = new Pix(37, 50);
    range(50).forEach((j) => range(37).forEach((i) => small.px(i, j, m.get(i * 2, j * 2) ? "k" : null)));
    p.stamp(small, x - 18, y - 17);
    [[-27, -22, "R"], [-27, 4, "r"], [26, -26, "a"], [26, 0, "Y"], [-27, 24, "w"], [26, 22, "r"]].forEach(([dx, dy, c]) =>
      p.rect(x + dx - 3, y + dy, x + dx - 2, y + dy + 1, c).rect(x + dx + 2, y + dy, x + dx + 3, y + dy + 1, c));
  },
};

// Desenhado no meio do cartão (o transform já está no meio dele)
function drawOvertime(level, locked, height) {
  const name = LEVELS[level - 1].name ?? "";
  if (locked) {
    box(-CARD.width / 2 + 4, -height / 2 + 4, CARD.width - 8, height - 8, C.ink);
    // Dois olhinhos no escuro
    if (frameAt(4, 18, level * 5)) [-8, 8].forEach((x) => drawEye(x, -37));
    drawText({ text: ICON.lock, pos: k.vec2(0, height / 2 - 23) });
  } else {
    const art = OVERTIME_ART[level];
    if (art) drawSpriteAt(picture(`overtime-card-${level}`, () => {
      const p = new Pix(68, 80);
      art(p, 34, 44);
      return p;
    }), -68, -33 - 88);
    drawText({ text: starRow(bestStars(level)), pos: k.vec2(0, height / 2 - 23), outline: true });
  }
  drawText({ text: t(name), pos: k.vec2(0, 91), color: locked ? GRAY : undefined, outline: !locked, align: "center" });
}
