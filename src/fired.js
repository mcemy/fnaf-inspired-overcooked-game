import { k } from "./engine.js";
import { Pix } from "./pixel.js";
import { t } from "./i18n.js";
import { ACTORS } from "./sprites.js";
import { CUTSCENES } from "./story.js";
import { newspaper, pinkSlip, stampMark, overtimeCheck, PHOTO, SCREEN } from "./papers.js";
import { ICON } from "./icons.js";
import { getPlayerName } from "./ranking.js";
import { freddy, big, picture } from "./story/kit.js";

// ==================== FINAL DO NÍVEL 15: O JORNAL E A CARTA ====================
// A pizzaria fecha de novo. O jornal enche a tela e uma carta de demissão rosa cai por
// cima, com o nome da pessoa e três motivos tirados de como ela jogou. Aparece no
// Normal e na História. No online cada aparelho mostra a própria carta; na mesma tela,
// cai uma para cada pessoa. Entra pela tela de resultado (src/scenes/results.js).

// ---------- O que cada um aprontou ----------
// Contado na cozinha (src/scenes/game.js) e somado nível a nível, junto com o placar:
// burnt: pizzas queimadas · chicken: trombadas na Taylor · trash: pizzas no lixo ·
// lost: pedidos perdidos pela equipe
// dropped e steps (pixels andados) não entram na carta: são dos certificados (src/certificates.js)
export const noMisdeeds = () => ({ burnt: 0, chicken: 0, trash: 0, lost: 0, dropped: 0, steps: 0 });
export const addMisdeeds = (a = {}, b = {}) =>
  Object.fromEntries(Object.keys(noMisdeeds()).map((key) => [key, (a[key] ?? 0) + (b[key] ?? 0)]));

// Os dois motivos que mais combinam, e o de sempre no fim
const REASONS = [
  ["burnt", "Pôs fogo no cardápio.", (m) => m.burnt / 4],
  ["chicken", "Brigou com uma galinha.", (m) => m.chicken / 6],
  ["trash", "Alimentou o lixo.", (m) => m.trash / 6],
  ["good", "Trabalhou bem demais. Suspeito.", (m) => (m.burnt + m.lost + m.trash <= 3 ? 1.5 : 0)],
];
export function reasonsFor(misdeeds = {}) {
  const m = addMisdeeds(misdeeds);
  const top = REASONS.map(([id, text, score]) => ({ id, text, score: score(m) }))
    .sort((a, b) => b.score - a.score)
    .slice(0, 2)
    .map((r) => r.text);
  return [...top, "Odor."];
}

// ---------- As cartas desta vez ----------
// [{ name, skin, reasons }]. A última de quem joga neste aparelho fica guardada para
// rever no álbum.
const KEY = "fired";
let letters = null;
export function setLetters(list) {
  letters = list;
  if (list.length) k.setData(KEY, list[0]);
}
const lastLetter = () => k.getData(KEY, null) ?? { name: "FRED", skin: "classic", reasons: ["Brigou com uma galinha.", "Pôs fogo no cardápio.", "Odor."] };

// ---------- Desenhos ----------
function bandPhoto(skin) {
  const { width: w, height: h } = PHOTO;
  const p = new Pix(w, h);
  // Cortina, luzes, palco e o holofote no meio
  for (let x = 0; x < w; x++) p.rect(x, 0, x, 62, ["m", "i", "i", "r"][Math.floor(x / 5) % 4]);
  p.rect(0, 0, w, 5, "k");
  for (let x = 3; x < w; x += 12) p.ell(x, 3, x + 5, 8, "c");
  p.rect(0, 63, w, h, "d").rect(0, 63, w, 64, "S");
  for (let x = 6; x < w; x += 22) p.rect(x, 65, x, h, "b");
  p.shade(90, 9, 206, h, "S", (x, y) => (Math.abs(x - 148) < 16 + y / 3 ? 0.75 : 0));
  const put = (art, x, foot, flip = false) => p.stamp(art, x, foot - art.height + 1, { flip });
  // Só os quatro originais, com o funcionário na fantasia que ele usa
  put(ACTORS.gancho[0], 12, 73);
  put(ACTORS.riff[0], 72, 74);
  put(freddy(skin), 132, 76);
  put(ACTORS.taylor[0], 188, 74, true);
  return p;
}

// Cola um papel com a sombra dele embaixo
function drop(p, art, x, y) {
  art.data.forEach((c, i) => {
    const [a, b] = [x + (i % art.width) + 5, y + Math.floor(i / art.width) + 5];
    if (c) p.shade(a, b, a, b, "k", 0.62);
  });
  return p.stamp(art, x, y);
}

const paper = (skin) =>
  newspaper({
    title: t("GAZETA DA FATIA"),
    edition: t("Edição da madrugada"),
    price: t("Preço: 1 fatia"),
    headline: t("PIZZARIA FECHA DE NOVO"),
    subtitle: t("Dono promete reabrir \"semana que vem\""),
    story: t("Depois de 15 noites, a pizzaria fecha as portas. Os clientes elogiam a pizza, mas reclamam do coelho tocando guitarra na frente do forno. \"Já mandei fazer a placa de REABRIMOS\", diz o gerente."),
    photo: bandPhoto(skin),
  });

function fired({ name, skin, reasons }) {
  const end = new Pix(SCREEN.width, SCREEN.height).stamp(paper(skin), 0, 0);
  const slip = pinkSlip({
    title: t("AVISO DE DEMISSÃO"),
    bye: t("(tchau!)"),
    nameLabel: t("Nome:"),
    name,
    reasons: reasons.map((r) => t(r)),
    thanks: t("Obrigado, a gerência"),
  });
  drop(end, slip, 60, 137);
  end.stamp(stampMark(t("DEMITIDO")), 60 + 172, 137 + 30);
  return end.stamp(big(t("FIM"), 3, "w").outlined("k", 2).outlined("k", 1), 416, 206);
}

// Sem before/after: quem chama é a tela de resultado do nível 15
CUTSCENES.fired = {
  album: { name: "Demitido", frame: 1 },
  frames() {
    const list = letters?.length ? letters : [lastLetter()];
    const key = (l) => `${l.name}-${l.skin}-${l.reasons.join("|")}`;
    return [
      { art: () => picture(`fired-news-${list[0].skin}`, () => paper(list[0].skin)), time: 3, full: true },
      ...list.map((letter) => ({ art: () => picture(`fired-${key(letter)}`, () => fired(letter)), time: 5, sfx: "stamp", full: true })),
    ];
  },
};

// ==================== CHEQUE DE HORA EXTRA ====================
// A primeira estrela no Pesadelo rende um cheque, como o da noite 6 de FNAF 1. É só
// piada: as moedas da pessoa não mudam. Entra antes do resultado, uma vez só, e fica
// no álbum.
function check() {
  const desk = new Pix(SCREEN.width, SCREEN.height).rect(0, 0, 499, 249, "K");
  for (let y = 0; y < 250; y += 31) desk.rect(0, y, 499, y, "k");
  for (let y = 0; y < 8; y++) desk.rect((y * 173 + 60) % 480, y * 31, (y * 173 + 60) % 480, y * 31 + 30, "k");
  desk.shade(0, 0, 499, 249, "b", (x, y) => 0.75 - Math.hypot((x - 250) / 260, (y - 125) / 140));
  desk.shade(0, 0, 499, 249, "k", (x, y) => Math.hypot((x - 250) / 300, (y - 125) / 160) - 0.55);
  return drop(
    desk,
    overtimeCheck({
      title: t("CHEQUE DE HORA EXTRA"),
      number: "Nº 1987",
      payLabel: t("Pague a"),
      name: getPlayerName() || "FRED",
      amountLabel: t("Valor"),
      amount: t("3 moedas"),
      extra: t("e uma fatia fria"),
      memo: t("Desconto: aluguel da fantasia"),
      stamp: `${ICON.coin} 3`,
      signLabel: t("a gerência"),
    }),
    78,
    42,
  );
}

CUTSCENES.check = {
  album: { name: "Hora extra paga", frame: 0 },
  frames: () => [{ art: () => picture(`check-${getPlayerName()}`, check), time: 5, sfx: "coins", full: true }],
};
