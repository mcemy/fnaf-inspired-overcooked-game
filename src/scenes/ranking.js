import { k, C, WHITE, ORANGE, YELLOW, GRAY, drawText, frameAt, snap } from "../engine.js";
import { ICON } from "../icons.js";
import { t } from "../i18n.js";
import { box } from "../draw.js";
import { GAME_WIDTH } from "../config.js";
import {
  addBackdrop,
  addPanel,
  addLabel,
  addButton,
} from "../ui.js";
import { onArrows, onBack, onConfirm, onTabs } from "../nav.js";
import { getRanking, fetchGlobal, syncGlobal } from "../ranking.js";
import { dailyChallenge, playDaily } from "../daily.js";
import { enterScene, makeGoOnce } from "./common.js";

const CX = GAME_WIDTH / 2;
const TABS = [
  { mode: "solo", label: "SOLO" },
  { mode: "endless", label: "INFINITO" },
  { mode: "coop", label: "CO-OP" },
  // O desafio do dia (src/daily.js): a lista recomeça todo dia
  { mode: "daily", label: "HOJE" },
];

// Partidas deste aparelho, no mesmo formato das que vêm do servidor
function localEntries(mode, highlight) {
  return (getRanking()[mode] ?? []).map((entry) => ({
    name: entry.names?.[0] ?? "???",
    score: entry.score,
    stars: entry.stars,
    mine: entry.runId === highlight,
  }));
}

export function registerRankingScene() {
  // ==================== RANKING SCENE ====================
  k.scene("ranking", ({ mode = "solo", highlight = null } = {}) => {
    enterScene({ inGame: false });
    addBackdrop();
    addPanel(640, 470, k.vec2(CX, 252));

    addLabel(`${ICON.trophy} RANKING ${ICON.trophy}`, k.vec2(CX, 54), { scale: 2, color: ORANGE });

    const goTo = makeGoOnce();
    const switchTab = (next) => {
      if (next !== mode) goTo("ranking", { mode: next, highlight });
    };
    TABS.forEach((tab, i) => {
      addButton(t(tab.label), k.vec2(CX + (i - 1.5) * 146, 98), () => switchTab(tab.mode), {
        width: 136,
        height: 34,
        tone: tab.mode === mode ? "green" : "dim",
      });
    });

    // No desafio, o rodapé diz o que vale hoje
    const daily = mode === "daily" ? dailyChallenge() : null;
    const dailyText = daily
      ? t("Hoje: nível {n} com {twist}", { n: daily.level, twist: t(daily.twist.name) })
      : "";

    // Primeiro manda o que ficou na fila, para a lista já vir com as suas partidas
    let entries = null;
    let left = false;
    k.onSceneLeave(() => (left = true));
    syncGlobal()
      .catch(() => {})
      .then(() => fetchGlobal(mode, daily?.day))
      .then((list) => {
        if (left) return;
        entries = list;
        footer.text = daily ? dailyText : t("{trophy} Os melhores do mundo todo");
      })
      .catch(() => {
        if (left) return;
        entries = localEntries(mode, highlight);
        footer.text = t("{wifi} Sem o ranking global: só partidas deste aparelho");
      });
    const columns = { pos: CX - 260, name: CX - 210, score: CX + 150, stars: CX + 270 };
    const firstRow = 166;
    const rowHeight = 25;

    k.add([
      k.z(11),
      {
        draw() {
          const header = [
            ["#", columns.pos, "left"],
            [t("NOME"), columns.name, "left"],
            [t("PONTOS"), columns.score, "right"],
            // No infinito não há estrelas: conta pizzas
            [mode === "endless" ? ICON.pizza : ICON.star, columns.stars, "right"],
          ];
          header.forEach(([text, x, anchor]) => {
            drawText({ text, pos: k.vec2(x, 136), anchor, color: GRAY });
          });

          if (!entries) {
            drawText({
              text: t("Buscando") + ".".repeat(1 + frameAt(3, 3)),
              pos: k.vec2(CX, 260),
              color: YELLOW,
            });
            return;
          }

          if (entries.length === 0) {
            drawText({
              text: t("Ninguém aqui ainda. Bora jogar! {pizza}"),
              pos: k.vec2(CX, 260),
              color: GRAY,
            });
            return;
          }

          entries.forEach((entry, i) => {
            const y = firstRow + i * rowHeight;
            const { mine } = entry;
            const color = mine ? YELLOW : i === 0 ? ORANGE : WHITE;

            if (mine) box(CX - 290, snap(y) - 12, 580, 24, frameAt(3, 2) ? C.plum : C.dusk);

            const cells = [
              [t("{n}º", { n: i + 1 }), columns.pos, "left"],
              [entry.name, columns.name, "left"],
              [String(entry.score), columns.score, "right"],
              [entry.stars == null ? "-" : String(entry.stars), columns.stars, "right"],
            ];
            cells.forEach(([text, x, anchor]) => {
              drawText({ text, pos: k.vec2(x, y), anchor, color });
            });
          });
        },
      },
    ]);

    const footer = addLabel("", k.vec2(CX, 424), { color: GRAY });

    const goMenu = () => goTo("menu");
    addButton(t("VOLTAR"), k.vec2(daily ? CX - 112 : CX, 460), goMenu, {
      width: 200,
      height: 40,
      tone: "dim",
      first: !daily,
    });
    if (daily) {
      addButton(t("JOGAR"), k.vec2(CX + 112, 460), () => {
        if (left) return;
        left = true;
        playDaily();
      }, { width: 200, height: 40, tone: "green", first: true });
    }

    const step = (by) => {
      const i = TABS.findIndex((tab) => tab.mode === mode);
      switchTab(TABS[(i + by + TABS.length) % TABS.length].mode);
    };
    onArrows({ left: () => step(-1), right: () => step(1) });
    onTabs(step);
    onBack(goMenu);
    onConfirm(daily ? playDaily : goMenu);
  });
}
