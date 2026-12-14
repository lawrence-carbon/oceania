/* ============================================================
   OCÉANIA — Bruitages synthétisés (Web Audio API)
   Aucun fichier audio externe : tout est fabriqué dans le navigateur.
   ============================================================ */
(function () {
  let ctx = null;
  let master = null;

  function enabled() {
    try { return !!(OC.State && OC.State.state && OC.State.state.settings.sound); }
    catch (e) { return true; }
  }

  function ensure() {
    if (!enabled()) return null;
    try {
      if (!ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return null;
        ctx = new AC();
        master = ctx.createGain();
        master.gain.value = 0.5;
        master.connect(ctx.destination);
      }
      if (ctx.state === 'suspended') ctx.resume();
      return ctx;
    } catch (e) { return null; }
  }

  function tone(opt) {
    const c = ensure();
    if (!c) return;
    const t0 = c.currentTime + (opt.when || 0);
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = opt.type || 'sine';
    o.frequency.setValueAtTime(opt.freq, t0);
    if (opt.to) o.frequency.exponentialRampToValueAtTime(Math.max(20, opt.to), t0 + opt.dur);
    const vol = Math.max(0.0001, opt.vol == null ? 0.15 : opt.vol);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol, t0 + Math.min(0.025, opt.dur * 0.2));
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + opt.dur);
    o.connect(g); g.connect(master);
    o.start(t0); o.stop(t0 + opt.dur + 0.03);
  }

  function noise(opt) {
    const c = ensure();
    if (!c) return;
    const t0 = c.currentTime + (opt.when || 0);
    const dur = opt.dur || 0.3;
    const buf = c.createBuffer(1, Math.max(1, Math.floor(c.sampleRate * dur)), c.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
    const src = c.createBufferSource();
    src.buffer = buf;
    const f = c.createBiquadFilter();
    f.type = opt.filter || 'bandpass';
    f.frequency.setValueAtTime(opt.freq || 900, t0);
    if (opt.to) f.frequency.exponentialRampToValueAtTime(opt.to, t0 + dur);
    f.Q.value = opt.q || 0.9;
    const g = c.createGain();
    g.gain.setValueAtTime(opt.vol == null ? 0.2 : opt.vol, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(f); f.connect(g); g.connect(master);
    src.start(t0); src.stop(t0 + dur + 0.02);
  }

  const A = {
    unlock() { ensure(); },

    click() { tone({ freq: 520, to: 700, dur: 0.07, type: 'triangle', vol: 0.09 }); },

    nav() { tone({ freq: 420, to: 560, dur: 0.09, type: 'sine', vol: 0.08 }); },

    cast() {
      noise({ freq: 500, to: 2400, dur: 0.28, vol: 0.13, filter: 'bandpass', q: 0.7 });
      tone({ freq: 280, to: 620, dur: 0.25, type: 'sine', vol: 0.07 });
      noise({ when: 0.5, freq: 1400, to: 420, dur: 0.3, vol: 0.22, filter: 'lowpass', q: 0.4 });
      tone({ when: 0.5, freq: 190, to: 85, dur: 0.18, type: 'sine', vol: 0.12 });
    },

    bite() {
      tone({ freq: 700, to: 1040, dur: 0.11, type: 'triangle', vol: 0.16 });
      tone({ when: 0.13, freq: 700, to: 1040, dur: 0.11, type: 'triangle', vol: 0.16 });
      noise({ freq: 1200, to: 500, dur: 0.16, vol: 0.13 });
    },

    hook() {
      tone({ freq: 360, to: 760, dur: 0.16, type: 'sawtooth', vol: 0.1 });
      noise({ freq: 1800, to: 700, dur: 0.2, vol: 0.16 });
    },

    tap(step) {
      const f = 300 + Math.min(14, step || 0) * 28;
      tone({ freq: f, to: f * 1.35, dur: 0.055, type: 'square', vol: 0.055 });
      noise({ freq: 1600 + (step || 0) * 60, dur: 0.045, vol: 0.05 });
    },

    charge() {
      tone({ freq: 130, to: 90, dur: 0.16, type: 'sawtooth', vol: 0.11 });
      tone({ when: 0.16, freq: 130, to: 90, dur: 0.16, type: 'sawtooth', vol: 0.09 });
    },

    catchFish(rarity) {
      const base = rarity === 'legendary' || rarity === 'boss' ? 523 : rarity === 'epic' ? 466 : 440;
      const seq = rarity === 'legendary' || rarity === 'boss'
        ? [base, base * 1.25, base * 1.5, base * 2, base * 2.5]
        : [base, base * 1.25, base * 1.5, base * 2];
      seq.forEach((f, i) => {
        tone({ when: i * 0.085, freq: f, dur: 0.2, type: 'triangle', vol: 0.14 });
        tone({ when: i * 0.085, freq: f * 2, dur: 0.16, type: 'sine', vol: 0.05 });
      });
    },

    fail() {
      [330, 262, 196].forEach((f, i) => tone({ when: i * 0.11, freq: f, to: f * 0.8, dur: 0.2, type: 'triangle', vol: 0.12 }));
    },

    miss() {
      tone({ freq: 240, to: 160, dur: 0.18, type: 'sine', vol: 0.1 });
    },

    coin() {
      tone({ freq: 988, dur: 0.09, type: 'triangle', vol: 0.12 });
      tone({ when: 0.07, freq: 1319, dur: 0.18, type: 'triangle', vol: 0.12 });
    },

    buy() {
      [660, 880, 1100].forEach((f, i) => tone({ when: i * 0.07, freq: f, dur: 0.14, type: 'triangle', vol: 0.11 }));
      this.coin();
    },

    error() {
      tone({ freq: 190, to: 140, dur: 0.14, type: 'square', vol: 0.08 });
      tone({ when: 0.13, freq: 150, to: 110, dur: 0.16, type: 'square', vol: 0.07 });
    },

    tick() { tone({ freq: 1150, dur: 0.035, type: 'square', vol: 0.06 }); },

    rouletteWin(mult) {
      const notes = mult >= 8 ? [523, 659, 784, 1047, 1319, 1568] : [523, 659, 784, 1047];
      notes.forEach((f, i) => {
        tone({ when: i * 0.09, freq: f, dur: 0.26, type: 'triangle', vol: 0.15 });
        tone({ when: i * 0.09, freq: f * 1.5, dur: 0.2, type: 'sine', vol: 0.05 });
      });
      noise({ when: 0.05, freq: 5000, dur: 0.5, vol: 0.05, filter: 'highpass' });
    },

    rouletteLose() {
      [392, 330, 262].forEach((f, i) => tone({ when: i * 0.13, freq: f, dur: 0.24, type: 'triangle', vol: 0.11 }));
    },

    travel() {
      noise({ freq: 300, to: 800, dur: 0.7, vol: 0.1, filter: 'lowpass' });
      tone({ freq: 160, to: 240, dur: 0.8, type: 'sine', vol: 0.06 });
    },

    arrive() {
      [392, 523, 659, 784].forEach((f, i) => tone({ when: i * 0.08, freq: f, dur: 0.24, type: 'triangle', vol: 0.11 }));
      noise({ freq: 1200, to: 500, dur: 0.25, vol: 0.1 });
    },

    bossIntro() {
      tone({ freq: 98, to: 73, dur: 0.7, type: 'sawtooth', vol: 0.16 });
      tone({ when: 0.25, freq: 147, to: 110, dur: 0.6, type: 'sawtooth', vol: 0.1 });
      noise({ freq: 240, to: 800, dur: 0.8, vol: 0.16, filter: 'lowpass' });
    },

    bossWin() {
      [262, 330, 392, 523, 659, 784, 1047].forEach((f, i) => {
        tone({ when: i * 0.1, freq: f, dur: 0.34, type: 'triangle', vol: 0.16 });
        tone({ when: i * 0.1, freq: f * 0.5, dur: 0.34, type: 'sawtooth', vol: 0.04 });
      });
      noise({ when: 0.1, freq: 5500, dur: 0.7, vol: 0.05, filter: 'highpass' });
    },

    eat() {
      [440, 520, 640].forEach((f, i) => tone({ when: i * 0.07, freq: f, to: f * 1.1, dur: 0.1, type: 'triangle', vol: 0.1 }));
    },

    sleep() {
      [523, 440, 349, 294].forEach((f, i) => tone({ when: i * 0.16, freq: f, dur: 0.4, type: 'sine', vol: 0.1 }));
    }
  };

  OC.Audio = A;
})();
