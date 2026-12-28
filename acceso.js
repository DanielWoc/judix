/* JUDIX · Puerta de acceso con clave (versión 3.0, 28 de diciembre de 2026).
   Usa las MISMAS claves que el sitio de LexAi: misma sal, mismas rondas y mismas huellas (SHA-256 con sal, 20000 rondas).
   Aquí NO están las claves, solo sus huellas. Si el autor agrega, cambia o quita una clave en LexAi, la lista de
   huellas de este archivo debe actualizarse igual (pídaselo a Claude).
   Es una medida disuasoria: el sitio vive en un servidor estático (GitHub Pages) y sus archivos siguen siendo públicos.
   Uso, en el <head> de cada página:  <script src="acceso.js" data-raiz=""></script>  (data-raiz: ruta a la raíz, p. ej. "../"). */
(function(){
  var A = {
    sal: "67535740500d5984",
    rondas: 20000,
    huellas: [
    "d64c027efdb3a508972d5a8e03b0725a567d0969d3fc2d1da023760ca522bdf2",
    "5fdbfced56f70dcd694333bf911c51b8c0e7d15bf736abe497344d2bff53051d",
    "6f7dceaf55b510ad7d47247299bd1d49d293de3e7310a16773f11cbe7a240c77",
    "16c89893ea80e2a9f4f91ff419ca28cad2f9886cfb37f8c014e1b7f84fb6b9aa",
    "c4ea945d4c07572bd3a6d5d50e2d7849e9f78ffd8296d84ef16d3d045d00f573",
    "a0db06e487c59b966fd1e5738fe8e2c573ad4dc71c7040aec437b8a79029520d",
    "0d4bc1f492dfc5eb0064f34fdba8ae7a61fa0c059a08b80d328c7b4742f9dbd8"
    ]
  };
  var K = [0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2];
  var W = new Array(64);
  function sha256(txt){
    var s = unescape(encodeURIComponent(txt)), l = s.length, i, j;
    var n = ((l + 9 + 63) >> 6) << 4, m = new Array(n);
    for (i = 0; i < n; i++) m[i] = 0;
    for (i = 0; i < l; i++) m[i >> 2] |= s.charCodeAt(i) << (24 - (i % 4) * 8);
    m[l >> 2] |= 0x80 << (24 - (l % 4) * 8);
    m[n - 1] = l * 8;
    var h = [0x6a09e667,0xbb67ae85,0x3c6ef372,0xa54ff53a,0x510e527f,0x9b05688c,0x1f83d9ab,0x5be0cd19];
    for (j = 0; j < n; j += 16){
      var a=h[0],b=h[1],c=h[2],d=h[3],e=h[4],f=h[5],g=h[6],k=h[7];
      for (i = 0; i < 64; i++){
        if (i < 16) W[i] = m[j + i] | 0;
        else {
          var x = W[i-15], y = W[i-2];
          W[i] = (((x>>>7)|(x<<25)) ^ ((x>>>18)|(x<<14)) ^ (x>>>3)) + W[i-16] + (((y>>>17)|(y<<15)) ^ ((y>>>19)|(y<<13)) ^ (y>>>10)) + W[i-7] | 0;
        }
        var t1 = k + (((e>>>6)|(e<<26)) ^ ((e>>>11)|(e<<21)) ^ ((e>>>25)|(e<<7))) + ((e & f) ^ (~e & g)) + K[i] + W[i] | 0;
        var t2 = (((a>>>2)|(a<<30)) ^ ((a>>>13)|(a<<19)) ^ ((a>>>22)|(a<<10))) + ((a & b) ^ (a & c) ^ (b & c)) | 0;
        k = g; g = f; f = e; e = d + t1 | 0; d = c; c = b; b = a; a = t1 + t2 | 0;
      }
      h[0]=h[0]+a|0; h[1]=h[1]+b|0; h[2]=h[2]+c|0; h[3]=h[3]+d|0; h[4]=h[4]+e|0; h[5]=h[5]+f|0; h[6]=h[6]+g|0; h[7]=h[7]+k|0;
    }
    var out = "";
    for (i = 0; i < 8; i++) out += ("00000000" + (h[i] >>> 0).toString(16)).slice(-8);
    return out;
  }
  function normalizar(k){
    k = String(k || "");
    if (k.normalize) k = k.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    return k.toUpperCase().replace(/[^A-Z0-9]/g, "");
  }
  function huella(k){
    var x = sha256(A.sal + ":" + normalizar(k));
    for (var i = 1; i < A.rondas; i++) x = sha256(x + A.sal);
    return x;
  }
  var LLAVE = "judix.acceso", guardada = null, raiz = (document.currentScript && document.currentScript.dataset.raiz) || "";
  try { guardada = localStorage.getItem(LLAVE); } catch (e) {}
  var abierto = !!(guardada && A.huellas.indexOf(guardada) >= 0);
  if (!abierto && guardada){ try { localStorage.removeItem(LLAVE); } catch (e) {} }
  var css = "html.cerrado body>*:not(#puertaJudix){display:none!important}html:not(.cerrado) #puertaJudix{display:none}" +
    "#puertaJudix{position:fixed;inset:0;z-index:2147483000;overflow:auto;display:grid;place-items:center;padding:22px;background:radial-gradient(ellipse at top,#16233a 0%,#07090f 70%);color:#E8EDF5;font-family:Barlow,'Segoe UI',system-ui,sans-serif}" +
    "#puertaJudix .pj-caja{width:min(430px,100%);background:#0d1424ee;border:1px solid #c9a24d55;border-top:2px solid #c9a24d;border-radius:8px;padding:24px 24px 18px;box-shadow:0 20px 60px #000c;text-align:center}" +
    "#puertaJudix img{width:min(230px,70%);border-radius:6px;display:block;margin:0 auto 12px}" +
    "#puertaJudix .pj-lema{font:600 11.5px/1.5 'JetBrains Mono',monospace;letter-spacing:.14em;color:#7FD4FF;margin:0 0 4px}" +
    "#puertaJudix .pj-ver{font:500 11px/1.5 'JetBrains Mono',monospace;letter-spacing:.1em;color:#8A97AB;margin:0 0 16px}" +
    "#puertaJudix h1{font:700 20px/1.3 Cinzel,Georgia,serif;color:#E9C46A;margin:0 0 6px;letter-spacing:.04em}" +
    "#puertaJudix p.pj-txt{margin:0 0 14px;font-size:15px;line-height:1.45;color:#C9D3E1}" +
    "#puertaJudix .pj-fila{display:flex;gap:8px}#puertaJudix input{flex:1;min-width:0;background:#060a12;border:1px solid #33415a;border-radius:6px;color:#fff;font:600 17px Barlow,system-ui,sans-serif;letter-spacing:.06em;padding:12px}" +
    "#puertaJudix input:focus{outline:0;border-color:#E9C46A}#puertaJudix button{font:700 14px Barlow,system-ui,sans-serif;border-radius:6px;cursor:pointer;padding:0 14px;min-height:46px}" +
    "#puertaJudix .pj-ver-btn{background:transparent;border:1px solid #33415a;color:#C9D3E1}#puertaJudix .pj-entrar{width:100%;margin-top:10px;background:linear-gradient(180deg,#E9C46A,#c9a24d);border:1px solid #c9a24d;color:#141414;letter-spacing:.08em}" +
    "#puertaJudix .pj-entrar:disabled{opacity:.6;cursor:wait}#puertaJudix .pj-err{min-height:20px;margin:10px 0 0;font-size:14px;color:#ff8f8f}#puertaJudix .pj-err.info{color:#7FD4FF}" +
    "#puertaJudix .pj-nota{font-size:13px;color:#8A97AB;margin:12px 0 0}#puertaJudix .pj-pie{margin-top:16px;padding-top:12px;border-top:1px solid #ffffff1a;font-size:11.5px;line-height:1.5;color:#8A97AB}" +
    "#puertaJudix .pj-band{display:inline-flex;flex-direction:column;width:22px;height:13px;vertical-align:-2px;margin-right:6px}#puertaJudix .pj-band i{flex:1}#puertaJudix .pj-band i:nth-child(1),#puertaJudix .pj-band i:nth-child(5){background:#002b7f}#puertaJudix .pj-band i:nth-child(2),#puertaJudix .pj-band i:nth-child(4){background:#fff}#puertaJudix .pj-band i:nth-child(3){background:#ce1126;flex:2}";
  var st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);
  if (!abierto) document.documentElement.classList.add("cerrado");
  function puerta(){
    if (document.getElementById("puertaJudix")) return;
    var d = document.createElement("div"); d.id = "puertaJudix"; d.setAttribute("role", "dialog"); d.setAttribute("aria-modal", "true"); d.setAttribute("aria-labelledby", "pjTit");
    d.innerHTML = '<form class="pj-caja" autocomplete="off" novalidate>' +
      '<img src="' + raiz + 'img/logo.jpg" alt="JUDIX. Justicia, lógica y súper inteligencia">' +
      '<p class="pj-lema">JUDIX — JUSTICIA, LÓGICA Y SÚPER INTELIGENCIA</p><p class="pj-ver">VERSIÓN 3.0 · 28 DE DICIEMBRE DE 2026</p>' +
      '<h1 id="pjTit">Acceso privado</h1><p class="pj-txt">Ingrese la clave de acceso que le fue entregada. Es la misma clave del sitio de LexAi.</p>' +
      '<div class="pj-fila"><input id="pjClave" type="password" autocapitalize="characters" autocorrect="off" spellcheck="false" placeholder="Clave de acceso" aria-label="Clave de acceso" required>' +
      '<button type="button" class="pj-ver-btn" aria-pressed="false">Mostrar</button></div>' +
      '<button type="submit" class="pj-entrar">ENTRAR</button><p class="pj-err" role="status" aria-live="polite"></p>' +
      '<p class="pj-nota">Si no tiene acceso, pídalo a Wálther Daniel por los medios de contacto de uso regular.</p>' +
      '<div class="pj-pie"><span class="pj-band" aria-label="Costa Rica"><i></i><i></i><i></i><i></i><i></i></span>Videojuego creado y desarrollado por el MSc. Wálther Obando Corrales.<br>© 2026 Wálther Obando Corrales. Todos los derechos reservados.<br>JUDIX es un juego docente independiente, sin respaldo institucional.</div></form>';
    document.body.appendChild(d);
    var f = d.querySelector("form"), inp = d.querySelector("#pjClave"), ver = d.querySelector(".pj-ver-btn"), ent = d.querySelector(".pj-entrar"), err = d.querySelector(".pj-err");
    ver.addEventListener("click", function(){ var m = inp.type === "password"; inp.type = m ? "text" : "password"; ver.textContent = m ? "Ocultar" : "Mostrar"; ver.setAttribute("aria-pressed", String(m)); inp.focus(); });
    f.addEventListener("submit", function(ev){
      ev.preventDefault();
      if (!inp.value.trim()){ err.classList.remove("info"); err.textContent = "Escriba su clave de acceso."; inp.focus(); return; }
      ent.disabled = true; err.classList.add("info"); err.textContent = "Verificando…";
      setTimeout(function(){
        var ok = window.JUDIX_ACCESO.probar(inp.value); ent.disabled = false;
        if (ok){ err.textContent = ""; inp.value = ""; }
        else { err.classList.remove("info"); err.textContent = "La clave no es válida. Verifíquela e intente de nuevo."; inp.select(); }
      }, 30);
    });
    if (document.documentElement.classList.contains("cerrado")) setTimeout(function(){ inp.focus(); }, 50);
  }
  if (document.body) puerta(); else document.addEventListener("DOMContentLoaded", puerta);
  window.JUDIX_ACCESO = {
    abierto: function(){ return !document.documentElement.classList.contains("cerrado"); },
    probar: function(k){
      if (!normalizar(k)) return false;
      var h = huella(k);
      if (A.huellas.indexOf(h) < 0) return false;
      try { localStorage.setItem(LLAVE, h); } catch (e) {}
      document.documentElement.classList.remove("cerrado");
      try { window.dispatchEvent(new Event("judix-acceso")); } catch (e) {}
      return true;
    },
    salir: function(){
      try { localStorage.removeItem(LLAVE); } catch (e) {}
      document.documentElement.classList.add("cerrado");
      var i = document.getElementById("pjClave"); if (i) setTimeout(function(){ i.focus(); }, 50);
    }
  };
})();
