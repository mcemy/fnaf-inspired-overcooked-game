import { k, C, YELLOW, drawText, drawSpriteAt } from "./engine.js";
import { GAME_WIDTH, GAME_HEIGHT } from "./config.js";
import { Pix } from "./pixel.js";
import { t } from "./i18n.js";
import { ICON } from "./icons.js";
import { textPix } from "./font.js";
import { label, picture } from "./story/kit.js";
import { getPlayerName } from "./ranking.js";
import { SKINS, skins } from "./shop.js";
import { addButton } from "./ui.js";
import { drawShade } from "./draw.js";
import { setModal, closeModal, isModalOpen } from "./nav.js";
import { playSfx } from "./audio.js";

// ==================== CERTIFICADOS ====================
// Prêmios pelo jeito de jogar um turno, inclusive mal, como os certificados de
// Pizzeria Simulator. Cada um aparece uma vez, por cima da tela de resultado, e fica
// no álbum. Alguns liberam uma skin de graça.
//
// stat: o que o turno precisa ter (n é o número que entra no texto). As contas vêm do
// placar do nível (src/scenes/game.js, levelBoard): de quem joga neste aparelho, ou de
// todo mundo junto na mesma tela.
export const METER = 50; // pixels por metro, para o Pé de Vento
const KEY = "certificates";

export const CERTIFICATES = [
  {
    id: "worst",
    name: "Pior Gerente",
    medal: "a",
    icon: "pizza",
    stat: (m) => (m.lost >= 8 ? m.lost : 0),
    text: ["Deixou {n} pedidos vencerem no mesmo", "turno. Um recorde da casa."],
  },
  {
    id: "coal",
    name: "Carvoeiro Oficial",
    medal: "s",
    icon: "burnt",
    stat: (m) => (m.burnt >= 4 ? m.burnt : 0),
    text: ["Queimou {n} pizzas num turno só.", "Os bombeiros já sabem o caminho."],
    skin: "zombie",
  },
  {
    id: "trash",
    name: "Amigo do Lixo",
    medal: "g",
    icon: "trash",
    stat: (m) => (m.trash >= 6 ? m.trash : 0),
    text: ["Jogou {n} coisas no lixo num turno.", "O lixo nunca comeu tão bem."],
  },
  {
    id: "wind",
    name: "Pé de Vento",
    medal: "Y",
    icon: "shoe",
    stat: (m) => (m.steps / METER >= 500 ? Math.round(m.steps / METER) : 0),
    text: ["Andou {n} metros num turno só,", "sem sair da cozinha."],
    skin: "ninja",
  },
  {
    id: "chicken",
    name: "Alérgico a Galinha",
    medal: "y",
    icon: "anger",
    stat: (m) => (m.chicken >= 4 ? m.chicken : 0),
    text: ["Levou {n} bicadas da Taylor num turno.", "Ela jura que foi sem querer."],
  },
  {
    id: "butter",
    name: "Mãos de Manteiga",
    medal: "c",
    icon: "boom",
    stat: (m) => (m.dropped >= 3 ? m.dropped : 0),
    text: ["Deixou o Turbo derrubar {n} vezes", "o que estava na mão."],
  },
  {
    id: "sleepless",
    name: "Nunca Dorme",
    medal: "N",
    icon: "moon",
    // Fechou um turno entre meia-noite e 4 da manhã: n é a hora, como 230 (2:30)
    stat: () => {
      const now = new Date();
      return now.getHours() < 4 ? now.getHours() * 100 + now.getMinutes() || 1 : 0;
    },
    text: ["Fechou um turno às {time} da madrugada.", "Vá dormir."],
    skin: "shadow",
  },
  {
    // Vem da prateleira suspeita da loja (src/shop.js), não do turno
    id: "suspect",
    name: "Suspeito",
    medal: "p",
    icon: "box",
    stat: () => 0,
    text: ["Comprou na prateleira suspeita.", "A gerência não viu nada."],
  },
];

const byId = (id) => CERTIFICATES.find((c) => c.id === id);

// { id: { n, name } } de cada certificado ganho
export const earnedCertificates = () => {
  const saved = k.getData(KEY, null);
  return saved && typeof saved === "object" ? saved : {};
};
const saveEarned = (all) => k.setData(KEY, all);
export const hasCertificate = (id) => id in earnedCertificates();

// Ganha o certificado (se ainda não tinha) e devolve se é novo
export function giveCertificate(id, n = 1) {
  const all = earnedCertificates();
  if (all[id] || !byId(id)) return false;
  all[id] = { n, name: getPlayerName() || "FREDDY" };
  saveEarned(all);
  const skin = byId(id).skin;
  if (skin) skins.give(skin);
  return true;
}

// ---------- Desenho ----------
const clock = (n) => `${Math.floor(n / 100)}:${String(n % 100).padStart(2, "0")}`;
const textOf = (cert, n) =>
  cert.text.map((line) => t(line, { n, time: clock(n) }));

function lines(p, list, x, y, options) {
  list.forEach((text, i) => label(p, text, x, y + i * 12, options));
}

// Medalha com fitas, o meio em (x, y)
export function medal(p, x, y, color, icon) {
  p.poly([[x - 8, y + 4], [x, y + 4], [x - 4, y + 18], [x - 12, y + 16]], "r")
    .poly([[x, y + 4], [x + 8, y + 4], [x + 12, y + 16], [x + 4, y + 18]], "i");
  p.ell(x - 13, y - 22, x + 13, y + 6, "d").ell(x - 11, y - 20, x + 11, y + 4, color);
  return p.stamp(textPix(ICON[icon]), x - 5, y - 14);
}

function certificate(cert, { n, name }) {
  const [w, h] = [290, 168];
  const p = new Pix(w, h).rect(0, 0, w - 1, h - 1, "c");
  p.shade(0, 0, w - 1, h - 1, "P", (x, y) => 0.3 - Math.min(x, w - x, y, h - y) / 60);
  p.frame(5, 5, w - 6, h - 6, "d").frame(7, 7, w - 8, h - 8, "a").frame(9, 9, w - 10, h - 10, "d");
  [[5, 5], [w - 16, 5], [5, h - 16], [w - 16, h - 16]].forEach(([x, y]) =>
    p.rect(x, y, x + 10, y + 10, "d").rect(x + 2, y + 2, x + 8, y + 8, "a").rect(x + 4, y + 4, x + 6, y + 6, "r"),
  );
  const mid = w / 2;
  label(p, t("CERTIFICADO DE"), mid, 26, { c: "d" });
  label(p, t(cert.name).toUpperCase(), mid, 45, { by: 2, c: "i" });
  label(p, t("entregue com alguma vergonha a"), mid, 66, { c: "b" });
  label(p, name, mid, 84, { by: 2, c: "k" });
  p.rect(mid - 50, 94, mid + 50, 94, "d");
  lines(p, textOf(cert, n), mid, 106, { c: "b" });
  // Medalha e assinatura
  p.poly([[34, h - 38], [42, h - 38], [38, h - 14], [32, h - 18], [26, h - 14]], "r")
    .poly([[46, h - 38], [54, h - 38], [62, h - 14], [56, h - 18], [50, h - 14]], "i");
  p.ell(29, h - 54, 59, h - 24, "d").ell(31, h - 52, 57, h - 26, cert.medal)
    .shade(31, h - 52, 57, h - 26, "y", (x, y) => 0.8 - Math.hypot(x - 39, y - (h - 45)) / 16);
  p.stamp(textPix(ICON[cert.icon]), 39, h - 45);
  p.line(w - 104, h - 24, w - 26, h - 24, "d");
  label(p, t("a gerência"), w - 65, h - 31, { c: "u" });
  return p.outlined("k");
}

const certSprite = (cert, entry) =>
  picture(`cert-${cert.id}-${entry.n}-${entry.name}`, () => certificate(cert, entry));

// ---------- Na tela ----------
// Mostra os certificados da lista, um depois do outro, e chama done no fim
export function showCertificates(ids, done = () => {}) {
  const queue = ids.filter((id) => byId(id) && hasCertificate(id));
  const next = () => {
    const id = queue.shift();
    if (!id) {
      done();
      return;
    }
    openCertificate(id, next);
  };
  next();
}

export function openCertificate(id, onClose = () => {}) {
  if (isModalOpen()) return;
  const cert = byId(id);
  const entry = earnedCertificates()[id];
  const sprite = certSprite(cert, entry);
  const skin = cert.skin && SKINS.find((s) => s.id === cert.skin);
  const parent = k.add([k.z(500)]);
  setModal(parent);
  playSfx("star");

  parent.add([
    k.z(1),
    {
      draw() {
        drawShade(0, 0, GAME_WIDTH, GAME_HEIGHT, 2);
        // Sombra embaixo do papel e o papel
        k.drawRect({ pos: k.vec2(220, 54), width: 584, height: 340, color: C.ink, opacity: 0.7 });
        drawSpriteAt(sprite, 208, 42);
        if (skin) {
          drawText({ text: t("Skin nova liberada: {name}!", { name: t(skin.name) }), pos: k.vec2(GAME_WIDTH / 2, 408), color: YELLOW, outline: true });
        }
      },
    },
  ]);

  // Fecha pelo botão, pelo Enter, pelo espaço ou pelo voltar (que fecha a janela sozinho, em src/nav.js)
  let closed = false;
  const enter = k.onKeyPress(["enter", "space"], () => closeModal());
  parent.onDestroy(() => {
    if (closed) return;
    closed = true;
    enter.cancel();
    // Depois que a janela terminou de fechar, para a próxima poder abrir
    k.wait(0.15, onClose);
  });
  addButton(t("CONTINUAR"), k.vec2(GAME_WIDTH / 2, 444), () => closeModal(), {
    width: 260,
    height: 52,
    tone: "green",
    first: true,
    parent,
  });
}

// ---------- Fim do turno ----------
// m: as contas do turno (os campos de noMisdeeds, em src/fired.js). Devolve os novos.
export function awardFor(m) {
  const won = [];
  CERTIFICATES.forEach((cert) => {
    const n = cert.stat(m);
    if (n > 0 && giveCertificate(cert.id, n)) won.push(cert.id);
  });
  return won;
}

// Do resultado do nível: o que conta é quem joga neste aparelho
export function statsFor(data) {
  const board = data.levelBoard ?? [];
  const mine = data.session ? board.filter((e) => e.id === data.session.selfId) : board;
  const sum = {};
  mine.forEach((e) => Object.keys(e).forEach((key) => typeof e[key] === "number" && (sum[key] = (sum[key] ?? 0) + e[key])));
  return { lost: 0, burnt: 0, trash: 0, chicken: 0, dropped: 0, steps: 0, ...sum };
}

// Chamado pelas telas de resultado (src/scenes/results.js)
export function awardCertificates(data) {
  if (data.nightmare || data.certified) return;
  data.certified = true;
  const won = awardFor(statsFor(data));
  if (won.length) k.wait(0.8, () => showCertificates(won));
}

// Mostrado no álbum: o desenho do cartão (98x76) de um certificado
export function certCard(id, has) {
  const cert = byId(id);
  return picture(`cert-card-${id}-${has}`, () => {
    const p = new Pix(99, 77);
    const [x, y] = [49, 38];
    p.rect(x - 49, y - 38, x + 49, y + 38, "k").rect(x - 48, y - 37, x + 48, y + 37, has ? "c" : "u")
      .frame(x - 45, y - 34, x + 45, y + 34, has ? "d" : "p");
    if (has) medal(p, x, y, cert.medal, cert.icon);
    else label(p, "?", x, y - 6, { by: 3, c: "h" });
    const name = t(cert.name);
    const words = name.split(" ");
    const cut = words.length > 1 && textPix(name).width > 86 ? [words.slice(0, -1).join(" "), words.at(-1)] : [name];
    cut.forEach((line, i) => label(p, line, x, y + 26 - (cut.length - 1) * 5 + i * 10, { c: has ? "k" : "h" }));
    return p;
  });
}
