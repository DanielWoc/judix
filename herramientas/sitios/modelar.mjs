// Modela en GLB los objetos del supermercado que no existen con licencia CC0:
// góndola, productos con marcas ficticias, caja de cobro, exhibidor, carrito de limpieza, señales plegadas,
// puertas, carrito de compras y un sedán sin distintivos. Además genera rótulos y afiches como texturas.
// Uso: node modelar.mjs <carpeta de salida (models/sitios/supermercado)>
import fs from "node:fs";
import path from "node:path";
import { THREE, Modelo, T, unir, caja, cil, tubo, barra, torno, prisma, rectRed, recipiente, cajaAtlas, almohada, svgPNG, rasterWebp, ruidoPNG } from "./kit.mjs";
import * as E from "./etiquetas.mjs";

const DEST = process.argv[2]; if (!DEST) { console.error("Uso: node modelar.mjs <salida>"); process.exit(1); }
const MOD = path.join(DEST, "modelos"), TEX = path.join(DEST, "texturas");
fs.mkdirSync(MOD, { recursive: true }); fs.mkdirSync(TEX, { recursive: true });
const PI = Math.PI;
const tam = f => (fs.statSync(f).size / 1024).toFixed(0) + " KB";
const listo = async (m, nombre, tex = 1024) => { const f = path.join(MOD, nombre + ".glb"); await m.guardar(f, tex); console.log(nombre.padEnd(24), tam(f)); };

// =====================================================================================
// PRODUCTOS (un solo GLB con un nodo por producto; base en y = 0, frente hacia +z)
// =====================================================================================
async function productos(){
  const m = new Modelo("productos");
  E.sembrar(11);
  const env = async (clave, o, w = 1024, h = 512) => svgPNG(E.envolvente(o), w, h);
  const plastico = (n, c) => m.material(n, { color: c, rough: .35 });
  const tapaAzul = plastico("tapa_azul", 0x1d5fbf), tapaRoja = plastico("tapa_roja", 0xc8102e), tapaVerde = plastico("tapa_verde", 0x2e9b45), tapaBlanca = plastico("tapa_blanca", 0xf2f2f2), tapaNaranja = plastico("tapa_naranja", 0xf07d00), tapaDorada = plastico("tapa_dorada", 0xc9a227);
  const pet = m.material("pet_agua", { color: 0xd6ecf7, rough: .06, alfa: .42, mezcla: true });

  // --- jugos en caja de cartón (1 L) ---
  const secJ = rectRed(.064, .064, .007, 3);
  const jugos = { naranja: ["#ff9f1c", "#e85d04", "Naranja"], mango: ["#ffbf00", "#f77f00", "Mango"], manzana: ["#9bd35a", "#3a7d16", "Manzana"], frutas: ["#b5179e", "#560bad", "Frutas mixtas"] };
  for (const [k, [c1, c2, sabor]] of Object.entries(jugos)){
    const tex = await env(k, { W: 512, H: 512, frente: 128, fondo: [c1, c2], franja: "#ffffff33", marca: "Naranjal", linea: "Jugo de " + sabor.toLowerCase(), detalle: "Sin preservantes", contenido: "1 L", fig: k === "frutas" ? "frutas" : k, tapa: "#f4f1ea", margenSup: 14 }, 512, 512);
    const mat = m.material("jugo_" + k, { mapa: tex, rough: .42 });
    m.nodo("jugo_" + k, [[prisma(secJ, .236), mat], [T(cil(.0135, .0135, .016, 14), [0, .244, .014]), tapaVerde]]);
  }
  // --- agua 600 ml (PET translúcido, etiqueta y tapa) ---
  const perfilAgua = [[0, 0], [.024, 0], [.031, .004], [.032, .012], [.032, .135], [.029, .155], [.02, .178], [.0135, .192], [.0125, .2]];
  {
    const tex = await env("agua", { W: 1024, H: 256, frente: 256, fondo: ["#e0f2fe", "#38bdf8"], marca: "Montecielo", marcaColor: "#075985", linea: "Agua purificada", contenido: "600 ml", fig: "agua", oscuro: true }, 1024, 256);
    const etq = m.material("agua_etiqueta", { mapa: tex, rough: .3 });
    m.nodo("agua_600", [[torno(perfilAgua, 14), pet], [T(cil(.0328, .0328, .055, 14, true), [0, .095, 0], [0, PI, 0]), etq], [T(cil(.0145, .0145, .016, 10), [0, .208, 0]), tapaAzul]]);
    // galón 4 L con asa
    const perfilG = [[0, 0], [.07, 0], [.082, .01], [.085, .03], [.085, .22], [.078, .25], [.05, .285], [.022, .3], [.02, .31]];
    const asa = tubo([[.05, .26, -.05], [.075, .27, -.085], [.08, .2, -.09], [.07, .16, -.07]], .012, 8, 16);
    m.nodo("agua_galon", [[[torno(perfilG, 16), asa], pet], [T(cil(.0858, .0858, .08, 16, true), [0, .13, 0], [0, PI, 0]), etq], [T(cil(.024, .024, .02, 10), [0, .32, 0]), tapaAzul]]);
  }
  // --- refrescos 2 L (cola, naranja, limón) ---
  const perfilR = [[0, 0], [.03, 0], [.045, .01], [.052, .02], [.055, .04], [.055, .24], [.05, .27], [.034, .3], [.016, .325], [.014, .335]];
  const sabores = { cola: ["#3b1206", "#120400", tapaRoja, "Cola", "cola"], naranja: ["#ff8c1a", "#e05a00", tapaNaranja, "Naranja", "naranja"], limon: ["#d9f99d", "#84cc16", tapaVerde, "Limón", "limon"] };
  for (const [k, [c1, c2, tapa, sabor, fig]] of Object.entries(sabores)){
    const liquido = m.material("liquido_" + k, { color: parseInt(c2.slice(1), 16), rough: .08, barniz: 1 });
    const tex = await env("fizzo_" + k, { W: 1024, H: 256, frente: 300, fondo: k === "cola" ? ["#d00000", "#8a0000"] : [c1, c2], marca: "Fizzo", linea: "Refresco sabor " + sabor.toLowerCase(), contenido: "2 L", fig: "burbujas", oscuro: k === "limon" }, 1024, 256);
    const etq = m.material("fizzo_" + k, { mapa: tex, rough: .25 });
    m.nodo("refresco_" + k, [[torno(perfilR, 16), liquido], [T(cil(.0555, .0555, .1, 16, true), [0, .16, 0], [0, PI, 0]), etq], [T(cil(.0155, .0155, .018, 10), [0, .344, 0]), tapa]]);
    // lata de 355 ml
    const texL = await env("lata_" + k, { W: 512, H: 512, frente: 160, fondo: k === "cola" ? ["#e01e1e", "#7a0000"] : [c1, c2], marca: "Fizzo", linea: sabor, contenido: "355 ml", fig: "burbujas", tapa: "#c9ccd1", base: "#b8bcc2", margenSup: 24, margenInf: 18, oscuro: k === "limon" }, 512, 512);
    const lata = m.material("lata_" + k, { mapa: texL, rough: .28, metal: .55 });
    m.nodo("lata_" + k, [[torno([[0, .002], [.024, 0], [.029, .004], [.033, .013], [.033, .108], [.029, .118], [.027, .122], [.0255, .119], [0, .118]], 12), lata]]);
  }
  // --- té frío y bebida hidratante (500 ml) ---
  const perfilT = [[0, 0], [.026, 0], [.031, .006], [.032, .02], [.032, .15], [.028, .17], [.017, .19], [.0135, .205], [.0125, .212]];
  for (const [k, liq, f1, f2, marca, linea, tapa] of [["te", 0x8a4b0f, "#14532d", "#166534", "Hoja Fresca", "Té frío limón", tapaVerde], ["hidratante", 0x38bdf8, "#1e3a8a", "#2563eb", "Hidrabol", "Bebida hidratante", tapaBlanca]]){
    const liquido = m.material("liquido_" + k, { color: liq, rough: .08, barniz: 1 });
    const tex = await env(k, { W: 1024, H: 256, frente: 256, fondo: [f1, f2], marca, linea, contenido: "500 ml", fig: k === "te" ? "limon" : "agua" }, 1024, 256);
    m.nodo(k, [[torno(perfilT, 14), liquido], [T(cil(.0325, .0325, .07, 14, true), [0, .085, 0], [0, PI, 0]), m.material(k + "_etq", { mapa: tex, rough: .3 })], [T(cil(.0145, .0145, .018, 10), [0, .22, 0]), tapa]]);
  }
  // --- arroz y frijoles (bolsas) ---
  {
    const t = await env("arroz", { W: 1024, H: 512, frente: 330, fondo: ["#ffffff", "#e8f5e9"], franja: "#17663a", marca: "Granovivo", marcaColor: "#17663a", linea: "Arroz 99 % grano entero", detalle: "Tradición tica", contenido: "1,8 kg", fig: "arroz", oscuro: true, tapa: "#e9efe9", margenSup: 10 }, 1024, 512);
    const mat = m.material("arroz", { mapa: t, rough: .48 });
    m.nodo("arroz", [[[prisma(rectRed(.165, .07, .03, 4), .25), T(caja(.165, .022, .006), [0, .261, 0])], mat]]);
    for (const [k, c, linea] of [["frijol_negro", "#3b2a20", "Frijoles negros"], ["frijol_rojo", "#7f1d1d", "Frijoles rojos"]]){
      const tf = await env(k, { W: 1024, H: 512, frente: 260, fondo: ["#fef3c7", "#f59e0b"], franja: c, marca: "Del Surco", marcaColor: c, linea, detalle: "Selección de grano", contenido: "900 g", fig: "frijol", oscuro: true, tapa: "#f5e6c4", margenSup: 10 }, 1024, 512);
      m.nodo(k, [[[prisma(rectRed(.125, .055, .022, 4), .175), T(caja(.125, .018, .005), [0, .184, 0])], m.material(k, { mapa: tf, rough: .5 })]]);
    }
  }
  // --- galletas, cereal y café (cajas) ---
  const cajaProd = async (n, w, h, d, o) => { const t = await svgPNG(E.atlasCaja(o), 1024, 1024); const R = E.RECT_CAJA;
    m.nodo(n, [[T(cajaAtlas(w, h, d, [R.lado, R.lado, R.tapa, R.tapa, R.frente, R.dorso]), [0, h / 2, 0]), m.material(n, { mapa: t, rough: .55 })]]); };
  await cajaProd("galletas", .205, .062, .058, { fondo: ["#7c2d12", "#431407"], franja: "#f59e0b", marca: "Doña Tere", marcaColor: "#fde68a", linea: "Galletas María", detalle: "Receta de la casa", contenido: "200 g", fig: "galleta" });
  await cajaProd("galletas_choco", .205, .062, .058, { fondo: ["#3f1d0b", "#1c0a03"], franja: "#dc2626", marca: "Doña Tere", marcaColor: "#fde68a", linea: "Galletas con chocolate", detalle: "Con trocitos de cacao", contenido: "180 g", fig: "galleta" });
  await cajaProd("cereal", .19, .28, .065, { fondo: ["#fb923c", "#c2410c"], franja: "#1d4ed8", marca: "Mañanero", marcaColor: "#fff", linea: "Hojuelas de maíz", detalle: "Con vitaminas y minerales", contenido: "500 g", fig: "taza" });
  await cajaProd("cafe", .105, .2, .065, { fondo: ["#3f2a1d", "#1f140c"], franja: "#b45309", marca: "Altura Brava", marcaColor: "#fbbf24", linea: "Café molido", detalle: "100 % costarricense", contenido: "500 g", fig: "taza" });
  // --- snacks y pastas (bolsas almohada) ---
  for (const [k, f1, f2, linea, peso, w, h, t, fig, marca] of [["papas", "#facc15", "#ca8a04", "Papas tostadas con sal", "150 g", .18, .26, .075, "papas", "Crujis"], ["papas_picante", "#ef4444", "#991b1b", "Papas tostadas picantes", "150 g", .18, .26, .075, "papas", "Crujis"], ["pasta", "#fef9c3", "#1d4ed8", "Spaghetti", "400 g", .12, .25, .035, "arroz", "Trigal"]]){
    const tt = await svgPNG(E.envolvente({ W: 1024, H: 512, frente: 512, fondo: [f1, f2], marca, linea, contenido: peso, fig, oscuro: k === "pasta" }), 1024, 512);
    m.nodo(k, [[almohada(w, h, t, 8, 10), m.material(k, { mapa: tt, rough: .3, doble: true })]]);
  }
  // --- aceite (PET dorado) y salsa de tomate (frasco) ---
  {
    const perfilA = [[0, 0], [.03, 0], [.038, .008], [.04, .02], [.04, .2], [.036, .225], [.022, .26], [.015, .275], [.014, .285]];
    const tex = await env("aceite", { W: 1024, H: 256, frente: 300, fondo: ["#14532d", "#052e16"], marca: "Girasol Dorado", marcaColor: "#fde047", linea: "Aceite vegetal", contenido: "1 L", fig: "limon" }, 1024, 256);
    m.nodo("aceite", [[torno(perfilA, 14), m.material("liquido_aceite", { color: 0xd8a400, rough: .06, barniz: 1 })], [T(cil(.0405, .0405, .085, 14, true), [0, .1, 0], [0, PI, 0]), m.material("aceite_etq", { mapa: tex, rough: .3 })], [T(cil(.0155, .0155, .02, 10), [0, .295, 0]), tapaDorada]]);
    const perfilS = [[0, 0], [.03, 0], [.035, .008], [.036, .02], [.036, .095], [.032, .108], [.03, .112]];
    const texS = await env("salsa", { W: 1024, H: 256, frente: 300, fondo: ["#fff7ed", "#fed7aa"], marca: "Cosecha Roja", marcaColor: "#b91c1c", linea: "Salsa de tomate", contenido: "400 g", fig: "tomate", oscuro: true }, 1024, 256);
    m.nodo("salsa", [[torno(perfilS, 14), m.material("liquido_salsa", { color: 0x8f1408, rough: .1, barniz: 1 })], [T(cil(.0365, .0365, .055, 14, true), [0, .05, 0], [0, PI, 0]), m.material("salsa_etq", { mapa: texS, rough: .35 })], [T(cil(.031, .031, .016, 14), [0, .118, 0]), m.material("tapa_metal", { color: 0xb91c1c, rough: .3, metal: .7 })]]);
    const texT = await env("atun", { W: 1024, H: 256, frente: 260, fondo: ["#1e40af", "#1e3a8a"], marca: "Puntarenito", marcaColor: "#fde047", linea: "Atún en aceite", contenido: "140 g", fig: "pez", tapa: "#c9ccd1", margenSup: 30 }, 1024, 256);
    m.nodo("atun", [[torno([[0, 0], [.04, 0], [.042, .004], [.042, .032], [.04, .036], [0, .036]], 16), m.material("atun", { mapa: texT, rough: .3, metal: .5 })]]);
  }
  // --- detergente y papel higiénico (pasillo 1) ---
  {
    const tex = await env("detergente", { W: 1024, H: 512, frente: 330, fondo: ["#38bdf8", "#1d4ed8"], marca: "Espumax", linea: "Detergente líquido", detalle: "Aroma floral", contenido: "3 L", fig: "burbujas", tapa: "#1d4ed8", margenSup: 8 }, 1024, 512);
    m.nodo("detergente", [[prisma(rectRed(.15, .09, .03, 4), .28), m.material("detergente", { mapa: tex, rough: .35 })], [T(cil(.024, .024, .03, 18), [.035, .295, 0]), tapaBlanca]]);
    // paquete de 4 rollos (sección lobulada)
    const sec = []; const R = .056, C = [[R, R], [-R, R], [-R, -R], [R, -R]];
    for (let i = 0; i < 48; i++){ const a = (i / 48) * PI * 2, dx = Math.cos(a), dz = Math.sin(a); let best = 0;
      for (const [cx, cz] of C){ const b = dx * cx + dz * cz, c = cx * cx + cz * cz - R * R, disc = b * b - c; if (disc >= 0) best = Math.max(best, b + Math.sqrt(disc)); }
      sec.push([dx * best, dz * best]); }
    const tp = await env("papel", { W: 1024, H: 256, frente: 300, fondo: ["#ffffff", "#e0f2fe"], marca: "Nubelino", marcaColor: "#0369a1", linea: "Papel higiénico doble hoja", contenido: "4 rollos", fig: "agua", oscuro: true }, 1024, 256);
    m.nodo("papel", [[prisma(sec, .105), m.material("papel", { mapa: tp, rough: .7 })]]);
  }
  await listo(m, "productos", 512);
}

// =====================================================================================
// GÓNDOLA: módulo doble de 1,25 m (largo en x, frentes hacia ±z) y cabecera
// =====================================================================================
async function gondola(){
  const m = new Modelo("gondola"), L = 1.25;
  E.sembrar(5);
  const pintura = m.material("gondola_pintura", { color: 0xe4e4df, rough: .42, orm: await ruidoPNG(256, 256, .42, .08, 3, 2) });
  const zocalo = m.material("gondola_zocalo", { color: 0x4f5458, rough: .5 });
  const panel = m.material("gondola_panel", { mapa: await svgPNG(E.perforado(), 512, 512), rough: .5 });
  const tira = m.material("tira_precios", { mapa: await svgPNG(E.tiraPrecios(), 2048, 512), rough: .25 });
  const parte = { pint: [], zoc: [], pan: [], tira: [] };
  const niveles = [.13, .5, .88, 1.26, 1.64];
  for (const s of [1, -1]){
    parte.zoc.push(T(caja(L, .12, .012), [0, .06, s * .47]));
    niveles.forEach((y, i) => {
      const prof = i === 0 ? .44 : .40, z0 = i === 0 ? .05 : .06;
      parte.pint.push(T(caja(L - .008, .016, prof), [0, y, s * (z0 + prof / 2)]));
      parte.pint.push(T(caja(L - .008, .045, .01), [0, y - .012, s * (z0 + prof + .005)]));
      // tira de precios: cada nivel usa una fila distinta del atlas
      const g = T(caja(L - .01, .036, .002), [0, y - .01, s * (z0 + prof + .0115)]), U = g.attributes.uv, fila = (i + (s > 0 ? 0 : 4)) % 8;
      for (let k = 0; k < U.count; k++) U.setY(k, 1 - (fila + 1) / 8 + U.getY(k) / 8 + .002);
      parte.tira.push(g);
    });
  }
  const pp = T(caja(L, 1.72, .024), [0, 1.0, 0]); { const U = pp.attributes.uv; for (let k = 0; k < U.count; k++) U.setXY(k, U.getX(k) * 2.4, U.getY(k) * 3.3); }
  parte.pan.push(pp);
  parte.pint.push(T(caja(.03, 1.88, .07), [-L / 2, .94, 0]), T(caja(L, .03, .07), [0, 1.875, 0]));
  m.nodo("gondola", [[parte.pint, pintura], [parte.zoc, zocalo], [parte.pan, panel], [parte.tira, tira]]);
  // remate de extremo (poste final) y cabecera (frente hacia +x, 1,0 m de ancho en z)
  m.nodo("gondola_poste", [[T(caja(.03, 1.88, .07), [0, .94, 0]), pintura]]);
  const cab = { pint: [], zoc: [], tira: [] };
  cab.zoc.push(T(caja(.012, .12, .98), [.42, .06, 0]));
  cab.pint.push(T(caja(.02, 1.85, 1.0), [0, .93, 0]), T(caja(.44, 1.85, .02), [.22, .93, .49]), T(caja(.44, 1.85, .02), [.22, .93, -.49]));
  niveles.forEach((y, i) => { cab.pint.push(T(caja(.4, .016, .97), [.22, y, 0]), T(caja(.01, .045, .97), [.425, y - .012, 0]));
    const g = T(caja(.002, .036, .96), [.431, y - .01, 0]), U = g.attributes.uv; for (let k = 0; k < U.count; k++) U.setXY(k, U.getX(k) * .77, 1 - (i % 8 + 1) / 8 + U.getY(k) / 8 + .002); cab.tira.push(g); });
  m.nodo("gondola_cabecera", [[cab.pint, pintura], [cab.zoc, zocalo], [cab.tira, tira]]);
  await listo(m, "gondola", 1024);
}

// =====================================================================================
// CAJA DE COBRO (largo en z; el cajero se ubica en -x; el cliente avanza de +z a -z)
// =====================================================================================
async function cajaCobro(){
  const m = new Modelo("caja_cobro");
  const lam = m.material("laminado", { color: 0x3d4246, rough: .55, orm: await ruidoPNG(256, 256, .55, .1, 9, 2) });
  const sup = m.material("superficie", { color: 0xd8d5cc, rough: .38 });
  const acero = m.material("acero", { color: 0xc8cbcf, rough: .28, metal: 1 });
  const banda = m.material("banda", { color: 0x111214, rough: .82, orm: await ruidoPNG(256, 256, .82, .1, 4, 1) });
  const vidrio = m.material("vidrio_scanner", { color: 0x203040, rough: .05, metal: .2 });
  const negro = m.material("plastico_negro", { color: 0x1b1c1e, rough: .45 });
  const rot = m.material("rotulo_caja", { mapa: await svgPNG(E.rotuloCajas(), 1024, 1024), rough: .4, emisivo: 0x777777, mapaEmisivo: await svgPNG(E.rotuloCajas(), 512, 512) });
  m.nodo("mueble", [
    [[T(caja(.72, .84, 2.4, .015), [0, .42, 0]), T(caja(.5, .9, .55, .015), [-.62, .45, -.65])], lam],
    [[T(caja(.76, .03, 2.44, .01), [0, .855, 0]), T(caja(.54, .03, .6, .01), [-.62, .915, -.65])], sup],
    [[T(caja(.46, .025, 1.35, .008), [0, .875, .45])], banda],
    [[barra([.25, .885, -.25], [.25, .885, 1.15], .012), barra([-.25, .885, -.25], [-.25, .885, 1.15], .012), T(caja(.74, .1, .01), [0, .06, 1.2]), T(caja(.01, .1, 2.38), [.365, .06, 0]), T(caja(.5, .008, .55), [0, .88, -.85])], acero],
    [[T(caja(.3, .006, .25), [-.02, .872, -.28]), T(caja(.3, .2, .03), [-.02, .97, -.42])], vidrio],
    [[T(prisma([[-.02, 0], [.02, 0], [0, .03]].map(([a, b]) => [a, b]), .4), [0, .89, .6], [0, 0, PI / 2]), T(caja(.08, .14, .06, .01), [.3, 1.0, -.1], [0, 0, -.2]), barra([.3, .87, -.1], [.3, .93, -.1], .008)], negro],
  ]);
  // poste con rótulo numerado (cuatro variantes en el atlas; se muestra una)
  m.nodo("poste", [[[barra([.33, .86, 1.15], [.33, 2.25, 1.15], .02)], acero]]);
  const R = [[0, .5, .5, 1], [.5, .5, 1, 1], [0, 0, .5, .5], [.5, 0, 1, .5]];
  R.forEach((r, i) => { const g = cajaAtlas(.03, .3, .3, [r, r, r, r, r, r]); m.nodo("rotulo_" + (i + 1), [[T(g, [.33, 2.4, 1.15]), rot]]); });
  await listo(m, "caja_cobro", 1024);
}

// =====================================================================================
// EXHIBIDOR DE OFERTAS sobre tarima (1,2 × 0,8 m; altura total ≈ 1,8 m)
// =====================================================================================
async function exhibidor(){
  const m = new Modelo("exhibidor");
  const madera = m.material("tarima", { color: 0xb08a5a, rough: .8, orm: await ruidoPNG(256, 256, .8, .12, 2, 1) });
  const carton = m.material("carton_fizzo", { mapa: await svgPNG(E.cajaCarton("Fizzo", "12 latas · 355 ml", "#c1121f"), 1024, 512), rough: .85 });
  const t = []; for (let i = 0; i < 7; i++) t.push(T(caja(1.2, .022, .1), [0, .133, -.35 + i * .1167]));
  for (const z of [-.35, 0, .35]) for (const x of [-.55, 0, .55]) t.push(T(caja(.1, .09, .1), [x, .078, z]));
  for (const z of [-.35, 0, .35]) t.push(T(caja(1.2, .022, .1), [0, .022, z]), T(caja(1.2, .02, .1), [0, .112, z]));
  m.nodo("tarima", [[t, madera]]);
  const cajas = []; const W = .4, H = .27, D = .26;
  for (let capa = 0; capa < 5; capa++) for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++){
    const g = T(caja(W - .004, H - .004, D - .004), [-.4 + i * W + (capa % 2 ? .01 : -.01), .145 + H / 2 + capa * H, -.26 + j * D]);
    cajas.push(g); }
  m.nodo("cajas", [[cajas, carton]]);
  // cartel de cartón sobre un parante
  const cartel = m.material("cartel_oferta", { mapa: await svgPNG(E.afiche("latas").replace("2 x 1", "OFERTA").replace("Galletas Doña Tere", "Refresco Fizzo lata").replace("en paquetes seleccionados", "Caja de 12 a ₡5.950"), 768, 1024), rough: .8 });
  m.nodo("cartel", [[T(caja(.42, .56, .006), [0, 1.86, .3]), cartel], [[barra([0, 1.5, .29], [0, 1.6, .29], .006)], m.material("varilla", { color: 0x888888, metal: 1, rough: .4 })]]);
  await listo(m, "exhibidor", 1024);
}

// =====================================================================================
// CARRITO DE LIMPIEZA con balde escurridor y trapeador (para la bodega)
// =====================================================================================
async function limpieza(){
  const m = new Modelo("carrito_limpieza");
  const gris = m.material("plastico_gris", { color: 0x5d6266, rough: .55 }), amarillo = m.material("plastico_amarillo", { color: 0xf2c300, rough: .45 });
  const bolsa = m.material("bolsa_vinil", { color: 0xe0b000, rough: .6, doble: true }), alu = m.material("aluminio", { color: 0xc0c4c8, rough: .35, metal: 1 });
  const negro = m.material("rueda", { color: 0x1a1a1a, rough: .7 }), hilo = m.material("hilos_trapeador", { color: 0xe8e2d2, rough: .95, orm: await ruidoPNG(128, 128, .95, .05, 8, 1) });
  const g = [], am = [], n = [], al = [];
  g.push(T(caja(1.0, .05, .52, .015), [0, .14, 0]), T(caja(.48, .035, .52, .012), [-.26, .88, 0]), T(caja(.48, .035, .52, .012), [-.26, .5, 0]));
  for (const [x, z] of [[-.49, .24], [-.49, -.24], [-.03, .24], [-.03, -.24]]) g.push(barra([x, .16, z], [x, .9, z], .013));
  g.push(tubo([[-.5, .9, -.22], [-.62, 1.0, -.22], [-.62, 1.0, .22], [-.5, .9, .22]], .014, 8, 24));
  for (const [x, z] of [[.42, .2], [.42, -.2], [-.42, .2], [-.42, -.2]]){ n.push(T(cil(.045, .045, .03, 16), [x, .045, z], [PI / 2, 0, 0])); g.push(T(caja(.04, .06, .05), [x, .1, z])); }
  const bolsaG = recipiente(.4, .4, .32, .06, .003, 1); m.nodo("bolsa", [[T(bolsaG, [-.26, .53, 0]), bolsa]]);
  // balde escurridor
  am.push(T(recipiente(.42, .3, .28, .05, .008, .88), [.24, .165, 0]));
  g.push(T(caja(.2, .12, .26, .02), [.14, .5, 0]), barra([.14, .56, 0], [.05, 1.05, 0], .012));
  // trapeador: mango de aluminio y hilos colgando dentro del balde
  al.push(barra([.3, .33, .02], [.38, 1.62, .08], .012)); n.push(T(cil(.016, .016, .08, 12), [.385, 1.62, .08], [0, 0, -.06]));
  const h = []; let s = 3; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 70; i++){ const a = r() * PI * 2, rr = .03 + r() * .07; h.push(tubo([[.3, .34, .02], [.3 + Math.cos(a) * rr * .6, .3, .02 + Math.sin(a) * rr * .6], [.3 + Math.cos(a) * rr, .2 + r() * .04, .02 + Math.sin(a) * rr]], .006, 4, 6)); }
  m.nodo("carrito", [[g, gris], [am, amarillo], [n, negro], [al, alu], [h, hilo]]);
  await listo(m, "carrito_limpieza", 512);
}

// =====================================================================================
// SEÑALES DE PISO MOJADO PLEGADAS (dos paneles juntos, para apoyar en la pared)
// =====================================================================================
async function senalPlegada(){
  const m = new Modelo("senal_plegada");
  const mat = m.material("senal_amarilla", { mapa: await svgPNG(E.senalPisoMojado(), 512, 1024), rough: .4 });
  const W = .3, H = .64, sh = new THREE.Shape();
  sh.moveTo(-W / 2, 0); sh.lineTo(W / 2, 0); sh.lineTo(W / 2 - .03, H - .08); sh.quadraticCurveTo(W / 2 - .04, H, W / 2 - .1, H); sh.lineTo(-W / 2 + .1, H); sh.quadraticCurveTo(-W / 2 + .04, H, -W / 2 + .03, H - .08); sh.closePath();
  const hueco = new THREE.Path(); hueco.absellipse(0, H - .06, .05, .018, 0, PI * 2, true); sh.holes.push(hueco);
  const panel = () => { const g = new THREE.ExtrudeGeometry(sh, { depth: .006, bevelEnabled: true, bevelThickness: .002, bevelSize: .002, bevelSegments: 1, curveSegments: 10 });
    const P = g.attributes.position, U = g.attributes.uv; for (let i = 0; i < P.count; i++) U.setXY(i, (P.getX(i) + W / 2) / W, P.getY(i) / H); return g; };
  m.nodo("senal_plegada", [[[T(panel(), [0, 0, .004], [-.035, 0, 0]), T(panel(), [0, 0, -.004], [.035, PI, 0])], mat]]);
  await listo(m, "senal_plegada", 512);
}

// =====================================================================================
// PUERTAS: automática de vidrio (fachada) y doble de bodega (metal)
// =====================================================================================
async function puertas(){
  {
    const m = new Modelo("puerta_automatica");
    const alu = m.material("aluminio_anodizado", { color: 0xb9bcc0, rough: .32, metal: 1 }), vid = m.material("vidrio", { color: 0xcfe3ea, rough: .03, alfa: .16, mezcla: true });
    const neg = m.material("sensor", { color: 0x111111, rough: .3 }), calca = m.material("calcomania", { mapa: await svgPNG(E.calcaPuerta(), 1024, 256), recorte: .4, rough: .5, doble: true });
    m.nodo("marco", [[[T(caja(2.7, .24, .2), [0, 2.36, 0]), T(caja(.07, 2.48, .14), [-1.32, 1.24, 0]), T(caja(.07, 2.48, .14), [1.32, 1.24, 0]), T(caja(2.6, .01, .12), [0, .005, 0])], alu], [T(caja(.3, .06, .06, .01), [0, 2.2, .1]), neg]]);
    for (const [n, x] of [["hoja_izq", -.64], ["hoja_der", .64]]){
      const grp = m.grupo(n, { p: [x, 0, .03] });
      m.nodo(n + "_marco", [[[T(caja(1.26, .05, .05), [0, 2.2, 0]), T(caja(1.26, .1, .05), [0, .05, 0]), T(caja(.05, 2.22, .05), [-.605, 1.12, 0]), T(caja(.05, 2.22, .05), [.605, 1.12, 0]), T(caja(1.16, .03, .03), [0, 1.0, 0])], alu]], { padre: grp });
      m.nodo(n + "_vidrio", [[T(caja(1.16, 2.08, .008), [0, 1.13, 0]), vid]], { padre: grp });
      m.nodo(n + "_calca", [[T(new THREE.PlaneGeometry(.9, .225), [0, 1.45, .006]), calca]], { padre: grp });
    }
    await listo(m, "puerta_automatica", 512);
  }
  {
    const m = new Modelo("puerta_bodega");
    const pint = m.material("acero_pintado", { color: 0x5e6f7e, rough: .48, orm: await ruidoPNG(256, 256, .48, .1, 6, 2) });
    const acero = m.material("acero_inox", { color: 0xc2c5c9, rough: .3, metal: 1 }), vid = m.material("vidrio_alambrado", { color: 0x26323a, rough: .08, metal: .3 });
    const p1 = m.material("placa_bodega", { mapa: await svgPNG(E.placaBodega("BODEGA"), 512, 256), rough: .4 }), p2 = m.material("placa_autorizado", { mapa: await svgPNG(E.placaBodega("SOLO PERSONAL", "AUTORIZADO"), 512, 256), rough: .4 });
    m.nodo("marco", [[[T(caja(1.98, .08, .12), [0, 2.14, 0]), T(caja(.08, 2.18, .12), [-.95, 1.09, 0]), T(caja(.08, 2.18, .12), [.95, 1.09, 0])], pint]]);
    for (const [n, s] of [["hoja_izq", -1], ["hoja_der", 1]]){
      const grp = m.grupo(n, { p: [s * .91, 0, 0] }), c = -s * .45;
      m.nodo(n + "_hoja", [[T(caja(.9, 2.08, .045, .006), [c, 1.05, 0]), pint], [[T(caja(.86, .25, .004), [c, .14, .024]), T(caja(.1, .3, .004), [c - s * .32, 1.05, .024]), T(cil(.012, .012, .04, 12), [c - s * .36, 1.05, .04], [PI / 2, 0, 0])], acero], [T(caja(.22, .36, .05), [c, 1.55, 0]), vid]], { padre: grp });
      m.nodo(n + "_placa", [[T(new THREE.PlaneGeometry(.36, .18), [c, 1.25, .0235]), s < 0 ? p1 : p2]], { padre: grp });
      for (const y of [.3, 1.1, 1.85]) m.nodo(n + "_bisagra" + y, [[T(cil(.012, .012, .12, 10), [0, y, .03]), acero]], { padre: grp });
    }
    await listo(m, "puerta_bodega", 512);
  }
}

// =====================================================================================
// CARRITO DE COMPRAS (canasta de alambre, largo en x, manija en -x)
// =====================================================================================
async function carritoCompras(){
  const m = new Modelo("carrito_compras");
  const cromo = m.material("alambre_cromado", { color: 0xd7dade, rough: .22, metal: 1 }), rojo = m.material("plastico_rojo", { color: 0xb3121d, rough: .4 }), neg = m.material("rueda_gris", { color: 0x2a2a2a, rough: .7 });
  const w = [], r = .0028;
  const top = { x0: -.45, x1: .42, z: .27, y: 1.0 }, bot = { x0: -.33, x1: .38, z: .21, y: .6 };
  const P = (t, x, s) => { const a = t === "t" ? top : bot; return [x, a.y, s * a.z]; };
  const lerp = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
  for (let i = 0; i <= 16; i++){ const k = i / 16; for (const s of [1, -1]){ const a = P("t", top.x0 + (top.x1 - top.x0) * k, s), b = P("b", bot.x0 + (bot.x1 - bot.x0) * k, s); w.push(barra(a, b, r, 4)); } }
  for (let j = 0; j <= 4; j++){ const k = j / 4; for (const s of [1, -1]) w.push(barra(lerp(P("b", bot.x0, s), P("t", top.x0, s), k), lerp(P("b", bot.x1, s), P("t", top.x1, s), k), r, 4)); }
  for (let i = 0; i <= 10; i++){ const z = -top.z + (2 * top.z) * i / 10, zb = -bot.z + 2 * bot.z * i / 10; w.push(barra([top.x1, top.y, z], [bot.x1, bot.y, zb], r, 4), barra([top.x0, top.y, z], [bot.x0, bot.y, zb], r, 4), barra([bot.x0, bot.y, zb], [bot.x1, bot.y, zb], r, 4)); }
  for (let i = 0; i <= 12; i++){ const x = bot.x0 + (bot.x1 - bot.x0) * i / 12; w.push(barra([x, bot.y, -bot.z], [x, bot.y, bot.z], r, 4)); }
  const ft = .011; w.push(tubo([[top.x0, top.y, -top.z], [top.x1, top.y, -top.z], [top.x1, top.y, top.z], [top.x0, top.y, top.z], [top.x0, top.y, -top.z]], ft, 6, 40));
  for (const s of [1, -1]){ w.push(tubo([[-.52, 1.04, s * .26], [-.45, .9, s * .24], [-.36, .3, s * .22], [-.33, .12, s * .22]], ft, 8, 16), barra([-.33, .12, s * .22], [.42, .12, s * .2], ft, 8), barra([.36, .6, s * .2], [.42, .12, s * .2], ft * .8, 8)); }
  for (let i = 0; i <= 8; i++){ const x = -.3 + i * .085; w.push(barra([x, .26, -.2], [x, .26, .2], r, 4)); }
  w.push(barra([-.3, .26, -.2], [.4, .26, -.2], .006), barra([-.3, .26, .2], [.4, .26, .2], .006));
  const rr = []; for (const [x, z] of [[-.33, .22], [-.33, -.22], [.42, .2], [.42, -.2]]){ rr.push(T(cil(.055, .055, .03, 16), [x, .058, z], [PI / 2, 0, 0])); w.push(barra([x, .12, z], [x, .07, z], .008)); }
  m.nodo("carrito", [[w, cromo], [[T(cil(.018, .018, .56, 12), [-.53, 1.05, 0], [PI / 2, 0, 0])], rojo], [rr, neg]]);
  await listo(m, "carrito_compras", 256);
}

// =====================================================================================
// SEDÁN BLANCO sin distintivos (largo en x, frente hacia +x). Ruedas como nodos separados.
// =====================================================================================
async function sedan(){
  const m = new Modelo("sedan");
  const pint = m.material("pintura_carro", { color: 0xf1f2f3, rough: .32, barniz: 1, barnizRough: .05 });
  const vid = m.material("vidrio_carro", { color: 0x0d1418, rough: .04, metal: .1, alfa: .9, mezcla: true });
  const neg = m.material("plastico_negro", { color: 0x141516, rough: .5 }), cromo = m.material("cromo", { color: 0xd0d3d6, rough: .15, metal: 1 });
  const luz = m.material("faro", { color: 0xe8eef2, rough: .05, metal: .6, emisivo: 0x202020 }), roja = m.material("calavera", { color: 0x8a0c10, rough: .1, emisivo: 0x300000 });
  const llanta = m.material("llanta", { color: 0x1c1c1c, rough: .85 }), aro = m.material("aro", { color: 0xb8bcc0, rough: .25, metal: 1 }), interior = m.material("interior", { color: 0x222324, rough: .9 });
  const placa = m.material("placa", { mapa: await svgPNG(E.placaVehiculo(), 512, 176), rough: .4 });
  const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const NX = 64, xs = [...Array(NX + 1)].map((_, i) => -2.27 + 4.54 * i / NX);
  const ejes = [1.38, -1.33], RA = .4;
  const est = x => {
    const ax = Math.abs(x), w = .885 - .1 * Math.pow(sm(1.6, 2.27, ax), 1.6) - .03 * sm(1.9, 2.27, ax);
    const yb = .19 + .08 * sm(1.85, 2.27, ax);
    const yh = x > 0 ? .9 - .25 * Math.pow(sm(1.0, 2.27, x), 1.3) - .04 * sm(.6, 1.0, x) * 0 : .93 + .05 * sm(-.6, -1.4, x) - .26 * Math.pow(sm(-2.0, -2.27, x), 1.2);
    let yt = yh; if (x < 1.0 && x > -1.38){ const rr = x > .15 ? 1.45 - (1.45 - yh) * Math.pow((x - .15) / .85, 1.25) : x < -.55 ? 1.45 - (1.45 - yh) * Math.pow((-.55 - x) / .83, 1.1) : 1.45 + .012 * Math.cos((x + .2) * 3); yt = Math.max(yh, rr); }
    const c = Math.min(1, Math.max(0, (yt - yh) / .12)), wc = .67;
    const lower = [[0, yb + .02], [w - .14, yb], [w - .04, yb + .06], [w, yb + .18], [w + .006, (yb + yh) / 2], [w - .004, yh - .08], [w - .035, yh - .012], [w - .075, yh]];
    let arco = 0; for (const e of ejes){ const dx = x - e; if (Math.abs(dx) < RA) arco = Math.max(arco, .33 + Math.sqrt(RA * RA - dx * dx)); }
    if (arco) for (const k of [1, 2, 3]) lower[k][1] = Math.max(lower[k][1], arco + (k - 1) * .015), lower[k][0] = Math.min(lower[k][0], w - .01 * k);
    const cab = [[w - .09, yh + .01], [(w - .09) * .5 + (wc + .015) * .5 - .01, (yh + yt) / 2], [wc + .015, yt - .04], [wc - .08, yt], [0, yt + .012]];
    const capo = [[w - .12, yh + .004], [w * .75, yh + .014], [w * .5, yh + .022], [w * .25, yh + .027], [0, yh + .029]];
    const up = cab.map((p, i) => [capo[i][0] + (p[0] - capo[i][0]) * c, capo[i][1] + (p[1] - capo[i][1]) * c]);
    return { pts: [...lower, ...up], c, yb, yh, yt, w };
  };
  const S = xs.map(est), NP = S[0].pts.length;
  // anillo completo: lado +z de abajo arriba y lado -z de arriba abajo
  const ring = s => [...s.pts.map(([z, y]) => [z, y]), ...s.pts.slice(0, -1).reverse().map(([z, y]) => [-z, y])], NR = 2 * NP - 1;
  const pos = []; S.forEach((s, i) => ring(s).forEach(([z, y]) => pos.push(xs[i], y, z)));
  const idxP = [], idxV = [];
  const vidrioEn = (i, j) => { const jj = j < NP ? j : NR - 1 - j, xm = (xs[i] + xs[i + 1]) / 2, c = Math.min(S[i].c, S[i + 1].c);
    if (jj < 7) return false; if ((xm > .17 && xm < .98) || (xm < -.57 && xm > -1.36)) return c > .04 && jj >= 7 && !(jj >= 11 && false); return c > .3 && jj >= 7 && jj < 10; };
  for (let i = 0; i < NX; i++) for (let j = 0; j < NR - 1; j++){ const a = i * NR + j, b = a + 1, c = a + NR, d = c + 1; (vidrioEn(i, j) ? idxV : idxP).push(a, c, d, a, d, b); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex([...idxP, ...idxV]); g.computeVertexNormals();
  const sub = idx => { const h = new THREE.BufferGeometry(); h.setAttribute("position", g.attributes.position); h.setAttribute("normal", g.attributes.normal); h.setIndex(idx); return h.toNonIndexed(); };
  const tapa = i => { const r = ring(S[i]), cx = xs[i], cy = r.reduce((a, p) => a + p[1], 0) / r.length, arr = [];
    for (let j = 0; j < r.length - 1; j++) arr.push(cx, cy, 0, cx, r[j][1], r[j][0], cx, r[j + 1][1], r[j + 1][0]);
    const t = new THREE.BufferGeometry(); t.setAttribute("position", new THREE.Float32BufferAttribute(arr, 3)); t.computeVertexNormals(); const n = t.attributes.normal;
    if (n.getX(0) * (i === 0 ? -1 : 1) < 0){ for (let k = 0; k < arr.length; k += 9) for (let q = 0; q < 3; q++){ const tmp = arr[k + 3 + q]; arr[k + 3 + q] = arr[k + 6 + q]; arr[k + 6 + q] = tmp; } t.setAttribute("position", new THREE.Float32BufferAttribute(arr, 3)); t.computeVertexNormals(); }
    return t; };
  // orientar normales hacia fuera (verificar en un punto lateral)
  const carro = m.grupo("sedan");
  m.nodo("carroceria", [[[sub(idxP), tapa(0), tapa(NX)], pint], [sub(idxV), vid]], { padre: carro });
  // pasos de rueda, interior, luces, parrilla, placas, espejos y manijas
  const forro = []; for (const e of ejes) for (const s of [1, -1]) forro.push(T(new THREE.CylinderGeometry(RA + .01, RA + .01, .26, 20, 1, true, 0, PI).rotateX(PI / 2).rotateZ(PI / 2), [e, .33, s * .72]));
  m.nodo("detalles", [
    [[...forro, T(caja(4.2, .1, 1.5), [0, .24, 0]), T(caja(.5, .5, .5, .05), [-.25, .75, .4]), T(caja(.5, .5, .5, .05), [-.25, .75, -.4]), T(caja(.4, .55, 1.5, .05), [-1.0, .8, 0]), T(caja(.35, .25, 1.4, .05), [.75, .95, 0])], interior],
    [[T(caja(.04, .13, .72, .02), [2.245, .52, 0]), T(caja(.04, .1, 1.1, .02), [2.24, .32, 0]), T(caja(.06, .08, 1.4), [-2.24, .3, 0]), T(caja(.12, .09, .06, .02), [.92, 1.0, .9]), T(caja(.12, .09, .06, .02), [.92, 1.0, -.9])], neg],
    [[T(caja(.05, .085, .3, .025), [2.13, .69, .56], [0, -.42, -.12]), T(caja(.05, .085, .3, .025), [2.13, .69, -.56], [0, .42, -.12])], luz],
    [[T(caja(.05, .09, .34, .025), [-2.19, .84, .56], [0, .38, 0]), T(caja(.05, .09, .34, .025), [-2.19, .84, -.56], [0, -.38, 0])], roja],
    [[T(caja(.1, .018, .02), [.35, .86, .895]), T(caja(.1, .018, .02), [-.55, .88, .895]), T(caja(.1, .018, .02), [.35, .86, -.895]), T(caja(.1, .018, .02), [-.55, .88, -.895]), T(caja(.02, .02, .6), [2.27, .58, 0])], cromo],
    [[T(new THREE.PlaneGeometry(.32, .11), [2.272, .4, 0], [0, PI / 2, 0]), T(new THREE.PlaneGeometry(.32, .11), [-2.272, .6, 0], [0, -PI / 2, 0])], placa],
  ], { padre: carro });
  // ruedas: neumático (torno) y aro de cinco rayos
  const neum = torno([[.2, -.11], [.29, -.112], [.322, -.1], [.33, -.06], [.33, .06], [.322, .1], [.29, .112], [.2, .11]], 28);
  const rin = [T(cil(.2, .2, .2, 24, true), [0, 0, 0]), T(cil(.05, .05, .21, 12), [0, 0, 0])];
  for (let k = 0; k < 5; k++) rin.push(T(caja(.03, .16, .02), [0, .11, .095], [0, 0, 0]).applyMatrix4(new THREE.Matrix4().makeRotationY(0)).applyMatrix4(new THREE.Matrix4().makeRotationZ(0)));
  const rayos = []; for (let k = 0; k < 5; k++){ const a = k * PI * 2 / 5; rayos.push(T(caja(.035, .15, .022), [Math.sin(a) * .11, Math.cos(a) * .11, .09], [0, 0, -a])); }
  for (const [n, x, z] of [["rueda_dd", ejes[0], .76], ["rueda_di", ejes[0], -.76], ["rueda_td", ejes[1], .76], ["rueda_ti", ejes[1], -.76]]){
    const grp = m.grupo(n, { p: [x, .33, z], padre: carro });
    const s = z > 0 ? 1 : -1;
    m.nodo(n + "_llanta", [[T(neum.clone(), [0, 0, 0], [PI / 2, 0, 0]), llanta], [[T(cil(.2, .2, .2, 24, true), [0, 0, 0], [PI / 2, 0, 0]), T(cil(.05, .05, .21, 12), [0, 0, 0], [PI / 2, 0, 0]), ...rayos.map(r => T(r.clone(), [0, 0, 0], [0, s > 0 ? 0 : PI, 0]))], aro]], { padre: grp });
  }
  await listo(m, "sedan", 256);
}

// =====================================================================================
// RÓTULOS Y AFICHES (texturas sueltas para la tienda)
// =====================================================================================
async function rotulos(){
  await rasterWebp(E.rotuloFachada(), 2048, 400, path.join(TEX, "rotulo_fachada.webp"));
  for (const n of Object.keys(E.PASILLOS)) await rasterWebp(E.rotuloPasillo(n), 1024, 320, path.join(TEX, `rotulo_pasillo_${n}.webp`));
  for (const t of ["oferta", "frescos", "horario", "dosxuno"]) await rasterWebp(E.afiche(t), 768, 1024, path.join(TEX, `afiche_${t}.webp`));
  await rasterWebp(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="128"><rect width="512" height="128" fill="#111"/><text x="256" y="86" font-family="Inter" font-size="64" font-weight="800" fill="#ddd" text-anchor="middle">C-07</text></svg>`, 512, 128, path.join(TEX, "etiqueta_camara.webp"));
  console.log("rótulos y afiches listos");
}

const QUE = process.argv[3] ? process.argv[3].split(",") : ["productos", "gondola", "cajaCobro", "exhibidor", "limpieza", "senalPlegada", "puertas", "carritoCompras", "sedan", "rotulos"];
const F = { productos, gondola, cajaCobro, exhibidor, limpieza, senalPlegada, puertas, carritoCompras, sedan, rotulos };
for (const q of QUE) await F[q]();
