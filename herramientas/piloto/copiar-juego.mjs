// JUDIX · Genera piloto/juego.html, copia de prueba del juego con el reconocimiento inmersivo del Juicio 03.
// El juego publicado (index.html) no se toca: esta copia aplica cambios puntuales y comprobados (cada ancla debe
// aparecer exactamente una vez). Uso, desde la raíz del repositorio:  node herramientas/piloto/copiar-juego.mjs
// Cambios: <base href="../"> para reutilizar img/, models/ y video/; historial propio («judix2-piloto-hist-»);
// distintivo «copia de prueba»; el paso de reconocimiento del Juicio 03 abre reconocimiento/supermercado.html?integrado=1
// en una capa y suma su resultado (11 puntos, misma categoría «prb»); botón para consultar la constancia durante el
// resto de la audiencia; la sentencia del Juicio 03 muestra lo constatado. Opciones, puntajes y textos jurídicos: sin cambios.
import { readFileSync, writeFileSync } from "node:fs";

const ORIGEN = "index.html", DESTINO = "piloto/juego.html";
let html = readFileSync(ORIGEN, "utf8");

function cambiar(ancla, nuevo, { todas = false, veces = 1 } = {}){
  const n = html.split(ancla).length - 1;
  if (todas ? n < 1 : n !== veces) throw new Error(`El ancla aparece ${n} veces (se esperaba ${todas ? "al menos 1" : veces}): ${ancla.slice(0, 90)}`);
  html = html.split(ancla).join(typeof nuevo === "function" ? nuevo(ancla) : nuevo);
}

// 1. Rutas relativas a la raíz del repositorio, título y distintivo de copia de prueba
cambiar('<meta charset="utf-8">\n<title>JUDIX 2.0</title>', '<meta charset="utf-8">\n<base href="../">\n<title>JUDIX 2.0 · copia de prueba (reconocimiento inmersivo)</title>');
cambiar("</style>", `.copia-prueba{position:fixed;left:50%;top:0;transform:translateX(-50%);z-index:9000;background:#f5c400;color:#111;font:600 11px/1.7 Barlow,system-ui,sans-serif;letter-spacing:.04em;padding:0 12px;border-radius:0 0 6px 6px;pointer-events:none;white-space:nowrap}
#capaInm{position:fixed;inset:0;z-index:8000;background:#05080a}#capaInm iframe{display:block;width:100%;height:100%;border:0}
#inmClasico{position:absolute;left:50%;top:20px;transform:translateX(-50%);z-index:2;font:600 12px Barlow,system-ui,sans-serif;color:#fff;background:#0009;border:1px solid #ffffff40;border-radius:6px;padding:5px 12px;cursor:pointer}
#capaConst{position:fixed;inset:0;z-index:50;display:grid;place-items:center;background:#000a;padding:14px}#capaConst .hoja{max-width:820px;width:100%;max-height:88vh;overflow:auto}
.doc .fotos-inm{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:8px}.doc .fotos-inm img{width:100%;border-radius:4px}.doc .fotos-inm figcaption{font-size:11px;color:var(--muted)}
</style>`, { veces: 1 });
cambiar('<section id="registro" hidden>', '<div class="copia-prueba" aria-hidden="true">COPIA DE PRUEBA · reconocimiento inmersivo del Juicio 03</div>\n<section id="registro" hidden>');

// 2. Historial separado del juego publicado (el perfil se comparte)
cambiar('"judix2-hist-"', '"judix2-piloto-hist-"', { veces: 3 });

// 3. HUD: botón para consultar la constancia del reconocimiento
cambiar('<button type="button" class="salir" id="btnSalir" aria-label="Salir al centro de carrera">Salir</button>',
  '<button type="button" class="salir" id="btnConst" hidden title="Consultar la constancia del reconocimiento judicial">CONSTANCIA</button><button type="button" class="salir" id="btnSalir" aria-label="Salir al centro de carrera">Salir</button>');
cambiar('<div id="capaHoja" class="capa" hidden></div>', '<div id="capaHoja" class="capa" hidden></div>\n  <div id="capaConst" hidden></div>');

// 4. Juicio 03: el reconocimiento se hace en el sitio inmersivo; la sentencia muestra lo constatado
cambiar('{t:"recon", cat:"prb", sitio:"super",', '{t:"recon", inmersivo:true, cat:"prb", sitio:"super",');
cambiar('{t:"dec", cat:"fund", cam:"juez", mark:"testigoOut", act:A_SALE, q:"¿Cómo resuelve la responsabilidad y los daños? (art. 35 Ley 7472)"',
  '{t:"dec", reconInm:true, cat:"fund", cam:"juez", mark:"testigoOut", act:A_SALE, q:"¿Cómo resuelve la responsabilidad y los daños? (art. 35 Ley 7472)"');
cambiar('case "recon": return mostrarReconocimiento(e);', 'case "recon": return e.inmersivo ? reconInmersivo(e) : mostrarReconocimiento(e);');
cambiar('const nota2 = e.nota ? `<p class="nota-reg" style="color:#CFE2FF">${e.nota}</p>` : "";',
  'const nota2 = (e.nota ? `<p class="nota-reg" style="color:#CFE2FF">${e.nota}</p>` : "") + (e.reconInm && S.reconInm ? `<p class="nota-reg" style="color:#CFE2FF">${escInm(S.reconInm.resumen)}</p>` : "");');
cambiar("function pintar(){", 'function pintar(){\n  { const b = $("btnConst"); if (b) b.hidden = !(S && S.reconInm); }');

// 5. La sala 3D se detiene mientras el sitio inmersivo está abierto
cambiar('if ($("juego").hidden || !GL) return;', 'if ($("juego").hidden || !GL || window.PAUSA3D) return;');

// 6. Puente con el módulo inmersivo
cambiar("function mostrarReconocimiento(e){", `/* ===== Copia de prueba: reconocimiento judicial inmersivo del Juicio 03 (reconocimiento/supermercado.html) ===== */
function escInm(s){ return String(s == null ? "" : s).replace(/[&<>"]/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"})[c]); }
const numInm = n => Number(n).toLocaleString("es-CR", {maximumFractionDigits:1});
function reconInmersivo(e){
  callar(); if (SND.ctx) SND.ctx.suspend();
  const q = new URLSearchParams(location.search), extra = ["calidad", "rapido", "fps"].filter(k => q.get(k)).map(k => "&" + k + "=" + encodeURIComponent(q.get(k))).join("");
  const capa = document.createElement("div"); capa.id = "capaInm";
  capa.innerHTML = \`<iframe src="reconocimiento/supermercado.html?integrado=1\${extra}" allow="xr-spatial-tracking; fullscreen; autoplay" title="Reconocimiento judicial inmersivo"></iframe><button type="button" id="inmClasico">Usar el reconocimiento clásico</button>\`;
  document.body.appendChild(capa); window.PAUSA3D = true;
  const fin = () => { removeEventListener("message", alMsj); capa.remove(); window.PAUSA3D = false; if (SND.ctx) audioInit(); };
  const alMsj = ev => { if (ev.origin !== location.origin || !ev.data || ev.data.tipo !== "judix-reconocimiento") return; fin(); aplicarReconInm(e, ev.data); };
  addEventListener("message", alMsj);
  $("inmClasico").addEventListener("click", () => { if (!confirm("¿Prefiere hacer el reconocimiento en la versión clásica? Se perderá el avance en el sitio.")) return; fin(); mostrarReconocimiento(e); });
  const f = capa.querySelector("iframe"); f.addEventListener("load", () => { try { f.contentWindow.focus(); } catch (er){} });
}
function actaInm(R){
  const g = k => R.filas.filter(f => f.clase === k).map(f => \`<li>\${escInm(f.t)}</li>\`).join("") || "<li>—</li>";
  return \`<div class="doc"><div class="cab"><h3>Constancia del reconocimiento judicial</h3><span>\${escInm(R.documentacion)}</span></div>
    <p><span class="k">El tribunal constata</span></p><ul>\${g("P")}</ul>
    <p><span class="k">Manifestaciones de las partes y de la testigo</span></p><ul>\${g("A")}</ul>
    <p><span class="k">Apreciaciones que no son constatación</span></p><ul>\${g("I")}</ul>
    \${R.mediciones && R.mediciones.length ? \`<p><span class="k">Mediciones</span></p><ul>\${R.mediciones.map(m => \`<li>\${numInm(m.distancia)} m, desde \${escInm(m.desde)} hasta \${escInm(m.hasta)}</li>\`).join("")}</ul>\` : ""}
    \${R.fotos && R.fotos.length ? \`<p><span class="k">Fotografías</span></p><div class="fotos-inm">\${R.fotos.map((f, i) => \`<figure><img src="\${/^data:image\\/(jpeg|png|webp);base64,/.test(f.img) ? f.img : ""}" alt="Fotografía \${i + 1}"><figcaption>Foto \${i + 1} · \${escInm(f.lugar)}</figcaption></figure>\`).join("")}</div>\` : ""}</div>\`;
}
function aplicarReconInm(e, R){
  const max = 11, tot = Math.max(0, Math.min(max, Number(R.total) || 0));
  sumar(e.cat, tot, max);
  (R.fallos || []).forEach(f => S.fallos.push({cat:e.cat, q:String(f.q), fb:String(f.fb)}));
  S.log.push({f:"", q:"Reconocimiento judicial (inmersivo)", a:R.rubros.map(r => \`\${r.t} \${numInm(r.p)}/\${r.max}\`).join(" · "), nv:nivel(tot, max)});
  S.reconInm = R; S.recon = S.recon || {}; S.recon[e.sitio] = {inmersivo:true, total:tot};
  hud(); const nv = nivel(tot, max); (nv === "full" ? SFX.ok : nv === "part" ? SFX.parcial : SFX.mal)();
  mostrarHoja(\`<p class="eyebrow">Reconocimiento judicial · art. 46 CPC</p>\${actaInm(R)}
    <div class="fb \${nv}"><span class="v">Reconocimiento judicial · +\${numInm(tot)} de \${max}</span><p>\${R.rubros.map(r => \`\${escInm(r.t)} \${numInm(r.p)}/\${r.max}\`).join(" · ")}. \${escInm(R.resumen)}</p><span class="pts">\${CAT[e.cat]}</span></div>
    <div class="acciones"><button type="button" class="btn" data-sig>Regresar a la sala de audiencias ▸</button></div>\`);
  $("btnConst").hidden = false;
}
function verConstancia(){
  if (!S || !S.reconInm) return; const c = $("capaConst");
  c.innerHTML = \`<div class="hoja"><p class="eyebrow">Consulta · reconocimiento judicial del pasillo 7</p>\${actaInm(S.reconInm)}<div class="acciones"><button type="button" class="btn" id="btnConstCerrar">Cerrar ▸</button></div></div>\`;
  c.hidden = false; $("btnConstCerrar").addEventListener("click", () => c.hidden = true); c.addEventListener("click", ev => { if (ev.target === c) c.hidden = true; }, {once:true});
}
function mostrarReconocimiento(e){`);
cambiar('$("btnSon").addEventListener("click",', '$("btnConst").addEventListener("click", verConstancia);\n$("btnSon").addEventListener("click",');

writeFileSync(DESTINO, html);
console.log(`${DESTINO}: ${(html.length / 1024).toFixed(0)} KB`);
