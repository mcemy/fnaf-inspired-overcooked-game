import { Pix } from "../pixel.js";
import { t } from "../i18n.js";
import { ACTORS } from "../sprites.js";
import { CUTSCENES } from "../story.js";
import { freddy, put, shadow, screen, big, label, dim, range, picture } from "./kit.js";

// ==================== NA CHUVA ====================
// Tela rara ao abrir o jogo (main.js): os quatro da banda do lado de fora, na chuva,
// com a pizzaria fechada. Ninguém trouxe a chave.
export const RAIN_CHANCE = 1 / 15;

function rain() {
  const p = screen("n");
  // Rua de noite, com a pizzaria fechada atrás
  p.shade(0, 0, 499, 120, "N", (x, y) => 0.7 - y / 150);
  p.rect(60, 44, 440, 168, "k").rect(62, 46, 438, 168, "u");
  range(17).forEach((j) =>
    range(24).forEach((i) =>
      p.rect(62 + i * 17 - (j % 2) * 8, 46 + j * 8, 62 + i * 17 + 14 - (j % 2) * 8, 52 + j * 8, (i * 7 + j * 3) % 5 ? "p" : "u"),
    ),
  );
  p.rect(0, 44, 61, 168, "n").rect(439, 44, 499, 168, "n").rect(54, 38, 446, 45, "k").rect(56, 40, 444, 43, "h");
  // Letreiro com uma letra apagada
  p.rect(156, 48, 344, 86, "k").rect(158, 50, 342, 84, "m");
  const word = big("PIZZARIA", 3, "t");
  const x0 = 250 - Math.floor(word.width / 2);
  p.stamp(word, x0, 48);
  const [from, to] = [x0 + big("PIZ", 3, "w").width, x0 + big("PIZZ", 3, "w").width];
  p.data = p.data.map((c, i) => {
    const [x, y] = [i % 500, Math.floor(i / 500)];
    return c === "t" && y > 48 && y < 86 && x >= from && x < to ? "i" : c;
  });
  p.shade(120, 40, 380, 130, "i", (x, y) => 0.45 - Math.hypot((x - 250) / 150, (y - 68) / 50) * 0.45, ["u", "p"]);
  // Porta fechada e janelas
  p.rect(222, 98, 278, 168, "k").rect(225, 101, 275, 168, "b").rect(250, 101, 250, 168, "k").rect(230, 106, 245, 130, "N").rect(255, 106, 270, 130, "N");
  p.rect(222, 135, 278, 150, "k").rect(223, 136, 277, 149, "c");
  label(p, t("VOLTA JÁ"), 250.5, 142, { c: "r" });
  [[88, 104], [350, 104]].forEach(([x, y]) =>
    p.rect(x, y, x + 62, y + 40, "k").rect(x + 2, y + 2, x + 60, y + 38, "N").rect(x + 30, y + 2, x + 31, y + 38, "k").rect(x + 2, y + 19, x + 60, y + 20, "k"),
  );
  // Calçada molhada, com o reflexo do letreiro e as poças
  p.rect(0, 168, 499, 249, "p").rect(0, 168, 499, 169, "h").shade(0, 170, 499, 249, "u", (x, y) => (y - 160) / 90);
  p.shade(150, 176, 350, 230, "i", (x, y) => 0.5 - Math.abs(x - 250) / 220 - (y - 176) / 160);
  [[60, 214, 40], [250, 226, 60], [420, 208, 36]].forEach(([x, y, r]) =>
    range(200).forEach((i) => {
      const a = (i / 200) * Math.PI * 2;
      p.px(x + Math.cos(a) * r, y + Math.sin(a) * 5, "h");
    }),
  );
  // A banda, encharcada
  [[ACTORS.gancho[0], 112, 210], [ACTORS.riff[0], 196, 212], [freddy("classic", 0), 290, 210], [ACTORS.taylor[0], 376, 208, true]].forEach(
    ([art, x, y, flip]) => {
      shadow(p, x, y, 20);
      put(p, dim(art), x, y, flip);
    },
  );
  // Chuva e pingos no chão
  range(170).forEach((i) => {
    const [x, y] = [((i * 97) % 520) - 10, (i * 61) % 250];
    p.line(x, y, x - 3, y + 8, i % 3 ? "h" : "s");
  });
  range(34).forEach((i) => {
    const [x, y] = [(i * 47) % 500, 176 + ((i * 31) % 68)];
    p.px(x - 2, y - 1, "l").px(x + 2, y - 1, "l").px(x, y, "s");
  });
  label(p, t("Alguém esqueceu a chave."), 250, 240, { c: "l", outline: true });
  return p;
}

CUTSCENES.rain = {
  album: { name: "Na chuva", frame: 0 },
  frames: [{ art: () => picture("rain", rain), time: 5, full: true }],
};

// ==================== PLACA NOVA ====================
// Às vezes, depois de um game over (src/scenes/results.js), a pizzaria reabre com
// outro nome. A direção continua a mesma.
export const SIGN_CHANCE = 1 / 6;

function newSign() {
  const p = screen("n");
  range(32).forEach((j) =>
    range(30).forEach((i) => p.rect(i * 18 - (j % 2) * 9, j * 8, i * 18 + 16 - (j % 2) * 9, j * 8 + 6, "u")),
  );
  p.shade(0, 0, 499, 249, "k", (x, y) => Math.hypot((x - 250) / 280, (y - 110) / 140) - 0.45);
  // Placa velha, riscada, e a nova pendurada por cima
  const old = new Pix(300, 60).rect(0, 0, 299, 59, "d", 2).rect(3, 3, 296, 56, "K", 2);
  label(old, t("PIZZARIA DO FREDDY"), 150, 30, { by: 2, c: "s" });
  old.line(24, 40, 276, 16, "r", 4);
  p.stamp(old.outlined("k", 1), 99, 24);
  p.shade(110, 90, 420, 200, "a", (x, y) => 0.5 - Math.hypot((x - 250) / 170, (y - 146) / 70) * 0.5, ["u", "n"]);
  [[130, 84], [370, 84]].forEach(([x, y]) => p.line(x, y, x, 112, "l"));
  const sign = new Pix(330, 78).rect(0, 0, 329, 77, "a", 3).rect(4, 4, 325, 73, "i", 3);
  label(sign, "FREDDY AND FRIENDS", 165, 30, { by: 3, c: "y" });
  label(sign, t("SOB NOVA DIREÇÃO (A MESMA)"), 165, 56, { c: "c" });
  range(27).forEach((i) =>
    sign.rect(8 + i * 12, 1, 9 + i * 12, 2, i % 2 ? "w" : "o").rect(8 + i * 12, 75, 9 + i * 12, 76, i % 2 ? "o" : "w"),
  );
  p.stamp(sign.outlined("k", 1), 84, 110);
  label(p, t("REABRIMOS!"), 250, 216, { by: 2, c: "w", outline: true });
  return p;
}

CUTSCENES.sign = {
  album: { name: "Sob nova direção", frame: 0 },
  frames: [{ art: () => picture("sign", newSign), time: 4.5, sfx: "interaction", full: true }],
};
