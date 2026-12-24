import {
  k,
  C,
  WHITE,
  ORANGE,
  GREEN,
  RED,
  YELLOW,
  BLUE,
  PURPLE,
  GRAY,
  playerColor,
  drawText,
  drawSpriteAt,
  frameAt,
  snap,
} from "../engine.js";
import { ICON } from "../icons.js";
import { t } from "../i18n.js";
import {
  GAME_WIDTH,
  GAME_HEIGHT,
  LEVELS,
  STAR_THRESHOLDS,
} from "../config.js";
import { playSfx, playScreech, playMusic } from "../audio.js";
import { burstStatic } from "../crt.js";
import { box } from "../draw.js";
import {
  addBackdrop,
  addPanel,
  addLabel,
  addButton,
  addStars,
  addKeyHint,
} from "../ui.js";
import {
  recordRun,
  bestScore,
  newRunId,
  getPlayerName,
  getRanking,
  submitGlobal,
  fetchGlobal,
} from "../ranking.js";
import { earnTickets } from "../shop.js";
import {
  enterScene,
  bindSession,
  starRow,
  makeGoOnce,
  startLevelForAll,
  backToLobby,
  leaveRoom,
} from "./common.js";

const CX = GAME_WIDTH / 2;
const MEDALS = [ICON.medal1, ICON.medal2, ICON.medal3];

const sum = (list) => list.reduce((total, n) => total + n, 0);

// ==================== RANKING ====================
// Solo: uma linha por partida. Online: uma linha por pessoa da sala, com os
// pontos que ela fez (quem ajudou numa pizza divide os pontos da entrega).
// Devolve a linha para mostrar já (deste aparelho) e, em `global`, a promessa da
// posição entre todo mundo.
function saveRun(data, score, stars) {
  const totalStars = sum(stars);

  if (!data.session) {
    const name = getPlayerName();
    const mode = data.endless ? "endless" : "solo";
    const position = recordRun({
      runId: data.runId,
      mode,
      names: [name || "???"],
      score,
      stars: totalStars,
    });
    const run = { mode, runId: data.runId, name, score, stars: totalStars };
    return { ...rankingLine(position, mode), global: submitGlobal(run) };
  }

  // Cada um manda só a própria pontuação para o ranking global
  let mine = null;
  let global = Promise.resolve(null);
  (data.standings ?? []).forEach((entry) => {
    const runId = `${data.runId}:${entry.id}`;
    const position = recordRun({
      runId,
      mode: "coop",
      names: [entry.name],
      score: entry.points,
      stars: totalStars,
    });
    if (entry.id !== data.session.selfId) return;
    mine = position;
    global = submitGlobal({
      mode: "coop",
      runId,
      name: entry.name,
      score: entry.points,
      stars: totalStars,
    });
  });
  return { ...rankingLine(mine, "coop"), global };
}

// Os pontos do nível viram tickets da loja. Na sala, cada um ganha pelos próprios pontos.
function payTickets(data) {
  const mine = data.session
    ? data.levelBoard?.find((e) => e.id === data.session.selfId)?.points
    : data.score;
  const earned = earnTickets(mine ?? 0);
  if (earned) k.wait(0.3, () => playSfx("tickets"));
  return t("+{n} {ticket} tickets", { n: earned });
}

// Mostra a posição do aparelho e troca pela global quando ela chega
function addRankingLine(ranking, y) {
  const label = addLabel(ranking.text, k.vec2(CX, y), { color: ranking.color });
  ranking.global.then((position) => {
    if (!position || !label.exists()) return;
    label.color = position === 1 ? WHITE : YELLOW;
    label.text =
      position === 1
        ? t("{star} RECORDE MUNDIAL! {star}")
        : t("{trophy} {n}º lugar no ranking global!", { n: position });
  });
}

function rankingLine(position, mode) {
  if (position === 1) return { text: t("{star} NOVO RECORDE! {star}"), color: WHITE };
  if (position) {
    return { text: t("{trophy} {n}º lugar no ranking!", { n: position }), color: YELLOW };
  }
  const best = bestScore(mode);
  return {
    text: best > 0 ? t("Recorde: {score}", { score: best }) : t("Ainda sem recorde"),
    color: GRAY,
  };
}

// Tabela de jogadores: posição (medalha no top 3), nome na cor do chapéu,
// pizzas em que ajudou e pontos
function addBoard(entries, { y, gap = 26, highlight = null }) {
  k.add([
    k.z(12),
    {
      draw() {
        entries.forEach((entry, i) => {
          const rowY = y + i * gap;
          const mine = highlight && highlight(entry);
          if (mine) box(CX - 236, snap(rowY) - 12, 472, 24, frameAt(3, 2) ? C.plum : C.dusk);
          const nameColor = playerColor(entry.color) ?? (mine ? YELLOW : WHITE);
          const cells = [
            [MEDALS[i] ?? t("{n}º", { n: i + 1 }), CX - 215, "left", WHITE],
            [entry.name, CX - 165, "left", nameColor],
            [entry.pizzas != null ? `${ICON.pizza} ${entry.pizzas}` : "", CX + 95, "right", GRAY],
            [`${entry.points} pts`, CX + 215, "right", mine ? YELLOW : ORANGE],
          ];
          cells.forEach(([text, x, anchor, color]) => {
            drawText({ text, pos: k.vec2(x, rowY), anchor, color });
          });
        });
      },
    },
  ]);
}

// Ranking salvo no aparelho, no mesmo formato da tabela de jogadores
function localBoard(mode, limit, highlight) {
  return getRanking()[mode].slice(0, limit).map((entry) => {
    const [first = "???", ...others] = entry.names ?? [];
    return {
      mine: entry.runId === highlight,
      name: others.length ? `${first} +${others.length}` : first,
      points: entry.score,
    };
  });
}

// Quem não é host só espera o host decidir
function addWaitingForHost(y) {
  const label = addLabel("", k.vec2(CX, y), { color: YELLOW });
  label.onUpdate(() => {
    label.text = t("Esperando o host") + ".".repeat(1 + frameAt(2, 3));
  });
  return label;
}

function addLeaveRoom(session, y) {
  addButton(t("SAIR DA SALA"), k.vec2(CX, y), () => leaveRoom(session), {
    width: 220,
    height: 38,
    tone: "dim",
  });
  k.onKeyPress("escape", () => leaveRoom(session));
}

function addConfetti() {
  const colors = [ORANGE, GREEN, RED, YELLOW, BLUE, PURPLE, C.pink];
  k.loop(0.05, () => {
    const color = k.choose(colors);
    const speed = k.rand(90, 200);
    const start = k.rand(0, GAME_WIDTH);
    const phase = k.rand(0, 6);
    let y = -10;
    k.add([
      k.z(5),
      {
        update() {
          y += speed * k.dt();
          if (y > GAME_HEIGHT) this.destroy();
        },
        draw() {
          // Papel girando: alterna entre deitado e em pé
          const x = snap(start + Math.sin(y / 40 + phase) * 16);
          const flat = Math.floor(y / 24 + phase) % 2;
          box(x, snap(y), flat ? 10 : 4, flat ? 4 : 10, color);
        },
      },
    ]);
  });
}

export function registerResultScenes() {
  // ==================== LEVEL COMPLETE SCENE ====================
  k.scene("levelcomplete", (data) => {
    enterScene({ inGame: false });
    playMusic(null);
    addBackdrop();

    const session = data.session ?? null;
    const role = session ? session.role : "solo";
    bindSession(session);

    if (data.level >= LEVELS.length && !data.endless) {
      showVictory(data);
      return;
    }

    // Guarda o progresso no ranking (a mesma partida só atualiza a linha)
    saveRun(data, data.totalScore, data.stars);
    const tickets = payTickets(data);

    const thresholds = data.thresholds ?? STAR_THRESHOLDS;
    const levelStars = data.stars[data.stars.length - 1];
    const goTo = makeGoOnce();
    playSfx("levelComplete");

    const nextLevel = {
      level: data.level + 1,
      totalScore: data.totalScore,
      stars: data.stars,
      runId: data.runId,
      standings: data.standings ?? [],
      endless: data.endless,
    };

    let buttonY = 374;
    if (session) {
      // Online: resumo mais curto e os 3 melhores da fase
      addPanel(600, 450, k.vec2(CX, 250));
      addLabel(t("NÍVEL {n} CONCLUÍDO!", { n: data.level }), k.vec2(CX, 62), {
        scale: 2,
        color: GREEN,
      });
      addStars(levelStars, 114, { spacing: 84 });
      addLabel(
        `${t("Receitas: {n}  ·  Pontos da fase: {score}", {
          n: data.completedRecipes,
          score: data.score,
        })}  ·  ${tickets}`,
        k.vec2(CX, 154),
        { color: BLUE },
      );
      addLabel(t("Total da equipe: {score}", { score: data.totalScore }), k.vec2(CX, 186), {
        scale: 2,
        color: ORANGE,
      });
      addLabel(t("{trophy} MELHORES DA FASE"), k.vec2(CX, 224), {
        color: YELLOW,
      });
      addBoard((data.levelBoard ?? []).slice(0, 3), {
        y: 254,
        highlight: (e) => e.id === session.selfId,
      });
      buttonY = 380;
    } else {
      addPanel(560, 440, k.vec2(CX, 250));
      addLabel(t("NÍVEL {n} CONCLUÍDO!", { n: data.level }), k.vec2(CX, 66), {
        scale: 2,
        color: GREEN,
      });
      addStars(levelStars, 124);
      addLabel(t("Receitas entregues: {n}", { n: data.completedRecipes }), k.vec2(CX, 180), {
        color: BLUE,
      });
      addLabel(t("Pontos do nível: {score}", { score: data.score }), k.vec2(CX, 208));
      addLabel(`Total: ${data.totalScore}`, k.vec2(CX, 244), {
        scale: 2,
        color: ORANGE,
      });
      addLabel(tickets, k.vec2(CX, 282), { color: YELLOW });
      if (levelStars < STAR_THRESHOLDS.length) {
        const missing = thresholds[levelStars] - data.completedRecipes;
        addLabel(
          t(
            missing > 1
              ? "Faltaram {n} receitas para {stars}"
              : "Faltou {n} receita para {stars}",
            { n: missing, stars: starRow(levelStars + 1) },
          ),
          k.vec2(CX, 314),
        );
      }
    }

    if (role === "client") {
      addWaitingForHost(buttonY - 6);
      addLeaveRoom(session, buttonY + 48);
      return;
    }

    let advanced = false;
    const goNextLevel = () => {
      if (advanced) return;
      advanced = true;
      if (role === "host") startLevelForAll(session, nextLevel);
      else goTo("game", nextLevel);
    };
    const leave = () => (role === "host" ? backToLobby(session) : goTo("menu"));

    let countdown = session ? 10 : 8;
    const label = () => t("NÍVEL {n} ({seconds})", { n: data.level + 1, seconds: countdown });
    const nextButton = addButton(label(), k.vec2(session ? CX : CX + 84, buttonY), goNextLevel, {
      width: 280,
    });
    if (!session) {
      addButton(t("{ticket} LOJA"), k.vec2(CX - 148, buttonY), () => goShop(goTo, nextLevel), {
        width: 160,
        tone: "dim",
      });
    }
    k.loop(1, () => {
      countdown--;
      nextButton.label.text = label();
      if (countdown <= 0) goNextLevel();
    });

    addKeyHint(
      role === "host"
        ? t("ESPAÇO: continuar · ESC: voltar pra sala")
        : t("ESPAÇO: continuar · ESC: menu"),
      buttonY + 50,
    );

    k.onKeyPress("space", goNextLevel);
    k.onKeyPress("enter", goNextLevel);
    k.onKeyPress("escape", leave);
  });

  // ==================== GAME OVER SCENE (with jumpscare) ====================
  k.scene("gameover", (data) => {
    enterScene({ inGame: false });
    bindSession(data.session ?? null);
    playMusic(null);
    playScreech();
    burstStatic(0.9, 1.4);

    // ---- JUMPSCARE PHASE ----
    let age = 0;
    const jumpscare = k.add([
      k.z(500),
      {
        update() {
          age += k.dt();
        },
        draw() {
          box(0, 0, GAME_WIDTH, GAME_HEIGHT, Math.floor(age * 14) % 2 && age < 0.6 ? C.maroon : C.ink);
          // Avança em saltos secos até o rosto encher a tela
          const scale = [0.5, 1, 1.5, 2, 2.5][Math.min(4, Math.floor(age * 18))];
          const jitter = () => snap(k.rand(-7, 7));
          drawSpriteAt(
            "freddy-scare",
            CX - 120 * scale + jitter(),
            GAME_HEIGHT / 2 - 150 * scale + jitter(),
            { scale },
          );
          if (age > 0.5) {
            drawText({
              text: "GAME OVER",
              pos: k.vec2(CX, GAME_HEIGHT - 56),
              scale: 5,
              color: RED,
              outline: true,
            });
          }
        },
      },
    ]);
    k.shake(40);

    // Depois de 1.6 segundos, tira o susto e mostra o resultado
    k.wait(1.6, () => {
      jumpscare.destroy();
      showGameOverResults(data);
    });
  });
}

// ==================== VITÓRIA (todos os níveis) ====================
function showVictory(data) {
  const tickets = payTickets(data);
  const session = data.session ?? null;
  const role = session ? session.role : "solo";
  const goTo = makeGoOnce();

  playSfx("victory");
  k.wait(3.2, () => playMusic("menu"));
  addConfetti();

  const ranking = saveRun(data, data.totalScore, data.stars);
  const maxStars = LEVELS.length * STAR_THRESHOLDS.length;

  addPanel(640, 468, k.vec2(CX, 250));
  addLabel(
    session ? t("{trophy} A EQUIPE VENCEU! {trophy}") : t("{trophy} VOCÊ VENCEU! {trophy}"),
    k.vec2(CX, 50),
    { scale: 2, color: YELLOW },
  );
  addLabel(
    `${t("{levels} níveis  ·  {star} {stars}  ·  {score} pontos", {
      levels: LEVELS.length,
      stars: `${sum(data.stars)}/${maxStars}`,
      score: data.totalScore,
    })}  ·  ${tickets}`,
    k.vec2(CX, 90),
    { color: ORANGE },
  );

  if (session) {
    // Online: ranking com todo mundo da sala
    addLabel(t("{trophy} RANKING DA SALA"), k.vec2(CX, 128), { color: YELLOW });
    addBoard(data.standings ?? [], {
      y: 160,
      gap: 24,
      highlight: (e) => e.id === session.selfId,
    });
    addRankingLine(ranking, 360);

    if (role === "client") {
      addWaitingForHost(398);
      addLeaveRoom(session, 446);
      return;
    }
    const toLobby = () => backToLobby(session);
    addButton(t("VOLTAR PRA SALA"), k.vec2(CX, 418), toLobby, { width: 300 });
    k.onKeyPress("space", toLobby);
    k.onKeyPress("enter", toLobby);
    k.onKeyPress("escape", toLobby);
    return;
  }

  // Solo: os 5 melhores, com esta partida destacada. Começa com os deste aparelho
  // e troca pelos do mundo todo quando a resposta chega.
  addLabel(`${ICON.trophy} RANKING`, k.vec2(CX, 128), { color: YELLOW });
  const board = localBoard("solo", 5, data.runId);
  addBoard(board, { y: 162, highlight: (e) => e.mine });
  ranking.global
    .then(() => fetchGlobal("solo"))
    .then((list) => {
      const best = list.slice(0, 5).map((e) => ({ ...e, points: e.score }));
      if (best.length) board.splice(0, board.length, ...best);
    })
    .catch(() => {});
  addRankingLine(ranking, 316);

  const goMenu = () => goTo("menu");
  const goRanking = () => goTo("ranking", { mode: "solo", highlight: data.runId });
  addButton("MENU", k.vec2(CX - 125, 400), goMenu, { width: 220 });
  addButton("RANKING", k.vec2(CX + 125, 400), goRanking, {
    width: 220,
    tone: "dim",
  });

  k.onKeyPress("space", goMenu);
  k.onKeyPress("enter", goMenu);
  k.onKeyPress("escape", goMenu);
}

// ==================== GAME OVER ====================
// Compra power-ups e segue direto para o nível
const goShop = (goTo, nextLevel) => goTo("shop", { next: nextLevel });

function showGameOverResults(data) {
  const tickets = payTickets(data);
  const session = data.session ?? null;
  const role = session ? session.role : "solo";
  const thresholds = data.thresholds ?? STAR_THRESHOLDS;
  const runScore = data.previousScore + data.score;
  const ranking = saveRun(data, runScore, data.stars);

  addBackdrop();
  playMusic("menu");

  let buttonY = 340;
  if (session) {
    // Online: placar curto e os 3 melhores até aqui
    addPanel(580, 430, k.vec2(CX, 250));
    addLabel(t("{clock} TEMPO ESGOTADO! {clock}"), k.vec2(CX, 66), { scale: 2, color: RED });
    addLabel(
      t("NÍVEL {level}  ·  Receitas: {n}  ·  precisa de {goal} para {star}", {
        level: data.level,
        n: data.completedRecipes,
        goal: thresholds[0],
      }),
      k.vec2(CX, 106),
    );
    addLabel(tickets, k.vec2(CX, 402), { color: YELLOW });
    addLabel(t("Pontuação da equipe: {score}", { score: runScore }), k.vec2(CX, 142), {
      scale: 2,
      color: ORANGE,
    });
    addRankingLine(ranking, 176);
    addLabel(t("{trophy} MELHORES ATÉ AGORA"), k.vec2(CX, 212), {
      color: YELLOW,
    });
    addBoard((data.standings ?? []).slice(0, 3), {
      y: 242,
      highlight: (e) => e.id === session.selfId,
    });
    buttonY = 352;
  } else {
    addPanel(600, 420, k.vec2(CX, 250));
    addLabel(t("{clock} TEMPO ESGOTADO! {clock}"), k.vec2(CX, 80), { scale: 2, color: RED });
    addLabel(
      data.endless
        ? t("{infinity} MODO INFINITO  ·  você chegou no nível {n}", { n: data.level })
        : t("NÍVEL {n}", { n: data.level }),
      k.vec2(CX, 126),
      { color: PURPLE },
    );
    addLabel(
      t("Receitas: {n}  ·  precisa de {goal} para {star}", {
        n: data.completedRecipes,
        goal: thresholds[0],
      }),
      k.vec2(CX, 162),
    );
    addLabel(t("Pontuação: {score}", { score: runScore }), k.vec2(CX, 206), {
      scale: 2,
      color: ORANGE,
    });
    addRankingLine(ranking, 248);
    addLabel(tickets, k.vec2(CX, 284), { color: YELLOW });
  }

  if (role === "client") {
    addWaitingForHost(buttonY - 6);
    addLeaveRoom(session, buttonY + 48);
    return;
  }

  const goTo = makeGoOnce();
  // No infinito não dá para repetir o nível: perdeu, começa outra partida
  const retryData = data.endless
    ? { level: 1, totalScore: 0, stars: [], runId: newRunId(), endless: true }
    : {
        level: data.level,
        totalScore: data.previousScore,
        stars: data.stars,
        runId: data.runId,
        standings: data.standingsBefore ?? [],
      };
  let retried = false;
  const retryLevel = () => {
    if (retried) return;
    retried = true;
    if (role === "host") startLevelForAll(session, retryData);
    else goTo("game", retryData);
  };
  const leave = () => (role === "host" ? backToLobby(session) : goTo("menu"));

  const retryText = t(data.endless ? "JOGAR DE NOVO" : "TENTAR DE NOVO");
  if (role === "host") {
    addButton(retryText, k.vec2(CX - 125, buttonY), retryLevel, { width: 230 });
    addButton(t("SALA"), k.vec2(CX + 125, buttonY), leave, { width: 200, tone: "dim" });
  } else {
    addButton(retryText, k.vec2(CX - 155, buttonY), retryLevel, { width: 230 });
    addButton(t("{ticket} LOJA"), k.vec2(CX + 42, buttonY), () => goShop(goTo, retryData), {
      width: 148,
      tone: "dim",
    });
    addButton("MENU", k.vec2(CX + 196, buttonY), leave, { width: 144, tone: "dim" });
  }

  addKeyHint(
    role === "host"
      ? t("ESPAÇO: repetir · ESC: voltar pra sala")
      : t("ESPAÇO: repetir · ESC: menu"),
    buttonY + 62,
  );

  k.onKeyPress("space", retryLevel);
  k.onKeyPress("enter", retryLevel);
  k.onKeyPress("escape", leave);
}
