import { k, C, ORANGE, YELLOW, GRAY, RED, PURPLE, atPixel, drawText, frameAt } from "../engine.js";
import { ICON } from "../icons.js";
import { t } from "../i18n.js";
import { GAME_WIDTH, LEVELS, levelSettings } from "../config.js";
import { settings } from "../settings.js";
import { playSfx, playMusic } from "../audio.js";
import { box, drawFreddy } from "../draw.js";
import { drawAnimatronic, eyePositions } from "../animatronics.js";
import { addBackdrop, addPanel, addLabel, addButton, showFeedback } from "../ui.js";
import { onArrows, onBack, onConfirm } from "../nav.js";
import { newRunId } from "../ranking.js";
import { reachedLevel, bestStars, nightmareStars } from "../progress.js";
import { nightmareSettings } from "../nightmare.js";
import { drawPlush } from "../apparitions.js";
import { enterScene, makeGoOnce, starRow, addCoinCounter } from "./common.js";

const CX = GAME_WIDTH / 2;
const COLUMNS = 5;
const ROWS = [176, 346];
const CARD = { width: 138, height: 162, gap: 146 };
// A fase secreta fica no fim, num cartão da altura das duas fileiras
const SECRET = LEVELS.length + 1;
const SECRET_CARD = { width: CARD.width, height: ROWS[1] - ROWS[0] + CARD.height };
const cardX = (column) => CX + (column - COLUMNS / 2) * CARD.gap;

export function registerLevelsScene() {
  // ==================== ESCOLHER O NÍVEL (solo) ====================
  // Só dá para jogar até onde a pessoa já chegou
  k.scene("levels", () => {
    enterScene({ inGame: false });
    playMusic("menu");
    addBackdrop();
    addPanel(900, 456, k.vec2(CX, 264));
    addLabel(t("ESCOLHA O NÍVEL"), k.vec2(CX, 64), { scale: 2, color: ORANGE });
    addCoinCounter();

    const reached = reachedLevel();
    // Já começa no último aberto. O tutorial é no nível 1.
    let selected = settings.tutorialDone ? reached : 1;

    const secretFound = nightmareStars() !== null;

    const goTo = makeGoOnce();
    const play = (level) => {
      playSfx("start");
      if (level === SECRET) goTo("game", { nightmare: true });
      else goTo("game", { level, totalScore: 0, stars: [], runId: newRunId() });
    };
    const isOpen = (level) => (level === SECRET ? secretFound : level >= 1 && level <= reached);
    const select = (level) => {
      if (level === selected || !isOpen(level)) return;
      selected = level;
      playSfx("blip");
    };
    // Do último nível aberto pula para a fase secreta, e volta
    const next = () => select(isOpen(selected + 1) ? selected + 1 : SECRET);
    const previous = () => select(selected === SECRET ? reached : selected - 1);
    const jump = (rows) => selected !== SECRET && selected + rows * COLUMNS < SECRET && select(selected + rows * COLUMNS);

    LEVELS.forEach(({ host }, i) => {
      const level = i + 1;
      const locked = level > reached;
      const pos = k.vec2(cardX(i % COLUMNS), ROWS[Math.floor(i / COLUMNS)]);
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
      const card = addButton("", pos, press, { ...CARD, tone: "dim", first: level === selected });
      card.onHover(() => select(level));
      card.onFocus = () => select(level);
      card.onUpdate(() => (card.tone = level === selected ? "green" : "dim"));
      addCardArt({ card, pos, level, host, locked, isSelected: () => level === selected });
    });

    const secretPos = k.vec2(cardX(COLUMNS), (ROWS[0] + ROWS[1]) / 2);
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
    const secretCard = addButton("", secretPos, pressSecret, { ...SECRET_CARD, tone: "dim" });
    secretCard.onHover(() => select(SECRET));
    secretCard.onFocus = () => select(SECRET);
    secretCard.onUpdate(() => (secretCard.tone = selected === SECRET ? "green" : "dim"));
    addSecretArt({ card: secretCard, pos: secretPos, found: secretFound });

    k.add([
      k.z(11),
      {
        draw() {
          const secret = selected === SECRET;
          const { maxTime, thresholds } = secret ? nightmareSettings() : levelSettings(selected, 1);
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

    const back = () => goTo("menu");
    const shop = () => goTo("shop", { tab: "powerups", back: "levels" });
    addButton(t("{cart} LOJA"), k.vec2(682, 460), shop, { width: 156, height: 40, tone: "blue" });
    addButton(t("VOLTAR"), k.vec2(844, 460), back, { width: 156, height: 40, tone: "dim" });

    const arrows = { left: previous, right: next, up: () => jump(-1), down: () => jump(1) };
    onArrows(arrows);
    k.onKeyPress("a", arrows.left);
    k.onKeyPress("d", arrows.right);
    k.onKeyPress("w", arrows.up);
    k.onKeyPress("s", arrows.down);
    onConfirm(() => play(selected));
    onBack(back);
  });
}

// Aberto: número, quem espera lá dentro e as melhores estrelas.
// Trancado: tudo escuro, só com os olhos brilhando.
function addCardArt({ card, pos, level, host, locked, isSelected }) {
  const freddy = host === "freddy";
  const actor = { type: host, x: 0, y: 0, dir: 1, facing: 1, state: "walk", moving: false };
  const eyes = freddy ? [k.vec2(-6, -20), k.vec2(8, -20)] : eyePositions(actor);

  k.add([
    k.z(21),
    {
      draw() {
        const sink = card.pressed ? 4 : 0;
        atPixel(pos, () => {
          k.pushTransform();
          k.pushTranslate(pos.x, pos.y + sink);
          if (locked) {
            box(-CARD.width / 2 + 4, -CARD.height / 2 + 4, CARD.width - 8, CARD.height - 8, C.ink);
            // Piscam cada um no seu tempo
            if (frameAt(4, 18, level * 5)) eyes.forEach((eye) => drawEye(eye.x, eye.y + 14));
            drawText({ text: ICON.lock, pos: k.vec2(0, 58) });
          } else {
            k.pushTransform();
            k.pushTranslate(0, 14);
            if (freddy) drawFreddy({ skin: "shadow", moving: isSelected() });
            else drawAnimatronic({ ...actor, moving: isSelected() });
            k.popTransform();
            drawText({ text: starRow(bestStars(level)), pos: k.vec2(0, 58), outline: true });
          }
          drawText({
            text: level,
            pos: k.vec2(-58, -58),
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
  const { width, height } = SECRET_CARD;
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
