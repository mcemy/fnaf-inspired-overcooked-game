import { k, WHITE, ORANGE, GREEN, YELLOW, GRAY } from "../engine.js";
import { GAME_WIDTH } from "../config.js";
import {
  addBackdrop,
  addPanel,
  addLabel,
  addButton,
} from "../ui.js";
import { getRanking } from "../ranking.js";
import { enterScene, makeGoOnce } from "./common.js";

const CX = GAME_WIDTH / 2;
const DIM_BUTTON = k.rgb(90, 84, 120);
const TABS = [
  { mode: "solo", label: "SOLO" },
  { mode: "coop", label: "ONLINE" },
];

function entryName(entry) {
  const [first = "???", ...others] = entry.names ?? [];
  return others.length ? `${first} +${others.length}` : first;
}

export function registerRankingScene() {
  // ==================== RANKING SCENE ====================
  k.scene("ranking", ({ mode = "solo", highlight = null } = {}) => {
    enterScene({ inGame: false });
    addBackdrop({ dim: 0.6 });
    addPanel(640, 460, k.vec2(CX, 250));

    addLabel("🏆 RANKING", k.vec2(CX, 54), { size: 36, color: ORANGE });

    const goTo = makeGoOnce();
    const switchTab = (next) => {
      if (next !== mode) goTo("ranking", { mode: next, highlight });
    };
    TABS.forEach((tab, i) => {
      addButton(tab.label, k.vec2(CX + (i === 0 ? -90 : 90), 98), () => switchTab(tab.mode), {
        width: 160,
        height: 34,
        size: 18,
        color: tab.mode === mode ? GREEN : DIM_BUTTON,
      });
    });

    const entries = getRanking()[mode];
    const columns = { pos: CX - 260, name: CX - 210, score: CX + 150, stars: CX + 270 };
    const firstRow = 166;
    const rowHeight = 25;

    k.add([
      k.z(11),
      {
        draw() {
          const header = [
            ["#", columns.pos, "left"],
            ["NOME", columns.name, "left"],
            ["PONTOS", columns.score, "right"],
            ["⭐", columns.stars, "right"],
          ];
          header.forEach(([text, x, anchor]) => {
            k.drawText({
              text,
              pos: k.vec2(x, 136),
              size: 14,
              anchor,
              color: GRAY,
            });
          });

          if (entries.length === 0) {
            k.drawText({
              text: "Ninguém aqui ainda. Bora jogar! 🍕",
              pos: k.vec2(CX, 260),
              size: 18,
              anchor: "center",
              color: GRAY,
            });
            return;
          }

          entries.forEach((entry, i) => {
            const y = firstRow + i * rowHeight;
            const mine = highlight && entry.runId === highlight;
            const color = mine ? YELLOW : i === 0 ? ORANGE : WHITE;

            if (mine) {
              k.drawRect({
                pos: k.vec2(CX, y),
                width: 580,
                height: rowHeight - 3,
                radius: 6,
                anchor: "center",
                color: YELLOW,
                opacity: 0.12 + Math.sin(k.time() * 5) * 0.06,
              });
            }

            const cells = [
              [`${i + 1}º`, columns.pos, "left"],
              [entryName(entry), columns.name, "left"],
              [String(entry.score), columns.score, "right"],
              [entry.stars == null ? "-" : String(entry.stars), columns.stars, "right"],
            ];
            cells.forEach(([text, x, anchor]) => {
              k.drawText({ text, pos: k.vec2(x, y), size: 17, anchor, color });
            });
          });
        },
      },
    ]);

    addLabel("Salvo neste aparelho, igual fliperama 🕹️", k.vec2(CX, 424), {
      size: 14,
      color: GRAY,
    });

    const goMenu = () => goTo("menu");
    addButton("VOLTAR", k.vec2(CX, 460), goMenu, {
      width: 200,
      height: 40,
      size: 20,
      color: DIM_BUTTON,
    });

    const other = () => switchTab(mode === "solo" ? "coop" : "solo");
    k.onKeyPress("left", other);
    k.onKeyPress("right", other);
    k.onKeyPress(["escape", "space", "enter"], goMenu);
  });
}
