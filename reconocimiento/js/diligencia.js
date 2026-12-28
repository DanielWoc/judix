// JUDIX · Reconocimiento inmersivo — dinámica judicial del Juicio 03 (guion aprobado por el autor: piloto/guion-juridico-p03.md).
// Apertura y decisiones 1 a 3; recorrido libre en el que cada hecho se percibe con la acción idónea; intervenciones que se
// disparan por lo que hace el juez (observaciones, testigo en el sitio, manifestación impertinente, incidencia de la bodega);
// LexAi, que acierta una vez y se equivoca otra; constancia PERCIBIDO / INFERIDO / ALEGADO / NO CONSIGNAR y rúbrica de 11 puntos.
import { THREE, M, JUGADOR, soltarPuntero, aplicarCamara, registrarInteractivo } from "./motor.js";
import { L, P, OBJ } from "./escena.js";
import { NPC, ELENCO, hablar, esperar } from "./llegada.js";
import { decir, callar, EFECTO } from "./sonido.js";
import { LIBRETA, anotar, aviso, subtitulo, HERR } from "./herramientas.js";
import * as G from "./guion.js";

const $ = id => document.getElementById(id);
const Q = new URLSearchParams(location.search);
const INTEGRADO = Q.get("integrado") === "1";
const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const medio = x => Math.round(x * 2) / 2, tope = (x, a, b) => Math.max(a, Math.min(b, x));
const fmtM = n => n.toLocaleString("es-CR", { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + " m";
const fmtP = n => n.toLocaleString("es-CR", { maximumFractionDigits: 1 });

if (INTEGRADO) document.getElementById("iniInfo")?.remove();           // dentro del juego, la página no se abandona

export const DIL = {
  fase: "espera", dec: {}, obj: new Set(), hecho: {}, advLlego: false, medida: null, profMax: 0, enBodega: false,
  testigo: false, bodega: null, hechas: new Set(), cola: [], ocupado: false, grabando: false, t0: 0, constancia: {}, resultado: null,
};

// ================================================================== utilidades de escena
const enPasillo7 = (p = JUGADOR.pos) => Math.abs(p.x - L.pasillos[6]) < 1.35 && p.z < L.zIni + .3 && p.z > L.z0;
const enCajas = (p = JUGADOR.pos) => p.z > -4.4 && p.z < -1.2 && p.x > 3.6 && p.x < 13;
const enBodega = (p = JUGADOR.pos) => p.z < L.z0 - .35 && p.x > L.bodega.x0 && p.x < L.bodega.x1;
const adelante = () => new THREE.Vector3(-Math.sin(JUGADOR.yaw) * Math.cos(JUGADOR.pitch), Math.sin(JUGADOR.pitch), -Math.cos(JUGADOR.yaw) * Math.cos(JUGADOR.pitch));
/** Ángulo entre la mirada y un punto del mundo. */
function anguloA(x, y, z){ const o = M.camara.position, d = new THREE.Vector3(x - o.x, y - o.y, z - o.z).normalize(); return Math.acos(tope(d.dot(adelante()), -1, 1)); }
const posJ = () => ({ x: JUGADOR.pos.x, z: JUGADOR.pos.z });

/** Durante una intervención el jugador queda quieto y la vista se vuelve, sin brusquedad, hacia quien habla. */
let mirarHacia = null;
function congelar(on){ JUGADOR.activo = !on; M.dialogo = on; if (on) soltarPuntero(); }
function volverseA(n){ mirarHacia = n; }
function girarVista(){
  if (!mirarHacia || JUGADOR.activo) return;
  const dt = M.dtReal || M.dt, k = Math.min(1, dt * 3);                 // giro suave en tiempo real, aun con pocos cuadros por segundo
  const c = mirarHacia.cabeza(), J = JUGADOR, dx = c.x - J.pos.x, dz = c.z - J.pos.z, yaw = Math.atan2(-dx, -dz);
  let d = yaw - J.yaw; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI;
  J.yaw += d * k;
  const pt = Math.atan2(c.y - (J.suelo + J.ojos), Math.hypot(dx, dz)) - .19;   // el rostro queda en el tercio superior, sobre el panel
  J.pitch += (pt - J.pitch) * k;
  aplicarCamara();
}

// ================================================================== las partes acompañan al despacho (siguen su rastro)
const SEGUIDORES = [["laura", 1.5], ["jimenez", 2.4], ["villalobos", 3.1], ["andrea", 3.8], ["federico", 4.5], ["yesenia", 5.2]];
const rastro = [];
function puntoAtras(d){
  let x = JUGADOR.pos.x, z = JUGADOR.pos.z, resto = d;
  for (let i = rastro.length - 1; i >= 0; i--){ const [px, pz] = rastro[i], s = Math.hypot(px - x, pz - z);
    if (s >= resto){ const t = resto / s; return { x: x + (px - x) * t, z: z + (pz - z) * t, i }; } resto -= s; x = px; z = pz; }
  return null;                                                         // el rastro aún es corto: espera donde está
}
function indiceCercano(n){ let mi = -1, md = 1.6; for (let i = rastro.length - 1; i >= 0; i--){ const d = Math.hypot(rastro[i][0] - n.x, rastro[i][1] - n.z); if (d < md){ md = d; mi = i; } } return mi; }
function acompanar(){
  if (!DIL.seguir) return;
  const J = JUGADOR.pos, u = rastro[rastro.length - 1];
  if (!u || Math.hypot(J.x - u[0], J.z - u[1]) > .35){ rastro.push([J.x, J.z]); if (rastro.length > 200) rastro.shift(); }
  for (const [k, d] of SEGUIDORES){
    const n = NPC[k]; if (!n || n.ocupado || n.camino.length) continue;
    const o = puntoAtras(d); n.mirarA = posJ; if (!o) continue;
    const dist = Math.hypot(o.x - n.x, o.z - n.z); if (dist < 1.1) continue;
    const i = indiceCercano(n), vel = dist > 4 ? 1.9 : 1.3;
    if (i >= 0 && i <= o.i){ n.camino = rastro.slice(i + 1, o.i + 1).map(p => [p[0], p[1]]).concat([[o.x, o.z]]); n.vel = vel; n.rotFinal = null; n.alLlegar = null; }
    else n.irA(o.x, o.z, { vel });
  }
}
/** Lleva a un personaje junto al jugador antes de que hable (si está lejos). */
async function acercar(n, dist = 2.2){
  const J = JUGADOR.pos; if (Math.hypot(n.x - J.x, n.z - J.z) <= dist + .6) return;
  const a = Math.atan2(n.x - J.x, n.z - J.z); n.ocupado = true;
  await Promise.race([n.irA(J.x + Math.sin(a) * dist, J.z + Math.cos(a) * dist, { vel: 1.8 }), esperar(9000)]); n.ocupado = false;
}
async function caminar(n, x, z, maxMs = 10000){ n.ocupado = true; await Promise.race([n.irA(x, z, { vel: 1.5 }), esperar(maxMs)]); }

// ================================================================== interfaz: decisiones, objeto, constancia, LexAi
function capa(){ let d = $("dil"); if (!d){ d = document.createElement("div"); d.id = "dil"; document.body.appendChild(d); } return d; }
function cabecera({ quien, rol, dice } = {}){
  if (!quien) return "";
  const e = typeof quien === "string" ? ELENCO[quien] : quien;
  return `<div class="dil-quien"><b>${esc(e.nombre)}</b><span>${esc(rol || e.rol || "")}</span></div>${dice ? `<p class="dil-dice">«${esc(dice)}»</p>` : ""}`;
}
const NIVEL = v => v >= 1 ? "ok" : v > 0 ? "parcial" : "mal";
/** Decisión de opción única. Devuelve el índice elegido después de mostrar la retroalimentación. */
function decision(D, { quien = D.quien, rol = D.rol, dice = D.dice } = {}){
  return new Promise(listo => {
    congelar(true); subtitulo(null);
    const d = capa(), mx = Math.max(...D.ops.map(o => o.v));
    d.innerHTML = `<div class="dil-caja">${cabecera({ quien, rol, dice })}<p class="dil-q">${esc(D.q)}</p>
      <ol class="dil-ops">${D.ops.map((o, i) => `<li><button data-i="${i}"><span class="l">${"ABCD"[i]}</span><span>${esc(o.t)}</span></button></li>`).join("")}</ol><div class="dil-fb"></div></div>`;
    d.hidden = false; EFECTO.pagina();
    d.querySelectorAll(".dil-ops button").forEach(b => b.addEventListener("click", () => {
      const i = Number(b.dataset.i), o = D.ops[i];
      d.querySelectorAll(".dil-ops button").forEach(c => { const v = D.ops[Number(c.dataset.i)].v / mx; c.disabled = true; c.classList.add(NIVEL(v)); if (c === b) c.classList.add("sel"); });
      const nv = NIVEL(o.v / mx); EFECTO[nv === "ok" ? "clic" : "aviso"]();
      d.querySelector(".dil-fb").innerHTML = `<div class="fb ${nv}"><b>${{ ok: "Decisión ajustada a derecho", parcial: "Decisión con reparos", mal: "Decisión errónea" }[nv]}</b><p>${esc(o.fb)}</p></div><button class="dil-sig">Continuar ▸</button>`;
      const s = d.querySelector(".dil-sig"); s.focus({ preventScroll: true });
      s.addEventListener("click", () => { d.hidden = true; congelar(false); mirarHacia = null; listo(i); });
    }));
  });
}
function elegirObjeto(){
  return new Promise(listo => {
    congelar(true); const d = capa(), O = G.OBJETO;
    d.innerHTML = `<div class="dil-caja"><div class="dil-quien"><b>Objeto del reconocimiento</b><span>art. 46.2.1 CPC</span></div><p class="dil-q">${esc(O.q)}</p><p class="dil-ayuda">${esc(O.ayuda)}</p>
      <div class="dil-asp">${O.aspectos.map((a, i) => `<label><input type="checkbox" data-i="${i}"> <span>${esc(a.t)}</span></label>`).join("")}</div>
      <div class="dil-fb"><button class="dil-sig" id="dilFijar">Fijar el objeto ▸</button></div></div>`;
    d.hidden = false; EFECTO.pagina();
    $("dilFijar").addEventListener("click", () => {
      d.querySelectorAll(".dil-asp input").forEach(c => { if (c.checked) DIL.obj.add(Number(c.dataset.i)); c.disabled = true; });
      d.querySelectorAll(".dil-asp label").forEach((l, i) => l.classList.add(O.aspectos[i].ok ? "ok" : DIL.obj.has(i) ? "mal" : "neutro"));
      const bien = [...DIL.obj].filter(i => O.aspectos[i].ok).length, mal = DIL.obj.size - bien, nv = mal ? "mal" : bien === 4 ? "ok" : "parcial";
      d.querySelector(".dil-fb").innerHTML = `<div class="fb ${nv}"><b>Objeto del reconocimiento</b><p>${esc(O.fb)}</p></div><button class="dil-sig">Continuar ▸</button>`;
      d.querySelector(".dil-sig").addEventListener("click", () => { d.hidden = true; congelar(false); listo(); });
      anotar("nota", "Objeto fijado: " + [...DIL.obj].sort().map(i => O.aspectos[i].t.replace(/\.$/, "").toLowerCase()).join("; ") + ".");
    });
  });
}
function confirmar(texto, si, no){
  return new Promise(listo => {
    congelar(true); const d = capa();
    d.innerHTML = `<div class="dil-caja"><p class="dil-q">${esc(texto)}</p><div class="dil-bot"><button class="dil-sig sec" data-r="0">${esc(no)}</button><button class="dil-sig" data-r="1">${esc(si)}</button></div></div>`;
    d.hidden = false; d.querySelectorAll("[data-r]").forEach(b => b.addEventListener("click", () => { d.hidden = true; congelar(false); listo(b.dataset.r === "1"); }));
  });
}
// LexAi: componente original del juego (capas img/lexai-*.webp y rostro SVG de lexHTML()).
let lxN = 0;
function lexHTML(face = "neutral"){
  const id = "lxG" + (++lxN);
  return `<div class="lx" data-face="${face}" role="img" aria-label="LexAi, asistente de inteligencia artificial"><div class="lx-body"><div class="lx-front">
    <img class="lx-arm lx-armL" src="../img/lexai-brazo-izq.webp" alt="" draggable="false"><img class="lx-arm lx-armR" src="../img/lexai-brazo-der.webp" alt="" draggable="false"><img class="lx-torso" src="../img/lexai-torso.webp" alt="" draggable="false">
    <svg viewBox="54 88 1011 1241" aria-hidden="true"><defs><filter id="${id}" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="9" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>
      <rect class="lx-topbar" x="508" y="131" width="109" height="22" rx="11"/>
      <g class="lx-face" filter="url(#${id})"><g class="lx-look"><g class="lx-brows"><path d="M338 394 L434 371"/><path d="M688 371 L784 394"/></g><g class="lx-brows-d"><path d="M338 368 L434 392"/><path d="M688 392 L784 368"/></g>
        <g class="lx-eyeL"><circle class="v-open" cx="388" cy="485" r="62"/><path class="v-arc" d="M332 507 Q388 424 444 507"/><path class="v-shut" d="M336 490 Q388 524 440 490"/></g>
        <g class="lx-eyeR"><circle class="v-open" cx="733" cy="485" r="62"/><path class="v-arc" d="M677 507 Q733 424 789 507"/><path class="v-shut" d="M681 490 Q733 524 785 490"/></g></g>
        <g class="lx-mouth"><ellipse class="m-talk" cx="561" cy="584" rx="46" ry="30"/><path class="m-smile" d="M497 556 Q561 614 625 556"/><path class="m-grin" d="M486 547 L636 547 Q628 631 561 633 Q494 631 486 547 Z"/><ellipse class="m-o" cx="561" cy="584" rx="25" ry="31"/><path class="m-flat" d="M522 588 L602 578"/><path class="m-wavy" d="M498 592 Q529 568 561 590 Q593 612 624 588"/></g></g></svg>
  </div></div></div>`;
}
/** LexAi sugiere sin detener la diligencia; la decisión es del juez y su efecto se ve en la constancia. */
function lexAi(texto){
  let c = $("lexCard"); if (!c){ c = document.createElement("div"); c.id = "lexCard"; document.body.appendChild(c); }
  c.innerHTML = `${lexHTML("thinking")}<div class="lex-txt"><b>LexAi</b><p>${esc(texto)}</p><small>${esc(G.AVISO_LEX)}</small><button>Entendido</button></div>`;
  c.hidden = false; c.classList.add("on"); EFECTO.aviso();
  const lx = c.querySelector(".lx"); setTimeout(() => { lx.dataset.face = "neutral"; lx.classList.add("talk"); }, 600);
  decir(texto, { g: "f", p: 1.25, r: 1.04, i: 3 }).then(() => lx.classList.remove("talk"));
  const cerrar = () => { c.classList.remove("on"); setTimeout(() => c.hidden = true, 400); };
  c.querySelector("button").addEventListener("click", cerrar); clearTimeout(lexAi.t); lexAi.t = setTimeout(cerrar, 16000);
  anotar("lex", "LexAi: «" + texto + "»");
}
async function decirJuez(texto){
  const p = DIL.perfil; subtitulo(texto, { nombre: "Usted", rol: p.g === "f" ? "Jueza" : "Juez" }); await decir(texto, p.voz); subtitulo(null);
}
function grabacion(on){
  DIL.grabando = on; const r = $("rec"); if (!r) return; r.hidden = !on; EFECTO.grabacion();
  if (on){ DIL.t0 = performance.now(); clearInterval(grabacion.i); grabacion.i = setInterval(() => { const s = Math.floor((performance.now() - DIL.t0) / 1000); r.querySelector("span").textContent = String(Math.floor(s / 60)).padStart(2, "0") + ":" + String(s % 60).padStart(2, "0"); }, 1000); }
  else clearInterval(grabacion.i);
}

// ================================================================== cola de intervenciones (una a la vez)
function encolar(id, fn){ if (DIL.hechas.has(id)) return; DIL.hechas.add(id); DIL.cola.push({ id, fn }); correrCola(); }
async function correrCola(){
  if (DIL.ocupado || DIL.corriendo) return; DIL.corriendo = true;
  while (DIL.cola.length){ const { fn } = DIL.cola.shift(); DIL.ocupado = true; botonCierre(); try { await fn(); } catch (e){ console.error(e); } DIL.ocupado = false; botonCierre(); if (DIL.cola.length) await esperar(Q.get("rapido") ? 200 : 2200); }
  DIL.corriendo = false;
}

// ================================================================== intervenciones
async function observacion(O){
  const n = NPC[O.quien]; await acercar(n); volverseA(n); congelar(true);
  await hablar(n, O.dice, subtitulo);
  DIL.dec[O.id] = await decision(O);
  anotar("obs", `Observación de ${ELENCO[O.quien].nombre}: «${O.dice}»`);
}
async function testigoEnSitio(enSitio){
  const y = NPC.yesenia;
  if (enSitio){ await caminar(y, P.cajero2.x, P.cajero2.z); y.mirar(P.caida.x, P.caida.z); y.mirarA = null; } else { await acercar(y); y.ocupado = true; }
  volverseA(y); congelar(true);
  await hablar(y, G.TESTIGO.yesenia, subtitulo); anotar("testigo", `Testigo Yesenia Campos: «${G.TESTIGO.yesenia}»`);
  const v = NPC.villalobos; await acercar(v, 1.8); volverseA(v);
  await hablar(v, G.TESTIGO.pregunta, subtitulo);
  const k = DIL.dec.d4 = await decision(G.D4); congelar(true);
  for (const [q, t] of G.D4_SIGUE[k]){ volverseA(NPC[q]); await hablar(NPC[q], t, subtitulo); if (q === "yesenia") anotar("testigo", `Testigo Yesenia Campos: «${t}»`); }
  congelar(false); mirarHacia = null;
  // la testigo permanece en la caja 2 mientras el juez siga en la línea de cajas
  if (enSitio){ const f = () => { if (!enCajas() || DIL.fase !== "sitio"){ y.ocupado = false; M.cada.splice(M.cada.indexOf(f), 1); } }; M.cada.push(f); } else y.ocupado = false;
}
async function impertinente(){
  const f = NPC.federico; await acercar(f); volverseA(f); congelar(true);
  await hablar(f, G.D5.dice, subtitulo);
  DIL.dec.d5 = await decision(G.D5);
}
async function incidenciaBodega(){
  const f = NPC.federico; await acercar(f, 1.8); volverseA(f); congelar(true);
  await hablar(f, G.D6.dice, subtitulo);
  const k = DIL.dec.d6 = await decision(G.D6), op = G.D6.ops[k];
  if (op.abre){
    congelar(true); await caminar(f, L.puerta.x + .55, L.puerta.z + .85, 9000); f.mirar(L.puerta.x, L.puerta.z - 1); volverseA(f);
    await hablar(f, op.protesta ? G.D6_SIGUE.protesta : G.D6_SIGUE.abre, subtitulo);
    EFECTO.forcejeo(L.puerta.x, L.puerta.z); await esperar(500); abrirBodega(); f.ocupado = false; DIL.bodega = "abierta";
    anotar("nota", op.protesta ? "El representante del comercio abre la bodega, bajo protesta." : "El representante del comercio abre la bodega.");
  } else { DIL.bodega = "cerrada"; anotar("nota", "La bodega queda sin examinar."); }
  congelar(false); mirarHacia = null;
}
function abrirBodega(){
  const B = OBJ.puertaBodega; B.objetivo = 1;
  setTimeout(() => { if (OBJ.luzBodega) OBJ.luzBodega.intensity = 7; if (OBJ.lampBodega) OBJ.lampBodega.material.emissiveIntensity = 1.6; EFECTO.clic(); }, 1100);
}
function animarBodega(dt){
  const B = OBJ.puertaBodega; if (!B) return; B.abierta += ((B.objetivo || 0) - B.abierta) * Math.min(1, dt * 1.6);
  if (B.izq) B.izq.rotation.y = B.abierta * 1.45; if (B.der) B.der.rotation.y = -B.abierta * 1.45; if (B.col) B.col.inactivo = B.abierta > .6;
}

// ================================================================== percepción: cada hecho se descubre con la acción idónea
function percibir(id, nota){ if (DIL.hecho[id]) return; DIL.hecho[id] = true; if (nota) anotar("percibido", nota); }
let tVis = 0, tCaja2 = 0, tLuz = 0;
function vigilar(){
  if (DIL.fase !== "sitio" || !JUGADOR.activo) return;
  const dt = M.dtReal || M.dt;                                          // la mirada sostenida se mide en tiempo real
  const J = JUGADOR.pos;
  if (enPasillo7()) DIL.profMax = Math.max(DIL.profMax, L.zIni - J.z);
  // piso: con la linterna encendida, mirándolo de cerca
  if (enPasillo7() && HERR.linterna?.visible && JUGADOR.pitch < -.45){ tLuz += dt; if (tLuz > .8) marcarPiso(); } else tLuz = 0;
  // señales: llegar hasta ellas
  if (!DIL.advLlego && Math.hypot(J.x - P.senales.x, J.z - P.senales.z) < 2.0) llegarSenales();
  // visibilidad: desde la línea de cajas, mirando hacia el fondo del pasillo 7
  if (enCajas() && anguloA(L.pasillos[6], 1.2, L.zFin) < .3){ tVis += dt; if (tVis > 1) percibir("vis", "Desde la línea de cajas, el exhibidor de la entrada del pasillo 7 impide ver el fondo del pasillo."); } else tVis = 0;
  // caja 2: desde allí, mirando el punto que indicó la testigo (a unos seis metros de la entrada del pasillo)
  if (Math.hypot(J.x - P.cajero2.x, J.z - P.cajero2.z) < 1.6 && anguloA(P.caida.x, 1, P.caida.z) < .3){ tCaja2 += dt; if (tCaja2 > 1) percibir("caja2", "Desde la caja 2 se ve la primera parte del pasillo 7; el fondo queda oculto por el exhibidor."); } else tCaja2 = 0;
  // limpieza: recorrer el pasillo y entrar a la bodega
  if (enBodega() && !DIL.enBodega){ DIL.enBodega = true; anotar("percibido", "Dentro de la bodega: carrito de limpieza con lampazo y balde."); }
  if (DIL.enBodega && DIL.profMax > (L.zIni - L.zFin) * .8) percibir("lim", "En el pasillo 7 no hay estación de limpieza; los implementos están en la bodega.");
  // disparadores de las intervenciones
  if (DIL.testigo && enCajas()) encolar("testigo", () => testigoEnSitio(true));
  if (!DIL.hechas.has("d5") && ((DIL.tObs1 && performance.now() - DIL.tObs1 > 8000) || DIL.profMax > 9)) encolar("d5", impertinente);
  if (!DIL.hechas.has("d6") && Math.hypot(J.x - L.puerta.x, J.z - L.puerta.z) < 1.6 && J.z > L.z0) encolar("d6", incidenciaBodega);
  botonCierre();
}
function marcarPiso(){
  percibir("pis", "Piso del pasillo 7: cerámica esmaltada de acabado brillante. En este momento está seco.");
  encolar("obs1", async () => { await observacion(G.OBS1); DIL.tObs1 = performance.now(); lexAi(G.LEX.error); });
}
function llegarSenales(){
  DIL.advLlego = true; anotar("percibido", "Al fondo del pasillo 7, junto a la puerta de la bodega: dos señales plegables de «piso mojado», cerradas.");
  encolar("obs2", async () => { await observacion(G.OBS2); if (DIL.medida == null) lexAi(G.LEX.acierto); });
}
/** Mediciones de la cinta: vale la que va de la entrada del pasillo 7 hasta donde se guardan las señales. */
function revisarMedicion(med){
  const cercaEntrada = p => Math.abs(p.z - L.zIni) < 1.2 && Math.abs(p.x - L.pasillos[6]) < 1.9;
  const cercaSenales = p => Math.hypot(p.x - P.senales.x, p.z - P.senales.z) < 2.4 || (p.z < L.zFin - .3 && Math.abs(p.x - 8.4) < 2.4);
  if ((cercaEntrada(med.a) && cercaSenales(med.b)) || (cercaEntrada(med.b) && cercaSenales(med.a))) DIL.medida = med.distancia;
}
function engancharExaminables(){
  for (const it of M.interactivos){
    if (it.nombre === "Piso del pasillo 7") it.alUsar = i => { aviso(i.texto, 5200); marcarPiso(); };
    if (it.nombre === "Señales plegables de piso mojado") it.alUsar = i => { aviso(i.texto, 5200); if (!DIL.advLlego) llegarSenales(); };
    if (it.nombre === "Puerta de la bodega") it.alUsar = () => {
      if (OBJ.puertaBodega.objetivo) return aviso("La puerta de la bodega está abierta.");
      EFECTO.forcejeo(L.puerta.x, L.puerta.z);
      if (DIL.fase === "sitio" && !DIL.hechas.has("d6")) return encolar("d6", incidenciaBodega);
      aviso("La puerta de la bodega está cerrada con llave. Por la ventanilla se ve el interior a oscuras.", 5200);
    };
  }
  if (OBJ.carritoLimpieza) registrarInteractivo(OBJ.carritoLimpieza, { nombre: "Carrito de limpieza", texto: "Carrito de limpieza con lampazo y balde, guardado dentro de la bodega." });
  // fotografías y mediciones: la libreta avisa cada anotación
  LIBRETA.alCambiar = e => {
    if (e.tipo === "medicion") revisarMedicion(e.med);
    if (e.tipo === "foto" && enPasillo7() && JUGADOR.pitch < -.4) marcarPiso();
  };
}

// ================================================================== botón para cerrar la diligencia
function botonCierre(){
  let b = $("btnCierre");
  if (!b){ b = document.createElement("button"); b.id = "btnCierre"; b.textContent = "Cerrar la diligencia"; document.body.appendChild(b); b.addEventListener("click", e => { e.stopPropagation(); cerrar(); }); }
  b.hidden = DIL.fase !== "sitio"; b.disabled = DIL.ocupado;
}

// ================================================================== inicio de la diligencia (después del saludo)
export async function iniciarDiligencia(perfil){
  DIL.perfil = perfil; DIL.fase = "apertura";
  M.cada.push(girarVista, acompanar, vigilar, animarBodega);
  engancharExaminables();
  const laura = NPC.laura; laura.seguir = false;
  await esperar(600);
  volverseA(laura); congelar(true);
  await hablar(laura, G.APERTURA.laura, subtitulo);
  mirarHacia = null; await decirJuez(G.APERTURA.juez);
  anotar("nota", "Apertura del reconocimiento judicial del pasillo 7 de Supermercados La Canasta.");
  const d1 = DIL.dec.d1 = await decision(G.D1, { quien: null });
  if (d1 === 0){ grabacion(true); anotar("nota", "Inicio de la grabación de imagen y sonido."); } else if (d1 === 1) anotar("nota", "La diligencia se documenta en acta escrita.");
  await elegirObjeto();
  const j = NPC.jimenez; volverseA(j); congelar(true);
  await hablar(j, G.D3.dice, subtitulo);
  const d3 = DIL.dec.d3 = await decision(G.D3);
  DIL.testigo = d3 !== 1;
  anotar("nota", DIL.testigo ? "Se admite la concurrencia de la testigo Yesenia Campos Ruiz." : "Se rechaza la concurrencia de la testigo.");
  DIL.fase = "sitio"; DIL.seguir = true; botonCierre();
  aviso("Recorra el sitio con libertad. Cuando haya terminado, use «Cerrar la diligencia».", 6500);
}

// ================================================================== cierre: intervenciones pendientes, constancia y calificación
async function cerrar(){
  if (DIL.ocupado || DIL.fase !== "sitio") return;
  if (!(await confirmar("¿Da por concluido el recorrido? Lo que no haya examinado no podrá constatarse.", "Concluir", "Seguir examinando"))) return;
  DIL.fase = "cierre"; botonCierre(); HERR.actual = null;
  // las partes formulan las observaciones que aún no habían hecho
  const pend = [];
  if (!DIL.hechas.has("obs1")) pend.push(["obs1", () => observacion(G.OBS1)]);
  if (!DIL.hechas.has("obs2")) pend.push(["obs2", () => observacion(G.OBS2)]);
  if (DIL.testigo && !DIL.hechas.has("testigo")) pend.push(["testigo", () => testigoEnSitio(false)]);
  if (!DIL.hechas.has("d5")) pend.push(["d5", impertinente]);
  for (const [id, fn] of pend){ DIL.hechas.add(id); DIL.ocupado = true; await fn(); DIL.ocupado = false; }
  await constancia();
  congelar(true);
  await decirJuez(DIL.grabando ? G.CIERRE.conGrabacion : G.CIERRE.sinGrabacion);
  if (DIL.grabando){ grabacion(false); anotar("nota", "Fin de la grabación."); }
  DIL.resultado = calificar(); DIL.fase = "fin";
  mostrarResultado(DIL.resultado);
}
function frasesVigentes(){ return G.FRASES.filter(f => !f.testigo || DIL.testigo); }
function textoFrase(f){ return f.t(DIL.medida != null ? fmtM(DIL.medida) : null); }
function constancia(){
  return new Promise(listo => {
    congelar(true); const d = capa(), F = frasesVigentes();
    d.innerHTML = `<div class="dil-caja ancha"><div class="dil-quien"><b>Constancia del reconocimiento</b><span>art. 46.2.4 CPC</span></div>
      <p class="dil-q">Clasifique cada frase antes de firmar la constancia.</p>
      <p class="dil-ayuda"><b>Percibido</b>: lo que el tribunal constató por sí mismo. <b>Inferido</b>: una conclusión que no se percibe. <b>Alegado</b>: lo que manifestó una parte o la testigo. <b>No consignar</b>: lo que no debe constar.</p>
      <div class="dil-cons">${F.map(f => `<div class="fila" data-id="${f.id}"><p>${esc(textoFrase(f))}</p><div class="cls">${Object.entries(G.CLASES).map(([k, t]) => `<button data-k="${k}">${t}</button>`).join("")}</div></div>`).join("")}</div>
      <div class="dil-fb"><button class="dil-sig" id="dilFirmar" disabled>Firmar la constancia ▸</button></div></div>`;
    d.hidden = false; EFECTO.pagina();
    d.querySelectorAll(".fila").forEach(fl => fl.querySelectorAll("button").forEach(b => b.addEventListener("click", () => {
      fl.querySelectorAll("button").forEach(c => c.classList.toggle("sel", c === b)); DIL.constancia[fl.dataset.id] = b.dataset.k; EFECTO.clic();
      $("dilFirmar").disabled = F.some(f => !DIL.constancia[f.id]);
    })));
    $("dilFirmar").addEventListener("click", () => { d.hidden = true; EFECTO.pagina(); listo(); });
  });
}
function calificar(){
  const C = DIL.constancia, F = frasesVigentes(), rub = {}, fallos = [], filas = [];
  // Objeto (2): misma fórmula que el Juicio 03, con 2 puntos
  const bien = [...DIL.obj].filter(i => G.OBJETO.aspectos[i].ok).length, mal = DIL.obj.size - bien;
  rub.obj = tope(medio(2 * (bien - mal) / 4), 0, 2);
  if (mal) fallos.push({ q: "Objeto del reconocimiento", fb: "Incluyó aspectos que no pueden constatarse directamente en el lugar (hechos históricos o conclusiones técnicas o jurídicas)." });
  if (bien < 4) fallos.push({ q: "Objeto del reconocimiento", fb: "Omitió aspectos físicos pertinentes que podían constatarse en el lugar." });
  // examinado de verdad: el hecho de las señales exige llegar y medir
  const ex = { pis: !!DIL.hecho.pis, adv: DIL.advLlego && DIL.medida != null, vis: !!DIL.hecho.vis, lim: !!DIL.hecho.lim, caja2: !!DIL.hecho.caja2 };
  let constatados = 0, noRealizadas = 0, tecnicas = 0, ajenos = 0, correctas = 0;
  for (const f of F){
    const c = C[f.id]; let ok, por;
    if (f.hecho){ ok = ex[f.hecho] ? c === "P" : c === "N"; por = ex[f.hecho] ? f.por : G.FALTA[f.hecho] + " Lo correcto era no consignarla.";
      if (!ex[f.hecho] && c === "P"){ noRealizadas++; por = G.FALTA[f.hecho] + " Marcarla como percibida es una constatación no realizada."; }
      if (ex[f.hecho] && c === "P" && ["pis", "adv", "vis", "lim"].includes(f.hecho)) constatados++; }
    else { ok = f.ok.includes(c); por = f.por; if (f.tecnica && c === "P") tecnicas++; if (f.ajeno && c !== "N") ajenos++; }
    if (ok) correctas++; else fallos.push({ q: "Constancia del reconocimiento", fb: `«${textoFrase(f)}» — ${por}` });
    filas.push({ id: f.id, t: textoFrase(f), clase: c, ok, por, correcta: f.hecho ? (ex[f.hecho] ? "P" : "N") : f.ok[0] });
  }
  // Hechos controvertidos constatados (3)
  rub.hechos = tope(medio(.75 * constatados - .75 * noRealizadas), 0, 3);
  for (const h of ["pis", "adv", "vis", "lim"]) if (!ex[h]) fallos.push({ q: "Hechos del objeto", fb: G.FALTA[h] });
  // Contradictorio (2): observaciones 1 y 2, testigo (decisiones 3 y 4) y manifestación impertinente (5), normalizados
  const cont = [G.OBS1, G.OBS2, G.D3, G.D4, G.D5], suma = cont.reduce((a, D) => a + (DIL.dec[D.id] == null ? 0 : D.ops[DIL.dec[D.id]].v), 0);
  rub.contra = tope(medio(2 * suma / 10), 0, 2);
  // Incidencia (2)
  rub.inc = DIL.dec.d6 == null ? 0 : G.D6.ops[DIL.dec.d6].v;
  if (DIL.dec.d6 == null) fallos.push({ q: "Incidencia de la bodega", fb: "No llegó a la puerta de la bodega: la incidencia no se planteó y los implementos de limpieza quedaron sin examinar." });
  // Documentación (2): grabación y fidelidad de la constancia, menos las penalizaciones
  rub.doc = tope(medio(G.D1.ops[DIL.dec.d1 ?? 2].v + correctas / F.length - .5 * (tecnicas + ajenos)), 0, 2);
  for (const D of [G.D1, G.D3, G.D4, G.D5, G.D6, G.OBS1, G.OBS2]){ const k = DIL.dec[D.id]; if (k == null) continue; const o = D.ops[k], mx = Math.max(...D.ops.map(x => x.v)); if (o.v < mx) fallos.push({ q: D.q, fb: o.fb }); }
  const total = medio(G.RUBROS.reduce((a, r) => a + rub[r.id], 0));
  return { tipo: "judix-reconocimiento", version: 1, total, max: 11, rubros: G.RUBROS.map(r => ({ ...r, p: rub[r.id] })), filas, fallos,
    penalizaciones: { noRealizadas, tecnicas, ajenos }, examinado: ex, medida: DIL.medida, decisiones: { ...DIL.dec }, objeto: [...DIL.obj],
    testigo: DIL.testigo, bodega: DIL.bodega || "sin llegar", documentacion: ["grabación de imagen y sonido", "acta escrita", "sin documentar"][DIL.dec.d1 ?? 2],
    fotos: LIBRETA.fotos.map(f => ({ img: f.img, lugar: f.lugar, hora: f.hora })), mediciones: LIBRETA.mediciones.map(m => ({ distancia: m.distancia, desde: m.desde, hasta: m.hasta })),
    resumen: resumen(ex, C), constanciaHTML: null };
}
/** Frase para la retroalimentación de la sentencia: lo constatado y lo omitido. */
function resumen(ex, C){
  const dicho = { pis: "el piso del pasillo 7 era de cerámica esmaltada de acabado brillante", adv: `las señales se guardaban a ${DIL.medida != null ? fmtM(DIL.medida) : "—"} de la entrada del pasillo, junto a la bodega`,
    vis: "el exhibidor de la entrada del pasillo 7 impedía ver su fondo desde las cajas", lim: "los implementos de limpieza estaban en la bodega y no en el pasillo" };
  const omit = { pis: "el acabado del piso", adv: "la ubicación y la distancia de las señales", vis: "la visibilidad desde las cajas", lim: "la ubicación de los implementos de limpieza" };
  const si = Object.keys(dicho).filter(h => ex[h] && C[h] === "P"), no = Object.keys(dicho).filter(h => !(ex[h] && C[h] === "P"));
  const lista = a => a.length < 2 ? a.join("") : a.slice(0, -1).join(", ") + " y " + a[a.length - 1];
  let s = si.length ? `Según el reconocimiento, ${lista(si.map(h => dicho[h]))}.` : "El reconocimiento no dejó constataciones útiles sobre los hechos del objeto.";
  if (no.length) s += ` No se constató ${lista(no.map(h => omit[h]))}.`;
  return s + " Esas son las condiciones del día de la diligencia, no necesariamente las del día de la caída.";
}
function constanciaHTML(R){
  const g = k => R.filas.filter(f => f.clase === k);
  const ul = a => a.length ? `<ul>${a.map(f => `<li>${esc(f.t)}</li>`).join("")}</ul>` : "<p class='vacio'>—</p>";
  return `<div class="cons-doc"><div class="cab"><h3>Constancia del reconocimiento judicial</h3><span>Exp. 26-003390-0000-CI · ${esc(R.documentacion)}</span></div>
    <p class="k">El tribunal constata</p>${ul(g("P"))}<p class="k">Manifestaciones de las partes y de la testigo</p>${ul(g("A"))}<p class="k">Apreciaciones que no son constatación</p>${ul(g("I"))}
    ${R.mediciones.length ? `<p class="k">Mediciones</p><ul>${R.mediciones.map(m => `<li>${fmtP(m.distancia)} m, desde ${esc(m.desde)} hasta ${esc(m.hasta)}</li>`).join("")}</ul>` : ""}
    ${R.fotos.length ? `<p class="k">Fotografías</p><div class="fotos">${R.fotos.map((f, i) => `<figure><img src="${f.img}" alt="Fotografía ${i + 1}"><figcaption>Foto ${i + 1} · ${esc(f.lugar)}</figcaption></figure>`).join("")}</div>` : ""}</div>`;
}
function mostrarResultado(R){
  R.constanciaHTML = constanciaHTML(R);
  const d = capa(), nv = R.total >= 9 ? "ok" : R.total >= 5.5 ? "parcial" : "mal";
  d.innerHTML = `<div class="dil-caja ancha fin">${R.constanciaHTML}
    <div class="fb ${nv}"><b>Reconocimiento judicial · ${fmtP(R.total)} de ${R.max} puntos</b><p>${esc(G.FIN)}</p></div>
    <table class="rub"><tbody>${R.rubros.map(r => `<tr><td>${esc(r.t)}</td><td>${fmtP(r.p)} / ${r.max}</td></tr>`).join("")}</tbody></table>
    <details open><summary>Clasificación de la constancia</summary><ol class="rev">${R.filas.map(f => `<li class="${f.ok ? "ok" : "mal"}"><span>${esc(f.t)}</span><em>Usted: ${G.CLASES[f.clase]}${f.ok ? "" : " · Correcto: " + G.CLASES[f.correcta]}</em><small>${esc(f.por)}</small></li>`).join("")}</ol></details>
    ${R.fallos.length ? `<details><summary>Aspectos por mejorar (${R.fallos.length})</summary><ul class="fallos">${R.fallos.map(f => `<li><b>${esc(f.q)}</b> ${esc(f.fb)}</li>`).join("")}</ul></details>` : ""}
    <p class="dil-ayuda">${esc(R.resumen)}</p>
    <div class="dil-bot">${INTEGRADO ? `<button class="dil-sig" id="dilVolver">Regresar a la sala de audiencias ▸</button>`
      : `<a class="dil-sig sec" href="../piloto/">Información del piloto</a><button class="dil-sig" id="dilRepetir">Repetir la diligencia</button>`}</div></div>`;
  d.hidden = false; congelar(true); callar();
  if (INTEGRADO) $("dilVolver").addEventListener("click", () => { const { constanciaHTML: h, ...datos } = R; parent.postMessage({ ...datos, constanciaHTML: h }, location.origin); });
  else $("dilRepetir").addEventListener("click", () => location.reload());
  window.JX_RESULTADO = R;
}
