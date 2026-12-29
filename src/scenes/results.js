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
  PX,
} from "../engine.js";
import { ICON } from "../icons.js";
import { t } from "../i18n.js";
import {
  GAME_WIDTH,
  GAME_HEIGHT,
  LEVELS,
  FINALE,
  STAR_THRESHOLDS,
  MAX_LOCAL,
} from "../config.js";
import { playSfx, playScreech, playMusic, playNightmareScream } from "../audio.js";
import { SCARE, scareSprite, jawFrame } from "../nightmare-scares.js";
import { isMobile } from "../device.js";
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
import { onBack, onConfirm } from "../nav.js";
import { setLetters, reasonsFor } from "../fired.js";
import {
  best,
  recordRun,
  bestScore,
  newRunId,
  getPlayerName,
  getRanking,
  submitGlobal,
  fetchGlobal,
} from "../ranking.js";
import { earnCoins } from "../shop.js";
import { dressedFreddy } from "../costumes.js";
import { recordLevel, recordNightmare, nightmareStars } from "../progress.js";
import { recordStory, scenesAfter } from "../story.js";
import { seenFlashbacks, nextFlashback } from "./flashback.js";
import { isCalm } from "../settings.js";
import { NIGHTMARE } from "../nightmare.js";
import { SIGN_CHANCE } from "../story/eggs.js";
import { awardCertificates } from "../certificates.js";
import { playDaily } from "../daily.js";
import { rumble } from "../gamepad.js";
import {
  enterScene,
  bindSession,
  starRow,
  makeGoOnce,
  playLevel,
  playScenes,
  backToLobby,
  leaveRoom,
  starsFor,
} from "./common.js";

const CX = GAME_WIDTH / 2;
const MEDALS = [ICON.medal1, ICON.medal2, ICON.medal3];

const minutes = (seconds) => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, "0")}`;
const sum = (list) => list.reduce((total, n) => total + n, 0);

// ==================== RANKING ====================
// Solo: uma linha por partida. Co-op (online ou na mesma tela): uma linha por pessoa,
// com os pontos que ela fez (quem ajudou numa pizza divide os pontos da entrega).
// Devolve a linha para mostrar já (deste aparelho) e, em `global`, a promessa da
// posição entre todo mundo.
function saveRun(data, score, stars) {
  const totalStars = sum(stars);

  if (!isCrew(data)) {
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

  // Cada aparelho manda para o ranking global só quem jogou nele: na sala, uma pessoa;
  // na partida local, todo mundo
  const mine = [];
  const runs = [];
  (data.standings ?? []).forEach((entry) => {
    const run = {
      mode: "coop",
      runId: `${data.runId}:${entry.id}`,
      score: entry.points,
      stars: totalStars,
    };
    const position = recordRun({ ...run, names: [entry.name] });
    if (data.session && entry.id !== data.session.selfId) return;
    mine.push(position);
    runs.push({ ...run, name: entry.name });
  });
  return { ...rankingLine(best(mine), "coop"), global: submitGlobal(...runs) };
}

// Mais de uma pessoa jogando: na sala online ou na mesma tela
const isCrew = (data) => Boolean(data.session || data.local);

// Flashbacks (src/scenes/flashback.js), só no solo da História: às vezes depois de um
// game over, e quem passou dos níveis 3, 6 e 9 sem ver o daquela parte vê ali
const FLASH_CHANCE = 0.35;
const FLASH_AT = { 3: 1, 6: 2, 9: 3 };
const flashbackFits = (data) => data.story && !isCrew(data) && !data.nightmare && !data.endless;

// O que a partida local leva de um nível para o outro. No online, quem leva é a sala.
const localCrew = ({ local, roster }) => (local ? { local, roster } : {});

// As cartas de demissão deste aparelho: a própria no online, todas na mesma tela
function lettersFor(data, session) {
  const roster = data.roster ?? [];
  const mine = session ? roster.filter((p) => p.id === session.selfId) : roster;
  return mine.map((p) => {
    const entry = (data.standings ?? []).find((e) => e.id === p.id) ?? {};
    return { name: p.name ?? entry.name ?? "", skin: p.skin ?? "classic", reasons: reasonsFor(entry) };
  });
}

// Os pontos do nível viram moedas da loja. Na sala, cada um ganha pelos próprios pontos;
// na partida local, os do time vão para este aparelho.
function payCoins(data) {
  const mine = data.session
    ? data.levelBoard?.find((e) => e.id === data.session.selfId)?.points
    : data.score;
  const earned = earnCoins(mine ?? 0);
  if (earned) k.wait(0.3, () => playSfx("coins"));
  return t(earned === 1 ? "+1 {coin} moeda" : "+{n} {coin} moedas", { n: earned });
}

// Paga as moedas e salva o ranking uma vez só. Fica anotado no próprio resultado, para
// quem foi à loja e voltou não receber de novo.
function settle(data, score, stars) {
  data.settled ??= { ranking: saveRun(data, score, stars), coins: payCoins(data) };
  return data.settled;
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

// Quem destacar na tabela: na partida local todo mundo está olhando
const highlightSelf = ({ session }) => (session ? (e) => e.id === session.selfId : null);

// Quem não é host só espera o host decidir
function addWaitingForHost(y) {
  const label = addLabel("", k.vec2(CX, y), { color: YELLOW });
  label.onUpdate(() => {
    label.text = t("Esperando o host") + ".".repeat(1 + frameAt(2, 3));
  });
  return label;
}

// shop: leva para a loja, que depois volta para este resultado
function addLeaveRoom(session, y, { shop = null } = {}) {
  addButton(t("SAIR DA SALA"), k.vec2(shop ? CX - 84 : CX, y), () => leaveRoom(session), {
    width: 220,
    height: 38,
    tone: "dim",
  });
  if (shop) {
    addButton(t("{cart} LOJA"), k.vec2(CX + 116, y), shop, {
      width: 160,
      height: 38,
      tone: "blue",
    });
  }
  onBack(() => leaveRoom(session));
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
    enterScene({ inGame: false, theme: data.nightmare ? NIGHTMARE : null });
    playMusic(null);
    if (data.daily) {
      playSfx("levelComplete");
      showDailyResults(data);
      return;
    }
    if (data.nightmare) {
      // A primeira estrela no Pesadelo rende o cheque de hora extra (src/fired.js)
      const firstStar = starsFor(data.completedRecipes, data.thresholds) > 0 && (nightmareStars() ?? 0) < 1;
      if (firstStar && !data.checked) {
        k.go("cutscene", { ids: ["check"], next: { scene: "levelcomplete", data: { ...data, checked: true } } });
        return;
      }
      playSfx("levelComplete");
      showNightmareResults(data);
      return;
    }
    const owed = FLASH_AT[data.level];
    if (flashbackFits(data) && owed && !data.flashed && !seenFlashbacks().includes(owed)) {
      k.go("flashback", { id: owed, next: { scene: "levelcomplete", data: { ...data, flashed: true } } });
      return;
    }
    addBackdrop();

    const session = data.session ?? null;
    const role = session ? session.role : "solo";
    bindSession(session);

    // No solo, passar de um nível abre o seguinte na tela de escolher
    if (!isCrew(data)) recordLevel(data.level, data.stars[data.stars.length - 1]);
    // Na História, guarda onde parou (online, vale o de quem criou a sala)
    if (data.story && role !== "client") recordStory(isCrew(data) ? "crew" : "solo", data.level);

    // O nível 10 é um final (dali segue a hora extra), e o 15 é o último
    if (data.level === FINALE || data.level >= LEVELS.length) {
      // Na História, o final do nível 10 entra antes da vitória, e no 15 (nos dois modos)
      // vêm o jornal e a carta de demissão (src/fired.js). Quem não é host espera aqui:
      // o host leva a sala para a cena e depois de volta para cá.
      const last = data.level >= LEVELS.length;
      if (last && !data.ended) setLetters(lettersFor(data, session));
      const ending = data.ended ? [] : [...(data.story ? scenesAfter(data.level) : []), ...(last ? ["fired"] : [])];
      if (ending.length) {
        if (role !== "client") {
          const { session: _, ...rest } = data;
          playScenes(ending, { scene: "levelcomplete", data: { ...rest, ended: true } }, session);
        }
        return;
      }
      awardCertificates(data);
      showVictory(data);
      return;
    }
    // Certificados do turno, por cima do resultado (src/certificates.js)
    awardCertificates(data);

    // Guarda o progresso no ranking (a mesma partida só atualiza a linha)
    if (!data.settled) playSfx("levelComplete");
    const { coins } = settle(data, data.totalScore, data.stars);
    const result = { scene: "levelcomplete", data };

    const thresholds = data.thresholds ?? STAR_THRESHOLDS;
    const levelStars = data.stars[data.stars.length - 1];
    const goTo = makeGoOnce();

    const nextLevel = {
      level: data.level + 1,
      totalScore: data.totalScore,
      stars: data.stars,
      runId: data.runId,
      standings: data.standings ?? [],
      story: data.story,
      ...localCrew(data),
    };

    let buttonY = 374;
    if (isCrew(data)) {
      // Com mais gente: resumo mais curto e os melhores da fase (na mesma tela, todos)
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
        })}  ·  ${coins}`,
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
      addBoard((data.levelBoard ?? []).slice(0, data.local ? MAX_LOCAL : 3), {
        y: 254,
        highlight: highlightSelf(data),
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
      addLabel(coins, k.vec2(CX, 282), { color: YELLOW });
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
      addLeaveRoom(session, buttonY + 48, { shop: () => goTo("shop", { result, session, waiting: true }) });
      return;
    }

    let advanced = false;
    const goNextLevel = () => {
      if (advanced) return;
      advanced = true;
      playLevel(nextLevel, session, goTo);
    };
    const leave = () => (role === "host" ? backToLobby(session) : goTo("menu"));

    let countdown = session ? 15 : 8;
    const label = () => t("NÍVEL {n} ({seconds})", { n: data.level + 1, seconds: countdown });
    // Solo com menos de 3 estrelas: dá para repetir na hora e tentar melhorar.
    // Repete a mesma partida, com o placar de antes deste nível.
    const canRepeat = !session && levelStars < STAR_THRESHOLDS.length;
    const repeat = {
      ...nextLevel,
      level: data.level,
      totalScore: data.totalScore - data.score,
      stars: data.stars.slice(0, -1),
      standings: data.standingsBefore ?? [],
      again: true,
    };
    const shop = () => goTo("shop", { next: nextLevel, result, session });
    const [nextX, nextWidth] = canRepeat ? [CX + 148, 212] : [CX + 84, 280];
    const nextButton = addButton(label(), k.vec2(nextX, buttonY), goNextLevel, { width: nextWidth, first: true });
    if (canRepeat) {
      addButton(t("{cart} LOJA"), k.vec2(CX - 186, buttonY), shop, { width: 136, tone: "dim" });
      addButton(t("REPETIR"), k.vec2(CX - 39, buttonY), () => playLevel(repeat, null, goTo), {
        width: 146,
        tone: "orange",
      });
    } else {
      addButton(t("{cart} LOJA"), k.vec2(CX - 148, buttonY), shop, { width: 160, tone: "dim" });
    }
    // No celular não tem ESC: sem este botão, a contagem leva a pessoa para o próximo nível
    if (isMobile) {
      addButton(role === "host" ? t("SALA") : "MENU", k.vec2(CX, buttonY + 50), leave, {
        width: 200,
        height: 42,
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

    onConfirm(goNextLevel);
    onBack(leave);
  });

  // ==================== GAME OVER SCENE (with jumpscare) ====================
  k.scene("gameover", (data) => {
    enterScene({ inGame: false, theme: data.nightmare ? NIGHTMARE : null });
    bindSession(data.session ?? null);
    // Voltou da loja: o susto já foi
    if (data.settled) {
      showGameOverResults(data);
      return;
    }
    playMusic(null);
    if (data.nightmare) {
      nightmareGameOver(data);
      return;
    }
    playScreech();
    burstStatic(0.9, 1.4);
    // O controle treme junto com o susto do game over
    rumble("all", { strong: 1, weak: 1, ms: 900 });

    // ---- JUMPSCARE PHASE ----
    let age = 0;
    const jumpscare = k.add([
      k.z(500),
      {
        update() {
          age += k.dt();
        },
        draw() {
          const flashing = !isCalm() && Math.floor(age * 14) % 2 && age < 0.6;
          box(0, 0, GAME_WIDTH, GAME_HEIGHT, flashing ? C.maroon : C.ink);
          // Avança em saltos secos até o rosto encher a tela
          const scale = [0.5, 1, 1.5, 2, 2.5][Math.min(4, Math.floor(age * 18))];
          const jitter = () => snap(k.rand(-7, 7));
          drawSpriteAt(
            data.nightmare ? "golden-scare" : dressedFreddy("freddy-scare"),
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
      if (data.daily) {
        showDailyResults(data, true);
        return;
      }
      const flash = flashbackFits(data) && Math.random() < FLASH_CHANCE ? nextFlashback() : null;
      if (flash) {
        k.go("flashback", { id: flash, next: { scene: "gameover", data: { ...data, settled: true } } });
        return;
      }
      // Às vezes a pizzaria reabre com outro nome (src/story/eggs.js). Só sozinho.
      if (!data.session && !data.nightmare && Math.random() < SIGN_CHANCE) {
        k.go("cutscene", { ids: ["sign"], next: { scene: "gameover", data: { ...data, settled: true } } });
        return;
      }
      if (data.nightmare) showNightmareResults(data);
      else showGameOverResults(data);
    });
  });
}

// ==================== DESAFIO DO DIA (src/daily.js) ====================
// Um turno só: o resultado, a posição no ranking de hoje, e tentar de novo
function showDailyResults(data, lost = false) {
  addBackdrop();
  playMusic("menu");
  awardCertificates(data);
  const stars = lost ? 0 : data.stars[data.stars.length - 1];
  data.settled ??= {
    coins: payCoins(data),
    global: submitGlobal({ mode: "daily", day: data.daily, runId: data.runId, name: getPlayerName(), score: data.score, stars }),
  };

  addPanel(560, 440, k.vec2(CX, 250));
  addLabel(lost ? t("FIM DO DESAFIO") : t("DESAFIO CONCLUÍDO!"), k.vec2(CX, 66), { scale: 2, color: lost ? RED : GREEN });
  addStars(stars, 124);
  addLabel(t("Receitas entregues: {n}", { n: data.completedRecipes }), k.vec2(CX, 180), { color: BLUE });
  addLabel(t("Pontos: {score}", { score: data.score }), k.vec2(CX, 216), { scale: 2, color: ORANGE });
  addLabel(data.settled.coins, k.vec2(CX, 254), { color: YELLOW });
  const line = addLabel(getPlayerName() ? t("Enviando para o ranking de hoje...") : "", k.vec2(CX, 290), { color: GRAY });
  data.settled.global.then((position) => {
    if (!line.exists() || !getPlayerName()) return;
    line.color = position ? YELLOW : GRAY;
    line.text = position ? t("{trophy} {n}º lugar no ranking de hoje!", { n: position }) : t("Sem o ranking de hoje agora");
  });

  // Uma saída só, por qualquer botão
  let left = false;
  const once = (go) => () => {
    if (left) return;
    left = true;
    go();
  };
  const retry = once(playDaily);
  const toMenu = once(() => k.go("menu"));
  addButton(t("TENTAR DE NOVO"), k.vec2(CX - 136, 374), retry, { width: 240, height: 48, tone: "orange", first: true });
  addButton(`${ICON.trophy} RANKING`, k.vec2(CX + 136, 374), once(() => k.go("ranking", { mode: "daily", highlight: data.runId })), {
    width: 240,
    height: 48,
    tone: "dim",
  });
  addButton(t("MENU"), k.vec2(CX, 430), toMenu, { width: 200, height: 40, tone: "dim" });
  onConfirm(retry);
  onBack(toMenu);
}

// ==================== VITÓRIA (todos os níveis) ====================
function showVictory(data) {
  const coins = payCoins(data);
  const session = data.session ?? null;
  const role = session ? session.role : "solo";
  const goTo = makeGoOnce();

  playSfx("victory");
  k.wait(3.2, () => playMusic("menu"));
  addConfetti();

  const ranking = saveRun(data, data.totalScore, data.stars);
  // Quem escolheu começar mais à frente jogou só uma parte dos níveis
  const levels = data.stars.length;
  const maxStars = levels * STAR_THRESHOLDS.length;

  // Depois do nível 10 dá para seguir na mesma partida, na hora extra
  const overtime = data.level < LEVELS.length;
  let advanced = false;
  const keepGoing = () => {
    if (advanced) return;
    advanced = true;
    playLevel(
      {
        level: data.level + 1,
        totalScore: data.totalScore,
        stars: data.stars,
        runId: data.runId,
        standings: data.standings ?? [],
        story: data.story,
        ...localCrew(data),
      },
      session,
      goTo,
    );
  };
  const overtimeText = t("{clock} HORA EXTRA · NÍVEL {n}", { n: data.level + 1 });

  if (overtime && !isCrew(data)) {
    addPanel(640, 440, k.vec2(CX, 256));
    addLabel(t("VOCÊ ZEROU O JOGO!"), k.vec2(CX, 76), { scale: 2, color: GREEN });
    addStars(data.stars[data.stars.length - 1], 146);
    addLabel(t("Estrelas: {n}", { n: `${sum(data.stars)}/${maxStars}` }), k.vec2(CX, 212), { color: BLUE });
    addLabel(`Total: ${data.totalScore}`, k.vec2(CX, 246), { scale: 2, color: ORANGE });
    addLabel(coins, k.vec2(CX, 280), { color: YELLOW });
    const goMenu = () => goTo("menu");
    addButton(overtimeText, k.vec2(CX, 332), keepGoing, { width: 460, height: 60, tone: "red", first: true });
    addButton(t("{trophy} RANKING"), k.vec2(CX - 108, 408), () => goTo("ranking", { mode: "solo", highlight: data.runId }), {
      width: 200,
      height: 48,
      tone: "orange",
    });
    addButton("MENU", k.vec2(CX + 108, 408), goMenu, { width: 200, height: 48, tone: "dim" });
    onConfirm(keepGoing);
    onBack(goMenu);
    return;
  }

  addPanel(640, 468, k.vec2(CX, 250));
  addLabel(
    isCrew(data) ? t("{trophy} A EQUIPE VENCEU! {trophy}") : t("{trophy} VOCÊ VENCEU! {trophy}"),
    k.vec2(CX, 50),
    { scale: 2, color: YELLOW },
  );
  addLabel(
    `${t(levels > 1 ? "{levels} níveis  ·  {star} {stars}  ·  {score} pontos" : "1 nível  ·  {star} {stars}  ·  {score} pontos", {
      levels,
      stars: `${sum(data.stars)}/${maxStars}`,
      score: data.totalScore,
    })}  ·  ${coins}`,
    k.vec2(CX, 90),
    { color: ORANGE },
  );

  if (isCrew(data)) {
    // Com mais gente: ranking com todo mundo
    addLabel(t(session ? "{trophy} RANKING DA SALA" : "{trophy} RANKING DA EQUIPE"), k.vec2(CX, 128), { color: YELLOW });
    addBoard(data.standings ?? [], {
      y: 160,
      gap: 24,
      highlight: highlightSelf(data),
    });
    addRankingLine(ranking, 360);

    if (role === "client") {
      addWaitingForHost(398);
      addLeaveRoom(session, 446);
      return;
    }
    // Com mais gente, a hora extra entra em cima dos outros botões
    if (overtime) addButton(overtimeText, k.vec2(CX, 402), keepGoing, { width: 460, height: 48, tone: "red", first: true });
    const buttonsY = overtime ? 456 : 418;
    const height = overtime ? 42 : 54;
    if (!session) {
      const again = () => goTo("local");
      const goMenu = () => goTo("menu");
      addButton(t("JOGAR DE NOVO"), k.vec2(CX - 125, buttonsY), again, { width: 220, height });
      addButton("MENU", k.vec2(CX + 125, buttonsY), goMenu, { width: 220, height, tone: "dim" });
      onConfirm(overtime ? keepGoing : again);
      onBack(goMenu);
      return;
    }
    const toLobby = () => backToLobby(session);
    addButton(t("VOLTAR PRA SALA"), k.vec2(CX, buttonsY), toLobby, { width: 300, height, tone: overtime ? "dim" : "green" });
    onConfirm(overtime ? keepGoing : toLobby);
    onBack(toLobby);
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

  onConfirm(goMenu);
  onBack(goMenu);
}

// ==================== FIM DO PESADELO ====================
// A fase secreta fica fora do ranking: vale moedas e estrelas na lista de níveis.
// Quem veio pela pelúcia acorda no nível em que estava.
function showNightmareResults(data) {
  const coins = payCoins(data);
  const goTo = makeGoOnce();
  const levelStars = starsFor(data.completedRecipes, data.thresholds);
  recordNightmare(levelStars);

  addBackdrop();
  addPanel(600, 400, k.vec2(CX, 250));
  addLabel(t(levelStars ? "{moon} VOCÊ SOBREVIVEU!" : "{moon} O PESADELO TE PEGOU!"), k.vec2(CX, 88), {
    scale: 2,
    color: levelStars ? GREEN : RED,
  });
  addStars(levelStars, 150);
  addLabel(
    t("Receitas: {n}  ·  precisa de {goal} para {star}", {
      n: data.completedRecipes,
      goal: data.thresholds[0],
    }),
    k.vec2(CX, 212),
    { color: BLUE },
  );
  addLabel(t("Pontos do nível: {score}", { score: data.score }), k.vec2(CX, 242));
  addLabel(coins, k.vec2(CX, 272), { color: YELLOW });

  const again = () => goTo("game", { nightmare: true, level: data.level, wakeUpTo: data.wakeUpTo });
  const wakeUp = () => (data.wakeUpTo ? goTo("game", data.wakeUpTo) : goTo("levels"));
  const leave = () => goTo("menu");
  addButton(t(data.wakeUpTo ? "ACORDAR" : "NÍVEIS"), k.vec2(CX - 176, 338), wakeUp, { width: 180 });
  addButton(t("JOGAR DE NOVO"), k.vec2(CX + 26, 338), again, { width: 200, tone: "orange" });
  addButton("MENU", k.vec2(CX + 200, 338), leave, { width: 124, tone: "dim" });
  addKeyHint(t("ESPAÇO: continuar · ESC: menu"), 392);
  onConfirm(wakeUp);
  onBack(leave);
}

// ==================== GAME OVER ====================
function showGameOverResults(data) {
  const session = data.session ?? null;
  const role = session ? session.role : "solo";
  const thresholds = data.thresholds ?? STAR_THRESHOLDS;
  const runScore = data.previousScore + data.score;
  // No infinito não há estrelas: vai o número de pizzas
  const { ranking, coins } = settle(data, runScore, data.endless ? [data.completedRecipes] : data.stars);
  const result = { scene: "gameover", data };
  const goTo = makeGoOnce();

  addBackdrop();
  awardCertificates(data);
  playMusic("menu");

  let buttonY = 340;
  if (isCrew(data)) {
    // Com mais gente: placar curto e os melhores até aqui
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
    addLabel(coins, k.vec2(CX, data.local ? 450 : 318), { color: YELLOW });
    addLabel(t("Pontuação da equipe: {score}", { score: runScore }), k.vec2(CX, 142), {
      scale: 2,
      color: ORANGE,
    });
    addRankingLine(ranking, 176);
    addLabel(t("{trophy} MELHORES ATÉ AGORA"), k.vec2(CX, 212), {
      color: YELLOW,
    });
    addBoard((data.standings ?? []).slice(0, data.local ? MAX_LOCAL : 3), {
      y: 242,
      highlight: highlightSelf(data),
    });
    buttonY = data.local ? 368 : 352;
  } else {
    addPanel(600, 420, k.vec2(CX, 250));
    const title = !data.endless
      ? "{clock} TEMPO ESGOTADO! {clock}"
      : data.lives > 0
        ? "{infinity} FIM DA PARTIDA!"
        : "{heartEmpty} ACABARAM AS VIDAS!";
    addLabel(t(title), k.vec2(CX, 80), { scale: 2, color: RED });
    addLabel(
      data.endless
        ? t("{infinity} MODO INFINITO  ·  você aguentou {time}", { time: minutes(data.elapsed) })
        : t("NÍVEL {n}", { n: data.level }),
      k.vec2(CX, 126),
      { color: PURPLE },
    );
    addLabel(
      data.endless
        ? t("Receitas entregues: {n}", { n: data.completedRecipes })
        : t("Receitas: {n}  ·  precisa de {goal} para {star}", {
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
    addLabel(coins, k.vec2(CX, 284), { color: YELLOW });
  }

  if (role === "client") {
    addWaitingForHost(buttonY - 6);
    addLeaveRoom(session, buttonY + 48, { shop: () => goTo("shop", { result, session, waiting: true }) });
    return;
  }

  // No infinito, perdeu, começa outra partida
  const retryData = data.endless
    ? { runId: newRunId(), endless: true }
    : {
        level: data.level,
        totalScore: data.previousScore,
        stars: data.stars,
        runId: data.runId,
        standings: data.standingsBefore ?? [],
        story: data.story,
        again: true,
        ...localCrew(data),
      };
  let retried = false;
  const retryLevel = () => {
    if (retried) return;
    retried = true;
    playLevel(retryData, session, goTo);
  };
  const leave = () => (role === "host" ? backToLobby(session) : goTo("menu"));

  const retryText = t(data.endless ? "JOGAR DE NOVO" : "TENTAR DE NOVO");
  // Compra power-ups e segue direto para o nível, ou volta para cá
  const shop = () => goTo("shop", { next: retryData, result, session });
  addButton(retryText, k.vec2(CX - 155, buttonY), retryLevel, { width: 230, first: true });
  addButton(t("{cart} LOJA"), k.vec2(CX + 42, buttonY), shop, { width: 148, tone: "dim" });
  addButton(role === "host" ? t("SALA") : "MENU", k.vec2(CX + 196, buttonY), leave, {
    width: 144,
    tone: "dim",
  });

  addKeyHint(
    role === "host"
      ? t("ESPAÇO: repetir · ESC: voltar pra sala")
      : t("ESPAÇO: repetir · ESC: menu"),
    buttonY + 62,
  );

  onConfirm(retryLevel);
  onBack(leave);
}

// ==================== GAME OVER NO PESADELO ====================
// Quase meio segundo de silêncio e tela escura, e aí o Fredbear, com o grito mais grave
const SILENCE = 0.45;
const FREDBEAR_SCREAM = 1.1;
function nightmareGameOver(data) {
  // A versão preta dele, para quem já tem as 3 estrelas do pesadelo
  const who = nightmareStars() === 3 ? "black" : "fredbear";
  const sprite = scareSprite(who);
  let age = 0;
  const jumpscare = k.add([
    k.z(500),
    {
      update() {
        age += k.dt();
      },
      draw() {
        box(0, 0, GAME_WIDTH, GAME_HEIGHT, C.ink);
        const face = age - SILENCE;
        if (face < 0) return;
        const scale = [0.6, 1.1, 1.5][Math.min(2, Math.floor(face * 18))];
        const jitter = () => snap(k.rand(-7, 7));
        drawSpriteAt(sprite, CX - (SCARE.width / 2) * PX * scale + jitter(), GAME_HEIGHT / 2 - SCARE.middle * PX * scale + jitter(), {
          scale,
          frame: jawFrame(face),
        });
        if (face > 0.5) {
          drawText({ text: "GAME OVER", pos: k.vec2(CX, GAME_HEIGHT - 56), scale: 5, color: RED, outline: true });
        }
      },
    },
  ]);
  k.wait(SILENCE, () => {
    playNightmareScream(who, FREDBEAR_SCREAM);
    rumble("all", { strong: 1, weak: 1, ms: 1200 });
    burstStatic(isCalm() ? 0.3 : 0.9, 1.2);
    k.shake(40);
  });
  k.wait(SILENCE + FREDBEAR_SCREAM + 0.3, () => {
    jumpscare.destroy();
    showNightmareResults(data);
  });
}
