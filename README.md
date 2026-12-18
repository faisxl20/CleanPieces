# CleanPieces 2.0 (LegoClean)

> **[Versión publicada en GitHub Pages](https://faisxl20.github.io/CleanPieces/)**

Juego incremental 3D en primera persona hecho con HTML, CSS, JavaScript modular y Three.js. Evoluciona desde recoger piezas de LEGO a mano en tu habitación hasta dirigir robots recolectores, maquinaria industrial y completar la limpieza de **8 zonas progresivas** y **24 figuras 3D**.

## Controles
- `WASD` / Flechas: moverse
- `Ratón`: mirar alrededor
- `Click izquierdo`: recoger / barrer / aspirar piezas
- `E`: depositar en la caja, mantener en la mesa de montaje, abrir tienda física o abrir puertas
- `B`: tienda rápida de bolsillo
- `M`: misiones principales, secundarias y desafíos
- `C`: colecciones y visor 3D de figuras
- `1`–`7`: cambiar entre herramientas compradas
- `Esc`: pausa, calidad gráfica, exportar/importar guardado y prestigio
- `F2`: panel de administrador para pruebas

## Las 8 Zonas
1. **Habitación** — Inicio y recogida manual
2. **Salón** — Barrido amplio y piezas plateadas
3. **Juguetería** — Robots compactos y piezas doradas
4. **Fábrica de LEGO** — Tolvas, cintas y robot clasificador
5. **Almacén Logístico** — Pasillos por color (+30% clasificación) y Cañón Magnético
6. **Centro de Reciclaje** — Alta pureza (+45% piezas especiales) y Robot Industrial
7. **Megafábrica** — Sinergia industrial (+25% automatización) y Prestigio voluntario
8. **Ciudad LEGO** — Gran diorama a cielo abierto (+0.5× figuras) y salida monumental

## Ejecutar localmente y simular economía
```bash
# Servidor local (cualquier servidor estático, por ejemplo Node o Python):
npx serve .
# o
python -m http.server 8080

# Ejecutar pruebas unitarias y simulador económico de 3 perfiles:
node scripts/simulate_economy.mjs
```

Consulta la guía completa de cambios, economía y pruebas en [CLEANPIECES_2_0.md](CLEANPIECES_2_0.md).
