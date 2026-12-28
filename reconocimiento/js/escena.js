// JUDIX · Escenario del Juicio 03: Supermercados La Canasta (ficticio), barrio costarricense bajo llovizna.
// Todo lo visible coincide con el expediente y con el guion aprobado; no hay rótulos explicativos ni marcadores.
import { copiaVarios, esperarCargas, fusionarEstaticos, THREE, M, glb, textura, pbr, cajaM, planoM, poner, obstaculo, zonaPiso, instanciar, matriz, copia, hdr, pmremEquirect, capturarSonda, proyeccionEnCaja } from "./motor.js";

const PI = Math.PI;
const DIR = "models/sitios/supermercado/";
// ------------------------------------------------------------------ disposición (metros)
export const L = {
  x0: -13, x1: 13, z0: -22.2, z1: 0, alto: 3.9,
  pasillos: [-11.35, -8.1, -4.9, -1.7, 1.5, 4.7, 7.9, 11.25],          // centros de los pasillos 1 a 8
  gondolas: [-9.7, -6.5, -3.3, -.1, 3.1, 6.3, 9.5],                    // centros de las góndolas G1 a G7
  zIni: -7.0, mod: 1.25, nMod: 10,                                      // góndolas de z = -7 a -19,5
  bodega: { x0: 5.4, x1: 10.4, z0: -27, z1: -22.2 }, puerta: { x: 7.9, z: -22.2 },
  cajas: [{ n: 1, x: 11.7 }, { n: 2, x: 8.9 }, { n: 3, x: 5.9 }, { n: 4, x: 2.9 }], zCaja: -2.8,
  exhibidor: { x: 7.65, z: -6.15 }, entrada: { x: -9, z: 0 }, alero: 2.4,
};
L.zFin = L.zIni - L.mod * L.nMod;
// Puntos de interés que usa la dinámica judicial (no se dibujan).
export const P = {
  bocaPasillo7: new THREE.Vector3(7.9, 0, L.zIni), caida: new THREE.Vector3(7.4, 0, -13.0),
  senales: new THREE.Vector3(9.45, 0, -22.0), puertaBodega: new THREE.Vector3(7.9, 0, -22.2),
  cajero2: new THREE.Vector3(9.62, 0, -2.95), camara7: new THREE.Vector3(7.9, 3.72, L.zIni + .05),
  llegada: new THREE.Vector3(-4.2, 0, 5.8), reunion: new THREE.Vector3(-8.2, 0, 1.3),
};
export const OBJ = {};                    // mallas que la dinámica necesita (puertas, señales, carrito, etc.)
const GI = new THREE.Group(), GE = new THREE.Group(); GI.name = "interior"; GE.name = "exterior";
let semilla = 17; const rnd = () => (semilla = (semilla * 16807) % 2147483647) / 2147483647;
const mezcla = (a, b, t) => a + (b - a) * t;

function malla(g, m, padre, x = 0, y = 0, z = 0, ry = 0, { sombra = true, recibe = true } = {}){ const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.rotation.y = ry; o.castShadow = sombra; o.receiveShadow = recibe; padre.add(o); return o; }

// ================================================================== MATERIALES
function materiales(){
  const Mt = {};
  { const base = pbr("piso_ceramica", { metal: 0, normal: .3, color: 0xf4f2ee });   // cerámica esmaltada brillante: base algo rugosa + capa de esmalte
    Mt.piso = new THREE.MeshPhysicalMaterial({ map: base.map, normalMap: base.normalMap, normalScale: new THREE.Vector2(.3, .3), aoMap: base.aoMap, color: 0xf4f2ee, roughness: .38, metalness: 0, clearcoat: 1, clearcoatRoughness: .045 });
    Mt.piso.userData.tam = 3.6; }
  Mt.cielo = pbr("cielo_raso", { metal: 0, normal: .6, color: 0xf2f2ee });
  Mt.pared = pbr("repello_pintado", { metal: 0, normal: .5, color: 0xfbf6ea });
  Mt.paredBodega = pbr("repello", { metal: 0, normal: .8, color: 0xc9c6bd });
  Mt.concreto = pbr("concreto", { metal: 0, normal: .8, color: 0xb9b5ac });
  Mt.concretoMojado = pbr("concreto", { metal: 0, normal: .8, color: 0x8f8b84, rough: .55 });
  Mt.zacate = pbr("zacate", { metal: 0, normal: .8, color: 0xb6c49a, rough: .95 });
  Mt.asfalto = pbr("asfalto", { metal: 0, normal: .8, color: 0x505254, rough: .42 });
  Mt.zinc = pbr("zinc", { normal: 0, rough: .9, metal: .85, color: 0xb6b8ba });
  Mt.zincPintado = pbr("zinc_pintado", { normal: 0, metal: .6, rough: .8, color: 0xffffff });
  Mt.hule = pbr("hule", { metal: 0, normal: .8, color: 0x3a3c3f });
  Mt.madera = pbr("madera", { metal: 0, normal: .7, color: 0xd7b48a });
  Mt.lamina = pbr("lamina_metal", { metal: .3, normal: .6, color: 0x9aa3ab });
  Mt.adoquin = pbr("adoquin", { metal: 0, normal: 1, color: 0xb8a48c, rough: .8 });
  Mt.aluminio = new THREE.MeshStandardMaterial({ color: 0xbfc3c7, roughness: .3, metalness: 1 });
  Mt.metalNegro = new THREE.MeshStandardMaterial({ color: 0x1e2022, roughness: .45, metalness: .6 });
  Mt.blanco = new THREE.MeshStandardMaterial({ color: 0xf2f2ef, roughness: .5 });
  Mt.vidrio = new THREE.MeshPhysicalMaterial({ color: 0xdfeef2, roughness: .02, metalness: 0, transparent: true, opacity: .16, depthWrite: false, envMapIntensity: 1.4, side: THREE.DoubleSide });
  Mt.vidrioCasa = new THREE.MeshStandardMaterial({ color: 0x1b2328, roughness: .05, metalness: .55 });
  Mt.tubo = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff8ee, emissiveIntensity: 7.5, roughness: .3 });
  Mt.pintura = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .6 });
  Mt.linea = new THREE.MeshStandardMaterial({ color: 0xe8e4d8, roughness: .7, polygonOffset: true, polygonOffsetFactor: -2 });
  Mt.lineaAmarilla = new THREE.MeshStandardMaterial({ color: 0xd9a400, roughness: .65, polygonOffset: true, polygonOffsetFactor: -2 });
  Mt.charco = new THREE.MeshStandardMaterial({ color: 0x15181b, roughness: .03, metalness: .2, transparent: true, alphaMap: mapaCharco(), depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 });
  return Mt;
}
function mapaCharco(){
  const c = document.createElement("canvas"); c.width = c.height = 256; const x = c.getContext("2d");
  const g = x.createRadialGradient(128, 128, 20, 128, 128, 126); g.addColorStop(0, "#fff"); g.addColorStop(.7, "#ddd"); g.addColorStop(1, "#000");
  x.fillStyle = "#000"; x.fillRect(0, 0, 256, 256); x.fillStyle = g; x.beginPath();
  for (let i = 0; i <= 40; i++){ const a = i / 40 * PI * 2, r = 100 + Math.sin(a * 3 + 1) * 14 + Math.sin(a * 7) * 8; x.lineTo(128 + Math.cos(a) * r, 128 + Math.sin(a) * r); } x.fill();
  const t = new THREE.CanvasTexture(c); return t;
}
function repetir(m, w, h){ // ajusta la repetición del material a un plano de w × h metros
  const k = m.userData.tam || 1;
  for (const t of [m.map, m.normalMap, m.roughnessMap, m.aoMap, m.metalnessMap]) if (t){ t.repeat.set(w / k, h / k); }
}
function mat(m, tam){ const c = m.clone(); for (const k of ["map", "normalMap", "roughnessMap", "aoMap", "metalnessMap"]) if (m[k]) c[k] = m[k].clone(); c.userData.tam = tam; return c; }

// ================================================================== CONSTRUCCIÓN
export async function construir(Q){
  const Mt = materiales();
  M.escena.add(GI, GE);
  const [hdrInt, hdrExt] = await Promise.all([hdr(DIR + "hdri/phone_shop_1k.hdr"), hdr(DIR + "hdri/kloofendal_overcast_puresky_1k.hdr")]);
  M.envExterior = pmremEquirect(hdrExt); M.fondoExterior = hdrExt;
  const envTienda = pmremEquirect(hdrInt);
  M.escena.background = hdrExt; M.escena.backgroundIntensity = .72; M.escena.environment = envTienda; M.escena.environmentIntensity = .9;
  M.escena.fog = new THREE.FogExp2(0xa9afb3, .0058);

  const G = {};
  const nombres = ["gondola", "productos", "caja_cobro", "exhibidor", "carrito_limpieza", "senal_plegada", "puerta_automatica", "puerta_bodega", "carrito_compras", "sedan",
    "luminaria_fluorescente", "camara_seguridad", "caja_registradora", "estante_metalico_angosto", "caja_carton", "caja_plastica", "botella_cloro", "botella_limpiador", "galon_limpiador",
    "basurero_metalico", "farol", "bananos", "cajon_madera", "tapa_alcantarilla", "bolsa_basura", "arbusto", "helecho", "anturios", "calatea", "maceta", "hidrante", "postes_electricos", "pachira", "jacaranda"];
  await Promise.all(nombres.map(async n => { G[n] = await glb(DIR + "modelos/" + n + ".glb"); }));

  luces(Q);
  tienda(Mt, G, Q);
  bodega(Mt, G);
  exterior(Mt, G, Q);
  // menos llamadas de dibujo: fusiona las piezas estáticas; lo examinable o móvil queda aparte
  const excluir = [OBJ.piso, OBJ.exhibidor, OBJ.puertaAuto?.g, OBJ.carritoLimpieza, OBJ.lampBodega, OBJ.puertaBodega?.g, OBJ.senales, OBJ.caja2, OBJ.camara7, OBJ.sedan];
  const fi = fusionarEstaticos(GI, excluir), fe = fusionarEstaticos(GE, excluir);
  console.info(`JUDIX: ${fi.antes + fe.antes} piezas estáticas fusionadas en ${fi.despues + fe.despues} mallas`);
  // calidad baja: dentro de la tienda solo proyectan sombra la estructura y las góndolas; afuera, se omiten las plantas pequeñas
  if (Q.sombraLigera){
    GI.traverse(o => { if (o.isMesh && !o.name.startsWith("fusion_") && o.parent?.name !== "gondolas") o.castShadow = false; });
    GE.traverse(o => { if (o.isMesh && /shrub|fern|anthurium|calathea|potted|manhole|hydrant|trashbag|cable/i.test(o.name + " " + (o.material?.name || ""))) o.castShadow = false; });
  }
  // la bodega solo se dibuja cuando puede verse: cerca de su puerta o con la puerta abierta
  { const bod = GI.getObjectByName("bodega"), cb = new THREE.Vector3((L.bodega.x0 + L.bodega.x1) / 2, 1.5, (L.bodega.z0 + L.bodega.z1) / 2), v = new THREE.Vector3();
    if (bod) M.cada.push(() => { bod.visible = M.camara.getWorldPosition(v).distanceTo(cb) < 15 || OBJ.puertaBodega.abierta > .01; }); }
  await esperarCargas();                      // la sonda de reflejos debe capturar la tienda ya texturizada
  // sonda de reflejos del interior (proyección en caja para el piso brillante)
  const centro = new THREE.Vector3(1.5, 1.6, -11.5), min = new THREE.Vector3(L.x0, 0, L.z0), max = new THREE.Vector3(L.x1, L.alto, L.z1);
  M.escena.background = new THREE.Color(0xd8dde0); M.escena.fog = null;
  const ocultar = [GE]; ocultar.forEach(o => o.visible = false);
  M.envInterior = capturarSonda(centro, Q.reflejo * 2, []);
  ocultar.forEach(o => o.visible = true);
  M.escena.background = hdrExt; M.escena.fog = new THREE.FogExp2(0xa9afb3, .0058);
  proyeccionEnCaja(Mt.pisoTienda, centro, min, max);
  asignarEntornos();
  return { Mt, G };
}
function asignarEntornos(){
  GI.traverse(o => { if (o.isMesh) for (const m of [].concat(o.material)){ if (!m.userData.envFijo){ m.envMap = M.envInterior; m.envMapIntensity = m.envMapIntensity ?? 1; m.needsUpdate = true; } } });
  GE.traverse(o => { if (o.isMesh) for (const m of [].concat(o.material)){ if (!m.userData.envFijo){ m.envMap = M.envExterior; m.needsUpdate = true; } } });
}

// ------------------------------------------------------------------ luces
export const LUZ = {};
function luces(Q){
  const sol = new THREE.DirectionalLight(0xfff6ea, 1.9);
  sol.position.set(6, 26, 6); sol.target.position.set(0, 0, -8); sol.castShadow = true;
  const s = sol.shadow; s.mapSize.set(Q.sombra, Q.sombra); s.camera.left = -24; s.camera.right = 24; s.camera.top = 26; s.camera.bottom = -26; s.camera.near = 5; s.camera.far = 60; s.bias = -.0004; s.normalBias = .03; s.radius = 3;
  M.escena.add(sol, sol.target); LUZ.sol = sol;
  const relleno = new THREE.HemisphereLight(0xeef3f6, 0x8a8172, .55); M.escena.add(relleno); LUZ.relleno = relleno;
}

// ------------------------------------------------------------------ tienda
function tienda(Mt, G, Q){
  const W = L.x1 - L.x0, D = L.z1 - L.z0, cx = (L.x0 + L.x1) / 2, cz = (L.z0 + L.z1) / 2;
  // piso de cerámica esmaltada (baldosas de 60 cm)
  const piso = mat(Mt.piso, 3.6); Mt.pisoTienda = piso; repetir(piso, W, D);
  const p = malla(new THREE.PlaneGeometry(W, D), piso, GI, cx, 0, cz); p.rotation.x = -PI / 2; p.castShadow = false; OBJ.piso = p;
  zonaPiso(L.x0, L.x1, L.z0, L.z1, "ceramica");
  // cielo raso suspendido
  const cielo = mat(Mt.cielo, 2.4); repetir(cielo, W, D);
  const c = malla(new THREE.PlaneGeometry(W, D), cielo, GI, cx, L.alto, cz); c.rotation.x = PI / 2; c.castShadow = false;
  // paredes interiores (lado izquierdo, derecho y fondo con vano para la bodega)
  const pared = mat(Mt.pared, 2.5), H = L.alto;
  const muro = (w, h, x, y, z, ry, padre = GI, m = pared) => { const mm = mat(m, m.userData.tam); repetir(mm, w, h); const o = malla(new THREE.PlaneGeometry(w, h), mm, padre, x, y, z, ry); o.castShadow = false; return o; };
  muro(D, H, L.x0, H / 2, cz, PI / 2); muro(D, H, L.x1, H / 2, cz, -PI / 2);
  const pv = L.puerta.x, va = .95;
  muro(pv - va - L.x0, H, (L.x0 + pv - va) / 2, H / 2, L.z0, 0); muro(L.x1 - pv - va, H, (pv + va + L.x1) / 2, H / 2, L.z0, 0);
  muro(2 * va, H - 2.18, pv, 2.18 + (H - 2.18) / 2, L.z0, 0);
  // zócalo sanitario de color en la base de las paredes
  const zoc = new THREE.MeshStandardMaterial({ color: 0x2f5d45, roughness: .45 });
  malla(new THREE.BoxGeometry(.012, .12, D), zoc, GI, L.x0 + .006, .06, cz); malla(new THREE.BoxGeometry(.012, .12, D), zoc, GI, L.x1 - .006, .06, cz);
  obstaculo(L.x0 - 1, L.x0, L.z0, L.z1 + 1); obstaculo(L.x1, L.x1 + 1, L.z0, L.z1 + 1);
  obstaculo(L.x0, pv - va, L.z0 - 1, L.z0); obstaculo(pv + va, L.x1, L.z0 - 1, L.z0);
  // fachada interior: vidriera sobre murete, puerta automática y muro detrás de las cajas
  fachada(Mt, G);
  // góndolas
  gondolas(Mt, G, Q);
  // cajas de cobro
  for (const k of L.cajas){
    const o = copia(G.caja_cobro); o.position.set(k.x, 0, L.zCaja); o.rotation.y = PI;
    o.traverse(n => { if (/^rotulo_\d/.test(n.name)) n.visible = n.name === "rotulo_" + k.n; });
    poner(o, { padre: GI }); obstaculo(k.x - .4, k.x + .4, L.zCaja - 1.25, L.zCaja + 1.25); obstaculo(k.x + .37, k.x + .88, L.zCaja + .35, L.zCaja + .95);
    const reg = copia(G.caja_registradora); reg.position.set(k.x + .55, .93, L.zCaja + .6); reg.rotation.y = -PI / 2; poner(reg, { padre: GI });
    if (k.n === 2) OBJ.caja2 = o;
  }
  // exhibidor de ofertas en la boca del pasillo 7 (tapa la vista del fondo desde la línea de cajas)
  { const e = copia(G.exhibidor); e.position.set(L.exhibidor.x, 0, L.exhibidor.z); e.rotation.y = 0; poner(e, { padre: GI }); OBJ.exhibidor = e;
    obstaculo(L.exhibidor.x - .62, L.exhibidor.x + .62, L.exhibidor.z - .42, L.exhibidor.z + .42); }
  // segundo exhibidor (galletas) frente al pasillo 3 y frutas a la entrada
  { const e = copia(G.exhibidor); e.position.set(-3.6, 0, -5.4); e.rotation.y = .2; poner(e, { padre: GI }); obstaculo(-4.3, -2.9, -5.9, -4.9); }
  frutas(G);
  // carritos de compras junto a la entrada
  for (let i = 0; i < 4; i++){ const o = copia(G.carrito_compras); o.position.set(-12.1 + i * .23, 0, -1.6); o.rotation.y = -PI / 2; poner(o, { padre: GI }); }
  obstaculo(-12.6, -10.9, -2.2, -1.0);
  // alfombra de entrada (piso seco)
  { const m = mat(Mt.hule, 1); repetir(m, 2.6, 2); const a = malla(new THREE.BoxGeometry(2.6, .012, 2), m, GI, L.entrada.x, .006, -1.2); a.castShadow = false; zonaPiso(L.entrada.x - 1.3, L.entrada.x + 1.3, -2.2, -.2, "alfombra"); }
  // basurero y señal de piso mojado DESPLEGADA... no: en el pasillo no hay señales desplegadas (guion). Solo la del exterior de la puerta no existe tampoco.
  // luminarias fluorescentes (dos tubos en canaleta) alineadas con los pasillos
  luminarias(Mt, G);
  // rótulos colgantes de los pasillos
  for (let n = 1; n <= 8; n++){
    const t = textura(DIR + `texturas/rotulo_pasillo_${n}.webp`, { color: true });
    const m = new THREE.MeshStandardMaterial({ map: t, roughness: .55, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: .12 });
    const g = new THREE.Group(); g.position.set(L.pasillos[n - 1], 3.0, L.zIni - .4);
    const placa = new THREE.Mesh(new THREE.BoxGeometry(1.25, .39, .02), [Mt.blanco, Mt.blanco, Mt.blanco, Mt.blanco, m, m]); g.add(placa);
    for (const s of [-1, 1]) g.add(new THREE.Mesh(new THREE.CylinderGeometry(.002, .002, L.alto - 3.2, 4), Mt.metalNegro).translateX(s * .5).translateY((L.alto - 3.0) / 2 + .1));
    poner(g, { padre: GI, sombra: false });
  }
  // cámara de seguridad 7 en el cielo raso, a la entrada del pasillo 7, orientada hacia el fondo
  { const cam = copia(G.camara_seguridad); cam.position.set(P.camara7.x, L.alto - .17, P.camara7.z); cam.rotation.y = PI; cam.rotation.x = 0; poner(cam, { padre: GI });
    const et = new THREE.Mesh(new THREE.PlaneGeometry(.06, .015), new THREE.MeshStandardMaterial({ map: textura(DIR + "texturas/etiqueta_camara.webp", { color: true }), roughness: .5 }));
    et.position.set(P.camara7.x + .071, L.alto - .08, P.camara7.z - .2); et.rotation.y = PI / 2; GI.add(et); OBJ.camara7 = cam; }
}

function fachada(Mt, G){
  const z = 0, H = L.alto, d = .25, ext = mat(Mt.pared, 2.5);
  const pieza = (x0, x1, y0, y1, padre = GI) => { const w = x1 - x0, h = y1 - y0; const g = cajaM(w, h, d, 2.5); const o = malla(g, ext, padre, (x0 + x1) / 2, (y0 + y1) / 2, z + d / 2); return o; };
  const puerta0 = L.entrada.x - 1.35, puerta1 = L.entrada.x + 1.35, vid0 = L.x0, vid1 = 3.6;
  pieza(vid0, puerta0, 0, .5); pieza(puerta1, vid1, 0, .5);                 // muretes bajo la vidriera
  pieza(L.x0, L.x1, 2.75, H + .3);                                            // dintel corrido
  pieza(vid1, L.x1, 0, 2.75);                                                 // muro detrás de las cajas
  obstaculo(L.x0, puerta0, -.05, d + .1); obstaculo(puerta1, L.x1, -.05, d + .1);
  // vidrios y parteluces de aluminio
  const tramos = [[vid0, puerta0], [puerta1, vid1]];
  for (const [a, b] of tramos){ const n = Math.max(1, Math.round((b - a) / 1.7)), w = (b - a) / n;
    for (let i = 0; i < n; i++){ const x = a + w * (i + .5); malla(new THREE.PlaneGeometry(w - .06, 2.24), Mt.vidrio, GI, x, 1.62, z + .12, 0, { sombra: false, recibe: false }); }
    for (let i = 0; i <= n; i++) malla(new THREE.BoxGeometry(.06, 2.26, .1), Mt.aluminio, GI, a + w * i, 1.62, z + .12);
    malla(new THREE.BoxGeometry(b - a, .06, .1), Mt.aluminio, GI, (a + b) / 2, .53, z + .12); malla(new THREE.BoxGeometry(b - a, .06, .1), Mt.aluminio, GI, (a + b) / 2, 2.72, z + .12); }
  // afiches pegados por dentro del vidrio (se leen desde la calle)
  const afiches = [["oferta", -12.0], ["frescos", -6.6], ["horario", -5.2], ["dosxuno", 1.5]];
  for (const [t, x] of afiches){ const m = new THREE.MeshStandardMaterial({ map: textura(DIR + `texturas/afiche_${t}.webp`, { color: true }), roughness: .6, side: THREE.DoubleSide });
    const a = malla(new THREE.PlaneGeometry(.72, .96), m, GI, x, 1.5, z + .105, PI, { sombra: false }); a.rotation.y = 0; }
  // afiches en los muros laterales junto a las cajas y reloj de pared
  for (const [t, x, zz, ry] of [["frescos", L.x1 - .012, -1.6, -PI / 2], ["oferta", L.x1 - .012, -4.4, -PI / 2], ["horario", L.x0 + .012, -2.4, PI / 2], ["dosxuno", L.x0 + .012, -4.6, PI / 2]]){
    const m = new THREE.MeshStandardMaterial({ map: textura(DIR + `texturas/afiche_${t}.webp`, { color: true }), roughness: .55 });
    malla(new THREE.PlaneGeometry(.9, 1.2), m, GI, x, 1.95, zz, ry, { sombra: false }); }
  { const c = document.createElement("canvas"); c.width = c.height = 256; const x = c.getContext("2d"); x.fillStyle = "#fbfbf7"; x.beginPath(); x.arc(128, 128, 124, 0, PI * 2); x.fill();
    x.strokeStyle = "#222"; x.lineWidth = 6; x.stroke(); x.fillStyle = "#222"; for (let i = 0; i < 12; i++){ const a = i / 12 * PI * 2; x.fillRect(128 + Math.sin(a) * 100 - 3, 128 - Math.cos(a) * 100 - 9, 6, 18); }
    x.lineCap = "round"; x.lineWidth = 9; x.beginPath(); x.moveTo(128, 128); x.lineTo(128 + 55 * Math.sin(10.3 / 12 * PI * 2), 128 - 55 * Math.cos(10.3 / 12 * PI * 2)); x.stroke();
    x.lineWidth = 5; x.beginPath(); x.moveTo(128, 128); x.lineTo(128 + 88 * Math.sin(.32 * PI * 2), 128 - 88 * Math.cos(.32 * PI * 2)); x.stroke();
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    const r = malla(new THREE.CylinderGeometry(.17, .17, .045, 40), [new THREE.MeshStandardMaterial({ color: 0x222222, roughness: .4 }), new THREE.MeshStandardMaterial({ map: t, roughness: .3 }), Mt.blanco], GI, L.x1 - .03, 3.05, -3.0); r.rotation.set(0, 0, PI / 2); }   // la tapa (esfera) mira hacia -x, el «12» hacia arriba
  // puerta automática (se abre al acercarse)
  const pa = copia(G.puerta_automatica); pa.position.set(L.entrada.x, 0, z + .12); poner(pa, { padre: GI });
  OBJ.puertaAuto = { g: pa, izq: pa.getObjectByName("hoja_izq"), der: pa.getObjectByName("hoja_der"), abierta: 0 };
  OBJ.puertaAuto.x0 = OBJ.puertaAuto.izq.position.x; OBJ.puertaAuto.x1 = OBJ.puertaAuto.der.position.x;
  OBJ.puertaAuto.col = obstaculo(puerta0, puerta1, .05, .2);
}

function gondolas(Mt, G, Q){
  const gnd = G.gondola.scene, mods = [], postes = [], cabs = [];
  const raizMod = gnd.getObjectByName("gondola"), raizPoste = gnd.getObjectByName("gondola_poste"), raizCab = gnd.getObjectByName("gondola_cabecera");
  for (const xg of L.gondolas){
    for (let i = 0; i < L.nMod; i++) mods.push(matriz(xg, 0, L.zIni - L.mod / 2 - i * L.mod, PI / 2));
    postes.push(matriz(xg, 0, L.zFin, PI / 2));
    cabs.push(matriz(xg, 0, L.zIni, -PI / 2), matriz(xg, 0, L.zFin, PI / 2));
    obstaculo(xg - .5, xg + .5, L.zFin - .46, L.zIni + .46);
  }
  // estantería perimetral: módulos centrados en el plano de la pared (la mitad queda oculta en el muro)
  const pared = [];
  for (let i = 0; i < 16; i++){ const z = -1.0 - 4.2 - L.mod / 2 - i * L.mod; if (z < L.z0 + .6) break; pared.push(matriz(L.x0, 0, z, PI / 2)); pared.push(matriz(L.x1, 0, z, PI / 2)); }
  for (let x = L.x0 + .9 + L.mod / 2; x < L.x1 - .9; x += L.mod){ if (x > L.bodega.x0 - .7 && x < L.bodega.x1 + .7) continue; pared.push(matriz(x, 0, L.z0, 0)); }
  obstaculo(L.x0, L.x0 + .5, L.z0, -4.6); obstaculo(L.x1 - .5, L.x1, L.z0, -4.6); obstaculo(L.x0, L.bodega.x0 - .55, L.z0, L.z0 + .5); obstaculo(L.bodega.x1 + .55, L.x1, L.z0, L.z0 + .5);
  [...mods, ...pared].forEach(() => {});
  const gM = instanciar(raizMod, [...mods, ...pared], { nombre: "gondolas" }); GI.add(gM);
  GI.add(instanciar(raizPoste, postes)); GI.add(instanciar(raizCab, cabs));
  productosEnEstantes(G, Q);
}

// ------------------------------------------------------------------ productos en los estantes
const NIVELES = [.138, .508, .888, 1.268, 1.648];
function productosEnEstantes(G, Q){
  const pr = G.productos.scene, info = {};
  const bb = new THREE.Box3();
  pr.children.forEach(n => { bb.setFromObject(n); info[n.name] = { nodo: n, w: bb.max.x - bb.min.x, d: bb.max.z - bb.min.z, h: bb.max.y - bb.min.y }; });
  // lotes por producto y por pasillo: cada pasillo queda en su propio grupo de instancias, de modo que
  // los pasillos fuera del campo visual se descartan antes de dibujarse (antes, un solo lote cubría la tienda entera)
  const lotes = new Map(); // "producto|sector" → matrices
  const sector = m4 => { const x = m4.elements[12], z = m4.elements[14]; if (z > L.zIni + .1) return "cab"; const i = L.gondolas.findIndex(g => x < g); return i < 0 ? L.gondolas.length : i; };
  const agregar = (nombre, m4) => { const k = nombre + "|" + sector(m4); if (!lotes.has(k)) lotes.set(k, []); lotes.get(k).push(m4); };
  const dens = Q.densidad;
  /** Llena una cara: xFrente = plano del frente; lado = +1 si mira a +x, -1 a -x; o bien, ejeX = true para caras que miran a +z/-z. */
  const cara = ({ xf, lado, z0, z1, secciones, filas = 1, ejeZ = false, zf = 0 }) => {
    for (const [a, b, porNivel] of secciones){
      NIVELES.forEach((y, k) => {
        const lista = Array.isArray(porNivel[k]) ? porNivel[k] : [porNivel[k]]; let t = mezcla(z0, z1, a), j = 0;
        const fin = mezcla(z0, z1, b), dir = Math.sign(fin - t);
        while (dir * (fin - t) > .05){
          const nom = lista[j % lista.length], I = info[nom]; if (!I) break;
          const paso = I.w + .006 + rnd() * .004; if (dir * (fin - (t + dir * paso)) < 0) break;
          const c = t + dir * paso / 2;
          if (rnd() < .965 * (dens < 1 && rnd() > dens ? 0 : 1)){
            for (let f = 0; f < filas; f++){
              const prof = I.d / 2 + .012 + f * (I.d + .004) + rnd() * .006, giro = (rnd() - .5) * .07;
              if (!ejeZ) agregar(nom, matriz(xf - lado * prof, y, c, lado > 0 ? PI / 2 + giro : -PI / 2 + giro));
              else agregar(nom, matriz(c, y, zf - lado * prof, (lado > 0 ? 0 : PI) + giro));
            }
          }
          t += dir * paso; if (rnd() < .07) j++;
          if (t === undefined) break;
        }
      });
    }
  };
  const F = .468; // distancia del centro de la góndola al frente del estante
  const z0 = L.zIni - .05, z1 = L.zFin + .05;
  const S = (...niv) => niv; // abreviatura: productos por nivel (de abajo hacia arriba)
  // contenido de cada pasillo (cara derecha de una góndola y cara izquierda de la siguiente)
  const pasillo = {
    1: [[[0, 1, S("detergente", "detergente", "papel", "papel", "papel")]], [[0, 1, S("papel", "papel", "detergente", "detergente", "papel")]]],
    2: [[[0, 1, S("papel", "detergente", "detergente", "papel", "papel")]], [[0, 1, S("detergente", "papel", "papel", "detergente", "detergente")]]],
    3: [[[0, .5, S("aceite", "aceite", "atun", "atun", "aceite")], [.5, 1, S("atun", "atun", "aceite", "aceite", "atun")]], [[0, 1, S("aceite", "atun", "atun", "aceite", "aceite")]]],
    4: [[[0, 1, S("pasta", "pasta", "salsa", "salsa", "pasta")]], [[0, 1, S("salsa", "pasta", "pasta", "salsa", "salsa")]]],
    5: [[[0, 1, S("cereal", "cereal", "cafe", "cafe", "cereal")]], [[0, 1, S("cafe", "cereal", "cereal", "cafe", "cafe")]]],
    6: [[[0, 1, S("arroz", "arroz", "frijol_negro", "frijol_rojo", "arroz")]], [[0, 1, S("arroz", "frijol_rojo", "frijol_negro", "arroz", "arroz")]]],
    // Pasillo 7 — Bebidas · Jugos · Aguas. Izquierda (G6): aguas, JUGOS (frente al punto de la caída), tés. Derecha (G7): galones, refrescos, latas.
    7: [[[0, .3, S("agua_galon", "agua_600", "agua_600", "hidratante", "hidratante")], [.3, .68, S("jugo_naranja", ["jugo_mango", "jugo_naranja"], ["jugo_manzana", "jugo_frutas"], "jugo_naranja", ["jugo_mango", "jugo_frutas"])], [.68, 1, S("te", "te", "hidratante", "te", "te")]],
        [[0, .3, S("agua_galon", "agua_galon", "agua_600", "agua_600", "agua_600")], [.3, .68, S("refresco_cola", "refresco_cola", "refresco_naranja", "refresco_limon", "refresco_cola")], [.68, 1, S("lata_cola", "lata_naranja", "lata_limon", "lata_cola", "lata_naranja")]]],
    8: [[[0, .5, S("papas", "papas", "papas_picante", "papas", "papas_picante")], [.5, 1, S("galletas", "galletas_choco", "galletas", "galletas_choco", "galletas")]], [[0, 1, S("galletas", "galletas_choco", "papas", "papas_picante", "papas")]]],
  };
  for (let n = 1; n <= 8; n++){
    const izq = n === 1 ? L.x0 + .47 : L.gondolas[n - 2] + F, der = n === 8 ? L.x1 - .47 : L.gondolas[n - 1] - F;
    const filas = n >= 6 && n <= 8 && dens >= 1 ? 2 : 1;
    const zi = n === 1 || n === 8 ? -4.6 - .1 : z0, zf = n === 1 || n === 8 ? L.z0 + .55 : z1;
    cara({ xf: izq, lado: 1, z0: zi, z1: zf, secciones: pasillo[n][0], filas });
    cara({ xf: der, lado: -1, z0: zi, z1: zf, secciones: pasillo[n][1], filas });
  }
  // pared del fondo (mira a +z)
  cara({ ejeZ: true, zf: L.z0 + .47, lado: 1, z0: L.x0 + .95, z1: L.bodega.x0 - .6, secciones: [[0, 1, S("cereal", "galletas", "cafe", "galletas_choco", "cereal")]] });
  cara({ ejeZ: true, zf: L.z0 + .47, lado: 1, z0: L.bodega.x1 + .6, z1: L.x1 - .95, secciones: [[0, 1, S("papas", "papas_picante", "galletas", "papas", "galletas_choco")]] });
  // cabeceras (frente hacia el área de cajas): productos en oferta; las del pasillo 7 con refrescos
  L.gondolas.forEach((xg, i) => {
    const prods = i === 5 || i === 6 ? ["refresco_cola", "refresco_naranja", "agua_600", "refresco_limon", "jugo_naranja"] : ["cereal", "galletas", "aceite", "cafe", "pasta"];
    NIVELES.forEach((y, k) => { const nom = prods[k], I = info[nom]; for (let x = xg - .46 + I.w / 2; x < xg + .46 - I.w / 2; x += I.w + .008) agregar(nom, matriz(x, y, L.zIni + .44 - I.d / 2 - .01, (rnd() - .5) * .06)); });
  });
  for (const [k, mats] of lotes){ const nom = k.split("|")[0]; GI.add(instanciar(info[nom].nodo, mats, { sombra: false, nombre: "prod_" + k.replace("|", "_") })); }
}

function frutas(G){
  // tarimas de madera con bananos en la zona de frescos (entrada)
  for (let i = 0; i < 3; i++){ const x = -11.6 + i * 1.0, z = -4.8;
    const c = copia(G.cajon_madera); c.position.set(x, .45, z); c.rotation.y = PI / 2 + (rnd() - .5) * .05; poner(c, { padre: GI });
    const soporte = new THREE.Mesh(cajaM(.86, .45, .45, 1), M.escena.userData.matMadera || (M.escena.userData.matMadera = new THREE.MeshStandardMaterial({ color: 0x7a5a3a, roughness: .8 }))); soporte.position.set(x, .225, z); poner(soporte, { padre: GI });
    for (let k = 0; k < 4; k++){ const b = copia(G.bananos); b.position.set(x - .2 + k * .14, .72, z + (rnd() - .5) * .1); b.rotation.y = rnd() * PI; poner(b, { padre: GI, sombra: false }); } }
  obstaculo(-12.1, -9.1, -5.1, -4.5);
}

function luminarias(Mt, G){
  const tubo = G.luminaria_fluorescente.scene.getObjectByName("mounted_fluorescent_lights_d");
  const filas = [], tubos = [];
  const fila = (x, z0, z1) => { for (let z = z0; z >= z1; z -= 2.4){ filas.push(matriz(x, L.alto - .03, z, 0)); for (const dx of [-.08, .08]) tubos.push(matriz(x + dx, L.alto - .068, z, PI / 2, 1.33)); } };
  L.pasillos.forEach(x => fila(x, -7.6, -20.8));
  for (let x = -11; x <= 11.5; x += 3.2) fila(x, -1.8, -6.6);
  fila(L.puerta.x - 4.3, -20.4, -21.0); fila(L.puerta.x + 3.2, -20.4, -21.0);
  // canaleta metálica
  const can = new THREE.Mesh(new THREE.BoxGeometry(.3, .05, 1.26), Mt.blanco);
  const ic = new THREE.InstancedMesh(can.geometry, Mt.blanco, filas.length); filas.forEach((m, i) => ic.setMatrixAt(i, m)); ic.castShadow = false; GI.add(ic);
  const it = instanciar(tubo, tubos, { sombra: false }); it.traverse(o => { if (o.isMesh) o.material = Mt.tubo; }); GI.add(it);
  Mt.tubo.userData.envFijo = true;
}

// ------------------------------------------------------------------ bodega (cerrada con llave)
function bodega(Mt, G){
  const B = L.bodega, w = B.x1 - B.x0, d = B.z1 - B.z0, cx = (B.x0 + B.x1) / 2, cz = (B.z0 + B.z1) / 2;
  const g = new THREE.Group(); g.name = "bodega"; GI.add(g);
  const piso = mat(Mt.concreto, 3); repetir(piso, w, d); const p = malla(new THREE.PlaneGeometry(w, d), piso, g, cx, .001, cz); p.rotation.x = -PI / 2;
  const techo = malla(new THREE.PlaneGeometry(w, d), Mt.paredBodega, g, cx, 3.2, cz); techo.rotation.x = PI / 2; techo.castShadow = false;
  const pared = mat(Mt.paredBodega, 2.5);
  const mu = (ww, x, z, ry) => { const m = mat(pared, 2.5); repetir(m, ww, 3.2); malla(new THREE.PlaneGeometry(ww, 3.2), m, g, x, 1.6, z, ry).castShadow = false; };
  mu(w, cx, B.z0, 0); mu(d, B.x0, cz, PI / 2); mu(d, B.x1, cz, -PI / 2);
  // cara trasera del muro de la tienda, vista desde la bodega
  const v = .95; mu(L.puerta.x - v - B.x0, (B.x0 + L.puerta.x - v) / 2, B.z1 - .01, PI); mu(B.x1 - L.puerta.x - v, (L.puerta.x + v + B.x1) / 2, B.z1 - .01, PI);
  zonaPiso(B.x0, B.x1, B.z0, B.z1, "concreto_interior");
  obstaculo(B.x0 - .5, B.x0, B.z0, B.z1); obstaculo(B.x1, B.x1 + .5, B.z0, B.z1); obstaculo(B.x0, B.x1, B.z0 - .5, B.z0);
  // estantes con cajas y javas
  for (let i = 0; i < 4; i++){ const x = B.x0 + .45 + i * .66;
    const e = copia(G.estante_metalico_angosto); e.position.set(x, 0, B.z0 + .3); e.rotation.y = 0; poner(e, { padre: g });
    for (const y of [.02, .74, 1.42]){ const cbox = copia(rnd() > .4 ? G.caja_carton : G.caja_plastica); cbox.position.set(x + (rnd() - .5) * .08, y + .03, B.z0 + .32); cbox.rotation.y = (rnd() - .5) * .2; cbox.scale.setScalar(rnd() > .5 ? 1 : .85); poner(cbox, { padre: g }); } }
  obstaculo(B.x0, B.x0 + .45 + 3 * .66 + .35, B.z0, B.z0 + .6);
  // carrito de limpieza con balde, lampazo y botellas (los implementos están aquí, no en el pasillo)
  const car = copia(G.carrito_limpieza); car.position.set(B.x1 - .75, 0, B.z1 - 1.6); car.rotation.y = -PI / 2 - .25; poner(car, { padre: g }); OBJ.carritoLimpieza = car;
  obstaculo(B.x1 - 1.2, B.x1 - .3, B.z1 - 2.25, B.z1 - .95);
  for (const [n, dx, dz] of [["botella_cloro", -.08, -.1], ["botella_limpiador", .08, -.12], ["galon_limpiador", 0, .12]]){ const b = copia(G[n]); b.position.set(B.x1 - .75 + dx, .915, B.z1 - 1.85 + dz); poner(b, { padre: g, sombra: false }); }
  const bolsa = copia(G.bolsa_basura); bolsa.position.set(B.x0 + .5, 0, B.z1 - .7); poner(bolsa, { padre: g });
  // luz propia de la bodega (encendida al abrir)
  const luz = new THREE.PointLight(0xfff1dc, 0, 9, 1.6); luz.position.set(cx, 2.9, cz); g.add(luz); OBJ.luzBodega = luz;
  const lamp = new THREE.Mesh(new THREE.BoxGeometry(1.2, .05, .2), new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff4e6, emissiveIntensity: 0 })); lamp.position.set(cx, 3.17, cz); g.add(lamp); OBJ.lampBodega = lamp;
  // puerta doble (cerrada con llave el día de la diligencia)
  const pb = copia(G.puerta_bodega); pb.position.set(L.puerta.x, 0, L.puerta.z); poner(pb, { padre: GI });
  OBJ.puertaBodega = { g: pb, izq: pb.getObjectByName("hoja_izq"), der: pb.getObjectByName("hoja_der"), abierta: 0, objetivo: 0, col: obstaculo(L.puerta.x - .95, L.puerta.x + .95, L.puerta.z - .08, L.puerta.z + .06) };
  // dos señales de piso mojado plegadas, apoyadas en la pared junto a la puerta, del lado derecho
  OBJ.senales = [];
  for (const [dx, inc] of [[0, -.16], [.12, -.19]]){ const s = copia(G.senal_plegada); s.position.set(P.senales.x + dx, 0, L.z0 + .16 + dx * .2); s.rotation.set(inc, 0, 0); poner(s, { padre: GI }); OBJ.senales.push(s); }
  obstaculo(P.senales.x - .25, P.senales.x + .35, L.z0, L.z0 + .3);
}

// ------------------------------------------------------------------ exterior: parqueo, acera, calle y casas
function exterior(Mt, G, Q){
  const g = GE;
  // muros exteriores de la tienda (fachada, costados y techo de zinc)
  const ext = mat(Mt.pared, 2.5); ext.color = new THREE.Color(0xe9e1cf);
  const muroExt = (w, h, x, y, z, ry, m = ext) => { const mm = mat(m, m.userData.tam); repetir(mm, w, h); return malla(new THREE.PlaneGeometry(w, h), mm, g, x, y, z, ry); };
  muroExt(L.x1 - L.x0 + .5, 1.8, 0, 5.1, .251, 0);                           // antepecho sobre el dintel (hasta 6 m)
  muroExt(22.7, 5.1, L.x0 - .01, 2.55, -11.1 + .1, -PI / 2); muroExt(22.7, 5.1, L.x1 + .01, 2.55, -11.1 + .1, PI / 2);
  const zocalo = new THREE.MeshStandardMaterial({ color: 0x3d4f45, roughness: .6 });
  malla(new THREE.BoxGeometry(L.x1 - L.x0, .45, .02), zocalo, g, 0, .225, .262);
  // franja corporativa, remate del antepecho y manchas de humedad (desgaste del clima húmedo)
  { const verde = new THREE.MeshStandardMaterial({ color: 0x17663a, roughness: .5 }), amarillo = new THREE.MeshStandardMaterial({ color: 0xf5c400, roughness: .45 });
    malla(new THREE.BoxGeometry(L.x1 - L.x0 + .5, .5, .05), verde, g, 0, 5.62, .28); malla(new THREE.BoxGeometry(L.x1 - L.x0 + .5, .07, .06), amarillo, g, 0, 5.33, .285);
    malla(new THREE.BoxGeometry(L.x1 - L.x0 + .7, .1, .45), Mt.concreto, g, 0, 6.03, .1);
    const m1 = mugre(1); malla(new THREE.PlaneGeometry(L.x1 - L.x0 + .5, 2.2), m1, g, 0, 3.9 + .2, .262, 0, { sombra: false });
    const m2 = mugre(2); for (const [x, ry] of [[L.x0 - .02, -PI / 2], [L.x1 + .02, PI / 2]]) malla(new THREE.PlaneGeometry(22.7, 5.1), m2, g, x, 2.55, -11, ry, { sombra: false });
    const m3 = mugre(3); malla(new THREE.PlaneGeometry(L.x1 - L.x0, .9), m3, g, 0, .45, .27, 0, { sombra: false }); }
  // rótulo luminoso de la fachada
  { const t = textura(DIR + "texturas/rotulo_fachada.webp", { color: true }); const m = new THREE.MeshStandardMaterial({ map: t, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: .35, roughness: .4 });
    const r = new THREE.Mesh(new THREE.BoxGeometry(8.2, 1.6, .22), [Mt.blanco, Mt.blanco, Mt.blanco, Mt.blanco, m, Mt.blanco]); r.position.set(-3.5, 4.35, .38); poner(r, { padre: g }); m.userData.envFijo = false; }
  // techo de zinc a un agua visto desde la calle (detrás del antepecho)
  const techo = new THREE.Mesh(zincOndulado(L.x1 - L.x0 + 1, 23.5), Mt.zinc); techo.position.set(0, 5.0, -11.1); techo.rotation.x = -.07; techo.castShadow = false; g.add(techo);
  // alero metálico sobre la entrada y la vidriera, con columnas y canoa
  { const a = new THREE.Mesh(zincOndulado(L.x1 - L.x0 + .4, L.alero + .2), mat(Mt.zincPintado, 3)); a.position.set(0, 3.0, L.alero / 2); a.rotation.x = .1; a.castShadow = true; g.add(a);
    const cielo = malla(new THREE.PlaneGeometry(L.x1 - L.x0 + .4, L.alero), Mt.blanco, g, 0, 2.97, L.alero / 2); cielo.rotation.x = PI / 2 + .1; cielo.castShadow = false;
    malla(new THREE.BoxGeometry(L.x1 - L.x0 + .4, .2, .08), Mt.blanco, g, 0, 2.82, L.alero + .04);
    const canoa = malla(new THREE.CylinderGeometry(.075, .075, L.x1 - L.x0 + .4, 12, 1, true, 0, PI), Mt.aluminio, g, 0, 2.86, L.alero + .12); canoa.rotation.set(0, 0, PI / 2); canoa.rotation.x = PI;
    for (let x = L.x0 + .3; x <= L.x1 - .2; x += 4.3){ malla(new THREE.CylinderGeometry(.05, .05, 2.85, 12), Mt.metalNegro, g, x, 1.42, L.alero - .1); obstaculo(x - .08, x + .08, L.alero - .18, L.alero - .02); }
    // bajante de la canoa
    malla(new THREE.CylinderGeometry(.04, .04, 2.85, 10), Mt.aluminio, g, L.x1 + .1, 1.42, L.alero + .12); }
  // piso de la entrada (acera techada, seca) y alfombra exterior
  { const m = mat(Mt.concreto, 2.5); repetir(m, L.x1 - L.x0 + 1, L.alero); const p = malla(new THREE.PlaneGeometry(L.x1 - L.x0 + 1, L.alero), m, g, 0, .004, L.alero / 2); p.rotation.x = -PI / 2; p.castShadow = false;
    const borde = malla(new THREE.PlaneGeometry(L.x1 - L.x0 + 1, .12), Mt.lineaAmarilla, g, 0, .006, L.alero + .06); borde.rotation.x = -PI / 2; zonaPiso(L.x0 - .5, L.x1 + .5, 0, L.alero, "concreto");
    const al = mat(Mt.hule, 1); repetir(al, 2.2, 1.4); malla(new THREE.BoxGeometry(2.2, .012, 1.4), al, g, L.entrada.x, .006, .95); zonaPiso(L.entrada.x - 1.1, L.entrada.x + 1.1, .25, 1.65, "alfombra"); }
  // parqueo (asfalto mojado) con líneas y topes
  const zP0 = L.alero + .2, zP1 = 9.2;
  { const m = mat(Mt.asfalto, 4); repetir(m, 34, zP1 - zP0); const p = malla(new THREE.PlaneGeometry(34, zP1 - zP0), m, g, 0, 0, (zP0 + zP1) / 2); p.rotation.x = -PI / 2; Mt.asfaltoParqueo = m;
    zonaPiso(-17, 17, zP0, zP1, "asfalto");
    for (let x = -12.5; x <= 12.6; x += 2.6){ const l = malla(new THREE.PlaneGeometry(.1, 4.8), Mt.linea, g, x, .003, zP0 + 2.6); l.rotation.x = -PI / 2; l.castShadow = false;
      if (x < 12) { const tope = malla(cajaM(1.3, .12, .16, 1), Mt.concreto, g, x + 1.3, .06, zP0 + .45); } } }
  // acera con cordón y caño, calle de asfalto mojado y acera de enfrente
  const zA0 = 9.2, zA1 = 11.2, zC1 = 18.4, zB1 = 20.4;
  { const m = mat(Mt.concretoMojado, 2.5); repetir(m, 60, zA1 - zA0); // acera con entrada de vehículos (rampa rebajada) frente al parqueo, por donde entra el carro del despacho
    const rx0 = -8.6, rx1 = -1.2;
    for (const [x0, x1] of [[-30, rx0], [rx1, 30]]){ const mm = mat(Mt.concretoMojado, 2.5); repetir(mm, x1 - x0, zA1 - zA0); malla(new THREE.BoxGeometry(x1 - x0, .15, zA1 - zA0), mm, g, (x0 + x1) / 2, .075, (zA0 + zA1) / 2); }
    { const mm = mat(Mt.concretoMojado, 2.5); repetir(mm, rx1 - rx0, zA1 - zA0); const rampa = new THREE.BoxGeometry(rx1 - rx0, .15, zA1 - zA0, 1, 1, 4); const pa = rampa.attributes.position;
      for (let i = 0; i < pa.count; i++) if (pa.getY(i) > 0) pa.setY(i, -.035);                          // acera rebajada a 4 cm
      rampa.computeVertexNormals(); malla(rampa, mm, g, (rx0 + rx1) / 2, .075, (zA0 + zA1) / 2); }
    zonaPiso(-30, 30, zA0, zA1, "acera", .15); zonaPiso(rx0, rx1, zA0, zA1, "acera", .04);
    const m2 = mat(Mt.concretoMojado, 2.5); repetir(m2, 60, zB1 - zC1); malla(new THREE.BoxGeometry(60, .15, zB1 - zC1), m2, g, 0, .075, (zC1 + zB1) / 2); zonaPiso(-30, 30, zC1, zB1, "acera", .15);
    const calle = mat(Mt.asfalto, 5); repetir(calle, 80, zC1 - zA1); const c = malla(new THREE.PlaneGeometry(80, zC1 - zA1), calle, g, 0, -.02, (zA1 + zC1) / 2); c.rotation.x = -PI / 2; zonaPiso(-40, 40, zA1, zC1, "asfalto");
    for (let x = -40; x < 40; x += 6){ for (const dz of [-.07, .07]){ const l = malla(new THREE.PlaneGeometry(3.2, .08), Mt.lineaAmarilla, g, x, -.017, (zA1 + zC1) / 2 + dz); l.rotation.x = -PI / 2; l.castShadow = false; } }
    // entrada de vehículos (rampa) frente al parqueo: la acera se interrumpe visualmente con una franja más oscura
    const caño = malla(new THREE.BoxGeometry(80, .02, .45), Mt.concretoMojado, g, 0, -.01, zA1 + .22); caño.castShadow = false;
    const caño2 = malla(new THREE.BoxGeometry(80, .02, .45), Mt.concretoMojado, g, 0, -.01, zC1 - .22); caño2.castShadow = false;
    // tapas de alcantarilla e hidrante
    const t1 = copia(G.tapa_alcantarilla); t1.position.set(-6, -.018, 14.6); poner(t1, { padre: g, sombra: false });
    const h = copiaVarios(G.hidrante, ["fire_hydrant_aged", "fire_hydrant_cap_01_aged", "fire_hydrant_cap_02_aged", "fire_hydrant_cap_03_aged", "fire_hydrant_chain_aged"]); h.position.set(14.5, .15, 10.6); h.rotation.y = PI / 2; poner(h, { padre: g }); obstaculo(14.2, 14.8, 10.3, 10.9);
  }
  // charcos en el asfalto
  for (let i = 0; i < 26; i++){ const x = -20 + rnd() * 40, z = rnd() < .45 ? zP0 + .5 + rnd() * (zP1 - zP0 - 1) : zA1 + .4 + rnd() * (zC1 - zA1 - .8), s = .5 + rnd() * 1.6;
    const c = malla(new THREE.PlaneGeometry(1, 1), Mt.charco, g, x, z > zA1 ? -.015 : .004, z, 0, { sombra: false }); c.rotation.x = -PI / 2; c.rotation.z = rnd() * PI; c.scale.set(s * (1 + rnd()), s, 1); }
  // basurero metálico junto a la entrada (bajo el alero)
  { const b = copiaVarios(G.basurero_metalico, ["metal_trash_can", "metal_trash_can_handle_left", "metal_trash_can_handle_right", "metal_trash_can_lid"]); b.position.set(L.entrada.x + 2.4, 0, 1.5); b.rotation.y = PI; b.scale.setScalar(.75); poner(b, { padre: g }); obstaculo(L.entrada.x + 1.7, L.entrada.x + 3.1, 1.25, 1.75); }
  // árboles: jacaranda en el lote vecino y detrás de las casas; pachiras (zapote de agua) en jardines y macetones
  { const arboles = Q.densidad < 1 ? [[L.x1 + 7.5, -4, .72, .4]] : [[L.x1 + 7.5, -4, .72, .4], [-15.5, 30.5, .62, 2.1], [17, 31, .55, 4.4]];
    for (const [x, z, s, ry] of arboles){ const a = copia(G.jacaranda); a.position.set(x, 0, z); a.scale.setScalar(s); a.rotation.y = ry; poner(a, { padre: g }); }
    obstaculo(L.x1 + 6.9, L.x1 + 8.1, -4.6, -3.4);
    for (const [x, z, s] of [[L.x0 - 1.4, 1.2, 1.25], [L.x1 + 1.5, 1.4, 1.15]]){ const mc = copia(G.maceta, null, true); mc.position.set(x, 0, z); mc.scale.setScalar(1.6); poner(mc, { padre: g });
      const pq = copiaVarios(G.pachira, ["pachira_aquatica_01_bark_d", "pachira_aquatica_01_leaves_d"]); pq.position.set(x, .42, z); pq.scale.setScalar(s); pq.rotation.y = rnd() * PI; poner(pq, { padre: g }); obstaculo(x - .4, x + .4, z - .4, z + .4); } }
  // maceteros con plantas tropicales junto a la fachada
  for (const x of [-12.3, -5.9, 2.6]){ const jard = malla(cajaM(1.6, .5, .55, 1), Mt.concreto, g, x, .25, .6); obstaculo(x - .8, x + .8, .32, .88);
    const pl = copia(G.anturios, ["anthurium_botany_01_a", "anthurium_botany_01_b", "anthurium_botany_01_c"][Math.floor(rnd() * 3)], true); pl.position.set(x, .48, .6); pl.scale.setScalar(1.1); poner(pl, { padre: g });
    const hel = copia(G.helecho, "fern_02_b", true); hel.position.set(x + .5, .48, .55); poner(hel, { padre: g }); }
  // postes de concreto con cables, faroles y vegetación de las casas de enfrente
  postes(Mt, G, zA0 + .35, zB1 - .35);
  casas(Mt, G);
  vecinos(Mt, G);
  // carros: uno estacionado (gris) en el parqueo; el blanco llega con el despacho
  { const otro = copia(G.sedan); otro.position.set(5.2, 0, zP0 + 2.9); otro.rotation.y = -PI / 2 + .02; pintar(otro, 0x7d858c); poner(otro, { padre: g }); obstaculo(4.25, 6.15, zP0 + .6, zP0 + 5.2);
    const blanco = copia(G.sedan); blanco.position.set(-30, 0, 13.0); blanco.rotation.y = 0; poner(blanco, { padre: g }); OBJ.sedan = blanco;
    OBJ.ruedas = ["rueda_dd", "rueda_di", "rueda_td", "rueda_ti"].map(n => blanco.getObjectByName(n)); }
  // terreno lejano (para que no se vea el vacío) y muro perimetral
  { const m = mat(Mt.concretoMojado, 4); repetir(m, 140, 140); const t = malla(new THREE.PlaneGeometry(140, 140), m, g, 0, -.05, 0); t.rotation.x = -PI / 2; t.receiveShadow = false; t.castShadow = false; }
  // límites del área recorrible
  obstaculo(-24, 24, zB1 - .4, zB1 + 1); obstaculo(-25, -24, -30, 30); obstaculo(24, 25, -30, 30);
}
/** Manchas de humedad: chorreaduras desde arriba (1, 2) o salpicadura con verdín al pie (3). */
function mugre(tipo){
  const c = document.createElement("canvas"); c.width = 1024; c.height = 512; const x = c.getContext("2d");
  x.fillStyle = "#000"; x.fillRect(0, 0, 1024, 512);
  if (tipo < 3){ for (let i = 0; i < 90; i++){ const px = rnd() * 1024, w = 4 + rnd() * 26, l = 60 + rnd() * (tipo === 1 ? 300 : 420), g = x.createLinearGradient(0, 0, 0, l);
      g.addColorStop(0, `rgba(255,255,255,${.25 + rnd() * .45})`); g.addColorStop(1, "rgba(255,255,255,0)"); x.fillStyle = g; x.fillRect(px, 0, w, l); }
    const g = x.createLinearGradient(0, 0, 0, 120); g.addColorStop(0, "rgba(255,255,255,.55)"); g.addColorStop(1, "rgba(255,255,255,0)"); x.fillStyle = g; x.fillRect(0, 0, 1024, 120); }
  else { const g = x.createLinearGradient(0, 512, 0, 0); g.addColorStop(0, "rgba(255,255,255,.85)"); g.addColorStop(.5, "rgba(255,255,255,.25)"); g.addColorStop(1, "rgba(255,255,255,0)"); x.fillStyle = g; x.fillRect(0, 0, 1024, 512);
    for (let i = 0; i < 300; i++){ x.fillStyle = `rgba(255,255,255,${rnd() * .3})`; x.beginPath(); x.arc(rnd() * 1024, 300 + rnd() * 212, 2 + rnd() * 14, 0, PI * 2); x.fill(); } }
  const t = new THREE.CanvasTexture(c); t.wrapS = THREE.RepeatWrapping; t.repeat.x = tipo === 2 ? 3 : 2;
  return new THREE.MeshStandardMaterial({ color: tipo === 3 ? 0x3f4a2e : 0x4a4436, roughness: .95, transparent: true, opacity: tipo === 3 ? .5 : .32, alphaMap: t, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
}
function pintar(o, color){ o.traverse(n => { if (n.isMesh && n.material && /pintura_carro/.test(n.material.name)){ n.material = n.material.clone(); n.material.color.set(color); } }); }
/** Lámina de zinc ondulada (ondas de 7,6 cm) en el plano XZ. */
function zincOndulado(w, d, onda = .076, amp = .009){
  const n = Math.ceil(w / onda) * 4, g = new THREE.PlaneGeometry(w, d, n, 1); g.rotateX(-PI / 2);
  const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, Math.sin(p.getX(i) / onda * PI * 2) * amp);
  const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * w / 3, uv.getY(i) * d / 3);
  g.computeVertexNormals(); return g;
}

function postes(Mt, G, zA, zB){
  const conc = mat(Mt.concreto, 2);
  const tops = [];
  for (const z of [zA, zB]) for (let x = -26; x <= 26; x += 26 / 2){
    const xx = x + (z === zB ? 6 : 0);
    malla(new THREE.CylinderGeometry(.09, .15, 9, 14), conc, GE, xx, 4.5, z);
    malla(new THREE.BoxGeometry(1.8, .1, .1), Mt.madera, GE, xx, 8.4, z);
    for (const dx of [-.75, -.25, .25, .75]) malla(new THREE.CylinderGeometry(.03, .04, .14, 8), Mt.blanco, GE, xx + dx, 8.52, z);
    tops.push([xx, z]); obstaculo(xx - .18, xx + .18, z - .18, z + .18);
    if (z === zA){ const f = copia(G.farol); f.position.set(xx, 6.4, z); f.rotation.y = 0; poner(f, { padre: GE }); }
  }
  // cables con catenaria entre postes de la misma acera
  const mcab = new THREE.MeshStandardMaterial({ color: 0x111111, roughness: .6 });
  for (const z of [zA, zB]){ const fila = tops.filter(t => t[1] === z).sort((a, b) => a[0] - b[0]);
    for (let i = 0; i < fila.length - 1; i++) for (const [dx, y] of [[-.75, 8.58], [.25, 8.58], [.75, 8.58], [0, 7.2]]){
      const a = new THREE.Vector3(fila[i][0] + dx, y, z), b = new THREE.Vector3(fila[i + 1][0] + dx, y, z), m = a.clone().lerp(b, .5); m.y -= .45;
      const curva = new THREE.QuadraticBezierCurve3(a, m, b); const t = new THREE.Mesh(new THREE.TubeGeometry(curva, 20, .009, 4), mcab); t.castShadow = false; GE.add(t); } }
  // acometida al supermercado
  const a = new THREE.Vector3(tops[2][0] + .75, 8.58, zA), b = new THREE.Vector3(10, 5.2, .3), m = a.clone().lerp(b, .5); m.y -= .4;
  GE.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(a, m, b), 20, .012, 4), mcab));
}

/** Casa típica de barrio: bloques repellados y pintados, zócalo, ventanas con marco y verja, techo de zinc a dos aguas, canoa,
 *  tapia baja con verja al frente y jardín con plantas tropicales. Frente hacia -z (la calle). */
function casa(Mt, G, x, z, w, d, o){
  const g = new THREE.Group(); g.position.set(x, 0, z); GE.add(g); if (o.girar) g.rotation.y = PI;      // girada: frente hacia +z (casas del lado del supermercado)
  const h = o.pisos === 2 ? 5.7 : 2.9, f = o.retiro ?? 1.7;
  const pintura = mat(Mt.pared, 2.5); pintura.color = new THREE.Color(o.color); repetir(pintura, w, h);
  const zoc = new THREE.MeshStandardMaterial({ color: o.zocalo, roughness: .7 });
  const lado = mat(Mt.pared, 2.5); lado.color = new THREE.Color(o.color); repetir(lado, d, h);
  malla(new THREE.BoxGeometry(w, h, .2), pintura, g, 0, h / 2, f + .1);
  malla(new THREE.BoxGeometry(.2, h, d), lado, g, -w / 2 + .1, h / 2, f + d / 2); malla(new THREE.BoxGeometry(.2, h, d), lado, g, w / 2 - .1, h / 2, f + d / 2);
  malla(new THREE.BoxGeometry(w + .02, .55, .03), zoc, g, 0, .275, f - .012);
  malla(new THREE.PlaneGeometry(w, h), M.escena.userData.mugreCasa || (M.escena.userData.mugreCasa = mugre(1)), g, 0, h / 2, f - .03, PI, { sombra: false }).rotation.y = PI;
  if (o.pisos === 2) malla(new THREE.BoxGeometry(w + .12, .16, .14), Mt.blanco, g, 0, 2.95, f - .05);
  const verja = new THREE.MeshStandardMaterial({ color: o.verja || 0x1d1f20, roughness: .5, metalness: .5 });
  const vidrio = o.cortina ? new THREE.MeshStandardMaterial({ color: o.cortina, roughness: .22, metalness: .35 }) : Mt.vidrioCasa;
  const barras = [];
  for (const [vx, vw, vh, vy, tipo] of o.vanos){
    if (tipo === "puerta"){ const m = mat(Mt.madera, 1.2); repetir(m, vw, vh); malla(new THREE.BoxGeometry(vw, vh, .06), m, g, vx, vy + vh / 2, f - .03);
      for (const [a, b, c, dd] of [[vw + .12, .06, 0, vh / 2 + .03], [.06, vh, -vw / 2 - .03, 0], [.06, vh, vw / 2 + .03, 0]]) malla(new THREE.BoxGeometry(a, b, .08), Mt.blanco, g, vx + c, vy + vh / 2 + dd, f - .04);
      malla(new THREE.SphereGeometry(.03, 10, 8), Mt.aluminio, g, vx + vw * .36, vy + 1.0, f - .07); }
    else { malla(new THREE.BoxGeometry(vw, vh, .02), vidrio, g, vx, vy + vh / 2, f - .01);
      for (const [a, b, c, dd] of [[vw + .05, .05, 0, vh / 2], [vw + .05, .05, 0, -vh / 2], [.05, vh, -vw / 2, 0], [.05, vh, vw / 2, 0], [.035, vh, 0, 0]]) malla(new THREE.BoxGeometry(a, b, .05), Mt.aluminio, g, vx + c, vy + vh / 2 + dd, f - .035);
      malla(new THREE.BoxGeometry(vw + .16, .05, .14), zoc, g, vx, vy - .045, f - .07);
      for (let bx = -vw / 2 + .05; bx <= vw / 2 - .04; bx += .11) barras.push(T(new THREE.BoxGeometry(.014, vh + .1, .014), vx + bx, vy + vh / 2, f - .13));
      for (const yy of [vy + .05, vy + vh * .5, vy + vh - .02]) barras.push(T(new THREE.BoxGeometry(vw + .08, .03, .008), vx, yy, f - .13));
      for (const sx of [-1, 1]) barras.push(T(new THREE.BoxGeometry(.03, vh + .1, .12), vx + sx * (vw / 2 + .04), vy + vh / 2, f - .08)); }
  }
  // techo de zinc a dos aguas, con aleros, hastiales, precinta y canoa
  const pend = .24, alero = .65, ancho = w + 1.0, mitad = (d + alero * 2) / 2;
  const zincM = o.zincPintado ? (() => { const m = mat(Mt.zincPintado, 3); m.color = new THREE.Color(o.zincPintado); return m; })() : mat(Mt.zinc, 3);
  for (const s of [-1, 1]){ const t = new THREE.Mesh(zincOndulado(ancho, mitad / Math.cos(pend)), zincM); t.position.set(0, h + Math.tan(pend) * mitad / 2 + .06, f + d / 2 - s * mitad / 2); t.rotation.x = -s * pend; t.castShadow = true; t.receiveShadow = true; g.add(t); }
  const hast = new THREE.Shape([new THREE.Vector2(-d / 2, 0), new THREE.Vector2(d / 2, 0), new THREE.Vector2(0, Math.tan(pend) * d / 2)]);
  for (const s of [-1, 1]) malla(new THREE.ExtrudeGeometry(hast, { depth: .2, bevelEnabled: false }), lado, g, s > 0 ? w / 2 : -w / 2 + .2, h, f + d / 2, -PI / 2);
  malla(new THREE.BoxGeometry(ancho, .2, .03), Mt.blanco, g, 0, h - .02, f - alero + .03);
  malla(new THREE.BoxGeometry(ancho, .02, alero), Mt.blanco, g, 0, h - .1, f - alero / 2);
  const canoa = malla(new THREE.CylinderGeometry(.065, .065, ancho, 10, 1, true, 0, PI), Mt.aluminio, g, 0, h - .06, f - alero - .03); canoa.rotation.set(0, 0, -PI / 2);
  malla(new THREE.CylinderGeometry(.035, .035, h, 8), Mt.aluminio, g, w / 2 + .3, h / 2, f - alero + .05);
  // tapia baja y verja de la propiedad con portón
  const tap = new THREE.MeshStandardMaterial({ color: o.zocalo, roughness: .75 });
  malla(new THREE.BoxGeometry(w, .55, .16), tap, g, 0, .43, 0);
  const vb = []; for (let bx = -w / 2 + .06; bx <= w / 2 - .05; bx += .12) vb.push(T(new THREE.BoxGeometry(.016, 1.3, .016), bx, .7 + .65, 0));
  for (const yy of [.76, 1.35, 1.98]) vb.push(T(new THREE.BoxGeometry(w, .035, .02), 0, yy, 0));
  for (let bx = -w / 2 + .06; bx <= w / 2 - .05; bx += .12) vb.push(T(new THREE.ConeGeometry(.018, .07, 4), bx, 2.04, 0));
  for (const sx of [-w / 2, w / 2]) vb.push(T(new THREE.BoxGeometry(.25, 1.9, .25), sx, 1.1, 0));
  malla(unirGeo([...barras, ...vb]), verja, g);
  // jardín: plantas tropicales que asoman detrás de la verja
  const jard = new THREE.MeshStandardMaterial({ color: 0x3e3026, roughness: .95 }); malla(new THREE.BoxGeometry(w - .4, .1, f - .35), jard, g, 0, .2, f / 2);
  const plantas = ["anturios", "calatea", "helecho", "arbusto"];
  if (o.pachira){ const pq = copiaVarios(G.pachira, ["pachira_aquatica_01_bark_" + o.pachira, "pachira_aquatica_01_leaves_" + o.pachira]); pq.position.set(o.pachiraX ?? w / 2 - 1.2, .25, f / 2); pq.scale.setScalar(1.6); poner(pq, { padre: g }); }
  for (let i = 0; i < Math.floor(w / 1.1); i++){ const n = plantas[Math.floor(rnd() * plantas.length)], src = G[n].scene.children[Math.floor(rnd() * G[n].scene.children.length)];
    const pl = copia(G[n], src.name, true); pl.position.set(-w / 2 + .6 + i * 1.1 + (rnd() - .5) * .3, .25, f / 2 + (rnd() - .5) * .4); pl.rotation.y = rnd() * PI * 2; pl.scale.setScalar(n === "arbusto" ? 2.4 + rnd() : 1.2 + rnd() * .7); poner(pl, { padre: g }); }
  if (o.maceta) for (const k of [-1, 1]){ const mc = copia(G.maceta); mc.position.set(k * (w / 2 - .7), .25, f - .45); poner(mc, { padre: g }); }
  if (o.girar) obstaculo(x - w / 2, x + w / 2, z - d - f, z + .1); else obstaculo(x - w / 2, x + w / 2, z - .1, z + d + f);
}
const T = (geo, x, y, z) => { geo.translate(x, y, z); return geo; };
function unirGeo(lista){ const gs = lista.map(g => g.index ? g.toNonIndexed() : g); const n = gs.reduce((a, g) => a + g.attributes.position.count, 0); const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = new Float32Array(n * 2); let k = 0;
  for (const g of gs){ pos.set(g.attributes.position.array, k * 3); nor.set(g.attributes.normal.array, k * 3); if (g.attributes.uv) uv.set(g.attributes.uv.array, k * 2); k += g.attributes.position.count; }
  const r = new THREE.BufferGeometry(); r.setAttribute("position", new THREE.BufferAttribute(pos, 3)); r.setAttribute("normal", new THREE.BufferAttribute(nor, 3)); r.setAttribute("uv", new THREE.BufferAttribute(uv, 2)); return r; }

function casas(Mt, G){
  const zf = 20.4;
  const lista = [
    [-21, 8, { color: 0xe7c9a0, zocalo: 0x7a4a2e, zincPintado: 0x9b2f24, pachira: "d", vanos: [[-2.2, 1.5, 1.2, 1.0], [0, .95, 2.1, 0, "puerta"], [2.3, 1.5, 1.2, 1.0]], cortina: 0x8a7a64 }],
    [-10.5, 9.5, { color: 0xbfd8cf, zocalo: 0x2f5d50, pisos: 2, vanos: [[-2.8, 1.8, 1.2, 1.0], [-.2, .95, 2.1, 0, "puerta"], [2.6, 1.4, 1.2, 1.0], [-2.6, 1.5, 1.1, 3.9], [.6, 1.5, 1.1, 3.9], [3.0, 1.0, 1.1, 3.9]], maceta: true, retiro: 2.2 }],
    [0.5, 8.5, { color: 0xf1e2b8, zocalo: 0x8a6d2c, zincPintado: 0x2f5f8a, vanos: [[-2.6, 1.4, 1.2, 1.0], [-.5, 1.4, 1.2, 1.0], [1.9, .95, 2.1, 0, "puerta"]], verja: 0xe9e9e9, cortina: 0xa04a3a }],
    [11.5, 8.5, { color: 0xd9c3d9, zocalo: 0x5a3d5a, pachira: "c", pachiraX: -3.4, vanos: [[-2.3, 1.7, 1.25, .95], [.4, .95, 2.1, 0, "puerta"], [2.6, 1.2, 1.2, 1.0]], retiro: 1.4 }],
    [22, 8, { color: 0xe5e0d3, zocalo: 0x555555, zincPintado: 0x7c2a1d, vanos: [[-1.8, 1.5, 1.2, 1.0], [1.2, .95, 2.1, 0, "puerta"]], cortina: 0x5d6b7a }],
  ];
  for (const [x, w, o] of lista) casa(Mt, G, x, zf, w, 8, o);
  // entre casas: tapias altas de block con portón de lámina (cochera)
  const tapia = mat(Mt.pared, 2.5); tapia.color = new THREE.Color(0xcfc8b8);
  const lam = mat(Mt.zincPintado, 2); lam.color = new THREE.Color(0x3b4a3f);
  for (let i = 0; i < lista.length - 1; i++){ const a = lista[i][0] + lista[i][1] / 2, b = lista[i + 1][0] - lista[i + 1][1] / 2, w = b - a; if (w < .3) continue; const cx = (a + b) / 2;
    if (w > 2.2){ const gate = new THREE.Mesh(zincOndulado(w - .5, 2.0, .076, .008), lam); gate.rotation.x = PI / 2; gate.position.set(cx, 1.05, zf + .1); GE.add(gate);
      for (const sx of [a + .12, b - .12]) malla(new THREE.BoxGeometry(.25, 2.3, .25), tapia, GE, sx, 1.15, zf); malla(new THREE.BoxGeometry(w, .12, .12), Mt.metalNegro, GE, cx, 2.1, zf + .1); }
    else { const m = mat(tapia, 2.5); repetir(m, w, 2.3); malla(new THREE.BoxGeometry(w, 2.3, .2), m, GE, cx, 1.15, zf); }
    obstaculo(a, b, zf - .1, zf + 8); }
}
function vecinos(Mt, G){
  // casas vecinas del lado del supermercado (frente hacia la calle) y lotes enzacatados detrás
  casa(Mt, G, -22.6, 9.0, 11, 8, { girar: true, color: 0xf0d7b0, zocalo: 0x6b4c34, zincPintado: 0x8e2b22, vanos: [[-3, 1.5, 1.2, 1.0], [-.6, .95, 2.1, 0, "puerta"], [2.4, 1.6, 1.2, 1.0]], cortina: 0x7d6a55, pachira: "d", pachiraX: 3.6, retiro: 1.8 });
  casa(Mt, G, 23.2, 9.0, 11, 8, { girar: true, color: 0xcbd9e6, zocalo: 0x3b4f63, vanos: [[-3.2, 1.4, 1.2, 1.0], [-.8, 1.4, 1.2, 1.0], [2.2, .95, 2.1, 0, "puerta"]], verja: 0xe6e6e6, cortina: 0x9b5f45, retiro: 1.8 });
  { const z = mat(Mt.zacate, 2.2); for (const [x0, x1] of [[-30, L.x0 - 3.3], [L.x1 + 3.5, 30]]){ const w = x1 - x0, d = 26; const m = z.clone(); m.map = z.map.clone(); m.normalMap = z.normalMap?.clone(); repetir(m, w, d); const p = malla(new THREE.PlaneGeometry(w, d), m, GE, (x0 + x1) / 2, .01, -0.8 - d / 2); p.rotation.x = -PI / 2; p.castShadow = false; zonaPiso(x0, x1, -27, -.8, "zacate"); } }
  // tapia de bloques con verja a la izquierda y lote con vegetación a la derecha
  const tap = mat(Mt.pared, 2.5); tap.color = new THREE.Color(0xd8d2c4); repetir(tap, 22, 2.4);
  malla(new THREE.BoxGeometry(.2, 2.4, 22), tap, GE, L.x0 - 3.2, 1.2, -9);
  malla(new THREE.BoxGeometry(.2, 2.4, 22), tap, GE, L.x1 + 3.4, 1.2, -9);
  obstaculo(L.x0 - 3.4, L.x0 - 3.0, -20, 2.2); obstaculo(L.x1 + 3.3, L.x1 + 3.6, -20, 2.2);
  for (let i = 0; i < 8; i++){ const n = ["arbusto", "helecho", "calatea"][i % 3], src = G[n].scene.children[i % G[n].scene.children.length];
    const pl = copia(G[n], src.name, true); pl.position.set(L.x1 + 1.8 + (rnd() - .5) * 1.2, 0, -1 - i * 2.2); pl.scale.setScalar(1.4 + rnd()); poner(pl, { padre: GE }); }
  const cont = copiaVarios(G.basurero_metalico, ["metal_trash_can_rust", "metal_trash_can_rust_handle_left", "metal_trash_can_rust_handle_right", "metal_trash_can_rust_lid"]); cont.position.set(L.x0 - 1.8, 0, -6); cont.rotation.y = PI / 2; poner(cont, { padre: GE });
}
