// JUDIX · Reconocimiento inmersivo — llegada del despacho en vehículo, reparto en el sitio y saludo.
// El vehículo es neutro (sin rótulos ni distintivos institucionales). Circula por el carril derecho
// (del lado del supermercado, hacia -x), entra al parqueo y se estaciona frente a la entrada.
import { THREE, M, JUGADOR, obstaculo } from "./motor.js";
import { L, P, OBJ } from "./escena.js";
import { Personaje, prepararNavegacion } from "./personajes.js";
import { SON, motor, EFECTO, decir } from "./sonido.js";

/** Perfil del jugador guardado por el juego principal («judix2-perfil»); ?perfil= lo sustituye para pruebas. */
export function perfilJugador(){
  const q = new URLSearchParams(location.search).get("perfil");
  let p = null; try { p = JSON.parse(localStorage.getItem("judix2-perfil")); } catch (e){}
  const tipo = q || (p && p.tipo) || "juez";
  const T = { juez: { trato: "señor juez", g: "m", voz: { g: "m", p: .8, r: .92, i: 1 } }, jueza: { trato: "señora jueza", g: "f", voz: { g: "f", p: 1, r: .97, i: 0 } },
    tecnico: { trato: "señor juez", g: "m", voz: { g: "m", p: 1.1, r: 1.05, i: 2 } }, tecnica: { trato: "señora jueza", g: "f", voz: { g: "f", p: 1.2, r: 1.05, i: 2 } } };
  return { tipo, nombre: (p && p.nombre) || "", ...(T[tipo] || T.juez) };
}

// Reparto del Juicio 03 (mismos modelos y géneros de voz que el juego: elenco de p03).
export const ELENCO = {
  laura:    { archivo: "laura", mujer: true, nombre: "Laura Méndez", rol: "Técnica judicial", voz: { g: "f", p: 1.12, r: 1.0, i: 1 } },
  jimenez:  { archivo: "mora", mujer: true, nombre: "Licda. Raquel Jiménez", rol: "Abogada de la consumidora", voz: { g: "f", p: 1.05, r: 1.04, i: 0 } },
  villalobos:{ archivo: "vega", mujer: false, nombre: "Lic. Óscar Villalobos", rol: "Abogado del comercio", voz: { g: "m", p: .95, r: 1.02, i: 2 } },
  andrea:   { archivo: "a_andrea", mujer: true, nombre: "Andrea Céspedes Mora", rol: "Consumidora actora", voz: { g: "f", p: 1.08, r: 1.0, i: 1 } },
  federico: { archivo: "a_repcomercio", mujer: false, nombre: "Federico Arias Soto", rol: "Representante legal del comercio", voz: { g: "m", p: .9, r: .98, i: 1 } },
  yesenia:  { archivo: "a_empleada", mujer: true, nombre: "Yesenia Campos Ruiz", rol: "Testigo · empleada del supermercado", voz: { g: "f", p: 1.12, r: 1.02, i: 2 } },
};
export const NPC = {};
/** Crea y carga los personajes; quedan esperando bajo el alero, junto a la entrada. */
export async function prepararReparto(){
  prepararNavegacion();
  const espera = { jimenez: [-9.9, 1.55, .5], villalobos: [-7.0, 1.35, -.4], andrea: [-10.7, 1.05, .3], federico: [-7.9, 1.95, -.2], yesenia: [-6.3, 1.1, -.6] };
  const lista = Object.entries(ELENCO).map(([k, e]) => { const p = new Personaje({ archivo: e.archivo, mujer: e.mujer, nombre: e.nombre }); p.clave = k; p.voz = e.voz; p.rol = e.rol; NPC[k] = p;
    if (espera[k]) p.colocar(espera[k][0], espera[k][1], espera[k][2]); else { p.colocar(-30, -30); p.visible = false; } return p.cargar(); });
  await Promise.all(lista);
  // en el grupo de espera conversan entre sí: cada uno mira a su vecino y alguno gesticula
  NPC.jimenez.mirarA = () => NPC.andrea; NPC.andrea.mirarA = () => NPC.jimenez; NPC.villalobos.mirarA = () => NPC.federico; NPC.federico.mirarA = () => NPC.villalobos; NPC.yesenia.mirarA = () => NPC.federico;
  NPC.jimenez.hablando = true; NPC.villalobos.hablando = true;
}

// ---------------------------------------------------------------- vehículo
const RUTA = new THREE.CatmullRomCurve3([[36, 13.1], [14, 13.1], [2.5, 13.0], [-2.2, 12.4], [-5.0, 10.6], [-6.0, 8.3], [-6.0, 5.6]].map(([x, z]) => new THREE.Vector3(x, 0, z)), false, "centripetal", .5);
const LARGO = RUTA.getLength();
function velocidad(s){ const f = s / LARGO; return f < .55 ? 8.5 : f < .78 ? 8.5 - (f - .55) / .23 * 5.6 : f < .93 ? 2.9 - (f - .78) / .15 * 1.6 : Math.max(.35, 1.3 * (1 - (f - .93) / .07)); }
function ponerCarro(s){
  const u = Math.min(1, s / LARGO), p = RUTA.getPointAt(u), t = RUTA.getTangentAt(u), car = OBJ.sedan;
  car.position.set(p.x, 0, p.z); car.rotation.y = Math.atan2(-t.z, t.x);
}

/** Cinemática de llegada. Devuelve una promesa que se cumple cuando el jugador queda de pie junto al carro. */
export function llegada({ saltar = false, alSubtitulo = () => {} } = {}){
  return new Promise(async listo => {
    const car = OBJ.sedan, ruedas = OBJ.ruedas.filter(Boolean);
    car.traverse(o => { if (o.isMesh && /vidrio_carro/.test(o.material?.name || "")){ o.material = o.material.clone(); o.material.opacity = .97; o.material.color.set(0x070a0c); } });  // vidrios polarizados
    const terminar = () => {
      ponerCarro(LARGO); obstaculo(-6.95, -5.05, 3.25, 7.95);
      const cam = M.camara; JUGADOR.pos.set(-4.6, 0, 5.0); JUGADOR.yaw = Math.atan2(-(L.entrada.x - -4.6), -(0 - 5.0)); JUGADOR.pitch = -.02; JUGADOR.activo = true;
      listo();
    };
    if (saltar){ terminar(); return; }
    JUGADOR.activo = false;
    const mot = motor(); let s = 0, t = 0, toma = 0;
    const cam = M.camara, objetivo = new THREE.Vector3();
    const tomas = [
      { hasta: .5, pos: new THREE.Vector3(-3.5, 1.45, 19.6) },                 // acera de enfrente: el carro se acerca bajo la llovizna
      { hasta: 1.01, pos: new THREE.Vector3(-12.4, 1.7, 2.25) },              // bajo el alero, junto a la entrada: el carro entra y se estaciona
    ];
    alSubtitulo("Supermercados La Canasta · pasillo 7 · reconocimiento judicial");
    let antes = performance.now();
    const paso = () => {                       // tiempo real: la cinemática dura lo mismo aunque el equipo dibuje pocos cuadros
      const ahora = performance.now(), dt = Math.min(.25, (ahora - antes) / 1000); antes = ahora; t += dt; const v = velocidad(s); s = Math.min(LARGO, s + v * dt); ponerCarro(s);
      for (const r of ruedas) r.rotation.z -= v * dt / .33;
      if (mot){ mot.lugar(car.position.x, .5, car.position.z); mot.rpm(Math.min(1, v / 9)); }
      const f = s / LARGO; while (toma < tomas.length - 1 && f > tomas[toma].hasta) toma++;
      const T = tomas[toma]; cam.position.copy(T.pos); objetivo.set(car.position.x, 1.0, car.position.z);
      if (toma === 0) cam.position.x = Math.max(-3.5, Math.min(8, car.position.x * .35));
      cam.lookAt(objetivo);
      if (s >= LARGO - .02){ M.cada.splice(M.cada.indexOf(paso), 1); mot && mot.apagar();
        setTimeout(() => { EFECTO.puertaCarro(car.position.x + 1, car.position.z); }, 500);
        setTimeout(() => { EFECTO.puertaCarro(car.position.x - 1, car.position.z + .8); }, 900);
        setTimeout(() => { fundido(() => { terminar(); }); }, 1100); }
    };
    M.cada.push(paso);
  });
}
/** Fundido a negro breve para cortar entre la toma exterior y la vista en primera persona. */
export function fundido(enMedio){
  const d = document.getElementById("fundido"); if (!d){ enMedio(); return; }
  d.classList.add("on"); setTimeout(() => { enMedio(); setTimeout(() => d.classList.remove("on"), 120); }, 520);
}

// ---------------------------------------------------------------- saludo (no forma parte del guion jurídico)
export async function saludo(perfil, subt){
  const laura = NPC.laura; laura.visible = true; laura.colocar(-7.4, 6.6, 0); laura.irA(-5.6, 3.0, { vel: 1.1 });
  laura.mirarA = () => ({ x: JUGADOR.pos.x, z: JUGADOR.pos.z });
  await esperar(1400);
  await hablar(laura, `Buenos días, ${perfil.trato}. Las partes ya llegaron; nos esperan en la entrada.`, subt);
  // Laura acompaña al jugador: se mantiene a su lado, un paso atrás
  laura.seguir = true;
  M.cada.push(dt => { if (!laura.seguir || laura.camino.length) return; const J = JUGADOR.pos, d = Math.hypot(J.x - laura.x, J.z - laura.z);
    if (d > 2.6){ const a = Math.atan2(laura.x - J.x, laura.z - J.z); laura.irA(J.x + Math.sin(a) * 1.4, J.z + Math.cos(a) * 1.4, { vel: d > 5 ? 1.9 : 1.25 }); } });
  // al acercarse al grupo, se vuelven hacia el despacho y saludan
  await new Promise(r => { const f = () => { if (Math.hypot(JUGADOR.pos.x - P.reunion.x, JUGADOR.pos.z - P.reunion.z) < 3.4){ M.cada.splice(M.cada.indexOf(f), 1); r(); } }; M.cada.push(f); });
  for (const k of ["jimenez", "villalobos", "andrea", "federico", "yesenia"]){ const n = NPC[k]; n.hablando = false; n.mirarA = () => ({ x: JUGADOR.pos.x, z: JUGADOR.pos.z }); }
  await hablar(NPC.federico, "Buenos días. Federico Arias, representante legal de Supermercados La Canasta.", subt);
  await hablar(NPC.jimenez, "Buenos días. Raquel Jiménez, por la parte actora; la acompaña la señora Andrea Céspedes.", subt);
  await hablar(NPC.villalobos, "Buenos días. Óscar Villalobos, por el comercio.", subt);
}
export const esperar = ms => new Promise(r => setTimeout(r, ms));
export async function hablar(p, texto, subt){
  subt && subt(texto, ELENCO[p.clave]);
  p.hablando = true; await decir(texto, { ...p.voz, desde: p }); p.hablando = false;
  subt && subt(null);
}
