/* Brownie 3D em WebGL com texturas fotográficas (Higgsfield).
   O topo é uma textura fixa: o craquelado nunca muda. Giro 360° real, sozinho,
   segue o dedo/mouse (só arrastando), gira com a rolagem e tem inércia. */
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const cv = document.getElementById('b3d'), palco = document.getElementById('palco');
let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true, powerPreference: 'high-performance' }); }
catch (e) { throw e; } // sem WebGL: a foto (poster) continua no lugar

renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0;

const scene = new THREE.Scene();
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 50);
const ELEV = 0.40; // ~23°, o mesmo ângulo da foto de estúdio
camera.position.set(0, Math.sin(ELEV) * 3.9, Math.cos(ELEV) * 3.9);
camera.lookAt(0, -0.02, 0);

// luz: chave quente em cima à esquerda, contraluz caramelo/vermelho, preenchimento suave
scene.add(new THREE.HemisphereLight(0xffe6d0, 0x2a120a, 0.55));
const key = new THREE.DirectionalLight(0xfff0e0, 1.9); key.position.set(-1.6, 2.4, 1.8); scene.add(key);
const rim = new THREE.DirectionalLight(0xff6a3d, 2.2); rim.position.set(1.8, 1.0, -2.2); scene.add(rim);
const fill = new THREE.DirectionalLight(0xffd2a8, 1.3); fill.position.set(1.2, 0.2, 2.6); scene.add(fill);

const loader = new THREE.TextureLoader();
const aniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
function tex(url) {
  return new Promise((ok, err) => loader.load(url, t => {
    t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = aniso; ok(t);
  }, undefined, err));
}

const [topo, lado] = await Promise.all([tex('tex/topo.webp'), tex('tex/lado.webp')]);

// Montagem em camadas, como o brownie de verdade: massa de cima, recheio saltado, massa de baixo.
// Cada lateral usa um trecho diferente da foto (e espelhado), pra não parecer repetido.
function corte(t0, i, v0, vh) {
  const t = t0.clone(); t.wrapS = THREE.RepeatWrapping; t.needsUpdate = true;
  const o = [0, 0.3, 0.12, 0.38][i], f = i % 2;
  t.repeat.set(f ? -0.62 : 0.62, vh); t.offset.set(f ? o + 0.62 : o, v0);
  return t;
}
const ruido = (x, y, z) => Math.sin(x * 7.1 + z * 3.3) * Math.cos(z * 6.7 - y * 2.1) + 0.5 * Math.sin(x * 15.3 - z * 13.7 + y * 9.1);
// bordas artesanais (irregularidade fixa: não anima, o topo nunca muda)
function irregular(geo, w, h, amp, domo) {
  const p = geo.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const r = Math.max(Math.abs(v.x), Math.abs(v.z)) / (w / 2);
    if (r > 0.88) { const k = amp * ruido(v.x, v.y * 3, v.z); v.x += Math.sign(v.x) * k; v.z += Math.sign(v.z) * k; }
    if (domo && v.y > h / 2 - 0.03) v.y += domo * (1 - Math.min(1, (v.x * v.x + v.z * v.z) * 3.2)) + 0.004 * ruido(v.z * 2, 0, v.x * 2);
    p.setXYZ(i, v.x, v.y, v.z);
  }
  return geo;
}
function bloco(w, h, r) {
  const g = new THREE.BoxGeometry(w, h, w, 48, 10, 48), p = g.attributes.position, nr = g.attributes.normal, v = new THREE.Vector3(), c = new THREE.Vector3(), d = new THREE.Vector3();
  const ix = w / 2 - r, iy = h / 2 - r;
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    c.set(Math.max(-ix, Math.min(ix, v.x)), Math.max(-iy, Math.min(iy, v.y)), Math.max(-ix, Math.min(ix, v.z)));
    d.subVectors(v, c); if (d.lengthSq() > 1e-9) { d.normalize(); v.copy(c).addScaledVector(d, r); nr.setXYZ(i, d.x, d.y, d.z); }
    p.setXYZ(i, v.x, v.y, v.z);
  }
  return g;
}
const W = 1, HT = 0.25, HC = 0.1, HB = 0.2, H = HT + HC + HB;
const miolo = new THREE.MeshStandardMaterial({ color: 0x2a140b, roughness: 0.95 });
function camada(w, h, v0, vh, topoMat, amp, domo) {
  const lados = [0, 1, 2, 3].map(i => { const m = corte(lado, i, v0, vh); return new THREE.MeshStandardMaterial({ map: m, bumpMap: m, bumpScale: 1.0, roughness: 0.68, envMapIntensity: 0.3 }); });
  return new THREE.Mesh(irregular(bloco(w, h, 0.045), w, h, amp, domo), [lados[0], lados[1], topoMat, miolo, lados[2], lados[3]]);
}
const mTopo = new THREE.MeshStandardMaterial({ map: topo, bumpMap: topo, bumpScale: 0.9, roughness: 0.58, envMapIntensity: 0.35 });
const cima = camada(W, HT, 0.53, 0.47, mTopo, 0.016, 0.012);
const baixo = camada(W * 0.985, HB, 0.0, 0.3, miolo, 0.012, 0);
cima.position.y = H / 2 - HT / 2; baixo.position.y = -H / 2 + HB / 2;

// recheio: bisnaga em ondas que saltam pra fora das bordas, brilhante
// superfície contínua em volta (quadrado arredondado), com as ondas da bisnaga
const cg = new THREE.BufferGeometry();
{
  const NA = 360, NY = 14, R0 = W * 0.47, pos = [], idx = [];
  for (let j = 0; j <= NY; j++) {
    const y = -HC / 2 + HC * j / NY, base = Math.max(0, 1 - (2 * y / HC) ** 2) ** 0.7, perfil = y < 0 ? 0.75 + 0.25 * base : base; // assenta na massa de baixo
    for (let i = 0; i <= NA; i++) {
      const a = i / NA * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a);
      const sq = Math.pow(Math.abs(ca) ** 6 + Math.abs(sa) ** 6, -1 / 6); // quadrado com cantos redondos
      const irr = 0.75 + 0.25 * Math.sin(a * 3.7 + 1.3) * Math.cos(a * 5.3);
      const onda = (0.022 + 0.03 * Math.abs(Math.sin(a * 18 + Math.sin(a * 4) * 1.5 + y * 26))) * irr;
      const r = R0 * sq + onda * perfil;
      pos.push(ca * r, y, sa * r);
    }
  }
  for (let j = 0; j < NY; j++) for (let i = 0; i < NA; i++) { const k = j * (NA + 1) + i, k2 = k + NA + 1; idx.push(k, k2, k + 1, k + 1, k2, k2 + 1); }
  cg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); cg.setIndex(idx); cg.computeVertexNormals();
}
const creme = new THREE.Mesh(cg, new THREE.MeshPhysicalMaterial({ color: 0x6a361b, roughness: 0.36, clearcoat: 0.7, clearcoatRoughness: 0.3, envMapIntensity: 0.7, side: THREE.DoubleSide }));
creme.position.y = -H / 2 + HB + HC / 2;
const grupo = new THREE.Group(); grupo.add(cima, creme, baixo); scene.add(grupo);

// sombra macia no chão
{
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d'), gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, 'rgba(0,0,0,.75)'); gr.addColorStop(.55, 'rgba(0,0,0,.35)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  const s = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 2.1), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false }));
  s.rotation.x = -Math.PI / 2; s.position.y = -H / 2 - 0.005; scene.add(s);
}

function tam() {
  const r = cv.getBoundingClientRect(); if (!r.width) return;
  renderer.setSize(r.width, r.height, false);
  camera.aspect = r.width / r.height; camera.updateProjectionMatrix();
}
new ResizeObserver(tam).observe(cv); tam();

// ---- movimento ----
const AUTO = 0.55;                 // rad/s girando sozinho (uma volta a cada ~11 s)
let ang = -0.6, vel = AUTO, drag = false, mexeu = false, lx = 0, lt = 0, sy = scrollY;
cv.addEventListener('pointerdown', e => { drag = true; mexeu = false; lx = e.clientX; lt = performance.now(); });
addEventListener('pointermove', e => {
  if (!drag) return;
  const dx = e.clientX - lx; if (!mexeu && Math.abs(dx) < 4) return; // tocar sem arrastar não faz nada
  if (!mexeu) { mexeu = true; palco.classList.add('mexeu'); cv.setPointerCapture?.(e.pointerId); }
  const now = performance.now(), da = dx / cv.clientWidth * Math.PI * 2 * 0.9; // largura do brownie ≈ 324°
  ang += da; vel = da / Math.max(0.008, (now - lt) / 1000); lx = e.clientX; lt = now;
});
const solta = () => { drag = false; };
addEventListener('pointerup', solta); addEventListener('pointercancel', solta);
addEventListener('scroll', () => { const d = scrollY - sy; sy = scrollY; if (!drag) vel += d * 0.05; }, { passive: true });

let vis = true;
new IntersectionObserver(es => { vis = es[0].isIntersecting; }).observe(palco);

let last = performance.now(), t0 = last, pronto = false;
renderer.setAnimationLoop(now => {
  const dt = Math.min((now - last) / 1000, 0.05); last = now;
  if (!vis || document.hidden) return;
  if (!drag) {
    vel += (AUTO - vel) * Math.min(1, dt * 1.6);      // inércia que volta ao giro automático
    vel = Math.max(-14, Math.min(14, vel));
    ang += vel * dt;
  } else if (now - lt > 80) vel *= 0.8;               // dedo parado: sem arremesso
  const t = (now - t0) / 1000;
  grupo.rotation.y = ang;
  grupo.position.y = Math.sin(t * 1.3) * 0.025;       // flutua de leve
  grupo.rotation.x = Math.sin(t * 0.9) * 0.025;
  renderer.render(scene, camera);
  if (!pronto) { pronto = true; palco.classList.add('tocando'); }
});
