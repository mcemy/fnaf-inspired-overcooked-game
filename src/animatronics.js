import { k, C, RED, drawText, snap, drawSpriteAt, frameAt } from "./engine.js";
import { KITCHEN_RIGHT, STATION_SIZE } from "./config.js";
import { ICON } from "./icons.js";
import { box, drawCharacter, drawShade, drawShadow, walkFrame } from "./draw.js";
import { TAYLOR, CAIXINHA, TURBO, RIFF, WAVE } from "./sprites.js";

// ==================== ANIMATRÔNICOS (obstáculos) ====================
// Quem decide para onde eles vão e em quem esbarram é quem roda a partida
// (jogo solo ou host). Os outros jogadores só recebem posição e estado.
//
// taylor:    galinha que patrulha os corredores; encostou, leva bicada e fica parado
// caixinha:  para na frente de uma estação e bloqueia ela por uns segundos
// turbo:     avisa a faixa e atravessa a cozinha correndo; derruba a pizza da mão
// riff:      coelho que para num corredor e toca guitarra; a onda de som barra a passagem

// Retângulo que a Taylor percorre: corredor do meio e corredor de baixo
const PATROL = [
  [725, 245],
  [60, 245],
  [60, 395],
  [725, 395],
];
// Faixas por onde o turbo passa (entre as fileiras de estações e embaixo)
const LANES = [172, 250, 395];
const TURBO_SPEED = 620;
const OFFSCREEN = 60;
// Corredores que o riff pode barrar (o do meio e o de baixo)
const RIFF_LANES = [210, 395];
const RIFF_SPEED = 170;
const RIFF_PLAY_TIME = 6;
// Mais rápido que o Freddy, para ninguém atravessar a onda andando
const WAVE_PUSH = 520;

const rand = (min, max) => min + Math.random() * (max - min);

// spec pode trazer x/y (posição inicial) e delay (segundos extras antes de agir),
// para dois animatrônicos iguais não andarem grudados
export function createAnimatronic(spec) {
  const a = makeAnimatronic(spec);
  if (spec.x != null) a.x = spec.x;
  if (spec.y != null) a.y = spec.y;
  if (spec.delay) a.timer += spec.delay;
  return a;
}

function makeAnimatronic(spec) {
  const base = {
    type: spec.type,
    x: 0,
    y: 0,
    tx: null,
    ty: null,
    facing: 1,
    moving: false,
    state: "walk",
    timer: 0,
    station: -1,
    dir: 1,
  };

  switch (spec.type) {
    case "taylor":
      return {
        ...base,
        speed: spec.speed ?? 80,
        waypoint: 1,
        x: PATROL[0][0],
        y: PATROL[0][1],
        facing: -1,
      };
    case "caixinha":
      return { ...base, state: "rest", timer: 4, x: 700, y: 172, facing: -1 };
    case "turbo":
      return { ...base, state: "wait", timer: rand(5, 8), x: -OFFSCREEN, y: LANES[0] };
    case "riff":
      return { ...base, state: "wait", timer: rand(4, 7), x: -OFFSCREEN, y: RIFF_LANES[0] };
    default:
      throw new Error(`Animatrônico desconhecido: ${spec.type}`);
  }
}

function moveToward(a, x, y, speed, dt) {
  const dx = x - a.x;
  const dy = y - a.y;
  const dist = Math.hypot(dx, dy);
  if (dist < 0.5) return true;

  const step = Math.min(dist, speed * dt);
  a.x += (dx / dist) * step;
  a.y += (dy / dist) * step;
  if (Math.abs(dx) > 1) a.facing = Math.sign(dx);
  a.moving = true;
  return step >= dist;
}

const touching = (a, p, rx, ry) =>
  Math.abs(p.pos.x - a.x) < rx && Math.abs(p.pos.y - a.y) < ry;

// Ponto na frente da estação onde a caixinha estaciona
function stationFront(station) {
  return k.vec2(station.pos.x, station.pos.y + STATION_SIZE / 2 + 16);
}

// world: { stations, players(), hit(animatronic, player) }
export function updateAnimatronic(a, dt, world) {
  a.moving = false;

  if (a.type === "taylor") {
    // Pausa curta depois de dar uma bicada em alguém
    if (a.timer > 0) {
      a.timer -= dt;
      return;
    }
    const [x, y] = PATROL[a.waypoint];
    if (moveToward(a, x, y, a.speed, dt)) {
      a.waypoint = (a.waypoint + 1) % PATROL.length;
    }
    world.players().forEach((p) => {
      if (p.hitCooldown <= 0 && touching(a, p, 26, 24)) {
        world.hit(a, p);
        a.timer = 0.7;
      }
    });
    return;
  }

  if (a.type === "caixinha") {
    a.timer -= dt;
    if (a.state === "rest" && a.timer <= 0) {
      // Não vai atrás de uma estação que outra caixinha já pegou
      const taken = new Set(
        world.animatronics
          .filter((o) => o !== a && o.type === "caixinha" && o.state !== "rest")
          .map((o) => o.station),
      );
      const options = world.stations.filter(
        (s) =>
          s.stationType !== "oven" && s.index !== a.station && !taken.has(s.index),
      );
      if (options.length === 0) {
        a.timer = 1;
        return;
      }
      a.station = options[Math.floor(Math.random() * options.length)].index;
      a.state = "walk";
    } else if (a.state === "walk") {
      const target = stationFront(world.stations[a.station]);
      if (moveToward(a, target.x, target.y, 120, dt)) {
        a.state = "block";
        a.timer = 5;
      }
    } else if (a.state === "block" && a.timer <= 0) {
      a.state = "rest";
      a.timer = rand(1.5, 3);
    }
    return;
  }

  if (a.type === "turbo") {
    a.timer -= dt;
    if (a.state === "wait" && a.timer <= 0) {
      // Na maioria das vezes mira a faixa de algum jogador
      const players = world.players();
      const target = players[Math.floor(Math.random() * players.length)];
      const lane =
        target && Math.random() < 0.7
          ? LANES.reduce((best, y) =>
              Math.abs(y - target.pos.y) < Math.abs(best - target.pos.y) ? y : best,
            )
          : LANES[Math.floor(Math.random() * LANES.length)];
      a.dir = Math.random() < 0.5 ? 1 : -1;
      a.facing = a.dir;
      a.y = lane;
      a.x = a.dir > 0 ? -OFFSCREEN : KITCHEN_RIGHT + OFFSCREEN;
      a.state = "warn";
      a.timer = 1.3;
    } else if (a.state === "warn" && a.timer <= 0) {
      a.state = "dash";
    } else if (a.state === "dash") {
      a.x += a.dir * TURBO_SPEED * dt;
      a.moving = true;
      world.players().forEach((p) => {
        if (p.hitCooldown <= 0 && touching(a, p, 26, 26)) world.hit(a, p);
      });
      const gone =
        (a.dir > 0 && a.x > KITCHEN_RIGHT + OFFSCREEN) ||
        (a.dir < 0 && a.x < -OFFSCREEN);
      if (gone) {
        a.state = "wait";
        a.timer = rand(6, 10);
      }
    }
    return;
  }

  if (a.type === "riff") {
    a.timer -= dt;
    if (a.state === "wait" && a.timer <= 0) {
      a.dir = Math.random() < 0.5 ? 1 : -1;
      a.x = a.dir > 0 ? -OFFSCREEN : KITCHEN_RIGHT + OFFSCREEN;
      a.y = RIFF_LANES[Math.floor(Math.random() * RIFF_LANES.length)];
      a.stopX = rand(130, 650);
      a.state = "walk";
    } else if (a.state === "walk") {
      if (moveToward(a, a.stopX, a.y, RIFF_SPEED, dt)) {
        a.state = "tune";
        a.timer = 0.9;
      }
    } else if (a.state === "tune" && a.timer <= 0) {
      a.state = "play";
      a.timer = RIFF_PLAY_TIME;
    } else if (a.state === "play" && a.timer <= 0) {
      a.dir = Math.random() < 0.5 ? 1 : -1;
      a.state = "leave";
    } else if (a.state === "leave") {
      const exit = a.dir > 0 ? KITCHEN_RIGHT + OFFSCREEN : -OFFSCREEN;
      if (moveToward(a, exit, a.y, RIFF_SPEED, dt)) {
        a.state = "wait";
        a.timer = rand(6, 10);
      }
    }
  }
}

// Empurra para o lado quem está dentro da onda de um riff tocando. Cada aparelho
// cuida do próprio Freddy, então vale igual no solo e no online.
export function pushOutOfWaves(animatronics, pos, dt) {
  animatronics.forEach((a) => {
    if (a.type !== "riff" || a.state !== "play") return;
    const up = (pos.y - a.y) / WAVE.height;
    if (Math.abs(up) >= 1) return;
    const inside = WAVE.width * Math.sqrt(1 - up * up) - Math.abs(pos.x - a.x);
    if (inside > 0) pos.x += (pos.x < a.x ? -1 : 1) * Math.min(inside, WAVE_PUSH * dt);
  });
}

// Onde ficam os olhos de cada um (para brilharem no apagão)
export function eyePositions(a) {
  const f = a.facing;
  if (a.type === "taylor") return [k.vec2(f * 6, -30)];
  if (a.type === "turbo") return [k.vec2(f * 18, -24)];
  if (a.type === "caixinha") {
    const y = a.state === "block" ? -40 : -26;
    return [k.vec2(-6, y), k.vec2(8, y)];
  }
  if (a.type === "riff") return [k.vec2(f * -4, -42), k.vec2(f * 12, -42)];
  return [];
}

export function isStationBlocked(animatronics, index) {
  return animatronics.some(
    (a) => a.type === "caixinha" && a.state === "block" && a.station === index,
  );
}

// ==================== REDE ====================
export function animatronicSnap(a) {
  return [
    Math.round(a.x),
    Math.round(a.y),
    a.facing,
    a.state,
    a.station,
    a.moving ? 1 : 0,
    a.dir,
  ];
}

export function applyAnimatronicSnap(a, [x, y, facing, state, station, moving, dir]) {
  // Teleporte (turbo entrando do outro lado): não desliza pela tela
  if (a.tx === null || Math.hypot(x - a.x, y - a.y) > 160) {
    a.x = x;
    a.y = y;
  }
  a.tx = x;
  a.ty = y;
  a.facing = facing;
  a.state = state;
  a.station = station;
  a.moving = !!moving;
  a.dir = dir;
}

// Entre um pacote e outro, desliza até a última posição recebida
export function smoothAnimatronic(a, dt) {
  if (a.tx === null) return;
  if (a.type === "turbo" && a.state === "dash") {
    a.x += a.dir * TURBO_SPEED * dt;
    if ((a.tx - a.x) * a.dir < 0) a.x = a.tx + (a.x - a.tx) * 0.5;
  }
  const t = 1 - Math.exp(-dt * 16);
  a.x += (a.tx - a.x) * t;
  a.y += (a.ty - a.y) * t;
}

// ==================== DESENHO ====================
// Avisos no chão/estações (faixa do turbo, estação alvo da caixinha, onda do riff)
export function drawAnimatronicOverlay(a, stations) {
  if (a.type === "turbo" && a.state === "warn") {
    const blink = frameAt(7, 2) === 0;
    const top = snap(a.y - 28);
    // Fita de perigo nas bordas da faixa e setas correndo para onde ele vai
    [top, top + 52].forEach((y) => {
      box(0, y, KITCHEN_RIGHT, 4, blink ? RED : C.wine);
    });
    for (let i = 0; i < 9; i++) {
      const slide = (frameAt(12, 6) * 16 * a.dir + i * 96 + 960) % 864;
      const x = slide - 40;
      if (x > KITCHEN_RIGHT - 20) continue;
      drawText({
        text: a.dir > 0 ? "»" : "«",
        pos: k.vec2(x, a.y),
        scale: 2,
        color: blink ? RED : C.red,
        outline: true,
      });
    }
    drawText({
      text: ICON.warn,
      pos: k.vec2(a.dir > 0 ? 28 : KITCHEN_RIGHT - 28, a.y),
      scale: blink ? 3 : 2,
      outline: true,
    });
  }

  if (a.type === "caixinha" && a.station >= 0) {
    const station = stations[a.station];
    if (!station) return;
    const x = snap(station.pos.x) - STATION_SIZE / 2;
    const y = snap(station.pos.y) - STATION_SIZE / 2;
    if (a.state === "walk") {
      if (frameAt(5, 2) === 0) drawSpriteAt("station-frame", x - 4, y - 4, { frame: 1 });
    } else if (a.state === "block") {
      drawShade(x, y, STATION_SIZE, STATION_SIZE, 1);
      drawText({ text: ICON.lock, pos: station.pos.add(0, -10), scale: 2, outline: true });
    }
  }

  if (a.type === "riff") {
    // O sprite tem metade do tamanho da onda, então largura e altura dele são os raios
    const at = [snap(a.x) - WAVE.width, snap(a.y) - WAVE.height];
    if (a.state === "tune" && frameAt(8, 2) === 0) drawSpriteAt("riff-wave", ...at);
    if (a.state === "play") {
      drawSpriteAt("riff-wave", ...at, { frame: 1 + frameAt(8, WAVE.play) });
    }
  }
}

export function drawAnimatronic(a) {
  if (a.type === "taylor") drawTaylor(a);
  else if (a.type === "caixinha") drawCaixinha(a);
  else if (a.type === "turbo") drawTurbo(a);
  else if (a.type === "riff") drawRiff(a);
}

function drawTaylor(a) {
  drawShadow();
  drawCharacter("taylor", TAYLOR, walkFrame(a.moving, TAYLOR.idle, TAYLOR.walk), a.facing);
}

function drawCaixinha(a) {
  drawShadow();
  const frame =
    a.state === "block"
      ? CAIXINHA.walk + frameAt(8, CAIXINHA.block)
      : a.moving
        ? frameAt(12, CAIXINHA.walk)
        : 0;
  drawCharacter("caixinha", CAIXINHA, frame, a.facing);
}

function drawTurbo(a) {
  drawShadow();
  if (a.state === "dash") {
    // Rastro de velocidade
    [-14, 2, 14].forEach((y, i) => {
      const length = 28 + ((frameAt(20, 3) + i) % 3) * 12;
      const start = a.facing > 0 ? -46 - length : 46;
      box(start, y, length, 2, C.white);
    });
  }
  drawCharacter("turbo", TURBO, frameAt(a.state === "dash" ? 20 : 4, TURBO.dash), a.facing);
}

function drawRiff(a) {
  drawShadow();
  const playing = a.state === "play";
  const frame = playing
    ? RIFF.idle + RIFF.walk + frameAt(9, RIFF.play)
    : walkFrame(a.moving, RIFF.idle, RIFF.walk);
  drawCharacter("riff", RIFF, frame, a.facing);
  if (!playing) return;
  // Notas subindo da guitarra
  [0, 4].forEach((offset, i) => {
    const step = frameAt(6, 8, offset);
    drawText({
      text: ICON.note,
      pos: k.vec2(a.facing * (44 + i * 12), -28 - step * 6),
      outline: true,
    });
  });
}
