import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

// Medidas obtidas ajustando uma câmera à imagem de referência (1 unidade = meia largura do capô)
const D = { yt: 3.842, yb: 1.383, L1: 2.382, Wc: 1.459, L2: 6.633, roofY: 6.085 };
const taper = (y) => THREE.MathUtils.mapLinear(y, D.yb, D.yt, .968, 1.03);

const green = new THREE.MeshPhysicalMaterial({ color: 0x3c993a, roughness: .5, clearcoat: .12, clearcoatRoughness: .4, envMapIntensity: .9 });
const darkGreen = new THREE.MeshStandardMaterial({ color: 0x0c5a1c, roughness: .7 });
const chrome = new THREE.MeshStandardMaterial({ color: 0xeef2fb, metalness: 1, roughness: .2, envMapIntensity: 2 });
const steel = new THREE.MeshStandardMaterial({ color: 0xa9adb8, metalness: .9, roughness: .35, envMapIntensity: 1.6 });
const white = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: .3, clearcoat: .5 });
const plastic = new THREE.MeshStandardMaterial({ color: 0x34363c, roughness: .45 });
const black = new THREE.MeshStandardMaterial({ color: 0x141416, roughness: .8 });

const FACE_GLSL = /* glsl */`
uniform float uOpen, uWide, uCheek;
float g1(float x){ return exp(-x*x); }
float bump(vec2 p, vec2 c, vec2 r){ vec2 d=(p-c)/r; return exp(-dot(d,d)); }
void mouth(vec2 p, out float yU, out float yL, out float c){
  float w=.545*uWide; float t=clamp(p.x/w,-1.,1.); c=1.-t*t;
  float corner=2.40+.03*uCheek;
  yU=corner-.105*c+uOpen*.03*c; yL=corner-.195*c-uOpen*.30*c;
}
float smax(float a,float b,float k){ return .5*(a+b+sqrt((a-b)*(a-b)+k*k))-.5*k; }
float faceH(vec2 p){
  float ax=abs(p.x); vec2 q=vec2(ax,p.y);
  vec2 e=(q-vec2(.505,3.16))/vec2(.345,.35); float d=length(e);
  float h=0.;
  h-=.022*smoothstep(-.1,.6,e.y)*smoothstep(1.4,.98,d);                 // leve cavidade acima dos olhos
  h+=(.034+.02*uCheek)*bump(q,vec2(.52,2.77),vec2(.36,.15));            // bochecha lisa sob os olhos
  h-=.016*bump(q,vec2(.53,2.51),vec2(.17,.08));                          // dobra suave do sorriso
  h+=.026*bump(p,vec2(0.,2.43),vec2(.38,.14));                          // buço
  float yU,yL,c; mouth(p,yU,yL,c); float cc=smoothstep(0.,.6,c);
  h+=.022*cc*g1((p.y-(yL-.045))/.055);                                  // lábio inferior
  h+=.016*bump(p,vec2(0.,1.93-uOpen*.1),vec2(.5,.2));
  h-=.006*bump(p,vec2(0.,1.69-uOpen*.1),vec2(.18,.07));
  // nariz: brota da ponte, sem emenda em cima
  vec2 nd=(p-vec2(.025,2.655))/vec2(.19,.182); float dn=dot(nd,nd);
  float dome=.165*pow(max(0.,1.-dn),.62);
  float bridge=.07*g1((p.x-.015)/.16)*smoothstep(2.62,2.80,p.y)*smoothstep(3.35,2.80,p.y);
  h+=smax(dome,bridge,.03);
  float m=min(yU-p.y,p.y-yL);
  h-=(.03+.08*uOpen)*smoothstep(-.012,.03,m)*step(.0001,c);
  vec2 edge=smoothstep(vec2(.0),vec2(.14),vec2(.94-ax,min(p.y-1.44,3.79-p.y)));
  return h*edge.x*edge.y;
}`;

function makeFace(U) {
  const w = 1.9, y0 = 1.43, y1 = 3.795;
  const g = new THREE.PlaneGeometry(w, y1 - y0, 200, 250); g.translate(0, (y0 + y1) / 2, 0);
  const m = green.clone();
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vF;' + FACE_GLSL)
      .replace('#include <begin_vertex>', `vF=position.xy; vec3 transformed=position; transformed.z+=faceH(position.xy)+.0008;
        transformed.x*=mix(.968,1.03,(position.y-${D.yb})/${(D.yt - D.yb).toFixed(3)});`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vF; uniform mat3 normalMatrix;' + FACE_GLSL)
      .replace('#include <color_fragment>', `#include <color_fragment>
        float yU,yL,mc; mouth(vF,yU,yL,mc); float mIn=min(yU-vF.y,vF.y-yL);
        float inside=step(.0001,mc)*smoothstep(-.004,.006,mIn);
        vec2 q=vec2(abs(vF.x),vF.y); float ed=length((q-vec2(.505,3.16))/vec2(.345,.35));
        vec2 en=(q-vec2(.505,3.16))/vec2(.345,.35);
        float occ=.8*g1((ed-1.0)/.13)*smoothstep(.1,.8,en.y-.25*en.x);                 // sombra fina no alto dos olhos
        occ+=.28*g1((ed-.98)/.05);
        occ+=.75*bump(q,vec2(.50,2.515-.25*(q.x-.5)),vec2(.17,.075))*smoothstep(.15,.36,q.x);
        occ+=.55*bump(vF,vec2(0.,2.485),vec2(.15,.045));                               // embaixo do nariz
        occ+=.45*smoothstep(0.,.5,mc)*g1((vF.y-(yL-.135))/.055)+.25*bump(vF,vec2(0.,1.69),vec2(.17,.06));
        occ+=.5*mc*g1((vF.y-(yU+.012))/.022);
        diffuseColor.rgb*=mix(vec3(1.),vec3(.10,.74,.50),clamp(occ,0.,1.));
        diffuseColor.rgb*=1.+.13*bump(q,vec2(.52,2.80),vec2(.30,.05));
        vec3 mouthC=mix(vec3(.012,.02,.014),vec3(.10,.010,.014),smoothstep(.08,.4,uOpen));
        float ty=vF.y-(yL+.05*mc); float tongue=smoothstep(.28,.25,length(vec2(vF.x*.8,(vF.y-yL+.12)*1.25)))*smoothstep(.12,.35,uOpen);
        mouthC=mix(mouthC,vec3(.72,.13,.15),tongue);
        float tt=abs(vF.x)/(.545*uWide);
        float teeth=smoothstep(-.125,-.115,vF.y-yU)*smoothstep(.76,.68,tt)*smoothstep(0.,.012,vF.y-yL-.010);
        mouthC=mix(mouthC,vec3(.93,.95,.97)*mix(.35,1.,smoothstep(0.,.04,yU-vF.y)),teeth);
        diffuseColor.rgb=mix(diffuseColor.rgb,mouthC,inside);`)
      .replace('#include <normal_fragment_maps>', `{
        float e=.004; float hx=(faceH(vF+vec2(e,0.))-faceH(vF-vec2(e,0.)))/(2.*e), hy=(faceH(vF+vec2(0.,e))-faceH(vF-vec2(0.,e)))/(2.*e);
        vec3 fn=normalize(vec3(-hx,-hy,1.)); fn=mix(fn,vec3(0.,0.,1.),inside); normal=normalize(normalMatrix*fn);
        nonPerturbedNormal=normal;
      }`);
  };
  const mesh = new THREE.Mesh(g, m); mesh.receiveShadow = true; return mesh;
}

function makeEye(x, U) {
  const g = new THREE.Group(); g.position.set(x * 1.01, 3.16, -.03); g.scale.set(.345, .35, .15);
  const geo = new THREE.SphereGeometry(1, 64, 48);
  const ball = new THREE.MeshPhysicalMaterial({ color: 0xf7f9ff, roughness: .55, envMapIntensity: .7, specularIntensity: .25 });
  ball.onBeforeCompile = (s) => {
    s.uniforms.uLook = U.uLook;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvP=position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vP; uniform vec2 uLook; float hl;')
      .replace('#include <color_fragment>', `#include <color_fragment>
        float pd=length(vP.xy-uLook); float pu=smoothstep(.462,.437,pd);
        hl=smoothstep(.135,.09,length(vP.xy-uLook-vec2(.17,.19)));
        diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.004),vec3(.005),smoothstep(.25,.45,pd)),pu);
        diffuseColor.rgb*=mix(1.,.72,smoothstep(.86,1.,length(vP.xy)));`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=vec3(hl);');
  };
  const e = new THREE.Mesh(geo, ball); e.receiveShadow = true; g.add(e);
  const lidM = green.clone(); lidM.side = THREE.DoubleSide;
  lidM.onBeforeCompile = (s) => {
    s.uniforms.uLid = U.uLid; s.uniforms.uLow = U.uLow;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvP=position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vP; uniform float uLid,uLow;')
      .replace('#include <clipping_planes_fragment>', 'if(vP.y<mix(-1.05,1.05,uLid)-.2*(vP.x*vP.x-.4)*step(uLid,.98) && vP.y>mix(-1.05,.4,uLow)-.35*vP.x*vP.x) discard;');
  };
  const lid = new THREE.Mesh(geo, lidM); lid.scale.setScalar(1.045); g.add(lid);
  return g;
}

/* ---------- Pneus ---------- */
const NT = 26;
function groove(u, a) { // 1 = sulco, 0 = borracha
  const s = a / .37, as = Math.abs(s); if (as > 1.12) return 0;
  const tri = (x) => Math.abs(((x % 1) + 1) % 1 - .5) * 2;
  const ph = u + as * .95 + (as > .42 ? .5 : 0);
  const d = .5 - Math.abs((((ph % 1) + 1) % 1) - .5);
  const wl = .035 + .10 * THREE.MathUtils.smoothstep(as, .72, 1.05);
  const lat = 1 - THREE.MathUtils.smoothstep(d, wl * .5, wl * 1.5);
  const z = .05 * (tri(u + .2) - .5);
  const cir = Math.max(1 - THREE.MathUtils.smoothstep(Math.abs(s - z * .7), .012, .035), 1 - THREE.MathUtils.smoothstep(Math.abs(as - .42 - z), .012, .038));
  return Math.max(lat, as < .9 ? cir : 0) * (1 - THREE.MathUtils.smoothstep(as, 1.02, 1.12));
}
function wheelGeometry() {
  const pr = new THREE.CatmullRomCurve3([[.60, .27], [.635, .325], [.70, .37], [.80, .392], [.89, .375], [.955, .325], [.988, .23], [1, .1], [1.002, 0], [1, -.1], [.988, -.23], [.955, -.325], [.89, -.375], [.80, -.392], [.70, -.37], [.60, -.30]].map(([r, a]) => new THREE.Vector3(r, a, 0)));
  const N = 72, pts = []; for (let i = 0; i <= N; i++) { const p = pr.getPoint(i / N); pts.push(new THREE.Vector2(p.x, p.y)); }
  const seg = NT * 14, g = new THREE.LatheGeometry(pts, seg), P = g.attributes.position, U = g.attributes.uv;
  for (let i = 0; i < P.count; i++) {
    const a = P.getY(i), r = Math.hypot(P.getX(i), P.getZ(i));
    if (r > .88) { const k = 1 - .022 * groove(U.getX(i) * NT, a) / r; P.setX(i, P.getX(i) * k); P.setZ(i, P.getZ(i) * k); }
  }
  const W = 128, H = 1024, mk = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; return c; };
  const cc = mk(), cb = mk(), xc = cc.getContext('2d'), xb = cb.getContext('2d'), ic = xc.createImageData(W, H), ib = xb.createImageData(W, H);
  for (let y = 0; y < H; y++) {
    const p = pr.getPoint(1 - y / (H - 1)), tread = p.x > .88;
    for (let x = 0; x < W; x++) {
      const k = tread ? groove(x / W, p.y) : 0, i = (y * W + x) * 4, n = (Math.random() - .5) * 5;
      ic.data[i] = 66 + 26 * k + n; ic.data[i + 1] = 62 + 20 * k + n; ic.data[i + 2] = 62 + 14 * k + n; ic.data[i + 3] = 255;
      const b = 220 - 170 * k + n; ib.data[i] = ib.data[i + 1] = ib.data[i + 2] = b; ib.data[i + 3] = 255;
    }
  }
  xc.putImageData(ic, 0, 0); xb.putImageData(ib, 0, 0);
  const tex = (c, srgb) => { const t = new THREE.CanvasTexture(c); t.wrapS = THREE.RepeatWrapping; t.repeat.x = NT; t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; };
  const rubber = new THREE.MeshStandardMaterial({ map: tex(cc, true), bumpMap: tex(cb), bumpScale: 2.2, roughness: .85, side: THREE.DoubleSide });
  const v = (l) => l.map(([r, a]) => new THREE.Vector2(r, a));
  const smooth = (l, n) => new THREE.SplineCurve(v(l)).getPoints(n);
  const rim = new THREE.LatheGeometry(smooth([[.60, -.28], [.615, 0], [.622, .29], [.628, .325], [.612, .335], [.59, .31], [.55, .22], [.47, .13], [.40, .115], [.365, .16], [.31, .235], [.22, .275], [.1, .285], [.001, .285]], 70), 72);
  const bolt = new THREE.LatheGeometry(smooth([[.128, .25], [.128, .345], [.115, .372], [.08, .383], [.001, .385]], 24), 32);
  const back = new THREE.CircleGeometry(.62, 48); back.rotateX(Math.PI / 2); back.translate(0, -.06, 0);
  for (const q of [g, rim, bolt, back]) q.rotateZ(-Math.PI / 2);
  return { g, rubber, rim, bolt, back };
}

export function createTractor() {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const U = { uOpen: { value: 0 }, uWide: { value: 1 }, uCheek: { value: 0 }, uLook: { value: new THREE.Vector2(-.3, -.06) }, uLid: { value: 1 }, uLow: { value: 0 } };
  const greenD = green.clone(); greenD.side = THREE.DoubleSide; const rimM = greenD, steelD = steel.clone(); steelD.side = THREE.DoubleSide; const chromeD = chrome.clone(); chromeD.side = THREE.DoubleSide;
  const add = (g, m, x = 0, y = 0, z = 0, parent = body) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; parent.add(o); return o; };
  const box = (x0, x1, y0, y1, z0, z1, r, m) => add(new RoundedBoxGeometry(x1 - x0, y1 - y0, z1 - z0, 5, r), m, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
  const cyl = (r0, r1, h, m, x, y, z, s = 32) => add(new THREE.CylinderGeometry(r1, r0, h, s), m, x, y, z);

  // Capô, levemente mais largo em cima, com a frente recortada para o rosto
  const hood = new RoundedBoxGeometry(2, D.yt - D.yb, D.L1 + .3, 6, .045);
  hood.translate(0, (D.yt + D.yb) / 2, -(D.L1 + .3) / 2);
  { const p = hood.attributes.position; for (let i = 0; i < p.count; i++) p.setX(i, p.getX(i) * taper(p.getY(i))); }
  const hoodM = green.clone(); hoodM.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvP=position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vP;')
      .replace('#include <clipping_planes_fragment>', `float tw=mix(.968,1.03,(vP.y-${D.yb})/2.459); if(vP.z>-.03 && abs(vP.x)<.943*tw && vP.y>1.438 && vP.y<3.787) discard;`);
  };
  add(hood, hoodM);
  const back = add(new THREE.BoxGeometry(1.9, 2.3, .05), darkGreen, 0, 2.6, -.3); back.castShadow = false;
  body.add(makeFace(U));
  const nose = add(new THREE.SphereGeometry(1, 48, 32), green, 0.015, 2.68, .1); nose.scale.set(.168, .172, .175); nose.name = 'nose'; nose.visible = false; // só para detectar o toque
  body.add(makeEye(-.505, U), makeEye(.505, U));

  // Para-choque e placa
  box(-1.115, 1.115, .787, 1.383, -.62, .065, .035, green);
  const pc = document.createElement('canvas'); pc.width = 768; pc.height = 224; const x = pc.getContext('2d');
  x.fillStyle = '#17181a'; x.fillRect(0, 0, 768, 224); x.fillStyle = '#fbfbf8'; x.beginPath(); x.roundRect(17, 17, 734, 190, 8); x.fill();
  const plateT = new THREE.CanvasTexture(pc); plateT.colorSpace = THREE.SRGBColorSpace; plateT.anisotropy = 8;
  const drawPlate = () => { x.fillStyle = '#17181a'; x.font = '800 178px Grandstander, Arial Black, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.letterSpacing = '14px'; x.fillText('DAVI', 391, 124); plateT.needsUpdate = true; };
  (document.fonts ? document.fonts.load('800 100px Grandstander').then(drawPlate, drawPlate) : drawPlate());
  box(-.76, .76, .862, 1.305, .04, .088, .015, black);
  const plate = add(new THREE.PlaneGeometry(1.49, .43), new THREE.MeshStandardMaterial({ map: plateT, roughness: .4 }), 0, 1.0835, .0895); plate.castShadow = false;

  // Cabine aberta
  const zb = -D.L1, ze = -D.L2, yc = 3.822, y0 = 1.02;
  box(-D.Wc, -D.Wc + .3, y0, yc, ze, zb, .035, green); box(D.Wc - .3, D.Wc, y0, yc, ze, zb, .035, green);
  box(-D.Wc + .02, D.Wc - .02, y0, yc - .004, ze, ze + .3, .035, green); box(-D.Wc + .02, D.Wc - .02, y0, yc - .004, zb - .55, zb - .002, .035, green);
  box(-1.3, 1.3, 1.9, 2.05, ze + .1, zb - .1, .02, darkGreen);
  for (const s of [-1, 1]) box(s > 0 ? D.Wc - .1 : -D.Wc - .05, s > 0 ? D.Wc + .05 : -D.Wc + .1, y0 - .08, y0 + .17, ze + .1, zb - .02, .035, green);
  box(-.62, .62, 2.05, 2.75, -5.6, -4.6, .12, plastic); const sb = box(-.62, .62, 2.6, 3.75, -5.85, -5.6, .11, plastic); sb.rotation.x = -.12;
  // Porta: relevo com contorno
  const door = new THREE.Shape(); // (z, y)
  door.moveTo(-5.95, 3.79); door.lineTo(-5.95, 3.17); door.lineTo(-4.55, 3.03); door.bezierCurveTo(-3.75, 3.0, -3.65, 2.35, -3.3, 2.32); door.lineTo(-2.93, 2.32); door.lineTo(-2.93, 3.79); door.closePath();
  for (const s of [-1, 1]) {
    const dg = new THREE.ExtrudeGeometry(door, { depth: .008, bevelEnabled: true, bevelSize: .012, bevelThickness: .012, bevelSegments: 3, curveSegments: 20 });
    const line = new THREE.ExtrudeGeometry(door, { depth: .003, bevelEnabled: true, bevelSize: .026, bevelThickness: .001, bevelSegments: 1, curveSegments: 20 });
    for (const [q, m, o] of [[dg, greenD, .0], [line, new THREE.MeshStandardMaterial({ color: 0x13601c, roughness: .8, side: THREE.DoubleSide }), 0]]) {
      q.applyMatrix4(new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 0, 1), new THREE.Vector3(0, 1, 0), new THREE.Vector3(s, 0, 0)));
      if (s > 0) for (const at of [q.attributes.position, q.attributes.normal]) for (let i = 0; i < at.count; i += 3) for (let k = 0; k < 3; k++) { // lado espelhado: inverte a ordem dos triângulos
        const u = at.array, j = (i + 1) * 3 + k, l = (i + 2) * 3 + k; [u[j], u[l]] = [u[l], u[j]]; }
      const d = add(q, m, s * (D.Wc + o), 0, 0); d.castShadow = false;
    }
    for (const [y, h] of [[3.12, .15], [2.935, .2], [2.77, .11]]) cyl(.072, .072, h, green, s * (D.Wc + .045), y, -2.86, 24);
    cyl(.058, .058, .5, darkGreen, s * (D.Wc + .045), 2.96, -2.86, 20);
  }

  // Volante
  const sw = new THREE.Group(); sw.position.set(0, 3.93, -3.35); sw.rotation.x = -.42; body.add(sw);
  const ring = add(new THREE.TorusGeometry(.62, .068, 20, 64), plastic, 0, 0, 0, sw); ring.rotation.x = Math.PI / 2;
  for (let i = 0; i < 3; i++) { const sp = add(new RoundedBoxGeometry(.6, .05, .13, 3, .024), plastic, 0, 0, 0, sw); const a = i * 2.094 + 1.571; sp.position.set(Math.cos(a) * .31, -.03, Math.sin(a) * .31); sp.rotation.y = -a; }
  const hubS = add(new THREE.CylinderGeometry(.13, .15, .1, 24), plastic, 0, -.02, 0, sw); const col = add(new THREE.CylinderGeometry(.06, .06, 1.2, 16), plastic, 0, -.6, 0, sw);

  // Colunas e teto
  const post = (bx, bz, tx, tz, r) => {
    const A = new THREE.Vector3(bx, yc - .02, bz), B = new THREE.Vector3(tx, D.roofY + .03, tz), d = B.clone().sub(A), L = d.length();
    const prof = [[r * 1.45, 0], [r * 1.45, .06], [r * 1.28, .1], [r * 1.05, .125], [r, .17], [r * .9, L - .2], [r * .95, L - .16], [r * 1.3, L - .13], [r * 1.4, L - .08], [r * 1.4, L]].map(p => new THREE.Vector2(...p));
    const o = add(new THREE.LatheGeometry(prof, 32), greenD); o.position.copy(A); o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
  };
  for (const s of [-1, 1]) { post(s * 1.27, -2.6, s * 1.17, -3.36, .13); post(s * 1.27, -6.4, s * 1.17, -6.25, .115); }
  const rs = (w, z0, z1, r) => { const s = new THREE.Shape(), h = [z0, z1]; s.moveTo(-w + r, h[0]); s.lineTo(w - r, h[0]); s.quadraticCurveTo(w, h[0], w, h[0] + r); s.lineTo(w, h[1] - r); s.quadraticCurveTo(w, h[1], w - r, h[1]); s.lineTo(-w + r, h[1]); s.quadraticCurveTo(-w, h[1], -w, h[1] - r); s.lineTo(-w, h[0] + r); s.quadraticCurveTo(-w, h[0], -w + r, h[0]); return s; };
  const roofG = new THREE.ExtrudeGeometry(rs(1.36, 3.17, 6.53, .22), { depth: .14, bevelEnabled: true, bevelSize: .075, bevelThickness: .075, bevelSegments: 8, curveSegments: 12 });
  roofG.rotateX(-Math.PI / 2); add(roofG, white, 0, D.roofY + .07, 0);
  const under = new THREE.ExtrudeGeometry(rs(1.36, 3.17, 6.53, .22), { depth: .02, bevelEnabled: false, curveSegments: 12 }); under.rotateX(-Math.PI / 2); add(under, green, 0, D.roofY - .012, 0);

  // Escapamento
  const L = (pts, m, n) => add(new THREE.LatheGeometry(n ? new THREE.SplineCurve(pts.map(p => new THREE.Vector2(...p))).getPoints(n) : pts.map(p => new THREE.Vector2(...p)), 56), m, 0, 0, -.667);
  L([[.2, 3.84], [.2, 3.875], [.172, 3.885], [.172, 6.0]], chromeD);
  L([[.17, 4.1], [.245, 4.105], [.268, 4.13]], chromeD); L([[.268, 4.13], [.305, 4.36], [.328, 4.65], [.332, 4.85], [.318, 5.1], [.285, 5.32]], chromeD, 30); L([[.285, 5.32], [.272, 5.342], [.17, 5.35]], chromeD);
  L([[.172, 5.97], [.222, 5.975], [.228, 5.99], [.228, 6.12], [.222, 6.135], [.15, 6.135], [.14, 5.9]], chromeD); L([[.001, 5.95], [.15, 5.95]], new THREE.MeshStandardMaterial({ color: 0x101012, side: THREE.DoubleSide }));
  const cap = new THREE.Group(); cap.position.set(-.235, 6.155, -.667); body.add(cap);
  add(new THREE.CylinderGeometry(.235, .235, .035, 40), chrome, .235, .015, 0, cap);
  const hinge = add(new THREE.CylinderGeometry(.055, .055, .1, 20), chrome, -.02, .0, 0, cap); hinge.rotation.x = Math.PI / 2;

  // Chassi, eixos e mangas de eixo
  box(-.7, .7, .72, 1.42, -6.3, -.4, .05, darkGreen);
  const axle = (z, y, w, r, m) => { const a = cyl(r, r, w, m, 0, y, z); a.rotation.z = Math.PI / 2; };
  axle(-.605, 1.082, 3.7, .11, darkGreen); axle(-4.267, 1.481, 4, .2, steel);
  for (const s of [-1, 1]) {
    cyl(.085, .085, .62, chrome, s * 1.5, 1.08, -.605); cyl(.15, .15, .055, chrome, s * 1.5, 1.38, -.605); cyl(.15, .15, .055, chrome, s * 1.5, .79, -.605);
    box(Math.min(s * .7, s * 1.45), Math.max(s * .7, s * 1.45), .9, 1.02, -.75, -.45, .03, darkGreen);
  }

  // Rodas
  const W = wheelGeometry(), wheels = [], steer = [];
  const wheel = (sx, z, R, xc) => {
    const st = new THREE.Group(); st.position.set(sx * xc, R, z); st.scale.set(R * (R < 1.2 ? .84 : 1), R, R); root.add(st); const fl = add(new THREE.CylinderGeometry(.2, .24, .12, 32), steel, 0, 0, 0, st); fl.rotation.z = -sx * Math.PI / 2; fl.position.x = -sx * .13;
    const flip = new THREE.Group(); if (sx < 0) flip.rotation.y = Math.PI; st.add(flip);
    const sp = new THREE.Group(); flip.add(sp);
    add(W.g, W.rubber, 0, 0, 0, sp); add(W.rim, rimM, 0, 0, 0, sp); add(W.bolt, steelD, 0, 0, 0, sp); add(W.back, new THREE.MeshStandardMaterial({ color: 0x2f9a34, side: THREE.DoubleSide }), 0, 0, 0, sp);
    wheels.push({ sp, R, s: sx }); return st;
  };
  steer.push(wheel(-1, -.605, 1.082, 2.2), wheel(1, -.605, 1.082, 2.2)); wheel(-1, -4.267, 1.481, 2.41); wheel(1, -4.267, 1.481, 2.41);
  root.traverse(o => { if (o.isMesh && !o.name) o.name = 'tractor'; });
  return { root, body, U, cap, steer, sw, wheels, exhaust: new THREE.Vector3(0, 6.25, -.667),
    roll(d) { for (const w of wheels) w.sp.rotation.x += w.s * d / w.R; } };
}
