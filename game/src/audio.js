// Lantern Cup Soccer — synthesized sound.
// One file, one job: every sound is made with WebAudio, no audio files.
// A kick thump, a referee whistle and a crowd swell on goals. Silent when
// the browser has no audio (headless screenshots) — never a crash.

export function createAudio() {
  const audio = { ctx: null, crowdGain: null, enabled: false };
  audio.unlock = () => {
    if (audio.ctx) return;
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      audio.ctx = new Ctx();
      audio.enabled = true;
      // A looping crowd bed, kept quiet until a goal swells it.
      const len = audio.ctx.sampleRate * 2;
      const buffer = audio.ctx.createBuffer(1, len, audio.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * 0.25;
      const noise = audio.ctx.createBufferSource();
      noise.buffer = buffer;
      noise.loop = true;
      const filter = audio.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 700;
      audio.crowdGain = audio.ctx.createGain();
      audio.crowdGain.gain.value = 0.015;
      noise.connect(filter).connect(audio.crowdGain).connect(audio.ctx.destination);
      noise.start();
    } catch {
      audio.enabled = false;
    }
  };
  audio.kick = () => {
    if (!audio.enabled) return;
    try {
      const t = audio.ctx.currentTime;
      const osc = audio.ctx.createOscillator();
      const gain = audio.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(140, t);
      osc.frequency.exponentialRampToValueAtTime(55, t + 0.09);
      gain.gain.setValueAtTime(0.35, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
      osc.connect(gain).connect(audio.ctx.destination);
      osc.start(t);
      osc.stop(t + 0.13);
    } catch { /* sound is decoration, never fatal */ }
  };
  audio.whistle = (blasts = 1) => {
    if (!audio.enabled) return;
    try {
      for (let b = 0; b < blasts; b++) {
        const t = audio.ctx.currentTime + b * 0.35;
        const osc = audio.ctx.createOscillator();
        const gain = audio.ctx.createGain();
        osc.type = 'square';
        osc.frequency.setValueAtTime(2350, t);
        osc.frequency.setValueAtTime(2150, t + 0.12);
        gain.gain.setValueAtTime(0.12, t);
        gain.gain.setValueAtTime(0.12, t + 0.2);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.28);
        osc.connect(gain).connect(audio.ctx.destination);
        osc.start(t);
        osc.stop(t + 0.3);
      }
    } catch { /* sound is decoration, never fatal */ }
  };
  audio.cheer = () => {
    if (!audio.enabled || !audio.crowdGain) return;
    try {
      const t = audio.ctx.currentTime;
      audio.crowdGain.gain.cancelScheduledValues(t);
      audio.crowdGain.gain.setValueAtTime(0.22, t);
      audio.crowdGain.gain.exponentialRampToValueAtTime(0.015, t + 3);
    } catch { /* sound is decoration, never fatal */ }
  };
  return audio;
}
