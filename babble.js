/* Our Turn AI: Amari's alien babble voice and little sound pops.
   Everything is made live in the browser with Web Audio. No recordings, no paid voice.
   Jon's real recordings (ship.js VOICE) still play for scripted lines once they exist.

   W.AMARI_VOICE = { babble(text, opts) -> stop fn, stop(), sfx(name), muted(), setMuted(bool), level } */

const W = window, D = document;
let ctx = null, master = null, muted = false, playing = [];
try { muted = localStorage.getItem('otai-mute') === '1'; } catch (e) { }

function audio() {
  if (ctx) { if (ctx.state !== 'running' && ctx.resume) ctx.resume().catch(() => { }); return ctx; } // iPhones also use 'interrupted'
  const C = W.AudioContext || W.webkitAudioContext; if (!C) return null;
  try { ctx = new C(); master = ctx.createGain(); master.gain.value = .55; master.connect(ctx.destination); } catch (e) { ctx = null; }
  return ctx;
}
// iPhones only allow sound after a tap, so wake the audio on the first touch
['pointerdown', 'keydown', 'touchstart'].forEach(ev => D.addEventListener(ev, () => { if (!muted) audio(); }, { passive: true, capture: true }));

const API = { level: 0 };

/* one syllable: a short warbly chirp with a vowel-ish filter, pitch picked from the letter */
const VOWEL = { a: [800, 1200], e: [500, 1900], i: [320, 2300], o: [500, 900], u: [350, 800], y: [320, 2300] };
function syllable(t, base, ch, len, vol) {
  const c = ctx; const v = VOWEL[ch] || VOWEL[['a', 'e', 'i', 'o', 'u'][ch.charCodeAt(0) % 5]];
  const o1 = c.createOscillator(), o2 = c.createOscillator(), g = c.createGain(), f1 = c.createBiquadFilter(), f2 = c.createBiquadFilter(), mix = c.createGain();
  const p = base * (0.88 + (ch.charCodeAt(0) % 7) * .045);
  o1.type = 'square'; o2.type = 'triangle';
  o1.frequency.setValueAtTime(p * 1.08, t); o1.frequency.exponentialRampToValueAtTime(p * .94, t + len);
  o2.frequency.setValueAtTime(p * 2.01, t); o2.frequency.exponentialRampToValueAtTime(p * 1.9, t + len);
  f1.type = 'bandpass'; f1.frequency.value = v[0]; f1.Q.value = 5;
  f2.type = 'bandpass'; f2.frequency.value = v[1]; f2.Q.value = 7;
  o1.connect(f1); o1.connect(f2); o2.connect(f2); f1.connect(mix); f2.connect(mix); mix.gain.value = 2.4; mix.connect(g); g.connect(master);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .012); g.gain.setValueAtTime(vol, t + len * .6); g.gain.exponentialRampToValueAtTime(.0005, t + len);
  o1.start(t); o2.start(t); o1.stop(t + len + .02); o2.stop(t + len + .02);
  playing.push(o1, o2);
}

/* babble a line of text. opts: pitch (Hz base), speed (chars per second), onChar(i) to type along, onDone */
function babble(text, opts = {}) {
  stop();
  const speed = opts.speed || 48, n = text.length, onChar = opts.onChar, onDone = opts.onDone;
  let c = muted ? null : audio();
  if (c && c.state !== 'running') c = null; // no sound until the page has had a tap (iPhone rule); just type the text
  let i = 0, alive = true, t0 = performance.now(), raf = 0;
  const base = opts.pitch || 210;
  // schedule syllables ahead in time (one per 2-3 letters, pause on punctuation)
  if (c) {
    let t = c.currentTime + .03, k = 0;
    const words = text.slice(0, Math.min(n, opts.maxChars || 700));
    for (let j = 0; j < words.length; j++) {
      const ch = words[j].toLowerCase(), dt = 1 / speed;
      if (/[a-z]/.test(ch) && (k++ % 2 === 0)) {
        const m = words.slice(j, j + 12).search(/[.!?]/); const q = m >= 0 && words[j + m] === '?' ? 1.22 : 1; // rise at the end of a question
        syllable(t, base * q * (1 + Math.sin(j * .7) * .06), ch, Math.min(.11, 2.2 / speed), opts.vol || .22);
      }
      t += /[.!?]/.test(ch) ? dt * 5 : /[,;:]/.test(ch) ? dt * 2.5 : dt;
    }
  }
  const step = () => {
    if (!alive) return;
    const el = (performance.now() - t0) / 1000;
    // match the typing to the same timing as the sound (punctuation pauses included)
    let want = 0, acc = 0; const dt = 1 / speed;
    while (want < n) { const ch = text[want]; const d = /[.!?]/.test(ch) ? dt * 5 : /[,;:]/.test(ch) ? dt * 2.5 : dt; if (acc + d > el) break; acc += d; want++; }
    if (want !== i) { i = want; onChar && onChar(i); }
    const ch = text[Math.max(0, i - 1)] || ' ';
    API.level = /[a-z]/i.test(ch) ? .45 + .45 * Math.abs(Math.sin(el * 26)) : .05;
    if (i >= n) { alive = false; API.level = 0; onDone && onDone(); return; }
    raf = requestAnimationFrame(step);
  };
  step();
  const cancel = (finish) => { if (!alive) return; alive = false; cancelAnimationFrame(raf); API.level = 0; hush(); if (finish) { onChar && onChar(n); onDone && onDone(); } };
  current = cancel;
  return cancel;
}
let current = null;
function hush() { playing.forEach(o => { try { o.stop(); } catch (e) { } }); playing = []; }
function stop() { if (current) { const c = current; current = null; c(true); } hush(); }

/* little sound effects for the games and chat */
function tone(f1, f2, len, type, vol, delay) {
  const c = audio(); if (!c || muted) return;
  const t = c.currentTime + (delay || 0), o = c.createOscillator(), g = c.createGain();
  o.type = type || 'sine'; o.frequency.setValueAtTime(f1, t); o.frequency.exponentialRampToValueAtTime(f2, t + len);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol || .2, t + .01); g.gain.exponentialRampToValueAtTime(.0005, t + len);
  o.connect(g); g.connect(master); o.start(t); o.stop(t + len + .02);
}
const SFX = {
  pop: () => tone(520, 900, .09, 'sine', .22),
  send: () => { tone(420, 760, .08, 'triangle', .18); tone(760, 1100, .07, 'sine', .12, .06); },
  get: () => { tone(880, 660, .08, 'sine', .15); tone(990, 1320, .1, 'sine', .14, .07); },
  right: () => { tone(660, 990, .1, 'triangle', .2); tone(990, 1480, .14, 'triangle', .2, .09); },
  wrong: () => { tone(300, 180, .22, 'sawtooth', .08); },
  xp: () => { [0, 1, 2].forEach(k => tone(880 + k * 220, 1100 + k * 260, .07, 'square', .06, k * .05)); },
  level: () => { [523, 659, 784, 1046].forEach((f, k) => tone(f, f * 1.01, .16, 'triangle', .2, k * .11)); },
  hatch: () => { tone(200, 900, .35, 'triangle', .2); tone(900, 1600, .2, 'sine', .15, .3); },
  happy: () => { tone(700, 1200, .1, 'sine', .18); tone(1000, 1500, .1, 'sine', .14, .1); }
};
function sfx(name) { try { SFX[name] && SFX[name](); } catch (e) { } }
function setMuted(m) { muted = !!m; try { localStorage.setItem('otai-mute', muted ? '1' : '0'); } catch (e) { } if (muted) stop(); else audio(); D.dispatchEvent(new CustomEvent('otai:mute', { detail: muted })); }

Object.assign(API, { babble, stop, sfx, muted: () => muted, setMuted, audio: () => (audio() ? ctx : null) });
W.AMARI_VOICE = API;
export default API;
