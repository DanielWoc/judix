// Reduce un árbol de Poly Haven (CC0) para tiempo real:
//  - follaje: conserva una fracción de los racimos de hojas (componentes conexas) y los agranda un poco para mantener la copa;
//  - ramas y tronco: simplificación de malla (meshoptimizer);
//  - hojas en modo recorte (MASK) para que proyecten sombra y no tengan problemas de orden.
// Uso: node arbol.mjs <origen.gltf> <destino.glb> <fracciónHojas> <ratioRamas> <ratioTronco> [texturas]
import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import { dedup, prune, weld, simplify, simplifyPrimitive, textureCompress, reorder, quantize, meshopt } from "@gltf-transform/functions";
import { MeshoptEncoder, MeshoptSimplifier } from "meshoptimizer";
import sharp from "sharp";
const [src, dst, fHojas = ".04", rRamas = ".03", rTronco = ".12", tex = "512"] = process.argv.slice(2);
await MeshoptEncoder.ready; await MeshoptSimplifier.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ "meshopt.encoder": MeshoptEncoder });
const doc = await io.read(src);
let semilla = 7; const rnd = () => (semilla = (semilla * 16807) % 2147483647) / 2147483647;

function ralear(prim, frac, agrandar, conservarMayores = 0){
  const pos = prim.getAttribute("POSITION").getArray(), idx = prim.getIndices().getArray(), nv = pos.length / 3, nt = idx.length / 3;
  const padre = new Int32Array(nv); for (let i = 0; i < nv; i++) padre[i] = i;
  const raiz = a => { while (padre[a] !== a){ padre[a] = padre[padre[a]]; a = padre[a]; } return a; };
  for (let t = 0; t < nt; t++){ const a = raiz(idx[t * 3]), b = raiz(idx[t * 3 + 1]), c = raiz(idx[t * 3 + 2]); padre[b] = a; padre[c] = a; }
  // tamaño de cada componente: las ramas principales (las mayores) se conservan siempre
  const caja = new Map(); for (let v = 0; v < nv; v++){ const r = raiz(v); const c = caja.get(r) || [1e9, 1e9, 1e9, -1e9, -1e9, -1e9]; for (let k = 0; k < 3; k++){ c[k] = Math.min(c[k], pos[v * 3 + k]); c[k + 3] = Math.max(c[k + 3], pos[v * 3 + k]); } caja.set(r, c); }
  const tam = r => { const c = caja.get(r); return Math.hypot(c[3] - c[0], c[4] - c[1], c[5] - c[2]); };
  let umbral = Infinity; if (conservarMayores > 0){ const t = [...caja.keys()].map(tam).sort((a, b) => b - a); umbral = t[Math.min(t.length - 1, conservarMayores)]; }
  const guardar = new Map(); const nuevos = [];
  for (let t = 0; t < nt; t++){ const r = raiz(idx[t * 3]); let k = guardar.get(r); if (k === undefined){ k = tam(r) >= umbral || rnd() < frac; guardar.set(r, k); } if (k) nuevos.push(idx[t * 3], idx[t * 3 + 1], idx[t * 3 + 2]); }
  // agrandar cada racimo conservado alrededor de su centro
  const suma = new Map();
  for (const v of new Set(nuevos)){ const r = raiz(v); const s = suma.get(r) || [0, 0, 0, 0]; s[0] += pos[v * 3]; s[1] += pos[v * 3 + 1]; s[2] += pos[v * 3 + 2]; s[3]++; suma.set(r, s); }
  for (const v of new Set(nuevos)){ const s = suma.get(raiz(v)); for (let k = 0; k < 3; k++) pos[v * 3 + k] = s[k] / s[3] + (pos[v * 3 + k] - s[k] / s[3]) * agrandar; }
  prim.getIndices().setArray(new Uint32Array(nuevos));
  console.log(`  follaje: ${nt} → ${nuevos.length / 3} triángulos (${guardar.size} racimos)`);
}
for (const m of doc.getRoot().listMeshes()) for (const p of m.listPrimitives()){
  const mat = p.getMaterial(), n = (mat?.getName() || "").toLowerCase();
  if (/leaves|leaf|hojas/.test(n)){ ralear(p, +fHojas, 1 + (1 / Math.sqrt(+fHojas) - 1) * .22); mat.setAlphaMode("MASK"); mat.setAlphaCutoff(.5); mat.setDoubleSided(true); }
  else if (/branch|rama/.test(n) && process.env.RAMITAS) ralear(p, +process.env.RAMITAS, 1, 60);
}
await doc.transform(prune(), dedup(), weld());
// simplificación separada de ramas y tronco
for (const m of doc.getRoot().listMeshes()) for (const p of m.listPrimitives()){
  const n = (p.getMaterial()?.getName() || "").toLowerCase(); const r = /trunk|bark|tronco/.test(n) ? +rTronco : /branch|rama/.test(n) ? +rRamas : 1;
  if (r < 1){ const antes = p.getIndices().getCount() / 3;     p.setExtras({ ratio: r }); console.log(`  ${n}: ${antes} triángulos, ratio ${r}`); }
}
// simplificación primitivo por primitivo, cada uno con su propia razón
for (const p of doc.getRoot().listMeshes().flatMap(m => m.listPrimitives())){ const r = p.getExtras()?.ratio; if (r){ simplifyPrimitive(p, { simplifier: MeshoptSimplifier, ratio: r, error: .02 }); p.setExtras({}); } }
for (const p of doc.getRoot().listMeshes().flatMap(m => m.listPrimitives())) console.log(`  ${p.getMaterial()?.getName()}: ${p.getIndices().getCount() / 3} triángulos finales`);
await doc.transform(prune(), textureCompress({ encoder: sharp, targetFormat: "webp", resize: [+tex, +tex], quality: 80 }), reorder({ encoder: MeshoptEncoder }), quantize(), meshopt({ encoder: MeshoptEncoder, level: "medium" }));
await io.write(dst, doc);
const fs = await import("node:fs"); console.log(dst, (fs.statSync(dst).size / 1024).toFixed(0), "KB");
