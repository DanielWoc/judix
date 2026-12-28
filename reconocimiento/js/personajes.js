// JUDIX · Reconocimiento inmersivo — personajes con esqueleto (Microsoft Rocketbox, MIT; véase models/LICENCIAS.md).
// Mismo criterio que el juego principal (rigAdaptar): se descartan las pistas de huesos que el modelo no tiene,
// se fija la raíz en su sitio y se ajusta la altura de la cadera a la estatura del modelo.
import { THREE, M, glb, libre } from "./motor.js";
import * as SkeletonUtils from "three/addons/utils/SkeletonUtils.js";

const ALTURA_REF = .8952, PASO = 1.15;
const CLIPS = ["caminar", "reposo_h", "reposo_m", "hablar_h", "hablar_m", "pensar_h", "sentado_h", "sentada_m"];
let clips = null;
async function cargarClips(){
  if (clips) return clips;
  const r = await Promise.all(CLIPS.map(c => glb("models/animaciones/" + c + ".glb").then(g => [c, g && g.animations[0]])));
  return (clips = Object.fromEntries(r));
}
function adaptar(clip, modelo, alturaRaiz){
  const c = clip.clone(), k = /_m$/.test(clip.name) ? 1 : alturaRaiz / ALTURA_REF;
  c.tracks = c.tracks.filter(p => !p.name.endsWith(".scale") && modelo.getObjectByName(p.name.split(".")[0]));
  for (const p of c.tracks) if (p.name === "Bip01.position"){ const v = p.values; for (let i = 0; i < v.length; i += 3){ v[i] = 0; v[i + 1] *= k; v[i + 2] = 0; } }
  return c;
}
function recortar(clip, desde, hasta){ const c = clip.clone(); c.tracks = c.tracks.map(p => p.clone().trim(desde, hasta).shift(-desde)); c.duration = hasta - desde; return c; }

// ---------------------------------------------------------------- navegación: A* sobre una rejilla de 0,25 m
const NAV = { x0: -30, z0: -27, paso: .25, ancho: 0, alto: 0, celdas: null };
export function prepararNavegacion(x0 = -30, x1 = 30, z0 = -27, z1 = 12){
  NAV.x0 = x0; NAV.z0 = z0; NAV.ancho = Math.ceil((x1 - x0) / NAV.paso); NAV.alto = Math.ceil((z1 - z0) / NAV.paso);
  NAV.celdas = new Uint8Array(NAV.ancho * NAV.alto);
  for (let j = 0; j < NAV.alto; j++) for (let i = 0; i < NAV.ancho; i++) NAV.celdas[j * NAV.ancho + i] = libre(x0 + (i + .5) * NAV.paso, z0 + (j + .5) * NAV.paso, .3) ? 1 : 0;
}
const celda = (x, z) => [Math.floor((x - NAV.x0) / NAV.paso), Math.floor((z - NAV.z0) / NAV.paso)];
const centro = (i, j) => [NAV.x0 + (i + .5) * NAV.paso, NAV.z0 + (j + .5) * NAV.paso];
const pasable = (i, j) => i >= 0 && j >= 0 && i < NAV.ancho && j < NAV.alto && NAV.celdas[j * NAV.ancho + i] === 1;
function vista(a, b){ const d = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.ceil(d / (NAV.paso * .5)); for (let k = 1; k < n; k++){ const t = k / n; const [i, j] = celda(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t); if (!pasable(i, j)) return false; } return true; }
/** Ruta libre de obstáculos entre dos puntos (lista de [x, z]); si no hay rejilla o ruta, línea recta. */
export function ruta(desde, hasta){
  if (!NAV.celdas) return [hasta];
  const [si, sj] = celda(...desde), [ti, tj] = celda(...hasta), W = NAV.ancho, N = W * NAV.alto;
  const cerca = (i, j) => { if (pasable(i, j)) return [i, j]; for (let r = 1; r < 8; r++) for (let dj = -r; dj <= r; dj++) for (let di = -r; di <= r; di++) if (pasable(i + di, j + dj)) return [i + di, j + dj]; return [i, j]; };
  const [a0, b0] = cerca(si, sj), [a1, b1] = cerca(ti, tj);
  const g = new Float32Array(N).fill(Infinity), de = new Int32Array(N).fill(-1), cerrado = new Uint8Array(N);
  const abierto = [[0, a0 + b0 * W]]; g[a0 + b0 * W] = 0;
  const h = k => Math.hypot(k % W - a1, Math.floor(k / W) - b1);
  const fin = a1 + b1 * W; let it = 0;
  while (abierto.length && it++ < 60000){
    let mi = 0; for (let k = 1; k < abierto.length; k++) if (abierto[k][0] < abierto[mi][0]) mi = k;
    const [, k] = abierto.splice(mi, 1)[0]; if (k === fin) break; if (cerrado[k]) continue; cerrado[k] = 1;
    const i = k % W, j = Math.floor(k / W);
    for (const [di, dj, c] of [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.414], [1, -1, 1.414], [-1, 1, 1.414], [-1, -1, 1.414]]){
      const ni = i + di, nj = j + dj; if (!pasable(ni, nj) || (di && dj && (!pasable(i + di, j) || !pasable(i, j + dj)))) continue;
      const nk = ni + nj * W, ng = g[k] + c; if (ng < g[nk]){ g[nk] = ng; de[nk] = k; abierto.push([ng + h(nk), nk]); } }
  }
  if (de[fin] < 0 && fin !== a0 + b0 * W) return [hasta];
  const p = []; for (let k = fin; k >= 0; k = de[k]) p.push(centro(k % W, Math.floor(k / W)));
  p.reverse();
  // suavizado por línea de vista
  const s = [desde]; let a = 0; while (a < p.length - 1){ let b = p.length - 1; while (b > a + 1 && !vista(s[s.length - 1], p[b])) b--; s.push(p[b]); a = b; }
  s[s.length - 1] = hasta; return s.slice(1);
}

// ---------------------------------------------------------------- personaje
const TODOS = [];
export class Personaje {
  constructor({ archivo, mujer = false, nombre = "", x = 0, z = 0, rot = 0 }){
    Object.assign(this, { archivo, mujer, nombre, x, z, rot, rotT: rot, vel: 1.2, camino: [], hablando: false, pose: null, alLlegar: null, mirarA: null, visible: true, sentado: false });
    this.root = new THREE.Group(); this.root.name = "personaje_" + archivo; M.escena.add(this.root); TODOS.push(this);
  }
  async cargar(){
    const [g, C] = await Promise.all([glb("models/personajes/" + this.archivo + ".glb"), cargarClips()]);
    if (!g) return this;
    const m = SkeletonUtils.clone(g.scene), huesos = {};
    m.traverse(o => { if (o.isBone) huesos[o.name] = o;
      if (o.isMesh){ o.castShadow = true; o.receiveShadow = true; o.frustumCulled = false;
        const ms = (Array.isArray(o.material) ? o.material : [o.material]).map(x => { const y = x.clone(); y.metalness = 0; y.roughness = Math.max(y.roughness, .62); y.envMapIntensity = .6;
          if (y.transparent || /opacity/i.test(y.name)){ y.transparent = false; y.alphaTest = .45; y.side = THREE.DoubleSide; } return y; });
        o.material = ms.length === 1 ? ms[0] : ms; } });
    const alturaRaiz = huesos.Bip01 ? huesos.Bip01.position.y : ALTURA_REF, sx = this.mujer ? "m" : "h";
    const A = {}; for (const c in C) if (C[c]) A[c] = adaptar(C[c], m, alturaRaiz);
    const lista = { caminar: A.caminar, reposo: A["reposo_" + sx], hablar: A["hablar_" + sx], pensar: recortar(A.pensar_h, 2.5, 13.5), sentado: A[this.mujer ? "sentada_m" : "sentado_h"] };
    this.mixer = new THREE.AnimationMixer(m); this.acc = {}; for (const k in lista) if (lista[k]) this.acc[k] = this.mixer.clipAction(lista[k]);
    this.huesos = huesos; this.modelo = m; this.root.add(m); this.poner("reposo", 0); this.mixer.update(0);
    return this;
  }
  poner(n, fundido = .35){ if (this.actual === n || !this.acc?.[n]) return; const a = this.acc[n], prev = this.actual && this.acc[this.actual];
    a.reset(); a.setEffectiveWeight(1); a.time = Math.random() * a.getClip().duration; if (prev && fundido > 0){ a.play(); prev.crossFadeTo(a, fundido, false); } else { prev && prev.stop(); a.play(); } this.actual = n; }
  /** Camina hasta (x, z) por una ruta libre; devuelve una promesa que se cumple al llegar. */
  irA(x, z, { rotFinal = null, vel = 1.2 } = {}){ this.camino = ruta([this.x, this.z], [x, z]); this.vel = vel; this.rotFinal = rotFinal; return new Promise(r => { this.alLlegar = r; }); }
  colocar(x, z, rot = this.rot){ this.x = x; this.z = z; this.rot = this.rotT = rot; this.camino = []; }
  mirar(x, z){ this.rotT = Math.atan2(x - this.x, z - this.z); }
  actualizar(dt, t){
    if (!this.mixer) return;
    let caminando = false;
    if (this.camino.length){ const [tx, tz] = this.camino[0], dx = tx - this.x, dz = tz - this.z, d = Math.hypot(dx, dz);
      if (d < .08){ this.camino.shift(); if (!this.camino.length){ if (this.rotFinal != null) this.rotT = this.rotFinal; const f = this.alLlegar; this.alLlegar = null; f && f(); } }
      else { const s = Math.min(d, this.vel * dt); this.x += dx / d * s; this.z += dz / d * s; this.rotT = Math.atan2(dx, dz); caminando = true; } }
    else if (this.mirarA){ const p = typeof this.mirarA === "function" ? this.mirarA() : this.mirarA; if (p) this.mirar(p.x, p.z); }
    let dr = this.rotT - this.rot; while (dr > Math.PI) dr -= 2 * Math.PI; while (dr < -Math.PI) dr += 2 * Math.PI; this.rot += dr * Math.min(1, dt * 6);
    this.root.position.set(this.x, this.alto || 0, this.z); this.root.rotation.y = this.rot; this.root.visible = this.visible;
    const base = caminando ? "caminar" : this.sentado ? "sentado" : this.pose === "pensar" ? "pensar" : this.hablando ? "hablar" : "reposo";
    this.poner(base, base === "pensar" ? .7 : .35);
    if (caminando && this.acc.caminar) this.acc.caminar.setEffectiveTimeScale(Math.max(.6, this.vel / PASO));
    if (this.visible) this.mixer.update(dt);
  }
  /** Punto de la cabeza en el mundo (para mirar, globos de diálogo, voz posicional). */
  cabeza(v = new THREE.Vector3()){ const h = this.huesos?.Bip01_Head; if (h){ h.getWorldPosition(v); } else v.set(this.x, 1.6, this.z); return v; }
}
export function animarPersonajes(dt, t){ for (const p of TODOS) p.actualizar(dt, t); }
export const PERSONAJES = TODOS;
