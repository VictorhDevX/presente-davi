import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { part, mesh, tube, rng, glowTexture } from './util.js';

export const TH = .501, F = new THREE.Vector3(Math.sin(TH), 0, -Math.cos(TH)), R = new THREE.Vector3(Math.cos(TH), 0, Math.sin(TH));
export const FACE = -TH; // rotação que vira um objeto para a câmera
export const CENTER = new THREE.Vector3(0, 0, -2.7);
const V = (r, d, y = 0) => CENTER.clone().addScaledVector(R, r).addScaledVector(F, d).setY(y);
const SNOW = 0xf4f7ff, WOOD = 0x7a4a2b;
const COLORS = [0xff3b30, 0xffc93c, 0x37d67a, 0x4aa8ff, 0xff7ad9];
const Box = (w, h, d) => new THREE.BoxGeometry(w, h, d), Cyl = (a, b, h, s = 16) => new THREE.CylinderGeometry(a, b, h, s), Sph = (r, a = 20, b = 14) => new THREE.SphereGeometry(r, a, b);

export function groundY(x, z) {
  const dx = x - CENTER.x, dz = z - CENTER.z, d = Math.hypot(dx, dz), k = THREE.MathUtils.smoothstep(d, 11, 45);
  return k * (1.1 * Math.sin(x * .09 + 1.3) * Math.cos(z * .075) + .5 * Math.sin(x * .21 + z * .17)) + THREE.MathUtils.smoothstep(d, 45, 120) * (5 + 4 * Math.sin(x * .035 + 2) * Math.cos(z * .03 + 1));
}

export function createFarm(scene) {
  const rand = rng(24), lights = [], upd = [];
  const light = (p, c, s = 1) => lights.push([p.x, p.y, p.z, c, s]);
  const put = (o, r, d, rot = 0, s = 1) => { const p = V(r, d); p.y = groundY(p.x, p.z); o.position.copy(p); o.rotation.y = FACE + rot; o.scale.setScalar(s); scene.add(o); o.updateMatrixWorld(true); return o; };
  const W = (o, x, y, z) => o.localToWorld(new THREE.Vector3(x, y, z));

  // Céu
  const sky = new THREE.Mesh(new THREE.SphereGeometry(400, 48, 32), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false,
    vertexShader: 'varying vec3 d; void main(){ d=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `varying vec3 d; void main(){ float h=d.y;
      vec3 a=vec3(1.,.74,.56), b=vec3(.80,.52,.68), c=vec3(.29,.30,.64), e=vec3(.07,.11,.34);
      vec3 k=mix(a,b,smoothstep(-.02,.10,h)); k=mix(k,c,smoothstep(.07,.24,h)); k=mix(k,e,smoothstep(.2,.6,h)); gl_FragColor=vec4(k,1.); }` }));
  scene.add(sky);
  { const n = 420, p = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const a = rand() * 6.283, y = .2 + rand() * .75, q = Math.sqrt(1 - y * y); p.set([Math.cos(a) * q * 380, y * 380, Math.sin(a) * q * 380], i * 3); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3));
    scene.add(new THREE.Points(g, new THREE.PointsMaterial({ size: 2.6, sizeAttenuation: false, map: glowTexture(), transparent: true, depthWrite: false, fog: false, color: 0xffffff }))); }
  const glow = glowTexture();
  const moonP = V(-22, 300, 82);
  const moon = new THREE.Mesh(new THREE.SphereGeometry(10, 40, 30), new THREE.MeshBasicMaterial({ color: 0xfff6dc, fog: false })); moon.position.copy(moonP); scene.add(moon);
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, color: 0xffe9b8, transparent: true, opacity: .55, depthWrite: false, fog: false })); halo.scale.setScalar(85); halo.position.copy(moonP); scene.add(halo);

  // Neve no chão
  const gg = new THREE.PlaneGeometry(320, 320, 200, 200); gg.rotateX(-Math.PI / 2); gg.translate(CENTER.x, 0, CENTER.z);
  { const p = gg.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, groundY(p.getX(i), p.getZ(i))); gg.computeVertexNormals(); }
  const nc = document.createElement('canvas'); nc.width = nc.height = 256; { const x = nc.getContext('2d'), d = x.createImageData(256, 256); for (let i = 0; i < 65536; i++) { const v = 200 + rand() * 55; d.data.set([v, v, v, 255], i * 4); } x.putImageData(d, 0, 0); }
  const nt = new THREE.CanvasTexture(nc); nt.wrapS = nt.wrapT = THREE.RepeatWrapping; nt.repeat.set(60, 60);
  const ground = new THREE.Mesh(gg, new THREE.MeshStandardMaterial({ color: 0xeef2ff, roughness: .95, bumpMap: nt, bumpScale: 1.2 })); ground.receiveShadow = true; scene.add(ground);
  // Marcas dos pneus por onde o trator chega
  for (const s of [-1, 1]) { const t = new THREE.Mesh(new THREE.PlaneGeometry(.95, 34, 1, 60), new THREE.MeshStandardMaterial({ color: 0xc9d3ee, roughness: 1, transparent: true, opacity: .75, polygonOffset: true, polygonOffsetFactor: -4 }));
    t.geometry.rotateX(-Math.PI / 2); const p = t.geometry.attributes.position; t.geometry.translate(s * 2.35, 0, -21); for (let i = 0; i < p.count; i++) p.setY(i, groundY(p.getX(i), p.getZ(i)) + .03); t.receiveShadow = true; scene.add(t); }

  // Pinheiros
  function pine(h, tiers, seed) {
    const q = rng(seed), out = [part(Cyl(.12 * h / 4, .17 * h / 4, h * .25, 10), 0x5b3a24, [0, h * .1, 0])];
    for (let i = 0; i < tiers; i++) {
      const t = i / tiers, r = h * .30 * (1 - t * .82), hh = h * (.42 - t * .12), y = h * (.16 + t * .62);
      const g = new THREE.ConeGeometry(r, hh, 30, 7, true).toNonIndexed(), p = g.attributes.position;
      for (let k = 0; k < p.count; k++) { const a = Math.atan2(p.getZ(k), p.getX(k)), v = (p.getY(k) + hh / 2) / hh, w = 1 + .13 * (1 - v) * Math.sin(a * 9 + i * 2.1); p.setX(k, p.getX(k) * w); p.setZ(k, p.getZ(k) * w); p.setY(k, p.getY(k) - .12 * r * (1 - v) * (1 + Math.sin(a * 9 + i * 2.1)) * .8); }
      g.computeVertexNormals(); const m = part(g, 0x1c6b40, [0, y + hh / 2, 0]), c = m.attributes.color, mp = m.attributes.position, A = new THREE.Color(0x1f6f44), B = new THREE.Color(SNOW), C = new THREE.Color();
      for (let k = 0; k < c.count; k++) { const v = (mp.getY(k) - y) / hh, a = Math.atan2(mp.getZ(k), mp.getX(k)); C.copy(A).lerp(B, THREE.MathUtils.smoothstep(v + .16 * Math.sin(a * 5 + i * 1.7) + .08 * Math.sin(a * 13), .28, .5)); C.toArray(c.array, k * 3); }
      out.push(m, part(new THREE.CircleGeometry(r * .96, 24), 0x123f29, [0, y + .01, 0], [Math.PI / 2, 0, 0]));
    }
    return out;
  }
  const pines = [[4, 4, 1], [5, 5, 2], [3.4, 4, 3]].map(a => mesh(pine(...a)));
  const spots = []; for (let i = 0; i < 150; i++) { const d = 30 + rand() * 60, r = (rand() - .5) * (60 + d * 1.5); if (d < 46 && r > 4 && r < 25) continue; spots.push([r, d]); }
  spots.push([-17, 17], [-20, 21], [-14.5, 23], [24, 14], [27, 18], [21, -2], [-19, 3], [-23, 8]);
  pines.forEach((m, k) => { const l = spots.filter((_, i) => i % 3 === k), im = new THREE.InstancedMesh(m.geometry, m.material, l.length), o = new THREE.Object3D(); l.forEach(([r, d], i) => { o.position.copy(V(r, d)); o.position.y = groundY(o.position.x, o.position.z) - .1; o.rotation.y = rand() * 6; o.scale.setScalar(.9 + rand() * .9); o.updateMatrix(); im.setMatrixAt(i, o.matrix); }); im.frustumCulled = false; scene.add(im); });

  // Árvore de Natal
  { const H = 7.6, P = pine(H, 6, 9), t = put(mesh(P), -7.8, 3.2);
    const balls = []; for (let i = 0; i < 64; i++) { const v = i / 64, a = i * 2.4, y = H * (.2 + v * .72), tt = (y / H - .16) / .62, r = H * .27 * Math.max(.06, 1 - tt * .84); const x = Math.cos(a) * r, z = Math.sin(a) * r; balls.push(part(Sph(.16, 16, 12), [0xe02828, 0xf6b92b, 0xe9eefc, 0x2f7de0][i % 4], [x, y, z])); }
    const bm = mesh(balls, { material: new THREE.MeshStandardMaterial({ vertexColors: true, metalness: .55, roughness: .22 }) }); t.add(bm);
    for (let i = 0; i < 110; i++) { const v = i / 110, a = v * 6.283 * 7, y = H * (.17 + v * .78), tt = (y / H - .16) / .62, r = H * .285 * Math.max(.05, 1 - tt * .83); light(W(t, Math.cos(a) * r, y, Math.sin(a) * r), COLORS[i % 5], .8); }
    const st = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 + Math.PI / 2, r = i % 2 ? .27 : .62; st[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } st.closePath();
    const star = new THREE.Mesh(new THREE.ExtrudeGeometry(st, { depth: .1, bevelSize: .06, bevelThickness: .1, bevelSegments: 2 }), new THREE.MeshStandardMaterial({ color: 0xffc531, emissive: 0xffa400, emissiveIntensity: .8, roughness: .35 })); star.position.set(0, H * 1.04, -.05); t.add(star); light(W(t, 0, H * 1.04, .3), 0xffd566, 5); }

  // Celeiro
  { const b = new THREE.Group(), red = 0xb5281f, wt = 0xfbf7ef, w = 5, h = 4.6, D = 11;
    const pf = [[-w, 0], [w, 0], [w, h], [w * .66, h + 2.5], [0, h + 4], [-w * .66, h + 2.5], [-w, h]], sh = new THREE.Shape(pf.map(p => new THREE.Vector2(...p)));
    const parts = [part(new THREE.ExtrudeGeometry(sh, { depth: D, bevelEnabled: false }), red, [0, 0, -D])];
    for (let x = -w + .5; x < w; x += .5) { const ax = Math.abs(x), top = ax > w * .66 ? h + (w - ax) / (w * .34) * 2.5 : h + 2.5 + (1 - ax / (w * .66)) * 1.5; parts.push(part(Box(.045, top, .03), 0x8f1c16, [x, top / 2, .01])); }
    const roof = [[w + .5, h - .35], [w * .66 + .12, h + 2.55], [0, h + 4.1]];
    for (const s of [-1, 1]) for (let i = 0; i < 2; i++) { const [a, c] = [roof[i], roof[i + 1]], L = Math.hypot(a[0] - c[0], a[1] - c[1]), an = Math.atan2(c[1] - a[1], c[0] - a[0]); parts.push(part(new RoundedBoxGeometry(L + .3, .42, D + 1.3, 3, .2), SNOW, [s * (a[0] + c[0]) / 2, (a[1] + c[1]) / 2 + .2, -D / 2], [0, 0, s * an])); parts.push(part(Box(L, .22, .16), wt, [s * (a[0] + c[0]) / 2, (a[1] + c[1]) / 2 - .16, .1], [0, 0, s * an]));
      for (let k = 0; k <= 9; k++) { const q = k / 9; lights.push([s * (a[0] + (c[0] - a[0]) * q), a[1] + (c[1] - a[1]) * q - .2, .75, COLORS[(k + i) % 5], 1.5, b]); } }
    for (const x of [-w, w]) parts.push(part(Box(.3, h, .3), wt, [x, h / 2, 0]));
    // portão
    parts.push(part(Box(4.6, 4.1, .12), 0x9c211a, [0, 2.05, .08]));
    for (const [x, y, ww, hh, r] of [[0, 4.1, 4.9, .24, 0], [-2.35, 2.05, .24, 4.1, 0], [2.35, 2.05, .24, 4.1, 0], [0, 2.05, .2, 4.1, 0]]) parts.push(part(Box(ww, hh, .12), wt, [x, y, .16], [0, 0, r]));
    for (const s of [-1, 1]) for (const k of [-1, 1]) parts.push(part(Box(4.5, .17, .1), wt, [s * 1.16, 2.05, .15], [0, 0, k * 1.07]));
    parts.push(part(Box(2.1, 1.7, .12), wt, [0, 6.75, .08]));
    const bm = mesh(parts); b.add(bm);
    const win = new THREE.MeshStandardMaterial({ color: 0xffc766, emissive: 0xffa940, emissiveIntensity: 1.3 });
    const gw = new THREE.Mesh(Box(1.75, 1.35, .1), win); gw.position.set(0, 6.75, .12); b.add(gw);
    b.add(mesh([part(Box(.1, 1.4, .1), wt, [0, 6.75, .17]), part(Box(1.8, .1, .1), wt, [0, 6.75, .17])]));
    // guirlanda
    const wr = [part(new THREE.TorusGeometry(.62, .2, 10, 26), 0x1d6b38, [0, 2.95, .32])]; for (let i = 0; i < 9; i++) wr.push(part(Sph(.09, 10, 8), 0xe02828, [Math.cos(i * .698) * .62, 2.95 + Math.sin(i * .698) * .62, .52]));
    wr.push(part(Sph(.2, 12, 10), 0xd81f26, [-.24, 2.33, .52], [0, 0, .4], [1.3, .7, .5]), part(Sph(.2, 12, 10), 0xd81f26, [.24, 2.33, .52], [0, 0, -.4], [1.3, .7, .5]), part(Sph(.1, 10, 8), 0xffc531, [0, 2.33, .6])); b.add(mesh(wr));
    // placa
    const c = document.createElement('canvas'); c.width = 1024; c.height = 170; const x = c.getContext('2d'), tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 8;
    const draw = () => { x.fillStyle = '#6b3f22'; x.fillRect(0, 0, 1024, 170); x.strokeStyle = '#f6e6c8'; x.lineWidth = 8; x.strokeRect(12, 12, 1000, 146); x.fillStyle = '#fff3d6'; x.font = '800 98px Grandstander, Arial Black'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('FAZENDA DO DAVI', 512, 92); tx.needsUpdate = true; };
    document.fonts.load('800 98px Grandstander').then(draw, draw);
    const sg = new THREE.Mesh(Box(6.4, 1.06, .14), [0, 0, 0, 0, 1, 0].map(k => new THREE.MeshStandardMaterial(k ? { map: tx } : { color: 0x6b3f22 }))); sg.position.set(0, 5.05, .25); b.add(sg);
    put(b, 12.5, 24, -.2);
    // silo
    const si = [part(Cyl(1.9, 1.9, 9, 36), 0xc7cddb, [0, 4.5, 0]), part(new THREE.SphereGeometry(2, 36, 14, 0, 6.3, 0, 1.57), SNOW, [0, 9, 0])]; for (let y = 1; y < 9; y += 1) si.push(part(new THREE.TorusGeometry(1.92, .06, 6, 40), 0x99a2b8, [0, y, 0], [1.571, 0, 0])); put(mesh(si), 20.5, 26);
    const pl = new THREE.PointLight(0xffb25a, 60, 18, 1.8); pl.position.copy(W(b, 0, 5, 4)); scene.add(pl); }

  // Moinho
  { const m = new THREE.Group(), p = []; for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { p.push(part(tube([[x * 1.2, 0, z * 1.2], [x * .28, 9, z * .28]], .09, 2, 6), 0xd9dde8)); } for (let y = 1; y < 9; y += 1.6) { const k = 1.2 - y * .102; for (const s of [-1, 1]) { p.push(part(Box(k * 2, .08, .08), 0xd9dde8, [0, y, s * k]), part(Box(.08, .08, k * 2), 0xd9dde8, [s * k, y, 0])); } }
    p.push(part(Box(.06, .9, 1.4), 0xc23127, [0, 9.2, -1.7]), part(Box(.12, .12, 1.8), 0xd9dde8, [0, 9.2, -.7])); m.add(mesh(p));
    const bl = [part(Sph(.22), 0xc23127)]; for (let i = 0; i < 12; i++) { const a = i * .5236; bl.push(part(Box(.5, 1.5, .05), i % 2 ? 0xf7f7fa : 0xc23127, [Math.cos(a) * 1.15, Math.sin(a) * 1.15, 0], [0, .35, a - 1.571])); } const fan = mesh(bl); fan.position.set(0, 9.2, .5); m.add(fan); upd.push((t, dt) => fan.rotation.z -= dt * .7); put(m, -9.5, 33, .25); }

  // Cerca com luzinhas
  { const p = []; for (let r = -34; r <= 34; r += 2.6) { if (Math.abs(r + 6.4) < 4.2) continue; const d = 13.5 + Math.sin(r * .1), a = V(r, d), y = groundY(a.x, a.z); a.y = y;
      p.push(part(Box(.26, 1.7, .26), WOOD, [a.x, y + .8, a.z], [0, FACE, 0]), part(new RoundedBoxGeometry(.4, .2, .4, 3, .09), SNOW, [a.x, y + 1.72, a.z], [0, FACE, 0]));
      const n = r + 2.6; if (n > 34 || Math.abs(n + 6.4) < 4.2) continue; const b = V(n, 13.5 + Math.sin(n * .1)); b.y = groundY(b.x, b.z); const mid = a.clone().add(b).multiplyScalar(.5), L = a.distanceTo(b), dir = Math.atan2(-(b.z - a.z), b.x - a.x);
      for (const hh of [.55, 1.15]) p.push(part(Box(L, .2, .1), 0x8a5633, [mid.x, mid.y + hh, mid.z], [0, dir, 0]), part(new RoundedBoxGeometry(L, .1, .17, 2, .045), SNOW, [mid.x, mid.y + hh + .13, mid.z], [0, dir, 0]));
      for (let k = 0; k < 5; k++) { const q = (k + .5) / 5, l = a.clone().lerp(b, q); l.y += 1.62 - Math.sin(q * Math.PI) * .32; l.addScaledVector(F, -.18); light(l, COLORS[(k + Math.round(r)) % 5 < 0 ? 0 : (k + Math.abs(Math.round(r))) % 5], .9); } }
    scene.add(mesh(p)); }

  // Fardos de feno
  const straw = 0xe0b04c;
  for (const [r, d, y, rot] of [[4.4, 10.8, 0, .3], [6.2, 11.2, 0, -.2], [5.3, 11, 1.55, .1]]) { const p = [part(Cyl(.8, .8, 1.5, 30), straw, [0, .78, 0], [0, 0, 1.571])]; for (let i = 1; i < 4; i++) for (const s of [-1, 1]) p.push(part(new THREE.TorusGeometry(.2 * i, .025, 6, 26), 0xb98528, [s * .755, .78, 0], [0, 1.571, 0])); for (const s of [-.4, .4]) p.push(part(new THREE.TorusGeometry(.81, .025, 6, 40), 0xc0392b, [s, .78, 0], [0, 1.571, 0])); if (y || r === 6.2) p.push(part(Sph(.8, 24, 14), SNOW, [0, 1.42, 0], [0, 0, 0], [.95, .28, .7])); const m = put(mesh(p), r, d, rot); m.position.y += y; }

  // Presentes
  { const p = []; for (const [x, z, w, h, a, b] of [[0, 0, 1.3, 1, 0xd62839, 0xffd35c], [1.35, .35, .9, .75, 0x2563c9, 0xffffff], [.55, .95, .8, .55, 0xffffff, 0xd62839], [.1, .05, .8, .6, 0x1f8a4c, 0xffd35c]]) { const y = p.length === 0 || h !== .6 ? 0 : 1; p.push(part(new RoundedBoxGeometry(w, h, w, 3, .04), a, [x, y + h / 2, z]), part(Box(w * 1.015, h * 1.015, w * .16), b, [x, y + h / 2, z]), part(Box(w * .16, h * 1.015, w * 1.015), b, [x, y + h / 2, z])); for (const s of [-1, 1]) p.push(part(new THREE.TorusGeometry(w * .13, w * .035, 8, 20), b, [x + s * w * .13, y + h + w * .08, z], [0, 0, s * .4], [1.3, .8, 1.6])); } put(mesh(p), 5.2, 2.2, .1); }

  // Boneco de neve
  { const p = [part(Sph(1.05, 32, 24), SNOW, [0, .85, 0]), part(Sph(.76, 32, 24), SNOW, [0, 2.2, 0]), part(Sph(.54, 32, 24), SNOW, [0, 3.22, 0]), part(new THREE.ConeGeometry(.09, .62, 14), 0xf07f23, [0, 3.2, .75], [1.571, 0, 0]), part(new THREE.TorusGeometry(.5, .13, 10, 30), 0xc92a2a, [0, 2.82, 0], [1.571, 0, 0]), part(new RoundedBoxGeometry(.25, .85, .1, 2, .04), 0xc92a2a, [.3, 2.4, .7], [-.15, 0, .12]), part(Cyl(.62, .62, .07, 28), 0x23242a, [0, 3.62, 0]), part(Cyl(.4, .38, .62, 28), 0x23242a, [0, 3.95, 0]), part(Cyl(.395, .39, .14, 28), 0xc92a2a, [0, 3.73, 0])];
    for (const s of [-1, 1]) p.push(part(Sph(.065), 0x17181b, [s * .19, 3.36, .48])); for (let i = -3; i <= 3; i++) p.push(part(Sph(.038), 0x17181b, [i * .075, 3.0 + i * i * .012, .5])); for (const y of [2.5, 2.2, 1.9]) p.push(part(Sph(.07), 0x17181b, [0, y, .74 - Math.abs(y - 2.2) * .12]));
    for (const s of [-1, 1]) p.push(part(tube([[s * .6, 2.3, 0], [s * 1.2, 2.65, .05], [s * 1.65, 3.05, .1]], .045, 10, 6), 0x5b3a24), part(tube([[s * 1.3, 2.73, .06], [s * 1.6, 2.7, .1]], .03, 4, 5), 0x5b3a24));
    const m = put(mesh(p), 9, 6.5, -.15); upd.push(t => m.rotation.z = Math.sin(t * 1.4) * .025); }

  // Ovelhinhas com gorro
  [[13, 9.5, -.6], [16, 10.5, .5], [-12.4, 10.6, .7]].forEach(([r, d, rot], i) => { const g = new THREE.Group(), q = rng(i + 5), p = []; for (let k = 0; k < 46; k++) { const y = 1 - 2 * (k + .5) / 46, a = k * 2.4, s = Math.sqrt(1 - y * y); p.push(part(Sph(.27 + q() * .06, 10, 8), 0xfffaf0, [Math.cos(a) * s * .52, 1.05 + y * .47, Math.sin(a) * s * .8])); } for (const x of [-.3, .3]) for (const z of [-.45, .45]) p.push(part(Cyl(.09, .08, .7, 10), 0x37302e, [x, .33, z])); g.add(mesh(p));
    const hd = mesh([part(Sph(.36), 0x3f3735, [0, 0, .12], [.3, 0, 0], [.8, .95, 1.15]), part(Sph(.13), 0x3f3735, [-.38, .08, -.02], [0, 0, .4], [1.5, .6, .8]), part(Sph(.13), 0x3f3735, [.38, .08, -.02], [0, 0, -.4], [1.5, .6, .8]), part(Sph(.075), 0xffffff, [-.14, .13, .44]), part(Sph(.075), 0xffffff, [.14, .13, .44]), part(Sph(.04), 0x111111, [-.14, .13, .505]), part(Sph(.04), 0x111111, [.14, .13, .505]), part(new THREE.TorusGeometry(.25, .085, 10, 22), 0xffffff, [0, .33, 0], [1.571, 0, 0]), part(new THREE.ConeGeometry(.25, .55, 18), 0xd2232a, [0, .6, 0], [0, 0, -.15]), part(Sph(.1), 0xffffff, [.06, .88, 0])]); hd.position.set(0, 1.42, .95); g.add(hd);
    upd.push(t => { hd.rotation.x = Math.sin(t * .9 + i * 2) * .12; hd.rotation.y = Math.sin(t * .5 + i) * .35; }); put(g, r, d, rot); });

  // Todas as luzinhas, num só desenho
  { const n = lights.length, pos = new Float32Array(n * 3), col = new Float32Array(n * 3), sz = new Float32Array(n), v = new THREE.Vector3(), c = new THREE.Color(); lights.forEach((l, i) => { v.set(l[0], l[1], l[2]); if (l[5]) l[5].localToWorld(v); v.toArray(pos, i * 3); c.set(l[3]).toArray(col, i * 3); sz[i] = l[4]; });
    const bulbs = new THREE.InstancedMesh(new THREE.SphereGeometry(.07, 8, 6), new THREE.MeshBasicMaterial(), n), o = new THREE.Object3D(); for (let i = 0; i < n; i++) { o.position.fromArray(pos, i * 3); o.scale.setScalar(sz[i] > 2 ? .01 : .6 + sz[i] * .4); o.updateMatrix(); bulbs.setMatrixAt(i, o.matrix); bulbs.setColorAt(i, c.fromArray(col, i * 3).lerp(new THREE.Color(1, 1, 1), .3)); } scene.add(bulbs); bulbs.frustumCulled = false;
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('sz', new THREE.BufferAttribute(sz, 1));
    const m = new THREE.ShaderMaterial({ uniforms: { t: { value: 0 }, map: { value: glow }, H: { value: 800 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexColors: true,
      vertexShader: 'attribute float sz; uniform float t,H; varying vec3 c; void main(){ c=color*(.55+.45*sin(t*2.2+position.x*3.1+position.y*5.3+position.z*2.3)); vec4 p=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*p; gl_PointSize=sz*H*projectionMatrix[1][1]*.42/-p.z; }',
      fragmentShader: 'uniform sampler2D map; varying vec3 c; void main(){ gl_FragColor=vec4(c*texture2D(map,gl_PointCoord).a*1.1,1.); }' });
    const pts = new THREE.Points(g, m); pts.frustumCulled = false; scene.add(pts); upd.push(t => m.uniforms.t.value = t); upd.size = h => m.uniforms.H.value = h; }

  // Neve caindo
  const N = 1500, sp = new Float32Array(N * 3), so = new Float32Array(N); for (let i = 0; i < N; i++) { sp.set([rand() * 60, rand() * 24, rand() * 60], i * 3); so[i] = rand(); }
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(sp, 3)); sg.setAttribute('o', new THREE.BufferAttribute(so, 1));
  const sm = new THREE.ShaderMaterial({ uniforms: { t: { value: 0 }, map: { value: glow }, H: { value: 800 } }, transparent: true, depthWrite: false,
    vertexShader: `attribute float o; uniform float t,H; varying float a; void main(){ vec3 p=position; p.y=mod(p.y-t*(.9+o*.8),24.); p.x=mod(p.x+sin(t*.6+o*40.)*.7+t*.35,60.)-30.; p.z=mod(p.z+cos(t*.5+o*30.)*.5,60.)-32.; vec4 q=modelViewMatrix*vec4(p,1.); gl_Position=projectionMatrix*q; a=smoothstep(3.,7.,-q.z)*.9; gl_PointSize=min(26.,(.12+o*.12)*H*projectionMatrix[1][1]*.7/-q.z); }`,
    fragmentShader: 'uniform sampler2D map; varying float a; void main(){ gl_FragColor=vec4(1.,1.,1.,smoothstep(.05,.7,texture2D(map,gl_PointCoord).a)*a); }' });
  const snow = new THREE.Points(sg, sm); snow.frustumCulled = false; snow.renderOrder = 5; scene.add(snow); upd.push(t => sm.uniforms.t.value = t);

  return { update(t, dt) { for (const f of upd) f(t, dt); }, setSize(h) { upd.size(h); sm.uniforms.H.value = h; } };
}
