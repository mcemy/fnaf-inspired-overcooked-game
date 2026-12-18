import { k, BLACK, RED, YELLOW, GREEN, PURPLE, WHITE } from "./engine.js";
import { KITCHEN_RIGHT, STATION_SIZE } from "./config.js";

// ==================== ANIMATRÔNICOS (obstáculos) ====================
// Quem decide para onde eles vão e em quem esbarram é quem roda a partida
// (jogo solo ou host). Os outros jogadores só recebem posição e estado.
//
// taylor:    galinha que patrulha os corredores; encostou, leva bicada e fica parado
// caixinha:  para na frente de uma estação e bloqueia ela por uns segundos
// turbo:     avisa a faixa e atravessa a cozinha correndo; derruba a pizza da mão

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
  }
}

// Onde ficam os olhos de cada um (para brilharem no apagão)
export function eyePositions(a) {
  const f = a.facing;
  if (a.type === "taylor") return [k.vec2(f * 6.5, -20)];
  if (a.type === "turbo") return [k.vec2(f * 14, -12)];
  if (a.type === "caixinha") {
    const y = a.state === "block" ? -26 : -17;
    return [k.vec2(-3.5, y), k.vec2(3.5, y)];
  }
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
  if (a.type === "taylor") drawTaylor(a);
  else if (a.type === "caixinha") drawCaixinha(a);
  else if (a.type === "turbo") drawTurbo(a);
}

// Taylor, a galinha animatrônica da cozinha: amarela, crista vermelha, fantasia gasta,
// olhos fundos e um prato com pizza na asa. Bico abre e fecha enquanto anda; de
// vez em quando o brilho dos olhos fica vermelho.
function drawTaylor(a) {
  const t = k.time();
  const f = a.facing;
  const step = a.moving ? Math.sin(t * 10) : 0;
  const bob = a.moving ? -Math.abs(step) * 1.5 : 0;
  const flap = a.moving ? Math.sin(t * 14) * 1.5 : 0;
  const feathers = k.rgb(248, 206, 64);
  const tips = k.rgb(206, 152, 36);
  const chest = k.rgb(255, 234, 150);
  const line = k.rgb(92, 62, 18);
  const red = k.rgb(226, 44, 44);
  const orange = k.rgb(242, 128, 28);
  const metal = k.rgb(150, 158, 168);
  const dark = k.rgb(16, 12, 20);
  const edge = { width: 1.5, color: line };
  const creepy = a.scary || t % 5 > 4.4;

  k.drawEllipse({
    pos: k.vec2(0, 23),
    radiusX: 16,
    radiusY: 5,
    color: BLACK,
    opacity: 0.35,
  });

  // Pernas laranja com joelho de metal, uma de cada vez quando anda
  [-6, 6].forEach((x, i) => {
    const lift = Math.max(0, i === 0 ? step : -step) * 3;
    k.drawLine({
      p1: k.vec2(x, 12 + bob),
      p2: k.vec2(x, 20 - lift),
      width: 3,
      color: orange,
    });
    [-3, 0, 3].forEach((dx) => {
      k.drawLine({
        p1: k.vec2(x, 20 - lift),
        p2: k.vec2(x + dx + f * 1.5, 22.5 - lift),
        width: 1.5,
        color: orange,
      });
    });
    k.drawCircle({ pos: k.vec2(x, 15 + bob), radius: 1.7, color: metal });
  });

  // Penas do rabo
  [
    [-8, -10],
    [-4, -12],
  ].forEach(([dy, reach]) => {
    k.drawTriangle({
      p1: k.vec2(-f * 10, dy + 6 + bob),
      p2: k.vec2(-f * (10 - reach), dy + bob),
      p3: k.vec2(-f * 12, dy + 12 + bob),
      color: tips,
      outline: edge,
    });
  });

  // Corpo gordinho, barriga e o rasgo na fantasia mostrando o metal
  k.drawEllipse({
    pos: k.vec2(0, 4 + bob),
    radiusX: 14,
    radiusY: 13,
    color: feathers,
    outline: edge,
  });
  k.drawEllipse({
    pos: k.vec2(f * 4, 6 + bob),
    radiusX: 7,
    radiusY: 7,
    color: chest,
  });
  // Pelúcia gasta: umas penas mais escuras
  [
    [-3, -2],
    [-8, 9],
    [3, 13],
  ].forEach(([x, y]) => {
    k.drawEllipse({
      pos: k.vec2(f * x, y + bob),
      radiusX: 2.6,
      radiusY: 1.6,
      color: tips,
    });
  });
  k.drawRect({
    pos: k.vec2(-f * 7, 3 + bob),
    width: 6,
    height: 5,
    radius: 1,
    anchor: "center",
    color: metal,
    outline: { width: 1, color: dark },
  });
  [-1.8, 1.8].forEach((x) => {
    k.drawCircle({ pos: k.vec2(-f * 7 + x, 3 + bob), radius: 0.8, color: dark });
  });

  // Prato com uma fatia de pizza em pé
  const plate = k.vec2(f * 20, -1 + bob + flap * 0.5);
  k.drawLine({
    p1: k.vec2(f * 10, 7 + bob),
    p2: plate.add(-f * 3, 2),
    width: 3,
    color: tips,
  });
  k.drawTriangle({
    p1: plate.add(-6, -1),
    p2: plate.add(6, -1),
    p3: plate.add(f * 1, -12),
    color: k.rgb(250, 196, 92),
  });
  k.drawRect({
    pos: plate.add(0, -1.8),
    width: 12,
    height: 2.4,
    anchor: "center",
    color: k.rgb(196, 128, 52),
  });
  [
    [-2, -5],
    [1.5, -7.5],
    [2.5, -4],
  ].forEach(([x, y]) => {
    k.drawCircle({ pos: plate.add(x, y), radius: 1.2, color: red });
  });
  k.drawEllipse({
    pos: plate,
    radiusX: 9,
    radiusY: 2.6,
    color: k.rgb(172, 174, 182),
    outline: { width: 1, color: line },
  });
  k.drawEllipse({
    pos: k.vec2(f * 9, 4 + bob + flap * 0.4),
    radiusX: 5,
    radiusY: 8,
    color: tips,
    outline: edge,
  });

  // Crista, cabeça e olho
  const hx = f * 3;
  const hy = -18 + bob;
  [-4, 0, 4].forEach((x, i) => {
    k.drawCircle({
      pos: k.vec2(hx + x - f, hy - 10 - (i === 1 ? 1.5 : 0)),
      radius: 3.4,
      color: red,
      outline: { width: 1, color: line },
    });
  });
  k.drawCircle({
    pos: k.vec2(hx, hy),
    radius: 10.5,
    color: feathers,
    outline: edge,
  });

  const ex = hx + f * 3.5;
  const ey = hy - 2;
  // Olho fundo: buraco preto com um pontinho de brilho (vermelho no susto)
  k.drawEllipse({ pos: k.vec2(ex, ey), radiusX: 3.6, radiusY: 3.2, color: dark });
  if (creepy) {
    k.drawCircle({ pos: k.vec2(ex, ey), radius: 5, color: RED, opacity: 0.3 });
  }
  k.drawCircle({
    pos: k.vec2(ex + f * 0.6, ey),
    radius: creepy ? 1.3 : 0.9,
    color: creepy ? RED : WHITE,
  });

  // Bico (abre e fecha andando) e barbela
  const bx = hx + f * 8.5;
  const by = hy + 2;
  const open = a.scary ? 5 : a.moving && Math.sin(t * 6) > 0 ? 2 : 0.4;
  k.drawTriangle({
    p1: k.vec2(bx, by + 0.8 + open),
    p2: k.vec2(bx, by + 3.2 + open),
    p3: k.vec2(bx + f * 6, by + 0.8 + open),
    color: k.rgb(228, 118, 28),
  });
  k.drawTriangle({
    p1: k.vec2(bx, by - 3.5),
    p2: k.vec2(bx, by + 0.6),
    p3: k.vec2(bx + f * 8, by + 0.6),
    color: orange,
  });
  k.drawEllipse({
    pos: k.vec2(bx - f * 1, by + 6 + open * 0.5),
    radiusX: 2.2,
    radiusY: 3.2,
    color: red,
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
