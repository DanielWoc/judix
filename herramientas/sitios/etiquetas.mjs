// Etiquetas, rótulos y afiches en SVG para los objetos del supermercado ficticio «La Canasta».
// Todas las marcas son inventadas para JUDIX; no reproducen marcas reales.
const esc = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const F = "Inter, DejaVu Sans, sans-serif";
export const txt = (x, y, s, { t = 20, c = "#fff", p = 700, a = "middle", f = F, ls = 0, o = 1, extra = "" } = {}) =>
  `<text x="${x}" y="${y}" font-family="${f}" font-size="${t}" font-weight="${p}" fill="${c}" text-anchor="${a}" letter-spacing="${ls}" opacity="${o}" ${extra}>${esc(s)}</text>`;
// tamaño de letra que cabe en un ancho dado (aprox. 0,6 em por carácter en negrita)
export const cabe = (texto, ancho, t) => Math.min(t, ancho / (Math.max(1, String(texto).length) * .6));
const svg = (w, h, cuerpo, defs = "") => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><defs>${defs}</defs>${cuerpo}</svg>`;
let semilla = 7; const rnd = () => (semilla = (semilla * 16807) % 2147483647) / 2147483647;
export const sembrar = s => { semilla = s; };

// Código de barras ilustrativo
export function barras(x, y, w, h){ let s = `<rect x="${x - 6}" y="${y - 6}" width="${w + 12}" height="${h + 22}" fill="#fff"/>`, cx = x;
  while (cx < x + w){ const g = 1 + Math.floor(rnd() * 3); s += `<rect x="${cx}" y="${y}" width="${g}" height="${h}" fill="#111"/>`; cx += g + 1 + Math.floor(rnd() * 3); }
  return s + txt(x + w / 2, y + h + 13, "7 44" + Math.floor(rnd() * 1e7) + "1", { t: 11, c: "#111", p: 400 }); }
// Tabla nutricional ilustrativa
function tabla(x, y, w, filas = 7){ let s = `<rect x="${x}" y="${y}" width="${w}" height="${26 + filas * 15}" fill="#fff" stroke="#111" stroke-width="2"/>` + txt(x + 6, y + 18, "Información nutricional", { t: 13, c: "#111", a: "start", p: 800 });
  for (let i = 0; i < filas; i++){ const yy = y + 26 + i * 15; s += `<line x1="${x + 4}" y1="${yy}" x2="${x + w - 4}" y2="${yy}" stroke="#111" stroke-width="1"/>` + `<rect x="${x + 8}" y="${yy + 5}" width="${w * (.35 + rnd() * .2)}" height="5" fill="#555"/>` + `<rect x="${x + w - 40}" y="${yy + 5}" width="28" height="5" fill="#555"/>`; }
  return s; }

// Ilustraciones simples (fruta, agua, granos) hechas con formas suaves
export function ilustracion(tipo, cx, cy, r){
  const g = (id, a, b) => `<radialGradient id="${id}" cx="35%" cy="30%" r="75%"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></radialGradient>`;
  const hoja = (x, y, rot, s = 1) => `<path transform="translate(${x},${y}) rotate(${rot}) scale(${s})" d="M0 0 C 14 -22 44 -24 60 -6 C 40 4 16 8 0 0 Z" fill="#2f8f3a"/><path transform="translate(${x},${y}) rotate(${rot}) scale(${s})" d="M2 -1 C 20 -10 40 -10 56 -6" stroke="#1d5e25" stroke-width="2" fill="none"/>`;
  switch (tipo){
    case "naranja": return { defs: g("gN", "#ffc04d", "#e86a00"), s: `<circle cx="${cx}" cy="${cy}" r="${r}" fill="url(#gN)"/><circle cx="${cx + r * .55}" cy="${cy + r * .25}" r="${r * .62}" fill="url(#gN)" opacity=".95"/>${hoja(cx - 8, cy - r + 6, -30, r / 60)}<circle cx="${cx - r * .3}" cy="${cy - r * .35}" r="${r * .18}" fill="#fff" opacity=".35"/>` };
    case "mango": return { defs: `<radialGradient id="gM" cx="30%" cy="30%" r="80%"><stop offset="0" stop-color="#ffd23f"/><stop offset=".6" stop-color="#ff9f1c"/><stop offset="1" stop-color="#d7263d"/></radialGradient>`, s: `<ellipse cx="${cx}" cy="${cy}" rx="${r * 1.15}" ry="${r * .85}" transform="rotate(-25 ${cx} ${cy})" fill="url(#gM)"/>${hoja(cx + r * .6, cy - r * .7, -60, r / 70)}` };
    case "manzana": return { defs: g("gA", "#ff6b6b", "#a4161a"), s: `<path d="M${cx} ${cy - r * .7} C ${cx + r * 1.3} ${cy - r * 1.3}, ${cx + r * 1.3} ${cy + r * 1.1}, ${cx} ${cy + r} C ${cx - r * 1.3} ${cy + r * 1.1}, ${cx - r * 1.3} ${cy - r * 1.3}, ${cx} ${cy - r * .7} Z" fill="url(#gA)"/><path d="M${cx} ${cy - r * .7} l 4 -${r * .45}" stroke="#5b3a1a" stroke-width="5"/>${hoja(cx + 4, cy - r * .95, -20, r / 90)}` };
    case "frutas": return { defs: g("gN", "#ffc04d", "#e86a00") + g("gA", "#ff6b6b", "#a4161a") + g("gU", "#a970ff", "#4b1d8f"),
      s: `<circle cx="${cx - r * .55}" cy="${cy + r * .2}" r="${r * .6}" fill="url(#gN)"/><circle cx="${cx + r * .55}" cy="${cy + r * .25}" r="${r * .55}" fill="url(#gA)"/>` + [0, 1, 2, 3, 4, 5].map(i => `<circle cx="${cx + (i % 3 - 1) * r * .28}" cy="${cy - r * .45 + Math.floor(i / 3) * r * .28}" r="${r * .2}" fill="url(#gU)"/>`).join("") + hoja(cx, cy - r * .9, -40, r / 80) };
    case "limon": return { defs: g("gL", "#d9f99d", "#4d7c0f"), s: `<ellipse cx="${cx}" cy="${cy}" rx="${r}" ry="${r * .8}" fill="url(#gL)"/><circle cx="${cx + r * .6}" cy="${cy + r * .3}" r="${r * .5}" fill="#ecfccb" stroke="#65a30d" stroke-width="5"/>${hoja(cx - r * .4, cy - r * .7, -50, r / 70)}` };
    case "agua": return { defs: `<linearGradient id="gW" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e0f2fe"/><stop offset="1" stop-color="#0284c7"/></linearGradient>`,
      s: `<path d="M${cx - r * 1.6} ${cy + r * .6} L ${cx - r * .5} ${cy - r * .8} L ${cx} ${cy - r * .2} L ${cx + r * .6} ${cy - r} L ${cx + r * 1.6} ${cy + r * .6} Z" fill="#7dd3fc"/><path d="M${cx - r * .5} ${cy - r * .8} l ${r * .22} ${r * .3} l ${r * .12} -${r * .1} Z M${cx + r * .6} ${cy - r} l ${r * .25} ${r * .35} l -${r * .4} 0 Z" fill="#fff"/><path d="M${cx} ${cy - r * .05} C ${cx + r * .45} ${cy + r * .5}, ${cx + r * .3} ${cy + r}, ${cx} ${cy + r} C ${cx - r * .3} ${cy + r}, ${cx - r * .45} ${cy + r * .5}, ${cx} ${cy - r * .05} Z" fill="url(#gW)"/>` };
    case "cola": return { defs: "", s: [...Array(14)].map(() => `<circle cx="${cx + (rnd() - .5) * r * 2.4}" cy="${cy + (rnd() - .5) * r * 1.6}" r="${3 + rnd() * r * .14}" fill="none" stroke="#fff" stroke-width="2" opacity=".7"/>`).join("") };
    case "arroz": return { defs: "", s: [...Array(70)].map(() => `<ellipse cx="${cx + (rnd() - .5) * r * 2.6}" cy="${cy + (rnd() - .5) * r * 1.4}" rx="7" ry="3" transform="rotate(${rnd() * 180} ${cx} ${cy})" fill="#fffdf5" stroke="#e4dcc4" stroke-width="1"/>`).join("") };
    case "frijol": return { defs: "", s: `<rect x="${cx - r * 1.2}" y="${cy - r * .8}" width="${r * 2.4}" height="${r * 1.6}" rx="18" fill="#1c1410"/>` + [...Array(60)].map(() => `<ellipse cx="${cx + (rnd() - .5) * r * 2.1}" cy="${cy + (rnd() - .5) * r * 1.3}" rx="9" ry="6" transform="rotate(${rnd() * 180} ${cx} ${cy})" fill="${rnd() > .5 ? "#2b1d18" : "#3a2620"}" stroke="#5a4038" stroke-width="1"/>`).join("") };
    case "galleta": return { defs: g("gG", "#f4c27a", "#b9772f"), s: [0, 1, 2].map(i => `<circle cx="${cx - r * .7 + i * r * .7}" cy="${cy + (i === 1 ? -r * .2 : r * .1)}" r="${r * .55}" fill="url(#gG)" stroke="#9a5b1c" stroke-width="3"/>` + [...Array(6)].map((_, k) => `<circle cx="${cx - r * .7 + i * r * .7 + Math.cos(k) * r * .3}" cy="${cy + (i === 1 ? -r * .2 : r * .1) + Math.sin(k * 2) * r * .3}" r="2.5" fill="#8a4b12"/>`).join("")).join("") };
    case "papas": return { defs: g("gP", "#fff3a3", "#e7b416"), s: [...Array(9)].map((_, i) => `<ellipse cx="${cx + (rnd() - .5) * r * 1.8}" cy="${cy + (rnd() - .5) * r}" rx="${r * .42}" ry="${r * .28}" transform="rotate(${rnd() * 90 - 45} ${cx} ${cy})" fill="url(#gP)" stroke="#c99a10" stroke-width="2"/>`).join("") };
    case "taza": return { defs: "", s: `<path d="M${cx - r} ${cy - r * .2} h ${r * 2} l -${r * .25} ${r * 1.1} h -${r * 1.5} Z" fill="#fff"/><path d="M${cx - r * .9} ${cy - r * .2} h ${r * 1.8}" stroke="#6b3b1b" stroke-width="10"/><path d="M${cx + r} ${cy} c ${r * .5} 0 ${r * .5} ${r * .6} 0 ${r * .6}" stroke="#fff" stroke-width="8" fill="none"/><path d="M${cx - r * .3} ${cy - r * .5} c -10 -20 10 -30 0 -50 M${cx + r * .2} ${cy - r * .5} c -10 -20 10 -30 0 -50" stroke="#fff" stroke-width="4" fill="none" opacity=".7"/>` };
    case "tomate": return { defs: g("gT", "#ff5d47", "#9b1b10"), s: `<circle cx="${cx}" cy="${cy}" r="${r}" fill="url(#gT)"/>${hoja(cx - 20, cy - r + 4, -10, r / 90)}${hoja(cx + 20, cy - r + 4, 190, r / 90)}` };
    case "pez": return { defs: "", s: `<path d="M${cx - r * 1.2} ${cy} C ${cx - r * .4} ${cy - r * .9}, ${cx + r * .6} ${cy - r * .7}, ${cx + r} ${cy} C ${cx + r * .6} ${cy + r * .7}, ${cx - r * .4} ${cy + r * .9}, ${cx - r * 1.2} ${cy} Z M${cx + r * .95} ${cy} l ${r * .5} -${r * .45} v ${r * .9} Z" fill="#93c5fd"/><circle cx="${cx - r * .7}" cy="${cy - r * .12}" r="5" fill="#0f172a"/>` };
    case "burbujas": return { defs: "", s: [...Array(18)].map(() => `<circle cx="${cx + (rnd() - .5) * r * 2.6}" cy="${cy + (rnd() - .5) * r * 1.6}" r="${4 + rnd() * r * .2}" fill="#fff" opacity="${.5 + rnd() * .4}"/>`).join("") };
    default: return { defs: "", s: "" };
  }
}

/** Etiqueta envolvente: ancho = perímetro completo (frente centrado en x = W/2), alto = alto del envase.
 *  o: {W,H, fondo:[c1,c2], franja, marca, marcaColor, linea, detalle, contenido, fig, tapa, base, oscuro} */
export function envolvente(o){
  const W = o.W || 1024, H = o.H || 512, cx = W / 2, fw = o.frente || W * .25, top = o.margenSup || 0, bot = o.margenInf || 0, h = H - top - bot;
  const il = ilustracion(o.fig, cx, top + h * .55, Math.min(fw * .34, h * .2));
  const tc = o.oscuro ? "#111" : "#fff";
  const defs = `<linearGradient id="fondo" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${o.fondo[0]}"/><stop offset="1" stop-color="${o.fondo[1]}"/></linearGradient>` + il.defs;
  let s = `<rect width="${W}" height="${H}" fill="url(#fondo)"/>`;
  if (o.franja) s += `<rect x="0" y="${top + h * .7}" width="${W}" height="${h * .13}" fill="${o.franja}"/>`;
  s += il.s;
  const util = fw * .86;
  s += txt(cx, top + h * .2, o.marca, { t: cabe(o.marca, util, Math.min(fw * .22, h * .13)), c: o.marcaColor || tc, p: 900 });
  if (o.linea) s += txt(cx, top + h * .29, o.linea, { t: cabe(o.linea, util * 1.15, Math.min(fw * .11, h * .065)), c: tc, p: 700 });
  if (o.detalle) s += txt(cx, top + h * .8, o.detalle, { t: cabe(o.detalle, util * 1.15, Math.min(fw * .085, h * .05)), c: o.franja ? "#fff" : tc, p: 600 });
  if (o.contenido) s += txt(cx, top + h * .93, o.contenido, { t: cabe(o.contenido, util, Math.min(fw * .1, h * .06)), c: tc, p: 800 });
  // dorso (en los extremos, que se unen atrás) y costados
  const bw = Math.min(fw * .8, W * .2);
  s += tabla(W * .02, top + h * .12, bw * .9, 6) + barras(W - bw * .95, top + h * .6, bw * .7, h * .12);
  s += txt(W * .25, top + h * .5, o.marca, { t: fw * .12, c: o.marcaColor || tc, p: 900, extra: `transform="rotate(-90 ${W * .25} ${top + h * .5})"` });
  s += txt(W * .75, top + h * .5, "Hecho en Costa Rica", { t: fw * .07, c: tc, p: 600, extra: `transform="rotate(-90 ${W * .75} ${top + h * .5})"` });
  if (o.tapa) s += `<rect x="0" y="0" width="${W}" height="${Math.max(6, top)}" fill="${o.tapa}"/>`;
  if (o.base) s += `<rect x="0" y="${H - Math.max(6, bot)}" width="${W}" height="${Math.max(6, bot)}" fill="${o.base}"/>`;
  return svg(W, H, s, defs);
}
/** Atlas de caja (BoxGeometry): fila superior frente | costado | dorso | costado; fila inferior tapa y fondo. */
export function atlasCaja(o){
  const W = 1024, H = 1024, fondo = `<linearGradient id="f" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${o.fondo[0]}"/><stop offset="1" stop-color="${o.fondo[1]}"/></linearGradient>`;
  const panel = (x, y, w, h, frente) => {
    const il = frente ? ilustracion(o.fig, x + w / 2, y + h * .58, Math.min(w, h) * .2) : { defs: "", s: "" };
    return { defs: il.defs, s: `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="url(#f)"/>` + (o.franja ? `<rect x="${x}" y="${y + h * .78}" width="${w}" height="${h * .1}" fill="${o.franja}"/>` : "") + il.s +
      txt(x + w / 2, y + h * .2, o.marca, { t: cabe(o.marca, w * .9, Math.min(w * .17, h * .12)), c: o.marcaColor || "#fff", p: 900 }) +
      (frente ? txt(x + w / 2, y + h * .3, o.linea || "", { t: cabe(o.linea || "", w * .92, Math.min(w * .085, h * .06)), c: "#fff", p: 700 }) + txt(x + w / 2, y + h * .85, o.detalle || "", { t: cabe(o.detalle || "", w * .92, Math.min(w * .065, h * .05)), c: "#fff", p: 600 }) + txt(x + w / 2, y + h * .95, o.contenido || "", { t: Math.min(w * .075, h * .05), c: "#fff", p: 800 }) : tabla(x + w * .1, y + h * .35, w * .8, 5) + barras(x + w * .2, y + h * .8, w * .5, h * .08)) };
  };
  const a = panel(0, 0, 512, 640, true), b = panel(512, 0, 512, 640, false), c = panel(0, 640, 512, 384, false), d = panel(512, 640, 512, 384, false);
  return svg(W, H, a.s + b.s + c.s + d.s, fondo + a.defs);
}
// Regiones del atlas de caja en UV de three (v hacia arriba): [u0,v0,u1,v1]
export const RECT_CAJA = { frente: [0, .375, .5, 1], dorso: [.5, .375, 1, 1], lado: [0, 0, .5, .375], tapa: [.5, 0, 1, .375] };

/** Tira de precios para el borde de los estantes: 8 filas de 64 px, cada una cubre 1,25 m. */
export function tiraPrecios(){
  const W = 2048, H = 512; let s = `<rect width="${W}" height="${H}" fill="#2b2f33"/>`;
  const nombres = ["Arroz Granovivo 1,8 kg", "Frijol Del Surco 900 g", "Jugo Naranjal 1 L", "Agua Montecielo 600 ml", "Refresco Fizzo 2 L", "Galletas Doña Tere", "Papas Crujis 150 g", "Café Altura Brava", "Té Hoja Fresca 500 ml", "Aceite Girasol Dorado", "Atún Puntarenito", "Spaghetti Trigal"];
  for (let f = 0; f < 8; f++){ let x = 30 + rnd() * 80;
    while (x < W - 150){ const oferta = rnd() < .14, w = 128;
      const precio = "₡" + (Math.round((400 + rnd() * 3200) / 5) * 5).toLocaleString("es-CR").replace(/\s/g, ".");
      s += `<rect x="${x}" y="${f * 64 + 4}" width="${w}" height="56" rx="3" fill="${oferta ? "#ffd400" : "#fbfbf7"}"/>` +
        txt(x + 6, f * 64 + 17, nombres[Math.floor(rnd() * nombres.length)], { t: 10, c: "#222", a: "start", p: 600 }) +
        txt(x + w - 8, f * 64 + 47, precio, { t: 25, c: oferta ? "#c1121f" : "#111", a: "end", p: 900 }) +
        `<rect x="${x + 6}" y="${f * 64 + 36}" width="34" height="14" fill="#fff"/>` + [...Array(12)].map((_, i) => `<rect x="${x + 7 + i * 2.7}" y="${f * 64 + 37}" width="${1 + (i % 3 === 0)}" height="12" fill="#111"/>`).join("");
      x += w + 40 + rnd() * 70; } }
  return svg(W, H, s);
}
/** Panel perforado (fondo de las góndolas). */
export function perforado(){ return svg(512, 512, `<rect width="512" height="512" fill="#e9e9e4"/><rect width="512" height="512" fill="url(#p)"/>`, `<pattern id="p" width="16" height="16" patternUnits="userSpaceOnUse"><circle cx="8" cy="8" r="2.6" fill="#6b6d6f"/></pattern>`); }

// ---------- rótulos y afiches de la tienda (texturas independientes) ----------
const VERDE = "#17663a", AMARILLO = "#f5c400";
export function logoCanasta(x, y, s){ return `<g transform="translate(${x},${y}) scale(${s})"><path d="M-60 -10 h120 l-14 58 h-92 Z" fill="${AMARILLO}"/><path d="M-60 -10 h120" stroke="#fff" stroke-width="8"/><path d="M-40 -12 C -40 -60, 40 -60, 40 -12" stroke="${AMARILLO}" stroke-width="9" fill="none"/>` +
  [-36, -12, 12, 36].map(xx => `<path d="M${xx} 0 v40" stroke="${VERDE}" stroke-width="6"/>`).join("") + `<path d="M-50 16 h100" stroke="${VERDE}" stroke-width="6"/></g>`; }
export function rotuloFachada(){ const W = 2048, H = 400;
  return svg(W, H, `<rect width="${W}" height="${H}" rx="24" fill="${VERDE}"/><rect x="14" y="14" width="${W - 28}" height="${H - 28}" rx="18" fill="none" stroke="${AMARILLO}" stroke-width="8"/>` + logoCanasta(250, 190, 2.1) +
    txt(1180, 175, "SUPERMERCADO", { t: 96, c: "#fff", p: 800, ls: 12 }) + txt(1180, 320, "LA CANASTA", { t: 150, c: AMARILLO, p: 900, ls: 6 })); }
export const PASILLOS = { 1: "Limpieza · Papel", 2: "Hogar · Mascotas", 3: "Aceites · Enlatados", 4: "Pastas · Salsas", 5: "Cereales · Café", 6: "Arroz · Frijoles · Granos", 7: "Bebidas · Jugos · Aguas", 8: "Snacks · Galletas" };
export function rotuloPasillo(n){ const W = 1024, H = 320;
  return svg(W, H, `<rect width="${W}" height="${H}" rx="16" fill="${VERDE}"/><circle cx="160" cy="160" r="110" fill="${AMARILLO}"/>` + txt(160, 205, n, { t: 140, c: VERDE, p: 900 }) +
    txt(300, 120, "PASILLO", { t: 44, c: AMARILLO, p: 800, a: "start", ls: 6 }) + PASILLOS[n].split(" · ").map((p, i, a) => txt(300, 190 + i * (a.length > 2 ? 52 : 70), p.toUpperCase(), { t: a.length > 2 ? 46 : 62, c: "#fff", p: 800, a: "start" })).join("")); }
export function rotuloCajas(){ const W = 1024, H = 1024; let s = "";
  for (let i = 0; i < 4; i++){ const x = (i % 2) * 512, y = Math.floor(i / 2) * 512;
    s += `<rect x="${x}" y="${y}" width="512" height="512" fill="${VERDE}"/><rect x="${x + 16}" y="${y + 16}" width="480" height="480" rx="20" fill="none" stroke="${AMARILLO}" stroke-width="10"/>` + txt(x + 256, y + 140, "CAJA", { t: 80, c: "#fff", p: 800, ls: 10 }) + txt(x + 256, y + 410, i + 1, { t: 280, c: AMARILLO, p: 900 }); }
  return svg(W, H, s); }
export function afiche(tipo){ const W = 768, H = 1024;
  if (tipo === "oferta") return svg(W, H, `<rect width="${W}" height="${H}" fill="${AMARILLO}"/><rect y="0" width="${W}" height="250" fill="#c1121f"/>` + txt(W / 2, 175, "¡OFERTA!", { t: 150, c: "#fff", p: 900 }) +
    ilustracion("arroz", W / 2, 470, 150).s + txt(W / 2, 700, "Arroz Granovivo 1,8 kg", { t: 52, c: "#222", p: 800 }) + txt(W / 2, 880, "₡1.995", { t: 170, c: "#c1121f", p: 900 }) + txt(W / 2, 980, "Válido hasta agotar existencias", { t: 30, c: "#333", p: 600 }));
  if (tipo === "frescos") return svg(W, H, `<rect width="${W}" height="${H}" fill="${VERDE}"/>` + ilustracion("frutas", W / 2, 420, 220).defs.replace(/^/, "") + `<g>${ilustracion("frutas", W / 2, 420, 200).s}</g>` +
    txt(W / 2, 140, "FRUTAS Y", { t: 90, c: AMARILLO, p: 900 }) + txt(W / 2, 240, "VERDURAS", { t: 90, c: AMARILLO, p: 900 }) + txt(W / 2, 760, "Frescas todos", { t: 70, c: "#fff", p: 800 }) + txt(W / 2, 850, "los días", { t: 70, c: "#fff", p: 800 }) + logoCanasta(W / 2, 950, .9), ilustracion("frutas", 0, 0, 1).defs);
  if (tipo === "horario") return svg(W, H, `<rect width="${W}" height="${H}" fill="#fff"/><rect width="${W}" height="200" fill="${VERDE}"/>` + logoCanasta(140, 100, 1) + txt(470, 125, "La Canasta", { t: 70, c: "#fff", p: 900 }) +
    txt(W / 2, 330, "HORARIO", { t: 80, c: VERDE, p: 900, ls: 6 }) + txt(W / 2, 450, "Lunes a domingo", { t: 56, c: "#222", p: 700 }) + txt(W / 2, 540, "7:00 a. m. – 9:00 p. m.", { t: 56, c: "#222", p: 800 }) +
    txt(W / 2, 700, "Aceptamos tarjetas", { t: 44, c: "#444", p: 600 }) + txt(W / 2, 770, "y pago por transferencia", { t: 44, c: "#444", p: 600 }));
  if (tipo === "latas") return svg(W, H, `<rect width="${W}" height="${H}" fill="#c1121f"/>` + txt(W / 2, 200, "2 x 1", { t: 220, c: AMARILLO, p: 900 }) + [-1, 0, 1].map(i => `<g transform="translate(${W / 2 + i * 150 - 55},${380 + Math.abs(i) * 30})"><rect width="110" height="210" rx="18" fill="#e01e1e" stroke="#fff" stroke-width="6"/><rect y="0" width="110" height="22" rx="10" fill="#cfd3d8"/><text x="55" y="125" font-family="Inter" font-size="34" font-weight="900" fill="#fff" text-anchor="middle">Fizzo</text></g>`).join("") + txt(W / 2, 800, "Galletas Doña Tere", { t: 58, c: "#fff", p: 800 }) + txt(W / 2, 900, "en paquetes seleccionados", { t: 40, c: "#fff", p: 600 }));
  return svg(W, H, `<rect width="${W}" height="${H}" fill="#c1121f"/>` + txt(W / 2, 200, "2 x 1", { t: 220, c: AMARILLO, p: 900 }) + ilustracion("galleta", W / 2, 520, 160).s + txt(W / 2, 800, "Galletas Doña Tere", { t: 58, c: "#fff", p: 800 }) + txt(W / 2, 900, "en paquetes seleccionados", { t: 40, c: "#fff", p: 600 }), ilustracion("galleta", 0, 0, 1).defs);
}
export function senalPisoMojado(){ const W = 512, H = 1024;
  return svg(W, H, `<rect width="${W}" height="${H}" fill="#ffd200"/><rect x="40" y="150" width="${W - 80}" height="70" fill="#111"/>` + txt(W / 2, 205, "¡CUIDADO!", { t: 56, c: "#ffd200", p: 900 }) +
    `<path d="M${W / 2} 290 L ${W / 2 + 170} 590 L ${W / 2 - 170} 590 Z" fill="#ffd200" stroke="#111" stroke-width="22" stroke-linejoin="round"/>` +
    `<g transform="translate(${W / 2 - 10},470)" fill="#111"><circle cx="18" cy="-90" r="18"/><path d="M8 -66 l 34 46 l -30 6 l 30 42 l -14 8 l -36 -44 l 4 -30 l -40 30 l -10 -12 Z"/><path d="M-60 70 h130" stroke="#111" stroke-width="10"/><path d="M-50 60 c 20 -10 40 -10 60 0" stroke="#111" stroke-width="6" fill="none"/></g>` +
    txt(W / 2, 700, "PISO", { t: 110, c: "#111", p: 900 }) + txt(W / 2, 820, "MOJADO", { t: 110, c: "#111", p: 900 }) + txt(W / 2, 900, "CAUTION · WET FLOOR", { t: 30, c: "#111", p: 700 })); }
export function placaBodega(t1, t2){ return svg(512, 256, `<rect width="512" height="256" rx="14" fill="#f4f4f0"/><rect x="10" y="10" width="492" height="236" rx="10" fill="none" stroke="#b10f1f" stroke-width="8"/>` + txt(256, t2 ? 112 : 160, t1, { t: cabe(t1, 460, t2 ? 64 : 92), c: "#b10f1f", p: 900 }) + (t2 ? txt(256, 190, t2, { t: cabe(t2, 460, 44), c: "#222", p: 800 }) : "")); }
export function placaVehiculo(){ return svg(512, 176, `<rect width="512" height="176" rx="12" fill="#f8f8f8" stroke="#123c8c" stroke-width="8"/><rect x="8" y="8" width="496" height="34" fill="#123c8c"/>` + txt(256, 34, "COSTA RICA", { t: 26, c: "#fff", p: 800, ls: 6 }) + txt(256, 140, "BRT 482", { t: 96, c: "#111", p: 800, ls: 6 })); }
export function calcaPuerta(){ return svg(1024, 256, txt(512, 110, "BIENVENIDOS", { t: 92, c: "#fff", p: 800, ls: 14, o: .92 }) + txt(512, 200, "Supermercado La Canasta", { t: 56, c: "#fff", p: 600, o: .85 })); }
export function cajaCarton(marca, linea, color){ return svg(1024, 512, `<rect width="1024" height="512" fill="#b98a55"/><rect width="1024" height="512" fill="url(#k)" opacity=".25"/>` +
  [0, 512].map(x => `<rect x="${x + 30}" y="40" width="452" height="430" rx="12" fill="none" stroke="${color}" stroke-width="8"/>` + txt(x + 256, 190, marca, { t: 96, c: color, p: 900 }) + txt(x + 256, 290, linea, { t: 46, c: "#2b2117", p: 800 }) + txt(x + 256, 400, "↑ ESTE LADO ARRIBA", { t: 30, c: "#2b2117", p: 700 })).join(""),
  `<pattern id="k" width="8" height="8" patternUnits="userSpaceOnUse"><path d="M0 4 h8" stroke="#6b4a2a" stroke-width="1"/></pattern>`); }
