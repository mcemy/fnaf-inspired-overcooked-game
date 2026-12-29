import { Pix } from "./pixel.js";
import { load, range, ACTORS, HATLESS_TURBO, SCARES, freddyFace, freddyScare } from "./sprites.js";
import { activeTheme } from "./themes.js";
import { NIGHTMARE } from "./nightmare.js";
import { NIGHT, BOSS, BLACK, NIGHTMARES, fredbear, balloon } from "./nightmare-art.js";

// ==================== FIGURINOS ====================
// Com um tema comprado na loja, os animatrônicos entram na festa: cada tema tem
// um chapéu, costurado em todos os quadros de cada um.
const hat = (art) => Pix.from(art).outlined("k", 1);

const SANTA = hat(`
  .....tttt...........
  ...tttttttt.........
  ..trrtttttttt.......
  .trrrttttttttt......
  .rr.rtttttttttt.....
  www.ttttttttttttt...
  www.ttttttttttttt...
  .w.wwwwwwwwwwwwwww..
  ..lwwwwwwwwwwwwwwww.
  ..llwwwwwwwwwwwwwww.`);

const WITCH = hat(`
  .....vvv............
  ....vvvvvv..........
  ......vvvvv.........
  .......vvvvv........
  ......pvvvvvv.......
  ......pvvvvvv.......
  .....ppvvvvvvv......
  .....ooooyyooo......
  .....ooooyyooo......
  ..pppvvvvvvvvvvpp...
  pppppppvvvvvvvvpppp.`);

const PARTY = hat(`
  .....ww.....
  ....wwww....
  .....ww.....
  .....yy.....
  ....ayyy....
  ....rttt....
  ...rrtttt...
  ...aayyyy...
  ..aaayyyyy..
  ..NBBBYYYY..
  .NNBBBBYYYY.
  .aaayyyyyyy.`);

const STRAW = hat(`
  .......SSSSSSSS.......
  ......TSSScSSSSS......
  ......TSSSSSSScS......
  ......rrtttttttt......
  ......rrtttttttt......
  ..TTSSSSSSSSSSSSSSSS..
  TTTSScSSSScSSSSScSSSSS
  ..TTTTTTTTTTTTTTTTTT..`);

const EARS = hat(`
  ..ww......ww..
  .wwww....wwww.
  .wRRw....wRRw.
  .wRRw....wRRw.
  .wRRw....wRRw.
  .wRRw....wRRw.
  ..wRw....wRw..
  ..www....www..
  ..RRRRRRRRRR..`);

// Para o Riff, que já nasceu com orelhas
const FLOWERS = hat(`
  ..w....y....R..
  .wRw..yoy..RyR.
  ..w.G..y.G..R..
  gGggGggGggGggGg
  .gg.ggg.ggg.gg.`);

const HATS = {
  halloween: () => WITCH,
  christmas: () => SANTA,
  newyear: () => PARTY,
  june: () => STRAW,
  easter: (actor) => (actor === "riff" ? FLOWERS : EARS),
};

// No pesadelo não tem festa: cada um aparece do jeito que o Freddy dourado lembra dele.
// Para cada quadro de hoje, o quadro do nightmare (0-1 parado, 2-5 andando).
const NIGHT_FRAMES = {
  // Os dois últimos: parada, com a bandeja vazia enquanto o cupcake voa
  taylor: () => [0, 1, 2, 3, 4, 5].map((f) => NIGHTMARES.taylor(f)).concat([0, 1].map((f) => NIGHTMARES.taylor(f, false))),
  gancho: () => [0, 1, 2, 3, 4, 5].map((f) => NIGHTMARES.gancho(f)),
  // Parado e andando, depois tocando
  riff: () => [0, 1, 2, 3, 4, 5].map((f) => NIGHTMARES.riff(f)).concat([0, 1, 2, 3].map((f) => NIGHTMARES.riff(f, true))),
  // Andando fechada, depois aberta, bloqueando o balcão
  caixinha: () => [2, 3, 4, 5].map((f) => NIGHTMARES.caixinha(f, true)).concat([0, 1, 0, 1].map((f) => NIGHTMARES.caixinha(f))),
  // O chefe, maior que os outros, e a versão preta dele
  fredbear: () => [0, 1, 2, 3, 4, 5].map((f) => fredbear(f)),
  black: () => [0, 1, 2, 3, 4, 5].map((f) => fredbear(f, BLACK)),
  // No skate, segurando o balão que morde
  turbo: () =>
    [0, 1].map((f) => NIGHTMARES.turbo(f).stamp(balloon(), 37, 2 + f).line(45, 31 + f, 36, 39, "l")),
};

// Onde a aba do chapéu encosta na cabeça, em cada quadro: [x, y]
const step = (frame) => -((frame - 2) % 2);
const HEADS = {
  taylor: (f) => [17, 8 + (f < 2 ? 0 : step(f))],
  caixinha: (f) => [18, [17, 14, 12, 16, 11, 9, 8, 10][f] + 1],
  turbo: (f) => [29, 7 + f],
  riff: (f) => [17, 14 + (f < 2 ? f : f < 6 ? step(f) : ((f - 6) % 2) * 2)],
  gancho: (f) => (f < 2 ? [23, 9 + f] : [27, 9 + [2, 0, 2, 1][f - 2]]),
};
// O terceiro número é quanto o rosto desce para o chapéu caber em cima dele
const SCARE_HEADS = { taylor: [65, 38, 0], gancho: [65, 34, 0], caixinha: [65, 34, 16] };
// O Freddy grande troca a cartola pelo chapéu: [desenho, x do meio da cabeça]
const BIG_FREDDY = { "stage-face": [freddyFace, 65], "freddy-scare": [freddyScare, 60] };
const BIG = 3;

const scaled = (art, by) => {
  const p = new Pix(art.width * by, art.height * by);
  range(p.width * p.height).forEach((i) => {
    p.data[i] = art.get(Math.floor((i % p.width) / by), Math.floor(i / p.width / by));
  });
  return p;
};

const wear = (p, art, [x, y]) => p.stamp(art, Math.round(x - art.width / 2), y - art.height + 1);

// O chapéu passa do quadro original: a folga vale para cima e para os dois lados
const PAD = 14;
const ready = new Set();
const once = (name, draw) => {
  if (!ready.has(name)) {
    ready.add(name);
    load(name, draw());
  }
  return name;
};

// Devolve o nome do sprite e as medidas dele, já com o chapéu do tema em uso
const specs = new Map();
export function dressed(actor, spec) {
  const theme = activeTheme();
  // Os nightmares ficam sempre de frente: virados, o "EAT" da Taylor sairia ao contrário
  if (theme === NIGHTMARE) {
    const size = actor === "fredbear" || actor === "black" ? BOSS : NIGHT;
    return [once(`${actor}-${theme}`, NIGHT_FRAMES[actor]), size, true];
  }
  if (!HATS[theme]) return [actor, spec];
  if (!specs.has(actor)) {
    specs.set(actor, {
      ...spec,
      width: spec.width + PAD * 2,
      originX: spec.originX + PAD,
      originY: spec.originY + PAD,
    });
  }
  const name = once(`${actor}-${theme}`, () =>
    (actor === "turbo" ? HATLESS_TURBO : ACTORS[actor]).map((frame, f) => {
      const p = new Pix(frame.width + PAD * 2, frame.height + PAD).stamp(frame, PAD, PAD);
      const [x, y] = HEADS[actor](f);
      return wear(p, HATS[theme](actor), [x + PAD, y + PAD]);
    }),
  );
  return [name, specs.get(actor)];
}

export function dressedScare(actor) {
  const theme = activeTheme();
  // Quem não tem a posição da cabeça anotada (o coelho) assusta sem chapéu
  if (!HATS[theme] || !SCARE_HEADS[actor]) return `${actor}-scare`;
  return once(`${actor}-scare-${theme}`, () => {
    const face = SCARES[actor];
    const [x, y, drop] = SCARE_HEADS[actor];
    const p = new Pix(face.width, face.height).stamp(face, 0, drop);
    return wear(p, scaled(HATS[theme](actor), BIG), [x, y]);
  });
}

// name: "stage-face" (tela inicial) ou "freddy-scare" (game over)
export function dressedFreddy(name) {
  const theme = activeTheme();
  if (!HATS[theme]) return name;
  const [draw, x] = BIG_FREDDY[name];
  return once(`${name}-${theme}`, () => wear(draw({ topHat: false }), scaled(HATS[theme](), BIG), [x, 41]));
}
