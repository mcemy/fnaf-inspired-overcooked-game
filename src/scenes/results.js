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
import { recordRun, bestScore, getPlayerName } from "../ranking.js";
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

// Nome de quem está neste aparelho primeiro, depois o resto do time
function teamNames(data) {
  if (!data.session) return [getPlayerName() || "???"];
  const roster = data.roster ?? [];
  const mine = roster.find((p) => p.id === data.session.selfId);
  const others = roster.filter((p) => p !== mine).map((p) => p.name);
  return [mine?.name ?? (getPlayerName() || "???"), ...others];
}

// Salva a partida no ranking deste aparelho e diz como ela ficou
function saveRun(data, score, stars) {
  const mode = data.session ? "coop" : "solo";
  const position = recordRun({
    runId: data.runId,
    mode,
    names: teamNames(data),
    score,
    stars: stars.reduce((sum, n) => sum + n, 0),
  });
  if (position === 1) return { text: "🎉 NOVO RECORDE! 🎉", color: WHITE };
  if (position) return { text: `🏆 ${position}º lugar no ranking!`, color: YELLOW };
  const best = bestScore(mode);
  return { text: best > 0 ? `Recorde: ${best}` : "Ainda sem recorde", color: GRAY };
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

export function registerResultScenes() {
  // ==================== LEVEL COMPLETE SCENE ====================
  k.scene("levelcomplete", (data) => {
    enterScene({ inGame: false });
    addBackdrop();

    const session = data.session ?? null;
    const role = session ? session.role : "solo";
    bindSession(session);

    const thresholds = data.thresholds ?? STAR_THRESHOLDS;
    const isFinalLevel = data.level >= LEVELS.length;
    const goTo = makeGoOnce();
    const ranking = saveRun(data, data.totalScore, data.stars);

    if (!isFinalLevel) {
      playSfx("levelComplete");
      addPanel(560, 420, k.vec2(CX, 250));
      addLabel(`NÍVEL ${data.level} CONCLUÍDO!`, k.vec2(CX, 78), {
        size: 34,
        color: GREEN,
      });
      const levelStars = data.stars[data.stars.length - 1];
      addStars(levelStars, 140);

      addLabel(
        `Receitas entregues: ${data.completedRecipes}`,
        k.vec2(CX, 195),
        {
          size: 20,
          color: BLUE,
        },
      );
      addLabel(`Pontos do nível: ${data.score}`, k.vec2(CX, 228), {
        size: 20,
      });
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

      const nextLevel = {
        level: data.level + 1,
        totalScore: data.totalScore,
        stars: data.stars,
        runId: data.runId,
      };

      if (role === "client") {
        addWaitingForHost(360);
        addButton("SAIR DA SALA", k.vec2(CX, 420), () => leaveRoom(session), {
          width: 220,
          height: 40,
          size: 18,
          color: DIM_BUTTON,
        });
        k.onKeyPress("escape", () => leaveRoom(session));
        return;
      }

      let advanced = false;
      const goNextLevel = () => {
        if (advanced) return;
        advanced = true;
        if (role === "host") startLevelForAll(session, nextLevel);
        else goTo("game", nextLevel);
      };
      const leave = () =>
        role === "host" ? backToLobby(session) : goTo("menu");

      let countdown = 8;
      const nextButton = addButton(
        `NÍVEL ${data.level + 1} (${countdown})`,
        k.vec2(CX, 360),
        goNextLevel,
        { width: 280 },
      );
      k.loop(1, () => {
        countdown--;
        nextButton.label.text = `NÍVEL ${data.level + 1} (${countdown})`;
        if (countdown <= 0) goNextLevel();
      });

      addKeyHint(
        role === "host"
          ? "ESPAÇO - Continuar  ·  ESC - Voltar pra sala"
          : "ESPAÇO - Continuar  ·  ESC - Menu",
        425,
      );

      k.onKeyPress("space", goNextLevel);
      k.onKeyPress("enter", goNextLevel);
      k.onKeyPress("escape", leave);
      return;
    }

    // Completou todos os níveis!
    playSfx("victory");
    const CONFETTI_COLORS = [ORANGE, GREEN, RED, YELLOW, BLUE, PURPLE];
    k.loop(0.06, () => {
      k.add([
        k.rect(8, 12),
        k.pos(k.rand(0, GAME_WIDTH), -10),
        k.anchor("center"),
        k.color(k.choose(CONFETTI_COLORS)),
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

    addPanel(600, 440, k.vec2(CX, 250));
    addLabel(
      session ? "🏆 A EQUIPE VENCEU! 🏆" : "🏆 VOCE VENCEU! 🏆",
      k.vec2(CX, 70),
      { size: 40, color: YELLOW },
    );
    addLabel("Todos os níveis concluídos", k.vec2(CX, 112), {
      size: 20,
    });

    data.stars.forEach((count, i) => {
      addLabel(`Nível ${i + 1}  ${starRow(count)}`, k.vec2(CX, 152 + i * 32), {
        size: 20,
      });
    });

    const earnedStars = data.stars.reduce((sum, count) => sum + count, 0);
    const maxStars = LEVELS.length * STAR_THRESHOLDS.length;
    addLabel(`Estrelas: ${earnedStars}/${maxStars}`, k.vec2(CX, 260), {
      size: 18,
      color: YELLOW,
    });
    addLabel(`Pontuação Total: ${data.totalScore}`, k.vec2(CX, 298), {
      size: 32,
      color: ORANGE,
    });
    addLabel(ranking.text, k.vec2(CX, 338), {
      size: 20,
      color: ranking.color,
    });

    if (role === "client") {
      addWaitingForHost(392);
      addButton("SAIR DA SALA", k.vec2(CX, 440), () => leaveRoom(session), {
        width: 220,
        height: 40,
        size: 18,
        color: DIM_BUTTON,
      });
      k.onKeyPress("escape", () => leaveRoom(session));
      return;
    }

    if (role === "host") {
      const toLobby = () => backToLobby(session);
      addButton("VOLTAR PRA SALA", k.vec2(CX, 400), toLobby, { width: 300 });
      k.onKeyPress("space", toLobby);
      k.onKeyPress("enter", toLobby);
      k.onKeyPress("escape", toLobby);
      return;
    }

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

function showGameOverResults(data) {
  const session = data.session ?? null;
  const role = session ? session.role : "solo";
  const thresholds = data.thresholds ?? STAR_THRESHOLDS;

  addBackdrop({ dim: 0.6 });
  addPanel(560, 400, k.vec2(CX, 250));

  addLabel("⏰ TEMPO ESGOTADO! ⏰", k.vec2(CX, 90), {
    size: 34,
    color: RED,
  });
  addLabel(`NÍVEL ${data.level}`, k.vec2(CX, 140), {
    size: 22,
    color: PURPLE,
  });
  addLabel(
    `Receitas: ${data.completedRecipes}  ·  precisa de ${thresholds[0]} para ⭐`,
    k.vec2(CX, 178),
    { size: 20 },
  );

  const runScore = data.previousScore + data.score;
  addLabel(`Pontuação: ${runScore}`, k.vec2(CX, 222), {
    size: 28,
    color: ORANGE,
  });

  const ranking = saveRun(data, runScore, data.stars);
  addLabel(ranking.text, k.vec2(CX, 262), {
    size: 20,
    color: ranking.color,
  });

  if (role === "client") {
    addWaitingForHost(330);
    addButton("SAIR DA SALA", k.vec2(CX, 395), () => leaveRoom(session), {
      width: 220,
      height: 40,
      size: 18,
      color: DIM_BUTTON,
    });
    k.onKeyPress("escape", () => leaveRoom(session));
    return;
  }

  const goTo = makeGoOnce();
  const retryData = {
    level: data.level,
    totalScore: data.previousScore,
    stars: data.stars,
    runId: data.runId,
  };
  let retried = false;
  const retryLevel = () => {
    if (retried) return;
    retried = true;
    if (role === "host") startLevelForAll(session, retryData);
    else goTo("game", retryData);
  };
  const leave = () => (role === "host" ? backToLobby(session) : goTo("menu"));

  addButton("TENTAR DE NOVO", k.vec2(CX - 125, 340), retryLevel, {
    width: 230,
  });
  addButton(role === "host" ? "SALA" : "MENU", k.vec2(CX + 125, 340), leave, {
    width: 200,
    color: DIM_BUTTON,
  });

  addKeyHint(
    role === "host"
      ? "ESPAÇO - Repetir  ·  ESC - Voltar pra sala"
      : "ESPAÇO - Repetir  ·  ESC - Menu",
    405,
  );

  k.onKeyPress("space", retryLevel);
  k.onKeyPress("enter", retryLevel);
  k.onKeyPress("escape", leave);
}
