import { CUTSCENES } from "../story.js";
import { picture } from "./kit.js";
import { show, broken, whereIs, boss, storage, mask, served, stare } from "./opening.js";
import { card, taylorIn, boxIn, riffIn, turboIn, coveClosed, covePeek, coveOut } from "./arrivals.js";
import { ACTORS } from "../sprites.js";
import { clock, six, ring, unmask, dinner } from "./ending.js";
import { worker } from "./art.js";

// ==================== AS CUTSCENES DA HISTÓRIA ====================
// Cada quadro: { art, text, small, time, sfx, music, windDown, full } (src/scenes/cutscene.js).
// frames(ctx) recebe { crew }: na História com mais gente, [skin, cor] de cada pessoa.

// ---------- Abertura: antes do nível 1 ----------
// Começa como um comercial alegre e vai ficando estranha.
CUTSCENES.opening = {
  // No álbum: o nome e o quadro da miniatura
  album: { name: "Abertura", frame: 0 },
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

// ---------- Chegadas: no começo dos níveis 1 a 5 ----------
// Uma cena curta e o cartão com o nome. Ficam no lugar do aviso de texto do nível.
const named = (id, actor, name, look) => () => picture(`arrival-${id}-card`, () => card(actor(), name, look));
const ARRIVALS = [
  {
    id: "taylor",
    level: 1,
    frames: [
      { art: () => picture("arrival-taylor", taylorIn), text: "Alguém está vindo do salão.", time: 2, sfx: "cluck" },
      { art: named("taylor", () => ACTORS.taylor[0], "TAYLOR", { rays: ["d", "b", "K", "o"], color: "y", foot: 192 }), text: "Ela corre atrás de você. Não deixa encostar!", time: 2.4, sfx: "star" },
    ],
  },
  {
    id: "caixinha",
    level: 2,
    frames: [
      { art: () => picture("arrival-caixinha", boxIn), text: "Plim... plim... plim...", time: 2, sfx: "spring" },
      { art: named("caixinha", () => ACTORS.caixinha[5], "CAIXINHA", { rays: ["V", "D", "k", "v"], color: "w", at: 120, foot: 200 }), text: "Tranca as estações e dá susto!", time: 2.4, sfx: "star" },
    ],
  },
  {
    id: "riff",
    level: 3,
    frames: [
      { art: () => picture("arrival-riff", riffIn), text: "Um, dois... um, dois, três, quatro!", time: 2, sfx: "riff" },
      { art: named("riff", () => ACTORS.riff[7], "RIFF", { rays: ["i", "m", "k", "r"], color: "v", foot: 200 }), text: "O som da guitarra não deixa passar!", time: 2.4, sfx: "star" },
    ],
  },
  {
    id: "turbo",
    level: 4,
    frames: [
      { art: () => picture("arrival-turbo", turboIn), text: "Olha a frente!", time: 2, sfx: "beep" },
      { art: named("turbo", () => ACTORS.turbo[1], "TURBO", { rays: ["B", "N", "k", "Y"], color: "R", foot: 194 }), text: "Saia da frente quando a faixa piscar!", time: 2.4, sfx: "star" },
    ],
  },
  {
    id: "gancho",
    level: 5,
    frames: [
      { art: () => picture("arrival-cove", coveClosed), text: "Pirate Cove. Faz tempo que ninguém abre.", time: 1.8 },
      { art: () => picture("arrival-cove-peek", covePeek), text: "A luz apagou.", time: 1.5, sfx: "powerdown" },
      { art: () => picture("arrival-cove-out", coveOut), text: "Ele não está mais fora de serviço.", time: 1.6, sfx: "hook" },
      { art: named("gancho", () => ACTORS.gancho[3], "GANCHO", { rays: ["m", "k", "k", "i"], color: "t", foot: 200 }), text: "Quando a luz apaga, ele sai para caçar.", time: 2.4, sfx: "star" },
    ],
  },
];
const NAMES = { taylor: "Taylor", caixinha: "Caixinha", riff: "Riff", turbo: "Turbo", gancho: "Gancho" };
ARRIVALS.forEach(({ id, level, frames }) => {
  CUTSCENES[`arrival-${id}`] = { before: level, arrival: true, frames, album: { name: NAMES[id], frame: frames.length - 1 } };
});

// ---------- Final do nível 10: antes da tela de vitória ----------
// Antes do nível 11: o turno acabou, mas o gerente aparece na porta
CUTSCENES.overtime = {
  before: 11,
  album: { name: "Hora extra", frame: 0 },
  frames: [
    {
      art: () => picture("overtime-boss", () => boss(worker({ back: true, costume: true }))),
      text: "\"Dá para ficar mais um pouquinho?\"",
      small: "Hora extra não remunerada.",
      time: 4.5,
    },
  ],
};

CUTSCENES["ending-10"] = {
  after: 10,
  album: { name: "6:00", frame: 1 },
  frames: [
    { art: () => picture("ending-559", () => clock("559", false)), text: "Falta só um minuto para o turno acabar...", time: 2, sfx: "tick" },
    { art: () => picture("ending-600", six), text: "6 da manhã! O turno acabou e você sobreviveu!", time: 3.2, sfx: "ding" },
    { art: () => picture("ending-ring", ring), text: "A banda cerca o cozinheiro. E agora?", time: 3, sfx: "beep" },
    { art: () => picture("ending-unmask", unmask), text: "Ele tira a cabeça da fantasia. Era um funcionário o tempo todo!", time: 3.6, sfx: "star" },
    { art: () => picture("ending-dinner", dinner), text: "Em vez de atacar, a banda chama ele para comer pizza. Fim!", time: 4, sfx: "levelComplete" },
  ],
};
