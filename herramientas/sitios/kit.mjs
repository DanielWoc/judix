// Utilidades para modelar objetos en metros con three.js y exportarlos como GLB (glTF 2.0, materiales PBR).
// Las coordenadas UV se escriben con la convención de three (v hacia arriba) y se invierten al exportar.
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import sharp from "sharp";
import { Document, NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS, KHRMaterialsClearcoat } from "@gltf-transform/extensions";
import { dedup, prune, weld, textureCompress, reorder, quantize, meshopt } from "@gltf-transform/functions";
import { MeshoptEncoder } from "meshoptimizer";

export { THREE };
await MeshoptEncoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ "meshopt.encoder": MeshoptEncoder });

// ---------- color ----------
export const lin = c => { const f = v => { v /= 255; return v <= .04045 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); };
  return [f((c >> 16) & 255), f((c >> 8) & 255), f(c & 255)]; };

// ---------- geometría ----------
const plano = g => (g.index ? g.toNonIndexed() : g);
/** Aplica posición, rotación (Euler XYZ, radianes) y escala; devuelve una geometría no indexada. */
export function T(g, p = [0, 0, 0], r = [0, 0, 0], s = 1){
  g = plano(g);
  const S = Array.isArray(s) ? s : [s, s, s];
  g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)), new THREE.Vector3(...S)));
  return g;
}
export const unir = gs => { const l = gs.flat().filter(Boolean).map(g => { g = plano(g); if (!g.attributes.uv) g.setAttribute("uv", new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2)); if (!g.attributes.normal) g.computeVertexNormals(); for (const k of Object.keys(g.attributes)) if (!["position", "normal", "uv"].includes(k)) g.deleteAttribute(k); g.clearGroups(); return g; }); return l.length ? mergeGeometries(l) : null; };
export const caja = (w, h, d, r = 0, seg = 2) => r > 0 ? new RoundedBoxGeometry(w, h, d, seg, r) : new THREE.BoxGeometry(w, h, d);
export const cil = (rt, rb, h, n = 16, abierto = false) => new THREE.CylinderGeometry(rt, rb, h, n, 1, abierto);
/** Tubo a lo largo de puntos [x,y,z]. */
export function tubo(pts, r, n = 8, seg){ const c = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p)), false, "catmullrom", 0);
  return new THREE.TubeGeometry(c, seg || Math.max(2, pts.length * (pts.length > 2 ? 8 : 1)), r, n, false); }
/** Barra recta entre dos puntos. */
export function barra(a, b, r, n = 8){ const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), L = A.distanceTo(B);
  const g = new THREE.CylinderGeometry(r, r, L, n, 1, true); const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize());
  g.applyMatrix4(new THREE.Matrix4().compose(A.clone().add(B).multiplyScalar(.5), q, new THREE.Vector3(1, 1, 1))); return plano(g); }
/** Torno: perfil [[r,y],...] de abajo arriba. v = altura normalizada; u = ángulo, con u = 0,5 hacia +z (el frente). */
export function torno(perfil, n = 32, u0 = 0, u1 = 1){
  const g = new THREE.LatheGeometry(perfil.map(([r, y]) => new THREE.Vector2(Math.max(r, 1e-4), y)), n, Math.PI + u0 * Math.PI * 2, (u1 - u0) * Math.PI * 2);
  const ys = perfil.map(p => p[1]), y0 = Math.min(...ys), y1 = Math.max(...ys), P = g.attributes.position, U = g.attributes.uv;
  for (let i = 0; i < P.count; i++) U.setY(i, (P.getY(i) - y0) / (y1 - y0 || 1));
  return g;
}
/** Prisma vertical de sección cerrada (puntos [x,z] en sentido antihorario visto desde arriba).
 *  u recorre el perímetro empezando en el centro de la cara trasera, de modo que la cara frontal (+z) queda centrada en u = 0,5. */
export function prisma(sec, h, { tapas = true, y0 = 0, capUV = [.5, .996], baseUV = [.5, .004] } = {}){
  // reordenar para empezar en el punto con z mínima (atrás) más cercano a x = 0
  let k = 0; sec.forEach((p, i) => { if (p[1] < sec[k][1] - 1e-6 || (Math.abs(p[1] - sec[k][1]) < 1e-6 && Math.abs(p[0]) < Math.abs(sec[k][0]))) k = i; });
  const s = [...sec.slice(k), ...sec.slice(0, k)], n = s.length;
  const lon = [0]; for (let i = 1; i <= n; i++){ const a = s[i - 1], b = s[i % n]; lon.push(lon[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1])); }
  const P = lon[n], pos = [], nor = [], uv = [];
  const tri = (a, b, c) => { pos.push(...a.p, ...b.p, ...c.p); nor.push(...a.n, ...b.n, ...c.n); uv.push(...a.uv, ...b.uv, ...c.uv); };
  // normales suavizadas por vértice
  const N = s.map((p, i) => { const a = s[(i - 1 + n) % n], b = s[(i + 1) % n]; const tx = b[0] - a[0], tz = b[1] - a[1], l = Math.hypot(tx, tz) || 1; return [tz / l, 0, -tx / l]; });
  for (let i = 0; i < n; i++){
    const j = (i + 1) % n, a = s[i], b = s[j], ua = 1 - lon[i] / P, ub = 1 - lon[i + 1] / P;
    const v = (x, z, y, nn, u, vv) => ({ p: [x, y, z], n: nn, uv: [u, vv] });
    const A0 = v(a[0], a[1], y0, N[i], ua, 0), B0 = v(b[0], b[1], y0, N[j], ub, 0), A1 = v(a[0], a[1], y0 + h, N[i], ua, 1), B1 = v(b[0], b[1], y0 + h, N[j], ub, 1);
    tri(A0, A1, B1); tri(A0, B1, B0);
  }
  // asegurar orientación correcta (normales hacia fuera)
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  const partes = [corregirCaras(g)];
  if (tapas){
    const cx = s.reduce((a, p) => a + p[0], 0) / n, cz = s.reduce((a, p) => a + p[1], 0) / n;
    const top = [], bot = [];
    for (let i = 0; i < n; i++){ const a = s[i], b = s[(i + 1) % n];
      top.push(cx, y0 + h, cz, a[0], y0 + h, a[1], b[0], y0 + h, b[1]); bot.push(cx, y0, cz, b[0], y0, b[1], a[0], y0, a[1]); }
    const mk = (arr, ny, uvc) => { const t = new THREE.BufferGeometry(); t.setAttribute("position", new THREE.Float32BufferAttribute(arr, 3));
      t.setAttribute("normal", new THREE.Float32BufferAttribute(Array(arr.length / 3).fill([0, ny, 0]).flat(), 3));
      t.setAttribute("uv", new THREE.Float32BufferAttribute(Array(arr.length / 3).fill(uvc).flat(), 2)); return corregirCaras(t); };
    partes.push(mk(top, 1, capUV), mk(bot, -1, baseUV));
  }
  return unir(partes);
}
/** Invierte los triángulos cuya cara geométrica contradice la normal declarada. */
function corregirCaras(g){
  const p = g.attributes.position.array, n = g.attributes.normal.array, uv = g.attributes.uv && g.attributes.uv.array;
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), m = new THREE.Vector3();
  for (let i = 0; i < p.length; i += 9){
    a.fromArray(p, i); b.fromArray(p, i + 3); c.fromArray(p, i + 6);
    const f = b.clone().sub(a).cross(c.clone().sub(a)); m.set(n[i] + n[i + 3] + n[i + 6], n[i + 1] + n[i + 4] + n[i + 7], n[i + 2] + n[i + 5] + n[i + 8]);
    if (f.dot(m) < 0){ for (let k = 0; k < 3; k++){ const t = p[i + 3 + k]; p[i + 3 + k] = p[i + 6 + k]; p[i + 6 + k] = t; const u = n[i + 3 + k]; n[i + 3 + k] = n[i + 6 + k]; n[i + 6 + k] = u; }
      if (uv){ const j = (i / 3) * 2; for (let k = 0; k < 2; k++){ const t = uv[j + 2 + k]; uv[j + 2 + k] = uv[j + 4 + k]; uv[j + 4 + k] = t; } } }
  }
  return g;
}
/** Sección de rectángulo redondeado [x,z] (antihorario), centrada. */
export function rectRed(w, d, r, seg = 4){
  r = Math.min(r, w / 2 - 1e-4, d / 2 - 1e-4); const pts = [];
  const esq = [[w / 2 - r, d / 2 - r, 0], [-w / 2 + r, d / 2 - r, Math.PI / 2], [-w / 2 + r, -d / 2 + r, Math.PI], [w / 2 - r, -d / 2 + r, Math.PI * 1.5]];
  for (const [cx, cz, a0] of esq) for (let i = 0; i <= seg; i++){ const a = a0 + (i / seg) * Math.PI / 2; pts.push([cx + Math.cos(a) * r, cz + Math.sin(a) * r]); }
  return pts;
}
/** Recipiente abierto (balde, canasta): paredes exterior e interior, borde y fondo. Base en y = 0. */
export function recipiente(w, d, h, r, t, ahusado = .9, seg = 4){
  const ext = rectRed(w, d, r, seg), inn = rectRed(w - 2 * t, d - 2 * t, Math.max(r - t, .002), seg), n = ext.length;
  const pos = [], nor = [];
  const P = (q, y, k) => [q[0] * k, y, q[1] * k];
  for (let i = 0; i < n; i++){ const j = (i + 1) % n;
    // exterior (estrecha hacia abajo)
    const a0 = P(ext[i], 0, ahusado), b0 = P(ext[j], 0, ahusado), a1 = P(ext[i], h, 1), b1 = P(ext[j], h, 1);
    pos.push(...a0, ...a1, ...b1, ...a0, ...b1, ...b0);
    const ia0 = P(inn[i], t, ahusado), ib0 = P(inn[j], t, ahusado), ia1 = P(inn[i], h, 1), ib1 = P(inn[j], h, 1);
    pos.push(...ia0, ...ib1, ...ia1, ...ia0, ...ib0, ...ib1);
    pos.push(...a1, ...ia1, ...ib1, ...a1, ...ib1, ...b1); // borde
    pos.push(0, 0, 0, ...a0, ...b0); pos.push(0, t, 0, ...ib0, ...ia0); // fondos
  }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals();
  const uv = new Float32Array(g.attributes.position.count * 2); const p = g.attributes.position;
  for (let i = 0; i < p.count; i++){ uv[i * 2] = (p.getX(i) / w + .5); uv[i * 2 + 1] = p.getY(i) / h; }
  g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  return g;
}
/** Reasigna las UV de cada cara de una BoxGeometry (orden +x,-x,+y,-y,+z,-z) a rectángulos [u0,v0,u1,v1] del atlas. */
export function cajaAtlas(w, h, d, rects){
  const g = new THREE.BoxGeometry(w, h, d).toNonIndexed(), U = g.attributes.uv;
  for (let f = 0; f < 6; f++){ const r = rects[f] || rects[4]; for (let k = 0; k < 6; k++){ const i = f * 6 + k; U.setXY(i, r[0] + U.getX(i) * (r[2] - r[0]), r[1] + U.getY(i) * (r[3] - r[1])); } }
  return g;
}
/** Superficie de almohada (bolsa de snacks): dos láminas abombadas selladas arriba y abajo. Frente +z. */
export function almohada(w, h, t, nx = 14, ny = 18){
  const g = new THREE.BufferGeometry(), pos = [], uv = [], idx = [];
  for (const lado of [1, -1]){ const base = pos.length / 3;
    for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++){ const u = i / nx, v = j / ny;
      const sello = v < .06 || v > .94 ? 0 : 1, inf = Math.pow(Math.sin(Math.PI * u), .55) * Math.pow(Math.sin(Math.PI * Math.min(1, Math.max(0, (v - .06) / .88))), .45);
      pos.push((u - .5) * w * (1 - .05 * inf), v * h, lado * (t / 2) * inf * sello + lado * .0008);
      uv.push(lado > 0 ? .25 + u * .5 : .25 + (1 - u) * .5, v); }
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++){ const a = base + j * (nx + 1) + i, b = a + 1, c = a + nx + 1, d = c + 1;
      if (lado > 0) idx.push(a, b, d, a, d, c); else idx.push(a, d, b, a, c, d); } }
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  return g;
}

// ---------- texturas ----------
export async function svgPNG(svg, w, h){ return sharp(Buffer.from(svg), { density: 96 }).resize(w, h, { fit: "fill" }).png().toBuffer(); }
export async function rasterWebp(svg, w, h, archivo, q = 86){ await sharp(Buffer.from(svg), { density: 96 }).resize(w, h, { fit: "fill" }).webp({ quality: q }).toFile(archivo); }
/** Ruido en escala de grises (para mapas de rugosidad/desgaste), como PNG. */
export async function ruidoPNG(w, h, base, amp, semilla = 1, escala = 1){
  let s = semilla; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const b = Buffer.alloc(w * h * 3);
  const val = new Float32Array(w * h); for (let i = 0; i < w * h; i++) val[i] = rnd();
  // suavizado simple
  const out = new Float32Array(w * h), R = Math.max(1, Math.round(escala));
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++){ let a = 0, c = 0; for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++){ a += val[((y + dy + h) % h) * w + ((x + dx + w) % w)]; c++; } out[y * w + x] = a / c; }
  for (let i = 0; i < w * h; i++){ const v = Math.max(0, Math.min(255, Math.round((base + (out[i] - .5) * amp * 2) * 255))); b[i * 3] = 255; b[i * 3 + 1] = v; b[i * 3 + 2] = 0; }
  return sharp(b, { raw: { width: w, height: h, channels: 3 } }).png().toBuffer();
}

// ---------- documento glTF ----------
export class Modelo {
  constructor(nombre){ this.nombre = nombre; this.doc = new Document(); this.buf = this.doc.createBuffer(); this.escena = this.doc.createScene(nombre); this.doc.getRoot().setDefaultScene(this.escena); this.mats = new Map(); this.tex = new Map(); }
  textura(clave, png){ if (!this.tex.has(clave)) this.tex.set(clave, this.doc.createTexture(clave).setImage(png).setMimeType("image/png")); return this.tex.get(clave); }
  /** o: {color, rough, metal, mapa(png), orm(png con G=rugosidad,B=metal), normal(png), emisivo, emisivoInt, alfa, mezcla, doble, barniz} */
  material(nombre, o = {}){
    if (this.mats.has(nombre)) return this.mats.get(nombre);
    const m = this.doc.createMaterial(nombre).setBaseColorFactor([...lin(o.color ?? 0xffffff), o.alfa ?? 1]).setRoughnessFactor(o.rough ?? .6).setMetallicFactor(o.metal ?? 0);
    if (o.mapa) m.setBaseColorTexture(this.textura(nombre + "_color", o.mapa));
    if (o.orm) m.setMetallicRoughnessTexture(this.textura(nombre + "_orm", o.orm));
    if (o.normal) m.setNormalTexture(this.textura(nombre + "_normal", o.normal));
    if (o.emisivo != null){ m.setEmissiveFactor(lin(o.emisivo)); if (o.mapaEmisivo) m.setEmissiveTexture(this.textura(nombre + "_emis", o.mapaEmisivo)); }
    if (o.mezcla) m.setAlphaMode("BLEND"); else if (o.recorte) m.setAlphaMode("MASK").setAlphaCutoff(o.recorte);
    if (o.doble) m.setDoubleSided(true);
    if (o.barniz){ const ext = this.doc.createExtension(KHRMaterialsClearcoat); m.setExtension("KHR_materials_clearcoat", ext.createClearcoat().setClearcoatFactor(o.barniz).setClearcoatRoughnessFactor(o.barnizRough ?? .08)); }
    this.mats.set(nombre, m); return m;
  }
  primitiva(geo, mat){
    geo = plano(geo); if (!geo.attributes.normal) geo.computeVertexNormals();
    const acc = (tipo, arr) => this.doc.createAccessor().setType(tipo).setArray(arr).setBuffer(this.buf);
    const uv = geo.attributes.uv ? new Float32Array(geo.attributes.uv.array) : new Float32Array(geo.attributes.position.count * 2);
    for (let i = 1; i < uv.length; i += 2) uv[i] = 1 - uv[i];
    return this.doc.createPrimitive().setMaterial(mat)
      .setAttribute("POSITION", acc("VEC3", new Float32Array(geo.attributes.position.array)))
      .setAttribute("NORMAL", acc("VEC3", new Float32Array(geo.attributes.normal.array)))
      .setAttribute("TEXCOORD_0", acc("VEC2", uv));
  }
  /** partes: [[geometría o lista de geometrías, material], ...]. Devuelve el nodo. */
  nodo(nombre, partes, { p, r, padre } = {}){
    const malla = this.doc.createMesh(nombre);
    for (const [g, m] of partes){ const geo = Array.isArray(g) ? unir(g) : g; if (geo) malla.addPrimitive(this.primitiva(geo, m)); }
    const n = this.doc.createNode(nombre).setMesh(malla);
    if (p) n.setTranslation(p); if (r) n.setRotation(new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)).toArray());
    (padre || this.escena).addChild(n); return n;
  }
  grupo(nombre, { p, r, padre } = {}){ const n = this.doc.createNode(nombre); if (p) n.setTranslation(p); if (r) n.setRotation(new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)).toArray()); (padre || this.escena).addChild(n); return n; }
  async guardar(archivo, tex = 1024){
    await this.doc.transform(dedup(), prune(), weld(), textureCompress({ encoder: sharp, targetFormat: "webp", resize: [tex, tex], quality: 84 }), reorder({ encoder: MeshoptEncoder }), quantize(), meshopt({ encoder: MeshoptEncoder, level: "medium" }));
    await io.write(archivo, this.doc);
  }
}
