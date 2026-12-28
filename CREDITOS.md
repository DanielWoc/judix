# Créditos y licencias de los recursos de JUDIX

Este archivo registra el origen y la licencia de cada recurso de terceros usado en los escenarios 3D
de los reconocimientos judiciales. Los personajes con esqueleto (Microsoft Rocketbox, MIT) se documentan en
`models/LICENCIAS.md`.

## Escenario del supermercado «La Canasta» (Juicio 03) — `models/sitios/supermercado/`

### Modelos de Poly Haven — licencia CC0 1.0 (dominio público)
Descargados en resolución 1k (glTF) desde https://polyhaven.com y convertidos a GLB con texturas WebP y
compresión meshopt mediante `herramientas/sitios/preparar.mjs`. Algunos se simplificaron para el navegador.

| Archivo en JUDIX | Recurso original | Autoría | Origen |
|---|---|---|---|
| `modelos/camara_seguridad.glb` | Security Camera 02 | Garrison Gager, Yann Kervran | https://polyhaven.com/a/security_camera_02 |
| `modelos/caja_registradora.glb` | Cash Register 01 | Joe Seabuhr | https://polyhaven.com/a/CashRegister_01 |
| `modelos/luminaria_fluorescente.glb` | Mounted Fluorescent Lights | Ulan Cabanilla | https://polyhaven.com/a/mounted_fluorescent_lights |
| `modelos/estante_metalico_angosto.glb` | Steel Frame Shelves 02 | James Ray Cock | https://polyhaven.com/a/steel_frame_shelves_02 |
| `modelos/caja_plastica.glb` | Plastic Crate 01 | PierreB3D | https://polyhaven.com/a/plastic_crate_01 |
| `modelos/caja_carton.glb` | Cardboard Box 01 | Rahul Chaudhary | https://polyhaven.com/a/cardboard_box_01 |
| `modelos/botella_cloro.glb` | Bleach Bottle | James Ray Cock | https://polyhaven.com/a/bleach_bottle |
| `modelos/botella_limpiador.glb` | All Purpose Cleaner | Kuutti Siitonen | https://polyhaven.com/a/all_purpose_cleaner |
| `modelos/galon_limpiador.glb` | Multi Cleaner 5 Litre | James Ray Cock | https://polyhaven.com/a/multi_cleaner_5_litre |
| `modelos/basurero_metalico.glb` | Metal Trash Can | GurJas Studios | https://polyhaven.com/a/metal_trash_can |
| `modelos/farol.glb` | Street Lamp 02 | Josh Dean | https://polyhaven.com/a/street_lamp_02 |
| `modelos/cinta_metrica.glb` | Measuring Tape 01 | Kuutti Siitonen | https://polyhaven.com/a/measuring_tape_01 |
| `modelos/libreta.glb` | Clipboard | ProgrammerOnCoffee | https://polyhaven.com/a/clipboard |
| `modelos/linterna.glb` | Small Plastic Torch | Abiyyu Panggalih (Abiyyu_xyz) | https://polyhaven.com/a/small_plastic_torch |
| `modelos/camara_fotografica.glb` | Camera 01 | Rajil Jose Macatangay | https://polyhaven.com/a/Camera_01 |
| `modelos/bananos.glb` | Bananas | Alexander Shulha | https://polyhaven.com/a/bananas |
| `modelos/cajon_madera.glb` | Wooden Crate 01 | James Ray Cock | https://polyhaven.com/a/wooden_crate_01 |
| `modelos/hidrante.glb` | Fire Hydrant | Gonçalo Felício | https://polyhaven.com/a/fire_hydrant |
| `modelos/tapa_alcantarilla.glb` | Water Manhole Cover | Raunox | https://polyhaven.com/a/water_manhole_cover |
| `modelos/bolsa_basura.glb` | Trashbag | Benny Weimer | https://polyhaven.com/a/trashbag |
| `modelos/arbusto.glb` | Shrub 04 | Rico Cilliers | https://polyhaven.com/a/shrub_04 |
| `modelos/pachira.glb` | Pachira Aquatica 01 (zapote de agua; reducido con `herramientas/sitios/arbol.mjs`) | Rob Tuytel, Rico Cilliers | https://polyhaven.com/a/pachira_aquatica_01 |
| `modelos/jacaranda.glb` | Jacaranda Tree (follaje y ramas aligerados con `herramientas/sitios/arbol.mjs`) | Rico Cilliers, Rob Tuytel | https://polyhaven.com/a/jacaranda_tree |
| `modelos/helecho.glb` | Fern 02 | Rob Tuytel, Rico Cilliers | https://polyhaven.com/a/fern_02 |
| `modelos/anturios.glb` | Anthurium Botany 01 | Rob Tuytel, Rico Cilliers | https://polyhaven.com/a/anthurium_botany_01 |
| `modelos/calatea.glb` | Calathea Orbifolia 01 | Rob Tuytel, Rico Cilliers | https://polyhaven.com/a/calathea_orbifolia_01 |
| `modelos/maceta.glb` | Potted Plant 02 | Rico Cilliers | https://polyhaven.com/a/potted_plant_02 |
| `modelos/postes_electricos.glb` | Modular Electricity Poles | James Ray Cock | https://polyhaven.com/a/modular_electricity_poles |

### Iluminación ambiental (HDRI) de Poly Haven — CC0 1.0
| Archivo | Recurso | Autoría | Origen |
|---|---|---|---|
| `hdri/phone_shop_1k.hdr` | Phone Shop | Philip Modin | https://polyhaven.com/a/phone_shop |
| `hdri/kloofendal_overcast_puresky_1k.hdr` | Kloofendal Overcast (Pure Sky) | Greg Zaal | https://polyhaven.com/a/kloofendal_overcast_puresky |

### Materiales PBR de ambientCG — licencia CC0 1.0
Descargados en 1K-JPG desde https://ambientcg.com (Lennart Demes) y convertidos a WebP (color, normales y
mapa ORM: oclusión, rugosidad y metal).

| Archivos en JUDIX | Material | Origen |
|---|---|---|
| `texturas/piso_ceramica_*.webp` | Tiles040 | https://ambientcg.com/view?id=Tiles040 |
| `texturas/cielo_raso_*.webp` | OfficeCeiling001 | https://ambientcg.com/view?id=OfficeCeiling001 |
| `texturas/repello_pintado_*.webp` | PaintedPlaster017 | https://ambientcg.com/view?id=PaintedPlaster017 |
| `texturas/repello_*.webp` | Plaster001 | https://ambientcg.com/view?id=Plaster001 |
| `texturas/concreto_*.webp` | Concrete034 | https://ambientcg.com/view?id=Concrete034 |
| `texturas/asfalto_*.webp` | Asphalt026C | https://ambientcg.com/view?id=Asphalt026C |
| `texturas/adoquin_*.webp` | PavingStones130 | https://ambientcg.com/view?id=PavingStones130 |
| `texturas/zinc_*.webp` | CorrugatedSteel005 | https://ambientcg.com/view?id=CorrugatedSteel005 |
| `texturas/zinc_pintado_*.webp` | CorrugatedSteel007A | https://ambientcg.com/view?id=CorrugatedSteel007A |
| `texturas/hule_*.webp` | Rubber004 | https://ambientcg.com/view?id=Rubber004 |
| `texturas/madera_*.webp` | Wood049 | https://ambientcg.com/view?id=Wood049 |
| `texturas/lamina_metal_*.webp` | SheetMetal004 | https://ambientcg.com/view?id=SheetMetal004 |
| `texturas/zacate_*.webp` | Grass004 | https://ambientcg.com/view?id=Grass004 |

### Modelos propios de JUDIX
Modelados por código en `herramientas/sitios/modelar.mjs` (geometría en metros, materiales PBR), con la misma
licencia del proyecto: góndola y cabecera, productos (todas las marcas son **ficticias**: Naranjal, Montecielo,
Fizzo, Hoja Fresca, Hidrabol, Granovivo, Del Surco, Doña Tere, Mañanero, Altura Brava, Crujis, Trigal,
Girasol Dorado, Cosecha Roja, Puntarenito, Espumax, Nubelino), caja de cobro, exhibidor de ofertas, carrito de
limpieza, señales de piso mojado plegadas, puerta automática, puerta de bodega, carrito de compras, sedán sin
distintivos (placa ficticia) y los rótulos y afiches del supermercado ficticio «La Canasta».

Los textos de etiquetas y rótulos se rasterizaron con la tipografía **Inter** (SIL Open Font License 1.1).

### Personajes
Los personajes del reconocimiento (Laura Méndez, las partes, sus abogados y la testigo) usan los modelos con esqueleto de `models/personajes/` y las animaciones de `models/animaciones/` (Microsoft Rocketbox, licencia MIT); el detalle está en `models/LICENCIAS.md`.

### Sonido
Todos los sonidos del reconocimiento (pasos según el piso, lluvia, motor, puertas, zumbido de fluorescentes,
obturador y cinta métrica) se sintetizan en el navegador con Web Audio; no se usan grabaciones de terceros.

## Bibliotecas que se cargan desde jsDelivr (versión exacta)
| Biblioteca | Versión | Licencia |
|---|---|---|
| three.js | 0.187.0 | MIT |
| postprocessing | 6.39.6 | Zlib |
| n8ao | 2.1.1 | CC0 1.0 |
