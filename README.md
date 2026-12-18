# CleanPieces 2.0 (PC & Mobile)

Juego incremental 3D en primera persona hecho con HTML, CSS, JavaScript modular y Three.js. Comparte un único motor, las **8 zonas**, **7 herramientas**, **robots**, **maquinaria industrial**, **piezas especiales**, **24 figuras 3D** y la misma economía de ~4 horas en dos experiencias adaptadas:

## Entradas en GitHub Pages (al publicar)
- **Selección automática:** `https://faisxl20.github.io/CleanPieces/` (o `?choose=1` para elegir manualmente)
- **CleanPieces PC:** `https://faisxl20.github.io/CleanPieces/pc/`
- **CleanPieces Mobile:** `https://faisxl20.github.io/CleanPieces/mobile/`

Cada versión conserva su propio progreso local independiente (`cleanpieces_save_v2` en PC y `cleanpieces_save_mobile_v2` en móvil), sin sincronización entre dispositivos.

## Controles
- **PC:** `WASD` moverse · `Ratón` mirar · `Click` recoger · `E` usar/montar · `B` tienda rápida · `M` misiones · `C` colecciones · `1–7` herramientas · `Esc` pausa · `F2` panel admin
- **Mobile (horizontal):** Joystick izquierdo proporcional · Deslizar derecha para cámara · Botón `RECOGER` continuo · Botón contextual de interacción (tocar / mantener) · Barra rápida táctil de herramientas · Botones superiores de Tienda, Misiones, Colecciones y Ajustes

## Ejecutar localmente y probar
```bash
# Servidor local (sirve /, /pc/ y /mobile/):
npx serve .
# o
python -m http.server 8080

# Pruebas de plataforma, guardados independientes y rutas GitHub Pages:
node scripts/test_mobile_and_routes.mjs

# Pruebas de notificaciones, colisiones en 8 zonas y simulador económico:
node scripts/simulate_economy.mjs
```
