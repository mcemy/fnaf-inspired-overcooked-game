// ==================== GRITO DOS NIGHTMARES ====================
// Gerado na hora, como os outros sons. Cinco camadas, todas começando de uma vez:
// pancada grave, guincho que falha, rugido, chiado cortado e dentes de metal batendo.
// O que assusta é o tremor rápido (entre 30 e 80 vezes por segundo) e os saltos sem ritmo.
const curveOf = (force) => Float32Array.from({ length: 1024 }, (_, i) => Math.tanh((i / 511.5 - 1) * force));

// pitch: 1 é o normal; menor é mais grave (Fredbear), maior é mais agudo (cupcake)
export function nightmareScream(ctx, out, { at = ctx.currentTime + 0.005, duration = 1.1, pitch = 1, gain = 1 } = {}) {
  const end = at + duration;
  const run = (node, from = at, to = end + 0.02) => {
    node.start(from);
    node.stop(to);
    return node;
  };
  const gainNode = (value, target) => {
    const node = ctx.createGain();
    node.gain.value = value;
    node.connect(target);
    return node;
  };
  const filter = (type, freq, q, target) => {
    const node = ctx.createBiquadFilter();
    node.type = type;
    node.frequency.value = freq;
    node.Q.value = q;
    node.connect(target);
    return node;
  };
  const drive = (force, target) => {
    const node = ctx.createWaveShaper();
    node.curve = curveOf(force);
    node.connect(target);
    return node;
  };
  const osc = (type, freq, target) => {
    const node = ctx.createOscillator();
    node.type = type;
    node.frequency.value = freq;
    node.connect(target);
    return node;
  };
  // Balança um valor bem rápido
  const shake = (param, freq, depth, type = "sine") => run(osc(type, freq, (() => {
    const node = ctx.createGain();
    node.gain.value = depth;
    node.connect(param);
    return node;
  })()));
  const hiss = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * 0.7), ctx.sampleRate);
  hiss.getChannelData(0).forEach((_, i, all) => (all[i] = Math.random() * 2 - 1));
  const noise = (target) => {
    const node = ctx.createBufferSource();
    node.buffer = hiss;
    node.loop = true;
    node.connect(target);
    return run(node);
  };

  // Começa de repente e acaba seco. O limitador segura o volume, para não machucar
  const limiter = ctx.createDynamicsCompressor();
  limiter.threshold.value = -9;
  limiter.ratio.value = 14;
  limiter.attack.value = 0.002;
  limiter.release.value = 0.08;
  // O que ainda passar do limite é arredondado: o som nunca estoura
  limiter.connect(gainNode(0.55, drive(1.6, gainNode(0.75 * gain, out))));
  const master = gainNode(0, limiter);
  master.gain.setValueAtTime(0.0001, at);
  master.gain.exponentialRampToValueAtTime(1, at + 0.008);
  master.gain.setValueAtTime(1, end - 0.04);
  master.gain.linearRampToValueAtTime(0, end);

  // 1. Pancada
  const thud = osc("sine", 150, gainNode(1, master));
  thud.frequency.setValueAtTime(150, at);
  thud.frequency.exponentialRampToValueAtTime(30, at + 0.35);
  run(thud, at, at + 0.4);

  // 2. Guincho: vozes que não combinam entre si, com a altura pulando sem ritmo
  const tremor = gainNode(0.55, master);
  shake(tremor.gain, 73, 0.4, "square");
  const mouth = gainNode(1, tremor);
  const throat = ctx.createGain();
  [[1350, 1.4], [2900, 2.2], [3900, 3]].forEach(([freq, q]) => throat.connect(filter("bandpass", freq * pitch ** 0.4, q, mouth)));
  const torn = drive(9, throat);
  [1, 1.06, 1.41, 1.89, 2.53].forEach((ratio, i) => {
    const voice = osc("sawtooth", 400, gainNode(0.24, torn));
    const top = 1180 * ratio * pitch;
    voice.frequency.setValueAtTime(top * 0.3, at);
    voice.frequency.exponentialRampToValueAtTime(top, at + 0.06);
    for (let t = at + 0.09; t < end - 0.2; t += 0.03 + Math.random() * 0.05) {
      voice.frequency.setValueAtTime(top * (0.78 + Math.random() * 0.5), t);
    }
    voice.frequency.setValueAtTime(top * 1.1, end - 0.18);
    voice.frequency.exponentialRampToValueAtTime(top * 0.45, end);
    shake(voice.frequency, 29 + i * 7, 110 * ratio);
    run(voice);
  });

  // 3. Rugido, como uma garganta enorme
  const growl = gainNode(0.6, master);
  shake(growl.gain, 31, 0.5, "sawtooth");
  const chest = ctx.createGain();
  [[290, 1.2], [760, 2], [1250, 2]].forEach(([freq, q]) => chest.connect(filter("bandpass", freq * pitch ** 0.6, q, growl)));
  const rough = drive(14, chest);
  [["sawtooth", 58], ["square", 43], ["sawtooth", 87]].forEach(([type, freq]) => {
    const voice = osc(type, freq * pitch, gainNode(0.5, rough));
    voice.frequency.setValueAtTime(freq * pitch * 1.7, at);
    voice.frequency.exponentialRampToValueAtTime(freq * pitch, end);
    shake(voice.frequency, 17, 14);
    run(voice);
  });

  // 4. Chiado cortado, como uma fita estragada
  const spit = gainNode(0.12, master);
  shake(spit.gain, 41, 0.12, "square");
  noise(filter("highpass", 2200, 0.7, spit));

  // 5. Dentes de metal, no ritmo em que a mandíbula bate no desenho (a cada 0,12 s)
  for (let t = at; t < end - 0.05; t += 0.12) {
    [1170, 1733, 2411, 3307].forEach((freq) => {
      const ring = gainNode(0, master);
      ring.gain.setValueAtTime(0.09, t);
      ring.gain.exponentialRampToValueAtTime(0.001, t + 0.09);
      run(osc("square", freq * (0.96 + Math.random() * 0.08), ring), t, t + 0.1);
    });
  }
}
export const PITCH = { taylor: 1.12, cupcake: 1.6, riff: 1, gancho: 0.92, turbo: 1.25, caixinha: 1.38, fredbear: 0.68, black: 0.58, coelho: 1.45 };
