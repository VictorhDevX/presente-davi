import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { part, mesh, tube, glowTexture } from './util.js';
import { R, F, CENTER } from './farm.js';
const S = (r, a = 18, b = 14) => new THREE.SphereGeometry(r, a, b), C = (a, b, h, s = 14) => new THREE.CylinderGeometry(a, b, h, s), Cap = (r, l) => new THREE.CapsuleGeometry(r, l, 6, 14);

function reindeer(red) { // olha para +Z
  const g = new THREE.Group(), fur = 0xa9713f, lt = 0xe6c79c, dk = 0x4b2d1a, p = [
    part(Cap(.36, .85), fur, [0, 1.35, 0], [1.571, 0, 0]), part(S(.33), lt, [0, 1.27, .5], [0, 0, 0], [.85, .95, .8]), part(Cap(.19, .55), fur, [0, 1.85, .78], [.55, 0, 0]), part(S(.3), lt, [0, 1.62, .78], [.5, 0, 0], [.8, 1, .75]),
    part(S(.27), fur, [0, 2.27, 1.0], [0, 0, 0], [.9, .95, 1.05]), part(Cap(.15, .2), lt, [0, 2.17, 1.28], [1.5, 0, 0]), part(S(red ? .125 : .085), red ? 0xff1f1f : 0x2a1a14, [0, 2.23, 1.52]), part(S(.14), lt, [0, 1.55, -.8], [.6, 0, 0], [.8, 1.3, .8]),
    part(new THREE.TorusGeometry(.37, .05, 8, 24), 0xc81e28, [0, 1.37, .28]), part(new THREE.TorusGeometry(.225, .05, 8, 24), 0xc81e28, [0, 1.8, .75], [2.1, 0, 0]), part(S(.08), 0xffc531, [0, 1.58, .98])];
  for (const s of [-1, 1]) { p.push(part(S(.1), fur, [s * .3, 2.4, .88], [0, 0, s * .5], [1.7, .7, .6]), part(S(.055), 0x15100d, [s * .2, 2.33, 1.17]), part(S(.02), 0xffffff, [s * .215, 2.355, 1.215]),
    part(tube([[s * .1, 2.48, .93], [s * .28, 2.8, .8], [s * .36, 3.1, .88], [s * .28, 3.35, 1.0]], .038, 16, 6), dk), part(tube([[s * .26, 2.76, .82], [s * .5, 2.95, .9]], .032, 6, 6), dk), part(tube([[s * .35, 3.05, .87], [s * .56, 3.2, .92]], .028, 6, 6), dk), part(tube([[s * .2, 2.68, .86], [s * .16, 2.85, 1.1]], .03, 6, 6), dk)); }
  g.add(mesh(p, { shadow: false })); const legs = [];
  for (const [x, z] of [[-.19, .5], [.19, .5], [-.19, -.5], [.19, -.5]]) { const up = new THREE.Group(); up.position.set(x, 1.2, z); up.add(mesh([part(Cap(.1, .38), fur, [0, -.25, 0])], { shadow: false })); const lo = mesh([part(Cap(.065, .4), fur, [0, -.26, 0]), part(C(.07, .085, .14), dk, [0, -.54, 0])], { shadow: false }); lo.position.y = -.5; up.add(lo); g.add(up); legs.push({ up, lo, f: z > 0 }); }
  if (red) { const h = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(), color: 0xff3020, blending: THREE.AdditiveBlending, depthWrite: false })); h.position.set(0, 2.23, 1.55); h.scale.setScalar(1.5); g.add(h); }
  g.userData.run = (t) => { for (const l of legs) { const a = Math.sin(t * 7.5 + (l.f ? 0 : 2.4)); l.up.rotation.x = -a * .75 - (l.f ? .25 : -.2); l.lo.rotation.x = l.f ? .75 + a * .5 : .5 - a * .45; } g.position.y = Math.sin(t * 7.5) * .1; g.rotation.x = Math.cos(t * 7.5) * .05; };
  return g;
}

export function createSanta(scene) {
  const g = new THREE.Group(), RED = 0xd01c24, W = 0xffffff, GOLD = 0xf6bd38, SK = 0xf3b58f; scene.add(g); g.visible = false;
  // Trenó (perfil z,y extrudado em x)
  const sh = new THREE.Shape(); sh.moveTo(-1.7, .55); sh.lineTo(1.0, .55); sh.bezierCurveTo(1.7, .6, 1.95, 1.2, 1.75, 1.85); sh.bezierCurveTo(1.6, 1.55, 1.3, 1.35, .7, 1.35); sh.lineTo(-.3, 1.35); sh.bezierCurveTo(-.9, 1.4, -1.25, 2.0, -1.95, 2.4); sh.bezierCurveTo(-2.1, 1.7, -2.05, .9, -1.7, .55);
  const eg = new THREE.ExtrudeGeometry(sh, { depth: 1.5, bevelSize: .07, bevelThickness: .07, bevelSegments: 3, curveSegments: 20 }); eg.translate(0, 0, -.75);
  const p = [part(eg, RED, [0, 0, 0], [0, -Math.PI / 2, 0])];
  const edge = [[-1.95, 2.45], [-1.25, 2.02], [-.75, 1.55], [-.3, 1.4], [.7, 1.4], [1.35, 1.5], [1.76, 1.9]];
  for (const s of [-1, 1]) { p.push(part(tube(edge.map(([z, y]) => [s * .78, y, z]), .07, 50), GOLD), part(tube([[s * .72, .12, -2.1], [s * .72, .08, 0], [s * .72, .1, 1.7], [s * .72, .35, 2.4], [s * .72, .85, 2.55], [s * .72, 1.0, 2.25]], .06, 50), GOLD), part(new THREE.TorusGeometry(.28, .04, 8, 26), GOLD, [s * .84, 1.0, .75], [0, 1.571, 0]), part(new THREE.TorusGeometry(.28, .04, 8, 26), GOLD, [s * .84, 1.0, -.9], [0, 1.571, 0])); for (const z of [-1.3, 0, 1.1]) p.push(part(C(.045, .045, .55), GOLD, [s * .72, .33, z])); }
  // Saco de presentes
  p.push(part(S(.85, 24, 18), 0x8a5a34, [0, 2.0, -1.2], [0, 0, 0], [.9, 1.05, .75]), part(C(.4, .28, .35), 0x9d6a3f, [0, 2.95, -1.2]), part(new THREE.TorusGeometry(.31, .06, 8, 20), GOLD, [0, 2.82, -1.2], [1.571, 0, 0]), part(new RoundedBoxGeometry(.5, .5, .5, 2, .04), 0x2a6fd6, [.2, 3.15, -1.2], [.2, .5, .2]), part(new RoundedBoxGeometry(.42, .42, .42, 2, .04), 0x26a35a, [-.28, 3.1, -1.1], [.3, .1, -.2]));
  // Papai Noel
  p.push(part(S(.62, 26, 20), RED, [0, 1.95, .1], [0, 0, 0], [1, 1.1, .95]), part(new THREE.TorusGeometry(.6, .085, 10, 32), 0x17181b, [0, 1.85, .1], [1.571, 0, 0]), part(new RoundedBoxGeometry(.26, .22, .1, 2, .03), GOLD, [0, 1.85, .76]), part(C(.07, .07, .9), W, [0, 2.2, .62], [-.35, 0, 0], [1.2, .7, 1]), part(S(.36, 24, 18), SK, [0, 2.88, .16]),
    part(S(.36, 22, 16), W, [0, 2.66, .28], [0, 0, 0], [1.05, .95, .8]), part(S(.25, 16, 12), W, [0, 2.4, .36], [0, 0, 0], [1, 1.1, .7]), part(S(.13), W, [-.13, 2.79, .5], [0, 0, .35], [1.4, .6, .7]), part(S(.13), W, [.13, 2.79, .5], [0, 0, -.35], [1.4, .6, .7]), part(S(.075), 0xe88a72, [0, 2.88, .53]), part(S(.04), 0x17181b, [-.13, 2.97, .48]), part(S(.04), 0x17181b, [.13, 2.97, .48]),
    part(new THREE.TorusGeometry(.32, .1, 12, 28), W, [0, 3.1, .13], [1.45, 0, 0]), part(new THREE.ConeGeometry(.32, .7, 22), RED, [0, 3.42, .02], [-.4, 0, 0]), part(S(.12), W, [0, 3.72, -.15]), part(Cap(.17, .5), RED, [.6, 2.05, .4], [1.0, 0, .3]), part(S(.15), W, [.68, 1.9, .72]));
  const fig = mesh(p, { shadow: false, material: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .55 }) }); g.add(fig);
  const arm = mesh([part(Cap(.17, .55), RED, [-.0, .38, 0]), part(new THREE.TorusGeometry(.15, .07, 8, 18), W, [0, .72, 0], [1.571, 0, 0]), part(S(.16), W, [0, .88, 0]), part(S(.07), W, [.14, .84, 0])], { shadow: false }); arm.position.set(-.52, 2.25, .15); g.add(arm);
  // Renas
  const deer = []; for (let i = 0; i < 3; i++) for (const s of [-1, 1]) { const d = reindeer(false); const h = new THREE.Group(); h.position.set(s * .72, .1, 4.4 + i * 2.75); h.add(d); g.add(h); deer.push([d, i * 1.1 + (s > 0 ? .7 : 0)]); }
  const ru = reindeer(true), rh = new THREE.Group(); rh.position.set(0, .1, 12.7); rh.add(ru); g.add(rh); deer.push([ru, .4]);
  const rn = []; for (const s of [-1, 1]) rn.push(part(tube([[s * .35, 2.0, .7], [s * .3, 1.75, 3], [s * .3, 1.75, 7], [s * .3, 1.75, 10.5], [s * .2, 1.7, 13]], .028, 40, 5), 0x6d1f16)); g.add(mesh(rn, { shadow: false }));
  g.scale.setScalar(1.12);

  // Rastro de estrelinhas
  const N = 260, pos = new Float32Array(N * 3).fill(-999), life = new Float32Array(N), geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('life', new THREE.BufferAttribute(life, 1));
  const m = new THREE.ShaderMaterial({ uniforms: { map: { value: glowTexture() }, H: { value: 800 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: 'attribute float life; uniform float H; varying float l; void main(){ l=life; vec4 p=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*p; gl_PointSize=(.25+.6*l)*H*projectionMatrix[1][1]*.5/-p.z; }', fragmentShader: 'uniform sampler2D map; varying float l; void main(){ gl_FragColor=vec4(vec3(1.,.82,.42)*texture2D(map,gl_PointCoord).a*l*1.4,1.); }' });
  const tr = new THREE.Points(geo, m); tr.frustumCulled = false; scene.add(tr);
  const v = new THREE.Vector3(); let k = 0, x = 99, acc = 0; const D = 34, LIM = 34, SPEED = 5.6;
  const place = (q, o) => o.copy(CENTER).addScaledVector(R, q).addScaledVector(F, D).setY(13.1 + Math.cos(q * .055) * 1.7);
  const tip = new THREE.Vector3();
  return { group: g, setSize(h) { m.uniforms.H.value = h; }, get flying() { return g.visible; }, get x() { return x; },
    fly(from = -LIM) { x = from; g.visible = true; },
    update(t, dt) {
      if (g.visible) { x += dt * SPEED; if (x > LIM) g.visible = false; place(x, g.position); place(x + 1, tip); g.lookAt(tip); g.position.y += Math.sin(t * 1.3) * .25; g.rotateZ(Math.sin(t * 1.1) * .04);
        for (const [d, o] of deer) d.userData.run(t + o); arm.rotation.z = .55 + Math.sin(t * 6) * .35; 
        acc += dt * 55; while (acc > 1) { acc--; v.set((Math.random() - .5) * 1.6, .3 + Math.random() * .6, -2 - Math.random()); g.localToWorld(v); v.toArray(pos, k * 3); life[k] = 1; k = (k + 1) % N; } }
      for (let i = 0; i < N; i++) if (life[i] > 0) { life[i] = Math.max(0, life[i] - dt * .28); pos[i * 3 + 1] -= dt * .6; } geo.attributes.position.needsUpdate = geo.attributes.life.needsUpdate = true; } };
}
