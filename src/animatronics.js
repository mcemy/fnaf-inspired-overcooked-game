import { k, C, PX, RED, drawText, snap, drawSpriteAt, frameAt } from "./engine.js";
import { KITCHEN_RIGHT, STATION_SIZE } from "./config.js";
import { ICON } from "./icons.js";
import { box, drawCharacter, drawShade, drawShadow, walkFrame } from "./draw.js";
import { TAYLOR, CAIXINHA, TURBO, RIFF, WAVE, GANCHO, SCARES, load } from "./sprites.js";
import { RABBIT_WALK, RABBIT_FROZEN, rabbitFrames, chairFrames, scaryRabbit } from "./rabbit-art.js";
import { dressed } from "./costumes.js";
import { cupcake } from "./nightmare-art.js";
import { activeTheme } from "./themes.js";
import { NIGHTMARE } from "./nightmare.js";

// ==================== ANIMATRÔNICOS (obstáculos) ====================
// Quem decide para onde eles vão e em quem esbarram é quem roda a partida
// (jogo solo ou host). Os outros jogadores só recebem posição e estado.
//
// taylor:    galinha que ronda a cozinha por um caminho sorteado; encostou, leva bicada.
//            Quanto mais pontos o time tem, mais ela anda perto de alguém e dá investidas
// caixinha:  para na frente de uma estação e bloqueia ela; encostou, leva um susto
// turbo:     avisa a faixa e atravessa a cozinha correndo; derruba a pizza da mão
// riff:      coelho que corta o caminho e toca guitarra; a onda de som barra a
//            passagem e tira pontos de quem encosta
// gancho:    raposa que só aparece no apagão e corre atrás de alguém no escuro
// coelho:    pelúcia numa cadeira. Reveza os apagões com o Gancho: no escuro anda um
//            pedaço na direção de alguém, e quando a luz volta está parado, mais perto.
//            Na terceira vez, pula em cima.

// Corredores da Taylor (na frente dos ingredientes, no meio e embaixo) e os vãos
// entre as estações de baixo, por onde ela troca de lado
const HALLS = [172, 245, 395, 440];
const GAPS = [142, 277, 412, 547, 677];
const ROW_Y = 310;
// Investida: mira por um instante e pula em linha reta
const LUNGE_RANGE = 240;
const LUNGE_SPEED = 520;
const LUNGE_LENGTH = 270;
const LUNGE_AIM = 0.75;
// No pesadelo, em 1 de cada 3 investidas quem pula é o cupcake da bandeja: vai reto e volta
const CUPCAKE_CHANCE = 1 / 3;
// Onde a bandeja fica, a partir dos pés da Taylor
const TRAY = { x: 14, y: -64 };
// Fredbear: segundos finais em que ele aparece, e a velocidade (as pessoas andam a 280)
const FREDBEAR_AT = 60;
const FREDBEAR_SPEED = 150;
// Medidas do desenho dele: as do src/nightmare-art.js, que só vale no pesadelo
const FREDBEAR = { width: 56, height: 68, originX: 28, originY: 55 };
load("nightmare-cupcake", cupcake());

// Um pouco mais rápido que o Freddy, mas faz curva aberta: dá para driblar
const HUNT_SPEED = 325;
const HUNT_TURN = 2.6;
const HUNT_TIME = 2.6;

// Faixas por onde o turbo passa (entre as fileiras de estações e embaixo)
const LANES = [172, 250, 395];
const TURBO_SPEED = 620;
const OFFSCREEN = 60;
// Corredores que o riff pode barrar (o do meio e o de baixo)
const RIFF_LANES = [210, 395];
const RIFF_SPEED = 190;
const RIFF_PLAY_TIME = 6.5;
// Tocando, ele vai se arrastando para perto de alguém, sem sair desta faixa
// (nas pontas sempre sobra um vão entre a onda e a parede)
const RIFF_CREEP = 38;
const RIFF_MIN_X = 140;
const RIFF_MAX_X = 645;
// Mais rápido que o Freddy, para ninguém atravessar a onda andando
const WAVE_PUSH = 520;

const rand = (min, max) => min + Math.random() * (max - min);
const mix = (a, b, amount) => a + (b - a) * amount;
const choose = (list) => list[Math.floor(Math.random() * list.length)];
const nearestIn = (list, value) =>
  list.reduce((best, x) => (Math.abs(x - value) < Math.abs(best - value) ? x : best));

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
        path: [],
        lungeIn: 5,
        left: 0,
        x: 725,
        y: 245,
        facing: -1,
      };
    case "caixinha":
      return { ...base, state: "rest", timer: 4, x: 700, y: 172, facing: -1, touching: new Set() };
    case "turbo":
      return { ...base, state: "wait", timer: rand(5, 8), x: -OFFSCREEN, y: LANES[0] };
    case "riff":
      return { ...base, state: "wait", timer: rand(4, 7), x: -OFFSCREEN, y: RIFF_LANES[0] };
    case "gancho":
      return { ...base, state: "hide", timer: 0.5, x: -OFFSCREEN, y: 245, prey: null };
    case "fredbear":
      return { ...base, state: "away", x: -OFFSCREEN, y: 300, black: !!spec.black, laugh: false };
    case "coelho":
      loadRabbit();
      // station guarda a pose (sentado ou parado em pé), que vai junto pela rede
      return { ...base, state: "sit", x: RABBIT_CHAIR.x, y: RABBIT_CHAIR.y, station: 0, steps: 0, prey: null, wasDark: false };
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

function nearestPlayer(a, world) {
  return world.players().reduce((best, p) => {
    const dist = Math.hypot(p.pos.x - a.x, p.pos.y - a.y);
    return !best || dist < best.dist ? { p, dist } : best;
  }, null);
}

// Próximo caminho da Taylor. Com mais braveza, é mais provável que termine perto
// de alguém. Para trocar de lado da fileira de baixo ela usa os vãos.
function planPath(a, world) {
  const prey = choose(world.players());
  let x = rand(60, 725);
  let y = choose(HALLS);
  if (prey && Math.random() < mix(0.3, 0.9, world.rage())) {
    const angle = rand(0, Math.PI * 2);
    x = Math.min(725, Math.max(60, prey.pos.x + Math.cos(angle) * 90));
    y = nearestIn(HALLS, prey.pos.y + Math.sin(angle) * 60);
  }
  const path = [[x, y]];
  // Depois de uma investida ela pode ter parado em cima das estações: volta ao corredor
  const hall = nearestIn(HALLS, a.y);
  if (hall < ROW_Y !== y < ROW_Y) {
    const gap = nearestIn(GAPS, Math.random() < 0.5 ? a.x : x);
    path.unshift([gap, hall], [gap, y]);
  }
  if (Math.abs(a.y - hall) > 30) path.unshift([a.x, hall]);
  return path;
}

function updateTaylor(a, dt, world) {
  a.lungeIn -= dt;
  a.timer -= dt;
  const rage = world.rage();

  if (a.state === "rest" || a.state === "love") {
    if (a.timer <= 0) a.state = "walk";
    return;
  }

  if (a.state === "aim") {
    // Acompanha a pessoa só no começo: depois trava a mira, e dá tempo de sair
    const near = nearestPlayer(a, world);
    if (near && a.timer > LUNGE_AIM * 0.5) {
      a.dir = Math.atan2(near.p.pos.y - a.y, near.p.pos.x - a.x);
      a.facing = Math.cos(a.dir) < 0 ? -1 : 1;
    }
    if (a.timer <= 0) {
      if (activeTheme() === NIGHTMARE && Math.random() < CUPCAKE_CHANCE) {
        a.state = "cupcake";
        a.cup = 0;
        a.cupBack = false;
      } else {
        a.state = "lunge";
        a.left = LUNGE_LENGTH;
      }
    }
    return;
  }

  if (a.state === "cupcake") {
    const step = LUNGE_SPEED * dt;
    a.cup += a.cupBack ? -step : step;
    const at = cupcakeFloor(a);
    // Volta no fim do caminho ou na parede
    if (!a.cupBack && (a.cup >= LUNGE_LENGTH || at.x < 30 || at.x > 755 || at.y < 100 || at.y > 470)) a.cupBack = true;
    if (a.cupBack && a.cup <= 0) {
      a.cup = 0;
      a.state = "rest";
      a.timer = 1;
      return;
    }
    world.players().forEach((p) => {
      if (p.hitCooldown <= 0 && p.pos.dist(at) < 26) world.hit(a, p);
    });
    return;
  }

  if (a.state === "lunge") {
    const step = LUNGE_SPEED * dt;
    a.x = Math.min(745, Math.max(40, a.x + Math.cos(a.dir) * step));
    a.y = Math.min(460, Math.max(110, a.y + Math.sin(a.dir) * step));
    a.left -= step;
    a.moving = true;
    if (a.left <= 0) {
      a.state = "rest";
      a.timer = 1;
    }
  } else {
    if (a.path.length === 0) a.path = planPath(a, world);
    const [x, y] = a.path[0];
    if (moveToward(a, x, y, a.speed, dt)) a.path.shift();

    const near = nearestPlayer(a, world);
    const ready = near && near.dist < LUNGE_RANGE && near.p.hitCooldown <= 0;
    if (a.lungeIn <= 0 && ready && Math.random() < mix(0.1, 0.8, rage) * dt) {
      a.state = "aim";
      a.timer = LUNGE_AIM;
      a.lungeIn = mix(9, 5, rage);
      a.path = [];
    }
  }

  world.players().forEach((p) => {
    if (a.state === "love" || p.hitCooldown > 0 || !touching(a, p, 26, 24)) return;
    const blocked = world.hit(a, p);
    // Foi para cima do dono do Pablin e se apaixonou no caminho
    if (a.state === "love") return;
    a.state = "rest";
    // Levou o troco do Khalid ou do Toddy: fica tonta um tempo
    a.timer = blocked ? 2 : 0.7;
    a.path = [];
  });
}

// Fredbear do pesadelo: chega no último minuto, com uma risada, no canto mais longe das
// pessoas. Só anda no escuro, atrás de quem está mais perto e mais devagar que ela.
// Quando a luz volta, congela onde está.
function updateFredbear(a, dt, world) {
  if (a.state === "away") {
    if (world.timeLeft() > FREDBEAR_AT) return;
    const players = world.players();
    const middle = players.reduce((sum, p) => sum + p.pos.x, 0) / Math.max(1, players.length);
    a.x = middle > KITCHEN_RIGHT / 2 ? 60 : KITCHEN_RIGHT - 60;
    a.y = 420;
    a.state = "still";
    a.laugh = true;
    return;
  }
  const near = nearestPlayer(a, world);
  if (world.lights() !== "dark" || !near) {
    a.state = "still";
    return;
  }
  a.state = "stalk";
  moveToward(a, near.p.pos.x, near.p.pos.y, FREDBEAR_SPEED, dt);
  world.players().forEach((p) => {
    if (p.hitCooldown <= 0 && touching(a, p, 30, 28)) world.hit(a, p);
  });
}

// Onde o cupcake voando está, no chão (a sombra dele)
const cupcakeFloor = (a) => k.vec2(a.x + Math.cos(a.dir) * a.cup, a.y + Math.sin(a.dir) * a.cup);

// A Taylor viu o Pablin (src/pets.js): fica parada, suspirando, sem bicar ninguém
export function fallInLove(a, seconds, facing) {
  a.state = "love";
  a.timer = seconds;
  a.facing = facing;
  a.path = [];
}

function updateGancho(a, dt, world) {
  a.timer -= dt;
  const dark = world.lights() === "dark";

  if (a.state === "hide") {
    // Apagão que é a vez do coelho: o Gancho fica escondido
    if (!dark || world.hunter() !== "gancho") {
      a.timer = 0.5;
      return;
    }
    if (a.timer > 0) return;
    // Entra pelo lado mais longe da presa
    a.prey = choose(world.players());
    if (!a.prey) return;
    a.facing = a.prey.pos.x > KITCHEN_RIGHT / 2 ? 1 : -1;
    a.x = a.facing > 0 ? -OFFSCREEN : KITCHEN_RIGHT + OFFSCREEN;
    a.y = Math.min(450, Math.max(120, a.prey.pos.y));
    a.state = "peek";
    a.timer = 0.7;
    return;
  }

  // A luz voltou: foge pela ponta mais perto
  if (!dark && a.state !== "flee") a.state = "flee";

  if (a.state === "peek") {
    moveToward(a, a.facing > 0 ? 30 : KITCHEN_RIGHT - 30, a.y, 220, dt);
    if (a.timer <= 0) {
      a.state = "hunt";
      a.timer = HUNT_TIME;
      a.dir = a.facing > 0 ? 0 : Math.PI;
    }
  } else if (a.state === "hunt") {
    const target = Math.atan2(a.prey.pos.y - a.y, a.prey.pos.x - a.x);
    const turn = Math.atan2(Math.sin(target - a.dir), Math.cos(target - a.dir));
    a.dir += Math.min(HUNT_TURN * dt, Math.max(-HUNT_TURN * dt, turn));
    a.x = Math.min(KITCHEN_RIGHT - 25, Math.max(25, a.x + Math.cos(a.dir) * HUNT_SPEED * dt));
    a.y = Math.min(460, Math.max(100, a.y + Math.sin(a.dir) * HUNT_SPEED * dt));
    a.facing = Math.cos(a.dir) < 0 ? -1 : 1;
    a.moving = true;
    if (a.timer <= 0) {
      a.state = "rest";
      a.timer = 0.9;
    }
  } else if (a.state === "rest" && a.timer <= 0) {
    a.prey = choose(world.players());
    if (!a.prey) return;
    a.state = "hunt";
    a.timer = HUNT_TIME;
    a.dir = Math.atan2(a.prey.pos.y - a.y, a.prey.pos.x - a.x);
  } else if (a.state === "flee") {
    const exit = a.x < KITCHEN_RIGHT / 2 ? -OFFSCREEN : KITCHEN_RIGHT + OFFSCREEN;
    if (moveToward(a, exit, a.y, 520, dt)) {
      a.state = "hide";
      a.timer = 0.5;
    }
    return;
  }

  world.players().forEach((p) => {
    if (p.hitCooldown > 0 || !touching(a, p, 30, 28)) return;
    world.hit(a, p);
    // Já deu o susto: só volta a caçar se o apagão for longo
    a.state = "rest";
    a.timer = 3;
  });
}

// world: { stations, animatronics, players(), hit(animatronic, player), lights(), rage() }
// hit devolve true se o golpe foi defendido (src/pets.js)
// rage vai de 0 a 1 e sobe com os pontos do time
export function updateAnimatronic(a, dt, world) {
  a.moving = false;

  if (a.type === "taylor") {
    updateTaylor(a, dt, world);
    return;
  }
  if (a.type === "gancho") {
    updateGancho(a, dt, world);
    return;
  }
  if (a.type === "fredbear") {
    updateFredbear(a, dt, world);
    return;
  }
  if (a.type === "coelho") {
    updateRabbit(a, dt, world);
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
    // O susto vale uma vez por esbarrão: só repete se a pessoa sair e voltar
    world.players().forEach((p) => {
      const inside = touching(a, p, 26, 26);
      if (inside && !a.touching.has(p.pid) && p.hitCooldown <= 0) world.hit(a, p);
      if (inside) a.touching.add(p.pid);
      else a.touching.delete(p.pid);
    });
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
      // Quase sempre para no corredor de alguém, do lado em que há mais cozinha
      const prey = Math.random() < 0.8 ? choose(world.players()) : null;
      const ahead = prey && prey.pos.x + rand(120, 220) * (prey.pos.x < KITCHEN_RIGHT / 2 ? 1 : -1);
      a.y = prey ? nearestIn(RIFF_LANES, prey.pos.y) : choose(RIFF_LANES);
      a.stopX = Math.min(RIFF_MAX_X, Math.max(RIFF_MIN_X, ahead ?? rand(RIFF_MIN_X, RIFF_MAX_X)));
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
    } else if (a.state === "play") {
      const near = nearestPlayer(a, world);
      if (near && Math.abs(near.p.pos.x - a.x) > 20) {
        const side = Math.sign(near.p.pos.x - a.x);
        a.x = Math.min(RIFF_MAX_X, Math.max(RIFF_MIN_X, a.x + side * RIFF_CREEP * dt));
        a.facing = side;
      }
    } else if (a.state === "leave") {
      const exit = a.dir > 0 ? KITCHEN_RIGHT + OFFSCREEN : -OFFSCREEN;
      if (moveToward(a, exit, a.y, RIFF_SPEED, dt)) {
        a.state = "wait";
        a.timer = rand(4, 7);
      }
    }
    if (a.state === "wait") return;
    world.players().forEach((p) => {
      // Quem encosta na onda já foi empurrado para a borda: a folga conta esse toque
      const wave = a.state === "play" && insideWave(a, p.pos, 5) > 0;
      if (p.shockCooldown > 0 || !(wave || touching(a, p, 28, 28))) return;
      // Um dos bichos defendeu: ele para de tocar e foge para o outro lado
      if (world.hit(a, p)) {
        a.state = "leave";
        a.dir = a.x < p.pos.x ? -1 : 1;
      }
    });
  }
}

// Quanto falta, na horizontal, para sair da onda do riff (0 ou menos: está fora)
function insideWave(a, pos, margin = 0) {
  const up = (pos.y - a.y) / (WAVE.height + margin);
  if (Math.abs(up) >= 1) return 0;
  return (WAVE.width + margin) * Math.sqrt(1 - up * up) - Math.abs(pos.x - a.x);
}

// Empurra para o lado quem está dentro da onda de um riff tocando. Cada aparelho
// cuida do próprio Freddy, então vale igual no solo e no online.
export function pushOutOfWaves(animatronics, pos, dt) {
  animatronics.forEach((a) => {
    if (a.type !== "riff" || a.state !== "play") return;
    const inside = insideWave(a, pos);
    if (inside > 0) pos.x += (pos.x < a.x ? -1 : 1) * Math.min(inside, WAVE_PUSH * dt);
  });
}

// Onde ficam os olhos de cada um (para brilharem no apagão)
// No pesadelo: onde ficam os olhos de cada um (sempre de frente) e a cor de cada um no escuro
const NIGHT_EYES = {
  taylor: [[-13, -61], [13, -61]],
  riff: [[-11, -59], [11, -59]],
  gancho: [[-13, -61]],
  turbo: [[-11, -67], [11, -67]],
  caixinha: [[-12, -16], [10, -16]],
  caixinhaOpen: [[-13, -67], [11, -67]],
  fredbear: [[-18, -74], [18, -74]],
};
const NIGHT_GLOW = { fredbear: "red", taylor: "red", riff: "pink", gancho: "yellow", turbo: "sky", caixinha: "white" };
// Os olhos do coelho são sempre brancos
export const eyeGlow = (a) => (a.type === "coelho" ? C.white : activeTheme() === NIGHTMARE ? C[NIGHT_GLOW[a.type]] : null);

export function eyePositions(a) {
  if (a.state === "away") return [];
  // Só aparecem enquanto ele anda no escuro
  if (a.type === "coelho") return RABBIT_HUNTING.has(a.state) ? [k.vec2(-8, -52), k.vec2(8, -52)] : [];
  if (activeTheme() === NIGHTMARE) {
    const open = a.type === "caixinha" && a.state === "block";
    return (NIGHT_EYES[open ? "caixinhaOpen" : a.type] ?? []).map(([x, y]) => k.vec2(x, y));
  }
  const f = a.facing;
  if (a.type === "taylor") return [k.vec2(f * 6, -30)];
  if (a.type === "turbo") return [k.vec2(f * -3, -37), k.vec2(f * 13, -37)];
  if (a.type === "caixinha") {
    const y = a.state === "block" ? -42 : -28;
    return [k.vec2(-8, y), k.vec2(8, y)];
  }
  if (a.type === "riff") return [k.vec2(f * -4, -42), k.vec2(f * 12, -42)];
  // Um olho só: o outro é o do tapa-olho
  if (a.type === "gancho") return [k.vec2(f * (a.moving ? 2 : -6), a.moving ? -44 : -48)];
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
    Math.round(a.dir * 100) / 100,
    Math.round(a.cup ?? 0),
  ];
}

export function applyAnimatronicSnap(a, [x, y, facing, state, station, moving, dir, cup = 0]) {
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
  a.cup = cup;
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
  if (a.type === "taylor" && a.state === "aim") {
    // Setas no chão, na direção do pulo
    for (let i = 0; i < 4; i++) {
      const reach = 54 + i * 52;
      if (frameAt(12, 4) < i) continue;
      const at = k.vec2(a.x + Math.cos(a.dir) * reach, a.y + Math.sin(a.dir) * reach);
      box(snap(at.x) - 6, snap(at.y) - 2, 12, 4, i % 2 ? RED : C.amber);
      box(snap(at.x) - 2, snap(at.y) - 6, 4, 12, i % 2 ? RED : C.amber);
    }
  }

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
  else if (a.type === "gancho") drawGancho(a);
  else if (a.type === "fredbear") drawFredbear(a);
  else if (a.type === "coelho") drawRabbit(a);
}

// O animatrônico, com o chapéu do tema em uso. Os do pesadelo nunca viram.
function drawActor(name, spec, frame, facing, offset) {
  const [sprite, size, front] = dressed(name, spec);
  drawCharacter(sprite, size, frame, front ? 1 : facing, offset);
}

function drawTaylor(a) {
  const aiming = a.state === "aim";
  drawShadow();
  if (a.state === "cupcake") {
    // Parada, com a bandeja vazia, e o cupcake voando com a sombra embaixo
    drawActor("taylor", TAYLOR, 6 + frameAt(4, 2), a.facing);
    const dx = snap(Math.cos(a.dir) * a.cup);
    const dy = snap(Math.sin(a.dir) * a.cup);
    if (a.cup > 30) drawShadow(dx, dy + 23);
    drawSpriteAt("nightmare-cupcake", TRAY.x + dx, TRAY.y + dy + frameAt(10, 2) * PX);
    return;
  }
  const frame = aiming ? frameAt(14, 2) : walkFrame(a.moving, TAYLOR.idle, TAYLOR.walk);
  // Mirando ela treme no lugar
  drawActor("taylor", TAYLOR, frame, a.facing, { x: aiming ? frameAt(20, 2) * PX * 2 - PX : 0 });
  if (aiming) {
    drawText({ text: ICON.anger, pos: k.vec2(0, -66 - frameAt(8, 2) * 4), scale: 2, outline: true });
  } else if (a.state === "rest") {
    drawText({ text: ICON.stun, pos: k.vec2(frameAt(6, 2) ? -16 : 16, -60), outline: true });
  } else if (a.state === "love") {
    drawText({ text: ICON.heart, pos: k.vec2(0, -66 - frameAt(4, 2) * 4), scale: 2, outline: true });
    drawText({ text: ICON.heart, pos: k.vec2(frameAt(3, 2) ? -28 : 28, -46), outline: true });
  }
}

function drawFredbear(a) {
  if (a.state === "away") return;
  drawShadow();
  drawActor(a.black ? "black" : "fredbear", FREDBEAR, walkFrame(a.moving, 2, 4), a.facing);
}

function drawGancho(a) {
  drawShadow();
  drawActor("gancho", GANCHO, walkFrame(a.moving, GANCHO.idle, GANCHO.walk), a.facing);
}

function drawCaixinha(a) {
  drawShadow();
  const frame =
    a.state === "block"
      ? CAIXINHA.walk + frameAt(8, CAIXINHA.block)
      : a.moving
        ? frameAt(12, CAIXINHA.walk)
        : 0;
  drawActor("caixinha", CAIXINHA, frame, a.facing);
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
  drawActor("turbo", TURBO, frameAt(a.state === "dash" ? 20 : 4, TURBO.dash), a.facing);
}

function drawRiff(a) {
  drawShadow();
  const playing = a.state === "play";
  const frame = playing
    ? RIFF.idle + RIFF.walk + frameAt(9, RIFF.play)
    : walkFrame(a.moving, RIFF.idle, RIFF.walk);
  drawActor("riff", RIFF, frame, a.facing);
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

// ==================== COELHO NA CADEIRA ====================
// Só a partir deste nível (e no pesadelo), e só onde tem apagão
export const RABBIT_FROM = 10;
// Onde fica a cadeira: no canto de baixo, à direita, longe da porta dos funcionários
// (a posição é a do meio dele)
export const RABBIT_CHAIR = { x: 712, y: 468 };
const RABBIT_CREEP = 95;
const RABBIT_POUNCE = 190;
// Quanto do caminho até a pessoa ele anda no 1º e no 2º apagão; no 3º, pula em cima
const RABBIT_REACH = [0.45, 0.6];
const RABBIT_HUNTING = new Set(["creep", "lurk", "pounce"]);
// Do meio dele até o pé: igual aos outros (a sombra fica 23 abaixo)
const RABBIT_FOOT = 26;

let rabbitLoaded = false;
function loadRabbit() {
  if (rabbitLoaded) return;
  rabbitLoaded = true;
  load("coelho", rabbitFrames());
  load("coelho-chair", chairFrames());
  load("coelho-scare", (SCARES.coelho = scaryRabbit()));
}

function updateRabbit(a, dt, world) {
  const dark = world.lights() === "dark";
  const fresh = dark && !a.wasDark;
  a.wasDark = dark;
  const mine = world.hunter() === "coelho";
  // Apagão do Gancho: na cadeira, ele só troca de pose
  if (fresh && a.state === "sit" && !mine) a.station = (a.station + 1 + Math.floor(Math.random() * 2)) % 3;
  if (!dark || !mine) {
    // A luz voltou: congela onde estiver, numa pose sorteada
    if (RABBIT_HUNTING.has(a.state)) {
      a.state = "pose";
      a.station = choose(RABBIT_FROZEN);
    }
    return;
  }
  if (fresh && (a.state === "sit" || a.state === "pose")) {
    const near = nearestPlayer(a, world);
    if (!near) return;
    a.steps++;
    a.prey = near.p.pid;
    if (a.steps >= 3) {
      a.state = "pounce";
    } else {
      const f = RABBIT_REACH[a.steps - 1];
      a.gx = Math.min(KITCHEN_RIGHT - 40, Math.max(40, a.x + (near.p.pos.x - a.x) * f));
      a.gy = Math.min(RABBIT_CHAIR.y, Math.max(120, a.y + (near.p.pos.y - a.y) * f));
      a.state = "creep";
    }
  }
  if (a.state === "creep") {
    a.moving = true;
    if (moveToward(a, a.gx, a.gy, RABBIT_CREEP, dt)) a.state = "lurk";
  } else if (a.state === "pounce") {
    const prey = world.players().find((p) => p.pid === a.prey) ?? nearestPlayer(a, world)?.p;
    if (!prey) return;
    a.moving = true;
    moveToward(a, prey.pos.x, prey.pos.y, RABBIT_POUNCE, dt);
    const caught = world.players().find((p) => p.hitCooldown <= 0 && touching(a, p, 26, 26));
    if (caught) {
      world.hit(a, caught);
      // Depois do susto, volta para a cadeira e começa tudo de novo
      Object.assign(a, { state: "sit", x: RABBIT_CHAIR.x, y: RABBIT_CHAIR.y, station: 0, steps: 0, prey: null, moving: false });
    }
  }
}

function drawRabbit(a) {
  if (a.state === "sit") return;
  const frame = RABBIT_HUNTING.has(a.state) ? (a.moving ? RABBIT_WALK[frameAt(a.state === "pounce" ? 12 : 7, 2)] : RABBIT_WALK[0]) : a.station;
  drawShadow();
  drawSpriteAt("coelho", -23 * PX, RABBIT_FOOT - 56 * PX, { frame });
}

// A cadeira fica sempre no lugar: vazia, ou com ele sentado
export function drawRabbitChair(a) {
  drawSpriteAt("coelho-chair", -23 * PX, RABBIT_FOOT - 62 * PX, { frame: a.state === "sit" ? 1 + a.station : 0 });
}
