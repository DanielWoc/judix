// Prepara los recursos del escenario del supermercado (Juicio 03) para el navegador.
//  - Modelos de Poly Haven (CC0): glTF 1k → GLB con texturas WebP y compresión meshopt.
//  - Materiales de ambientCG (CC0): color, normales y ORM (oclusión, rugosidad, metal) en WebP.
//  - HDRI de Poly Haven (CC0): se copian tal cual (.hdr 1k).
// Uso: node preparar.mjs <carpeta de descargas> <carpeta de salida>
import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";
import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import { dedup, prune, weld, simplify, textureCompress, reorder, quantize, meshopt, resample } from "@gltf-transform/functions";
import { MeshoptEncoder, MeshoptSimplifier } from "meshoptimizer";

const [ORIG, DEST] = process.argv.slice(2);
if (!ORIG || !DEST) { console.error("Uso: node preparar.mjs <descargas> <salida>"); process.exit(1); }

// id de Poly Haven → [nombre de salida, tamaño máximo de textura, proporción de simplificación (1 = intacto), error máximo (opcional, .002)]
const MODELOS = {
  security_camera_02:         ["camara_seguridad", 512, .5],
  CashRegister_01:            ["caja_registradora", 512, .6],
  mounted_fluorescent_lights: ["luminaria_fluorescente", 256, .3],
  steel_frame_shelves_02:     ["estante_metalico_angosto", 512, 1],
  plastic_crate_01:           ["caja_plastica", 512, .25, .01],
  cardboard_box_01:           ["caja_carton", 512, .3],
  bleach_bottle:              ["botella_cloro", 256, .6],
  all_purpose_cleaner:        ["botella_limpiador", 256, .6],
  multi_cleaner_5_litre:      ["galon_limpiador", 256, .6],
  metal_trash_can:            ["basurero_metalico", 512, .4],
  street_lamp_02:             ["farol", 512, .3, .006],
  measuring_tape_01:          ["cinta_metrica", 512, 1],
  clipboard:                  ["libreta", 512, .6],
  small_plastic_torch:        ["linterna", 512, .4],
  Camera_01:                  ["camara_fotografica", 512, .35],
  bananas:                    ["bananos", 512, .15, .01],
  wooden_crate_01:            ["cajon_madera", 512, .6],
  fire_hydrant:               ["hidrante", 512, .15],
  water_manhole_cover:        ["tapa_alcantarilla", 512, 1],
  trashbag:                   ["bolsa_basura", 512, 1],
  shrub_04:                   ["arbusto", 512, .18, .025],
  fern_02:                    ["helecho", 512, .5, .01],
  anthurium_botany_01:        ["anturios", 512, .35, .01],
  calathea_orbifolia_01:      ["calatea", 512, .35, .01],
  potted_plant_02:            ["maceta", 512, .15, .02],
  modular_electricity_poles:  ["postes_electricos", 512, .4],
};

// id de ambientCG → [nombre, repetición sugerida en metros por textura]
const MATERIALES = {
  Tiles040:            "piso_ceramica",
  OfficeCeiling001:    "cielo_raso",
  PaintedPlaster017:   "repello_pintado",
  Plaster001:          "repello",
  Concrete034:         "concreto",
  Asphalt026C:         "asfalto",
  PavingStones130:     "adoquin",
  CorrugatedSteel005:  "zinc",
  CorrugatedSteel007A: "zinc_pintado",
  Rubber004:           "hule",
  Wood049:             "madera",
  SheetMetal004:       "lamina_metal",
  Grass004:            "zacate",
};

const HDRI = ["phone_shop_1k.hdr", "kloofendal_overcast_puresky_1k.hdr"];

fs.mkdirSync(path.join(DEST, "modelos"), { recursive: true });
fs.mkdirSync(path.join(DEST, "texturas"), { recursive: true });
fs.mkdirSync(path.join(DEST, "hdri"), { recursive: true });

await MeshoptEncoder.ready; await MeshoptSimplifier.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ "meshopt.encoder": MeshoptEncoder });

let total = 0;
// SOLO=materiales procesa únicamente las texturas (útil al agregar un material nuevo)
// SOLO_MOD=id,id procesa únicamente esos modelos
for (const [id, [nombre, tex, ratio, error = .002]] of Object.entries(process.env.SOLO === "materiales" ? {} : MODELOS).filter(([id]) => !process.env.SOLO_MOD || process.env.SOLO_MOD.split(",").includes(id))) {
  const src = path.join(ORIG, "ph", id, `${id}.gltf`);
  if (!fs.existsSync(src)) { console.warn("falta", id); continue; }
  const doc = await io.read(src);
  const pasos = [dedup(), prune(), weld()];
  if (ratio < 1) pasos.push(simplify({ simplifier: MeshoptSimplifier, ratio, error }));
  pasos.push(resample(), textureCompress({ encoder: sharp, targetFormat: "webp", resize: [tex, tex], quality: 82 }), reorder({ encoder: MeshoptEncoder }), quantize(), meshopt({ encoder: MeshoptEncoder, level: "medium" }));
  await doc.transform(...pasos);
  const out = path.join(DEST, "modelos", `${nombre}.glb`);
  await io.write(out, doc);
  const kb = fs.statSync(out).size / 1024; total += kb;
  console.log(`${nombre.padEnd(26)} ${kb.toFixed(0).padStart(6)} KB  (${id})`);
}

// Materiales: color (sRGB), normales (OpenGL) y ORM empacado: R = oclusión, G = rugosidad, B = metal.
for (const [id, nombre] of Object.entries(MATERIALES).filter(([id]) => !process.env.MATS || process.env.MATS.split(",").includes(id))) {
  const dir = path.join(ORIG, "acg", id);
  if (!fs.existsSync(dir)) { console.warn("falta", id); continue; }
  const f = suf => { const a = fs.readdirSync(dir).find(n => n.endsWith(`_${suf}.jpg`)); return a ? path.join(dir, a) : null; };
  const color = f("Color"), normal = f("NormalGL"), rough = f("Roughness"), ao = f("AmbientOcclusion"), metal = f("Metalness");
  const S = 1024;
  await sharp(color).resize(S, S).webp({ quality: 82 }).toFile(path.join(DEST, "texturas", `${nombre}_color.webp`));
  if (normal) await sharp(normal).resize(S, S).webp({ quality: 88 }).toFile(path.join(DEST, "texturas", `${nombre}_normal.webp`));
  const canal = async (p, v) => p ? sharp(p).resize(S, S).greyscale().raw().toBuffer() : Buffer.alloc(S * S, v);
  const [r, g, b] = await Promise.all([canal(ao, 255), canal(rough, 200), canal(metal, 0)]);
  const orm = Buffer.alloc(S * S * 3); for (let i = 0; i < S * S; i++) { orm[i*3] = r[i]; orm[i*3+1] = g[i]; orm[i*3+2] = b[i]; }
  await sharp(orm, { raw: { width: S, height: S, channels: 3 } }).webp({ quality: 85 }).toFile(path.join(DEST, "texturas", `${nombre}_orm.webp`));
  const kb = ["color", "normal", "orm"].map(k => path.join(DEST, "texturas", `${nombre}_${k}.webp`)).filter(fs.existsSync).reduce((a, p) => a + fs.statSync(p).size / 1024, 0);
  total += kb; console.log(`${nombre.padEnd(26)} ${kb.toFixed(0).padStart(6)} KB  (${id})`);
}

for (const h of HDRI) {
  const src = path.join(ORIG, "ph", "hdri", h); if (!fs.existsSync(src)) { console.warn("falta", h); continue; }
  fs.copyFileSync(src, path.join(DEST, "hdri", h)); const kb = fs.statSync(src).size / 1024; total += kb; console.log(`${h.padEnd(26)} ${kb.toFixed(0).padStart(6)} KB`);
}
console.log(`TOTAL ${(total / 1024).toFixed(1)} MB`);
