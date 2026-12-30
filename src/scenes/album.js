import { k, C, PX, ORANGE, YELLOW, GRAY, drawText, drawSpriteAt } from "../engine.js";
import { t } from "../i18n.js";
import { ICON } from "../icons.js";
import { Pix } from "../pixel.js";
import { ACTORS, PIX } from "../sprites.js";
import { addBackdrop, addPanel, addButton } from "../ui.js";
import { onBack, onTabs } from "../nav.js";
import { SECRETS, foundSecrets, itsMeSign } from "../secrets.js";
import { CUTSCENES, seenScenes } from "../story.js";
import { fredbear } from "../nightmare-art.js";
import { put, crop, label, picture, glow } from "../story/kit.js";
import { CERTIFICATES, earnedCertificates, certCard, openCertificate } from "../certificates.js";
import { enterScene, makeGoOnce } from "./common.js";

// ==================== ÁLBUM ====================
// Os segredos achados, com uma dica do próximo que falta, e as cutscenes já vistas,
// para ver de novo, e os certificados (src/certificates.js). tab: "secrets", "scenes"
// ou "certificates"; page: a página das cenas, de 12 em 12.
const CX = 500;
const PAGE = 12;
const TABS = [["secrets", "SEGREDOS"], ["scenes", "CENAS"], ["certificates", "CERTIFICADOS"]];
// A ordem da história; as que não estão aqui vão para o fim
const ORDER = ["opening", "arrival-taylor", "arrival-caixinha", "arrival-riff", "arrival-turbo", "arrival-gancho", "dream-1", "dream-2", "dream-3", "ending-10", "overtime", "check", "fired", "tv", "party", "rain", "sign"];
const rank = (id) => (ORDER.includes(id) ? ORDER.indexOf(id) : ORDER.length);
const one = (art) => (Array.isArray(art) ? art[0] : art);
const scenePic = (draw, bg = "u") => {
  const q = new Pix(85, 51).rect(0, 0, 84, 50, bg);
  draw(q);
  return q;
};

// Cada segredo: nome, foto e a dica que aparece enquanto ele falta
const PHOTOS = {
  shadow: ["Sombra", (q) => {
    q.shade(0, 0, 84, 50, "V", 0.4);
    put(q, ACTORS.riff[0].recolor({ "*": "k" }), 42, 50);
    glow(q, 40, 17, "w", "l");
    glow(q, 48, 17, "w", "l");
  }, "Dica: às vezes tem uma sombra no canto da cozinha. Encoste nela."],
  message: ["IT'S ME", (q) => {
    q.rect(0, 0, 84, 50, "u").rect(0, 38, 84, 50, "p");
    put(q, itsMeSign(), 42, 46);
  }, "Dica: de vez em quando aparece uma placa na cozinha. Chegue perto."],
  golden: ["O dourado", (q) => {
    q.rect(0, 0, 84, 50, "p");
    put(q, crop(one(PIX["golden-fallen"]), 0, 0, 49, 40), 42, 50);
  }, "Dica: aperte o nariz do Freddy na tela inicial. Muitas vezes."],
  nightmare: ["Pesadelo", (q) => {
    q.rect(0, 0, 84, 50, "D");
    put(q, crop(fredbear(0), 0, 0, 55, 46), 42, 50);
  }, "Dica: se a pelúcia dourada aparecer, clique duas vezes nela."],
  phone: ["Telefone", (q) => {
    q.rect(0, 0, 84, 50, "r").shade(0, 0, 84, 50, "i", 0.5);
    put(q, PIX.phone[1], 42, 46);
  }, "Dica: nos primeiros níveis, atenda o telefone."],
  mystery: ["Pedido ???", (q) => {
    q.rect(0, 0, 84, 50, "V");
    label(q, "???", 42, 26, { by: 2, c: "y" });
    [12, 70].forEach((x) => q.rect(x, 18, x + 1, 30, "R").rect(x, 14, x + 1, 17, "y").px(x, 13, "o"));
  }, "Dica: tem um pedido sem nome por aí. Entregue."],
  name: ["1987", (q) => {
    q.rect(0, 0, 84, 50, "i").shade(0, 0, 84, 50, "k", 0.5);
    label(q, "1987", 42, 26, { by: 2, c: "y" });
  }, "Dica: o ano da festa também serve de nome."],
  news: ["Jornal", (q) => {
    q.rect(0, 0, 84, 50, "l");
    label(q, "GAZETA", 42, 8, { c: "E" });
    q.rect(6, 15, 78, 15, "k").rect(8, 19, 40, 44, "E").shade(8, 19, 40, 44, "e", 0.5);
    [20, 26, 32, 38, 44].forEach((y, i) => q.rect(45, y, 76 - (i % 2) * 8, y, "e"));
  }, "Dica: fique de olho no quadro de pedidos."],
};

// Foto com moldura branca, colada com fita. Sem achar, fica escura com um "?".
function photo(id, found) {
  const [name, draw] = PHOTOS[id];
  const p = new Pix(99, 82);
  const [x, y] = [49, 41];
  p.rect(x - 47, y - 37, x + 47, y + 38, "k").rect(x - 46, y - 36, x + 46, y + 36, found ? "w" : "h").rect(x - 42, y - 32, x + 42, y + 18, "k");
  if (found) p.stamp(scenePic(draw), x - 42, y - 32);
  else label(p, "?", x, y - 6, { by: 3, c: "p" });
  p.rect(x - 13, y - 41, x + 13, y - 34, found ? "y" : "s").shade(x - 13, y - 41, x + 13, y - 34, found ? "c" : "l", 0.5);
  return label(p, found ? t(name) : "???", x, y + 27, { c: found ? "k" : "n" });
}

// Miniatura de uma cena: uma faixa do quadro, encolhida
function thumb(art, width = 97, height = 32, top = 24) {
  const by = art.width / width;
  const q = new Pix(width, height);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) q.px(x, y, art.get(Math.floor(x * by), Math.min(art.height - 1, Math.floor(top + y * by))));
  }
  return q;
}

// As cenas do álbum, na ordem em que foram registradas
const albumScenes = () => Object.keys(CUTSCENES).filter((id) => CUTSCENES[id].album).sort((a, b) => rank(a) - rank(b));
function sceneThumb(id) {
  return picture(`album-${id}`, () => {
    const { frames, album } = CUTSCENES[id];
    const list = typeof frames === "function" ? frames({ crew: [] }) : frames;
    return thumb(one(PIX[list[album.frame].art()]));
  });
}

export function registerAlbumScene() {
  k.scene("album", ({ tab = "secrets", page = 0 } = {}) => {
    enterScene({ inGame: false });
    addBackdrop();
    addPanel(900, 456, k.vec2(CX, 264));
    const goTo = makeGoOnce();
    const back = () => goTo("menu");
    onBack(back);

    TABS.forEach(([id, text], i) => {
      addButton(t(text), k.vec2(356 + i * 162, 64), () => id !== tab && goTo("album", { tab: id }), {
        width: 156,
        height: 36,
        tone: id === tab ? "green" : "dim",
      });
    });
    // L1/R1 trocam de aba
    const at = TABS.findIndex(([id]) => id === tab);
    onTabs((step) => goTo("album", { tab: TABS[(at + step + TABS.length) % TABS.length][0] }));
    addButton(t("VOLTAR"), k.vec2(816, 460), back, { width: 212, height: 40, tone: "dim", first: tab === "secrets" });

    const found = foundSecrets();
    const seen = seenScenes();
    const scenes = albumScenes();
    const earned = earnedCertificates();
    const count = {
      secrets: `${found.length}/${SECRETS.length}`,
      scenes: `${scenes.filter((id) => seen.includes(id)).length}/${scenes.length}`,
      certificates: `${CERTIFICATES.filter((c) => earned[c.id]).length}/${CERTIFICATES.length}`,
    }[tab];
    // O primeiro que falta ganha a moldura amarela e a dica
    const next = SECRETS.find((id) => !found.includes(id));
    const hint = {
      secrets: next ? PHOTOS[next][2] : "Você achou todos os segredos!",
      scenes: "Escolha uma cena para ver de novo.",
      certificates: "Alguns liberam skins. Quais? Surpresa.",
    }[tab];

    // Mais de 12 cenas: páginas, com as setas do lado do VOLTAR
    const pages = Math.max(1, Math.ceil(scenes.length / PAGE));
    if (tab === "scenes" && pages > 1) {
      const flip = (step) => () => goTo("album", { tab, page: (page + step + pages) % pages });
      addButton(ICON.left, k.vec2(560, 460), flip(-1), { width: 52, height: 40, tone: "dim" });
      addButton(ICON.right, k.vec2(668, 460), flip(1), { width: 52, height: 40, tone: "dim" });
      k.add([k.z(20), { draw: () => drawText({ text: `${page + 1}/${pages}`, pos: k.vec2(614, 460), color: GRAY }) }]);
      k.onKeyPress(["q", "pageup"], flip(-1));
      k.onKeyPress(["e", "pagedown"], flip(1));
    }

    if (tab === "certificates") {
      CERTIFICATES.forEach((cert, i) => {
        const x = 172 + (i % 4) * 220;
        const y = 180 + Math.floor(i / 4) * 172;
        const has = Boolean(earned[cert.id]);
        const button = addButton("", k.vec2(x, y), () => has && openCertificate(cert.id), {
          width: 198,
          height: 154,
          tone: "dim",
          first: i === 0,
        });
        button.add([{ draw: () => drawSpriteAt(certCard(cert.id, has), -49 * PX, -38 * PX) }]);
      });
    }

    if (tab === "scenes") {
      scenes.slice(page * PAGE, (page + 1) * PAGE).forEach((id, i) => {
        const x = 172 + (i % 4) * 220;
        const y = 144 + Math.floor(i / 4) * 114;
        const open = seen.includes(id);
        const button = addButton("", k.vec2(x, y), () => open && goTo("cutscene", { ids: [id], next: { scene: "album", data: { tab: "scenes" } } }), {
          width: 208,
          height: 104,
          tone: "dim",
          first: i === 0,
        });
        button.add([
          {
            draw() {
              k.drawRect({ pos: k.vec2(-96, -44), width: 192, height: 62, color: C.ink });
              if (open) drawSpriteAt(sceneThumb(id), -97, -44);
              else drawText({ text: ICON.lock, pos: k.vec2(0, -12) });
              drawText({ text: open ? t(CUTSCENES[id].album.name) : "???", pos: k.vec2(0, 33), color: open ? C.white : C.haze, outline: open });
            },
          },
        ]);
      });
    }

    k.add([
      k.z(20),
      {
        draw() {
          drawText({ text: t("ÁLBUM"), pos: k.vec2(76, 64), anchor: "left", scale: 2, color: ORANGE });
          drawText({ text: count, pos: k.vec2(928, 64), anchor: "right", scale: 2, color: YELLOW });
          drawText({ text: t(hint), pos: k.vec2(76, 460), anchor: "left", color: tab === "secrets" ? YELLOW : GRAY });
          if (tab !== "secrets") return;
          SECRETS.forEach((id, i) => {
            const x = 172 + (i % 4) * 220;
            const y = 180 + Math.floor(i / 4) * 172;
            if (id === next) k.drawRect({ pos: k.vec2(x - 98, y - 78), width: 196, height: 158, color: C.yellow });
            drawSpriteAt(picture(`album-secret-${id}-${found.includes(id)}`, () => photo(id, found.includes(id))), x - 49 * PX, y - 41 * PX);
          });
        },
      },
    ]);
  });
}
