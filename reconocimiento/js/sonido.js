// JUDIX · Reconocimiento inmersivo — sonido espacial sintetizado con Web Audio (sin archivos de audio externos).
// Pasos según el tipo de piso, llovizna (calle) y lluvia sobre el techo de zinc (interior), zumbido de la tienda,
// carros que pasan, motor del vehículo, puertas y herramientas. Las voces usan la síntesis del navegador con
// volumen según la distancia a quien habla.
import { THREE, M } from "./motor.js";

export const SON = { ctx: null, maestro: null, activo: false, dentro: false, lluvia: 1 };
let ruidoB = null, rosaB = null;
const R = () => SON.ctx;

export function iniciarSonido(){
  if (SON.ctx) { SON.ctx.state === "suspended" && SON.ctx.resume(); return; }
  const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
  const ctx = SON.ctx = new C(); SON.maestro = ctx.createGain(); SON.maestro.gain.value = .9;
  const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 3; SON.maestro.connect(comp).connect(ctx.destination);
  // ruido blanco y rosa (2 s, en bucle)
  const n = ctx.sampleRate * 2; ruidoB = ctx.createBuffer(1, n, ctx.sampleRate); rosaB = ctx.createBuffer(1, n, ctx.sampleRate);
  const w = ruidoB.getChannelData(0), p = rosaB.getChannelData(0); let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
  for (let i = 0; i < n; i++){ const x = Math.random() * 2 - 1; w[i] = x;
    b0 = .99886 * b0 + x * .0555179; b1 = .99332 * b1 + x * .0750759; b2 = .969 * b2 + x * .153852; b3 = .8665 * b3 + x * .3104856; b4 = .55 * b4 + x * .5329522; b5 = -.7616 * b5 - x * .016898;
    p[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + x * .5362) * .11; b6 = x * .115926; }
  ambiente(); SON.activo = true;
  M.cada.push(actualizar);
}
const fuente = (buf = ruidoB, loop = true) => { const s = R().createBufferSource(); s.buffer = buf; s.loop = loop; return s; };
const filtro = (tipo, f, q = .7) => { const x = R().createBiquadFilter(); x.type = tipo; x.frequency.value = f; x.Q.value = q; return x; };
const ganancia = v => { const g = R().createGain(); g.gain.value = v; return g; };
/** Nodo posicional (HRTF) en el punto dado. */
export function panner(x = 0, y = 1, z = 0, ref = 2, max = 60){ const p = R().createPanner(); p.panningModel = "HRTF"; p.distanceModel = "inverse"; p.refDistance = ref; p.maxDistance = max; p.rolloffFactor = 1.1;
  p.positionX.value = x; p.positionY.value = y; p.positionZ.value = z; p.connect(SON.maestro); return p; }

// ---------------------------------------------------------------- ambiente: llovizna, techo de zinc, zumbido, calle
const AMB = {};
function ambiente(){
  const ctx = R();
  // llovizna exterior: ruido rosa filtrado + gotas al azar
  const ll = fuente(rosaB); const hp = filtro("highpass", 900), lp = filtro("lowpass", 7000); AMB.lluviaExt = ganancia(0);
  ll.connect(hp).connect(lp).connect(AMB.lluviaExt).connect(SON.maestro); ll.start();
  // lluvia sobre el zinc, oída desde dentro: más grave y amortiguada
  const lz = fuente(rosaB); const lpz = filtro("lowpass", 520), bpz = filtro("peaking", 260, 1); bpz.gain.value = 5; AMB.lluviaInt = ganancia(0);
  lz.connect(lpz).connect(bpz).connect(AMB.lluviaInt).connect(SON.maestro); lz.start();
  // zumbido de balastros (120 Hz) y aire acondicionado
  const o1 = ctx.createOscillator(); o1.frequency.value = 120; const o2 = ctx.createOscillator(); o2.frequency.value = 240; AMB.zumbido = ganancia(0);
  const g1 = ganancia(.5), g2 = ganancia(.18); o1.connect(g1).connect(AMB.zumbido); o2.connect(g2).connect(AMB.zumbido); o1.start(); o2.start();
  const aire = fuente(rosaB); const lpa = filtro("lowpass", 340); const ga = ganancia(1.4); aire.connect(lpa).connect(ga).connect(AMB.zumbido); aire.start();
  AMB.zumbido.connect(SON.maestro);
  AMB.proximoCarro = 6 + Math.random() * 10; AMB.proximaGota = 0;
}
function actualizar(dt){
  if (!SON.activo) return;
  const ctx = R(), t = ctx.currentTime, cam = M.camara, L = ctx.listener;
  // oyente = cámara
  const f = new THREE.Vector3(0, 0, -1).applyQuaternion(cam.quaternion), u = new THREE.Vector3(0, 1, 0).applyQuaternion(cam.quaternion);
  if (L.positionX){ L.positionX.value = cam.position.x; L.positionY.value = cam.position.y; L.positionZ.value = cam.position.z; L.forwardX.value = f.x; L.forwardY.value = f.y; L.forwardZ.value = f.z; L.upX.value = u.x; L.upY.value = u.y; L.upZ.value = u.z; }
  else { L.setPosition(cam.position.x, cam.position.y, cam.position.z); L.setOrientation(f.x, f.y, f.z, u.x, u.y, u.z); }
  const dentro = cam.position.z < -.1, techado = cam.position.z < 2.6;           // bajo techo o bajo el alero
  const objetivo = { ext: dentro ? .015 : techado ? .07 : .13, int: dentro ? .05 : 0, zum: dentro ? .012 : 0 };
  AMB.lluviaExt.gain.setTargetAtTime(objetivo.ext * SON.lluvia, t, .4); AMB.lluviaInt.gain.setTargetAtTime(objetivo.int * SON.lluvia, t, .4); AMB.zumbido.gain.setTargetAtTime(objetivo.zum, t, .5);
  // un carro pasa por la calle cada cierto tiempo
  AMB.proximoCarro -= dt; if (AMB.proximoCarro <= 0){ AMB.proximoCarro = 18 + Math.random() * 25; if (!SON.sinCarros) carroPasa(); }
  // goteo de la canoa y del alero
  AMB.proximaGota -= dt; if (AMB.proximaGota <= 0 && !dentro){ AMB.proximaGota = .25 + Math.random() * .9; gota(-12 + Math.random() * 24, 2.7, 2.6 + Math.random() * .2); }
}
function gota(x, y, z){ const ctx = R(), t = ctx.currentTime, o = ctx.createOscillator(), g = ganancia(0), p = panner(x, y, z, 1, 14);
  o.frequency.setValueAtTime(1400 + Math.random() * 1200, t); o.frequency.exponentialRampToValueAtTime(500, t + .05);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.05, t + .003); g.gain.exponentialRampToValueAtTime(.0001, t + .07); o.connect(g).connect(p); o.start(t); o.stop(t + .08); }
function carroPasa(){
  const ctx = R(), t = ctx.currentTime, dir = Math.random() < .5 ? 1 : -1, dur = 7, p = panner(-45 * dir, .6, 14.8 + (dir > 0 ? -1.6 : 1.6), 4, 80);
  const s = fuente(rosaB), bp = filtro("bandpass", 380, .8), g = ganancia(0), o = ctx.createOscillator(), go = ganancia(.06), lo = filtro("lowpass", 180);
  o.type = "sawtooth"; o.frequency.value = 42; o.connect(lo).connect(go).connect(g);
  s.connect(bp).connect(g).connect(p); s.start(t); o.start(t);
  // llantas sobre asfalto mojado: siseo
  const sh = fuente(ruidoB), hp = filtro("highpass", 2600), gs = ganancia(.35); sh.connect(hp).connect(gs).connect(g); sh.start(t);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.55, t + dur * .5); g.gain.linearRampToValueAtTime(0, t + dur);
  p.positionX.setValueAtTime(-45 * dir, t); p.positionX.linearRampToValueAtTime(45 * dir, t + dur);
  bp.frequency.setValueAtTime(300, t); bp.frequency.linearRampToValueAtTime(520, t + dur * .5); bp.frequency.linearRampToValueAtTime(260, t + dur);
  for (const n of [s, o, sh]) n.stop(t + dur + .1);
}

// ---------------------------------------------------------------- pasos según el piso
const PISOS = {
  ceramica:  { tipo: "highpass", f: 1500, q: .9, dur: .055, vol: .3, clic: 2600 },
  alfombra:  { tipo: "lowpass", f: 420, q: .6, dur: .09, vol: .28 },
  concreto:  { tipo: "bandpass", f: 900, q: .8, dur: .07, vol: .32, clic: 1300 },
  bodega:    { tipo: "bandpass", f: 700, q: .8, dur: .08, vol: .34, clic: 1100, eco: true },
  acera:     { tipo: "bandpass", f: 1100, q: .8, dur: .08, vol: .3, chapoteo: .12 },
  asfalto:   { tipo: "bandpass", f: 1300, q: .7, dur: .1, vol: .26, chapoteo: .25 },
  zacate:    { tipo: "highpass", f: 2200, q: .5, dur: .16, vol: .16 },
};
PISOS.concreto_interior = PISOS.bodega;
export function paso(tipo, v = 1.4){
  if (!SON.activo) return; const P = PISOS[tipo] || PISOS.concreto, ctx = R(), t = ctx.currentTime + Math.random() * .01, vol = P.vol * Math.min(1.3, .7 + v * .25) * (.85 + Math.random() * .3);
  const s = fuente(ruidoB, false), fl = filtro(P.tipo, P.f * (.9 + Math.random() * .2), P.q), g = ganancia(0);
  s.connect(fl).connect(g).connect(SON.maestro);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .006); g.gain.exponentialRampToValueAtTime(.0008, t + P.dur);
  s.start(t, Math.random() * 1.5); s.stop(t + P.dur + .02);
  if (P.clic){ const o = ctx.createOscillator(), go = ganancia(0); o.frequency.value = P.clic * (.9 + Math.random() * .2); o.connect(go).connect(SON.maestro);
    go.gain.setValueAtTime(0, t); go.gain.linearRampToValueAtTime(vol * .18, t + .002); go.gain.exponentialRampToValueAtTime(.0005, t + .025); o.start(t); o.stop(t + .03); }
  if (P.chapoteo){ const c = fuente(ruidoB, false), hp = filtro("bandpass", 3200, 1.2), gc = ganancia(0); c.connect(hp).connect(gc).connect(SON.maestro);
    gc.gain.setValueAtTime(0, t + .01); gc.gain.linearRampToValueAtTime(P.chapoteo * vol, t + .03); gc.gain.exponentialRampToValueAtTime(.0005, t + .2); c.start(t, Math.random()); c.stop(t + .22); }
  if (P.eco){ const d = ctx.createDelay(); d.delayTime.value = .09; const gd = ganancia(.25); g.connect(d).connect(gd).connect(SON.maestro); }
}

// ---------------------------------------------------------------- motor del vehículo (posicional, controlable)
export function motor(){
  if (!SON.activo) return null;
  const ctx = R(), p = panner(0, .5, 0, 2, 60), g = ganancia(0);
  const o = ctx.createOscillator(); o.type = "sawtooth"; const o2 = ctx.createOscillator(); o2.type = "square";
  const lp = filtro("lowpass", 260, 1.5), ru = fuente(rosaB), lpr = filtro("lowpass", 500), gr = ganancia(.5);
  o.connect(lp); o2.connect(ganancia(.25)).connect(lp); lp.connect(g); ru.connect(lpr).connect(gr).connect(g); g.connect(p);
  o.start(); o2.start(); ru.start();
  const api = { p, rpm(v){ const t = ctx.currentTime; o.frequency.setTargetAtTime(28 + v * 55, t, .15); o2.frequency.setTargetAtTime(14 + v * 27, t, .15); lp.frequency.setTargetAtTime(220 + v * 600, t, .2); },
    volumen(v){ g.gain.setTargetAtTime(v, ctx.currentTime, .2); },
    lugar(x, y, z){ p.positionX.value = x; p.positionY.value = y; p.positionZ.value = z; },
    apagar(){ const t = ctx.currentTime; g.gain.setTargetAtTime(0, t, .25); for (const n of [o, o2, ru]) n.stop(t + 1.5); } };
  api.rpm(.15); api.volumen(.45); return api;
}

// ---------------------------------------------------------------- efectos breves
function rafaga({ x, y = 1.2, z, f = 800, tipo = "bandpass", q = 1, dur = .2, vol = .4, desde = null, hasta = null, buf = ruidoB }){
  const ctx = R(), t = ctx.currentTime, s = fuente(buf, false), fl = filtro(tipo, desde || f, q), g = ganancia(0), dest = x != null ? panner(x, y, z, 1.5, 30) : SON.maestro;
  s.connect(fl).connect(g).connect(dest); if (hasta) fl.frequency.exponentialRampToValueAtTime(hasta, t + dur);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + Math.min(.02, dur * .2)); g.gain.exponentialRampToValueAtTime(.0005, t + dur); s.start(t, Math.random()); s.stop(t + dur + .05);
}
function tono(f, dur, vol, { tipo = "sine", x = null, y = 1.2, z = 0, hasta = null, retraso = 0 } = {}){
  const ctx = R(), t = ctx.currentTime + retraso, o = ctx.createOscillator(), g = ganancia(0), dest = x != null ? panner(x, y, z, 1.5, 30) : SON.maestro;
  o.type = tipo; o.frequency.setValueAtTime(f, t); if (hasta) o.frequency.exponentialRampToValueAtTime(hasta, t + dur);
  o.connect(g).connect(dest); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .005); g.gain.exponentialRampToValueAtTime(.0005, t + dur); o.start(t); o.stop(t + dur + .02);
}
export const EFECTO = {
  puertaAuto(x, z){ if (!SON.activo) return; rafaga({ x, y: 2.2, z, desde: 400, hasta: 1200, dur: .9, vol: .25, buf: rosaB }); tono(310, .9, .02, { x, y: 2.4, z, tipo: "triangle" }); },
  puertaCarro(x, z){ if (!SON.activo) return; rafaga({ x, y: 1, z, f: 160, tipo: "lowpass", dur: .25, vol: .9, buf: rosaB }); tono(90, .2, .3, { x, y: 1, z }); },
  forcejeo(x, z){ if (!SON.activo) return; for (let i = 0; i < 3; i++){ setTimeout(() => { rafaga({ x, y: 1, z, f: 1800, q: 4, dur: .12, vol: .35 }); tono(220 + Math.random() * 60, .18, .08, { x, y: 1, z, tipo: "square" }); }, i * 170); } },
  cinta(){ if (!SON.activo) return; for (let i = 0; i < 9; i++) tono(2400 + Math.random() * 400, .012, .08, { tipo: "square", retraso: i * .028 }); },
  cintaFin(){ if (!SON.activo) return; tono(1600, .04, .12, { tipo: "square" }); tono(900, .05, .1, { tipo: "square", retraso: .04 }); },
  obturador(){ if (!SON.activo) return; rafaga({ f: 3200, dur: .05, vol: .35 }); setTimeout(() => rafaga({ f: 2400, dur: .07, vol: .3 }), 90); },
  clic(){ if (!SON.activo) return; tono(1800, .03, .12, { tipo: "square" }); },
  pagina(){ if (!SON.activo) return; rafaga({ f: 5000, tipo: "highpass", dur: .25, vol: .12, desde: 3000, hasta: 7000 }); },
  aviso(){ if (!SON.activo) return; tono(880, .18, .07); tono(1320, .25, .06, { retraso: .12 }); },
  grabacion(){ if (!SON.activo) return; tono(1000, .12, .08); tono(1000, .12, .08, { retraso: .2 }); },
};

// ---------------------------------------------------------------- voces (síntesis del navegador, volumen por distancia)
const VOZ = { sup: "speechSynthesis" in window, voces: [] };
const cargar = () => { try { VOZ.voces = speechSynthesis.getVoices().filter(v => /^es/i.test(v.lang)); } catch (e){} };
if (VOZ.sup){ cargar(); try { speechSynthesis.addEventListener("voiceschanged", cargar); } catch (e){} }
const FEM = /(paulina|m[oó]nica|helena|laura|sabina|elvira|marisol|esperanza|soledad|luc[ií]a|elena|carmen|paloma|francisca|ximena|camila|valentina|dalia|renata|isabela|ang[eé]lica|hilda|abril|beatriz|nora|female|mujer|google espa)/i;
const MAS = /(jorge|diego|juan|pablo|ra[uú]l|[aá]lvaro|carlos|enrique|andr[eé]s|gonzalo|jos[eé]|alonso|arnau|gerardo|tom[aá]s|federico|lorenzo|dario|rodrigo|antonio|alberto|manuel|eduardo|jaime|sergio|male\b|hombre)/i;
function vozPara(g, i = 0){ const vs = VOZ.voces; if (!vs.length) return null;
  const pref = l => /es[-_]CR/i.test(l) ? 0 : /es[-_](MX|US|419|CO|PA|GT|AR|CL|PE)/i.test(l) ? 1 : /es[-_]ES/i.test(l) ? 2 : 3;
  let c = vs.filter(v => g === "f" ? (FEM.test(v.name) && !MAS.test(v.name)) : MAS.test(v.name)); if (!c.length) c = vs.slice();
  c.sort((a, b) => pref(a.lang) - pref(b.lang)); return c[i % Math.min(c.length, 3)]; }
export const paraVoz = t => t.replace(/₡\s?([\d.]+)/g, (_, n) => Number(n.replace(/\./g, "")).toLocaleString("es-CR") + " colones")
  .replace(/Licda\./g, "licenciada").replace(/Lic\./g, "licenciado").replace(/[«»]/g, "").replace(/arts?\.\s?/g, m => m.startsWith("arts") ? "artículos " : "artículo ")
  .replace(/LexAi/g, "Léxai").replace(/\bCPC\b/g, "Código Procesal Civil").replace(/(\d),(\d)/g, "$1 coma $2");
/** Dice un texto con la voz del perfil (g: "m" | "f", p: tono, r: velocidad, i: variante). Si se da `desde` (Personaje), el volumen depende de la distancia. */
const RAPIDO = new URLSearchParams(location.search).get("rapido") === "1";
export function decir(texto, { g = "m", p = 1, r = 1, i = 0, desde = null, alIniciar, alTerminar } = {}){
  return new Promise(ok => {
    const fin = () => { alTerminar && alTerminar(); ok(); };
    if (!VOZ.sup || SON.mudo){ const ms = Math.min(9000, 900 + texto.length * 55) * (RAPIDO ? .08 : 1); alIniciar && alIniciar(); setTimeout(fin, ms); return; }
    try { speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(paraVoz(texto)), v = vozPara(g, i); if (v){ u.voice = v; u.lang = v.lang; } else u.lang = "es-CR";
      u.pitch = p; u.rate = r;
      if (desde){ const d = desde.cabeza().distanceTo(M.camara.position); u.volume = Math.max(.15, Math.min(1, 2.2 / Math.max(1, d))); }
      let hecho = false; const una = () => { if (!hecho){ hecho = true; fin(); } };
      u.onstart = () => alIniciar && alIniciar(); u.onend = una; u.onerror = una;
      speechSynthesis.speak(u); setTimeout(una, 4000 + texto.length * 110);     // respaldo si el navegador no avisa el final
    } catch (e){ fin(); }
  });
}
export const callar = () => { try { VOZ.sup && speechSynthesis.cancel(); } catch (e){} };
