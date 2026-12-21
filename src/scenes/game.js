import {
  k,
  WHITE,
  BLACK,
  INK,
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
  HUD_HEIGHT,
  KITCHEN_RIGHT,
  OVEN_COOK_TIME,
  OVEN_BURN_TIME,
  INTERACT_RANGE,
  PLAYER_SPEED,
  STATION_SIZE,
  HIT_PENALTY,
  HIT_PENALTY_MAX,
  HIT_STREAK_WINDOW,
  INGREDIENT_ICONS,
  RECIPES,
  LEVELS,
  levelSettings,
  stationLayout,
} from "../config.js";
import {
  isMobile,
  mobileInput,
  isPortrait,
  setFocusHandlers,
} from "../device.js";
import { playSfx, playScreech } from "../audio.js";
import { drawCheckerFloor, drawVignette, drawFreddy } from "../draw.js";
import {
  addLightFlicker,
  addPanel,
  addLabel,
  addButton,
  showFeedback,
} from "../ui.js";
import {
  createAnimatronic,
  updateAnimatronic,
  isStationBlocked,
  animatronicSnap,
  applyAnimatronicSnap,
  smoothAnimatronic,
  drawAnimatronic,
  drawAnimatronicOverlay,
  eyePositions,
} from "../animatronics.js";
import { getPlayerName, newRunId } from "../ranking.js";
import {
  enterScene,
  bindSession,
  starsFor,
  starRow,
  leaveRoom,
} from "./common.js";

// Host manda o estado da cozinha 15x por segundo; cada jogador manda a posição 20x
const SNAPSHOT_EVERY = 1 / 15;
const INPUT_EVERY = 1 / 20;
const PLAYER_MIN_Y = HUD_HEIGHT + 40;

const STATION_STYLES = {
  oven: { body: k.rgb(72, 72, 86), icon: "🔥" },
  delivery: { body: k.rgb(46, 104, 72), icon: "🍽️" },
  trash: { body: k.rgb(64, 64, 70), icon: "🗑️" },
};

export function registerGameScene() {
  k.scene("game", gameScene);
}

// ==================== GAME SCENE ====================
// Três jeitos de rodar a mesma cena:
//   solo   - jogo normal, tudo local
//   host   - roda a partida de verdade e manda o estado para a sala
//   client - mexe o próprio Freddy e mostra o que o host manda
function gameScene({
  level = 1,
  totalScore = 0,
  stars = [],
  runId = newRunId(),
  session = null,
  roster = null,
  // Placar acumulado dos jogadores nas fases anteriores: [{ id, name, color, points, pizzas }]
  standings = [],
} = {}) {
  enterScene({ inGame: true });

  const role = session ? session.role : "solo";
  const online = role !== "solo";
  const authority = role !== "client";
  const selfId = session ? session.selfId : "local";
  const team = roster ?? [{ id: "local", name: getPlayerName(), color: -1 }];
  const cfg = levelSettings(level, team.length);

  let score = 0;
  let combo = 0;
  let gameTime = cfg.maxTime;
  let completedRecipes = 0;
  let orders = [];
  let spawnTimer = 0;
  let nearestStation = null;
  let paused = false;
  let levelOver = false;
  let pauseLayer = null;
  let menuLayer = null;
  let snapshotTimer = 0;
  let inputTimer = 0;
  let hostAway = false;
  let lastSnapshotAt = k.time();

  // ==================== EFEITOS ====================
  // O host executa o efeito e repassa para a sala
  const FX = {
    text: ({ text, x, y, color, size, duration, rise }) =>
      showFeedback(text, k.vec2(x, y), { color, size, duration, rise }),
    sfx: ({ name }) => playSfx(name),
    shake: ({ n }) => k.shake(n),
    ring: ({ x, y }) => addRing(x, y),
    hurt: () => {
      playSfx("error");
      k.shake(8);
    },
    // Encostou na Taylor: a cara dela pula na tela (só de quem levou)
    scare: () => {
      playScreech(0.7);
      k.shake(25);
      k.flash(RED, 0.25);
      const layer = k.add([k.z(600)]);
      layer.add([
        k.rect(GAME_WIDTH, GAME_HEIGHT),
        k.color(BLACK),
        k.opacity(0.7),
      ]);
      const taylor = { type: "taylor", facing: -1, moving: false, scary: true };
      const face = layer.add([
        k.pos(GAME_WIDTH / 2, GAME_HEIGHT / 2),
        k.scale(3),
        {
          draw() {
            drawAnimatronic(taylor);
          },
        },
      ]);
      k.tween(
        3,
        9,
        0.25,
        (sc) => {
          face.scale = k.vec2(sc);
          face.pos = k.vec2(GAME_WIDTH / 2, GAME_HEIGHT / 2 + 20 * sc);
        },
        k.easings.easeOutQuad,
      );
      k.wait(0.75, () => layer.destroy());
    },
  };

  function fx(kind, args = {}) {
    FX[kind](args);
    if (role === "host") session.broadcast({ t: "fx", kind, args });
  }

  // Só no aparelho de um jogador (barulho de pegar ingrediente, por exemplo)
  function fxFor(p, kind, args = {}) {
    if (p.isLocal) FX[kind](args);
    else if (role === "host") session.sendTo(p.pid, { t: "fx", kind, args });
  }

  function addRing(x, y) {
    k.add([
      k.circle(12),
      k.pos(x, y),
      k.anchor("center"),
      k.color(YELLOW),
      k.opacity(0.8),
      k.lifespan(0.2, { fade: 0.2 }),
      k.z(200),
    ]);
  }

  // ==================== KITCHEN ====================
  k.add([
    k.z(0),
    {
      draw() {
        drawCheckerFloor(
          0,
          HUD_HEIGHT,
          KITCHEN_RIGHT,
          GAME_HEIGHT - HUD_HEIGHT,
        );

        // Balcão entre as estações de ingredientes e os fornos
        k.drawRect({
          pos: k.vec2(20, 200),
          width: KITCHEN_RIGHT - 40,
          height: 16,
          radius: 4,
          color: k.rgb(120, 66, 30),
          outline: { width: 2, color: INK },
        });
        k.drawRect({
          pos: k.vec2(22, 201),
          width: KITCHEN_RIGHT - 44,
          height: 4,
          color: k.rgb(170, 104, 56),
        });
      },
    },
  ]);

  k.add([
    k.z(150),
    {
      draw() {
        drawVignette(
          0,
          HUD_HEIGHT,
          KITCHEN_RIGHT,
          GAME_HEIGHT - HUD_HEIGHT,
          0.45,
        );
      },
    },
  ]);

  addLightFlicker({
    x: 0,
    y: HUD_HEIGHT,
    width: KITCHEN_RIGHT,
    height: GAME_HEIGHT - HUD_HEIGHT,
  });

  // ==================== STATIONS ====================
  function ovenStatus(oven) {
    if (!oven.item) return "empty";
    if (oven.item.burnt) return "burnt";
    return oven.elapsed < OVEN_COOK_TIME ? "cooking" : "done";
  }

  // 🔥 e ❗ em cima do forno quando a pizza fica pronta.
  // Passou da metade da barra de queimar, o ❗ começa a piscar (e acelera no fim).
  function drawBurnAlert(burnProgress) {
    const y = -STATION_SIZE / 2 - 36;
    const urgent = burnProgress > 0.5;
    const speed = burnProgress > 0.8 ? 26 : 14;
    k.drawText({ text: "🔥", pos: k.vec2(-12, y), size: 20, anchor: "center" });

    if (urgent && Math.sin(k.time() * speed) < 0) return;
    const s = urgent ? 1 + Math.abs(Math.sin((k.time() * speed) / 2)) * 0.15 : 1;
    const x = 13;
    k.drawCircle({
      pos: k.vec2(x, y),
      radius: 11 * s,
      color: urgent ? RED : YELLOW,
      outline: { width: 2, color: INK },
    });
    k.drawRect({
      pos: k.vec2(x, y - 2.5 * s),
      width: 3.6 * s,
      height: 9 * s,
      radius: 1.5,
      anchor: "center",
      color: urgent ? WHITE : INK,
    });
    k.drawCircle({
      pos: k.vec2(x, y + 5 * s),
      radius: 1.9 * s,
      color: urgent ? WHITE : INK,
    });
  }

  function drawOvenBar(oven) {
    const status = ovenStatus(oven);
    if (status === "empty") return;

    const width = 70;
    const pos = k.vec2(-width / 2, -STATION_SIZE / 2 - 14);
    k.drawRect({
      pos,
      width,
      height: 8,
      radius: 4,
      color: BLACK,
      opacity: 0.6,
    });

    if (status === "cooking") {
      k.drawRect({
        pos,
        width: width * (oven.elapsed / OVEN_COOK_TIME),
        height: 8,
        radius: 4,
        color: ORANGE,
      });
    } else if (status === "done") {
      const burnProgress = Math.min(
        1,
        (oven.elapsed - OVEN_COOK_TIME) / OVEN_BURN_TIME,
      );
      const blinking = burnProgress > 0.5 && Math.sin(k.time() * 18) > 0;
      k.drawRect({ pos, width, height: 8, radius: 4, color: GREEN });
      k.drawRect({
        pos,
        width: width * burnProgress,
        height: 8,
        radius: 4,
        color: blinking ? YELLOW : RED,
      });
      drawBurnAlert(burnProgress);
    } else {
      k.drawRect({
        pos,
        width,
        height: 8,
        radius: 4,
        color: k.rgb(60, 60, 60),
      });
    }
  }

  function stationIcon(station) {
    if (station.oven) {
      const status = ovenStatus(station.oven);
      if (status === "done") return "🍕";
      if (status === "burnt") return "💨";
      return "🔥";
    }
    return (
      INGREDIENT_ICONS[station.stationType] ??
      STATION_STYLES[station.stationType].icon
    );
  }

  const stationObjects = stationLayout(team.length, level).map((s, index) =>
    k.add([
      k.pos(s.x, s.y),
      k.z(5),
      {
        index,
        stationType: s.type,
        name: s.name,
        oven:
          s.type === "oven"
            ? { item: null, elapsed: 0, warned: false }
            : null,
        highlighted: false,
        draw() {
          const half = STATION_SIZE / 2;
          const body =
            STATION_STYLES[this.stationType]?.body ?? k.rgb(122, 80, 48);

          k.drawRect({
            pos: k.vec2(0, 6),
            width: STATION_SIZE,
            height: STATION_SIZE,
            radius: 10,
            anchor: "center",
            color: BLACK,
            opacity: 0.35,
          });
          k.drawRect({
            width: STATION_SIZE,
            height: STATION_SIZE,
            radius: 10,
            anchor: "center",
            color: body,
            outline: this.highlighted
              ? { width: 4, color: YELLOW }
              : { width: 2, color: INK },
          });

          // Brilho do forno ligado
          if (this.oven && ovenStatus(this.oven) === "cooking") {
            k.drawCircle({
              pos: k.vec2(0, -8),
              radius: 26,
              color: ORANGE,
              opacity: 0.25 + Math.sin(k.time() * 8) * 0.1,
            });
          }

          const idleOven = this.oven && !this.oven.item;
          k.drawText({
            text: stationIcon(this),
            pos: k.vec2(0, -8),
            size: 36,
            font: "pixel",
            anchor: "center",
            opacity: idleOven ? 0.45 : 1,
          });

          k.drawRect({
            pos: k.vec2(0, half - 12),
            width: STATION_SIZE - 10,
            height: 18,
            radius: 5,
            anchor: "center",
            color: BLACK,
            opacity: 0.5,
          });
          k.drawText({
            text: this.name,
            pos: k.vec2(0, half - 12),
            size: 15,
            anchor: "center",
          });

          if (this.oven) drawOvenBar(this.oven);
        },
      },
    ]),
  );

  // ==================== ANIMATRÔNICOS ====================
  const animatronics = cfg.animatronics.map(createAnimatronic);

  animatronics.forEach((a) => {
    k.add([
      k.pos(a.x, a.y),
      k.z(10),
      {
        update() {
          this.pos = k.vec2(a.x, a.y);
          this.z = 10 + a.y / 20;
        },
        draw() {
          drawAnimatronic(a);
        },
      },
    ]);
  });

  k.add([
    k.z(6),
    {
      draw() {
        animatronics.forEach((a) => drawAnimatronicOverlay(a, stationObjects));
      },
    },
  ]);

  // ==================== APAGÃO ====================
  // on: luz normal · warn: piscando (vai apagar) · dark: só a luz em volta de cada Freddy
  let lights = "on";
  let lightTimer = cfg.blackout?.first ?? 0;

  function updateLights(dt) {
    if (!cfg.blackout) return;
    lightTimer -= dt;
    if (lightTimer > 0) return;
    if (lights === "on") {
      lights = "warn";
      lightTimer = 1.5;
      fx("sfx", { name: "powerdown" });
    } else if (lights === "warn") {
      lights = "dark";
      lightTimer = cfg.blackout.duration;
    } else {
      lights = "on";
      lightTimer = k.rand(...cfg.blackout.every);
    }
  }

  if (cfg.blackout) {
    const kitchen = {
      pos: k.vec2(0, HUD_HEIGHT),
      width: KITCHEN_RIGHT,
      height: GAME_HEIGHT - HUD_HEIGHT,
    };
    k.add([
      k.z(90),
      {
        draw() {
          if (lights === "on") return;
          if (lights === "warn") {
            if (Math.sin(k.time() * 35) > 0.2) {
              k.drawRect({ ...kitchen, color: BLACK, opacity: 0.7 });
            }
            return;
          }
          const beams = [...players.values()].map((p) => p.pos.add(0, -10));
          k.drawSubtracted(
            () => k.drawRect({ ...kitchen, color: BLACK, opacity: 0.94 }),
            () => beams.forEach((pos) => k.drawCircle({ pos, radius: 112 })),
          );
          // Borda do facho de luz em degradê: anéis cada vez mais claros
          [
            [112, 100, 0.6],
            [100, 90, 0.35],
            [90, 82, 0.15],
          ].forEach(([outer, inner, opacity]) => {
            k.drawSubtracted(
              () =>
                beams.forEach((pos) =>
                  k.drawCircle({ pos, radius: outer, color: BLACK, opacity }),
                ),
              () => beams.forEach((pos) => k.drawCircle({ pos, radius: inner })),
            );
          });
          // Olhos dos animatrônicos brilhando no escuro
          animatronics.forEach((a) => {
            eyePositions(a).forEach((eye) => {
              const pos = k.vec2(a.x + eye.x, a.y + eye.y);
              k.drawCircle({ pos, radius: 5, color: RED, opacity: 0.35 });
              k.drawCircle({ pos, radius: 1.8, color: k.rgb(255, 90, 90) });
            });
          });
        },
      },
    ]);
  }

  // ==================== PLAYERS ====================
  const actionHint = isMobile ? "⚡" : "ESPAÇO";

  function heldItemLabel(item) {
    if (item.burnt) return "🍕💨";
    if (item.cooked) return "🍕✨";
    return item.ingredients.map((ing) => INGREDIENT_ICONS[ing]).join("");
  }

  const players = new Map();

  function addPlayer(info, i, count) {
    const spread = Math.min(70, (KITCHEN_RIGHT - 160) / Math.max(1, count));
    const p = k.add([
      k.pos(345 + (i - (count - 1) / 2) * spread, 400),
      k.z(10),
      {
        pid: info.id,
        nick: info.name,
        accent: online ? playerColor(info.color) : null,
        isLocal: info.id === selfId,
        heldItem: null,
        facing: 1,
        moving: false,
        stun: 0,
        hitCooldown: 0,
        hitStreak: 0,
        lastHitAt: -Infinity,
        target: null,
        draw() {
          drawPlayer(this);
        },
      },
    ]);
    players.set(info.id, p);
    return p;
  }

  function drawPlayer(p) {
    // Círculo no chão só embaixo do próprio Freddy, para se achar no meio da bagunça
    if (p.accent && p.isLocal) {
      k.drawEllipse({
        pos: k.vec2(0, 23),
        radiusX: 21,
        radiusY: 7,
        color: p.accent,
        opacity: 0.5,
      });
    }

    const bob = p.moving ? -Math.abs(Math.sin(k.time() * 14)) * 2 : 0;
    const stunned = p.stun > 0;
    k.pushTransform();
    if (stunned) k.pushTranslate(Math.sin(k.time() * 50) * 1.5, 0);
    drawFreddy({ facing: p.facing, bob, accent: p.accent });
    k.popTransform();

    if (stunned) {
      k.drawText({
        text: "💫",
        pos: k.vec2(-18, -36),
        size: 18,
        anchor: "center",
      });
    }

    // Online: nome em cima da cartola, na cor do jogador
    if (online) {
      const tag = k.formatText({
        text: p.nick,
        size: 13,
        pos: k.vec2(0, -50),
        anchor: "center",
        color: p.isLocal ? INK : p.accent,
      });
      k.drawRect({
        pos: k.vec2(0, -50),
        width: tag.width + 12,
        height: 17,
        radius: 5,
        anchor: "center",
        color: p.isLocal ? p.accent : BLACK,
        opacity: p.isLocal ? 0.95 : 0.7,
      });
      k.drawFormattedText(tag);
    }

    // O que está na mão fica acima da cabeça (acima do nome, no online)
    if (p.heldItem) {
      const itemY = online ? -76 : -56;
      const label = k.formatText({
        text: heldItemLabel(p.heldItem),
        size: 16,
        pos: k.vec2(0, itemY),
        anchor: "center",
      });
      k.drawRect({
        pos: k.vec2(0, itemY),
        width: label.width + 14,
        height: 26,
        radius: 8,
        anchor: "center",
        color: BLACK,
        opacity: 0.65,
      });
      k.drawFormattedText(label);
    }

    if (p.isLocal && nearestStation && !paused) {
      k.drawText({
        text: actionHint,
        pos: k.vec2(0, 38),
        size: 13,
        anchor: "center",
        color: YELLOW,
        opacity: Math.sin(k.time() * 5) * 0.4 + 0.6,
      });
    }
  }

  team.forEach((info, i) => addPlayer(info, i, team.length));
  const me =
    players.get(selfId) ??
    addPlayer({ id: selfId, name: getPlayerName(), color: 0 }, 0, 1);

  function removePlayer(id) {
    const p = players.get(id);
    if (!p) return;
    players.delete(id);
    showFeedback(`${p.nick} saiu`, p.pos.add(0, -40), {
      color: GRAY,
      size: 16,
    });
    p.destroy();
  }

  // ==================== HUD ====================
  k.add([
    k.z(100),
    {
      draw() {
        k.drawRect({
          width: GAME_WIDTH,
          height: HUD_HEIGHT,
          color: k.rgb(14, 12, 22),
        });
        k.drawRect({
          pos: k.vec2(0, HUD_HEIGHT - 3),
          width: GAME_WIDTH,
          height: 3,
          color: ORANGE,
        });
      },
    },
  ]);

  const addHudText = (text, x, color, anchor = "left", size = 18) =>
    k.add([
      k.text(text, { size }),
      k.pos(x, 21),
      k.anchor(anchor),
      k.color(color),
      k.scale(1),
      k.z(101),
    ]);

  const scoreText = addHudText("PONTOS: 0", 16, ORANGE);
  const comboText = addHudText("COMBO: 0x", 180, GREEN);
  const recipesText = addHudText("RECEITAS: 0", 300, BLUE);
  const starsText = addHudText(starRow(0), 465, WHITE);
  const timerText = addHudText("", 610, WHITE, "center", 22);
  const levelText = addHudText("", 880, PURPLE, "right");

  const menuButton = addButton(
    online ? "🚪" : "⏸️",
    k.vec2(916, 22),
    () => (online ? toggleRoomMenu() : setPaused(!paused)),
    {
      width: 40,
      height: 32,
      size: 18,
      color: k.rgb(60, 54, 80),
    },
  );
  menuButton.z = 150;

  function updateHud() {
    const levelLabel = `NÍVEL ${level}/${LEVELS.length}`;
    levelText.text = online ? `👥${players.size}  ${levelLabel}` : levelLabel;
    scoreText.text = `PONTOS: ${score}`;
    comboText.text = `COMBO: ${combo}x`;
    // Mostra quanto falta para a próxima estrela
    const goal = cfg.thresholds.find((t) => completedRecipes < t);
    recipesText.text = goal
      ? `RECEITAS: ${completedRecipes}/${goal}`
      : `RECEITAS: ${completedRecipes}`;
    starsText.text = starRow(starsFor(completedRecipes, cfg.thresholds));

    const timeLeft = Math.max(0, Math.ceil(gameTime));
    const min = Math.floor(timeLeft / 60);
    const sec = timeLeft % 60;
    timerText.text = `⏱️ ${min}:${sec.toString().padStart(2, "0")}`;

    if (gameTime <= 30) {
      timerText.color = RED;
      timerText.scale = k.vec2(1 + Math.abs(Math.sin(k.time() * 4)) * 0.12);
    }
  }

  updateHud();

  // ==================== ORDERS ====================
  function generateOrder() {
    if (orders.length >= cfg.maxOrders) return;

    const unlocked = RECIPES.map((_, i) => i).filter(
      (i) => RECIPES[i].from <= level,
    );
    const recipeIndex = unlocked[Math.floor(Math.random() * unlocked.length)];
    const time = Math.round(RECIPES[recipeIndex].time * cfg.orderTimeFactor);
    orders.push({ recipeIndex, timeLeft: time, maxTime: time });
  }

  if (authority) generateOrder();

  const newRecipes = RECIPES.filter((r) => r.from === level && level > 1);
  const intro = [
    `NÍVEL ${level}  ·  meta: ${cfg.thresholds[0]} receitas pra ⭐`,
    newRecipes.length
      ? `Pizzas novas: ${newRecipes.map((r) => r.name).join(", ")}`
      : "",
    cfg.intro ?? "",
  ].filter(Boolean);
  k.wait(0.4, () => {
    showFeedback(intro.join("\n"), k.vec2(KITCHEN_RIGHT / 2, 240), {
      color: YELLOW,
      size: 22,
      duration: 4,
      rise: false,
    });
  });

  k.add([
    k.z(50),
    {
      draw() {
        const panelX = KITCHEN_RIGHT + 10;
        const panelWidth = GAME_WIDTH - panelX - 10;
        const centerX = panelX + panelWidth / 2;

        k.drawRect({
          pos: k.vec2(panelX, HUD_HEIGHT + 6),
          width: panelWidth,
          height: GAME_HEIGHT - HUD_HEIGHT - 12,
          radius: 10,
          color: k.rgb(16, 14, 26),
          outline: { width: 2, color: ORANGE },
        });
        k.drawText({
          text: "PEDIDOS",
          pos: k.vec2(centerX, HUD_HEIGHT + 24),
          size: 18,
          anchor: "center",
          color: ORANGE,
        });

        if (orders.length === 0) {
          k.drawText({
            text: "Aguardando...",
            pos: k.vec2(centerX, 120),
            size: 15,
            anchor: "center",
            color: GRAY,
          });
        }

        // Com muitos pedidos (online, sala cheia) os cartões encolhem para caber
        const top = 84;
        const space = GAME_HEIGHT - top - 10;
        const step = Math.min(100, space / Math.max(1, orders.length));
        const height = step - 8;
        const compact = height < 84;

        orders.forEach((order, i) => {
          const recipe = RECIPES[order.recipeIndex];
          const x = panelX + 10;
          const y = top + i * step;
          const width = panelWidth - 20;
          const progress = Math.max(0, order.timeLeft / order.maxTime);
          const urgent = progress <= 0.25;
          const barColor =
            progress > 0.5 ? GREEN : progress > 0.25 ? YELLOW : RED;

          k.drawRect({
            pos: k.vec2(x, y),
            width,
            height,
            radius: 8,
            color: k.rgb(36, 30, 50),
            outline: {
              width: 2,
              color:
                urgent && Math.sin(k.time() * 12) > 0
                  ? RED
                  : k.rgb(80, 72, 100),
            },
          });
          const icons = recipe.ingredients
            .map((ing) => INGREDIENT_ICONS[ing])
            .join("");
          const barY = compact ? y + height - 11 : y + 60;

          k.drawText({
            text: recipe.name,
            pos: k.vec2(centerX, y + (compact ? 10 : 15)),
            size: compact ? 13 : 17,
            anchor: "center",
          });
          k.drawText({
            text: icons,
            pos: k.vec2(centerX, y + (compact ? 27 : 40)),
            size:
              (compact ? 15 : 20) *
              Math.min(1, 6 / recipe.ingredients.length),
            anchor: "center",
          });
          k.drawRect({
            pos: k.vec2(x + 12, barY),
            width: width - 24,
            height: compact ? 6 : 8,
            radius: 4,
            color: BLACK,
            opacity: 0.6,
          });
          k.drawRect({
            pos: k.vec2(x + 12, barY),
            width: (width - 24) * progress,
            height: compact ? 6 : 8,
            radius: 4,
            color: barColor,
          });
          if (!compact) {
            k.drawText({
              text: `${Math.ceil(order.timeLeft)}s`,
              pos: k.vec2(centerX, y + 79),
              size: 14,
              anchor: "center",
              color: urgent ? RED : WHITE,
            });
          }
        });
      },
    },
  ]);

  // ==================== INTERACTION ====================
  function findNearestStation(pos) {
    let nearest = null;
    let minDist = INTERACT_RANGE;

    stationObjects.forEach((station) => {
      const dist = pos.dist(station.pos);
      if (dist < minDist) {
        minDist = dist;
        nearest = station;
      }
    });

    return nearest;
  }

  // Fica parado: subindo, invadiria o HUD (linha de cima) ou a barra do forno
  function stationFeedback(station, text, color, size = 15) {
    const offset = station.oven ? 32 : 14;
    fx("text", {
      text,
      x: station.pos.x,
      y: station.pos.y - STATION_SIZE / 2 - offset,
      color,
      size,
      rise: false,
    });
  }

  // ==================== PLACAR DOS JOGADORES ====================
  // Quem mexeu na pizza (massa, ingrediente, forno, entrega) divide os pontos
  const levelStats = new Map(
    team.map((info) => [
      info.id,
      { id: info.id, name: info.name, color: info.color, points: 0, pizzas: 0 },
    ]),
  );

  function touch(item, p) {
    if (!item.by) item.by = [];
    if (!item.by.includes(p.pid)) item.by.push(p.pid);
  }

  function credit(item, pts) {
    const helpers = item.by?.length ? item.by : [];
    helpers.forEach((id) => {
      const entry = levelStats.get(id);
      if (!entry) return;
      entry.points += Math.round(pts / helpers.length);
      entry.pizzas += 1;
    });
  }

  function deliver(station, p) {
    const item = p.heldItem;

    if (!item) {
      stationFeedback(station, "SEM PIZZA!", "RED");
      return;
    }
    if (item.burnt) {
      stationFeedback(station, "QUEIMADA! 🗑️", "RED");
      return;
    }
    if (!item.cooked) {
      stationFeedback(station, "ASSE PRIMEIRO!", "ORANGE");
      return;
    }

    const heldIng = [...item.ingredients].sort().join(",");
    const orderIndex = orders.findIndex(
      (order) =>
        [...RECIPES[order.recipeIndex].ingredients].sort().join(",") ===
        heldIng,
    );

    if (orderIndex === -1) {
      combo = 0;
      fx("sfx", { name: "error" });
      fx("shake", { n: 10 });
      stationFeedback(station, "ERRADO!", "RED", 20);
      return;
    }

    const pts = RECIPES[orders[orderIndex].recipeIndex].points + combo * 10;
    const starsBefore = starsFor(completedRecipes, cfg.thresholds);
    touch(item, p);
    credit(item, pts);
    score += pts;
    combo++;
    completedRecipes++;
    orders.splice(orderIndex, 1);
    p.heldItem = null;
    fx("sfx", { name: "interaction" });

    fx("text", {
      text: `+${pts}`,
      x: p.pos.x,
      y: p.pos.y - 40,
      color: "GREEN",
      size: 24,
      duration: 1.3,
    });
    if (combo > 1) {
      fx("text", {
        text: `${combo}x COMBO!`,
        x: KITCHEN_RIGHT / 2,
        y: 250,
        color: "GREEN",
        size: 32,
        duration: 1,
      });
    }

    const starsNow = starsFor(completedRecipes, cfg.thresholds);
    if (starsNow > starsBefore) {
      fx("sfx", { name: "levelComplete" });
      fx("text", {
        text: `${starRow(starsNow)} ESTRELA!`,
        x: KITCHEN_RIGHT / 2,
        y: 200,
        color: "YELLOW",
        size: 28,
        duration: 1.4,
      });
    }
  }

  function useOven(station, p) {
    const oven = station.oven;
    const status = ovenStatus(oven);
    const item = p.heldItem;

    if (status === "empty") {
      if (!item) return;
      if (item.cooked || item.burnt) {
        stationFeedback(station, "JÁ ASSOU!", "ORANGE");
        return;
      }
      if (item.ingredients.length < 2) {
        stationFeedback(station, "FALTA RECHEIO!", "ORANGE");
        return;
      }

      touch(item, p);
      oven.item = item;
      oven.elapsed = 0;
      oven.warned = false;
      p.heldItem = null;
      fxFor(p, "sfx", { name: "interaction" });
      stationFeedback(station, "🔥", "ORANGE", 20);
      return;
    }

    if (status === "cooking") {
      stationFeedback(station, "⏱️ ASSANDO...", "YELLOW");
      return;
    }

    if (item) {
      stationFeedback(station, "MAOS CHEIAS!", "ORANGE");
      return;
    }

    p.heldItem = oven.item;
    p.heldItem.cooked = status === "done";
    touch(p.heldItem, p);
    oven.item = null;
    fxFor(p, "sfx", { name: "interaction" });
    stationFeedback(
      station,
      status === "done" ? "✅" : "💨",
      status === "done" ? "GREEN" : "GRAY",
      20,
    );
  }

  function addIngredient(station, p) {
    const type = station.stationType;
    const item = p.heldItem;

    if (!item) {
      if (type !== "dough") {
        stationFeedback(station, "MASSA PRIMEIRO!", "ORANGE");
        return;
      }
      p.heldItem = {
        ingredients: ["dough"],
        cooked: false,
        burnt: false,
        by: [p.pid],
      };
      fxFor(p, "sfx", { name: "interaction" });
      stationFeedback(station, "✓", "GREEN", 20);
      return;
    }

    if (item.cooked || item.burnt) {
      stationFeedback(station, "JÁ ASSOU!", "RED");
      return;
    }
    if (type === "dough") {
      stationFeedback(station, "JÁ TEM MASSA!", "RED");
      return;
    }

    item.ingredients.push(type);
    touch(item, p);
    fxFor(p, "sfx", { name: "interaction" });
    stationFeedback(station, "✓", "GREEN", 20);
  }

  // Só quem roda a partida (solo/host) chama isto
  function interact(p, station) {
    if (p.stun > 0) return;

    fx("ring", { x: Math.round(p.pos.x), y: Math.round(p.pos.y) });

    if (isStationBlocked(animatronics, station.index)) {
      fxFor(p, "sfx", { name: "error" });
      stationFeedback(station, "BLOQUEADO! 📦", "PURPLE");
      return;
    }

    switch (station.stationType) {
      case "trash":
        if (p.heldItem) {
          p.heldItem = null;
          fxFor(p, "sfx", { name: "error" });
          stationFeedback(station, "🗑️", "GRAY", 20);
        }
        break;
      case "delivery":
        deliver(station, p);
        break;
      case "oven":
        useOven(station, p);
        break;
      default:
        addIngredient(station, p);
    }
  }

  function tryInteract() {
    if (paused || levelOver || menuLayer || !nearestStation || me.stun > 0) {
      return;
    }
    if (authority) {
      interact(me, nearestStation);
      return;
    }
    // Cliente: manda a estação que está vendo; o host confere a distância
    addRing(me.pos.x, me.pos.y);
    session.send({
      t: "act",
      s: nearestStation.index,
      x: Math.round(me.pos.x),
      y: Math.round(me.pos.y),
    });
  }

  // Animatrônico esbarrou em alguém (decidido por quem roda a partida)
  function hitPlayer(a, p) {
    const at = { x: Math.round(p.pos.x), y: Math.round(p.pos.y - 48) };
    if (a.type === "turbo") {
      const dropped = !!p.heldItem;
      p.heldItem = null;
      p.stun = 0.6;
      p.hitCooldown = 1.5;
      fx("text", {
        ...at,
        text: dropped ? "💥 DERRUBOU!" : "💥",
        color: "RED",
        size: 20,
      });
    } else {
      p.stun = 1.2;
      p.hitCooldown = 2.5;
      fx("text", { ...at, text: "💢 BICADA!", color: "YELLOW", size: 20 });
    }
    fxFor(p, a.type === "taylor" ? "scare" : "hurt");
    penalizeHit(p, at);
  }

  // Esbarrar tira pontos do time e de quem esbarrou; esbarrar seguido tira mais
  function penalizeHit(p, at) {
    const now = k.time();
    p.hitStreak = now - p.lastHitAt < HIT_STREAK_WINDOW ? p.hitStreak + 1 : 1;
    p.lastHitAt = now;
    const penalty = Math.min(HIT_PENALTY * p.hitStreak, HIT_PENALTY_MAX);
    score -= penalty;
    const entry = levelStats.get(p.pid);
    if (entry) entry.points -= penalty;
    fx("text", {
      x: at.x,
      y: at.y - 26,
      text: `-${penalty}`,
      color: "RED",
      size: 24,
      duration: 1.3,
    });
  }

  const world = {
    stations: stationObjects,
    animatronics,
    players: () => [...players.values()],
    hit: hitPlayer,
  };

  // ==================== LEVEL END ====================
  // Precisa de pelo menos 1 estrela para passar de nível
  function goEveryone(scene, data) {
    if (online) session.broadcast({ t: "go", scene, data });
    k.go(scene, { ...data, session });
  }

  // Placar da fase e acumulado, do maior para o menor
  const byPoints = (a, b) => b.points - a.points || b.pizzas - a.pizzas;

  function boards() {
    const levelBoard = [...levelStats.values()].sort(byPoints);
    const total = new Map(standings.map((e) => [e.id, { ...e }]));
    levelBoard.forEach((e) => {
      const prev = total.get(e.id);
      total.set(e.id, {
        ...e,
        points: (prev?.points ?? 0) + e.points,
        pizzas: (prev?.pizzas ?? 0) + e.pizzas,
      });
    });
    return { levelBoard, standings: [...total.values()].sort(byPoints) };
  }

  function endLevel() {
    levelOver = true;
    const levelStars = starsFor(completedRecipes, cfg.thresholds);
    const result = {
      level,
      score,
      completedRecipes,
      runId,
      thresholds: cfg.thresholds,
      roster: online ? session.players : team,
      ...boards(),
      // "Tentar de novo" volta para o placar de antes desta fase
      standingsBefore: standings,
    };

    if (levelStars === 0) {
      goEveryone("gameover", { ...result, previousScore: totalScore, stars });
      return;
    }

    fx("text", {
      text: "⏰ FIM DE TURNO! ⏰",
      x: KITCHEN_RIGHT / 2,
      y: 250,
      color: "YELLOW",
      size: 32,
      duration: 1.2,
    });

    k.wait(1, () =>
      goEveryone("levelcomplete", {
        ...result,
        totalScore: totalScore + score,
        stars: [...stars, levelStars],
      }),
    );
  }

  // ==================== PAUSE (solo) ====================
  function setPaused(value) {
    if (value === paused || levelOver) return;
    paused = value;

    if (!paused) {
      pauseLayer.destroy();
      pauseLayer = null;
      return;
    }

    pauseLayer = k.add([k.z(400)]);
    pauseLayer.add([
      k.rect(GAME_WIDTH, GAME_HEIGHT),
      k.color(BLACK),
      k.opacity(0.6),
    ]);
    addPanel(380, 280, k.vec2(GAME_WIDTH / 2, 250), pauseLayer);
    addLabel("PAUSADO", k.vec2(GAME_WIDTH / 2, 155), {
      size: 40,
      color: ORANGE,
      parent: pauseLayer,
    });
    addButton(
      "CONTINUAR",
      k.vec2(GAME_WIDTH / 2, 235),
      () => setPaused(false),
      {
        parent: pauseLayer,
      },
    );
    addButton("MENU", k.vec2(GAME_WIDTH / 2, 305), () => k.go("menu"), {
      color: k.rgb(90, 84, 120),
      parent: pauseLayer,
    });
    if (!isMobile) {
      addLabel("ESC - Continuar  ·  Q - Menu", k.vec2(GAME_WIDTH / 2, 362), {
        size: 15,
        color: GRAY,
        parent: pauseLayer,
      });
    }
  }

  // ==================== MENU DA SALA (online não pausa) ====================
  function toggleRoomMenu() {
    if (levelOver) return;
    if (menuLayer) {
      menuLayer.destroy();
      menuLayer = null;
      return;
    }

    menuLayer = k.add([k.z(400)]);
    menuLayer.add([
      k.rect(GAME_WIDTH, GAME_HEIGHT),
      k.color(BLACK),
      k.opacity(0.45),
    ]);
    addPanel(420, 260, k.vec2(GAME_WIDTH / 2, 250), menuLayer);
    addLabel(`SALA ${session.code}`, k.vec2(GAME_WIDTH / 2, 155), {
      size: 34,
      color: ORANGE,
      parent: menuLayer,
    });
    addLabel("O jogo continua rolando!", k.vec2(GAME_WIDTH / 2, 192), {
      size: 15,
      color: GRAY,
      parent: menuLayer,
    });
    addButton("CONTINUAR", k.vec2(GAME_WIDTH / 2, 245), toggleRoomMenu, {
      parent: menuLayer,
    });
    addButton(
      role === "host" ? "ENCERRAR SALA" : "SAIR DA SALA",
      k.vec2(GAME_WIDTH / 2, 312),
      () => leaveRoom(session),
      { color: RED, parent: menuLayer },
    );
  }

  // Cliente: aviso quando o host some ou a conexão engasga
  if (role === "client") {
    k.add([
      k.z(390),
      {
        draw() {
          const stalled = k.time() - lastSnapshotAt > 2.5;
          if (!hostAway && !stalled) return;
          k.drawRect({
            pos: k.vec2(0, HUD_HEIGHT),
            width: KITCHEN_RIGHT,
            height: GAME_HEIGHT - HUD_HEIGHT,
            color: BLACK,
            opacity: 0.55,
          });
          k.drawText({
            text: hostAway
              ? "⏸️ O host saiu da aba do jogo...\nA partida volta quando ele voltar."
              : "📡 Conexão instável...",
            pos: k.vec2(KITCHEN_RIGHT / 2, GAME_HEIGHT / 2),
            size: 20,
            align: "center",
            anchor: "center",
            color: YELLOW,
          });
        },
      },
    ]);
  }

  // A partida online roda no navegador do host: se ele minimizar, tudo para
  setFocusHandlers({
    onHidden() {
      if (!online) setPaused(true);
      else if (role === "host") session.broadcast({ t: "away", v: true });
    },
    onVisible() {
      if (role === "host") session.broadcast({ t: "away", v: false });
    },
  });
  if (!online && isMobile && isPortrait()) setPaused(true);

  // ==================== NETWORK ====================
  function snapshot() {
    return {
      t: "s",
      p: [...players.values()].map((p) => [
        p.pid,
        Math.round(p.pos.x),
        Math.round(p.pos.y),
        p.facing,
        p.moving ? 1 : 0,
        p.heldItem,
        Math.round(p.stun * 100) / 100,
      ]),
      o: orders.map((o) => [
        o.recipeIndex,
        Math.round(o.timeLeft * 100) / 100,
        o.maxTime,
      ]),
      v: stationObjects
        .filter((s) => s.oven)
        .map((s) => [
          s.index,
          s.oven.item,
          Math.round(s.oven.elapsed * 100) / 100,
        ]),
      a: animatronics.map(animatronicSnap),
      sc: score,
      cb: combo,
      r: completedRecipes,
      tm: Math.round(gameTime * 100) / 100,
      lt: lights,
    };
  }

  function applySnapshot(s) {
    lastSnapshotAt = k.time();
    s.p.forEach(([id, x, y, facing, moving, held, stun]) => {
      const p = players.get(id);
      if (!p) return;
      p.heldItem = held ?? null;
      if (p.isLocal) {
        // Choque/derrubada decididos pelo host travam o próprio Freddy
        if (stun > p.stun + 0.05) p.stun = stun;
      } else {
        p.target = k.vec2(x, y);
        p.facing = facing;
        p.moving = !!moving;
        p.stun = stun;
      }
    });
    orders = s.o.map(([recipeIndex, timeLeft, maxTime]) => ({
      recipeIndex,
      timeLeft,
      maxTime,
    }));
    s.v.forEach(([index, item, elapsed]) => {
      const oven = stationObjects[index]?.oven;
      if (!oven) return;
      oven.item = item;
      oven.elapsed = elapsed;
    });
    s.a.forEach((snap, i) => {
      if (animatronics[i]) applyAnimatronicSnap(animatronics[i], snap);
    });
    score = s.sc;
    combo = s.cb;
    completedRecipes = s.r;
    gameTime = s.tm;
    lights = s.lt ?? "on";
  }

  const clampX = (x) => k.clamp(x, 30, KITCHEN_RIGHT - 20);
  const clampY = (y) => k.clamp(y, PLAYER_MIN_Y, GAME_HEIGHT - 30);

  if (role === "host") {
    bindSession(session, {
      message(msg, from) {
        const p = players.get(from);
        if (!p) return;
        if (msg.t === "in") {
          p.target = k.vec2(clampX(msg.x), clampY(msg.y));
          p.facing = msg.f === -1 ? -1 : 1;
          p.moving = !!msg.m;
        } else if (msg.t === "act" && !levelOver) {
          const station = stationObjects[msg.s];
          const at = k.vec2(clampX(msg.x), clampY(msg.y));
          // Tolerância pelo atraso da rede
          if (station && at.dist(station.pos) <= INTERACT_RANGE + 20) {
            p.pos = at;
            interact(p, station);
          }
        }
      },
      left(id) {
        removePlayer(id);
        session.broadcast({ t: "left", id });
      },
    });
  } else if (role === "client") {
    bindSession(session, {
      message(msg) {
        if (msg.t === "s") applySnapshot(msg);
        else if (msg.t === "fx") FX[msg.kind]?.(msg.args ?? {});
        else if (msg.t === "left") removePlayer(msg.id);
        else if (msg.t === "away") hostAway = msg.v;
      },
    });
  }

  // ==================== INPUT ====================
  k.onKeyPress("space", tryInteract);
  k.onKeyPress(["escape", "p"], () =>
    online ? toggleRoomMenu() : setPaused(!paused),
  );
  k.onKeyPress("q", () => {
    if (paused) k.go("menu");
  });

  function readMoveInput() {
    let dir = k.vec2(0, 0);
    if (k.isKeyDown("left") || k.isKeyDown("a")) dir.x -= 1;
    if (k.isKeyDown("right") || k.isKeyDown("d")) dir.x += 1;
    if (k.isKeyDown("up") || k.isKeyDown("w")) dir.y -= 1;
    if (k.isKeyDown("down") || k.isKeyDown("s")) dir.y += 1;
    dir = dir.add(mobileInput.x, mobileInput.y);
    // Sem andar mais rápido na diagonal
    if (dir.len() > 1) dir = dir.unit();
    return dir;
  }

  // ==================== UPDATE ====================
  function simulate(dt) {
    updateLights(dt);
    animatronics.forEach((a) => updateAnimatronic(a, dt, world));

    // Fornos
    stationObjects.forEach((station) => {
      const oven = station.oven;
      if (!oven?.item || oven.item.burnt) return;

      oven.elapsed += dt;
      const burnProgress = (oven.elapsed - OVEN_COOK_TIME) / OVEN_BURN_TIME;
      if (!oven.warned && burnProgress >= 0.5) {
        oven.warned = true;
        fx("sfx", { name: "beep" });
      }
      if (oven.elapsed >= OVEN_COOK_TIME + OVEN_BURN_TIME) {
        oven.item.burnt = true;
        fx("sfx", { name: "error" });
        stationFeedback(station, "QUEIMOU!", "RED", 20);
      }
    });

    // Pedidos
    spawnTimer += dt;
    if (spawnTimer >= cfg.spawnInterval || orders.length === 0) {
      spawnTimer = 0;
      generateOrder();
    }

    for (let i = orders.length - 1; i >= 0; i--) {
      orders[i].timeLeft -= dt;

      if (orders[i].timeLeft <= 0) {
        orders.splice(i, 1);
        combo = 0;
        fx("sfx", { name: "error" });
        fx("shake", { n: 15 });
        fx("text", {
          text: "PEDIDO PERDIDO!",
          x: KITCHEN_RIGHT / 2,
          y: 250,
          color: "RED",
          size: 28,
          duration: 1.5,
        });
      }
    }

    // Tempo
    gameTime -= dt;
    if (gameTime <= 0) endLevel();
  }

  // Cliente: entre um pacote do host e outro, os relógios andam sozinhos
  function predict(dt) {
    if (hostAway) return;
    animatronics.forEach((a) => smoothAnimatronic(a, dt));
    stationObjects.forEach(({ oven }) => {
      if (!oven?.item || oven.item.burnt) return;
      oven.elapsed = Math.min(oven.elapsed + dt, OVEN_COOK_TIME + OVEN_BURN_TIME);
    });
    orders.forEach((o) => (o.timeLeft = Math.max(0, o.timeLeft - dt)));
    gameTime = Math.max(0, gameTime - dt);
  }

  k.onUpdate(() => {
    if (paused || levelOver) {
      me.moving = false;
      mobileInput.action = false;
      return;
    }

    const dt = k.dt();

    players.forEach((p) => {
      p.stun = Math.max(0, p.stun - dt);
      p.hitCooldown = Math.max(0, p.hitCooldown - dt);
      p.z = 10 + p.pos.y / 20;
      // Jogadores dos outros aparelhos deslizam até a última posição recebida
      if (!p.isLocal && p.target) {
        if (p.pos.dist(p.target) > 150) p.pos = p.target;
        else p.pos = p.pos.lerp(p.target, 1 - Math.exp(-dt * 14));
      }
    });

    // Movimento do próprio Freddy (teclado + joystick)
    const dir = me.stun > 0 || menuLayer ? k.vec2(0, 0) : readMoveInput();
    me.moving = dir.len() > 0.1;
    if (Math.abs(dir.x) > 0.1) me.facing = Math.sign(dir.x);
    me.pos = me.pos.add(dir.scale(PLAYER_SPEED * dt));
    me.pos.x = clampX(me.pos.x);
    me.pos.y = k.clamp(
      me.pos.y,
      PLAYER_MIN_Y,
      GAME_HEIGHT - (isMobile ? 100 : 30),
    );

    nearestStation = me.stun > 0 ? null : findNearestStation(me.pos);
    stationObjects.forEach((station) => {
      station.highlighted = station === nearestStation;
    });

    if (mobileInput.action) {
      mobileInput.action = false;
      tryInteract();
    }

    if (authority) simulate(dt);
    else predict(dt);

    if (role === "client") {
      inputTimer += dt;
      if (inputTimer >= INPUT_EVERY) {
        inputTimer = 0;
        session.send({
          t: "in",
          x: Math.round(me.pos.x),
          y: Math.round(me.pos.y),
          f: me.facing,
          m: me.moving ? 1 : 0,
        });
      }
    } else if (role === "host") {
      snapshotTimer += dt;
      if (snapshotTimer >= SNAPSHOT_EVERY && !levelOver) {
        snapshotTimer = 0;
        session.broadcast(snapshot());
      }
    }

    updateHud();
  });
}
