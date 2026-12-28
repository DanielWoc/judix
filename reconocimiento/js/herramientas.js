// JUDIX · Reconocimiento inmersivo — herramientas del despacho (cinta métrica, cámara, linterna, plano y libreta),
// mira e interacción, y llovizna exterior. Sin flechas ni indicaciones de rumbo: el jugador explora libremente.
import { THREE, M, JUGADOR, apuntado, soltarPuntero, ES_MOVIL, glb, copia } from "./motor.js";
import { L, P, OBJ } from "./escena.js";
import { EFECTO } from "./sonido.js";

const $ = id => document.getElementById(id);
export const LIBRETA = { entradas: [], fotos: [], mediciones: [], alCambiar: null };
export const HERR = { actual: null, cinta: null, linterna: null };
const fmt = n => n.toLocaleString("es-CR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const hora = () => new Date().toLocaleTimeString("es-CR", { hour: "2-digit", minute: "2-digit" });

/** Describe un punto del sitio con términos del expediente (para mediciones y fotografías). */
export function lugarDe(p){
  const { x, z } = p;
  if (z < L.z1 && z > L.z0 && x > L.x0 && x < L.x1){
    if (Math.abs(x - 7.9) < 1.45 && z <= L.zIni + .3 && z >= L.zFin - .2) return `pasillo 7, a ${fmt(Math.max(0, L.zIni - z))} m de su entrada`;
    if (z < L.zFin && Math.abs(x - L.puerta.x) < 2.6) return "fondo del pasillo 7, junto a la puerta de la bodega";
    if (Math.hypot(x - P.bocaPasillo7.x, z - P.bocaPasillo7.z) < 1.6) return "entrada del pasillo 7";
    for (const c of L.cajas) if (Math.abs(x - c.x) < 1.5 && Math.abs(z - L.zCaja) < 1.8) return `caja ${c.n}`;
    if (Math.hypot(x - L.exhibidor.x, z - L.exhibidor.z) < 1.3) return "exhibidor de ofertas, frente al pasillo 7";
    for (let i = 0; i < L.pasillos.length; i++) if (Math.abs(x - L.pasillos[i]) < 1.2 && z < L.zIni && z > L.zFin) return `pasillo ${i + 1}`;
    return "salón de ventas";
  }
  if (z < L.z0 && x > L.bodega.x0 && x < L.bodega.x1) return "bodega";
  if (z >= 0 && z < L.alero) return "acera techada de la entrada";
  if (z >= L.alero && z < 9.2) return "parqueo";
  return "vía pública";
}

// ---------------------------------------------------------------- interfaz
export function montarInterfaz({ alAbrirLibreta } = {}){
  const hud = document.createElement("div"); hud.id = "hud"; hud.innerHTML = `
    <div id="mira"></div><div id="aviso" hidden></div><div id="subt" hidden><b></b><span></span></div>
    <div id="medida" hidden></div><div id="flash"></div><div id="rec" hidden><i></i> GRABANDO <span>00:00</span></div>
    <div id="barraH">${[["cinta", "Cinta", "1"], ["camara", "Cámara", "2"], ["linterna", "Linterna", "3"], ["mapa", "Plano", "4"], ["libreta", "Libreta", "5"]]
      .map(([k, t, n]) => `<button data-h="${k}" title="${t} (${n})"><span class="ic ic-${k}"></span><em>${t}</em><kbd>${n}</kbd></button>`).join("")}</div>
    <div id="panelMapa" class="panel" hidden><div class="tit">Plano del sitio <button class="x">×</button></div><canvas width="760" height="620"></canvas><p class="nota">Plano de referencia. Su posición se indica con el triángulo.</p></div>
    <div id="panelLibreta" class="panel" hidden><div class="tit">Libreta de la diligencia <button class="x">×</button></div><div class="cuerpo"><ol id="regLibreta"></ol><div id="fotos"></div>
      <label>Notas propias<textarea id="notas" rows="4" placeholder="Escriba aquí lo que desee recordar."></textarea></label></div></div>`;
  document.body.appendChild(hud);
  hud.querySelectorAll("#barraH button").forEach(b => b.addEventListener("click", e => { e.stopPropagation(); usar(b.dataset.h); }));
  hud.querySelectorAll(".panel .x").forEach(b => b.addEventListener("click", () => cerrarPaneles()));
  addEventListener("keydown", e => { if (e.target.closest && e.target.closest("input,textarea")) return;
    const k = { Digit1: "cinta", Digit2: "camara", Digit3: "linterna", Digit4: "mapa", KeyM: "mapa", Digit5: "libreta", KeyN: "libreta" }[e.code];
    if (k && JUGADOR.activo !== null && !M.dialogo) usar(k);
    if (e.code === "Escape") cerrarPaneles();
    if (e.code === "KeyE" && !M.dialogo) interactuar(); });
  HERR.alAbrirLibreta = alAbrirLibreta;
  M.cada.push(actualizarHUD);
}
function cerrarPaneles(){ for (const id of ["panelMapa", "panelLibreta"]) $(id).hidden = true; M.panelAbierto = false; }
function abrirPanel(id){ cerrarPaneles(); $(id).hidden = false; M.panelAbierto = true; soltarPuntero(); }
export function aviso(t, ms = 3200){ const a = $("aviso"); if (!a) return; a.textContent = t; a.hidden = false; clearTimeout(aviso.t); aviso.t = setTimeout(() => a.hidden = true, ms); }
export function subtitulo(t, quien){ const s = $("subt"); if (!s) return; if (!t){ s.hidden = true; return; } s.hidden = false; s.querySelector("b").textContent = quien ? quien.nombre + (quien.rol ? " · " + quien.rol : "") : ""; s.querySelector("span").textContent = t; }
export function anotar(tipo, texto, extra = {}){ const e = { tipo, texto, hora: hora(), ...extra }; LIBRETA.entradas.push(e); LIBRETA.alCambiar && LIBRETA.alCambiar(e); pintarLibreta(); return e; }
function pintarLibreta(){ const ol = $("regLibreta"); if (!ol) return;
  ol.innerHTML = LIBRETA.entradas.map(e => `<li class="t-${e.tipo}"><small>${e.hora}</small> ${e.texto}</li>`).join("") || "<li class='vacia'>Aún no hay anotaciones.</li>";
  $("fotos").innerHTML = LIBRETA.fotos.map((f, i) => `<figure><img src="${f.img}" alt="Fotografía ${i + 1}"><figcaption>Foto ${i + 1} · ${f.lugar} · ${f.hora}</figcaption></figure>`).join(""); }

function usar(h){
  EFECTO.clic();
  if (h === "mapa"){ if (!$("panelMapa").hidden) return cerrarPaneles(); dibujarMapa(); return abrirPanel("panelMapa"); }
  if (h === "libreta"){ if (!$("panelLibreta").hidden) return cerrarPaneles(); pintarLibreta(); HERR.alAbrirLibreta && HERR.alAbrirLibreta(); return abrirPanel("panelLibreta"); }
  if (h === "linterna") alternarLinterna();
  if (h === "camara") return fotografiar();
  if (h === "cinta"){ HERR.actual = HERR.actual === "cinta" ? null : "cinta"; reiniciarCinta();
    aviso(HERR.actual ? (ES_MOVIL ? "Cinta métrica: toque para fijar el primer punto y luego el segundo." : "Cinta métrica: haga clic para fijar el primer punto y luego el segundo.") : "Cinta guardada."); }
  document.querySelectorAll("#barraH button").forEach(b => b.classList.toggle("on", b.dataset.h === HERR.actual || (b.dataset.h === "linterna" && !!HERR.linterna?.visible)));
  if (h !== "camara") manoActual();
}
/** Clic o toque en el centro de la vista: cinta métrica o interacción con lo que se mira. */
export function clicCentro(){ if (HERR.actual === "cinta") return marcarCinta(); interactuar(); }

// ---------------------------------------------------------------- interacción con objetos
export function interactuar(){
  const a = apuntado(3.4); if (!a) return;
  const it = a.item; if (it.alUsar) it.alUsar(it, a); else if (it.texto) aviso(it.texto, 5200);
}
function actualizarHUD(){
  // en pantallas angostas (teléfono vertical) la herramienta se acerca al centro para que siga a la vista
  const k = Math.min(1, M.camara.aspect / 1.5); for (const n in MANO){ const o = MANO[n]; if (o.visible) o.position.x = POSE[n].p[0] * k; }
  for (const i of M.interactivos) if (i.cond) i.activo = i.cond();
  const a = JUGADOR.activo && !M.panelAbierto ? apuntado(3.4) : null, m = $("mira");
  if (m){ m.classList.toggle("activa", !!a); m.dataset.t = a ? (a.item.nombre || "") + (ES_MOVIL ? "" : "  [E]") : ""; }
  if (HERR.actual === "cinta" && HERR.cinta?.a && !HERR.cinta.b){ const p = puntoMedible(); if (p) tenderCinta(HERR.cinta.a, p, true); }
}

// ---------------------------------------------------------------- herramienta en la mano (modelos CC0 de Poly Haven)
const MANO = {}, POSE = { cinta_metrica: { p: [.2, -.2, -.42], r: [.3, -.9, .1], tam: .085 }, linterna: { p: [.22, -.22, -.5], r: [.1, Math.PI + .07, 0], tam: .17 }, camara_fotografica: { p: [0, -.08, -.32], r: [0, Math.PI, 0], tam: .13 } };
async function enMano(nombre, solo = true){
  if (solo) for (const k in MANO) MANO[k].visible = false;
  if (!nombre) return;
  if (!MANO[nombre]){ const g = await glb(`models/sitios/supermercado/modelos/${nombre}.glb`); if (!g) return;
    const o = copia(g, null, true), P0 = POSE[nombre], caja = new THREE.Box3().setFromObject(o), t = caja.getSize(new THREE.Vector3());
    o.scale.setScalar(P0.tam / Math.max(t.x, t.y, t.z)); o.position.set(...P0.p); o.rotation.set(...P0.r);
    o.traverse(m => { if (m.isMesh){ m.castShadow = false; m.receiveShadow = false; m.frustumCulled = false; } }); M.camara.add(o); MANO[nombre] = o; }
  MANO[nombre].visible = !solo || deseada() === nombre || nombre === "camara_fotografica";   // si cambió de herramienta mientras cargaba
}
const deseada = () => HERR.actual === "cinta" ? "cinta_metrica" : HERR.linterna?.visible ? "linterna" : null;
const manoActual = () => enMano(deseada());
export const precargarHerramientas = () => Promise.all(Object.keys(POSE).map(n => enMano(n, false).then(() => { if (MANO[n]) MANO[n].visible = false; })));

// ---------------------------------------------------------------- cinta métrica
const rayo = new THREE.Raycaster();
/** Punto bajo la mira: piso o cara de un obstáculo (góndolas, muros, cajas), calculado sin recorrer la geometría. */
function puntoMedible(){
  rayo.setFromCamera(new THREE.Vector2(0, 0), M.camara); const o = rayo.ray.origin, d = rayo.ray.direction; let mejor = Infinity, punto = null;
  if (d.y < -1e-3){ const t = -o.y / d.y; if (t > 0 && t < 30){ mejor = t; punto = o.clone().addScaledVector(d, t); } }
  const caja = new THREE.Box3(), v = new THREE.Vector3();
  for (const c of M.colisiones){ if (c.inactivo) continue; caja.min.set(c.x0, 0, c.z0); caja.max.set(c.x1, c.alto || 2.0, c.z1);
    if (rayo.ray.intersectBox(caja, v)){ const t = v.distanceTo(o); if (t < mejor){ mejor = t; punto = v.clone(); } } }
  return punto;
}
function reiniciarCinta(){ if (HERR.cinta?.linea) M.escena.remove(HERR.cinta.linea); HERR.cinta = { a: null, b: null, linea: null }; $("medida").hidden = true; }
function tenderCinta(a, b, provisional){
  const c = HERR.cinta; if (!c.linea){ const g = new THREE.BufferGeometry().setFromPoints([a, b]); c.linea = new THREE.Line(g, new THREE.LineBasicMaterial({ color: 0xffd21f, depthTest: false })); c.linea.renderOrder = 10; M.escena.add(c.linea); }
  c.linea.geometry.setFromPoints([a, b]);
  const m = $("medida"); m.hidden = false; m.textContent = fmt(a.distanceTo(b)) + " m" + (provisional ? "" : "  ✓");
}
function marcarCinta(){
  const p = puntoMedible(); if (!p){ aviso("Apunte al piso o a una superficie cercana."); return; }
  const c = HERR.cinta || (reiniciarCinta(), HERR.cinta);
  if (!c.a || c.b){ reiniciarCinta(); HERR.cinta.a = p; EFECTO.cinta(); aviso("Primer punto fijado. Fije el segundo punto."); return; }
  c.b = p; tenderCinta(c.a, c.b, false); EFECTO.cintaFin();
  const d = c.a.distanceTo(c.b), med = { distancia: d, desde: lugarDe(c.a), hasta: lugarDe(c.b), a: c.a.clone(), b: c.b.clone() };
  LIBRETA.mediciones.push(med); anotar("medicion", `Medición con cinta: ${fmt(d)} m, desde ${med.desde} hasta ${med.hasta}.`, { med });
}

// ---------------------------------------------------------------- cámara fotográfica
async function fotografiar(){
  await enMano("camara_fotografica"); MANO.camara_fotografica.visible = false;    // la cámara se levanta a la altura del ojo: no sale en la foto
  const f = $("flash"); f.classList.remove("on"); void f.offsetWidth; f.classList.add("on"); EFECTO.obturador();
  M.composer.render(0);
  const src = M.renderer.domElement, c = document.createElement("canvas"); c.width = 320; c.height = Math.round(320 * src.height / src.width);
  c.getContext("2d").drawImage(src, 0, 0, c.width, c.height);
  const a = apuntado(6), lugar = lugarDe(JUGADOR.pos), foto = { img: c.toDataURL("image/jpeg", .72), lugar, hora: hora(), objeto: a?.item?.nombre || null, pos: JUGADOR.pos.clone(), yaw: JUGADOR.yaw };
  LIBRETA.fotos.push(foto); anotar("foto", `Fotografía ${LIBRETA.fotos.length}: ${lugar}${foto.objeto ? " — " + foto.objeto : ""}.`, { foto });
  aviso(`Fotografía ${LIBRETA.fotos.length} agregada a la libreta.`);
  MANO.camara_fotografica.visible = true; setTimeout(() => manoActual(), 700);
}

// ---------------------------------------------------------------- linterna
function alternarLinterna(){
  if (!HERR.linterna){ const s = new THREE.SpotLight(0xfff1dc, 9, 22, .45, .6, 1.6); s.position.set(.12, -.12, 0); s.target.position.set(0, -.1, -3); M.camara.add(s, s.target); HERR.linterna = s; s.visible = false; }
  HERR.linterna.visible = !HERR.linterna.visible; aviso(HERR.linterna.visible ? "Linterna encendida." : "Linterna apagada.", 1600);
}

// ---------------------------------------------------------------- plano
function dibujarMapa(){
  const cv = document.querySelector("#panelMapa canvas"), x = cv.getContext("2d"), W = cv.width, H = cv.height;
  const X0 = -15, X1 = 15, Z0 = -28, Z1 = 11, k = Math.min(W / (X1 - X0), H / (Z1 - Z0)), ox = (W - (X1 - X0) * k) / 2;
  const px = v => ox + (v - X0) * k, pz = v => (v - Z0) * k;
  x.fillStyle = "#f4f1ea"; x.fillRect(0, 0, W, H);
  x.fillStyle = "#cfd2d4"; x.fillRect(px(X0), pz(L.alero + .2), (X1 - X0) * k, (9.2 - L.alero - .2) * k);      // parqueo
  x.fillStyle = "#e3ded3"; x.fillRect(px(X0), pz(0), (X1 - X0) * k, L.alero * k);                             // acera techada
  x.fillStyle = "#fff"; x.strokeStyle = "#333"; x.lineWidth = 2; x.fillRect(px(L.x0), pz(L.z0), (L.x1 - L.x0) * k, (L.z1 - L.z0) * k); x.strokeRect(px(L.x0), pz(L.z0), (L.x1 - L.x0) * k, (L.z1 - L.z0) * k);
  x.fillStyle = "#ece7dc"; const b = L.bodega; x.fillRect(px(b.x0), pz(b.z0), (b.x1 - b.x0) * k, (b.z1 - b.z0) * k); x.strokeRect(px(b.x0), pz(b.z0), (b.x1 - b.x0) * k, (b.z1 - b.z0) * k);
  x.fillStyle = "#9aa3a8"; for (const g of L.gondolas) x.fillRect(px(g - .5), pz(L.zFin), k, (L.zIni - L.zFin) * k);
  x.fillStyle = "#b9c0c4"; x.fillRect(px(-13), pz(L.zFin), .55 * k, (L.zIni - L.zFin) * k); x.fillRect(px(12.45), pz(L.zFin), .55 * k, (L.zIni - L.zFin) * k);
  x.fillStyle = "#6d6f71"; for (const c of L.cajas) x.fillRect(px(c.x - .5), pz(L.zCaja - 1.1), 1.0 * k, 2.2 * k);
  x.fillStyle = "#c98b3a"; x.fillRect(px(L.exhibidor.x - .6), pz(L.exhibidor.z - .4), 1.2 * k, .8 * k);
  x.fillStyle = "#333"; x.font = `600 ${Math.round(k * .55)}px Inter, sans-serif`; x.textAlign = "center";
  L.pasillos.forEach((p, i) => x.fillText(String(i + 1), px(p), pz(L.zIni + .9)));
  L.cajas.forEach(c => x.fillText("C" + c.n, px(c.x), pz(L.zCaja + 1.8)));
  x.fillText("BODEGA", px((b.x0 + b.x1) / 2), pz((b.z0 + b.z1) / 2 + .3)); x.fillText("ENTRADA", px(L.entrada.x), pz(1.5)); x.fillText("PARQUEO", px(0), pz(6.4));
  x.fillStyle = "#2b6cb0"; x.fillRect(px(L.puerta.x - .9), pz(L.puerta.z) - 2, 1.8 * k, 4); x.fillRect(px(L.entrada.x - .6), pz(0) - 2, 1.2 * k, 4);
  // jugador
  const J = JUGADOR, a = J.yaw; x.save(); x.translate(px(J.pos.x), pz(J.pos.z)); x.rotate(-a); x.fillStyle = "#c0262d"; x.beginPath(); x.moveTo(0, -k * .7); x.lineTo(k * .42, k * .45); x.lineTo(-k * .42, k * .45); x.closePath(); x.fill(); x.restore();
  // escala gráfica
  x.fillStyle = "#333"; x.fillRect(20, H - 24, 5 * k, 3); x.font = "12px Inter, sans-serif"; x.textAlign = "left"; x.fillText("5 m", 20, H - 30);
}

// ---------------------------------------------------------------- llovizna (solo fuera del edificio y del alero)
export function crearLlovizna(Q){
  const n = Math.round((ES_MOVIL ? 1800 : 4200) * (Q.densidad || 1)), pos = new Float32Array(n * 6), sem = new Float32Array(n * 2);
  for (let i = 0; i < n; i++){ const x = Math.random() * 40, y = Math.random() * 14, z = Math.random() * 40;
    pos.set([x, y, z, x, y, z], i * 6); sem.set([0, 1], i * 2); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(pos, 3)); g.setAttribute("extremo", new THREE.BufferAttribute(sem, 1));
  const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: { value: 0 }, cam: { value: new THREE.Vector3() } },
    vertexShader: `attribute float extremo; uniform float t; uniform vec3 cam; varying float a; varying vec3 w;
      void main(){ vec3 p = position; p.y = mod(p.y - t * 7.5, 14.0);
        p.x = cam.x + mod(p.x - cam.x + 20.0, 40.0) - 20.0; p.z = cam.z + mod(p.z - cam.z + 20.0, 40.0) - 20.0;
        p += vec3(.06, .32, .02) * extremo; w = p; a = extremo;
        gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }`,
    fragmentShader: `varying float a; varying vec3 w;
      void main(){ if (w.z < ${(L.alero + .25).toFixed(2)} && w.x > -16.6 && w.x < 16.8) discard;   // edificio, alero y lotes vecinos techados
        if (w.y < 0.0) discard; gl_FragColor = vec4(.78, .82, .86, .22 * (1.0 - a * .6)); }` });
  const l = new THREE.LineSegments(g, mat); l.frustumCulled = false; l.renderOrder = 5; M.escena.add(l);
  M.cada.push((dt, t) => { mat.uniforms.t.value = t; mat.uniforms.cam.value.copy(M.camara.position); l.visible = M.camara.position.z > -1; });
  return l;
}

// ---------------------------------------------------------------- objetos que se pueden examinar (descripción de lo perceptible)
export function registrarExaminables(registrar){
  const r = (obj, nombre, texto, extra = {}) => { if (obj) registrar(obj, { nombre, texto, ...extra }); };
  for (const s of OBJ.senales || []) r(s, "Señales plegables de piso mojado", "Dos señales plegables de «piso mojado», cerradas y apoyadas contra la pared del fondo, junto a la puerta de la bodega.");
  r(OBJ.exhibidor, "Exhibidor de ofertas", "Exhibidor de cajas de refresco sobre una tarima, en la entrada del pasillo 7. Mide cerca de 1,9 m de alto.");
  r(OBJ.camara7, "Cámara 7", "Cámara de seguridad en el cielo raso, en la entrada del pasillo 7. Tiene una etiqueta: «C-07».");
  r(OBJ.piso, "Piso del pasillo 7", "Cerámica esmaltada de acabado brillante. En este momento el piso está seco.", { cond: () => Math.abs(JUGADOR.pos.x - 7.9) < 1.6 && JUGADOR.pos.z < L.zIni + .5 && JUGADOR.pos.z > L.z0 });
  if (OBJ.puertaBodega) r(OBJ.puertaBodega.g, "Puerta de la bodega", "", { alUsar: () => { EFECTO.forcejeo(L.puerta.x, L.puerta.z); aviso("La puerta de la bodega está cerrada con llave. Por la ventanilla se ve el interior a oscuras.", 5200); } });
}
