// Vozes gravadas + música e efeitos sintetizados na hora (WebAudio)
import oi from './voz/oi.mp3'; import natal from './voz/natal.mp3'; import bonzinho from './voz/bonzinho.mp3'; import contente from './voz/contente.mp3';
import ceu from './voz/ceu.mp3'; import tchau from './voz/tchau.mp3'; import convite from './voz/convite.mp3'; import buzina1 from './voz/buzina1.mp3';
import buzina2 from './voz/buzina2.mp3'; import danca from './voz/danca.mp3'; import cocega from './voz/cocega.mp3'; import nariz from './voz/nariz.mp3';
import especial from './voz/especial.mp3'; import deNada from './voz/deNada.mp3';
const files = { oi, natal, bonzinho, contente, ceu, tchau, convite, buzina1, buzina2, danca, cocega, nariz, especial, deNada };

let ac, master, voiceBus, musicBus, fx, an, wave, cur, bufs = {}, ready, musicOn = true, timer;
export function init() {
  if (ac) return ready;
  ac = new (window.AudioContext || window.webkitAudioContext)(); ac.resume();
  master = ac.createDynamicsCompressor(); master.connect(ac.destination);
  const bus = v => { const g = ac.createGain(); g.gain.value = v; g.connect(master); return g; };
  voiceBus = bus(1.25); musicBus = bus(.32); fx = bus(.5);
  an = ac.createAnalyser(); an.fftSize = 1024; wave = new Float32Array(1024); an.connect(voiceBus);
  ready = Promise.all(Object.entries(files).map(async ([k, u]) => { bufs[k] = await new Promise((ok, no) => ac.decodeAudioData(u.slice().buffer, ok, no)); }));
  startMusic(); return ready;
}
export const resume = () => ac && ac.state !== 'running' && ac.resume();
export async function voice(key, onStart) {
  await ready; stopVoice();
  const s = ac.createBufferSource(); s.buffer = bufs[key]; s.connect(an); cur = s; duck(true);
  onStart?.(s.buffer.duration); s.start();
  await new Promise(r => { s.onended = r; setTimeout(r, s.buffer.duration * 1000 + 1200); });
  if (cur === s) { cur = null; duck(false); return true; } return false;
}
export function stopVoice() { if (cur) { const c = cur; cur = null; try { c.stop(); } catch { } } }
export function level() { if (!cur) return 0; an.getFloatTimeDomainData(wave); let s = 0; for (const v of wave) s += v * v; return Math.sqrt(s / wave.length); }
function duck(on) { musicBus.gain.setTargetAtTime(musicOn ? (on ? .1 : .32) : 0, ac.currentTime, .15); }
export function toggleMusic() { musicOn = !musicOn; duck(!!cur); return musicOn; }

function tone(f, t, d, v, type, out, a = .005) { const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(.0005, t + d); o.connect(g).connect(out); o.start(t); o.stop(t + d + .02); return o; }
let nb; function noise(t, d, v, f, out, q = 3) { if (!nb) { nb = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const c = nb.getChannelData(0); for (let i = 0; i < c.length; i++) c[i] = Math.random() * 2 - 1; } const s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = nb; b.type = 'bandpass'; b.frequency.value = f; b.Q.value = q; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0005, t + d); s.connect(b).connect(g).connect(out); s.start(t, Math.random() * .5, d + .05); }
export function horn() {
  if (!ac) return; let t = ac.currentTime + .02;
  for (const [o, d] of [[0, .17], [.26, .42]]) { const f = ac.createBiquadFilter(), g = ac.createGain(); f.type = 'lowpass'; f.frequency.value = 1700; g.gain.setValueAtTime(0, t + o); g.gain.linearRampToValueAtTime(.55, t + o + .02); g.gain.setValueAtTime(.55, t + o + d - .04); g.gain.linearRampToValueAtTime(0, t + o + d); f.connect(g).connect(fx); for (const q of [370, 466, 372]) { const s = ac.createOscillator(); s.type = 'sawtooth'; s.frequency.value = q; const m = ac.createGain(); m.gain.value = .3; s.connect(m).connect(f); s.start(t + o); s.stop(t + o + d + .02); } }
}
export function engine(sec) { const t = ac.currentTime; for (let x = 0; x < sec; x += .085 + .05 * x / sec) { const v = .5 * Math.min(1, x + .3) * (1 - .5 * x / sec); tone(62 + Math.random() * 6, t + x, .09, v, 'triangle', fx); noise(t + x, .05, v * .5, 240, fx, 1); } }
export function sleigh() { if (!ac) return; const t = ac.currentTime; for (let i = 0; i < 22; i++) { const v = .22 * Math.sin((i + 1) / 23 * Math.PI); noise(t + i * .23, .13, v, 7600, fx, 7); tone(3950 + (i % 3) * 160, t + i * .23, .14, v * .16, 'sine', fx); } }

const N = { G3: 196, A3: 220, B3: 246.9, C4: 261.6, D4: 293.7, E4: 329.6, F4: 349.2, G4: 392, A4: 440, B4: 493.9, C5: 523.3, D5: 587.3, E5: 659.3, F5: 698.5, G5: 784 };
const p = s => s.split(' ').map(x => { const [n, b] = x.split(':'); return [n, +b]; });
// Melodias tradicionais em domínio público: Jingle Bells (1857) e We Wish You a Merry Christmas
const A = 'E5:1 E5:1 E5:2 E5:1 E5:1 E5:2 E5:1 G5:1 C5:1.5 D5:.5 E5:4 F5:1 F5:1 F5:1.5 F5:.5 F5:1 E5:1 E5:1 E5:.5 E5:.5 ';
const songs = [
  { beat: .33, bar: 4, pick: 0, mel: p(A + 'E5:1 D5:1 D5:1 E5:1 D5:2 G5:2 ' + A + 'G5:1 G5:1 F5:1 D5:1 C5:4'), ch: 'C C C C F C G G C C C C F C G C' },
  { beat: .36, bar: 3, pick: 1, mel: p('G4:1 C5:1 C5:.5 D5:.5 C5:.5 B4:.5 A4:1 A4:1 A4:1 D5:1 D5:.5 E5:.5 D5:.5 C5:.5 B4:1 G4:1 G4:1 E5:1 E5:.5 F5:.5 E5:.5 D5:.5 C5:1 A4:1 G4:.5 G4:.5 A4:1 D5:1 B4:1 C5:2'), ch: 'C F D G E A F C', rep: 2 }];
const CH = { C: ['C4', 'E4', 'G4'], F: ['F4', 'A4', 'C5'], G: ['G3', 'B3', 'D4'], D: ['D4', 'F4', 'A4'], E: ['E4', 'G4', 'B4'], A: ['A3', 'C4', 'E4'] };
function startMusic() {
  let t = ac.currentTime + .3, i = 0;
  const song = () => { const s = songs[i++ % 2]; for (let r = 0; r < (s.rep || 1); r++) { let x = t; for (const [n, b] of s.mel) { tone(N[n], x, 1.1, .3, 'sine', musicBus); tone(N[n] * 2, x, .7, .13, 'sine', musicBus); tone(N[n] * 4, x, .25, .05, 'sine', musicBus); x += b * s.beat; }
      s.ch.split(' ').forEach((c, k) => { const y = t + (s.pick + k * s.bar) * s.beat; tone(N[CH[c][0]] / 2, y, .8, .3, 'triangle', musicBus); for (let q = 1; q < s.bar; q++) { for (const n of CH[c]) tone(N[n], y + q * s.beat, .35, .055, 'triangle', musicBus); } for (let q = 0; q < s.bar; q++) noise(y + q * s.beat, .09, .07, 7800, musicBus, 6); }); t = x; } t += .9; };
  const tick = () => { if (ac.state === 'running' && t - ac.currentTime < 3) { if (t < ac.currentTime) t = ac.currentTime + .1; song(); } }; tick(); timer = setInterval(tick, 700);
}
document.addEventListener('visibilitychange', () => { if (ac) document.hidden ? ac.suspend() : ac.resume(); });
