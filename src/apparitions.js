import { Pix } from "./pixel.js";
import { C, PX, snap } from "./engine.js";
import { load, range, freddyScare, GOLDEN_FUR } from "./sprites.js";
import { box, drawCharacter, drawShadow } from "./draw.js";

// ==================== APARIÇÕES ====================
// Os desenhos dos segredos (src/secrets.js)

// ---------- Sombra do Riff ----------
// De pé, de frente e sem a guitarra: um vulto preto em que só os olhos e os dentes
// brilham. Quadros: 0-1 parado, 2 com a imagem rasgada.
export const RIFF_SHADOW = { width: 44, height: 60, originX: 22, originY: 47, idle: 2, torn: 2 };

function riffShadow(frame) {
  const p = new Pix(RIFF_SHADOW.width, RIFF_SHADOW.height);
  const h = frame % 2;

  // Pernas e pés
  [[15, 12], [25, 24]].forEach(([leg, foot]) => {
    p.rect(leg, 44, leg + 3, 55, "k");
    p.ell(foot, 53, foot + 7, 58, "k");
  });
  // Braços compridos, caídos ao lado do corpo
  [[9, 7], [31, 33]].forEach(([x, hand]) => {
    p.rect(x, 31, x + 3, 45, "k", 1);
    p.ell(hand, 43, hand + 4, 49, "k");
  });
  // Tronco, com a gravata quase sumindo no escuro
  p.ell(13, 28, 30, 48, "k");
  p.poly([[22, 31], [17, 28], [17, 35]], "u").poly([[22, 31], [27, 28], [27, 35]], "u");

  // Orelhas: uma em pé, a outra com a ponta caída
  p.ell(13, 1 + h, 19, 18 + h, "k").rect(16, 5 + h, 16, 13 + h, "u");
  p.ell(25, 3 + h, 31, 18 + h, "k").rect(28, 8 + h, 28, 13 + h, "u");
  p.ell(27, 2 + h, 36, 8 + h, "k");
  // Cabeça e bochechas
  p.ell(11, 12 + h, 32, 29 + h, "k").ell(12, 20 + h, 31, 31 + h, "k");
  p.shade(11, 12 + h, 20, 18 + h, "u", (x, y) => 0.7 - (x + y - 24 - h) / 14);

  // Olhos e sorriso acesos
  [15, 24].forEach((x) => p.ell(x, 17 + h, x + 4, 22 + h, "w"));
  p.line(15, 25 + h, 17, 27 + h, "w").line(28, 25 + h, 26, 27 + h, "w").rect(17, 27 + h, 26, 27 + h, "w");
  p.rect(19, 27 + h, 21, 30 + h, "w").rect(22, 27 + h, 24, 30 + h, "w").rect(22, 28 + h, 22, 30 + h, "s");

  if (frame !== RIFF_SHADOW.torn) return p;
  // Faixas que escorregam para o lado, como numa fita ruim
  const torn = new Pix(p.width, p.height);
  for (let y = 0; y < p.height; y++) {
    const slip = [0, 5, 0, -4, 0, 3][Math.floor(y / 5) % 6];
    for (let x = 0; x < p.width; x++) if (p.get(x, y)) torn.px(x + slip, y, p.get(x, y));
  }
  return torn;
}
load("riff-shadow", range(3).map(riffShadow));

// ---------- Pelúcia dourada ----------
// A que a criança esqueceu: redonda, de rosto neutro, na mostarda dos dourados e com
// cartola e gravata pretas. O ponto de luz dos olhos é desenhado à parte: segue alguém.
export const PLUSH = { width: 40, height: 50, originX: 20, originY: 38 };
// Canto de cima à esquerda do ponto de cada olho, olhando para o meio
const PLUSH_EYES = [13, 23];
const PLUSH_EYE_Y = 19;

const PLUSH_ART = `
  .............kkkkkkkkkkkkkk.............
  ............knppnnnnnnnnnnnk............
  ............knppnnnnnnnnnnnk............
  ............knppnnnnnnnnnnnk............
  ............knppnnnnnnnnnnnk............
  ............knppnnnnnnnnnnnk............
  ............knppnnnnnnnnnnnk............
  ............knnnnnnnnnnnnnnk............
  ...........kkkkkkkkkkkkkkkkkk...........
  .....kkkkkknppppppppppppppppnkkkkkk.....
  ....kAAAAAknnnnnnnnnnnnnnnnnnkAAAAAk....
  ...kAAAAAAknnnnnnnnnnnnnnnnnnkAAAAAAk...
  ..kAAAOOOOkkkkkkkkkkkkkkkkkkkkOOOOAAAk..
  .kAAAOOOOkAAAAAAAAAAAAAAAAAAAAkOOOOAAAk.
  .kAAOOOOOkAAAAAAAAAAAAAAAAAAAAkOOOOOAAk.
  .kAAOOOOOkAAkkkkkAAAAAAkkkkkAAkOOOOOAAk.
  .kAAOOOOOkAAAAAAAAAAAAAAAAAAAAkOOOOOAAk.
  .kAAAOOOOkAAAAAAAAAAAAAAAAAAAAkOOOOAAAk.
  ..kAAAOOOkAAAkkkkAAAAAAkkkkAAAkOOOAAAk..
  ...kAAAAAkAAkkkkkkAAAAkkkkkkAAkAAAAAk...
  ....kAAAAkAkkkkkkkkAAkkkkkkkkAkAAAAk....
  .....kkkkkAkkkkkkkkAAkkkkkkkkAkkkkk.....
  .........kAAkkkkkkkkkkkkkkkkAAk.........
  ........kAALLkkkkkkkkkkkkkkLLAAk........
  .......kAALLLLLLLLkkkkLLLLLLLLAAk.......
  ......kAALLkLkLLLLLLLLLLLLkLkLLAAk......
  ......kAALLLLLLLLLLAALLLLLLLLLLAAk......
  .......kAALkLLLLLLLAALLLLLLLkLAAk.......
  ........kAALLLLLLLLAALLLLLLLLAAk........
  ....kkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkk....
  ...kAAAAAAkkAAAAAAAAAAAAAAAAkkAAAAAAk...
  ..kAAAAAAAkAAAAAAAAAAAAAAAAAAkAAAAAAAk..
  .kAAAAAAAAAkkkOOOOOOOOOOOOkkkAAAAAAAAAk.
  kAAAAAAAAAAAkkkkkkkkkkkkkkkkAAAAAAAAAAAk
  kAAAAAAAAAAAkpppkkkhhkkkpppkAAAAAAAAAAAk
  kAAAAAAAAAAAkpppkkkhhkkkpppkAAAAAAAAAAAk
  kAAAAAkkkkkkkpppkkkkkkkkpppkkkkkkkAAAAAk
  .kAAkkAAAAAAkkkkLLLLLLLLLkkkAAAAAAkkAAk.
  ..kkAAAAAAAAkAkLLLLLLLLLLkAkAAAAAAAAkk..
  ..kAAAAAAAAAAAAkLLLLLLLLkAAAAAAAAAAAAk..
  ..kAAALLLLLAAAAkLLLLLLLLkAAAALLLLLAAAk..
  .kAAALLLLLLLAAAAkLLLLLLkAAAALLLLLLLAAAk.
  .kAALLLLLLLLLAAAkLLLLLLkAAALLLLLLLLLAAk.
  .kAALLLLLLLLLAAAkALALALkAAALLLLLLLLLAAk.
  .kAALLLLLLLLLAAAkLALALAkAAALLLLLLLLLAAk.
  ..kALLLLLLLLLAAkLALALALAkAALLLLLLLLLAk..
  ..kAOLLLLLLLOAOkAAALALAAkOAOLLLLLLLOAk..
  ...kAOLLLLLOAOkkkAAAAAAkkkOAOLLLLLOAk...
  ....kkOAOAOAkk...kkkkkk...kkAOAOAOkk....
  ......kkkkkk................kkkkkk......`;
load("golden-plush", Pix.from(PLUSH_ART));

// target: para onde ela olha
export function drawPlush({ x, y }, target) {
  drawShadow(x, y + 23);
  drawCharacter("golden-plush", PLUSH, 0, 1, { x, y });
  const top = y + (PLUSH_EYE_Y - PLUSH.originY) * PX;
  const angle = Math.atan2(target.y - top, target.x - x);
  const look = (amount) => Math.round(1 + amount * 1.2) * PX;
  PLUSH_EYES.forEach((eye) => {
    const left = x + (eye - PLUSH.originX) * PX;
    box(snap(left + look(Math.cos(angle))), snap(top + look(Math.sin(angle))), PX * 2, PX * 2, C.white);
  });
}

// O rosto que pula de dentro dela: olhos vazios, com um ponto de luz
load("golden-scare", freddyScare().recolor({ ...GOLDEN_FUR, r: "k", y: "w" }));
