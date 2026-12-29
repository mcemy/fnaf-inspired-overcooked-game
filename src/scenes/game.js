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
  PX,
  playerColor,
  atPixel,
  drawText,
  drawSpriteAt,
  frameAt,
  snap,
} from "../engine.js";
import {
  GAME_WIDTH,
  GAME_HEIGHT,
  HUD_HEIGHT,
  KITCHEN_RIGHT,
  INTERACT_RANGE,
  PLAYER_SPEED,
  STATION_SIZE,
  HIT_PENALTY,
  HIT_PENALTY_MAX,
  HIT_STREAK_WINDOW,
  RIFF_PENALTY,
  INGREDIENT_ICONS,
  RECIPES,
  MYSTERY,
  MYSTERY_CHANCE,
  recipeOf,
  LEVELS,
  levelSettings,
} from "../config.js";
import { LIVES, PIZZAS_PER_LIFE, createDirector, endlessSettings, shuffleKitchen } from "../endless.js";
import { NIGHTMARE, NIGHTMARE_INTRO, nightmareSettings } from "../nightmare.js";
import { ALL_POWERUPS, currentSkin, giveCoins, powerupsFrom, spendPowerups } from "../shop.js";
import {
  isMobile,
  isTV,
  mobileInput,
  isPortrait,
  setFocusHandlers,
  setMobileControlsVisible,
  touchControlsShown,
} from "../device.js";
import { isUnplugged, onPadLost, padIcons, pads, padsOf, rumble, usesDevice, usingPad } from "../gamepad.js";
import { closeModal, isModalOpen, onBack, onStart, setLayer } from "../nav.js";
import { ICON } from "../icons.js";
import { t } from "../i18n.js";
import { playSfx, playScreech, playMusic, setMusicSpeed, playNightmareScream } from "../audio.js";
import { SCARE, scareSprite, jawFrame } from "../nightmare-scares.js";
import { burstStatic } from "../crt.js";
import { settings, setSetting, isCalm } from "../settings.js";
import { BELT, BEAM, BEAM_BIG } from "../sprites.js";
import { box, drawBox, drawBar, drawFreddy, drawShade } from "../draw.js";
import { sceneSprite, drawThemeAir } from "../themes.js";
import { dressedScare } from "../costumes.js";
import { ITS_ME, addKitchenSecrets, flashItsMe, unlockNightmare, discover } from "../secrets.js";
import { addPhone } from "../phone.js";
import { addNews, NEWS_AT } from "../news.js";
import { addStaffDoor, partyDone, finishParty } from "../door.js";
import { isOvertime, overtimeMods, swapsAt, promoAt, dizzyAt, swappedKitchen } from "../overtime.js";
import { noMisdeeds, addMisdeeds } from "../fired.js";
import { dailySettings } from "../daily.js";
import { addWallPictures, brokenAt, brokenName, brokenColor, drawGlitch, BROKEN_TIME } from "../eggs.js";
import {
  applyPetSnap,
  createPet,
  defend,
  drawPet,
  petSnap,
  pickPet,
  smoothPet,
  updatePet,
} from "../pets.js";
import { tutorialStep } from "../tutorial.js";
import {
  addLightFlicker,
  addPanel,
  addLabel,
  addButton,
  addCornerButton,
  addKeyHint,
  showFeedback,
  openOptions,
} from "../ui.js";
import {
  createAnimatronic,
  updateAnimatronic,
  isStationBlocked,
  pushOutOfWaves,
  animatronicSnap,
  applyAnimatronicSnap,
  smoothAnimatronic,
  drawAnimatronic,
  drawAnimatronicOverlay,
  eyePositions,
  eyeGlow,
  RABBIT_FROM,
  RABBIT_CHAIR,
  drawRabbitChair,
} from "../animatronics.js";
import { getPlayerName, newRunId } from "../ranking.js";
import { createCubs, updateCubs, drawCubs, cubEyes } from "../cubs.js";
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

// Últimos segundos do turno: relógio vermelho, música acelerada e tique-taque
const HURRY_TIME = 30;
// O que o cliente do café de ontem grita
const GRUMBLES = ["CADÊ MINHA PIZZA?!", "ANDA LOGO!", "VOU RECLAMAR!"];
const TICK_TIME = 10;

// Com quantos pontos por jogador a Taylor chega a uns 2/3 da braveza máxima
const RAGE_POINTS = 7000;

// O que cada bicho (src/pets.js) diz ao chegar, no solo e na sala, e ao defender
const PET_LINES = {
  cat: {
    solo: "MIAU! Khalid veio te defender!",
    room: "MIAU! Khalid veio com {name}!",
    block: "MIAU! KHALID DEFENDEU!",
    arrive: "meow",
    strike: "meow",
  },
  dog: {
    solo: "AU AU! Toddy veio te defender!",
    room: "AU AU! Toddy veio com {name}!",
    block: "AU AU! TODDY DEFENDEU!",
    arrive: "woof",
    strike: "woof",
  },
  rooster: {
    solo: "COCORICÓ! Pablin veio te defender!",
    room: "COCORICÓ! Pablin veio com {name}!",
    block: "PABLIN DEU UMA BICADA!",
    arrive: "crow",
    strike: "peck",
  },
};

// O que acontece com quem esbarra em cada animatrônico. stun: segundos parado;
// Depois da festa (src/story/party.js), o cliente "???" vem com o nome dela
const orderName = (recipe, mystery) => (mystery && partyDone() ? "Nina" : t(recipe.name));

// Rosto do nightmare no meio da partida: quanto dura, e o tempo mínimo entre dois
const NIGHTMARE_FACE_TIME = 0.7;
const NIGHTMARE_FACE_EVERY = 15;
// safe: segundos sem levar outra; scare: a cara dele pula na tela; free: não tira pontos
const HITS = {
  taylor: { stun: 1.2, safe: 2.5, text: "{anger} BICADA!", color: "YELLOW", scare: true },
  gancho: { stun: 1.2, safe: 2.5, text: "{hook} GANCHADA!", color: "RED", scare: true },
  caixinha: { stun: 1, safe: 2.5, text: "{box} SURPRESA!", color: "PURPLE", scare: true, free: true },
  // O Fredbear do pesadelo vale o mesmo que o Gancho
  fredbear: { stun: 1.2, safe: 2.5, text: "{anger} PEGO!", color: "RED", scare: true },
  coelho: { stun: 1.2, safe: 2.5, text: "{anger} TE ACHEI!", color: "RED", scare: true },
  turbo: { stun: 0.6, safe: 1.5, text: ICON.boom, color: "RED" },
};

// Barulho que avisa o que um animatrônico vai fazer
const CUES = { "riff play": "riff", "taylor aim": "cluck", "gancho peek": "hook" };

export function registerGameScene() {
  k.scene("game", gameScene);
}

// ==================== GAME SCENE ====================
// Três jeitos de rodar a mesma cena:
//   solo   - tudo neste aparelho, com uma pessoa ou várias na mesma tela (local)
//   host   - roda a partida de verdade e manda o estado para a sala
//   client - mexe o próprio Freddy e mostra o que o host manda
function gameScene({
  level = 1,
  totalScore = 0,
  stars = [],
  runId = newRunId(),
  session = null,
  // Partida local (src/scenes/local.js): todo mundo do roster joga neste aparelho, cada
  // um com o próprio input (ver src/gamepad.js)
  local = false,
  roster = null,
  // Placar acumulado dos jogadores nas fases anteriores: [{ id, name, color, points, pizzas }]
  standings = [],
  // Modo infinito (só no solo): sem níveis e sem relógio, com vidas (src/endless.js)
  endless = false,
  // Fase secreta (src/nightmare.js). wakeUpTo: como recomeçar o nível de onde a pessoa
  // saiu, se ela veio pela pelúcia
  nightmare = false,
  wakeUpTo = null,
  // Power-ups que já foram gastos (indo para o pesadelo e voltando dele)
  perks = null,
  // Modo História (src/story.js): as cutscenes entram entre os níveis
  story = false,
  // Veio da chegada de um animatrônico (src/story/scenes.js): sem o aviso dele em texto
  arrived = false,
  // Desafio do dia (src/daily.js): o dia, como "2026-12-29". Um turno só, solo.
  daily = null,
} = {}) {
  const calmMusic = nightmare ? "blackout" : "kitchen";
  enterScene({ inGame: true, theme: nightmare ? NIGHTMARE : null });
  playMusic(calmMusic);

  const role = session ? session.role : "solo";
  const online = role !== "solo";
  // Mais gente na cozinha: cor, nome e pontos de cada um aparecem
  const crew = online || local;
  const authority = role !== "client";
  const selfId = session ? session.selfId : "local";
  const team = roster ?? [{ id: "local", name: getPlayerName(), color: -1, skin: currentSkin() }];
  const cfg = nightmare
    ? nightmareSettings()
    : endless
      ? endlessSettings()
      : daily
        ? dailySettings(daily)
        : levelSettings(level, team.length);

  // Cada pessoa gasta e usa os próprios power-ups. No online, quem roda a partida
  // precisa saber os de todo mundo: vão junto com o movimento (ver NETWORK).
  // Na partida local são os deste aparelho: gastam uma vez e valem para todos.
  const myPerks = perks ? powerupsFrom(perks) : spendPowerups(cfg);
  const broughtPerks = [...myPerks];

  let score = 0;
  let combo = 0;
  let gameTime = cfg.maxTime;
  // Quadro de pedidos com defeito (src/eggs.js): quando começa e quanto falta
  let brokenStart = authority && !nightmare && !endless ? brokenAt(cfg.maxTime) : null;
  let glitch = 0;
  let completedRecipes = 0;
  let orders = [];
  let spawnTimer = 0;
  let paused = false;
  let levelOver = false;
  // O pesadelo só começa depois do "IT'S ME"
  let introLeft = nightmare ? NIGHTMARE_INTRO : 0;
  let lives = LIVES;
  // Sorteia o que acontece no infinito. mod(nome, normal): o que um evento está mudando
  let director = null;
  // Hora extra (src/overtime.js): o que vale agora, calculado do relógio a cada quadro
  const overtime = !endless && !nightmare && isOvertime(cfg);
  let extra = {};
  const mod = (name, normal) => (director ? director.mod(name, normal) : name in extra ? extra[name] : normal);
  let pauseLayer = null;
  let menuLayer = null;
  let snapshotTimer = 0;
  let inputTimer = 0;
  let hostAway = false;
  let lastSnapshotAt = k.time();

  // ==================== EFEITOS ====================
  // O host executa o efeito e repassa para a sala. O texto vai em português, com
  // os valores à parte, e cada aparelho traduz.
  const FX = {
    secret: ({ id, x, y }) => discover(k.vec2(x, y), id),
    text: ({ text, vars, x, y, color, scale, duration, rise }) =>
      showFeedback(t(text, vars), k.vec2(x, y), { color, scale, duration, rise }),
    sfx: ({ name }) => playSfx(name),
    shake: ({ n }) => k.shake(n),
    ring: ({ x, y }) => addRing(x, y),
    // Sem pid (o susto do pesadelo que virou só trombada): vibra todos daqui
    hurt: ({ pid } = {}) => {
      shakePads(pid, { strong: 0.4, weak: 0.6, ms: 180 });
      playSfx("hurt");
      k.shake(8);
      burstStatic(0.4, 0.3);
    },
    // A cara do animatrônico pula na tela (só de quem esbarrou). Na partida local ela
    // pula em cima da pessoa, para não tampar a cozinha dos outros.
    scare: ({ who, x, y, pid }) => {
      shakePads(pid, { strong: 1, weak: 1, ms: nightmare ? 700 : 450 });
      if (nightmare) {
        nightmareScare(who, x, y);
        return;
      }
      if (who === "caixinha") playSfx("spring");
      playScreech(local ? 0.4 : 0.7);
      k.shake(local ? 8 : 25);
      if (!local) burstStatic(1.2, 0.7);
      const center = local
        ? k.vec2(k.clamp(x, 100, KITCHEN_RIGHT - 100), k.clamp(y, 150, GAME_HEIGHT - 100))
        : k.vec2(GAME_WIDTH / 2, GAME_HEIGHT / 2);
      const sizes = local ? [0.25, 0.5, 0.75] : [0.5, 1, 1.5, 2];
      let age = 0;
      k.add([
        k.z(600),
        {
          update() {
            age += k.dt();
            if (age > 0.75) this.destroy();
          },
          draw() {
            // O fundo pisca vermelho 8 vezes por segundo; com menos flashes, fica escuro
            if (!local) box(0, 0, GAME_WIDTH, GAME_HEIGHT, !isCalm() && Math.floor(age * 16) % 2 ? C.maroon : C.ink);
            // Pula em saltos secos, sem deslizar
            const scale = sizes[Math.min(sizes.length - 1, Math.floor(age * 20))];
            const jitter = () => snap(k.rand(-8, 8));
            drawSpriteAt(
              dressedScare(who),
              center.x - 130 * scale + jitter(),
              center.y - 130 * scale + jitter(),
              { scale },
            );
          },
        },
      ]);
    },
  };

  // No pesadelo, cada um tem o seu rosto: enche a tela, treme, e a mandíbula bate.
  // No máximo um a cada 15 segundos; antes disso a pessoa só leva a trombada.
  let lastFace = -Infinity;
  function nightmareScare(who, x, y) {
    if (k.time() - lastFace < NIGHTMARE_FACE_EVERY) {
      FX.hurt();
      return;
    }
    lastFace = k.time();
    playNightmareScream(who, NIGHTMARE_FACE_TIME);
    k.shake(local ? 10 : 30);
    if (!local) burstStatic(isCalm() ? 0.3 : 1.2, 0.7);
    const sprite = scareSprite(who);
    // Na partida local, pula em cima de quem foi pego, sem tampar a cozinha dos outros
    const center = local
      ? k.vec2(k.clamp(x, 100, KITCHEN_RIGHT - 100), k.clamp(y, 150, GAME_HEIGHT - 100))
      : k.vec2(GAME_WIDTH / 2, GAME_HEIGHT / 2);
    const sizes = local ? [0.25, 0.45, 0.6] : [0.6, 1, 1.45];
    let age = 0;
    k.add([
      k.z(600),
      {
        update() {
          age += k.dt();
          if (age > NIGHTMARE_FACE_TIME) this.destroy();
        },
        draw() {
          if (!local) box(0, 0, GAME_WIDTH, GAME_HEIGHT, C.ink);
          const scale = sizes[Math.min(sizes.length - 1, Math.floor(age * 20))];
          const jitter = () => snap(k.rand(-8, 8));
          drawSpriteAt(sprite, center.x - (SCARE.width / 2) * PX * scale + jitter(), center.y - SCARE.middle * PX * scale + jitter(), {
            scale,
            frame: jawFrame(age),
          });
        },
      },
    ]);
  }

  // Vibra o controle de quem levou o susto (neste aparelho). Sem pid: todos daqui.
  function shakePads(pid, effect) {
    const who = pid ? [players.get(pid)].filter((p) => p?.isLocal) : locals;
    who.forEach((p) => rumble(p.input, effect));
  }

  function fx(kind, args = {}) {
    FX[kind](args);
    if (role === "host") session.broadcast({ t: "fx", kind, args });
  }

  // Só no aparelho de um jogador (barulho de pegar ingrediente, por exemplo)
  function fxFor(p, kind, args = {}) {
    if (p.isLocal) FX[kind](args);
    else if (role === "host") session.sendTo(p.pid, { t: "fx", kind, args });
  }

  // Quadrado que abre em volta de quem apertou o botão
  function addRing(x, y) {
    let age = 0;
    k.add([
      k.z(9),
      {
        update() {
          age += k.dt();
          if (age > 0.18) this.destroy();
        },
        draw() {
          const r = 16 + Math.floor(age * 30) * 6;
          const [left, top] = [snap(x) - r, snap(y) + 12 - r / 2];
          box(left + 4, top, r * 2 - 8, 2, YELLOW);
          box(left + 4, top + r, r * 2 - 8, 2, YELLOW);
          box(left, top + 4, 2, r - 6, YELLOW);
          box(left + r * 2 - 2, top + 4, 2, r - 6, YELLOW);
        },
      },
    ]);
  }

  // ==================== KITCHEN ====================
  k.add([
    k.z(0),
    {
      draw() {
        drawSpriteAt(sceneSprite("kitchen"), 0, HUD_HEIGHT);
        drawThemeAir();
        // Esteira de pedidos, entre os ingredientes e os fornos
        const frame = frameAt(8, BELT.frames);
        const tile = BELT.width * PX;
        for (let x = 0; x < KITCHEN_RIGHT; x += tile) {
          drawSpriteAt("belt", x, 200, { frame });
        }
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
    return oven.elapsed < oven.cookTime ? "cooking" : "done";
  }

  // Aviso em cima do forno quando a pizza fica pronta.
  // Passou da metade da barra de queimar, ele começa a piscar (e acelera no fim).
  function drawBurnAlert(x, y, burnProgress) {
    const urgent = burnProgress > 0.5;
    if (urgent && frameAt(burnProgress > 0.8 ? 16 : 8, 2)) return;
    const hop = frameAt(4, 2) * 2;
    drawText({
      text: urgent ? `${ICON.fire}!` : `${ICON.pizza}!`,
      pos: k.vec2(x, y - hop),
      scale: 2,
      color: urgent ? RED : YELLOW,
      outline: true,
    });
  }

  function drawOvenBar(oven, x, y) {
    const status = ovenStatus(oven);
    if (status === "empty") return;

    const width = 72;
    const left = x - width / 2;
    if (status === "cooking") {
      drawBar(left, y, width, 6, oven.elapsed / oven.cookTime, ORANGE);
    } else if (status === "done") {
      const burnProgress = Math.min(1, (oven.elapsed - oven.cookTime) / oven.burnTime);
      const blinking = burnProgress > 0.5 && frameAt(6, 2) === 0;
      drawBar(left, y, width, 6, 1, GREEN);
      box(left, y, snap(width * burnProgress), 6, blinking ? YELLOW : RED);
      drawBurnAlert(x, y - 24, burnProgress);
    } else {
      drawBar(left, y, width, 6, 1, C.haze);
    }
  }

  const OVEN_FRAMES = { empty: 0, done: 4, burnt: 5 };
  function ovenFrame(oven, offset) {
    return OVEN_FRAMES[ovenStatus(oven)] ?? 1 + frameAt(9, 3, offset);
  }

  const stationObjects = cfg.stations.map((s, index) => {
    const purple = nightmare && s.type in INGREDIENT_ICONS;
    const sprite = `station-${s.type}${purple ? "-nightmare" : ""}`;
    return k.add([
      k.pos(s.x, s.y),
      k.z(5),
      {
        index,
        stationType: s.type,
        name: s.name,
        oven:
          s.type === "oven"
            ? { item: null, elapsed: 0, warned: false, cookTime: cfg.cookTime, burnTime: cfg.burnTime }
            : null,
        highlighted: false,
        draw() {
          const half = STATION_SIZE / 2;
          const frame = this.oven ? ovenFrame(this.oven, index) : 0;
          atPixel(this.pos, () => {
            drawSpriteAt(sprite, -half, -half, { frame });
            if (this.highlighted) drawSpriteAt("station-frame", -half - 4, -half - 4);
            drawText({
              text: t(this.name),
              pos: k.vec2(0, half - 14),
              outline: true,
            });
            if (this.oven) drawOvenBar(this.oven, 0, -half - 12);
          });
        },
      },
    ]);
  });

  // ==================== ANIMATRÔNICOS ====================
  const animatronics = [];

  function addAnimatronic(spec) {
    const a = createAnimatronic(spec);
    animatronics.push(a);
    k.add([
      k.pos(a.x, a.y),
      k.z(10),
      {
        update() {
          this.pos = k.vec2(a.x, a.y);
          this.z = 10 + a.y / 20;
        },
        draw() {
          atPixel(this.pos, () => {
            drawAnimatronic(a);
            if (mod("asleep", false)) {
              drawText({ text: ICON.moon, pos: k.vec2(0, -64 - frameAt(3, 2) * 4), scale: 2, outline: true });
            }
          });
        },
      },
    ]);
  }
  cfg.animatronics.forEach(addAnimatronic);

  // O coelho na cadeira: só nos níveis mais para a frente que têm apagão, e no pesadelo.
  // A cadeira fica sempre no lugar, vazia quando ele sai.
  const rabbit = cfg.blackout && !endless && (nightmare || level >= RABBIT_FROM) ? (addAnimatronic({ type: "coelho" }), animatronics.at(-1)) : null;
  // Filhotes que sobem num forno e travam ele (só no pesadelo, src/cubs.js)
  const cubs = nightmare ? createCubs() : null;
  if (cubs) k.add([k.z(7), { draw: () => drawCubs(cubs, stationObjects) }]);

  if (rabbit) {
    k.add([
      k.pos(RABBIT_CHAIR.x, RABBIT_CHAIR.y),
      k.z(10 + RABBIT_CHAIR.y / 20 - 0.01),
      { draw: () => atPixel(k.vec2(RABBIT_CHAIR.x, RABBIT_CHAIR.y), () => drawRabbitChair(rabbit)) },
    ]);
  }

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
  // Quem sai no escuro neste apagão: o Gancho ou o coelho, sorteado, e o mesmo no
  // máximo duas vezes seguidas
  let hunter = "gancho";
  let hunterStreak = 0;
  function pickHunter() {
    const kinds = ["gancho", "coelho"].filter((type) => animatronics.some((a) => a.type === type));
    let next = kinds.length > 1 ? k.choose(kinds) : kinds[0] ?? "gancho";
    if (next === hunter && hunterStreak >= 2) next = kinds.find((type) => type !== hunter) ?? next;
    hunterStreak = next === hunter ? hunterStreak + 1 : 1;
    hunter = next;
  }

  function updateLights(dt) {
    if (!cfg.blackout) return;
    lightTimer -= dt;
    if (lightTimer > 0) return;
    if (lights === "on") {
      lights = "warn";
      lightTimer = 1.5;
      pickHunter();
      fx("sfx", { name: "powerdown" });
    } else if (lights === "warn") {
      lights = "dark";
      lightTimer = cfg.blackout.duration;
    } else {
      lights = "on";
      lightTimer = cfg.blackout.every ? k.rand(...cfg.blackout.every) : Infinity;
    }
  }

  // Quadrinhos na parede, que mudam depois de cada apagão (src/eggs.js)
  if (!nightmare) addWallPictures({ lights: () => lights });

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
          const area = [0, HUD_HEIGHT, KITCHEN_RIGHT, GAME_HEIGHT - HUD_HEIGHT];
          if (lights === "warn") {
            // Com menos flashes, pisca devagar (menos de 2 vezes por segundo)
            if (Math.sin(k.time() * (isCalm() ? 9 : 35)) > 0.2) drawShade(...area, 2);
            return;
          }
          const beams = [...players.values()].map((p) => {
            const big = p.perks.has("lantern");
            const pos = k.vec2(snap(p.pos.x), snap(p.pos.y) - 10);
            return { pos, big, outer: (big ? BEAM_BIG : BEAM) * PX / 2 };
          });
          k.drawSubtracted(
            () => k.drawRect({ ...kitchen, color: C.ink }),
            () => beams.forEach(({ pos, outer }) => k.drawCircle({ pos, radius: outer - 3 })),
          );
          // Borda do facho em pontilhado; não desenha dentro da luz dos outros
          k.drawSubtracted(
            () =>
              beams.forEach(({ pos, big, outer }) =>
                drawSpriteAt(big ? "beam-big" : "beam", pos.x - outer, pos.y - outer, {
                  frame: frameAt(6, 2),
                }),
              ),
            () => beams.forEach(({ pos, outer }) => k.drawCircle({ pos, radius: outer - 36 })),
          );
          // Olhos dos animatrônicos brilhando no escuro. No pesadelo, cada um na sua cor.
          animatronics.forEach((a) => {
            const glow = eyeGlow(a);
            eyePositions(a).forEach((eye) => {
              const x = snap(a.x + eye.x);
              const y = snap(a.y + eye.y);
              box(x - 4, y - 2, 8, 4, C.wine);
              box(x - 2, y - 4, 4, 8, C.wine);
              box(x - 2, y - 2, 4, 4, glow ?? (frameAt(3, 7) ? RED : YELLOW));
            });
          });
          // Olhinhos dos filhotes em cima do forno
          if (cubs) cubEyes(cubs, stationObjects).forEach(({ x, y }) => box(x - 2, y - 2, 4, 4, RED));
        },
      },
    ]);
  }

  // ==================== PLAYERS ====================
  // O botão de usar a estação, no aparelho de cada jogador
  function actionHint({ input }) {
    if (typeof input === "number") return padIcons(input).south;
    if (input === "all" && usingPad()) return padIcons().south;
    if (touchControlsShown()) return ICON.bolt;
    return isTV ? "OK" : t("ESPAÇO");
  }

  // Linhas de ícones em cima da cabeça: até 4 por linha
  function heldItemLabel(item) {
    if (item.burnt) return ICON.burnt;
    if (item.cooked) return `${ICON.pizza}${ICON.check}`;
    const icons = item.ingredients.map((ing) => INGREDIENT_ICONS[ing]);
    const rows = [];
    while (icons.length) rows.push(icons.splice(0, 4).join(""));
    return rows.join("\n");
  }

  function heldTray(item) {
    if (!item) return "none";
    if (item.burnt) return "burnt";
    return item.cooked ? "cooked" : "raw";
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
        accent: crew ? playerColor(info.color) : null,
        hat: crew ? info.color : -1,
        skin: info.skin,
        // Joga neste aparelho
        isLocal: local || info.id === selfId,
        // De onde vêm os comandos: sozinho no aparelho, qualquer coisa vale
        input: local ? info.input : "all",
        // A estação que ele alcança agora
        near: null,
        heldItem: null,
        facing: 1,
        moving: false,
        stun: 0,
        hitCooldown: 0,
        shockCooldown: 0,
        hitStreak: 0,
        lastHitAt: -Infinity,
        target: null,
        // Os dos outros aparelhos chegam pela rede
        perks: new Set(local || info.id === selfId ? myPerks : []),
        draw() {
          atPixel(this.pos, () => drawPlayer(this));
        },
      },
    ]);
    players.set(info.id, p);
    return p;
  }

  function drawPlayer(p) {
    // Círculo no chão só embaixo do próprio Freddy, para se achar no meio da bagunça
    if (p.accent && p.isLocal) drawSpriteAt("ring", -36, 10, { frame: p.hat });

    const stunned = p.stun > 0;
    drawFreddy({
      skin: p.skin,
      facing: p.facing,
      moving: p.moving,
      hat: p.hat,
      tray: heldTray(p.heldItem),
      x: stunned && frameAt(20, 2) ? 2 : 0,
    });

    if (stunned) {
      drawText({
        text: ICON.stun,
        pos: k.vec2(frameAt(6, 2) ? -22 : 22, -44),
        outline: true,
      });
    }

    // Com mais gente: nome em cima da cartola, na cor do jogador
    const headY = -64;
    if (crew) {
      const tag = p.nick.length * 12 + 12;
      drawBox(0, headY, tag, 24, {
        fill: p.isLocal ? p.accent : C.ink,
        border: C.ink,
        line: PX,
      });
      drawText({ text: p.nick, pos: k.vec2(0, headY), color: p.isLocal ? C.ink : p.accent });
    }

    // O que está na mão fica acima da cabeça (acima do nome, se tiver)
    if (p.heldItem) {
      const text = heldItemLabel(p.heldItem);
      const rows = text.split("\n");
      const height = rows.length * 26 + 6;
      const itemY = (crew ? headY - 12 : headY + 10) - height / 2;
      drawBox(0, itemY, rows[0].length * 22 + 10, height, {
        fill: C.dusk,
        border: C.steel,
        line: PX,
      });
      drawText({ text, pos: k.vec2(1, itemY + 2) });
    }

    if (p.near && !paused && frameAt(3, 3)) {
      drawText({ text: actionHint(p), pos: k.vec2(0, 36), color: YELLOW, outline: true });
    }
  }

  team.forEach((info, i) => addPlayer(info, i, team.length));
  // Quem joga neste aparelho: uma pessoa só, menos na partida local
  const locals = [...players.values()].filter((p) => p.isLocal);
  if (!locals.length) {
    locals.push(addPlayer({ id: selfId, name: getPlayerName(), color: 0, skin: currentSkin() }, 0, 1));
  }
  const me = locals[0];
  const keyboardPlayers = locals.filter((p) => usesDevice(p.input));
  // Só com controles na partida, o joystick na tela não serve para ninguém
  const showTouchControls = (visible) => setMobileControlsVisible(visible && keyboardPlayers.length > 0);
  showTouchControls(true);

  function removePlayer(id) {
    const p = players.get(id);
    if (!p) return;
    players.delete(id);
    showFeedback(t("{name} saiu", { name: p.nick }), p.pos.add(0, -40), {
      color: GRAY,
    });
    p.destroy();
  }

  // ==================== KHALID, TODDY E PABLIN ====================
  // Às vezes um deles vem junto e defende uma pessoa da cozinha
  let pet = null;
  const petKind = authority && settings.tutorialDone ? pickPet() : null;
  if (petKind) {
    const owner = k.choose([...players.values()]);
    pet = createPet(petKind, owner);
    k.wait(introLeft + 1.2, () => {
      fx("sfx", { name: PET_LINES[petKind].arrive });
      fx("text", {
        text: PET_LINES[petKind][crew ? "room" : "solo"],
        vars: { name: owner.nick },
        x: KITCHEN_RIGHT / 2,
        y: 306,
        color: "ORANGE",
        duration: 3.4,
        rise: false,
      });
    });
  }
  k.add([
    k.z(10),
    {
      update() {
        if (pet) this.z = 10 + pet.y / 20;
      },
      draw() {
        if (pet) drawPet(pet);
      },
    },
  ]);

  function movePet(dt) {
    if (!pet) return;
    // O dono saiu da sala: ele adota outra pessoa
    const owner = players.get(pet.owner) ?? me;
    pet.owner = owner.pid;
    if (updatePet(pet, owner, dt, animatronics)) announceLove(pet.crush);
  }

  // As falas dos bichos são compridas: perto da parede, elas ficam dentro da cozinha
  const petTextX = (x) => Math.round(k.clamp(x, 150, KITCHEN_RIGHT - 150));

  function announceLove(taylor) {
    fx("sfx", { name: "love" });
    fx("text", {
      x: petTextX(taylor.x),
      y: Math.round(taylor.y - 86),
      text: "{heart} A TAYLOR SE APAIXONOU!",
      color: "PINK",
      duration: 2,
    });
  }

  const secrets = addKitchenSecrets({
    people: locals,
    lights: () => lights,
    isFrozen: () => paused || levelOver || introLeft > 0,
    // No infinito sair no meio perderia a partida, e com mais gente ninguém sai sozinho
    onNightmare: crew || endless ? null : fallAsleep,
    asleep: nightmare,
  });

  // O telefone da parede, às vezes, nos primeiros níveis (src/phone.js)
  addPhone({ level, people: locals, isFrozen: () => paused || levelOver || introLeft > 0, nightmare });
  // E o quadro de pedidos que vira jornal (src/news.js)
  const news = addNews({ nightmare, isFrozen: () => paused || levelOver || introLeft > 0 });
  // A porta dos funcionários, só no solo (src/door.js): aberta, ela leva para a festa
  if (!crew && !nightmare && !endless && !daily) {
    addStaffDoor({
      people: locals,
      isFrozen: () => paused || levelOver || introLeft > 0,
      onEnter() {
        levelOver = true;
        finishParty();
        const party = { scene: "cutscene", data: { ids: ["party"], next: { scene: "menu" } } };
        k.wait(0.6, () => k.go("flashback", { id: 2, party: true, next: party }));
      },
    });
  }

  function fallAsleep() {
    levelOver = true;
    const thisLevel = { level, totalScore, stars, runId, perks: broughtPerks, story };
    k.wait(0.6, () => k.go("game", { nightmare: true, level, perks: broughtPerks, wakeUpTo: thisLevel }));
  }
  if (nightmare) {
    flashItsMe({ duration: NIGHTMARE_INTRO });
    k.wait(NIGHTMARE_INTRO, () => unlockNightmare(k.vec2(KITCHEN_RIGHT / 2, 330)));
  }

  // ==================== HUD ====================
  k.add([
    k.z(100),
    {
      draw() {
        box(0, 0, GAME_WIDTH, HUD_HEIGHT, C.ink);
        box(0, HUD_HEIGHT - 6, GAME_WIDTH, 4, nightmare ? PURPLE : ORANGE);
        box(0, HUD_HEIGHT - 2, GAME_WIDTH, 2, nightmare ? C.plum : C.wood);

        const y = 18;
        const at = (x) => k.vec2(x, y);
        drawText({ text: t("PONTOS"), pos: at(16), anchor: "left", color: C.steel });
        drawText({ text: score, pos: at(98), anchor: "left", color: ORANGE });

        // O combo chama atenção quando está rolando
        const hot = combo > 1;
        drawText({
          text: hot ? `${ICON.fire} COMBO ${combo}x` : "COMBO -",
          pos: at(188),
          anchor: "left",
          color: hot ? (frameAt(4, 2) ? YELLOW : GREEN) : C.haze,
        });

        // Mostra quanto falta para a próxima estrela
        const goal = cfg.thresholds.find((needed) => completedRecipes < needed);
        drawText({
          text: `${ICON.pizza} ${completedRecipes}${goal ? `/${goal}` : ""}`,
          pos: at(338),
          anchor: "left",
          color: BLUE,
        });
        drawText({
          text: endless
            ? ICON.heart.repeat(lives) + ICON.heartEmpty.repeat(LIVES - lives)
            : starRow(starsFor(completedRecipes, cfg.thresholds)),
          pos: at(430),
          anchor: "left",
        });

        if (endless) drawEvents(at(552));
        else drawClock(at(552), at(570));

        // Power-ups valendo neste nível, enquanto alguém daqui ainda tiver
        const active = ALL_POWERUPS.filter(({ id }) => locals.some((p) => p.perks.has(id))).map(({ icon }) => icon);
        drawText({ text: active.join(""), pos: at(676), anchor: "left" });

        const levelLabel = nightmare
          ? t("{moon} PESADELO")
          : endless
            ? `${ICON.infinity} ${t("INFINITO")}`
            : daily
              ? t("{star} DESAFIO DO DIA")
              : t("NÍVEL {n}/{max}", { n: level, max: LEVELS.length });
        drawText({
          text: crew ? `${ICON.players} ${players.size}  ${levelLabel}` : levelLabel,
          pos: at(890),
          anchor: "right",
          color: PURPLE,
        });
      },
    },
  ]);

  // Infinito: os eventos valendo, cada um com os segundos que faltam
  function drawEvents(pos) {
    const text = director.running.map((e) => `${e.icon}${Math.ceil(e.timeLeft)}`).join(" ");
    drawText({ text, pos, anchor: "left", color: YELLOW });
  }

  function drawClock(iconPos, textPos) {
    const timeLeft = Math.max(0, Math.ceil(gameTime));
    const hurry = gameTime <= HURRY_TIME;
    const clock = `${Math.floor(timeLeft / 60)}:${String(timeLeft % 60).padStart(2, "0")}`;
    drawText({ text: ICON.clock, pos: iconPos });
    drawText({
      text: clock,
      pos: textPos,
      anchor: "left",
      scale: 2,
      color: hurry ? (frameAt(4, 2) ? RED : WHITE) : WHITE,
    });
  }

  addCornerButton(online ? ICON.door : ICON.pause, 1, () =>
    online ? toggleRoomMenu() : setPaused(!paused),
  );

  // ==================== ORDERS ====================
  function generateOrder() {
    if (orders.length >= cfg.maxOrders) return;

    const unlocked = RECIPES.map((_, i) => i).filter(
      (i) => RECIPES[i].from <= cfg.tier,
    );
    const only = RECIPES.indexOf(mod("only", null));
    // O cliente "???": nunca dois de uma vez, e nem no pesadelo ou no infinito
    const mystery =
      only < 0 && !nightmare && !endless && cfg.tier >= MYSTERY.from && !orders.some((o) => o.recipeIndex < 0) && Math.random() < MYSTERY_CHANCE;
    const recipeIndex = mystery ? -1 : only >= 0 ? only : unlocked[Math.floor(Math.random() * unlocked.length)];
    // O café é para os clientes: se alguém trouxe, vale para os pedidos do time
    const coffee = [...players.values()].some((p) => p.perks.has("coffee"));
    // O café de ontem (suspeito) segura mais, e o cliente reclama no meio da espera
    const oldCoffee = [...players.values()].some((p) => p.perks.has("oldCoffee"));
    const patience = cfg.orderTimeFactor * (oldCoffee ? 1.3 : coffee ? 1.15 : 1);
    const time = Math.round(recipeOf(recipeIndex).time * patience);
    orders.push({ recipeIndex, timeLeft: time, maxTime: time, grumbles: oldCoffee });
  }

  if (authority) generateOrder();

  const newRecipes = RECIPES.filter((r) => r.from === level && level > 1 && !endless && !nightmare);
  const intro = [
    t(
      endless
        ? "{infinity} MODO INFINITO"
        : nightmare
          ? "{moon} PESADELO · meta: {n} receitas pra {star}"
          : daily
            ? "DESAFIO DO DIA · meta: {n} receitas pra {star}"
            : "NÍVEL {level} · meta: {n} receitas pra {star}",
      { level, n: cfg.thresholds[0] },
    ),
    newRecipes.length
      ? t("Pizzas novas: {names}", { names: newRecipes.map((r) => t(r.name)).join(", ") })
      : "",
    ...(arrived ? [] : cfg.intro.map((text) => t(text))),
  ].filter(Boolean);
  k.wait(introLeft + 0.4, () => {
    showFeedback(intro.join("\n"), k.vec2(KITCHEN_RIGHT / 2, 242), {
      color: YELLOW,
      duration: 4,
      rise: false,
    });
  });

  k.add([
    // Por cima da escuridão do apagão
    k.z(95),
    {
      draw() {
        const panelX = KITCHEN_RIGHT + 9;
        const panelWidth = GAME_WIDTH - panelX - 4;
        const centerX = panelX + panelWidth / 2;

        box(KITCHEN_RIGHT - 1, HUD_HEIGHT, GAME_WIDTH - KITCHEN_RIGHT + 1, GAME_HEIGHT - HUD_HEIGHT, C.ink);
        // Por alguns segundos, um recorte de jornal no lugar dos pedidos
        const clipping = news.showing();
        if (clipping) {
          drawSpriteAt(clipping, NEWS_AT.x, NEWS_AT.y);
          return;
        }
        drawBox(centerX, (GAME_HEIGHT + HUD_HEIGHT) / 2, panelWidth, GAME_HEIGHT - HUD_HEIGHT - 8, {
          fill: C.night,
          border: nightmare ? PURPLE : ORANGE,
        });
        const haunted = secrets.haunted();
        drawText({
          text: haunted ? ITS_ME : t("PEDIDOS"),
          pos: k.vec2(centerX, HUD_HEIGHT + 24),
          color: haunted ? RED : ORANGE,
        });

        if (orders.length === 0) {
          drawText({ text: t("Aguardando..."), pos: k.vec2(centerX, 120), color: GRAY });
        }

        // Com muitos pedidos (online, sala cheia) os cartões encolhem para caber
        const top = 82;
        const space = GAME_HEIGHT - top - 14;
        const step = Math.min(100, snap(space / Math.max(1, orders.length)));
        const height = step - 6;
        const compact = height < 78;

        orders.forEach((order, i) => {
          const recipe = recipeOf(order.recipeIndex);
          const mystery = order.recipeIndex < 0;
          const y = top + i * step;
          const width = panelWidth - 14;
          const progress = Math.max(0, order.timeLeft / order.maxTime);
          const urgent = progress <= 0.25;
          const barColor = progress > 0.5 ? GREEN : progress > 0.25 ? YELLOW : RED;

          drawBox(centerX, y + height / 2, width, height, {
            fill: mystery ? C.violet : C.dusk,
            border: urgent && frameAt(6, 2) ? RED : mystery ? C.yellow : C.haze,
            line: PX,
          });
          // Duas velinhas no cartão dela
          if (mystery) {
            [centerX - width / 2 + 14, centerX + width / 2 - 18].forEach((x, side) => {
              box(snap(x), y + 18, PX * 2, PX * 7, C.pink);
              box(snap(x), y + 12, PX * 2, PX * 3, C.yellow);
              box(snap(x) + (frameAt(5, 2, side) ? PX : 0), y + 10, PX, PX, C.orange);
            });
          }
          const icons = recipe.ingredients.map((ing) => INGREDIENT_ICONS[ing]).join("");
          const barWidth = snap((width - 24) / 2) * 2;
          const barX = snap(centerX - barWidth / 2);

          if (compact) {
            drawText({ text: glitch > 0 ? brokenName(i) : orderName(recipe, mystery), pos: k.vec2(centerX, y + 11), color: glitch > 0 ? brokenColor(i) : WHITE });
            drawText({ text: icons, pos: k.vec2(centerX + 1, y + height / 2 + 7) });
            drawBar(barX, y + height - 8, barWidth, 4, progress, barColor);
            return;
          }
          drawText({
            text: glitch > 0 ? brokenName(i) : orderName(recipe, mystery),
            pos: k.vec2(centerX, y + 16),
            color: glitch > 0 ? brokenColor(i) : mystery ? YELLOW : WHITE,
          });
          drawText({ text: icons, pos: k.vec2(centerX + 1, y + 42) });
          drawBar(barX, y + 60, barWidth, 6, progress, barColor);
          drawText({
            text: `${Math.ceil(order.timeLeft)}s`,
            pos: k.vec2(centerX, y + 79),
            color: urgent ? RED : WHITE,
          });
        });
        if (glitch > 0) drawGlitch(panelX, top, panelWidth, space);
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
  function stationFeedback(station, text, color) {
    const offset = station.oven ? 36 : 12;
    fx("text", {
      text,
      x: station.pos.x,
      y: station.pos.y - STATION_SIZE / 2 - offset,
      color,
      rise: false,
    });
  }

  // ==================== PLACAR DOS JOGADORES ====================
  // Quem mexeu na pizza (massa, ingrediente, forno, entrega) divide os pontos
  const levelStats = new Map(
    team.map((info) => [
      info.id,
      { id: info.id, name: info.name, color: info.color, points: 0, pizzas: 0, ...noMisdeeds() },
    ]),
  );
  // O que cada um aprontou, para a carta de demissão do nível 15 (src/fired.js)
  const misdeed = (id, kind, amount = 1) => {
    const entry = levelStats.get(id);
    if (entry) entry[kind] += amount;
  };
  // Quanto cada um andou, para o certificado de Pé de Vento
  const lastSpot = new Map();
  function countSteps() {
    players.forEach((p) => {
      const last = lastSpot.get(p.pid);
      lastSpot.set(p.pid, p.pos.clone());
      // Um pulo grande é teleporte (entrou na partida, voltou do susto), não passo
      if (last && last.dist(p.pos) < 60) misdeed(p.pid, "steps", last.dist(p.pos));
    });
  }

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
      stationFeedback(station, "QUEIMADA! {trash}", "RED");
      return;
    }
    if (!item.cooked) {
      stationFeedback(station, "ASSE PRIMEIRO!", "ORANGE");
      return;
    }

    const heldIng = [...item.ingredients].sort().join(",");
    const orderIndex = orders.findIndex(
      (order) =>
        [...recipeOf(order.recipeIndex).ingredients].sort().join(",") ===
        heldIng,
    );

    if (orderIndex === -1) {
      combo = 0;
      fx("sfx", { name: "error" });
      fx("shake", { n: 10 });
      stationFeedback(station, "{anger} ERRADO!", "RED");
      return;
    }

    const mystery = orders[orderIndex].recipeIndex < 0;
    // Achou o cliente "???": vale para quem entregou, no aparelho dela
    if (mystery) fxFor(p, "secret", { id: "mystery", x: KITCHEN_RIGHT / 2, y: 330 });
    const base = recipeOf(orders[orderIndex].recipeIndex).points;
    const pts = Math.round(base * cfg.pointsFactor * mod("points", 1)) + combo * 10;
    const starsBefore = starsFor(completedRecipes, cfg.thresholds);
    touch(item, p);
    credit(item, pts);
    score += pts;
    combo++;
    completedRecipes++;
    orders.splice(orderIndex, 1);
    p.heldItem = null;
    fx("sfx", { name: "deliver" });

    fx("text", {
      text: `+${pts}`,
      x: p.pos.x,
      y: p.pos.y - 40,
      color: "GREEN",
      scale: 2,
      duration: 1.3,
    });
    if (endless && completedRecipes % PIZZAS_PER_LIFE === 0) heal();
    if (combo > 1) {
      fx("text", {
        text: `${combo}x COMBO!`,
        x: KITCHEN_RIGHT / 2,
        y: 250,
        color: "GREEN",
        scale: 2,
        duration: 1,
      });
    }

    const starsNow = starsFor(completedRecipes, cfg.thresholds);
    if (starsNow > starsBefore) {
      fx("sfx", { name: "star" });
      fx("text", {
        text: "{stars} ESTRELA!",
        vars: { stars: starRow(starsNow) },
        x: KITCHEN_RIGHT / 2,
        y: 200,
        color: "YELLOW",
        scale: 2,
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
      oven.cookTime = cfg.cookTime * mod("oven", 1) - (p.perks.has("wood") ? 1 : 0) - (p.perks.has("fingerless") ? 1.5 : 0);
      oven.burnTime = cfg.burnTime * mod("oven", 1) * (p.perks.has("mitt") ? 1.5 : 1);
      p.heldItem = null;
      fxFor(p, "sfx", { name: "oven" });
      stationFeedback(station, ICON.fire, "ORANGE");
      return;
    }

    if (status === "cooking") {
      stationFeedback(station, "{clock} ASSANDO...", "YELLOW");
      return;
    }

    if (item) {
      stationFeedback(station, "MÃOS CHEIAS!", "ORANGE");
      return;
    }

    p.heldItem = oven.item;
    p.heldItem.cooked = status === "done";
    touch(p.heldItem, p);
    oven.item = null;
    fxFor(p, "sfx", { name: "interaction" });
    // Luva sem dedo (suspeita): a forma está quente
    if (p.perks.has("fingerless")) {
      fx("sfx", { name: "yelp" });
      fx("text", { text: "AI! AI! AI!", x: snap(p.pos.x), y: snap(p.pos.y) - 70, color: "ORANGE", duration: 0.9 });
    }
    stationFeedback(
      station,
      status === "done" ? ICON.check : ICON.burnt,
      status === "done" ? "GREEN" : "GRAY",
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
      stationFeedback(station, ICON.check, "GREEN");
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
    stationFeedback(station, ICON.check, "GREEN");
  }

  // Só quem roda a partida (solo/host) chama isto
  function interact(p, station) {
    if (p.stun > 0) return;

    fx("ring", { x: Math.round(p.pos.x), y: Math.round(p.pos.y) });

    if (isStationBlocked(animatronics, station.index)) {
      fxFor(p, "sfx", { name: "error" });
      stationFeedback(station, "BLOQUEADO! {box}", "PURPLE");
      return;
    }
    if (cubs?.at === station.index) {
      fxFor(p, "sfx", { name: "error" });
      stationFeedback(station, "FILHOTES! {lock}", "PURPLE");
      return;
    }

    switch (station.stationType) {
      case "trash":
        if (p.heldItem) {
          p.heldItem = null;
          misdeed(p.pid, "trash");
          fxFor(p, "sfx", { name: "trash" });
          stationFeedback(station, ICON.trash, "GRAY");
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

  // p: um dos jogadores deste aparelho
  function tryInteract(p) {
    secrets.action(p);
    if (paused || levelOver || introLeft > 0 || menuLayer || !p.near || p.stun > 0) return;
    if (authority) {
      interact(p, p.near);
      return;
    }
    // Cliente: manda a estação que está vendo; o host confere a distância
    addRing(p.pos.x, p.pos.y);
    session.send({
      t: "act",
      s: p.near.index,
      x: Math.round(p.pos.x),
      y: Math.round(p.pos.y),
    });
  }

  // Animatrônico esbarrou em alguém (decidido por quem roda a partida). Devolve true se um
  // dos bichos defendeu
  function hitPlayer(a, p) {
    const at = { x: Math.round(p.pos.x), y: Math.round(p.pos.y - 48) };

    const defense = pet && defend(pet, a, p);
    if (defense) {
      if (defense === "love") {
        announceLove(a);
        return true;
      }
      fx("sfx", { name: PET_LINES[pet.kind].strike });
      fx("text", {
        x: petTextX(at.x),
        y: at.y,
        text: PET_LINES[pet.kind].block,
        color: "ORANGE",
        duration: 1.3,
      });
      return true;
    }

    // O Riff só dá um choque: tira pontos, mas não segura ninguém. No pesadelo,
    // encostar nele (não na onda) também dá o susto.
    if (a.type === "riff") {
      p.shockCooldown = 1.5;
      fxFor(p, "sfx", { name: "shock" });
      losePoints(p, RIFF_PENALTY, at);
      if (nightmare && Math.abs(p.pos.x - a.x) < 28 && Math.abs(p.pos.y - a.y) < 28) fxFor(p, "scare", { who: "riff", pid: p.pid, ...at });
      return;
    }

    if (p.perks.delete("helmet")) {
      p.hitCooldown = 2;
      fx("sfx", { name: "trash" });
      fx("text", { ...at, text: "{helmet} O CAPACETE SALVOU!", color: "YELLOW", duration: 1.3 });
      return;
    }

    const hit = HITS[a.type];
    if (a.type === "taylor") misdeed(p.pid, "chicken");
    const dropped = a.type === "turbo" && p.heldItem;
    if (dropped) {
      p.heldItem = null;
      misdeed(p.pid, "dropped");
    }
    p.stun = hit.stun;
    p.hitCooldown = hit.safe;
    fx("text", { ...at, text: dropped ? "{boom} DERRUBOU!" : hit.text, color: hit.color });
    // No pesadelo todos assustam, inclusive o Turbo e o cupcake da Taylor
    const who = a.state === "cupcake" ? "cupcake" : a.black ? "black" : a.type;
    fxFor(p, hit.scare || nightmare ? "scare" : "hurt", { who, pid: p.pid, ...at });
    if (hit.free) return;

    // Esbarrar de novo logo em seguida tira mais
    const now = k.time();
    p.hitStreak = now - p.lastHitAt < HIT_STREAK_WINDOW ? p.hitStreak + 1 : 1;
    p.lastHitAt = now;
    losePoints(p, Math.min(HIT_PENALTY * p.hitStreak, HIT_PENALTY_MAX), at);
  }

  // Tira pontos do time e de quem esbarrou
  function losePoints(p, penalty, at) {
    score -= penalty;
    const entry = levelStats.get(p.pid);
    if (entry) entry.points -= penalty;
    fx("text", {
      x: at.x,
      y: at.y - 26,
      text: `-${penalty}`,
      color: "RED",
      scale: 2,
      duration: 1.3,
    });
  }

  const world = {
    stations: stationObjects,
    animatronics,
    players: () => [...players.values()],
    hit: hitPlayer,
    lights: () => lights,
    hunter: () => hunter,
    timeLeft: () => gameTime,
    // Sobe rápido no começo e devagar depois, sem nunca passar de 1
    rage() {
      const points = Math.max(0, totalScore + score) / Math.max(1, players.size);
      return Math.min(1, mod("rage", cfg.rage) + 1 - Math.exp(-points / RAGE_POINTS));
    },
  };

  // ==================== INFINITO ====================
  function heal() {
    if (lives >= LIVES) return;
    lives++;
    playSfx("star");
    showFeedback(`+1 ${ICON.heart}`, k.vec2(480, 70), { color: GREEN, scale: 2, duration: 1.4 });
  }

  // Moeda no chão: vai para a carteira de quem passar por cima
  function dropCoin() {
    const pos = k.vec2(snap(k.rand(50, KITCHEN_RIGHT - 60)), snap(k.choose([k.rand(180, 250), k.rand(385, 455)])));
    let timeLeft = 10 + k.rand(0, 1.5);
    k.add([
      k.z(9),
      {
        update() {
          if (paused || levelOver) return;
          timeLeft -= k.dt();
          if (locals.some((p) => p.pos.dist(pos) < 40)) {
            giveCoins(1);
            playSfx("coins");
            showFeedback(`+1 ${ICON.coin}`, pos, { color: YELLOW });
            this.destroy();
          } else if (timeLeft <= 0) {
            this.destroy();
          }
        },
        draw() {
          if (timeLeft < 2 && frameAt(8, 2)) return;
          drawText({ text: ICON.coin, pos: k.vec2(pos.x, pos.y - frameAt(5, 2, pos.x) * 4), scale: 2 });
        },
      },
    ]);
  }

  // Aviso no meio da cozinha, nos eventos do infinito e da hora extra
  function announce(text, { name } = {}) {
    playSfx("glitch");
    showFeedback(t(text, { name: name && t(name) }), k.vec2(KITCHEN_RIGHT / 2, 242), {
      color: YELLOW,
      duration: 2.6,
      rise: false,
    });
  }
  function moveStations(list) {
    burstStatic(1.1, 0.5);
    cfg.stations = list;
    stationObjects.forEach((station, i) => (station.pos.x = cfg.stations[i].x));
    // Quem estava trancando uma estação vai junto com ela
    animatronics.forEach((a) => {
      if (a.state === "block") a.x = stationObjects[a.station].pos.x;
    });
  }

  // Hora extra: cada aparelho olha o próprio relógio (no online, o do host chega junto
  // com o resto) e avisa quando algo muda
  const firstStations = cfg.stations;
  let swapsDone = 0;
  let promoNow = null;
  let dizzyNow = false;
  function updateOvertime() {
    const elapsed = cfg.maxTime - gameTime;
    extra = overtimeMods(cfg, elapsed);
    const swaps = swapsAt(cfg, elapsed);
    if (swaps !== swapsDone) {
      swapsDone = swaps;
      moveStations(swappedKitchen(firstStations, swaps));
      announce("{warn} TROCARAM A COZINHA DE LUGAR!");
    }
    const promo = promoAt(cfg, elapsed);
    if (promo !== promoNow) {
      // A primeira já vem no aviso do começo
      if (promoNow) announce("{clipboard} PROMOÇÃO: só querem {name}!", { name: promo.name });
      promoNow = promo;
    }
    const dizzy = dizzyAt(cfg, elapsed);
    if (dizzy && !dizzyNow) announce("{stun} TONTURA: os controles inverteram!");
    dizzyNow = dizzy;
  }

  if (endless) {
    director = createDirector({
      cfg,
      announce,
      // O que os eventos podem fazer
      kitchen: {
        lives: () => lives,
        heal,
        invite: addAnimatronic,
        haunt: secrets.haunt,
        dropCoins: () => Array.from({ length: 10 }, dropCoin),
        darken() {
          if (lights === "on") lightTimer = 0;
        },
        swap: () => moveStations(shuffleKitchen(cfg.stations)),
      },
    });
  }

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
        ...addMisdeeds(prev, e),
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
      endless,
      nightmare,
      daily,
      wakeUpTo,
      local,
      story,
      lives,
      elapsed: director?.clock(),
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
      text: "{clock} FIM DE TURNO! {clock}",
      x: KITCHEN_RIGHT / 2,
      y: 250,
      color: "YELLOW",
      scale: 2,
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

  // ==================== TUTORIAL ====================
  // Fora do online o relógio e os animatrônicos esperam a primeira pizza sair
  let tutorial = level === 1 && !settings.tutorialDone;
  const firstLesson = tutorial && !online;
  const heldBefore = new Map();
  let recipesBefore = 0;
  let guide = null;

  function finishTutorial() {
    tutorial = false;
    guide = null;
    setSetting("tutorialDone", true);
  }

  function updateTutorial() {
    if (!tutorial) return;
    // Alguém daqui entregou a pizza que estava na mão: aprenderam
    const delivered =
      completedRecipes > recipesBefore &&
      locals.some((p) => heldBefore.get(p)?.cooked && !p.heldItem);
    locals.forEach((p) => heldBefore.set(p, p.heldItem));
    recipesBefore = completedRecipes;
    if (delivered) {
      finishTutorial();
      showFeedback(t("É ISSO AÍ! Agora é com você."), k.vec2(KITCHEN_RIGHT / 2, 240), {
        color: YELLOW,
        duration: 2.5,
        rise: false,
      });
      return;
    }
    // Com mais gente, a dica acompanha quem está com a pizza na mão
    const student = locals.find((p) => p.heldItem) ?? me;
    guide = tutorialStep({
      held: student.heldItem,
      orders,
      stations: stationObjects,
      ovens: stationObjects
        .filter((s) => s.oven)
        .map((s) => ({ station: s, status: ovenStatus(s.oven) })),
    });
  }

  k.add([
    k.z(94),
    {
      draw() {
        if (!tutorial || !guide || paused) return;
        const { text, station } = guide;
        if (station) {
          const hop = [0, 4, 8, 4][frameAt(8, 4)];
          // Com pizza dentro, sobe para não tampar a barra e o aviso do forno
          const above = station.oven?.item ? 116 : station.oven ? 72 : 52;
          drawText({
            text: ICON.down,
            pos: k.vec2(station.pos.x, station.pos.y - above - hop),
            scale: 2,
            outline: true,
          });
        }
        const y = 468;
        drawBox(KITCHEN_RIGHT / 2, y, 500, 40, { fill: C.night, border: YELLOW, shadow: 4 });
        drawText({ text, pos: k.vec2(KITCHEN_RIGHT / 2, y) });
      },
    },
  ]);
  if (tutorial) {
    const skipText = () => {
      if (usingPad()) return `${t("PULAR")} ${padIcons().select}`;
      return t(isMobile ? "PULAR" : "PULAR (T)");
    };
    const skip = addButton(skipText(), k.vec2(KITCHEN_RIGHT - 60, 474), finishTutorial, {
      width: 104,
      height: 32,
      tone: "dim",
    });
    skip.z = 95;
    skip.onUpdate(() => {
      skip.label.text = skipText();
      const pressed = !paused && [...pads.values()].some((pad) => pad.pressed.has("select"));
      if (tutorial && pressed) finishTutorial();
      if (!tutorial) skip.destroy();
    });
    k.onKeyPress("t", () => tutorial && finishTutorial());
  }

  // ==================== PAUSE (fora do online) ====================
  function setPaused(value) {
    if (value === paused || levelOver) return;
    paused = value;
    showTouchControls(!paused);

    if (!paused) {
      padGone = false;
      setLayer(null);
      pauseLayer.destroy();
      pauseLayer = null;
      return;
    }

    pauseLayer = k.add([k.z(400)]);
    setLayer(pauseLayer);
    addCurtain(pauseLayer);
    pauseLayer.add([
      k.z(12),
      {
        draw() {
          drawText({
            text: missingPads(),
            pos: k.vec2(GAME_WIDTH / 2, 446),
            align: "center",
            color: frameAt(3, 3) ? YELLOW : RED,
            outline: true,
          });
        },
      },
    ]);
    addPanel(380, 310, k.vec2(GAME_WIDTH / 2, 250), pauseLayer);
    addLabel(t("PAUSADO"), k.vec2(GAME_WIDTH / 2, 136), {
      scale: 3,
      color: ORANGE,
      parent: pauseLayer,
    });
    const items = [
      ["CONTINUAR", () => setPaused(false), "green"],
      ["OPÇÕES", showOptions, "blue"],
      endless ? ["TERMINAR", quit, "red"] : ["MENU", quit, "dim"],
    ];
    items.forEach(([text, onPress, tone], i) => {
      addButton(t(text), k.vec2(GAME_WIDTH / 2, 200 + i * 60), onPress, {
        height: 48,
        tone,
        parent: pauseLayer,
      });
    });
    addKeyHint(t(endless ? "ESC: continuar · Q: terminar" : "ESC: continuar · Q: menu"), 376, {
      parent: pauseLayer,
    });
  }

  // ==================== CONTROLE DESCONECTADO ====================
  // Fora da partida local: o controle que estava em uso sumiu
  let padGone = false;

  // Quem está sem controle, para avisar na pausa
  function missingPads() {
    if (!local) return padGone && !pads.size ? t("{joystick} O controle desconectou!") : "";
    const names = locals.filter((p) => isUnplugged(p.input)).map((p) => p.nick);
    if (!names.length) return "";
    return [
      t("{joystick} Sem controle: {names}", { names: names.join(", ") }),
      t("Ligue de novo, ou aperte {south} em outro controle", padIcons()),
    ].join("\n");
  }

  onPadLost((index, inUse) => {
    if (local ? !locals.some((p) => p.input === index) : !inUse) return;
    padGone = true;
    if (!online) {
      setPaused(true);
      return;
    }
    // A sala não para: só avisa
    showFeedback(t("{joystick} O controle desconectou!"), k.vec2(KITCHEN_RIGHT / 2, 242), {
      color: YELLOW,
      scale: 2,
      duration: 3,
      rise: false,
    });
  });

  // Controle novo na mão de alguém: fica com o jogador que estava sem
  function adoptPads() {
    pads.forEach((pad) => {
      if (!pad.pressed.size || locals.some((p) => p.input === pad.index)) return;
      const orphan = locals.find((p) => isUnplugged(p.input));
      if (!orphan) return;
      orphan.input = pad.index;
      // Vale também para os próximos níveis
      team.find((info) => info.id === orphan.pid).input = pad.index;
    });
  }
  if (local && locals.some((p) => isUnplugged(p.input))) setPaused(true);

  // Sair do infinito encerra a partida: os pontos e as moedas valem
  function quit() {
    if (!endless) {
      k.go("menu");
      return;
    }
    setPaused(false);
    endLevel();
  }

  function addCurtain(parent) {
    parent.add([
      {
        draw() {
          drawShade(0, 0, GAME_WIDTH, GAME_HEIGHT, 1);
        },
      },
    ]);
  }

  function showOptions() {
    openOptions({
      // Fecha e abre o que está por baixo, para vir no outro idioma
      onLanguage() {
        closeModal();
        const toggleLayer = online ? toggleRoomMenu : () => setPaused(!paused);
        toggleLayer();
        toggleLayer();
        showOptions();
      },
      extra: level === 1 && !nightmare ? [{
        label: `${ICON.warn}  Tutorial`,
        button: t("VER DE NOVO"),
        onPress: () => {
          tutorial = true;
          return t("LIGADO");
        },
      }] : [],
    });
  }

  // ==================== MENU DA SALA (online não pausa) ====================
  function toggleRoomMenu() {
    if (levelOver) return;
    if (menuLayer) {
      setLayer(null);
      menuLayer.destroy();
      menuLayer = null;
      showTouchControls(true);
      return;
    }

    menuLayer = k.add([k.z(400)]);
    setLayer(menuLayer);
    showTouchControls(false);
    addCurtain(menuLayer);
    addPanel(420, 320, k.vec2(GAME_WIDTH / 2, 250), menuLayer);
    addLabel(t("SALA {code}", { code: session.code }), k.vec2(GAME_WIDTH / 2, 128), {
      scale: 2,
      color: ORANGE,
      parent: menuLayer,
    });
    addLabel(t("O jogo continua rolando!"), k.vec2(GAME_WIDTH / 2, 164), {
      color: GRAY,
      parent: menuLayer,
    });
    const items = [
      ["CONTINUAR", toggleRoomMenu, "green"],
      ["OPÇÕES", showOptions, "blue"],
      [role === "host" ? "ENCERRAR SALA" : "SAIR DA SALA", () => leaveRoom(session), "red"],
    ];
    items.forEach(([text, onPress, tone], i) => {
      addButton(t(text), k.vec2(GAME_WIDTH / 2, 216 + i * 60), onPress, {
        height: 48,
        tone,
        parent: menuLayer,
      });
    });
  }

  // Cliente: aviso quando o host some ou a conexão engasga
  if (role === "client") {
    k.add([
      k.z(390),
      {
        draw() {
          const stalled = k.time() - lastSnapshotAt > 2.5;
          if (!hostAway && !stalled) return;
          drawShade(0, HUD_HEIGHT, KITCHEN_RIGHT, GAME_HEIGHT - HUD_HEIGHT, 1);
          drawText({
            text: hostAway
              ? t("{pause} O host saiu da aba do jogo...\nA partida volta quando ele voltar.")
              : t("{wifi} Conexão instável..."),
            pos: k.vec2(KITCHEN_RIGHT / 2, GAME_HEIGHT / 2),
            align: "center",
            color: YELLOW,
            outline: true,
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
        // null: ainda não chegaram
        p.perksKnown || p.isLocal ? [...p.perks] : null,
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
          s.oven.cookTime,
          s.oven.burnTime,
        ]),
      a: animatronics.map(animatronicSnap),
      sc: score,
      cb: combo,
      r: completedRecipes,
      tm: Math.round(gameTime * 100) / 100,
      lt: lights,
      gl: Math.round(glitch * 10) / 10,
      g: pet && petSnap(pet),
    };
  }

  function applySnapshot(s) {
    lastSnapshotAt = k.time();
    s.p.forEach(([id, x, y, facing, moving, held, stun, perks]) => {
      const p = players.get(id);
      if (!p) return;
      p.heldItem = held ?? null;
      if (perks) p.perks = powerupsFrom(perks);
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
    s.v.forEach(([index, item, elapsed, cookTime, burnTime]) => {
      const oven = stationObjects[index]?.oven;
      if (!oven) return;
      Object.assign(oven, { item, elapsed, cookTime, burnTime });
    });
    s.a.forEach((snap, i) => {
      if (animatronics[i]) applyAnimatronicSnap(animatronics[i], snap);
    });
    score = s.sc;
    combo = s.cb;
    completedRecipes = s.r;
    gameTime = s.tm;
    lights = s.lt ?? "on";
    glitch = s.gl ?? 0;
    if (s.g) pet = applyPetSnap(pet, s.g);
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
          // Só a primeira vez: depois quem controla (e gasta o capacete) é o host
          if (!p.perksKnown) p.perks = powerupsFrom(msg.u);
          p.perksKnown = true;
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
  // Enter é o botão OK do controle remoto da TV
  k.onKeyPress(["space", "enter"], () => keyboardPlayers.forEach(tryInteract));
  const toggleMenu = () => {
    if (closeModal()) return;
    if (online) toggleRoomMenu();
    else setPaused(!paused);
  };
  onStart(toggleMenu);
  k.onKeyPress("p", toggleMenu);
  // B/O só fecha o menu: no meio da partida, um esbarrão nele não pausa
  onBack((source) => (source !== "pad" || paused || menuLayer) && toggleMenu());
  k.onKeyPress("q", () => {
    if (paused && !isModalOpen()) quit();
  });

  function readMoveInput({ input }) {
    let dir = k.vec2(0, 0);
    if (usesDevice(input)) {
      if (k.isKeyDown("left") || k.isKeyDown("a")) dir.x -= 1;
      if (k.isKeyDown("right") || k.isKeyDown("d")) dir.x += 1;
      if (k.isKeyDown("up") || k.isKeyDown("w")) dir.y -= 1;
      if (k.isKeyDown("down") || k.isKeyDown("s")) dir.y += 1;
      dir = dir.add(mobileInput.x, mobileInput.y);
    }
    padsOf(input).forEach(({ stick }) => (dir = dir.add(stick.x, stick.y)));
    // Sem andar mais rápido na diagonal
    if (dir.len() > 1) dir = dir.unit();
    return mod("dizzy", false) ? dir.scale(-1) : dir;
  }

  // ==================== UPDATE ====================
  function simulate(dt) {
    const learning = tutorial && firstLesson;
    movePet(dt);
    if (!learning) {
      director?.update(dt);
      updateLights(dt);
      if (cubs) {
        const ovens = stationObjects.filter((s) => s.oven).map((s) => ({ index: s.index, pos: s.pos, empty: !s.oven.item }));
        const event = updateCubs(cubs, dt, ovens, [...players.values()].map((p) => p.pos));
        if (event) fx("sfx", { name: event === "climb" ? "giggle" : "yelp" });
      }
      if (!mod("asleep", false)) {
        animatronics.forEach((a) => {
          updateAnimatronic(a, dt, world);
          // O Fredbear chegou
          if (a.laugh) {
            a.laugh = false;
            fx("sfx", { name: "laugh" });
          }
        });
      }
    }

    // Fornos
    stationObjects.forEach((station) => {
      const oven = station.oven;
      if (!oven?.item || oven.item.burnt) return;

      oven.elapsed += dt;
      const burnProgress = (oven.elapsed - oven.cookTime) / oven.burnTime;
      if (!oven.warned && burnProgress >= 0.5) {
        oven.warned = true;
        fx("sfx", { name: "beep" });
      }
      if (burnProgress >= 1) {
        oven.item.burnt = true;
        (oven.item.by ?? []).forEach((id) => misdeed(id, "burnt"));
        fx("sfx", { name: "error" });
        stationFeedback(station, "QUEIMOU!", "RED");
      }
    });

    if (learning) return;

    // Pedidos
    spawnTimer += dt;
    if (spawnTimer >= cfg.spawnInterval * mod("orders", 1) || orders.length === 0) {
      spawnTimer = 0;
      generateOrder();
    }

    for (let i = orders.length - 1; i >= 0; i--) {
      orders[i].timeLeft -= dt;

      if (orders[i].timeLeft <= 0) {
        orders.splice(i, 1);
        levelStats.forEach((entry) => (entry.lost += 1));
        combo = 0;
        fx("sfx", { name: "error" });
        fx("shake", { n: 15 });
        if (endless) lives--;
        fx("text", {
          text: endless ? "PEDIDO PERDIDO! -1 {heart}" : "PEDIDO PERDIDO!",
          x: KITCHEN_RIGHT / 2,
          y: 250,
          color: "RED",
          scale: 2,
          duration: 1.5,
        });
        if (endless && lives <= 0) {
          endLevel();
          return;
        }
      }
    }

    countSteps();

    // Café de ontem (suspeito): na metade da espera o cliente reclama, alto
    orders.forEach((o) => {
      if (!o.grumbles || o.timeLeft > o.maxTime / 2) return;
      o.grumbles = false;
      fx("sfx", { name: "grumble" });
      fx("text", { text: k.choose(GRUMBLES), x: KITCHEN_RIGHT - 120, y: k.rand(120, 420), color: "RED", duration: 1.4 });
    });

    // O quadro de pedidos dá defeito por uns segundos
    if (brokenStart !== null && cfg.maxTime - gameTime >= brokenStart) {
      brokenStart = null;
      glitch = BROKEN_TIME;
    }
    glitch = Math.max(0, glitch - dt);

    // Tempo
    gameTime -= dt;
    if (gameTime <= 0) endLevel();
  }

  // Música e avisos sonoros saem do estado da partida, igual no host e nos clientes
  let lightsHeard = "on";
  let lastTick = Infinity;
  let rabbitSteps = 0;
  function updateSound() {
    if (lights !== lightsHeard) {
      if (lights === "dark") {
        playMusic("blackout");
        burstStatic(0.7, 0.6);
      } else if (lightsHeard === "dark") {
        playMusic(calmMusic);
      }
      lightsHeard = lights;
    }
    const hurry = gameTime <= HURRY_TIME && (nightmare || lights !== "dark");
    setMusicSpeed((hurry || mod("orders", 1) < 1 ? 1.3 : 1) * (nightmare ? 1.3 : 1));
    const second = Math.ceil(gameTime);
    if (second <= TICK_TIME && second > 0 && second < lastTick) playSfx("tick");
    lastTick = second;
    animatronics.forEach((a) => {
      if (a.heard !== a.state) playSfx(CUES[`${a.type} ${a.state}`]);
      a.heard = a.state;
    });
    // Passinhos do coelho andando no escuro; correndo, mais rápidos
    if (rabbit?.moving) {
      rabbitSteps -= k.dt();
      if (rabbitSteps <= 0) {
        playSfx("patter");
        rabbitSteps = rabbit.state === "pounce" ? 0.16 : 0.3;
      }
    }
  }

  // Forno que acabou de ficar pronto avisa com um sininho
  function updateOvenBells() {
    stationObjects.forEach(({ oven }) => {
      if (!oven) return;
      const status = ovenStatus(oven);
      if (status === "done" && oven.lastStatus === "cooking") playSfx("ding");
      oven.lastStatus = status;
    });
  }

  // Cliente: entre um pacote do host e outro, os relógios andam sozinhos
  function predict(dt) {
    if (hostAway) return;
    animatronics.forEach((a) => smoothAnimatronic(a, dt));
    if (pet) smoothPet(pet, dt);
    stationObjects.forEach(({ oven }) => {
      if (!oven?.item || oven.item.burnt) return;
      oven.elapsed = Math.min(oven.elapsed + dt, oven.cookTime + oven.burnTime);
    });
    orders.forEach((o) => (o.timeLeft = Math.max(0, o.timeLeft - dt)));
    gameTime = Math.max(0, gameTime - dt);
    glitch = Math.max(0, glitch - dt);
  }

  // Tênis de palhaço (suspeito): buzina a cada passo, de quem estiver andando com ele.
  // Cada aparelho toca a de todo mundo, sem passar pela rede.
  const HONK_EVERY = 0.32;
  function honkSteps(dt) {
    players.forEach((p) => {
      if (!p.perks.has("clownShoes") || !p.moving) {
        p.honk = 0;
        return;
      }
      p.honk = (p.honk ?? 0) - dt;
      if (p.honk > 0) return;
      p.honk = HONK_EVERY;
      playSfx("honk");
    });
  }

  // Movimento e ação de um jogador deste aparelho
  function control(p, dt) {
    const dir = p.stun > 0 || menuLayer ? k.vec2(0, 0) : readMoveInput(p);
    p.moving = dir.len() > 0.1;
    if (Math.abs(dir.x) > 0.1) p.facing = Math.sign(dir.x);
    const speed = PLAYER_SPEED * (p.perks.has("clownShoes") ? 1.2 : p.perks.has("shoes") ? 1.1 : 1) * mod("speed", 1);
    p.pos = p.pos.add(dir.scale(speed * dt));
    if (!mod("asleep", false)) pushOutOfWaves(animatronics, p.pos, dt);
    p.pos.x = clampX(p.pos.x);
    // Com o joystick na tela, a parte de baixo fica para os dedos
    p.pos.y = k.clamp(p.pos.y, PLAYER_MIN_Y, GAME_HEIGHT - (touchControlsShown() ? 100 : 30));
    p.near = p.stun > 0 ? null : findNearestStation(p.pos);
    if (padsOf(p.input).some(({ pressed }) => pressed.has("south") || pressed.has("west"))) tryInteract(p);
  }

  k.onUpdate(() => {
    const dt = k.dt();
    if (local) adoptPads();
    if (!paused) introLeft -= dt;
    if (paused || levelOver || introLeft > 0) {
      locals.forEach((p) => (p.moving = false));
      mobileInput.action = false;
      return;
    }

    players.forEach((p) => {
      p.stun = Math.max(0, p.stun - dt);
      p.hitCooldown = Math.max(0, p.hitCooldown - dt);
      p.shockCooldown = Math.max(0, p.shockCooldown - dt);
      p.z = 10 + p.pos.y / 20;
      // Jogadores dos outros aparelhos deslizam até a última posição recebida
      if (!p.isLocal && p.target) {
        if (p.pos.dist(p.target) > 150) p.pos = p.target;
        else p.pos = p.pos.lerp(p.target, 1 - Math.exp(-dt * 14));
      }
    });

    if (overtime) updateOvertime();
    locals.forEach((p) => control(p, dt));
    honkSteps(dt);
    stationObjects.forEach((station) => {
      station.highlighted = locals.some((p) => p.near === station);
    });

    if (mobileInput.action) {
      mobileInput.action = false;
      keyboardPlayers.forEach(tryInteract);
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
          u: [...myPerks],
        });
      }
    } else if (role === "host") {
      snapshotTimer += dt;
      if (snapshotTimer >= SNAPSHOT_EVERY && !levelOver) {
        snapshotTimer = 0;
        session.broadcast(snapshot());
      }
    }

    updateTutorial();
    updateSound();
    updateOvenBells();
  });
}
