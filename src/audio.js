import { k } from "./engine.js";
import { settings, onSettingChange, VOLUME_MAX } from "./settings.js";
import { TRACKS, frequency, parseChannel } from "./music.js";
import { nightmareScream, PITCH } from "./nightmare-scream.js";

// ==================== AUDIO ====================
// Música e efeitos são gerados na hora, como num console antigo. A única gravação
// é o nariz do Freddy, que é o som do jogo original.
const ctx = k.audioCtx;

// No iPhone, a chave de silencioso cala o som de jogos na web. Como "playback"
// (o tipo dos vídeos), ele toca mesmo assim. Só existe no Safari do iOS 17 em diante.
if (navigator.audioSession) navigator.audioSession.type = "playback";

const master = ctx.createGain();
const musicBus = ctx.createGain();
const sfxBus = ctx.createGain();
// Segura o volume quando muitos efeitos tocam juntos
const limiter = ctx.createDynamicsCompressor();
musicBus.connect(master);
sfxBus.connect(master);
master.connect(limiter).connect(ctx.destination);

let muted = k.getData("muted", false);
export const isMuted = () => muted;

const curve = (v) => (v / VOLUME_MAX) ** 1.6;

function applyVolume() {
  master.gain.value = muted ? 0 : 0.9;
  musicBus.gain.value = curve(settings.music);
  sfxBus.gain.value = curve(settings.sfx);
}
applyVolume();
onSettingChange(applyVolume);

export function toggleMute() {
  muted = !muted;
  k.setData("muted", muted);
  applyVolume();
}

// ==================== SINTETIZADOR ====================
// Onda de pulso fina (25%), o som mais "videogame antigo" que existe
const pulseWave = (() => {
  const size = 32;
  const real = new Float32Array(size);
  const imag = new Float32Array(size);
  for (let n = 1; n < size; n++) {
    imag[n] = (2 / (n * Math.PI)) * Math.sin(n * Math.PI * 0.25);
  }
  return ctx.createPeriodicWave(real, imag);
})();

const noiseBuffer = (() => {
  const buffer = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
  const samples = buffer.getChannelData(0);
  // Segura cada valor por algumas amostras: chiado grosso, de 8 bits
  let value = 0;
  for (let i = 0; i < samples.length; i++) {
    if (i % 4 === 0) value = Math.random() * 2 - 1;
    samples[i] = value;
  }
  return buffer;
})();

function envelope(bus, at, length, gain) {
  const node = ctx.createGain();
  node.gain.setValueAtTime(0.0001, at);
  node.gain.exponentialRampToValueAtTime(gain, at + 0.006);
  node.gain.setValueAtTime(gain, at + Math.max(0.007, length * 0.55));
  node.gain.exponentialRampToValueAtTime(0.0001, at + length);
  node.connect(bus);
  return node;
}

// to: frequência final, para sons que sobem ou descem
function tone(bus, { at, freq, to, length, gain, wave = "square" }) {
  const osc = ctx.createOscillator();
  if (wave === "pulse") osc.setPeriodicWave(pulseWave);
  else osc.type = wave;
  osc.frequency.setValueAtTime(freq, at);
  if (to) osc.frequency.exponentialRampToValueAtTime(to, at + length);
  osc.connect(envelope(bus, at, length, gain));
  osc.start(at);
  osc.stop(at + length + 0.02);
  return osc;
}

function noise(bus, { at, length, gain, highpass = 0 }) {
  const src = ctx.createBufferSource();
  src.buffer = noiseBuffer;
  src.loop = true;
  let out = src;
  if (highpass) {
    const filter = ctx.createBiquadFilter();
    filter.type = "highpass";
    filter.frequency.value = highpass;
    out = src.connect(filter);
  }
  out.connect(envelope(bus, at, length, gain));
  src.start(at, Math.random() * 0.5);
  src.stop(at + length + 0.02);
}

// ==================== EFEITOS ====================
// Notas em sequência: [["C5", 0.08], ...]
function jingle(at, notes, { wave = "pulse", gain = 0.2 } = {}) {
  notes.forEach(([note, length]) => {
    if (note !== ".") tone(sfxBus, { at, freq: frequency(note), length: length * 1.1, gain, wave });
    at += length;
  });
}

// ---------- Cena da TV (src/story/tv.js) ----------
// Alto-falante pequeno de TV velha: corta os graves e os agudos. Um por som, que some sozinho.
function tvSpeaker(low, high, length) {
  const cut = ctx.createBiquadFilter();
  cut.type = "highpass";
  cut.frequency.value = low;
  const muffle = ctx.createBiquadFilter();
  muffle.type = "lowpass";
  muffle.frequency.value = high;
  cut.connect(muffle).connect(sfxBus);
  setTimeout(() => muffle.disconnect(), (length + 1) * 1000);
  return cut;
}
// Como jingle(), mas para um alto-falante
function melody(bus, at, notes, { wave, gain }) {
  notes.forEach(([note, length]) => {
    if (note !== ".") tone(bus, { at, freq: frequency(note), length: length * 1.05, gain, wave });
    at += length;
  });
}
const beats = (notes, beat) => notes.map(([note, n]) => [note, n * beat]);

// Musiquinha do comercial da pizzaria, alegre como propaganda dos anos 80
function tvJingle(at) {
  const speaker = tvSpeaker(260, 3200, 4.5);
  const lead = [["C5", 1], ["E5", 1], ["G5", 1], ["C6", 2], [".", 1], ["A5", 1], ["G5", 2], ["E5", 1], ["G5", 1], ["F5", 1], ["D5", 2], [".", 1],
    ["D5", 1], ["F5", 1], ["A5", 1], ["D6", 2], [".", 1], ["B5", 1], ["A5", 1], ["G5", 1], ["E5", 1], ["C6", 6]];
  const bass = [["C3", 2], ["G3", 2], ["C3", 2], ["G3", 2], ["F3", 2], ["C3", 2], ["G3", 2], ["G3", 2], ["D3", 2], ["A3", 2], ["G3", 2], ["D3", 2], ["G3", 2], ["G3", 2], ["C3", 4]];
  melody(speaker, at, beats(lead, 0.15), { wave: "pulse", gain: 0.2 });
  melody(speaker, at, beats(bass, 0.15), { wave: "triangle", gain: 0.3 });
  // Palminhas no tempo
  for (let i = 0; i < 24; i += 2) noise(speaker, { at: at + i * 0.15, length: 0.05, gain: 0.1, highpass: 1500 });
}

// Plantão do jornal: a vinheta e uma voz abafada, que não dá para entender
function tvNews(at) {
  const speaker = tvSpeaker(250, 2400, 5);
  melody(speaker, at, [["G4", 0.1], ["C5", 0.1], ["G5", 0.35]], { wave: "sawtooth", gain: 0.12 });
  melody(speaker, at, [["E4", 0.1], ["G4", 0.1], ["E5", 0.35]], { wave: "sawtooth", gain: 0.09 });
  // A voz, como atrás de uma parede: só os médios
  const voice = tvSpeaker(180, 750, 5);
  // Sempre as mesmas "palavras": de 2 a 5 sílabas, com pausas entre elas
  let seed = 7;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  let t = 0.75;
  while (t < 4.3) {
    const syllables = 2 + Math.floor(rand() * 4);
    for (let s = 0; s < syllables && t < 4.3; s++) {
      const length = 0.07 + rand() * 0.12;
      const freq = 105 + rand() * 45;
      tone(voice, { at: at + t, freq, to: freq * 0.85, length, gain: 0.34, wave: "sawtooth" });
      tone(voice, { at: at + t, freq: freq * 2, to: freq * 1.7, length, gain: 0.12, wave: "pulse" });
      t += length + 0.015;
    }
    t += 0.12 + rand() * 0.18;
  }
}

// A TV sai do ar: chiado e um zumbido descendo
function tvStatic(at) {
  const speaker = tvSpeaker(120, 6000, 3);
  noise(speaker, { at, length: 2.5, gain: 0.22 });
  tone(speaker, { at, freq: 92, to: 46, length: 0.7, gain: 0.25, wave: "sawtooth" });
}

let noseSound = null;
fetch("/audio/freddy-nose.mp3")
  .then((res) => res.arrayBuffer())
  .then((data) => ctx.decodeAudioData(data))
  .then((sound) => (noseSound = sound))
  // Sem internet para baixar: o nariz só amassa, sem barulho
  .catch(() => {});

const SFX = {
  // Telefone da parede (src/phone.js): duas campainhas rápidas, como os antigos
  ring: (at) =>
    [0, 1].forEach((r) => [...Array(10).keys()].forEach((i) => tone(sfxBus, { at: at + r * 0.5 + i * 0.035, freq: i % 2 ? 1180 : 940, length: 0.03, gain: 0.12 }))),
  // A risada do Fredbear, quando ele chega no pesadelo: três "ho" graves, cada vez mais baixos
  laugh: (at) =>
    [0, 0.24, 0.48].forEach((d, i) => tone(sfxBus, { at: at + d, freq: 150 - i * 14, to: 95 - i * 10, length: 0.2, gain: 0.32, wave: "sawtooth" })),
  // Botões
  blip: (at) => tone(sfxBus, { at, freq: 660, length: 0.05, gain: 0.1 }),
  start: (at) =>
    jingle(at, [["C5", 0.07], ["E5", 0.07], ["G5", 0.07], ["C6", 0.2]]),
  // Pegar ingrediente e mexer no forno
  interaction: (at) => tone(sfxBus, { at, freq: 420, to: 840, length: 0.09, gain: 0.16 }),
  oven: (at) => {
    noise(sfxBus, { at, length: 0.25, gain: 0.14, highpass: 900 });
    tone(sfxBus, { at, freq: 140, to: 300, length: 0.2, gain: 0.18, wave: "triangle" });
  },
  ding: (at) => jingle(at, [["E6", 0.08], ["B6", 0.22]], { wave: "triangle", gain: 0.3 }),
  deliver: (at) => jingle(at, [["B5", 0.07], ["E6", 0.3]], { gain: 0.18 }),
  error: (at) => {
    tone(sfxBus, { at, freq: 196, length: 0.13, gain: 0.2 });
    tone(sfxBus, { at: at + 0.14, freq: 131, length: 0.26, gain: 0.2 });
  },
  // O 87º aperto no nariz do Freddy do menu
  fart: (at) =>
    [...Array(9).keys()].forEach((i) =>
      tone(sfxBus, { at: at + i * 0.045, freq: 62 + (i % 2) * 22 - i * 2, length: 0.05, gain: 0.22, wave: "sawtooth" }),
    ),
  // Os suspeitos da loja (src/shop.js): buzina de palhaço, o grito de quem pegou a
  // forma quente sem luva e o cliente reclamando
  honk: (at) => {
    tone(sfxBus, { at, freq: 370, length: 0.09, gain: 0.1, wave: "sawtooth" });
    tone(sfxBus, { at: at + 0.1, freq: 294, length: 0.12, gain: 0.1, wave: "sawtooth" });
  },
  // Risadinha dos filhotes
  giggle: (at) =>
    [0, 0.09, 0.18].forEach((d, i) => tone(sfxBus, { at: at + d, freq: 900 + i * 120, to: 700 + i * 120, length: 0.07, gain: 0.08, wave: "triangle" })),
  // Passinho de pelúcia: um baque abafado
  patter: (at) => {
    tone(sfxBus, { at, freq: 110, to: 55, length: 0.06, gain: 0.14, wave: "triangle" });
    noise(sfxBus, { at, length: 0.03, gain: 0.05, highpass: 1800 });
  },
  yelp: (at) => tone(sfxBus, { at, freq: 700, to: 1500, length: 0.18, gain: 0.16, wave: "pulse" }),
  grumble: (at) =>
    [0, 0.16, 0.3].forEach((d, i) =>
      tone(sfxBus, { at: at + d, freq: 150 - i * 15, to: 120 - i * 15, length: 0.13, gain: 0.16, wave: "sawtooth" }),
    ),
  // Carimbo batendo no papel (a carta de demissão)
  stamp: (at) => {
    tone(sfxBus, { at, freq: 140, to: 45, length: 0.14, gain: 0.5, wave: "triangle" });
    noise(sfxBus, { at, length: 0.07, gain: 0.22, highpass: 500 });
  },
  trash: (at) => {
    tone(sfxBus, { at, freq: 320, to: 90, length: 0.16, gain: 0.18 });
    noise(sfxBus, { at: at + 0.1, length: 0.12, gain: 0.16 });
  },
  hurt: (at) => {
    noise(sfxBus, { at, length: 0.22, gain: 0.3 });
    tone(sfxBus, { at, freq: 280, to: 50, length: 0.3, gain: 0.24 });
  },
  star: (at) =>
    jingle(at, [["G5", 0.06], ["C6", 0.06], ["E6", 0.06], ["G6", 0.24]]),
  // Taylor mirando: dois cacarejos subindo
  cluck: (at) =>
    [0, 0.13, 0.26].forEach((d, i) =>
      tone(sfxBus, { at: at + d, freq: 480 + i * 160, to: 900 + i * 200, length: 0.1, gain: 0.16, wave: "pulse" }),
    ),
  // Gancho arrastando no metal
  hook: (at) => {
    noise(sfxBus, { at, length: 0.7, gain: 0.12, highpass: 4500 });
    tone(sfxBus, { at, freq: 1900, to: 2700, length: 0.6, gain: 0.05, wave: "sawtooth" });
    tone(sfxBus, { at: at + 0.55, freq: 900, to: 380, length: 0.25, gain: 0.12, wave: "pulse" });
  },
  // Mola da caixinha
  spring: (at) =>
    [0, 0.09, 0.18, 0.27].forEach((d, i) =>
      tone(sfxBus, { at: at + d, freq: 260 + i * 90, to: 620 + i * 120, length: 0.09, gain: 0.2, wave: "triangle" }),
    ),
  // Choque no som do Riff
  shock: (at) => {
    tone(sfxBus, { at, freq: 120, to: 70, length: 0.16, gain: 0.22, wave: "sawtooth" });
    noise(sfxBus, { at, length: 0.1, gain: 0.12, highpass: 2500 });
  },
  // Golpe do Khalid: a lâmina corta o ar, bate no metal, e ele mia
  meow: (at) => {
    noise(sfxBus, { at, length: 0.14, gain: 0.2, highpass: 3500 });
    tone(sfxBus, { at: at + 0.06, freq: 3100, to: 2500, length: 0.3, gain: 0.08, wave: "triangle" });
    tone(sfxBus, { at: at + 0.1, freq: 560, to: 980, length: 0.14, gain: 0.16, wave: "pulse" });
    tone(sfxBus, { at: at + 0.24, freq: 980, to: 430, length: 0.3, gain: 0.16, wave: "pulse" });
  },
  // Toddy: três latidos agudos de cachorro pequeno
  woof: (at) =>
    [0, 0.34, 0.68].forEach((delay) => {
      noise(sfxBus, { at: at + delay, length: 0.06, gain: 0.16, highpass: 900 });
      tone(sfxBus, { at: at + delay, freq: 360, to: 620, length: 0.05, gain: 0.22, wave: "pulse" });
      tone(sfxBus, { at: at + delay + 0.05, freq: 620, to: 240, length: 0.11, gain: 0.22, wave: "pulse" });
    }),
  // Pablin: canta quando chega, bica, e derrete o coração da Taylor
  crow: (at) =>
    [[520, 700, 0.12], [700, 760, 0.1], [760, 1080, 0.16], [1080, 520, 0.5]].reduce((start, [freq, to, length]) => {
      tone(sfxBus, { at: start, freq, to, length, gain: 0.15, wave: "sawtooth" });
      return start + length + 0.03;
    }, at),
  peck: (at) =>
    [0, 0.11, 0.22].forEach((delay) => {
      noise(sfxBus, { at: at + delay, length: 0.03, gain: 0.25, highpass: 1800 });
      tone(sfxBus, { at: at + delay, freq: 900, to: 420, length: 0.06, gain: 0.16, wave: "square" });
    }),
  love: (at) =>
    [659, 784, 988, 1319].forEach((freq, i) =>
      tone(sfxBus, { at: at + i * 0.1, freq, length: i === 3 ? 0.45 : 0.12, gain: 0.14, wave: "triangle" }),
    ),
  // Moedinhas caindo
  coins: (at) =>
    [2093, 2794, 2349, 3136].forEach((freq, i) =>
      tone(sfxBus, { at: at + i * 0.07, freq, length: i === 3 ? 0.25 : 0.08, gain: 0.16, wave: "triangle" }),
    ),
  nose: (at) => {
    if (!noseSound) return;
    const src = ctx.createBufferSource();
    const volume = ctx.createGain();
    src.buffer = noseSound;
    volume.gain.value = 0.5;
    src.connect(volume).connect(sfxBus);
    // Pula o silêncio do começo do arquivo, para apitar na hora do clique
    src.start(at, 0.07);
  },
  // Interferência das aparições (src/secrets.js)
  glitch: (at) => {
    noise(sfxBus, { at, length: 0.4, gain: 0.14, highpass: 1500 });
    tone(sfxBus, { at, freq: 92, to: 46, length: 0.7, gain: 0.2, wave: "sawtooth" });
  },
  tick: (at) => tone(sfxBus, { at, freq: 990, length: 0.04, gain: 0.12 }),
  // Pizza começando a queimar
  beep: (at) =>
    [0, 0.14].forEach((d) => tone(sfxBus, { at: at + d, freq: 1320, length: 0.09, gain: 0.14 })),
  // Guitarra do coelho: a mesma frase em três vozes (tônica, quinta e oitava)
  riff: (at) => {
    const phrase = [
      ["E", 0.15], [".", 0.05], ["E", 0.15], ["G", 0.2], ["E", 0.15], ["A", 0.3], ["G", 0.2],
      ["E", 0.15], [".", 0.05], ["E", 0.15], ["B", 0.2], ["A", 0.2], ["G", 0.2], ["E", 0.6],
    ];
    const fifth = { E: "B2", G: "D3", A: "E3", B: "F#3" };
    const voices = [(n) => `${n}2`, (n) => fifth[n], (n) => `${n}3`];
    voices.forEach((voice) => {
      const notes = phrase.map(([n, length]) => [n === "." ? n : voice(n), length]);
      jingle(at, notes, { wave: "sawtooth", gain: 0.08 });
    });
  },
  // Energia caindo antes do apagão
  powerdown: (at) => {
    tone(sfxBus, { at, freq: 240, to: 35, length: 1.3, gain: 0.2, wave: "sawtooth" });
    noise(sfxBus, { at, length: 0.3, gain: 0.08, highpass: 2000 });
  },
  levelComplete: (at) =>
    jingle(at, [
      ["C5", 0.1], ["E5", 0.1], ["G5", 0.1], ["C6", 0.2],
      ["A5", 0.1], ["C6", 0.1], ["E6", 0.45],
    ]),
  tvJingle,
  tvNews,
  tvStatic,
  victory: (at) =>
    jingle(at, [
      ["G5", 0.12], ["G5", 0.12], ["G5", 0.12], ["C6", 0.36], ["G5", 0.24], ["A5", 0.12],
      ["A5", 0.12], ["A5", 0.12], ["D6", 0.36], ["B5", 0.24], ["C6", 0.12], ["E6", 0.12],
      ["G6", 0.7],
    ]),
};

export function playSfx(name) {
  if (muted) return;
  SFX[name]?.(ctx.currentTime + 0.005);
}

// ---------- Grito do jumpscare ----------
// Corta o topo da onda, como um alto-falante estourado
const torn = Float32Array.from({ length: 1024 }, (_, i) => Math.tanh((i / 511.5 - 1) * 7));

// Uma pancada grave e, por cima, quatro vozes desafinadas que sobem de repente e
// rasgam. O tremor rápido no volume é o que faz um grito soar como perigo.
// A música some na hora, e o fim é seco.
// Grito dos nightmares (src/nightmare-scream.js): o mesmo para todos, só a altura muda.
// Passa pelo volume dos efeitos, e a música some enquanto ele dura.
export function playNightmareScream(who, duration = 1.1) {
  if (muted) return;
  const at = ctx.currentTime + 0.005;
  musicBus.gain.setValueAtTime(0, at);
  musicBus.gain.setValueAtTime(0, at + duration);
  musicBus.gain.linearRampToValueAtTime(curve(settings.music), at + duration + 0.4);
  nightmareScream(ctx, sfxBus, { at, duration, pitch: PITCH[who] ?? 1 });
}

export function playScreech(duration = 1.3) {
  if (muted) return;
  const at = ctx.currentTime + 0.005;
  const end = at + duration;

  musicBus.gain.setValueAtTime(0, at);
  musicBus.gain.setValueAtTime(0, end);
  musicBus.gain.linearRampToValueAtTime(curve(settings.music), end + 0.4);

  tone(sfxBus, { at, freq: 170, to: 30, length: Math.min(0.6, duration), gain: 0.7, wave: "triangle" });

  const volume = ctx.createGain();
  volume.gain.setValueAtTime(0.0001, at);
  volume.gain.exponentialRampToValueAtTime(0.75, at + 0.02);
  volume.gain.setValueAtTime(0.75, end - 0.05);
  volume.gain.linearRampToValueAtTime(0, end);
  volume.connect(sfxBus);

  const tremor = ctx.createGain();
  tremor.gain.value = 0.6;
  tremor.connect(volume);

  const mouth = ctx.createBiquadFilter();
  mouth.type = "bandpass";
  mouth.Q.value = 0.7;
  mouth.frequency.setValueAtTime(900, at);
  mouth.frequency.exponentialRampToValueAtTime(2600, at + 0.09);
  mouth.frequency.exponentialRampToValueAtTime(1500, end);
  mouth.connect(tremor);

  const throat = ctx.createWaveShaper();
  throat.curve = torn;
  throat.connect(mouth);

  const run = (node) => {
    node.start(at);
    node.stop(end + 0.02);
    return node;
  };
  const shaker = (freq, amount, target) => {
    const osc = ctx.createOscillator();
    const depth = ctx.createGain();
    osc.frequency.value = freq;
    depth.gain.value = amount;
    osc.connect(depth).connect(target);
    run(osc);
  };
  shaker(67, 0.4, tremor.gain);

  [1, 1.07, 1.48, 2.17].forEach((ratio, i) => {
    const voice = ctx.createOscillator();
    const level = ctx.createGain();
    voice.type = "sawtooth";
    voice.frequency.setValueAtTime(380 * ratio, at);
    voice.frequency.exponentialRampToValueAtTime(1080 * ratio, at + 0.08);
    voice.frequency.setValueAtTime(1080 * ratio, at + duration * 0.45);
    voice.frequency.exponentialRampToValueAtTime(520 * ratio, end);
    shaker(23 + i * 6, 90 * ratio, voice.frequency);
    level.gain.value = 0.3;
    voice.connect(level).connect(throat);
    run(voice);
  });

  noise(sfxBus, { at, length: duration, gain: 0.3, highpass: 1800 });
}

// ==================== TOCADOR DE MÚSICA ====================
const LOOKAHEAD = 0.25;
const parsed = Object.fromEntries(
  Object.entries(TRACKS).map(([name, track]) => {
    const channels = track.channels.map((c) => ({ ...c, ...parseChannel(c) }));
    return [name, { ...track, channels, total: Math.max(...channels.map((c) => c.total)) }];
  }),
);

let track = null;
let trackName = "";
let trackBus = null;
let speed = 1;
let pitch = 1;
let step = 0;
let nextStepAt = 0;

const DRUMS = {
  k: (bus, at, gain) =>
    tone(bus, { at, freq: 150, to: 45, length: 0.12, gain: gain * 2.2, wave: "triangle" }),
  s: (bus, at, gain) => noise(bus, { at, length: 0.12, gain, highpass: 700 }),
  h: (bus, at, gain) => noise(bus, { at, length: 0.04, gain: gain * 0.5, highpass: 5000 }),
};

function scheduleStep(at, stepLength) {
  track.channels.forEach(({ notes, total, wave, gain }) => {
    const local = step % total;
    const hit = notes.find((n) => n.step === local);
    if (!hit) return;
    if (wave === "noise") {
      DRUMS[hit.note](trackBus, at, gain);
      return;
    }
    tone(trackBus, {
      at,
      freq: frequency(hit.note) * pitch,
      length: hit.length * stepLength * 0.95,
      gain,
      wave,
    });
  });
}

function pump() {
  // Parado até o primeiro toque na tela: o navegador ainda não liberou o som
  if (!track || ctx.state !== "running") return;
  const now = ctx.currentTime;
  // Ficou para trás (aba escondida, travada): recomeça daqui, sem atropelar notas
  if (nextStepAt < now) nextStepAt = now + 0.05;
  while (nextStepAt < now + LOOKAHEAD) {
    const stepLength = 60 / (track.bpm * speed) / 4;
    scheduleStep(nextStepAt, stepLength);
    nextStepAt += stepLength;
    step = (step + 1) % track.total;
  }
}
setInterval(pump, 60);

// Pedir a trilha que já está tocando não recomeça ela; null para a música
export function playMusic(name) {
  speed = 1;
  pitch = 1;
  if (name === trackName) return;
  trackName = name;
  track = name ? parsed[name] : null;
  step = 0;
  nextStepAt = 0;
  // Cala as notas já agendadas da trilha anterior
  if (trackBus) {
    const old = trackBus;
    old.gain.setTargetAtTime(0, ctx.currentTime, 0.03);
    setTimeout(() => old.disconnect(), 400);
  }
  trackBus = ctx.createGain();
  trackBus.connect(musicBus);
}

export function setMusicSpeed(value) {
  speed = value;
}

// 1 é o tom normal; abaixo disso a música desafina para o grave
export function setMusicPitch(value) {
  pitch = value;
}

// O navegador só libera áudio depois de uma interação, então tentamos de novo a cada gesto
// (no iPhone, trocar de aba ou bloquear a tela deixa o som "interrupted", e não "suspended")
export const unlockAudio = () => {
  if (ctx.state !== "running" && !document.hidden) ctx.resume().catch(() => {});
};
["click", "touchend", "keydown"].forEach((event) => window.addEventListener(event, unlockAudio));
