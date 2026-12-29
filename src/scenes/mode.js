import { k, C, BLACK, GRAY, ORANGE, YELLOW, WHITE, drawText, drawSpriteAt } from "../engine.js";
import { t } from "../i18n.js";
import { playMusic } from "../audio.js";
import { onBack } from "../nav.js";
import { addBackdrop, addButton, addLabel, addLightFlicker, addPanel } from "../ui.js";
import { newRunId } from "../ranking.js";
import { lastMode, rememberMode, storyLevel } from "../story.js";
import { normalCard, storyCard } from "../story/cards.js";
import { enterScene, makeGoOnce, playLevel } from "./common.js";

// ==================== NORMAL OU HISTÓRIA ====================
// Depois de escolher como jogar, a pessoa escolhe o modo.
// next: "solo" (sozinho), "create" (criar sala) ou "local" (mesma tela).
// Quem entra numa sala não passa por aqui: vale o modo do host.
const CARD = { width: 392, height: 304, y: 256 };
const ART = { width: 362, height: 156, y: 116 };

export function registerModeScene() {
  k.scene("mode", ({ next = "solo" } = {}) => {
    enterScene({ inGame: false });
    playMusic("menu");
    addBackdrop();
    addLightFlicker();
    addPanel(900, 456, k.vec2(500, 264));
    addLabel(t("COMO VOCÊ QUER JOGAR?"), k.vec2(500, 68), { scale: 2, color: ORANGE });

    const goTo = makeGoOnce();
    const kind = next === "solo" ? "solo" : "crew";
    const level = storyLevel(kind);

    const choose = (mode) => () => {
      rememberMode(mode);
      const story = mode === "story";
      if (next === "create") goTo("lobby", { create: true, story });
      else if (next === "local") goTo("local", { story });
      else if (!story) goTo("levels");
      else playLevel({ level, totalScore: 0, stars: [], runId: newRunId(), story: true }, null, goTo);
    };

    const CARDS = [
      {
        mode: "normal",
        x: 292,
        name: "NORMAL",
        art: normalCard,
        text: ["Direto para a cozinha,", "sem historinha."],
        foot: next === "solo" ? t("ESCOLHA O NÍVEL") : t("COMEÇA NO NÍVEL 1"),
      },
      {
        mode: "story",
        x: 708,
        name: t("HISTÓRIA"),
        art: storyCard,
        text: ["Com cutscenes, do começo", "ao fim da pizzaria."],
        foot: t(level > 1 ? "CONTINUAR · NÍVEL {n}" : "COMEÇAR · NÍVEL {n}", { n: level }),
      },
    ];

    let selected = lastMode();
    CARDS.forEach((card) => {
      const sprite = card.art();
      const button = addButton("", k.vec2(card.x, CARD.y), choose(card.mode), {
        width: CARD.width,
        height: CARD.height,
        tone: "dim",
        first: card.mode === selected,
      });
      button.onHover(() => (selected = card.mode));
      button.onFocus = () => (selected = card.mode);
      button.onUpdate(() => (button.tone = selected === card.mode ? "green" : "dim"));
      k.add([
        k.z(21),
        {
          draw() {
            const on = selected === card.mode;
            const left = card.x - ART.width / 2;
            k.drawRect({ pos: k.vec2(left, ART.y), width: ART.width, height: ART.height, color: BLACK });
            drawSpriteAt(sprite, left + 2, ART.y + 2);
            drawText({ text: card.name, pos: k.vec2(card.x, 296), scale: 2, color: WHITE, outline: true });
            card.text.forEach((line, i) =>
              drawText({
                text: t(line),
                pos: k.vec2(card.x, 332 + i * 24),
                color: on ? WHITE : C.silver,
                outline: on,
              }),
            );
            drawText({ text: card.foot, pos: k.vec2(card.x, 388), color: YELLOW, outline: true });
          },
        },
      ]);
    });

    const back = () => goTo("menu");
    addButton(t("VOLTAR"), k.vec2(292, 450), back, { width: 200, height: 40, tone: "dim" });
    const note = t("No online, quem cria a sala escolhe");
    k.add([k.z(11), { draw: () => drawText({ text: note, pos: k.vec2(920, 450), anchor: "right", color: GRAY }) }]);
    onBack(back);
  });
}
