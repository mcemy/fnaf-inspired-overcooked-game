import { k, BLACK, RED, YELLOW, GREEN, PURPLE, WHITE } from "./engine.js";
import { KITCHEN_RIGHT, STATION_SIZE } from "./config.js";

// ==================== ANIMATRÔNICOS (obstáculos) ====================
// Quem decide para onde eles vão e em quem esbarram é quem roda a partida
// (jogo solo ou host). Os outros jogadores só recebem posição e estado.
//
// faxineiro: patrulha os corredores; encostou, leva choque e fica parado
// caixinha:  para na frente de uma estação e bloqueia ela por uns segundos
// turbo:     avisa a faixa e atravessa a cozinha correndo; derruba a pizza da mão

// Retângulo que o faxineiro percorre: corredor do meio e corredor de baixo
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

const rand = (min, max) => min + Math.random() * (max - min);

export function createAnimatronic(spec) {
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
    case "faxineiro":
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

  if (a.type === "faxineiro") {
    // Pausa curta depois de dar choque em alguém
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
      const options = world.stations.filter(
        (s) => s.stationType !== "oven" && s.index !== a.station,
      );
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
  }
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
// Avisos no chão/estações (faixa do turbo, estação alvo da caixinha)
export function drawAnimatronicOverlay(a, stations) {
  const t = k.time();

  if (a.type === "turbo" && a.state === "warn") {
    const blink = Math.sin(t * 22) > 0;
    k.drawRect({
      pos: k.vec2(0, a.y - 28),
      width: KITCHEN_RIGHT,
      height: 56,
      color: RED,
      opacity: blink ? 0.28 : 0.12,
    });
    const arrow = a.dir > 0 ? "»" : "«";
    for (let x = 60; x < KITCHEN_RIGHT; x += 120) {
      k.drawText({
        text: arrow,
        pos: k.vec2(x, a.y),
        size: 30,
        anchor: "center",
        color: RED,
        opacity: blink ? 0.9 : 0.4,
      });
    }
    k.drawText({
      text: "⚠️",
      pos: k.vec2(a.dir > 0 ? 24 : KITCHEN_RIGHT - 24, a.y),
      size: 26,
      anchor: "center",
    });
  }

  if (a.type === "caixinha" && a.station >= 0) {
    const station = stations[a.station];
    if (!station) return;
    if (a.state === "walk") {
      k.drawRect({
        pos: station.pos,
        width: STATION_SIZE + 12,
        height: STATION_SIZE + 12,
        radius: 12,
        anchor: "center",
        fill: false,
        // Com fill: false, a opacidade vale para o contorno
        opacity: Math.sin(t * 10) > 0 ? 0.9 : 0.3,
        outline: { width: 3, color: PURPLE },
      });
    } else if (a.state === "block") {
      k.drawRect({
        pos: station.pos,
        width: STATION_SIZE,
        height: STATION_SIZE,
        radius: 10,
        anchor: "center",
        color: BLACK,
        opacity: 0.55,
      });
      k.drawText({
        text: "🔒",
        pos: station.pos.add(0, -8),
        size: 30,
        anchor: "center",
      });
    }
  }
}

export function drawAnimatronic(a) {
  if (a.type === "faxineiro") drawFaxineiro(a);
  else if (a.type === "caixinha") drawCaixinha(a);
  else if (a.type === "turbo") drawTurbo(a);
}

// Robô zelador de um olho só, com esfregão
function drawFaxineiro(a) {
  const t = k.time();
  const f = a.facing;
  const bob = a.moving ? -Math.abs(Math.sin(t * 10)) * 1.5 : 0;
  const steel = k.rgb(104, 118, 132);
  const dark = k.rgb(52, 60, 70);
  const light = k.rgb(150, 164, 178);
  const edge = { width: 1.5, color: dark };

  k.drawEllipse({
    pos: k.vec2(0, 23),
    radiusX: 17,
    radiusY: 5,
    color: BLACK,
    opacity: 0.35,
  });

  // Rodinhas e corpo
  [-8, 8].forEach((x) => {
    k.drawCircle({ pos: k.vec2(x, 19), radius: 4, color: dark });
  });
  k.drawRect({
    pos: k.vec2(0, 5 + bob),
    width: 26,
    height: 24,
    radius: 4,
    anchor: "center",
    color: steel,
    outline: edge,
  });
  k.drawRect({
    pos: k.vec2(0, 7 + bob),
    width: 16,
    height: 9,
    radius: 2,
    anchor: "center",
    color: dark,
  });
  [GREEN, YELLOW, RED].forEach((color, i) => {
    k.drawCircle({
      pos: k.vec2(-4.5 + i * 4.5, 7 + bob),
      radius: 1.6,
      color,
      opacity: Math.sin(t * 6 + i * 2) > 0 ? 1 : 0.3,
    });
  });

  // Braço e esfregão
  const handX = f * 16;
  k.drawLine({
    p1: k.vec2(f * 12, 1 + bob),
    p2: k.vec2(handX, 6 + bob),
    width: 3,
    color: dark,
  });
  k.drawLine({
    p1: k.vec2(handX - f * 2, -8 + bob),
    p2: k.vec2(handX + f * 4, 20),
    width: 2.5,
    color: k.rgb(150, 100, 50),
  });
  for (let i = -3; i <= 3; i++) {
    k.drawLine({
      p1: k.vec2(handX + f * 4, 19),
      p2: k.vec2(handX + f * 4 + i * 2.2 + Math.sin(t * 12 + i), 26),
      width: 1.5,
      color: k.rgb(220, 220, 210),
    });
  }

  // Pescoço, cabeça e o olho vermelho
  k.drawRect({
    pos: k.vec2(0, -9 + bob),
    width: 6,
    height: 5,
    anchor: "center",
    color: dark,
  });
  k.drawRect({
    pos: k.vec2(0, -19 + bob),
    width: 26,
    height: 18,
    radius: 6,
    anchor: "center",
    color: light,
    outline: edge,
  });
  const eyeX = f * 3;
  k.drawCircle({
    pos: k.vec2(eyeX, -19 + bob),
    radius: 10,
    color: RED,
    opacity: 0.16 + Math.sin(t * 5) * 0.08,
  });
  k.drawCircle({ pos: k.vec2(eyeX, -19 + bob), radius: 5.5, color: k.rgb(20, 16, 24) });
  k.drawCircle({ pos: k.vec2(eyeX + f, -19 + bob), radius: 2.4, color: RED });

  // Antena
  k.drawLine({
    p1: k.vec2(0, -28 + bob),
    p2: k.vec2(0, -36 + bob),
    width: 2,
    color: dark,
  });
  k.drawCircle({
    pos: k.vec2(0, -37 + bob),
    radius: 2.6,
    color: Math.sin(t * 8) > 0 ? RED : k.rgb(120, 30, 30),
  });
}

// Caixa-surpresa de mola com um bobo da corte dentro
function drawCaixinha(a) {
  const t = k.time();
  const f = a.facing;
  const blocking = a.state === "block";
  const hop = a.moving ? -Math.abs(Math.sin(t * 9)) * 6 : 0;
  const purple = k.rgb(118, 58, 160);
  const stripe = k.rgb(250, 200, 60);
  const dark = k.rgb(58, 26, 80);

  k.drawEllipse({
    pos: k.vec2(0, 23),
    radiusX: 17 + hop * 0.6,
    radiusY: 5,
    color: BLACK,
    opacity: 0.35,
  });

  // Caixa listrada
  const boxY = 11 + hop;
  k.drawRect({
    pos: k.vec2(0, boxY),
    width: 32,
    height: 24,
    radius: 3,
    anchor: "center",
    color: purple,
    outline: { width: 2, color: dark },
  });
  [-8, 8].forEach((x) => {
    k.drawRect({
      pos: k.vec2(x, boxY),
      width: 5,
      height: 22,
      anchor: "center",
      color: stripe,
    });
  });

  // Manivela girando (rápido quando está bloqueando)
  const crankX = -f * 18;
  const angle = t * (blocking ? 7 : 2);
  const handle = k.vec2(crankX + Math.cos(angle) * 6, boxY + Math.sin(angle) * 6);
  k.drawLine({
    p1: k.vec2(crankX, boxY),
    p2: handle,
    width: 2,
    color: k.rgb(200, 200, 210),
  });
  k.drawCircle({ pos: handle, radius: 2.2, color: RED });

  // Mola
  const top = boxY - 12;
  const springHeight = blocking ? 14 + Math.sin(t * 7) * 4 : 5;
  const coils = 6;
  const pts = [];
  for (let i = 0; i <= coils; i++) {
    pts.push(k.vec2(i % 2 === 0 ? -4 : 4, top - (springHeight * i) / coils));
  }
  k.drawLines({ pts, width: 2, color: k.rgb(190, 190, 200) });

  // Cabeça e chapéu de bobo
  const headY = top - springHeight - 9;
  k.drawCircle({
    pos: k.vec2(0, headY),
    radius: 9.5,
    color: k.rgb(250, 226, 160),
    outline: { width: 1.5, color: dark },
  });
  const eyeColor = blocking ? RED : k.rgb(20, 16, 24);
  [-3.5, 3.5].forEach((x) => {
    if (blocking) {
      k.drawCircle({
        pos: k.vec2(x, headY - 1.5),
        radius: 3.2,
        color: RED,
        opacity: 0.3,
      });
    }
    k.drawCircle({ pos: k.vec2(x, headY - 1.5), radius: 1.8, color: eyeColor });
  });
  [-6.5, 6.5].forEach((x) => {
    k.drawCircle({
      pos: k.vec2(x, headY + 2),
      radius: 1.8,
      color: k.rgb(240, 110, 110),
      opacity: 0.7,
    });
  });
  k.drawEllipse({
    pos: k.vec2(0, headY + 4),
    radiusX: 4.5,
    radiusY: 2.2,
    color: k.rgb(40, 16, 24),
  });

  const hatBase = headY - 6;
  k.drawTriangle({
    p1: k.vec2(-9, hatBase),
    p2: k.vec2(0, hatBase - 2),
    p3: k.vec2(-14, hatBase - 12),
    color: RED,
  });
  k.drawTriangle({
    p1: k.vec2(9, hatBase),
    p2: k.vec2(0, hatBase - 2),
    p3: k.vec2(14, hatBase - 12),
    color: k.rgb(40, 170, 160),
  });
  [-14, 14].forEach((x) => {
    k.drawCircle({ pos: k.vec2(x, hatBase - 12), radius: 2.5, color: stripe });
  });
}

// Rato robô de skate
function drawTurbo(a) {
  const t = k.time();
  const f = a.facing;
  const dashing = a.state === "dash";
  const fur = k.rgb(128, 118, 126);
  const dark = k.rgb(66, 58, 68);
  const pink = k.rgb(240, 150, 170);
  const belly = k.rgb(182, 172, 176);
  const bob = dashing ? Math.sin(t * 40) * 0.8 : 0;

  k.drawEllipse({
    pos: k.vec2(0, 23),
    radiusX: 18,
    radiusY: 5,
    color: BLACK,
    opacity: 0.35,
  });

  // Linhas de velocidade
  if (dashing) {
    [-6, 3, 12].forEach((y, i) => {
      k.drawLine({
        p1: k.vec2(-f * 22, y),
        p2: k.vec2(-f * (44 + i * 8), y),
        width: 2,
        color: WHITE,
        opacity: 0.6,
      });
    });
  }

  // Skate
  k.drawRect({
    pos: k.vec2(0, 16),
    width: 34,
    height: 4,
    radius: 2,
    anchor: "center",
    color: k.rgb(200, 60, 40),
  });
  [-11, 11].forEach((x) => {
    k.drawCircle({ pos: k.vec2(x, 20), radius: 3, color: k.rgb(30, 30, 30) });
  });

  // Rabo
  const wave = Math.sin(t * (dashing ? 20 : 4)) * 2;
  k.drawLines({
    pts: [
      k.vec2(-f * 13, 8 + bob),
      k.vec2(-f * 23, 4 + wave),
      k.vec2(-f * 29, -4),
      k.vec2(-f * 26, -12 + wave),
    ],
    width: 2.5,
    color: pink,
  });

  // Corpo
  k.drawEllipse({
    pos: k.vec2(0, 4 + bob),
    radiusX: 15,
    radiusY: 11,
    color: fur,
    outline: { width: 1.5, color: dark },
  });
  k.drawEllipse({
    pos: k.vec2(f * 3, 7 + bob),
    radiusX: 8,
    radiusY: 6,
    color: belly,
  });

  // Cabeça, orelhas e focinho
  const hx = f * 11;
  const hy = -10 + bob;
  [
    [hx - f * 6, hy - 9],
    [hx + f * 4, hy - 10],
  ].forEach(([x, y]) => {
    k.drawCircle({
      pos: k.vec2(x, y),
      radius: 6,
      color: fur,
      outline: { width: 1.5, color: dark },
    });
    k.drawCircle({ pos: k.vec2(x, y), radius: 3, color: pink });
  });
  k.drawCircle({
    pos: k.vec2(hx, hy),
    radius: 9,
    color: fur,
    outline: { width: 1.5, color: dark },
  });
  k.drawEllipse({
    pos: k.vec2(hx + f * 8, hy + 2),
    radiusX: 6,
    radiusY: 4,
    color: fur,
  });
  k.drawCircle({ pos: k.vec2(hx + f * 13, hy + 1), radius: 2.2, color: pink });
  k.drawCircle({
    pos: k.vec2(hx + f * 3, hy - 2),
    radius: 4,
    color: RED,
    opacity: 0.25,
  });
  k.drawCircle({ pos: k.vec2(hx + f * 3, hy - 2), radius: 2.2, color: RED });

  // Bandana
  k.drawTriangle({
    p1: k.vec2(hx - f * 8, hy + 7),
    p2: k.vec2(hx + f * 4, hy + 8),
    p3: k.vec2(hx - f * 4, hy + 14),
    color: k.rgb(230, 60, 60),
  });
}
