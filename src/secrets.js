import { k, C, PX, YELLOW, WHITE, drawText, drawSpriteAt, frameAt, snap } from "./engine.js";
import { t } from "./i18n.js";
import { GAME_WIDTH, GAME_HEIGHT, KITCHEN_RIGHT } from "./config.js";
import { load, goldenFreddy } from "./sprites.js";
import { Pix } from "./pixel.js";
import { textPix } from "./font.js";
import { isMidnight } from "./dates.js";
import { RIFF_SHADOW, PLUSH, drawPlush, drawFallen } from "./apparitions.js";
import { box, drawCharacter, drawShade } from "./draw.js";
import { playSfx, playScreech, playMusic } from "./audio.js";
import { drawAnimatronic } from "./animatronics.js";
import { pads } from "./gamepad.js";
import { takeOverPads } from "./nav.js";
import { burstStatic } from "./crt.js";
import { settings } from "./settings.js";
import { giveCoins } from "./shop.js";
import { nightmareStars, recordNightmare } from "./progress.js";
import { showFeedback } from "./ui.js";

// ==================== SEGREDOS ====================
// Aparições raras, no espírito dos jogos de terror de pizzaria. Só assustam: não
// tiram pontos nem atrapalham. Cada pessoa vê as suas, inclusive no online.
// O primeiro encontro com cada uma dá moedas.
export const ITS_ME = "IT'S ME";
// A lista se repete em src/transfer.js: segredo novo entra nos dois
export const SECRETS = ["shadow", "message", "golden", "nightmare", "phone", "mystery", "name", "news"];
const REWARD = 30;
const KEY = "secrets";

// Alguns níveis têm uma aparição num canto da cozinha: ou a sombra, ou a pelúcia.
// Ela chega num momento sorteado (segundos) e vai embora sozinha.
const SHADOW_CHANCE = 0.15;
// A pelúcia é rara, e a chance cresce a cada nível jogado sem ela aparecer
const PLUSH_STEP = 0.02;
const PLUSH_MAX = 0.4;
const PLUSH_KEY = "plushWait";
const APPARITION_AT = [15, 60];
const APPARITION_TIME = 10;
// Dois cliques na pelúcia em menos deste tempo (segundos) levam para o pesadelo
const DOUBLE_CLICK = 0.6;
// O recado também é só em alguns níveis (à meia-noite, em todos): uma vez, num momento
// sorteado (segundos). É uma plaquinha fincada num lugar qualquer do chão, que fica um tempo,
// ou até a luz voltar se cair num apagão.
const MESSAGE_CHANCE = 0.3;
// Onde a placa pode aparecer (pés, em pixels do jogo), longe de quem está jogando
const MESSAGE_X = [70, 640];
const MESSAGE_Y = [430, 475];
const MESSAGE_AWAY = 120;
const MESSAGE_AT = [15, 75];
const MESSAGE_TIME = 7;
// No pesadelo ele não para de voltar, mesmo no escuro
const NIGHTMARE_MESSAGE_EVERY = [18, 40];
// Às vezes o Freddy dourado caído fica sentado num canto enquanto o recado está no chão.
// Quem chega perto faz ele sumir num susto.
const FALLEN_CHANCE = 1 / 3;
const FALLEN_NEAR = 70;
// Chance do recado na tela inicial, cada vez que ela abre
const MENU_CHANCE = 0.08;

// Os já achados (o álbum mostra)
export const foundSecrets = () => {
  const list = k.getData(KEY, []);
  return Array.isArray(list) ? list : [];
};

// Também usado pelo telefone (src/phone.js)
export function discover(pos, ...ids) {
  const before = k.getData(KEY, []);
  const found = [...new Set([...before, ...ids])];
  const reward = (found.length - before.length) * REWARD;
  if (!reward) return;
  k.setData(KEY, found);
  giveCoins(reward);
  k.wait(0.6, () => {
    playSfx("coins");
    showFeedback(
      t("{star} SEGREDO {n}/{max}! +{coins} {coin}", {
        n: found.length,
        max: SECRETS.length,
        coins: reward,
      }),
      pos,
      { color: YELLOW, scale: 2, duration: 2.5, rise: false },
    );
  });
}

// Achou a fase secreta: ela entra na tela de escolher o nível
export function unlockNightmare(pos) {
  if (nightmareStars() === null) {
    recordNightmare(0);
    k.wait(0.6, () =>
      showFeedback(t("{moon} PESADELO LIBERADO na lista de níveis!"), pos.add(0, 36), {
        color: YELLOW,
        duration: 4,
        rise: false,
      }),
    );
  }
  discover(pos, "golden", "nightmare");
}

// Um susto rápido por cima de tudo. No meio da partida (seeThrough) a cozinha só
// escurece, para ninguém trombar por causa dele. draw recebe o tremor: -1, 0 ou 1.
function flash(draw, seeThrough, duration = 0.5) {
  burstStatic(seeThrough ? 0.35 : 0.9, 0.7);
  let age = 0;
  k.add([
    k.z(600),
    {
      update() {
        age += k.dt();
        if (age > duration) this.destroy();
      },
      draw() {
        if (seeThrough) drawShade(0, 0, GAME_WIDTH, GAME_HEIGHT, 2);
        else box(0, 0, GAME_WIDTH, GAME_HEIGHT, C.ink);
        draw(frameAt(12, 3) - 1);
      },
    },
  ]);
}

export function flashItsMe({ seeThrough = false, duration } = {}) {
  playSfx("glitch");
  flash((jump) => {
    drawText({
      text: ITS_ME,
      pos: k.vec2(GAME_WIDTH / 2 + jump * 6, GAME_HEIGHT / 2 - jump * 4),
      scale: 8,
      color: WHITE,
      outline: seeThrough,
    });
  }, seeThrough, duration);
}

function flashGolden() {
  playScreech(0.5);
  flash((jump) => {
    drawSpriteAt("golden-scare", GAME_WIDTH / 2 - 120 + jump * 6, GAME_HEIGHT / 2 - 150 - jump * 4);
  }, true);
}

// Nome secreto: quem digita o ano da festa no lugar do nome leva um susto (src/scenes/menu.js)
export const SECRET_NAME = "1987";
export function nameScare(pos) {
  playScreech(0.7);
  flash((jump) => {
    drawSpriteAt("golden-scare", GAME_WIDTH / 2 - 120 + jump * 6, GAME_HEIGHT / 2 - 150 - jump * 4);
  }, false, 0.8);
  discover(pos, "name");
}

// ==================== NA COZINHA ====================
function drawRiffShadow({ x, y }) {
  // Falha como uma imagem ruim
  const glitch = frameAt(5, 9);
  if (glitch === 8) return;
  const frame = glitch === 3 ? RIFF_SHADOW.torn : frameAt(1.5, RIFF_SHADOW.idle);
  drawCharacter("riff-shadow", RIFF_SHADOW, frame, x < KITCHEN_RIGHT / 2 ? 1 : -1, { x, y });
}

// Plaquinha velha num cabo, escrita à mão (também a foto do álbum)
export function itsMeSign() {
  const text = textPix(ITS_ME, "k");
  const w = text.width + 6;
  const h = text.height + 6;
  const p = new Pix(w + 2, h + 18);
  const cx = Math.floor((w + 2) / 2);
  // Cabo
  p.rect(cx - 1, h, cx, h + 17, "s").rect(cx, h, cx, h + 17, "h").rect(cx - 1, h, cx, h + 1, "h");
  // Placa branca, suja só perto das bordas
  p.rect(1, 1, w, h, "l").rect(2, 2, w - 1, h - 1, "w");
  p.shade(2, 2, w - 1, h - 1, "l", (x, y) => ((x * 7 + y * 5) % 6 === 0 && (y >= h - 2 || x <= 3 || x >= w - 2) ? 1 : 0), ["w"]);
  p.px(w - 3, h - 1, "s").px(3, h - 1, "s").px(w - 1, 3, "s");
  return p.stamp(text, 4, 4).outlined("k");
}
const SIGN = itsMeSign();
load("its-me-sign", SIGN);

// pos: os pés do cabo
function drawMessage({ x, y }) {
  k.drawEllipse({ pos: k.vec2(x, y), radiusX: 16, radiusY: 5, color: C.ink, opacity: 0.45 });
  drawSpriteAt("its-me-sign", snap(x - (SIGN.width * PX) / 2), y - SIGN.height * PX + PX);
}

function pickGhost() {
  const waited = k.getData(PLUSH_KEY, 0) + 1;
  k.setData(PLUSH_KEY, waited);
  if (k.chance(Math.min(PLUSH_MAX, waited * PLUSH_STEP))) return "golden";
  return k.chance(SHADOW_CHANCE) ? "shadow" : null;
}

// people: quem joga neste aparelho · lights: estado da luz · isFrozen: jogo parado
// onNightmare: leva para a fase secreta. Sem ele (com mais gente, onde ninguém pode sair
// no meio), a pelúcia dá o susto e a fase fica esperando na lista de níveis.
// asleep: já está no pesadelo, sem aparições
export function addKitchenSecrets({ people, lights, isFrozen, onNightmare = null, asleep = false }) {
  const isNear = (pos, distance) => people.some((p) => p.pos.dist(pos) < distance);
  const closest = (pos) => people.reduce((a, b) => (b.pos.dist(pos) < a.pos.dist(pos) ? b : a));
  const center = k.vec2(KITCHEN_RIGHT / 2, 242);
  let ghost = null;
  let plushButton = null;
  const ghostId = settings.tutorialDone && !asleep ? pickGhost() : null;
  let ghostIn = ghostId ? k.rand(...APPARITION_AT) : Infinity;
  const messageToday = isMidnight() || k.chance(MESSAGE_CHANCE);
  let messageIn = settings.tutorialDone && messageToday ? k.rand(...MESSAGE_AT) : Infinity;
  if (asleep) messageIn = k.rand(...NIGHTMARE_MESSAGE_EVERY);
  let message = null;
  let fallen = null;
  let wasDark = false;

  // Um lugar qualquer do chão, longe de todo mundo (se der)
  function messageSpot() {
    let best = null;
    for (let i = 0; i < 8; i++) {
      const pos = k.vec2(snap(k.rand(...MESSAGE_X)), snap(k.rand(...MESSAGE_Y)));
      const away = Math.min(...people.map((p) => p.pos.dist(pos)));
      if (!best || away > best.away) best = { pos, away };
      if (away > MESSAGE_AWAY) break;
    }
    return best.pos;
  }

  // O canto da cozinha mais longe das pessoas
  function farCorner() {
    const middle = people.reduce((sum, p) => sum + p.pos.x, 0) / people.length;
    return k.vec2(snap(middle > KITCHEN_RIGHT / 2 ? 70 : KITCHEN_RIGHT - 70), 400);
  }

  function updateGhost(dt) {
    if (!ghost) {
      ghostIn -= dt;
      // Espera o Freddy caído ir embora: os dois nunca aparecem juntos
      if (ghostIn > 0 || fallen) return;
      ghostIn = Infinity;
      ghost = { pos: farCorner(), timeLeft: APPARITION_TIME, clickedAt: -Infinity };
      if (ghostId === "golden") {
        k.setData(PLUSH_KEY, 0);
        addPlushButton();
      }
      playSfx("glitch");
      return;
    }
    ghost.timeLeft -= dt;
    // A sombra some quando alguém encosta; a pelúcia fica ali, só olhando
    if (ghostId === "shadow" && isNear(ghost.pos, 56)) {
      flashItsMe({ seeThrough: true });
      discover(center, "shadow");
      dismiss();
    } else if (ghost.timeLeft <= 0) {
      dismiss();
    }
  }

  function dismiss() {
    ghost = null;
    if (!plushButton) return;
    plushButton.destroy();
    plushButton = null;
    k.setCursor("default");
  }

  function addPlushButton() {
    const { x, y } = ghost.pos;
    plushButton = k.add([
      k.rect(PLUSH.width * PX, PLUSH.height * PX),
      k.pos(x - PLUSH.originX * PX, y - PLUSH.originY * PX),
      k.opacity(0),
      k.area(),
    ]);
    plushButton.onHover(() => !isFrozen() && k.setCursor("pointer"));
    plushButton.onHoverEnd(() => k.setCursor("default"));
    plushButton.onClick(clickPlush);
  }

  function clickPlush() {
    if (!plushButton || isFrozen()) return;
    const twice = k.time() - ghost.clickedAt < DOUBLE_CLICK;
    ghost.clickedAt = k.time();
    if (!twice) {
      playSfx("nose");
      // Dá tempo do segundo clique. Se ele não vier, valeu só ter achado.
      ghost.timeLeft = Math.max(ghost.timeLeft, 3);
      k.wait(DOUBLE_CLICK, () => !isFrozen() && discover(center, "golden"));
      return;
    }
    dismiss();
    flashGolden();
    if (onNightmare) onNightmare();
    else unlockNightmare(center);
  }

  function updateMessage(dt) {
    const dark = lights() === "dark";
    if (dark !== wasDark) {
      wasDark = dark;
      message = null;
    }
    messageIn -= dt;
    if (messageIn <= 0) {
      messageIn = asleep ? k.rand(...NIGHTMARE_MESSAGE_EVERY) : Infinity;
      if (!dark || asleep) flashItsMe({ seeThrough: true });
      message = { pos: messageSpot(), timeLeft: dark ? Infinity : MESSAGE_TIME };
      sign.z = 10 + message.pos.y / 20;
      if (!asleep && !ghost && k.chance(FALLEN_CHANCE)) fallen = { pos: farCorner() };
    }
    if (message && (message.timeLeft -= dt) <= 0) message = null;
    // Só vale quando a luz da pessoa chega no recado
    if (message && isNear(message.pos, 90)) discover(center, "message");
    // Ele fica enquanto o recado está no chão. Chegar perto conta como achar o recado.
    if (!message) fallen = null;
    if (fallen && isNear(fallen.pos, FALLEN_NEAR)) {
      fallen = null;
      flashItsMe({ seeThrough: true });
      discover(center, "message");
    }
  }

  k.add([
    k.z(1),
    {
      update() {
        if (isFrozen()) return;
        updateGhost(k.dt());
        updateMessage(k.dt());
      },
    },
  ]);

  // A placa fica em pé, na frente ou atrás de quem passa
  const sign = k.add([
    k.z(10),
    {
      draw() {
        if (message) drawMessage(message.pos);
      },
    },
  ]);

  k.add([
    k.z(10 + 400 / 20),
    {
      draw() {
        // Vai embora piscando
        if (fallen) drawFallen(fallen.pos, closest(fallen.pos).pos);
        if (!ghost || (ghost.timeLeft < 1 && frameAt(16, 2))) return;
        if (ghostId === "shadow") {
          drawRiffShadow(ghost.pos);
          return;
        }
        // Afunda um pouco quando apertam
        const squeezed = k.time() - ghost.clickedAt < 0.2;
        drawPlush(ghost.pos.add(0, squeezed ? PX : 0), closest(ghost.pos).pos);
      },
    },
  ]);

  // No apagão, só os olhos do Freddy caído aparecem, por cima do escuro
  k.add([
    k.z(91),
    {
      draw() {
        if (fallen && lights() === "dark") drawFallen(fallen.pos, closest(fallen.pos).pos, { eyesOnly: true });
      },
    },
  ]);

  return {
    // O recado está no chão (a placa dos pedidos também muda)
    haunted: () => asleep || message !== null,
    // Chama o recado agora (modo infinito)
    haunt() {
      messageIn = 0;
    },
    // Botão de ação: do lado da pelúcia, vale como um clique nela (no celular o
    // joystick fica por cima dela)
    action: (p) => ghost && p.pos.dist(ghost.pos) < 64 && clickPlush(),
  };
}

// ==================== NA TELA INICIAL ====================
const HONKS = 10;
const GOLDEN_TIME = 4;
let goldenReady = false;

export function addMenuSecrets({ isBusy }) {
  let honks = 0;
  let lastHonk = 0;
  let golden = 0;

  if (k.chance(MENU_CHANCE)) k.wait(k.rand(4, 12), () => !isBusy() && flashItsMe());

  k.onUpdate(() => {
    if (golden <= 0) return;
    golden -= k.dt();
    if (golden <= 0) burstStatic(0.9, 0.6);
  });

  return {
    isGolden: () => golden > 0,
    // Apertar o nariz muitas vezes seguidas acorda outro Freddy
    honk() {
      honks = k.time() - lastHonk < 1.5 ? honks + 1 : 1;
      lastHonk = k.time();
      if (honks < HONKS || golden > 0) return;
      honks = 0;
      golden = GOLDEN_TIME;
      flashItsMe();
      discover(k.vec2(236, 440), "golden");
    },
    drawGolden(x, y) {
      if (!goldenReady) {
        goldenReady = true;
        load("stage-golden", goldenFreddy());
      }
      drawSpriteAt("stage-golden", x, y);
    },
  };
}

// ==================== EASTER EGGS DO MENU ====================
// Não contam no álbum: são só para quem acha.

// Digitar RIFF como nome: a sombra dele atravessa o fundo, atrás da tela de nome
export const RIFF_NAME = "RIFF";
export function riffPasses() {
  let x = -60;
  k.add([
    k.z(1),
    {
      update() {
        x += 400 * k.dt();
        if (x > GAME_WIDTH + 60) this.destroy();
      },
      draw() {
        drawCharacter("riff-shadow", RIFF_SHADOW, frameAt(4, RIFF_SHADOW.idle), 1, { x, y: 430 });
      },
    },
  ]);
}

// Cada aperto no nariz conta, para sempre. O 87º faz outro barulho.
const NOSE_KEY = "nose";
const NOSE_PRANK = 87;
export function noseSound() {
  const total = (Number(k.getData(NOSE_KEY, 0)) || 0) + 1;
  k.setData(NOSE_KEY, total);
  return total % NOSE_PRANK === 0 ? "fart" : "nose";
}

// Código Konami (cima, cima, baixo, baixo, esquerda, direita, esquerda, direita, B, A):
// a banda inteira dança na frente do menu. No controle, o B e o A do fim não podem
// voltar nem apertar botão: depois das setas certas, o controle fica com a gente.
const KONAMI = ["up", "up", "down", "down", "left", "right", "left", "right", "b", "a"];
const ARROWS = KONAMI.slice(0, 8).join();
const DANCERS = ["taylor", "caixinha", "riff", "turbo", "gancho"];
const DANCE_TIME = 7;
export function addKonami({ isBusy }) {
  let typed = [];
  let dancing = false;
  const press = (key) => {
    if (isBusy() || dancing) return;
    typed = [...typed, key].slice(-KONAMI.length);
    if (typed.join() === KONAMI.join()) {
      typed = [];
      takeOverPads(null);
      dance();
      return;
    }
    // Setas certas: o B e o A do controle vêm para cá por um tempinho
    if (typed.slice(-8).join() === ARROWS) {
      const until = k.time() + 2;
      takeOverPads((pad) => {
        if (k.time() > until) return takeOverPads(null);
        if (pad.pressed.has("east")) press("b");
        else if (pad.pressed.has("south")) press("a");
        else if (pad.pressed.size) takeOverPads(null);
      });
    }
  };
  ["up", "down", "left", "right", "b", "a"].forEach((key) => k.onKeyPress(key, () => press(key)));
  k.onUpdate(() => {
    pads.forEach(({ pressed }) => ["up", "down", "left", "right"].forEach((key) => pressed.has(key) && press(key)));
  });

  function dance() {
    dancing = true;
    playMusic("show");
    let age = 0;
    k.add([
      k.z(60),
      {
        update() {
          age += k.dt();
          if (age < DANCE_TIME) return;
          dancing = false;
          playMusic("menu");
          this.destroy();
        },
        draw() {
          DANCERS.forEach((type, i) => {
            const beat = age * 4 + i;
            const x = 140 + i * 180;
            const hop = Math.abs(Math.sin(beat * 1.6)) * 18;
            k.pushTransform();
            k.pushTranslate(snap(x), snap(486 - hop));
            drawAnimatronic({ type, x: 0, y: 0, dir: 1, facing: Math.floor(beat / 2) % 2 ? -1 : 1, state: "walk", moving: true });
            k.popTransform();
          });
        },
      },
    ]);
  }
}
