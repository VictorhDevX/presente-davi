import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { createTractor } from './tractor.js';
import { createFarm, TH } from './farm.js';
import { createSanta } from './santa.js';
import { glowTexture } from './util.js';
import * as snd from './audio.js';
import FALAS from './falas.json';

const $ = s => document.querySelector(s), sleep = ms => new Promise(r => setTimeout(r, ms)), mix = THREE.MathUtils.lerp, clamp = THREE.MathUtils.clamp;
const rd = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
let dpr = Math.min(devicePixelRatio, 2); rd.setPixelRatio(dpr); $('#cena').append(rd.domElement);
rd.toneMapping = THREE.NeutralToneMapping; rd.shadowMap.enabled = true; rd.shadowMap.type = THREE.PCFShadowMap;
const scene = new THREE.Scene(); scene.fog = new THREE.Fog(0xe3a7a6, 42, 175);
scene.environment = new THREE.PMREMGenerator(rd).fromScene(new RoomEnvironment(), .04).texture; scene.environmentIntensity = .46;
const cam = new THREE.PerspectiveCamera(30, 1, .5, 900), ctl = new OrbitControls(cam, rd.domElement);

const key = new THREE.DirectionalLight(0xffecd6, 2.35); key.position.set(2, 13, 11); key.castShadow = true; key.shadow.mapSize.set(2048, 2048);
Object.assign(key.shadow.camera, { left: -15, right: 15, top: 14, bottom: -14, near: 1, far: 50 }); key.shadow.normalBias = .04; key.shadow.radius = 5; key.target.position.set(1, 0, -4); scene.add(key, key.target);
const fill = new THREE.DirectionalLight(0xbfd0ff, .75); fill.position.set(-12, 5, 3); scene.add(fill, new THREE.HemisphereLight(0xb9c4ff, 0xc9cfee, .55));

const farm = createFarm(scene), santa = createSanta(scene), tr = createTractor(); scene.add(tr.root);
// Sombra de contato
{ const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); x.filter = 'blur(9px)'; x.fillStyle = '#1b2550'; x.fillRect(34, 20, 60, 88); const m = new THREE.Mesh(new THREE.PlaneGeometry(9, 11.5), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, opacity: .5, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -8 })); m.rotation.x = -Math.PI / 2; m.position.set(0, .035, -2.7); tr.root.add(m);
  const w = document.createElement('canvas'); w.width = w.height = 64; const y = w.getContext('2d'), g = y.createRadialGradient(32, 32, 4, 32, 32, 32); g.addColorStop(0, 'rgba(18,24,66,.95)'); g.addColorStop(.45, 'rgba(18,24,66,.6)'); g.addColorStop(1, 'rgba(18,24,66,0)'); y.fillStyle = g; y.fillRect(0, 0, 64, 64); const wt = new THREE.CanvasTexture(w);
  for (const [px, pz, a, b] of [[-2.2, -.6, 1.5, 2], [2.2, -.6, 1.5, 2], [-2.41, -4.27, 2.1, 2.7], [2.41, -4.27, 2.1, 2.7]]) { const q = new THREE.Mesh(new THREE.PlaneGeometry(a, b), new THREE.MeshBasicMaterial({ map: wt, transparent: true, opacity: .75, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -10 })); q.rotation.x = -Math.PI / 2; q.position.set(px, .045, pz); tr.root.add(q); } }
// Fumacinha
const puffs = []; { const map = glowTexture(); for (let i = 0; i < 16; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map, transparent: true, opacity: 0, depthWrite: false, color: 0xffffff })); s.userData.a = 9; scene.add(s); puffs.push(s); } }
let pi = 0; const puff = (big = 1) => { const s = puffs[pi++ % 16]; tr.body.localToWorld(s.position.copy(tr.exhaust)); s.userData = { a: 0, big, v: Math.random() * .4 - .1 }; };

/* ---------- Câmera ---------- */
let W, H, wide;
function resize() {
  W = innerWidth; H = innerHeight; rd.setSize(W, H); cam.aspect = W / H; wide = W / H > 1.05; document.body.classList.toggle('largo', wide);
  const half = Math.tan(cam.fov * Math.PI / 360), dist = wide ? Math.max(20, 7.4 / (half * cam.aspect)) : 4.9 / (half * cam.aspect);
  ctl.target.set(0, wide ? 4.3 : 4.6, -2.3); const el = wide ? -.045 : .0;
  const y = ctl.target.y + Math.sin(el) * dist; cam.position.set(ctl.target.x - Math.sin(TH) * dist, Math.max(2.4, y), ctl.target.z + Math.cos(TH) * dist);
  if (wide) cam.setViewOffset(W, H, W * .085, 0, W, H); else cam.setViewOffset(W, H, 0, -H * .05, W, H);
  ctl.minDistance = dist * .62; ctl.maxDistance = dist * 1.15; farm.setSize(H * dpr); santa.setSize(H * dpr); ctl.update();
}
Object.assign(ctl, { enablePan: false, enableDamping: true, dampingFactor: .07, minAzimuthAngle: -TH - .75, maxAzimuthAngle: -TH + 1.0, minPolarAngle: 1.25, maxPolarAngle: 1.64, rotateSpeed: .55 });
resize(); addEventListener('resize', resize);

/* ---------- Trator: estado ---------- */
const st = { z: -30, talk: 0, hop: 0, squint: 0, dance: 0, blink: 2, look: new THREE.Vector2(), up: 0, drive: null, present: false };
const ptr = new THREE.Vector2(); addEventListener('pointermove', e => ptr.set(e.clientX / W * 2 - 1, 1 - e.clientY / H * 2));
function driveIn() { st.present = true; snd.engine(4.6); return new Promise(r => st.drive = { t: 0, r }); }
function honk() { snd.horn(); st.hop = 1; puff(1.5); setTimeout(() => puff(1.5), 250); }

const clock = new THREE.Timer(), U = tr.U; let tt = 0, fr = 0, fa = 0, nextSanta = 1.5, pAcc = 0;
function frame() {
  clock.update(); const raw = clock.getDelta(), dt = Math.min(.05, raw); tt += dt; ctl.update(); farm.update(tt, dt); santa.update(tt, dt);
  if (!santa.flying && (nextSanta -= dt) < 0) { santa.fly(); nextSanta = 9; }
  if (st.drive) { const d = st.drive; d.t += dt / 4.6; const k = Math.min(1, d.t), e = 1 - Math.pow(1 - k, 2.4), z = mix(-30, 0, e); tr.roll(z - st.z); st.z = z; if ((pAcc += dt) > .22) { pAcc = 0; puff(); } if (k >= 1) { st.drive = null; st.hop = .7; d.r(); } }
  else if (st.present && (pAcc += dt) > .9) { pAcc = 0; puff(.7); }
  tr.root.visible = st.present; tr.root.position.z = st.z;
  st.hop = Math.max(0, st.hop - dt * 1.7); st.dance = Math.max(0, st.dance - dt); st.squint = Math.max(0, st.squint - dt * .55);
  const dn = Math.min(1, st.dance), b = tr.body, h = Math.sin(st.hop * Math.PI * 3) * st.hop, dr = st.drive ? 1 : 0;
  b.position.y = Math.sin(tt * 19) * .006 + Math.abs(h) * .16 + dn * Math.abs(Math.sin(tt * 4.76)) * .2 + dr * Math.sin(tt * 23) * .025;
  b.rotation.z = Math.sin(tt * 1.1) * .004 + dn * Math.sin(tt * 4.76) * .055; b.rotation.x = -h * .035 + dn * Math.sin(tt * 9.52) * .012;
  tr.root.rotation.y = dn * Math.sin(tt * 2.38) * .16; const ste = mix(dr ? Math.sin(tt * 2) * .05 : -.3, Math.sin(tt * 4.76) * .4, dn); for (const w of tr.steer) w.rotation.y += (ste - w.rotation.y) * Math.min(1, dt * 6); tr.sw.rotation.y = tr.steer[0].rotation.y * 2;
  // boca em sincronia com o áudio
  const lv = snd.level(), goal = clamp((lv - .012) * 5.2, 0, 1); st.talk += (goal - st.talk) * Math.min(1, dt * (goal > st.talk ? 26 : 15));
  const hap = Math.min(1, st.squint * 2 + dn); U.uOpen.value = Math.max(st.talk, hap * .3); U.uWide.value = 1 - .13 * st.talk + .05 * Math.sin(tt * 9) * st.talk; U.uCheek.value = Math.max(hap, st.talk * .3);
  // olhos
  st.blink -= dt; if (st.blink < -.16) st.blink = 1.8 + Math.random() * 3; const bl = st.blink < 0 ? Math.sin((-st.blink / .16) * Math.PI) : 0; U.uLid.value = Math.min(1 - bl, 1 - .05 * hap); U.uLow.value = bl * .4;
  const az = ctl.getAzimuthalAngle(); let lx = Math.sin(az) * .62 + ptr.x * .14, ly = -.05 + ptr.y * .14; st.up = Math.max(0, st.up - dt); if (st.up > 0) { const q = clamp(santa.x / 28, -1, 1); lx = q * .42; ly = .4; }
  st.look.x += (clamp(lx, -.46, .46) - st.look.x) * dt * 7; st.look.y += (clamp(ly, -.4, .42) - st.look.y) * dt * 7; U.uLook.value.copy(st.look);
  tr.cap.rotation.z = .08 + .16 * Math.abs(Math.sin(tt * (dr ? 24 : 9))) * (dr || st.hop > 0 ? 1.6 : .6);
  for (const p of puffs) { const u = p.userData; if (u.a > 1) { p.material.opacity = 0; continue; } u.a += dt * .48; p.position.y += dt * (1.1 - u.a * .5); p.position.x += dt * (.25 + u.v); p.scale.setScalar((.45 + u.a * 1.9) * u.big); p.material.opacity = .62 * Math.sin(Math.min(1, u.a) * Math.PI); }
  rd.render(scene, cam);
  // baixa a resolução se o aparelho estiver sofrendo
  if (tt > 2 && !document.hidden && raw < .5) { fa += raw; if (++fr === 70) { if (fa / fr > .029 && dpr > .85) { dpr = Math.max(.85, dpr * .8); rd.setPixelRatio(dpr); farm.setSize(H * dpr); santa.setSize(H * dpr); } fr = fa = 0; } }
}
rd.setAnimationLoop(frame);

/* ---------- Conversa ---------- */
const bal = $('#balao'), txt = $('#fala'), resp = $('#respostas'), ctr = $('#controles'); let hideT;
async function say(k) {
  clearTimeout(hideT); resp.replaceChildren(); let words;
  const done = await snd.voice(k, dur => { bal.classList.remove('pop'); void bal.offsetWidth; bal.hidden = false; bal.classList.add('pop'); txt.replaceChildren(...FALAS[k].split(' ').map((w, i, a) => { const s = document.createElement('span'); s.textContent = w + ' '; s.style.animationDelay = (i / a.length * dur * .85) + 's'; return s; })); });
  if (done) hideT = setTimeout(() => { if (!resp.children.length) bal.hidden = true; }, 1600); return done;
}
function ask(label, ms = 8000) { clearTimeout(hideT); bal.hidden = false; return new Promise(r => { const b = document.createElement('button'), end = () => { clearTimeout(t); resp.replaceChildren(); r(); }; b.textContent = label; b.onclick = end; resp.replaceChildren(b); const t = setTimeout(end, ms); }); }
let run = 0, busy = false;
async function story(first) {
  const id = ++run, ok = () => id === run; busy = true; ctr.hidden = true;
  if (first) { await driveIn(); }
  honk(); await sleep(850);
  await say('oi'); await ask('Oi, trator!'); st.squint = 1; await say('natal'); await sleep(250);
  await say('bonzinho'); st.squint = 1; await sleep(250); await say('contente'); await ask('Oba!'); st.hop = .8;
  santa.fly(-22); nextSanta = 14; snd.sleigh(); st.up = 9.5; await say('ceu'); await sleep(500); await say('tchau'); await sleep(300);
  busy = false; ctr.hidden = false; $('#b-buzina').classList.add('chama'); await say('convite');
}
const acts = {
  buzina: async () => { $('#b-buzina').classList.remove('chama'); honk(); const id = ++run; await sleep(800); if (id === run) say(acts.n = acts.n === 'buzina1' ? 'buzina2' : 'buzina1'); },
  noel: () => { ++run; santa.fly(-22); nextSanta = 14; st.up = 9; snd.sleigh(); say('ceu'); },
  danca: () => { ++run; st.dance = 11; st.squint = 1.5; say('danca'); },
  conversa: () => { ++run; st.squint = 1; say(acts.c = acts.c === 'especial' ? 'deNada' : 'especial'); },
  denovo: () => { snd.stopVoice(); story(false); } };
for (const k in acts) { const b = $('#b-' + k); if (b) b.onclick = () => { if (!busy) acts[k](); }; }
$('#som').onclick = e => { const on = snd.toggleMusic(); e.currentTarget.setAttribute('aria-pressed', on); e.currentTarget.setAttribute('aria-label', on ? 'Desligar música' : 'Ligar música'); };

// Tocar no trator
const ray = new THREE.Raycaster(); let dn0 = null;
rd.domElement.addEventListener('pointerdown', e => { dn0 = [e.clientX, e.clientY]; snd.resume(); });
rd.domElement.addEventListener('pointerup', e => { if (!dn0 || Math.hypot(e.clientX - dn0[0], e.clientY - dn0[1]) > 8 || !st.present || st.drive) return;
  ray.setFromCamera(new THREE.Vector2(e.clientX / W * 2 - 1, 1 - e.clientY / H * 2), cam); const hit = ray.intersectObject(tr.root, true)[0]; if (!hit) return; st.squint = 1; st.hop = .6; if (busy) return; ++run;
  if (hit.object.name === 'nose') say('nariz'); else say('cocega'); });

$('#presente').onclick = async () => { const c = $('#capa'); if (c.classList.contains('abre')) return; c.classList.add('abre'); const p = snd.init(); setTimeout(() => c.remove(), 1000); $('#som').hidden = false; await Promise.all([p, sleep(700)]).catch(console.error); story(true); };
window.__davi = { st, santa, tr, cam, snd };
