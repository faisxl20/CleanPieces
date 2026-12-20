# Biblia Visual — CleanPieces · Toy Factory Premium (Zona 01)

Estándar para aplicar a las zonas 02–08. Implementación en `js/materials.js` (+ `js/world.js`).

## Paleta
| Uso | Color |
|---|---|
| Rojo juguete | `#D92323` (profundo `#A61717`) |
| Azul | `#1B5FD1` · azul cielo (friso) `#9CC3DC` |
| Amarillo | `#F5C400` |
| Verde | `#2E8B57` |
| Crema / blanco cálido | `#F6F0E2` / `#FAF7F0` |
| Madera | clara `#D3AA7C` · media `#B98150` · oscura `#7A4A2A` |
| Grafito / acero / latón | `#252A33` / `#94A3B8` / `#D4A84A` |

Vivos pero controlados: un color de acento por elemento grande, el resto neutros cálidos.

## Materiales base (`MaterialLibrary`)
`brickPlastic`, `plastic`, `toolPlastic` (laca: clearcoat en PC), `paintedMetal`, `industrialMetal`, `rubber`, `wood`, `fabric`, `glass`, `emissive`, `floorPlanks`, `wallPaint`, `ceiling`, `windowLightPatch`.
Todos cacheados y registrados en las cachés del mundo (no se liberan al cambiar de sala). Nunca crear un material por objeto.

## Iluminación
- 1 `HemisphereLight` cálida (suelo `#B89A78` para que techos/bajos no queden grises) + 1 `DirectionalLight` cálida (`#FFEFD0`).
- El sol entra por la ventana: la dirección de luz y sombras debe ser coherente con ella.
- Sombras: 2048 px en PC (mapa y `normalBias` 0.02), 1024 en el resto; desactivadas en móvil.
- Cero luces puntuales. Resplandores = materiales emisivos; luz de ventana = plano aditivo.
- Techo con ligera emisión cálida (nunca gris oscuro).

## Geometría y proporciones
- Cajas con bisel (`roundedBoxGeometry`, radio 0.02–0.09 m según tamaño). Sin aristas vivas en mobiliario.
- Patas/pies visibles, tiradores de latón, paneles insertados: siempre un detalle reconocible por mueble.
- Repetidos → `InstancedMesh` (libros, lamas, bombillas, listones, pilares).
- Objetos de mano: perfil `LatheGeometry` con pared gruesa, borde redondeado, 28 segmentos (18 en móvil).

## Arquitectura
Friso azul cielo + listones blancos, pared superior crema con rodillo vertical, rodapié/moldura/cornisa crema, pilastras en esquinas, suelo de tablones (8 filas, juntas alternas, 512 px PC / 128 móvil).

## Reglas de optimización
1. Texturas procedurales ≤ 512 px (128 en móvil); máx. 1 textura por tipo de material.
2. Reutilizar geometrías (caché por dimensiones) y materiales.
3. Detalles repetidos instanciados; piezas LEGO siempre instanciadas.
4. Sin geometría nueva en el bucle de juego.
5. Medir `renderer.info` con `node scripts/visual_capture.mjs <etiqueta>` antes/después de cada zona.

## Principios
Reconocible > detallado · coherencia entre zonas · calidez y profundidad (ni blanco quemado ni gris) · las piezas LEGO son siempre lo más legible de la escena.
