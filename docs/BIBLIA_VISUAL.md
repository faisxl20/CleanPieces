# Biblia Visual 2.0 — CleanPieces · Toy Factory Premium (Estándar Zona 01)

Referencia aprobable para extender el rediseño visual a las zonas 02–08. Implementación base en `js/materials.js` y `js/world.js`.

## 1. Paleta cromática
| Uso | Color |
|---|---|
| Rojo juguete / profundo | `#D93829` / `#9E1F17` |
| Terracota cálida | `#D97A38` |
| Azul juguete / pizarra (zócalo) / profundo | `#2665C9` / `#5B829D` / `#3F627A` |
| Amarillo / mostaza | `#F4BE1A` / `#E3A82B` |
| Verde taller | `#2A8A56` |
| Crema / avena / blanco cálido | `#F6EEDF` / `#F2E6D0` / `#FAF6EE` |
| Madera miel / clara / media / oscura | `#C2864D` / `#D8AE7E` / `#B27643` / `#6E4324` |
| Grafito / acero / latón | `#282E38` / `#A6B2C2` / `#D8AC4E` |

Principio: colores vivos pero controlados sobre una base cálida de madera y crema; las piezas LEGO siguen siendo el elemento más vibrante del suelo.

## 2. Materiales base (`MaterialLibrary` en `js/materials.js`)
- **Plásticos:** `brickPlastic` (clearcoat en PC), `toolPlastic` (lacado en PC), `plastic`.
- **Metales y goma:** `paintedMetal`, `industrialMetal`, `rubber`.
- **Orgánicos y telas:** `wood`, `fabric`, `quilt` (colcha acolchada), `playRug`, `awning` (toldo a rayas).
- **Arquitectura y pantallas:** `floorPlanks` (tablones miel 512 px PC / 128 móvil), `wallpaper` (papel pintado a rayas), `wallPaint`, `ceiling`, `windowSky` (diorama exterior), `poster` (3 variantes), `monitorScreen`, `cuttingMat`, `clockFace`, `windowLightPatch`, `sunbeam`.
- Todos cacheados en `_matCache` y `_grainTexCache` para reutilizarse entre zonas sin fugas de memoria.

## 3. Iluminación con intención
- **Luz base equilibrada:** `HemisphereLight` cielo suave (`#EBF5FF`) + rebote madera cálida (`#8C5A32`) a intensidad `0.56` (evita el aspecto lavado y plano).
- **Luz principal direccional:** `DirectionalLight` cálida (`#FFDFA8`, intensidad `1.85`) entrando desde la ventana con sombras suaves de `2048 px` en PC (`normalBias: 0.025`, `bias: -0.0003`).
- **Profundidad económica:** cero `PointLight` dinámicas; resplandores con materiales emisivos + mancha solar y haz volumétrico suave en la ventana.

## 4. Lenguaje formal y siluetas
- **Sin primitivas vivas:** muebles y estaciones con `roundedBoxGeometry` (biseles de 0.015–0.1 m).
- **Arquitectura con carácter:** vigas de madera vistas en el techo, cornisa de madera, zócalo con paneles hundidos (`InstancedMesh`), pilastras en esquinas, portal enmarcado en la puerta y ventana profunda con cortinas esculpidas.
- **Estaciones reconocibles:**
  - *Tienda Taller*: quiosco con toldo a rayas, bombillas cálidas, vitrina con marco de latón y terminal POS.
  - *Mesa de Montaje*: banco de taller con tapete verde cuadriculado, cajas organizadoras, flexo y pórtico de cartel.
  - *Caja de Piezas*: baúl biselado con esquinas amarillas, borde de madera abierto y tapa con studs.
- **Herramienta en primera persona:** cubo rojo `LatheGeometry` con pared gruesa, banda amarilla, asa metálica abatida y empuñadura de madera.

## 5. Reglas de optimización (PC y móvil)
1. Piezas LEGO siempre en `InstancedMesh` por chunks (sin aumentar draw calls por pieza).
2. Elementos repetidos (paneles de zócalo, libros, banderines, studs, bombillas) en `InstancedMesh`.
3. Texturas procedurales ligeras (`64–128 px` en móvil, `128–512 px` en PC) y cacheadas.
4. Validación obligatoria con `node scripts/visual_capture.mjs <etiqueta>` antes y después de cada zona.
