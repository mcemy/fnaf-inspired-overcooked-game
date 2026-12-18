import { k } from "./engine.js";

// ==================== AUDIO ====================
k.loadMusic("bgm", "/audio/musica-de-fundo.mp3");
k.loadSound("start", "/audio/botao-iniciar.mp3");
k.loadSound("interaction", "/audio/interacao-item-forno.mp3");
k.loadSound("error", "/audio/erro-receita.mp3");
k.loadSound("levelComplete", "/audio/level-complete.wav");
k.loadSound("victory", "/audio/kids-cheering.mp3");

let muted = k.getData("muted", false);
let music = null;

export const isMuted = () => muted;

export function playSfx(name) {
  if (name === "beep") {
    playBeep();
    return;
  }
  if (name === "powerdown") {
    playPowerDown();
    return;
  }
  k.play(name, { volume: 0.8 });
}

// O navegador só libera áudio depois de uma interação, então tentamos de novo a cada gesto
export function startMusic() {
  k.audioCtx.resume();
  if (!music) {
    music = k.play("bgm", { loop: true, volume: 0.35 });
  } else if (music.paused) {
    music.paused = false;
  }
}

window.addEventListener("click", startMusic);
window.addEventListener("touchend", startMusic);
window.addEventListener("keydown", startMusic);

function applyVolume() {
  k.setVolume(muted ? 0 : 1);
}

export function toggleMute() {
  muted = !muted;
  k.setData("muted", muted);
  applyVolume();
}

applyVolume();

// Grito sintetizado do jumpscare
export function playScreech(duration = 1.3) {
  if (muted) return;

  const ctx = k.audioCtx;
  const now = ctx.currentTime;

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(0.35, now + 0.03);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
  gain.connect(ctx.destination);

  const osc = ctx.createOscillator();
  osc.type = "sawtooth";
  osc.frequency.setValueAtTime(900, now);
  osc.frequency.exponentialRampToValueAtTime(160, now + duration);

  const wobble = ctx.createOscillator();
  wobble.frequency.value = 38;
  const wobbleGain = ctx.createGain();
  wobbleGain.gain.value = 260;
  wobble.connect(wobbleGain).connect(osc.frequency);

  const noise = ctx.createBufferSource();
  const buffer = ctx.createBuffer(1, ctx.sampleRate * duration, ctx.sampleRate);
  const samples = buffer.getChannelData(0);
  for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
  noise.buffer = buffer;
  const noiseGain = ctx.createGain();
  noiseGain.gain.value = 0.4;

  osc.connect(gain);
  noise.connect(noiseGain).connect(gain);
  [osc, wobble, noise].forEach((node) => {
    node.start(now);
    node.stop(now + duration);
  });
}

// Bipe duplo de alerta (pizza começando a queimar)
export function playBeep() {
  if (muted) return;

  const ctx = k.audioCtx;
  const now = ctx.currentTime;
  [0, 0.14].forEach((offset) => {
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now + offset);
    gain.gain.exponentialRampToValueAtTime(0.12, now + offset + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + offset + 0.09);
    gain.connect(ctx.destination);

    const osc = ctx.createOscillator();
    osc.type = "square";
    osc.frequency.value = 1320;
    osc.connect(gain);
    osc.start(now + offset);
    osc.stop(now + offset + 0.1);
  });
}

// Energia caindo antes do apagão
export function playPowerDown() {
  if (muted) return;

  const ctx = k.audioCtx;
  const now = ctx.currentTime;
  const duration = 1.3;

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(0.16, now + 0.05);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
  gain.connect(ctx.destination);

  const osc = ctx.createOscillator();
  osc.type = "sawtooth";
  osc.frequency.setValueAtTime(240, now);
  osc.frequency.exponentialRampToValueAtTime(35, now + duration);
  osc.connect(gain);
  osc.start(now);
  osc.stop(now + duration);
}
