// ARUNIKA — synthesized sound: every effect is a small WebAudio patch,
// no audio files, with a mute toggle. Created on the first user gesture
// so browsers allow it.

ARUNIKA.audio = (function buildAudio() {
  let ctx = null;
  let thrustNodes = null;

  function ensureContext() {
    if (!ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      ctx = new AudioCtx();
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  function tone(freq, dur, type, gain, when) {
    if (ARUNIKA.state.muted) return;
    const ac = ensureContext();
    if (!ac) return;
    const t0 = ac.currentTime + (when || 0);
    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, t0);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(gain || 0.12, t0 + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g);
    g.connect(ac.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  return {
    unlock: function unlock() {
      ensureContext();
    },
    blip: function blip() {
      tone(660, 0.09, 'sine', 0.08);
    },
    scanStart: function scanStart() {
      tone(440, 0.15, 'sine', 0.1);
      tone(660, 0.15, 'sine', 0.1, 0.15);
    },
    chime: function chime() {
      tone(523, 0.18, 'sine', 0.12);
      tone(659, 0.18, 'sine', 0.12, 0.12);
      tone(784, 0.3, 'sine', 0.12, 0.24);
    },
    thud: function thud() {
      tone(90, 0.25, 'triangle', 0.2);
    },
    dock: function dock() {
      tone(330, 0.15, 'sine', 0.1);
      tone(494, 0.25, 'sine', 0.1, 0.14);
    },
    alarm: function alarm() {
      tone(880, 0.2, 'square', 0.05);
      tone(880, 0.2, 'square', 0.05, 0.3);
      tone(880, 0.2, 'square', 0.05, 0.6);
    },
    win: function win() {
      const notes = [523, 659, 784, 1047];
      notes.forEach(function playNote(f, i) {
        tone(f, 0.35, 'sine', 0.12, i * 0.16);
      });
    },
    lose: function lose() {
      tone(392, 0.4, 'sawtooth', 0.08);
      tone(262, 0.6, 'sawtooth', 0.08, 0.35);
    },
    thrust: function thrust(on) {
      if (ARUNIKA.state.muted) on = false;
      const ac = ensureContext();
      if (!ac) return;
      if (on && !thrustNodes) {
        const osc = ac.createOscillator();
        const g = ac.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(55, ac.currentTime);
        g.gain.setValueAtTime(0.0001, ac.currentTime);
        g.gain.exponentialRampToValueAtTime(0.035, ac.currentTime + 0.15);
        osc.connect(g);
        g.connect(ac.destination);
        osc.start();
        thrustNodes = { osc: osc, gain: g };
      } else if (!on && thrustNodes) {
        const nodes = thrustNodes;
        thrustNodes = null;
        nodes.gain.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + 0.1);
        nodes.osc.stop(ac.currentTime + 0.15);
      }
    },
  };
})();

ARUNIKA.toggleMute = function toggleMute() {
  const s = ARUNIKA.state;
  s.muted = !s.muted;
  if (s.muted) ARUNIKA.audio.thrust(false);
  const btn = document.getElementById('btn-mute');
  if (btn) btn.textContent = s.muted ? '🔇 SUARA MATI' : '🔊 SUARA';
};
