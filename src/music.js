// ==================== MÚSICAS (chiptune) ====================
// Cada trilha é uma lista de canais. Um canal é uma fila de passos separados por
// espaço: "A4" toca a nota, "-" segura a anterior, "." é silêncio.
// Na bateria (noise): k = bumbo, s = caixa, h = chimbal.
const repeat = (part, times) => Array(times).fill(part).join(" ");

const BASS_A = "A2 . A2 A2 . A2 . A2 A2 . A2 A2 . G2 . E2";
const BASS_F = "F2 . F2 F2 . F2 . F2 F2 . F2 F2 . E2 . D2";
const BASS_C = "C3 . C3 C3 . C3 . C3 C3 . C3 C3 . B2 . G2";
const BASS_G = "G2 . G2 G2 . G2 . G2 G2 . G2 G2 . F2 . E2";
const BASS_D = "D3 . D3 D3 . D3 . D3 D3 . D3 D3 . C3 . A2";
const BASS_E = "E2 . E2 E2 . E2 . E2 G#2 . G#2 G#2 . B2 . E2";

const arp = (a, b, c) => repeat(`${a} . ${b} . ${c} . ${b} .`, 2);

export const TRACKS = {
  // Cozinha: corrida, em lá menor
  kitchen: {
    bpm: 128,
    channels: [
      {
        wave: "pulse",
        gain: 0.16,
        steps: [
          "A4 - C5 - E5 - D5 C5 B4 - C5 - A4 - . .",
          "A4 - C5 - F5 - E5 D5 C5 - D5 - A4 - . .",
          "G4 - C5 - E5 - G5 E5 D5 - C5 - E5 - . .",
          "D5 - B4 - G4 - B4 D5 E5 - D5 - B4 - . .",
          "A4 - C5 - E5 - A5 G5 E5 - C5 - E5 - . .",
          "F5 - D5 - A4 - D5 F5 E5 - D5 - F5 - . .",
          "E5 - B4 - G#4 - B4 D5 C5 - B4 - G#4 - B4 .",
          "A4 - . A4 . . A4 - E5 - D5 - B4 - G#4 -",
        ],
      },
      {
        wave: "square",
        gain: 0.05,
        steps: [
          arp("A4", "C5", "E5"),
          arp("F4", "A4", "C5"),
          arp("G4", "C5", "E5"),
          arp("G4", "B4", "D5"),
          arp("A4", "C5", "E5"),
          arp("A4", "D5", "F5"),
          arp("G#4", "B4", "E5"),
          arp("A4", "C5", "E5"),
        ],
      },
      {
        wave: "triangle",
        gain: 0.34,
        steps: [BASS_A, BASS_F, BASS_C, BASS_G, BASS_A, BASS_D, BASS_E, BASS_A],
      },
      {
        wave: "noise",
        gain: 0.2,
        steps: [
          repeat("k . h . s . h . k k h . s . h h", 7),
          "k . h . s . h . k . s . s s s s",
        ],
      },
    ],
  },

  // Menu: caixinha de música desafinada, em três tempos
  menu: {
    bpm: 92,
    channels: [
      {
        wave: "triangle",
        gain: 0.3,
        steps: [
          "E5 - - - C5 - A4 - - - . .",
          "D5 - - - B4 - G#4 - - - . .",
          "C5 - B4 - A4 - F5 - - - E5 -",
          "E5 - - - - - . . . . . .",
          "A5 - - - E5 - C5 - - - . .",
          "G5 - - - D5 - B4 - - - . .",
          "F5 - E5 - D5 - C5 - B4 - G#4 -",
          "A4 - - - - - . . . . . .",
        ],
      },
      {
        wave: "pulse",
        gain: 0.05,
        steps: [
          ". . C4 . E4 . . . C4 . E4 .",
          ". . B3 . D4 . . . B3 . D4 .",
          ". . C4 . F4 . . . A3 . D4 .",
          ". . G#3 . B3 . . . G#3 . D4 .",
          ". . C4 . E4 . . . C4 . E4 .",
          ". . B3 . D4 . . . B3 . G4 .",
          ". . A3 . D4 . . . G#3 . D4 .",
          ". . C4 . E4 . . . C4 . E4 .",
        ],
      },
      {
        wave: "triangle",
        gain: 0.26,
        steps: [
          "A2 - - . . . A2 - - . . .",
          "E2 - - . . . E2 - - . . .",
          "F2 - - . . . D2 - - . . .",
          "E2 - - . . . E2 - - . . .",
          "A2 - - . . . A2 - - . . .",
          "G2 - - . . . G2 - - . . .",
          "D2 - - . . . E2 - - . . .",
          "A2 - - . . . A2 - - . . .",
        ],
      },
    ],
  },

  // Apagão: a Marcha do Toreador (Bizet, 1875), que o Freddy toca no escuro
  blackout: {
    bpm: 88,
    channels: [
      {
        wave: "triangle",
        gain: 0.34,
        steps: [
          "C5 - - D5 C5 - A4 - A4 - - G4 A4 - Bb4 -",
          "A4 - - - . . . . Bb4 - - G4 C5 - - -",
          "A4 - - - F4 - - D4 G4 - - - C4 - - -",
          ". . . . G4 - - G4 D5 - C5 - Bb4 - A4 -",
          "G4 - A4 - Bb4 - A4 - . . . . . . . .",
        ],
      },
    ],
  },

  // Show da abertura (src/story/scenes.js): jingle de comercial, em dó maior.
  // Na pane, a cutscene desafina e desacelera até parar (setMusicPitch, src/audio.js).
  show: {
    bpm: 132,
    channels: [
      {
        wave: "pulse",
        gain: 0.15,
        steps: [
          "C5 - E5 - G5 - E5 - C5 - E5 - G5 - - -",
          "A5 - G5 - F5 - E5 - D5 - - - . . . .",
          "B4 - D5 - F5 - D5 - B4 - D5 - F5 - - -",
          "G5 - F5 - E5 - D5 - C5 - - - . . . .",
        ],
      },
      {
        wave: "triangle",
        gain: 0.32,
        steps: [
          "C3 . G2 . C3 . G2 . C3 . G2 . C3 . G2 .",
          "F2 . C3 . F2 . C3 . G2 . D3 . G2 . D3 .",
          "G2 . D3 . G2 . D3 . G2 . D3 . G2 . D3 .",
          "C3 . G2 . E2 . G2 . C3 . . . C3 . . .",
        ],
      },
      {
        wave: "noise",
        gain: 0.18,
        steps: [repeat("k . h . s . h . k . h . s . h h", 4)],
      },
    ],
  },
};

const SEMITONES = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

export function frequency(note) {
  const [, letter, accidental, octave] = /^([A-G])([#b]?)(\d)$/.exec(note);
  const shift = accidental === "#" ? 1 : accidental === "b" ? -1 : 0;
  const midi = SEMITONES[letter] + shift + (Number(octave) + 1) * 12;
  return 440 * 2 ** ((midi - 69) / 12);
}

// Transforma o texto em notas: [{ step, note, length }]
export function parseChannel(channel) {
  const steps = channel.steps.join(" ").split(/\s+/);
  const notes = [];
  steps.forEach((token, step) => {
    if (token === ".") return;
    if (token === "-") {
      if (notes.length) notes[notes.length - 1].length++;
      return;
    }
    notes.push({ step, note: token, length: 1 });
  });
  return { notes, total: steps.length };
}
