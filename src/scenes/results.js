import {
  k,
  WHITE,
  BLACK,
  ORANGE,
  GREEN,
  RED,
  YELLOW,
  BLUE,
  PURPLE,
  GRAY,
  playerColor,
} from "../engine.js";
import {
  GAME_WIDTH,
  GAME_HEIGHT,
  LEVELS,
  STAR_THRESHOLDS,
} from "../config.js";
import { playSfx, playScreech } from "../audio.js";
import { drawFreddy } from "../draw.js";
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
  getPlayerName,
  getRanking,
} from "../ranking.js";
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
const DIM_BUTTON = k.rgb(90, 84, 120);
const MEDALS = ["🥇", "🥈", "🥉"];

const sum = (list) => list.reduce((total, n) => total + n, 0);

// ==================== RANKING ====================
// Solo: uma linha por partida. Online: uma linha por pessoa da sala, com os
// pontos que ela fez (quem ajudou numa pizza divide os pontos da entrega).
function saveRun(data, score, stars) {
  const totalStars = sum(stars);

  if (!data.session) {
    const position = recordRun({
      runId: data.runId,
      mode: "solo",
      names: [getPlayerName() || "???"],
      score,
      stars: totalStars,
    });
    return rankingLine(position, "solo");
  }

  let mine = null;
  (data.standings ?? []).forEach((entry) => {
    const position = recordRun({
      runId: `${data.runId}:${entry.id}`,
      mode: "coop",
      names: [entry.name],
      score: entry.points,
      stars: totalStars,
    });
    if (entry.id === data.session.selfId) mine = position;
  });
  return rankingLine(mine, "coop");
}

function rankingLine(position, mode) {
  if (position === 1) return { text: "🎉 NOVO RECORDE! 🎉", color: WHITE };
  if (position) {
    return { text: `🏆 ${position}º lugar no ranking!`, color: YELLOW };
  }
  const best = bestScore(mode);
  return {
    text: best > 0 ? `Recorde: ${best}` : "Ainda sem recorde",
    color: GRAY,
  };
}

// Tabela de jogadores: posição (medalha no top 3), nome na cor do chapéu,
// pizzas em que ajudou e pontos
function addBoard(entries, { y, gap = 26, size = 18, highlight = null }) {
  k.add([
    k.z(12),
    {
      draw() {
        entries.forEach((entry, i) => {
          const rowY = y + i * gap;
          const mine = highlight && highlight(entry);
          if (mine) {
            k.drawRect({
              pos: k.vec2(CX, rowY),
              width: 470,
              height: gap - 3,
              radius: 6,
              anchor: "center",
              color: YELLOW,
              opacity: 0.12 + Math.sin(k.time() * 5) * 0.06,
            });
          }
          const nameColor = playerColor(entry.color) ?? (mine ? YELLOW : WHITE);
          const cells = [
            [MEDALS[i] ?? `${i + 1}º`, CX - 215, "left", WHITE],
            [entry.name, CX - 165, "left", nameColor],
            [entry.pizzas != null ? `🍕 ${entry.pizzas}` : "", CX + 95, "right", GRAY],
            [`${entry.points} pts`, CX + 215, "right", mine ? YELLOW : ORANGE],
          ];
          cells.forEach(([text, x, anchor, color]) => {
            k.drawText({ text, pos: k.vec2(x, rowY), size, anchor, color });
          });
        });
      },
    },
  ]);
}

// Ranking salvo no aparelho, no mesmo formato da tabela de jogadores
function localBoard(mode, limit) {
  return getRanking()[mode].slice(0, limit).map((entry) => {
    const [first = "???", ...others] = entry.names ?? [];
    return {
      runId: entry.runId,
      name: others.length ? `${first} +${others.length}` : first,
      points: entry.score,
    };
  });
}

// Quem não é host só espera o host decidir
function addWaitingForHost(y) {
  const label = addLabel("Esperando o host...", k.vec2(CX, y), {
    size: 20,
    color: GRAY,
  });
  label.onUpdate(() => {
    label.opacity = 0.6 + Math.sin(k.time() * 4) * 0.4;
  });
  return label;
}

function addLeaveRoom(session, y) {
  addButton("SAIR DA SALA", k.vec2(CX, y), () => leaveRoom(session), {
    width: 220,
    height: 38,
    size: 18,
    color: DIM_BUTTON,
  });
  k.onKeyPress("escape", () => leaveRoom(session));
}

function addConfetti() {
  const colors = [ORANGE, GREEN, RED, YELLOW, BLUE, PURPLE];
  k.loop(0.06, () => {
    k.add([
      k.rect(8, 12),
      k.pos(k.rand(0, GAME_WIDTH), -10),
      k.anchor("center"),
      k.color(k.choose(colors)),
      k.rotate(k.rand(0, 360)),
      k.move(k.vec2(k.rand(-0.3, 0.3), 1), k.rand(120, 220)),
      k.opacity(1),
      k.lifespan(4),
      k.z(5),
      {
        spin: k.rand(-360, 360),
        update() {
          this.angle += this.spin * k.dt();
        },
      },
    ]);
  });
}

export function registerResultScenes() {
  // ==================== LEVEL COMPLETE SCENE ====================
  k.scene("levelcomplete", (data) => {
    enterScene({ inGame: false });
    addBackdrop();

    const session = data.session ?? null;
    const role = session ? session.role : "solo";
    bindSession(session);

    if (data.level >= LEVELS.length) {
      showVictory(data);
      return;
    }

    // Guarda o progresso no ranking (a mesma partida só atualiza a linha)
    saveRun(data, data.totalScore, data.stars);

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
    };

    let buttonY = 360;
    if (session) {
      // Online: resumo mais curto e os 3 melhores da fase
      addPanel(600, 450, k.vec2(CX, 250));
      addLabel(`NÍVEL ${data.level} CONCLUÍDO!`, k.vec2(CX, 62), {
        size: 32,
        color: GREEN,
      });
      addStars(levelStars, 110, { size: 40, spacing: 60 });
      addLabel(
        `Receitas: ${data.completedRecipes}  ·  Pontos da fase: ${data.score}`,
        k.vec2(CX, 154),
        { size: 18, color: BLUE },
      );
      addLabel(`Total da equipe: ${data.totalScore}`, k.vec2(CX, 186), {
        size: 24,
        color: ORANGE,
      });
      addLabel("🏆 MELHORES DA FASE", k.vec2(CX, 224), {
        size: 18,
        color: YELLOW,
      });
      addBoard((data.levelBoard ?? []).slice(0, 3), {
        y: 254,
        highlight: (e) => e.id === session.selfId,
      });
      buttonY = 380;
    } else {
      addPanel(560, 420, k.vec2(CX, 250));
      addLabel(`NÍVEL ${data.level} CONCLUÍDO!`, k.vec2(CX, 78), {
        size: 34,
        color: GREEN,
      });
      addStars(levelStars, 140);
      addLabel(`Receitas entregues: ${data.completedRecipes}`, k.vec2(CX, 195), {
        size: 20,
        color: BLUE,
      });
      addLabel(`Pontos do nível: ${data.score}`, k.vec2(CX, 228), { size: 20 });
      addLabel(`Total: ${data.totalScore}`, k.vec2(CX, 268), {
        size: 30,
        color: ORANGE,
      });
      if (levelStars < STAR_THRESHOLDS.length) {
        const missing = thresholds[levelStars] - data.completedRecipes;
        addLabel(
          `Faltou ${missing} receita${missing > 1 ? "s" : ""} para ${starRow(levelStars + 1)}`,
          k.vec2(CX, 305),
          { size: 16 },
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
    const label = () => `NÍVEL ${data.level + 1} (${countdown})`;
    const nextButton = addButton(label(), k.vec2(CX, buttonY), goNextLevel, {
      width: 280,
    });
    k.loop(1, () => {
      countdown--;
      nextButton.label.text = label();
      if (countdown <= 0) goNextLevel();
    });

    addKeyHint(
      role === "host"
        ? "ESPAÇO - Continuar  ·  ESC - Voltar pra sala"
        : "ESPAÇO - Continuar  ·  ESC - Menu",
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
    playSfx("error");
    playScreech();

    // ---- JUMPSCARE PHASE ----
    const jumpscare = k.add([k.z(500)]);
    jumpscare.add([k.rect(GAME_WIDTH, GAME_HEIGHT), k.color(BLACK)]);

    const face = jumpscare.add([
      k.pos(CX, GAME_HEIGHT / 2),
      k.scale(2),
      {
        draw() {
          drawFreddy({ scary: true, bob: Math.sin(k.time() * 50) * 0.4 });
        },
      },
    ]);

    // Cresce para cima da tela, mantendo o rosto no centro
    k.tween(
      2,
      10,
      0.3,
      (s) => {
        face.scale = k.vec2(s);
        face.pos = k.vec2(CX, GAME_HEIGHT / 2 + 15 * s);
      },
      k.easings.easeOutQuad,
    );

    k.flash(RED, 0.4);
    k.shake(40);

    k.wait(0.5, () => {
      jumpscare.add([
        k.text("GAME OVER", { size: 64, font: "pixel" }),
        k.pos(CX, GAME_HEIGHT - 60),
        k.anchor("center"),
        k.color(RED),
      ]);
    });

    // Depois de 1.6 segundos, tira o susto e mostra o resultado
    k.wait(1.6, () => {
      jumpscare.destroy();
      showGameOverResults(data);
    });
  });
}

// ==================== VITÓRIA (todos os níveis) ====================
function showVictory(data) {
  const session = data.session ?? null;
  const role = session ? session.role : "solo";
  const goTo = makeGoOnce();

  playSfx("victory");
  addConfetti();

  const ranking = saveRun(data, data.totalScore, data.stars);
  const maxStars = LEVELS.length * STAR_THRESHOLDS.length;

  addPanel(640, 468, k.vec2(CX, 250));
  addLabel(
    session ? "🏆 A EQUIPE VENCEU! 🏆" : "🏆 VOCE VENCEU! 🏆",
    k.vec2(CX, 50),
    { size: 36, color: YELLOW },
  );
  addLabel(
    `${LEVELS.length} níveis  ·  ⭐ ${sum(data.stars)}/${maxStars}  ·  ${data.totalScore} pontos`,
    k.vec2(CX, 90),
    { size: 20, color: ORANGE },
  );

  if (session) {
    // Online: ranking com todo mundo da sala
    addLabel("🏆 RANKING DA SALA", k.vec2(CX, 128), { size: 20, color: YELLOW });
    addBoard(data.standings ?? [], {
      y: 160,
      gap: 24,
      size: 17,
      highlight: (e) => e.id === session.selfId,
    });
    addLabel(ranking.text, k.vec2(CX, 360), { size: 16, color: ranking.color });

    if (role === "client") {
      addWaitingForHost(398);
      addLeaveRoom(session, 446);
      return;
    }
    const toLobby = () => backToLobby(session);
    addButton("VOLTAR PRA SALA", k.vec2(CX, 418), toLobby, { width: 300 });
    k.onKeyPress("space", toLobby);
    k.onKeyPress("enter", toLobby);
    k.onKeyPress("escape", toLobby);
    return;
  }

  // Solo: os 5 melhores do ranking deste aparelho, com esta partida destacada
  addLabel("🏆 RANKING", k.vec2(CX, 128), { size: 20, color: YELLOW });
  addBoard(localBoard("solo", 5), {
    y: 162,
    highlight: (e) => e.runId === data.runId,
  });
  addLabel(ranking.text, k.vec2(CX, 316), { size: 20, color: ranking.color });

  const goMenu = () => goTo("menu");
  const goRanking = () => goTo("ranking", { mode: "solo", highlight: data.runId });
  addButton("MENU", k.vec2(CX - 125, 400), goMenu, { width: 220 });
  addButton("RANKING", k.vec2(CX + 125, 400), goRanking, {
    width: 220,
    color: DIM_BUTTON,
  });

  k.onKeyPress("space", goMenu);
  k.onKeyPress("enter", goMenu);
  k.onKeyPress("escape", goMenu);
}

// ==================== GAME OVER ====================
function showGameOverResults(data) {
  const session = data.session ?? null;
  const role = session ? session.role : "solo";
  const thresholds = data.thresholds ?? STAR_THRESHOLDS;
  const runScore = data.previousScore + data.score;
  const ranking = saveRun(data, runScore, data.stars);

  addBackdrop({ dim: 0.6 });

  let buttonY = 340;
  if (session) {
    // Online: placar curto e os 3 melhores até aqui
    addPanel(580, 430, k.vec2(CX, 250));
    addLabel("⏰ TEMPO ESGOTADO! ⏰", k.vec2(CX, 66), { size: 30, color: RED });
    addLabel(
      `NÍVEL ${data.level}  ·  Receitas: ${data.completedRecipes}  ·  precisa de ${thresholds[0]} para ⭐`,
      k.vec2(CX, 106),
      { size: 17 },
    );
    addLabel(`Pontuação da equipe: ${runScore}`, k.vec2(CX, 142), {
      size: 24,
      color: ORANGE,
    });
    addLabel(ranking.text, k.vec2(CX, 176), { size: 16, color: ranking.color });
    addLabel("🏆 MELHORES ATÉ AGORA", k.vec2(CX, 212), {
      size: 18,
      color: YELLOW,
    });
    addBoard((data.standings ?? []).slice(0, 3), {
      y: 242,
      highlight: (e) => e.id === session.selfId,
    });
    buttonY = 352;
  } else {
    addPanel(560, 400, k.vec2(CX, 250));
    addLabel("⏰ TEMPO ESGOTADO! ⏰", k.vec2(CX, 90), { size: 34, color: RED });
    addLabel(`NÍVEL ${data.level}`, k.vec2(CX, 140), { size: 22, color: PURPLE });
    addLabel(
      `Receitas: ${data.completedRecipes}  ·  precisa de ${thresholds[0]} para ⭐`,
      k.vec2(CX, 178),
      { size: 20 },
    );
    addLabel(`Pontuação: ${runScore}`, k.vec2(CX, 222), {
      size: 28,
      color: ORANGE,
    });
    addLabel(ranking.text, k.vec2(CX, 262), { size: 20, color: ranking.color });
  }

  if (role === "client") {
    addWaitingForHost(buttonY - 6);
    addLeaveRoom(session, buttonY + 48);
    return;
  }

  const goTo = makeGoOnce();
  const retryData = {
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

  addButton("TENTAR DE NOVO", k.vec2(CX - 125, buttonY), retryLevel, {
    width: 230,
  });
  addButton(role === "host" ? "SALA" : "MENU", k.vec2(CX + 125, buttonY), leave, {
    width: 200,
    color: DIM_BUTTON,
  });

  addKeyHint(
    role === "host"
      ? "ESPAÇO - Repetir  ·  ESC - Voltar pra sala"
      : "ESPAÇO - Repetir  ·  ESC - Menu",
    buttonY + 62,
  );

  k.onKeyPress("space", retryLevel);
  k.onKeyPress("enter", retryLevel);
  k.onKeyPress("escape", leave);
}
