// JUDIX · Reconocimiento judicial inmersivo — piloto del Juicio 03 (Supermercados La Canasta, pasillo 7).
// Flujo: carga → pantalla de inicio (calidad, sonido) → llegada en vehículo → saludo → recorrido libre con herramientas.
// La dinámica jurídica (apertura, constataciones, observaciones, constancia y calificación) se monta sobre este
// recorrido según el guion que apruebe el autor (piloto/guion-juridico-p03.md).
import { THREE, M, crearRender, bucle, controles, JUGADOR, PROGRESO, CALIDADES, exposicion, registrarInteractivo, ES_MOVIL, soltarPuntero } from "./motor.js";
import { construir, L, P, OBJ } from "./escena.js";
import { animarPersonajes } from "./personajes.js";
import { iniciarSonido, paso, EFECTO, SON, callar } from "./sonido.js";
import { montarInterfaz, clicCentro, crearLlovizna, registrarExaminables, subtitulo, aviso, anotar, precargarHerramientas } from "./herramientas.js";
import { prepararReparto, llegada, saludo, perfilJugador, NPC, fundido } from "./llegada.js";

const $ = id => document.getElementById(id);
const Q = new URLSearchParams(location.search);
export const ESTADO = { listo: false, fase: "carga", perfil: perfilJugador() };

async function iniciar(){
  crearRender($("escena"));
  PROGRESO.alCambiar = f => { $("barra").style.width = Math.round(f * 100) + "%"; $("cargaPct").textContent = Math.round(f * 100) + " %"; };
  const R = await construir(M.Q);
  await prepararReparto();
  M.cada.push(animarPuertas, animarPersonajes);
  crearLlovizna(M.Q);
  exposicion(1);
  registrarExaminables((malla, item) => registrarInteractivo(malla, item));
  for (const k in NPC) registrarInteractivo(NPC[k].root, { nombre: NPC[k].nombre + " · " + NPC[k].rol, texto: NPC[k].rol + "." });
  ESTADO.listo = true; ESTADO.R = R;
  window.JX = { M, L, P, OBJ, JUGADOR, THREE, ESTADO, NPC };
  $("carga").hidden = true;
  if (Q.get("prueba") === "1"){ M.camara.position.set(...(Q.get("pos") || "-4,1.65,6").split(",").map(Number)); window.JX_LISTO = true; return; }
  montarInterfaz({}); await precargarHerramientas();
  controles(M.renderer.domElement, { alClicCentro: clicCentro });
  JUGADOR.alPaso = (tipo, v) => paso(tipo, v);
  bucle();
  prepararXR();
  if (Q.get("fps") === "1") medidorFps();
  mostrarInicio();
  window.JX_LISTO = true;
}

// ---------------------------------------------------------------- pantalla de inicio
function mostrarInicio(){
  const d = $("inicio"); d.hidden = false;
  const sel = d.querySelector("#selCalidad"); sel.value = M.calidad;
  sel.addEventListener("change", () => { try { localStorage.setItem("judix.calidad3d", sel.value); } catch (e){} const u = new URL(location.href); u.searchParams.set("calidad", sel.value); location.replace(u); });
  d.querySelector("#btnEntrar").addEventListener("click", () => comenzar(false));
  d.querySelector("#btnSaltar").addEventListener("click", () => comenzar(true));
  // vista previa detrás de la pantalla de inicio: la fachada bajo la llovizna
  M.camara.position.set(-2, 1.6, 17); M.camara.lookAt(-4, 2.6, 0);
}
async function comenzar(saltar){
  $("inicio").hidden = true;
  SON.mudo = !$("chkSonido").checked; if (!SON.mudo) iniciarSonido();
  ESTADO.fase = "llegada";
  await llegada({ saltar, alSubtitulo: t => cartel(t) });
  ESTADO.fase = "recorrido";
  $("hud").classList.add("visible");
  aviso(ES_MOVIL ? "Mueva con la palanca (izquierda) y mire deslizando a la derecha. Toque para examinar." : "Haga clic para controlar la vista. W A S D para caminar, ratón para mirar, E para examinar. Teclas 1 a 5: herramientas.", 7000);
  saludo(ESTADO.perfil, subtitulo).then(() => { ESTADO.fase = "sitio"; pendienteGuion(); });
}
function cartel(t){ const c = $("cartel"); c.textContent = t; c.classList.add("on"); setTimeout(() => c.classList.remove("on"), 4200); }
/** Mientras el autor no apruebe el guion jurídico, el piloto ofrece el recorrido libre con herramientas. */
function pendienteGuion(){
  anotar("nota", "Llegada al sitio: Supermercados La Canasta, pasillo 7. Están presentes las partes y sus abogados.");
  const p = $("pendiente"); p.hidden = false; setTimeout(() => p.classList.add("on"), 50);
}

/** Medidor de rendimiento (?fps=1): cuadros por segundo, resolución interna y calidad. */
function medidorFps(){
  const d = document.createElement("div"); d.id = "fps"; document.body.appendChild(d);
  setInterval(() => { const r = M.renderer.info.render; d.textContent = `${Math.round(M.fps || 0)} fps · ${M.renderer.getPixelRatio().toFixed(2)}x · ${M.calidad} · ${Math.round(r.triangles / 1000)} k triángulos · ${r.calls} llamadas`; }, 500);
}

// ---------------------------------------------------------------- puertas automáticas
function animarPuertas(dt){
  const pa = OBJ.puertaAuto; if (!pa) return;
  const c = M.camara.position, cerca = Math.abs(c.x - L.entrada.x) < 1.6 && Math.abs(c.z - .1) < 2.6
    || Object.values(NPC).some(n => n.visible && Math.abs(n.x - L.entrada.x) < 1.4 && Math.abs(n.z - .1) < 1.8);
  const antes = pa.abierta > .02;
  pa.abierta += ((cerca ? 1 : 0) - pa.abierta) * Math.min(1, dt * 3.2);
  if (!antes && cerca) EFECTO.puertaAuto(L.entrada.x, .1);
  pa.izq.position.x = pa.x0 - pa.abierta * 1.2; pa.der.position.x = pa.x1 + pa.abierta * 1.2;
  pa.col.inactivo = pa.abierta > .6;
}

// ---------------------------------------------------------------- WebXR (opcional)
async function prepararXR(){
  if (!navigator.xr || !(await navigator.xr.isSessionSupported("immersive-vr").catch(() => false))) return;
  const b = $("btnXR"); b.hidden = false;
  b.addEventListener("click", async () => {
    const r = M.renderer; r.xr.enabled = true; r.xr.setReferenceSpaceType("local-floor");
    const s = await navigator.xr.requestSession("immersive-vr", { optionalFeatures: ["local-floor"] }); await r.xr.setSession(s);
    const base = new THREE.Group(); M.escena.add(base); base.add(M.camara); M.xr = { base };
    s.addEventListener("end", () => { M.escena.add(M.camara); M.xr = null; r.xr.enabled = false; });
  });
  // en realidad virtual: palanca izquierda para caminar, derecha para girar
  M.cada.push(dt => { if (!M.xr) return; const s = M.renderer.xr.getSession(); if (!s) return;
    for (const f of s.inputSources){ const g = f.gamepad; if (!g || g.axes.length < 4) continue; const ax = g.axes[2], ay = g.axes[3];
      if (f.handedness === "left"){ const yaw = new THREE.Euler().setFromQuaternion(M.camara.quaternion, "YXZ").y; JUGADOR.pos.x += (ax * Math.cos(yaw) + ay * Math.sin(yaw)) * 1.4 * dt; JUGADOR.pos.z += (-ax * Math.sin(yaw) + ay * Math.cos(yaw)) * 1.4 * dt; }
      else M.xr.base.rotation.y -= ax * 1.6 * dt; }
    M.xr.base.position.set(JUGADOR.pos.x, 0, JUGADOR.pos.z); });
}

iniciar().catch(e => { console.error(e); $("cargaTxt").textContent = "No se pudo cargar el escenario: " + e.message; });
