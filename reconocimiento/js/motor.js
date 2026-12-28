// JUDIX · Reconocimiento judicial inmersivo — motor: render realista, calidad, carga y primera persona.
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { HDRLoader } from "three/addons/loaders/HDRLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { EffectComposer, RenderPass, EffectPass, BloomEffect, SMAAEffect, ToneMappingEffect, ToneMappingMode, VignetteEffect, HueSaturationEffect, BrightnessContrastEffect, NoiseEffect, BlendFunction } from "postprocessing";
import { N8AOPostPass } from "n8ao";

export { THREE };
export const RAIZ = new URL("../../", import.meta.url).href;           // raíz del repositorio (models/, img/)
export const ES_MOVIL = matchMedia("(pointer: coarse)").matches || /Android|iPhone|iPad/i.test(navigator.userAgent);

// ---------------------------------------------------------------- calidad
export const CALIDADES = {
  alta:  { px: 2,    sombra: 2048, ao: true,  aoMedia: false, bloom: true,  smaa: true,  densidad: 1,   reflejo: 256 },
  media: { px: 1.5,  sombra: 1024, ao: true,  aoMedia: true,  bloom: true,  smaa: true,  densidad: 1,   reflejo: 128 },
  baja:  { px: 1,    sombra: 512,  ao: false, aoMedia: true,  bloom: false, smaa: false, densidad: .6,  reflejo: 64, sombraLigera: true, sombraCada: 2 },
};
export function calidadInicial(){
  const q = new URLSearchParams(location.search).get("calidad"); if (CALIDADES[q]) return q;
  try { const g = localStorage.getItem("judix.calidad3d"); if (CALIDADES[g]) return g; } catch (e) {}
  const nucleos = navigator.hardwareConcurrency || 4, mem = navigator.deviceMemory || 4;
  if (ES_MOVIL) return (nucleos >= 8 && mem >= 6) ? "media" : "baja";
  return (nucleos >= 6) ? "alta" : "media";
}

// ---------------------------------------------------------------- motor
export const M = {
  THREE, renderer: null, escena: new THREE.Scene(), camara: null, composer: null, calidad: "alta", Q: null,
  reloj: new THREE.Timer(), cada: [], colisiones: [], zonasPiso: [], interactivos: [], ocultarRaycast: new Set(),
  envInterior: null, envExterior: null, fondoExterior: null, dentro: false, cargador: null, texturas: new Map(),
  tiempo: 0, dt: 0, fps: 60, pausa: false,
};

export function crearRender(contenedor){
  M.calidad = calidadInicial(); M.Q = CALIDADES[M.calidad];
  const r = new THREE.WebGLRenderer({ antialias: false, powerPreference: "high-performance", stencil: false, depth: true });
  r.setPixelRatio(Math.min(devicePixelRatio || 1, M.Q.px));
  r.setSize(contenedor.clientWidth, contenedor.clientHeight);
  r.outputColorSpace = THREE.SRGBColorSpace;
  r.toneMapping = THREE.NoToneMapping;          // el tono lo aplica la cadena de posproceso (AgX)
  r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap;
  contenedor.appendChild(r.domElement);
  M.renderer = r;
  M.camara = new THREE.PerspectiveCamera(ES_MOVIL ? 70 : 62, contenedor.clientWidth / contenedor.clientHeight, .05, 400);
  M.escena.add(M.camara);
  M.cargador = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  addEventListener("resize", () => ajustarTamano(contenedor));
  armarPosproceso();
  return r;
}
function ajustarTamano(c){ const w = c.clientWidth, h = c.clientHeight; M.camara.aspect = w / h; M.camara.updateProjectionMatrix(); M.renderer.setSize(w, h); M.composer && M.composer.setSize(w, h); }

export const GRADO = { tono: null, sat: null, bc: null, vineta: null, bloom: null, ao: null };
function armarPosproceso(){
  const Q = M.Q, r = M.renderer;
  const comp = new EffectComposer(r, { frameBufferType: THREE.HalfFloatType, multisampling: 0 });
  comp.addPass(new RenderPass(M.escena, M.camara));
  if (Q.ao){
    const ao = new N8AOPostPass(M.escena, M.camara, r.domElement.width, r.domElement.height);
    Object.assign(ao.configuration, { aoRadius: 1.2, distanceFalloff: .6, intensity: 2.4, halfRes: Q.aoMedia, depthAwareUpsampling: true, aoSamples: Q.aoMedia ? 8 : 16, denoiseSamples: Q.aoMedia ? 4 : 8, denoiseRadius: 10, gammaCorrection: false, screenSpaceRadius: false });
    comp.addPass(ao); GRADO.ao = ao;
  }
  const efectos = [];
  if (Q.bloom){ GRADO.bloom = new BloomEffect({ luminanceThreshold: .92, luminanceSmoothing: .25, intensity: .55, mipmapBlur: true, radius: .7 }); efectos.push(GRADO.bloom); }
  GRADO.tono = new ToneMappingEffect({ mode: ToneMappingMode.AGX }); efectos.push(GRADO.tono);
  GRADO.bc = new BrightnessContrastEffect({ brightness: 0, contrast: .13 }); efectos.push(GRADO.bc);
  GRADO.sat = new HueSaturationEffect({ saturation: .12, hue: 0 }); efectos.push(GRADO.sat);
  GRADO.vineta = new VignetteEffect({ offset: .32, darkness: .42 }); efectos.push(GRADO.vineta);
  const ruido = new NoiseEffect({ blendFunction: BlendFunction.OVERLAY, premultiply: false }); ruido.blendMode.opacity.value = .05; efectos.push(ruido);
  comp.addPass(new EffectPass(M.camara, ...efectos));
  if (Q.smaa) comp.addPass(new EffectPass(M.camara, new SMAAEffect()));
  M.composer = comp;
}
export function exposicion(v){ M.renderer.toneMappingExposure = v; if (GRADO.bc) GRADO.bc.brightness = (v - 1) * .12; }

// ---------------------------------------------------------------- carga de recursos (con barra de progreso)
export const PROGRESO = { total: 0, hechos: 0, alCambiar: null };
/** Resuelve cuando todo lo pedido (modelos, texturas, HDRI) terminó de cargar. */
export const esperarCargas = () => new Promise(r => { const f = () => PROGRESO.hechos >= PROGRESO.total ? r() : setTimeout(f, 40); f(); });
function paso(){ PROGRESO.hechos++; PROGRESO.alCambiar && PROGRESO.alCambiar(PROGRESO.hechos / Math.max(1, PROGRESO.total)); }
const glbCache = new Map();
export function glb(ruta){
  if (!glbCache.has(ruta)){ PROGRESO.total++; glbCache.set(ruta, M.cargador.loadAsync(RAIZ + ruta).then(g => { paso(); g.scene.updateMatrixWorld(true); return g; }).catch(e => { paso(); console.warn("JUDIX: no se cargó", ruta, e); return null; })); }
  return glbCache.get(ruta);
}
const texLoader = new THREE.TextureLoader();
export function textura(ruta, { color = false, rep = [1, 1], aniso = true } = {}){
  const clave = ruta + "|" + rep.join(",") + "|" + color;
  if (M.texturas.has(clave)) return M.texturas.get(clave);
  PROGRESO.total++;
  const t = texLoader.load(RAIZ + ruta, paso, undefined, () => { paso(); console.warn("JUDIX: falta textura", ruta); });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]);
  if (color) t.colorSpace = THREE.SRGBColorSpace;
  if (aniso) t.anisotropy = Math.min(8, M.renderer.capabilities.getMaxAnisotropy());
  M.texturas.set(clave, t); return t;
}
/** Material PBR a partir de un juego de texturas de ambientCG preparado (color, normal, orm). tam = metros que cubre la textura. */
export function pbr(nombre, { tam = 1, color = 0xffffff, rough = 1, metal = null, normal = 1, ao = 1, env = 1, ...extra } = {}){
  const base = "models/sitios/supermercado/texturas/" + nombre;
  const m = new THREE.MeshStandardMaterial({ color, map: textura(base + "_color.webp", { color: true }), normalMap: textura(base + "_normal.webp"), roughnessMap: textura(base + "_orm.webp"), aoMap: textura(base + "_orm.webp"), aoMapIntensity: ao, roughness: rough, metalness: metal == null ? 1 : metal, metalnessMap: metal == null ? textura(base + "_orm.webp") : null, envMapIntensity: env, ...extra });
  m.normalScale.set(normal, normal); m.userData.tam = tam;
  return m;
}
export async function hdr(ruta){ PROGRESO.total++; const t = await new HDRLoader().loadAsync(RAIZ + ruta); paso(); t.mapping = THREE.EquirectangularReflectionMapping; return t; }

// ---------------------------------------------------------------- geometría en metros (UV mundiales)
/** Caja con UV en metros por cara (para texturas que se repiten según el tamaño real). */
export function cajaM(w, h, d, tam = 1){
  const g = new THREE.BoxGeometry(w, h, d), uv = g.attributes.uv, dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let f = 0; f < 6; f++) for (let k = 0; k < 4; k++){ const i = f * 4 + k; uv.setXY(i, uv.getX(i) * dims[f][0] / tam, uv.getY(i) * dims[f][1] / tam); }
  return g;
}
export function planoM(w, h, tam = 1){ const g = new THREE.PlaneGeometry(w, h), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * w / tam, uv.getY(i) * h / tam); return g; }

/** Agrega una malla con sombras y, opcionalmente, un obstáculo rectangular [x0,x1,z0,z1] o una zona de piso. */
export function poner(obj, { sombra = true, recibe = true, colision = null, padre = null } = {}){
  obj.traverse(o => { if (o.isMesh){ o.castShadow = sombra; o.receiveShadow = recibe; } });
  (padre || M.escena).add(obj);
  if (colision) M.colisiones.push(colision);
  return obj;
}
export const obstaculo = (x0, x1, z0, z1, extra = {}) => { const c = { x0: Math.min(x0, x1), x1: Math.max(x0, x1), z0: Math.min(z0, z1), z1: Math.max(z0, z1), ...extra }; M.colisiones.push(c); return c; };
export const zonaPiso = (x0, x1, z0, z1, tipo, alto = 0) => M.zonasPiso.push({ x0, x1, z0, z1, tipo, alto });
function zona(x, z){ for (let i = M.zonasPiso.length - 1; i >= 0; i--){ const a = M.zonasPiso[i]; if (x >= a.x0 && x <= a.x1 && z >= a.z0 && z <= a.z1) return a; } return null; }
export const tipoPiso = (x, z) => (zona(x, z) || { tipo: "concreto" }).tipo;
export const alturaPiso = (x, z) => (zona(x, z) || { alto: 0 }).alto;

/** Instancia un nodo de un GLB (todas sus mallas) en varias posiciones. mats: lista de Matrix4. */
export function instanciar(raiz, mats, { sombra = true, recibe = true, nombre = "" } = {}){
  const grupo = new THREE.Group(); grupo.name = nombre; raiz.updateMatrixWorld(true);
  // relativo al padre del nodo: conserva la transformación propia del nodo (incluida la de cuantización)
  const inv = raiz.parent ? new THREE.Matrix4().copy(raiz.parent.matrixWorld).invert() : new THREE.Matrix4();
  raiz.traverse(o => {
    if (!o.isMesh) return;
    const local = new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld);
    const im = new THREE.InstancedMesh(o.geometry, o.material, mats.length);
    mats.forEach((m, i) => im.setMatrixAt(i, new THREE.Matrix4().multiplyMatrices(m, local)));
    im.instanceMatrix.needsUpdate = true; im.computeBoundingSphere(); im.castShadow = sombra; im.receiveShadow = recibe;
    grupo.add(im);
  });
  M.escena.add(grupo); return grupo;
}
export const matriz = (x, y, z, ry = 0, s = 1, rx = 0, rz = 0) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, "YXZ")), new THREE.Vector3(s, s, s));
/** Copia un nodo (o la escena completa) de un GLB, manteniendo su transformación interna. */
/** Copia varios nodos (p. ej. corteza y hojas de una misma planta) en un grupo, centrado en planta y apoyado en y = 0. */
export function copiaVarios(g, nodos){ const grp = new THREE.Group(); const hijos = nodos.map(n => { const c = g.scene.getObjectByName(n).clone(true); grp.add(c); return c; });
  grp.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(grp), k = b.getCenter(new THREE.Vector3()); for (const c of hijos){ c.position.x -= k.x; c.position.z -= k.z; c.position.y -= b.min.y; } return grp; }
export function copia(g, nodo = null, centrar = false){ const src = nodo ? g.scene.getObjectByName(nodo) : g.scene; const c = src.clone(true); const grp = new THREE.Group(); grp.add(c);
  if (centrar){ grp.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(c), k = b.getCenter(new THREE.Vector3()); c.position.x -= k.x; c.position.z -= k.z; c.position.y -= b.min.y; }
  return grp; }

// ---------------------------------------------------------------- reflejo del piso: sonda cúbica con proyección en caja
export function proyeccionEnCaja(material, centro, min, max){
  material.onBeforeCompile = sh => {
    sh.uniforms.bpCentro = { value: centro }; sh.uniforms.bpMin = { value: min }; sh.uniforms.bpMax = { value: max };
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vBPMundo;").replace("#include <worldpos_vertex>", "#include <worldpos_vertex>\nvBPMundo = (modelMatrix * vec4(transformed, 1.0)).xyz;");
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vBPMundo; uniform vec3 bpCentro; uniform vec3 bpMin; uniform vec3 bpMax;\nvec3 bpCorregir(vec3 r){ vec3 a = (bpMax - vBPMundo) / r; vec3 b = (bpMin - vBPMundo) / r; vec3 f = max(a, b); float d = min(min(f.x, f.y), f.z); return normalize(vBPMundo + r * d - bpCentro); }")
      .replace("#include <envmap_physical_pars_fragment>", THREE.ShaderChunk.envmap_physical_pars_fragment.replace("reflectVec = transformDirectionByInverseViewMatrix( reflectVec, viewMatrix );", "reflectVec = transformDirectionByInverseViewMatrix( reflectVec, viewMatrix );\n\t\t\treflectVec = bpCorregir(reflectVec);"));
  };
  material.customProgramCacheKey = () => "bp";
  material.needsUpdate = true;
}
export function capturarSonda(pos, tam = 256, ocultar = []){
  const rt = new THREE.WebGLCubeRenderTarget(tam, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
  const cc = new THREE.CubeCamera(.1, 60, rt); cc.position.copy(pos); M.escena.add(cc);
  ocultar.forEach(o => o.visible = false);
  const tm = M.renderer.toneMapping; M.renderer.toneMapping = THREE.NoToneMapping;
  cc.update(M.renderer, M.escena);
  M.renderer.toneMapping = tm; ocultar.forEach(o => o.visible = true); M.escena.remove(cc);
  const pm = new THREE.PMREMGenerator(M.renderer); const env = pm.fromCubemap(rt.texture).texture; pm.dispose(); rt.dispose();
  return env;
}
export function pmremEquirect(t){ const pm = new THREE.PMREMGenerator(M.renderer); const e = pm.fromEquirectangular(t).texture; pm.dispose(); return e; }

// ---------------------------------------------------------------- primera persona: teclado, ratón y táctil
export const JUGADOR = { pos: new THREE.Vector3(), suelo: 0, yaw: 0, pitch: 0, ojos: 1.65, radio: .28, vel: 1.45, correr: 2.6, activo: false, bob: 0, pasoFase: 0, alPaso: null, movido: 0, agachado: 0 };
const teclas = new Set(); const tactil = { mx: 0, mz: 0, joy: null, mirar: null };
export function controles(canvas, { alClicCentro } = {}){
  addEventListener("keydown", e => { if (e.target.closest && e.target.closest("input,textarea,select")) return; teclas.add(e.code); });
  addEventListener("keyup", e => teclas.delete(e.code));
  addEventListener("blur", () => teclas.clear());
  canvas.addEventListener("click", () => { if (!JUGADOR.activo) return; if (!ES_MOVIL && document.pointerLockElement !== canvas) { canvas.requestPointerLock && canvas.requestPointerLock(); return; } alClicCentro && alClicCentro(); });
  addEventListener("mousemove", e => { if (document.pointerLockElement !== canvas || !JUGADOR.activo) return; girar(e.movementX * .0022, e.movementY * .0022); });
  // táctil: mitad izquierda = palanca de movimiento, mitad derecha = mirar; toque breve a la derecha = interactuar
  canvas.addEventListener("touchstart", e => { if (!JUGADOR.activo) return; for (const t of e.changedTouches){ if (t.clientX < innerWidth * .45 && !tactil.joy) tactil.joy = { id: t.identifier, x: t.clientX, y: t.clientY }; else if (!tactil.mirar) tactil.mirar = { id: t.identifier, x: t.clientX, y: t.clientY, t0: performance.now(), mov: 0 }; } dibujarPalanca(); e.preventDefault(); }, { passive: false });
  canvas.addEventListener("touchmove", e => { for (const t of e.changedTouches){
    if (tactil.joy && t.identifier === tactil.joy.id){ const dx = (t.clientX - tactil.joy.x) / 55, dy = (t.clientY - tactil.joy.y) / 55, l = Math.hypot(dx, dy); tactil.mx = l > 1 ? dx / l : dx; tactil.mz = l > 1 ? dy / l : dy; tactil.joy.cx = t.clientX; tactil.joy.cy = t.clientY; }
    if (tactil.mirar && t.identifier === tactil.mirar.id){ const dx = t.clientX - tactil.mirar.x, dy = t.clientY - tactil.mirar.y; tactil.mirar.mov += Math.abs(dx) + Math.abs(dy); girar(dx * .0048, dy * .0048); tactil.mirar.x = t.clientX; tactil.mirar.y = t.clientY; } } dibujarPalanca(); e.preventDefault(); }, { passive: false });
  const fin = e => { for (const t of e.changedTouches){ if (tactil.joy && t.identifier === tactil.joy.id){ tactil.joy = null; tactil.mx = tactil.mz = 0; }
    if (tactil.mirar && t.identifier === tactil.mirar.id){ if (tactil.mirar.mov < 12 && performance.now() - tactil.mirar.t0 < 300) alClicCentro && alClicCentro(); tactil.mirar = null; } } dibujarPalanca(); };
  canvas.addEventListener("touchend", fin); canvas.addEventListener("touchcancel", fin);
}
function dibujarPalanca(){ const el = document.getElementById("palanca"); if (!el) return; if (!tactil.joy){ el.hidden = true; return; } el.hidden = false; el.style.left = tactil.joy.x + "px"; el.style.top = tactil.joy.y + "px"; const p = el.firstElementChild; p.style.transform = `translate(${tactil.mx * 40}px, ${tactil.mz * 40}px)`; }
export function girar(dx, dy){ JUGADOR.yaw -= dx; JUGADOR.pitch = Math.max(-1.35, Math.min(1.25, JUGADOR.pitch - dy)); }
export function soltarPuntero(){ if (document.pointerLockElement) document.exitPointerLock(); }

function chocar(p, r){
  for (const c of M.colisiones){ if (c.inactivo) continue;
    const cx = Math.max(c.x0, Math.min(p.x, c.x1)), cz = Math.max(c.z0, Math.min(p.z, c.z1)), dx = p.x - cx, dz = p.z - cz, d2 = dx * dx + dz * dz;
    if (d2 < r * r){ if (d2 > 1e-8){ const d = Math.sqrt(d2); p.x = cx + dx / d * r; p.z = cz + dz / d * r; }
      else { const o = [p.x - c.x0, c.x1 - p.x, p.z - c.z0, c.z1 - p.z], k = o.indexOf(Math.min(...o)); if (k === 0) p.x = c.x0 - r; else if (k === 1) p.x = c.x1 + r; else if (k === 2) p.z = c.z0 - r; else p.z = c.z1 + r; } } }
}
export const libre = (x, z, r = .28) => !M.colisiones.some(c => !c.inactivo && x > c.x0 - r && x < c.x1 + r && z > c.z0 - r && z < c.z1 + r);

function moverJugador(dt){
  const J = JUGADOR; if (!J.activo) return;
  let fx = 0, fz = 0;
  if (teclas.has("KeyW") || teclas.has("ArrowUp")) fz -= 1; if (teclas.has("KeyS") || teclas.has("ArrowDown")) fz += 1;
  if (teclas.has("KeyA") || teclas.has("ArrowLeft")) fx -= 1; if (teclas.has("KeyD") || teclas.has("ArrowRight")) fx += 1;
  fx += tactil.mx; fz += tactil.mz;
  const l = Math.hypot(fx, fz); if (l > 1){ fx /= l; fz /= l; }
  const v = (teclas.has("ShiftLeft") || teclas.has("ShiftRight") ? J.correr : J.vel) * Math.min(1, l);
  const s = Math.sin(J.yaw), c = Math.cos(J.yaw);
  const mx = (fx * c + fz * s) * v * dt, mz = (-fx * s + fz * c) * v * dt;
  const antes = J.pos.clone();
  // subpasos para no atravesar obstáculos delgados
  const n = Math.max(1, Math.ceil(Math.hypot(mx, mz) / .1));
  for (let i = 0; i < n; i++){ J.pos.x += mx / n; J.pos.z += mz / n; chocar(J.pos, J.radio); }
  const d = Math.hypot(J.pos.x - antes.x, J.pos.z - antes.z); J.movido += d;
  // vaivén de la cabeza y pasos
  if (d > 1e-4){ J.pasoFase += d / .72 * Math.PI; const f = Math.floor(J.pasoFase / Math.PI); if (f !== J._ultimoPaso){ J._ultimoPaso = f; J.alPaso && J.alPaso(tipoPiso(J.pos.x, J.pos.z), v); } }
  J.bob += ((d > 1e-4 ? 1 : 0) - J.bob) * Math.min(1, dt * 6);
  J.suelo += (alturaPiso(J.pos.x, J.pos.z) - J.suelo) * Math.min(1, dt * 10);
}
export function aplicarCamara(){
  const J = JUGADOR, cam = M.camara;
  const y = J.suelo + J.ojos - J.agachado * .55 + Math.sin(J.pasoFase) * .018 * J.bob + Math.abs(Math.cos(J.pasoFase)) * .01 * J.bob;
  cam.position.set(J.pos.x + Math.sin(J.pasoFase * .5) * .012 * J.bob, y, J.pos.z);
  cam.rotation.set(J.pitch, J.yaw, Math.sin(J.pasoFase * .5) * .004 * J.bob, "YXZ");
}

// ---------------------------------------------------------------- bucle principal con medición de rendimiento
let acumFps = 0, cuadros = 0, ajusteT = 0;
export function bucle(){
  M.renderer.setAnimationLoop(() => {
    M.reloj.update(); const bruto = M.reloj.getDelta(), dt = Math.min(.05, bruto); M.dt = dt; M.dtReal = Math.min(.25, bruto); M.tiempo += dt;
    acumFps += bruto; cuadros++; if (acumFps >= 1){ M.fps = cuadros / acumFps; acumFps = 0; cuadros = 0; resolucionDinamica(); }   // fps reales; la simulación avanza a lo sumo 50 ms por cuadro
    if (M.pausa) return;
    M.renderer.info.autoReset = false; M.renderer.info.reset();             // contadores de todo el cuadro (escena + posproceso)
    if (M.Q.sombraCada > 1){ M.renderer.shadowMap.autoUpdate = false; M.cuadro = (M.cuadro || 0) + 1; if (M.cuadro % M.Q.sombraCada === 0) M.renderer.shadowMap.needsUpdate = true; }
    const xr = M.renderer.xr.isPresenting;
    moverJugador(dt);
    if (JUGADOR.activo && !xr) aplicarCamara();
    for (const f of [...M.cada]) f(dt, M.tiempo);
    if (xr) M.renderer.render(M.escena, M.camara); else M.composer.render(dt);       // en realidad virtual no hay posproceso
  });
}
// Si el rendimiento cae por debajo del objetivo, se reduce la resolución interna (y se recupera si sobra margen).
function resolucionDinamica(){
  const objetivo = ES_MOVIL ? 30 : 55, r = M.renderer, max = Math.min(devicePixelRatio || 1, M.Q.px);
  ajusteT++; if (ajusteT < 3) return;
  const pr = r.getPixelRatio();
  const piso = ES_MOVIL ? .75 : .6;
  if (M.fps < objetivo - 4 && pr > piso){ r.setPixelRatio(Math.max(piso, pr * .85)); M.composer.setSize(r.domElement.clientWidth, r.domElement.clientHeight); ajusteT = 0; }
  else if (M.fps > objetivo + 12 && pr < max){ r.setPixelRatio(Math.min(max, pr * 1.1)); M.composer.setSize(r.domElement.clientWidth, r.domElement.clientHeight); ajusteT = 0; }
}

// ---------------------------------------------------------------- mira: objeto interactivo al centro de la vista
const rc = new THREE.Raycaster(); rc.far = 3.2;
export function apuntado(alcance = 3.2){
  rc.far = alcance; rc.setFromCamera(new THREE.Vector2(0, 0), M.camara);
  const objetivos = M.interactivos.filter(i => i.activo !== false).map(i => i.malla);
  const hits = rc.intersectObjects(objetivos, true);
  // descartar si una pared u otra cosa sólida está antes (se usa la lista de oclusores)
  if (!hits.length) return null;
  const h = hits[0]; let o = h.object; while (o && !o.userData.interactivo) o = o.parent;
  return o ? { item: o.userData.interactivo, punto: h.point, dist: h.distance } : null;
}
/**
 * Fusiona por material las piezas estáticas de geometría propia (paredes, estantes, rejas, techos…) que cuelgan de `raiz`,
 * para reducir las llamadas de dibujo, que en teléfonos pesan más que los triángulos. No toca lo excluido (objetos
 * examinables o que se mueven), lo transparente, lo instanciado, los personajes ni la geometría cuantizada de los GLB.
 */
export function fusionarEstaticos(raiz, excluir = []){
  const fuera = new Set(); for (const o of excluir.flat()) o?.traverse?.(h => fuera.add(h));
  raiz.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(raiz.matrixWorld).invert(), grupos = new Map();
  raiz.traverse(o => {
    if (!o.isMesh || o.isInstancedMesh || o.isSkinnedMesh || fuera.has(o) || Array.isArray(o.material) || o.material.transparent || o.renderOrder || o.userData.interactivo) return;
    for (let p = o; p && p !== raiz; p = p.parent) if (!p.visible) return;
    const g = o.geometry, attrs = Object.keys(g.attributes).sort();
    if (!g.attributes.position || g.attributes.position.count > 20000 || Object.keys(g.morphAttributes).length) return;
    if (attrs.some(a => g.attributes[a].isInterleavedBufferAttribute || g.attributes[a].normalized || !(g.attributes[a].array instanceof Float32Array))) return;
    const k = [o.material.uuid, o.castShadow, o.receiveShadow, attrs.join()].join("|");
    if (!grupos.has(k)) grupos.set(k, []); grupos.get(k).push(o);
  });
  let antes = 0, despues = 0;
  for (const lista of grupos.values()){
    if (lista.length < 2) continue;
    const geos = lista.map(o => {
      const g = o.geometry.clone(); g.groups = [];
      if (!g.index){ const n = g.attributes.position.count, idx = new (n > 65535 ? Uint32Array : Uint16Array)(n); for (let i = 0; i < n; i++) idx[i] = i; g.setIndex(new THREE.BufferAttribute(idx, 1)); }
      const m = new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld); g.applyMatrix4(m);
      if (m.determinant() < 0){ const a = g.index.array; for (let i = 0; i < a.length; i += 3){ const t = a[i + 1]; a[i + 1] = a[i + 2]; a[i + 2] = t; } }
      return g;
    });
    const fusion = mergeGeometries(geos, false); if (!fusion) continue;
    const o0 = lista[0], mm = new THREE.Mesh(fusion, o0.material);
    mm.castShadow = o0.castShadow; mm.receiveShadow = o0.receiveShadow; mm.name = "fusion_" + (o0.material.name || "material");
    raiz.add(mm); for (const o of lista) o.parent.remove(o);
    antes += lista.length; despues++;
  }
  return { antes, despues };
}
export function registrarInteractivo(malla, item){ malla.userData.interactivo = item; item.malla = malla; M.interactivos.push(item); return item; }
/** Punto del mundo bajo la mira (para la cinta métrica). */
export function puntoMira(objs, alcance = 30){ rc.far = alcance; rc.setFromCamera(new THREE.Vector2(0, 0), M.camara); const h = rc.intersectObjects(objs, true)[0]; return h ? h.point : null; }
