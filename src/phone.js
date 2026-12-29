import { k, C, PX, WHITE, drawText, drawSpriteAt, frameAt, snap } from "./engine.js";
import { t } from "./i18n.js";
import { Pix } from "./pixel.js";
import { load, range } from "./sprites.js";
import { box, drawBox } from "./draw.js";
import { playSfx } from "./audio.js";
import { settings } from "./settings.js";
import { discover, ITS_ME } from "./secrets.js";

// ==================== TELEFONE ====================
// Às vezes, nos níveis 1 a 4, o telefone da parede toca. Quem chega perto atende. As
// dicas começam normais e vão ficando estranhas, até a ligação cair no meio de "IT'S ME".
// Só texto e chiado. Cada pessoa ouve as suas, inclusive no online.
const LAST_LEVEL = 4;
const CHANCE = 0.35;
const RING_AT = [20, 60];
const RING_TIME = 8;
const NEAR = 90;
const CALL_TIME = 7;
// Quando a última ligação cai
const CUT_AT = 4;
const KEY = "calls";
// Na parede, entre o Molho e o Queijo
const AT = { x: 246, y: 50 };

// Caixa, disco, o fio enrolado e o fone em cima. ring: o fone pula do gancho
function phone(ring = 0) {
  const p = new Pix(28, 36);
  p.poly([[7, 12], [21, 12], [24, 34], [4, 34]], "r").rect(8, 13, 19, 13, "t").rect(5, 31, 22, 33, "i");
  p.ell(8, 16, 19, 27, "w").ell(11, 19, 16, 24, "r");
  [[13, 17], [17, 19], [18, 22], [16, 25], [12, 26], [9, 23], [9, 20]].forEach(([x, y]) => p.px(x, y, "k"));
  p.rect(9, 9, 11, 12, "l").rect(16, 9, 18, 12, "l");
  const y = ring ? 0 : 2;
  p.rect(4, y + 1, 23, y + 4, "K").rect(4, y + 1, 23, y + 1, "d").rect(0, y + 2, 6, y + 9, "K", 1).rect(21, y + 2, 27, y + 9, "K", 1).rect(1, y + 3, 2, y + 5, "d").rect(22, y + 3, 23, y + 5, "d");
  range(12).forEach((i) => p.rect(24 + (i % 2), 14 + i, 25 + (i % 2), 14 + i, "K"));
  return p.outlined("k", 1);
}
load("phone", [phone(0), phone(1)]);

// Uma por vez, na ordem. Depois da última, ela se repete.
const CALLS = [
  ["\"Alô? Alô! Bem-vindo ao primeiro turno.", "Se a galinha correr atrás de você, é porque", "ela gostou de você. Eu acho. Boa sorte!\""],
  ["\"Oi, sou eu de novo. A caixinha só quer atenção:", "não deixa ela parada no balcão. E não olha", "muito tempo para dentro dela, tá?\""],
  ["\"Se ouvir uma guitarra no escuro, fica longe.", "E a pelúcia do canto... ela olha para todo mundo.", "Não é nada. Quer dizer... não é nada.\""],
  ["\"...a fantasia já teve outro dono, então", "se ela falar com você, não respo...\""],
];

// Os tracinhos amarelos de quando ele toca: [x0, y0, x1, y1], a partir do canto do telefone
const RING_LINES = [[-5, 5, -11, 0], [-7, 11, -15, 10], [35, 5, 41, 0], [37, 11, 45, 10]];

// people: quem joga neste aparelho · isFrozen: jogo parado
export function addPhone({ level, people, isFrozen, nightmare }) {
  if (nightmare || level > LAST_LEVEL || !settings.tutorialDone || !k.chance(CHANCE)) return;
  let ringIn = k.rand(...RING_AT);
  let ringLeft = 0;
  let call = null;
  // Embaixo dele, onde dá para chegar
  const center = k.vec2(AT.x + 28, AT.y + 72);

  function answer() {
    ringLeft = 0;
    const heard = k.getData(KEY, 0);
    k.setData(KEY, heard + 1);
    const lines = CALLS[Math.min(heard, CALLS.length - 1)];
    call = { lines: lines.map((line) => t(line)), age: 0, last: heard >= CALLS.length - 1 };
    playSfx("blip");
    discover(k.vec2(392, 330), "phone");
  }

  k.add([
    k.z(6),
    {
      update() {
        if (isFrozen()) return;
        const dt = k.dt();
        if (call) {
          call.age += dt;
          if (call.last && call.age >= CUT_AT && !call.cut) {
            call.cut = true;
            playSfx("glitch");
          }
          if (call.age > CALL_TIME) call = null;
          return;
        }
        if (ringLeft > 0) {
          ringLeft -= dt;
          if (people.some((p) => p.pos.dist(center) < NEAR)) answer();
          return;
        }
        if ((ringIn -= dt) > 0) return;
        ringIn = Infinity;
        ringLeft = RING_TIME;
        playSfx("ring");
      },
      draw() {
        const ringing = ringLeft > 0;
        const lifted = ringing && frameAt(10, 2);
        drawSpriteAt("phone", AT.x, AT.y, { frame: lifted ? 1 : 0 });
        if (!ringing || !frameAt(4, 2)) return;
        RING_LINES.forEach(([x0, y0, x1, y1]) => {
          k.drawLine({ p1: k.vec2(AT.x + x0 * PX, AT.y + y0 * PX), p2: k.vec2(AT.x + x1 * PX, AT.y + y1 * PX), width: 6, color: C.ink });
          k.drawLine({ p1: k.vec2(AT.x + x0 * PX, AT.y + y0 * PX), p2: k.vec2(AT.x + x1 * PX, AT.y + y1 * PX), width: 2, color: C.yellow });
        });
      },
    },
  ]);

  // A ligação, numa caixa embaixo da cozinha
  k.add([
    k.z(96),
    {
      draw() {
        if (!call) return;
        const weird = call.last;
        drawBox(392, 440, 744, 104, { fill: C.night, border: weird ? C.red : C.orange, shadow: PX * 3 });
        drawSpriteAt("phone", 30, 402);
        call.lines.forEach((text, i) => {
          drawText({ text, pos: k.vec2(96, 414 + i * 26), anchor: "left", color: weird ? C.silver : WHITE });
        });
        if (!weird || call.age < CUT_AT * 0.6) return;
        // Chiado: tracinhos que mudam de lugar
        const seed = frameAt(12, 97);
        range(60).forEach((i) => {
          const x = 28 + ((i * 71 + seed * 13) % 700);
          const y = 396 + ((i * 29 + seed * 7) % 88);
          box(snap(x), snap(y), PX * (2 + (i % 4) * 5), PX, i % 3 ? C.dusk : C.silver);
        });
        if (call.age >= CUT_AT) drawText({ text: ITS_ME.slice(0, -1), pos: k.vec2(600, 464), scale: 4, color: C.red });
      },
    },
  ]);
}
