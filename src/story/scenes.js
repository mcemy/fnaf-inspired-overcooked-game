import { CUTSCENES } from "../story.js";
import { picture } from "./kit.js";
import { show, broken, whereIs, boss, storage, mask, served, stare } from "./opening.js";

// ==================== AS CUTSCENES DA HISTÓRIA ====================
// Cada quadro: { art, text, small, time, sfx, music, windDown } (src/scenes/cutscene.js).
// frames(ctx) recebe { crew }: na História com mais gente, [skin, cor] de cada pessoa.

// ---------- Abertura: antes do nível 1 ----------
// Começa como um comercial alegre e vai ficando estranha.
CUTSCENES.opening = {
  before: 1,
  frames: ({ crew }) => {
    const desk = crew
      ? picture(`opening-crew-${crew.map((c) => c.join(":")).join("-")}`, () => storage(false, crew))
      : picture("opening-storage", () => storage(false));
    const eyes = crew ? null : picture("opening-eyes", () => storage(true));
    const stored = crew ? "Tem uma para cada um. Não briguem." : "Está meio velha, mas serve.";
    return [
      { art: () => picture("opening-show", show), text: "Boas notícias! A pizzaria mais divertida da cidade está de volta!", time: 4.5, music: "show" },
      { art: () => picture("opening-broken", broken), text: "Bem-vindos à... à... à... à...", time: 3.2, sfx: "shock", windDown: true },
      { art: () => picture("opening-where", whereIs), time: 2.6 },
      {
        art: () => picture("opening-boss", boss),
        text: "\"O Freddy quebrou, a cozinha está sem ninguém e tem mesa esperando. Veste isso.\"",
        small: "A pizzaria não se responsabiliza por nada.",
        time: 5,
      },
      { art: () => desk, text: stored, time: 2.2 },
      // Dois olhos dourados acendem por um instante, no escuro do fundo
      ...(eyes ? [{ art: () => eyes, text: stored, time: 0.45 }, { art: () => desk, text: stored, time: 1 }] : [{ art: () => desk, text: stored, time: 1.4 }]),
      // A cabeça desce sobre a tela
      ...[150, 90, 40].map((drop) => ({ art: () => picture(`opening-mask-${drop}`, () => mask(drop)), time: 0.12 })),
      { art: () => picture("opening-mask", () => mask(0)), text: "É escuro aqui dentro. E tem cheiro de queijo.", time: 3.4 },
      { art: () => picture("opening-served", served), text: "\"O Freddy voltou!\"", time: 3, sfx: "levelComplete" },
      { art: () => picture("opening-stare", stare), text: "...", time: 3 },
    ];
  },
};
