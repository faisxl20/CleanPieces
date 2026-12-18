# Documentación Final — CleanPieces 2.0

## 1. Resumen de lo implementado
CleanPieces 2.0 amplía el juego original (`main` intacta, todo desarrollado en la rama `feat/cleanpieces-2.0`) manteniendo su cámara en primera persona, su estética de manual de construcción, sus 4 salas originales, sus 5 herramientas base, sus 12 figuras originales y su compatibilidad total con GitHub Pages (sin bundler ni dependencias obligatorias).

Principales incorporaciones:
- **8 zonas progresivas** (4 originales conservadas + 4 nuevas con arquitectura, iluminación y mecánicas propias).
- **7 herramientas diferenciadas** (5 originales + *Cañón Magnético* y *Colector Conectado*, manteniendo ventajas útiles en *Mano* y *Cubo*).
- **3 modelos de robots recolectores** con modelos 3D animados y 4 líneas de mejora cada uno.
- **5 máquinas industriales** con modelos 3D animados conectadas a la economía real de limpieza.
- **3 piezas especiales** (*Plateada*, *Dorada*, *Arcoíris*) con detección visual, probabilidad controlada y contador garantizado (*pity*) para evitar bloqueos por azar.
- **24 figuras 3D en 5 colecciones temáticas** con bonificaciones permanentes y **Visor 3D interactivo** (`C`).
- **Misiones principales, secundarias y desafíos breves** (`M`).
- **Prestigio voluntario (*Reconstrucción Industrial*)** desbloqueado en Megafábrica.
- **Guardado automático local** versionado (`v2`), recuperación ante corrupción, continuar partida, exportar e importar JSON.
- **Calidad gráfica configurable** (`Alta`, `Media`, `Baja`) y optimización de memoria GPU al cambiar de sala.
- **Simulador económico y pruebas automatizadas** en Node.js (`scripts/simulate_economy.mjs`).

## 2. Archivos modificados y añadidos

### Modificados
- `index.html` — Portada 2.0 con botón *Continuar partida*, HUD con misiones/piezas especiales/fiebre, nuevas pestañas de tienda, modales de Misiones (`M`), Colecciones + Visor 3D (`C`), Prestigio, calidad gráfica y Panel Admin ampliado (`F2`).
- `style.css` — Estilos coherentes con el manual técnico para todos los nuevos paneles y el visor 3D.
- `js/data.js` — Datos centrales de 8 zonas, 7 herramientas, 7 mejoras de personaje, 3 robots, 5 máquinas, 3 piezas especiales, 24 figuras (con planos voxel 3D) y 5 colecciones.
- `js/world.js` — Soporte para 8 zonas, cielo abierto en Ciudad LEGO, 2 nuevos modelos de herramientas en primera persona, densidad visual controlada (`visualCap` hasta 30.000 instancias representando millones de piezas a 60 FPS), piezas especiales con balizas, consultas `O(1)` para robots/maquinaria, presets de calidad y liberación de memoria GPU (`_disposeRoomResources`).
- `js/game.js` — Orquestación modular de todos los sistemas, guardado automático cada 15s y al cerrar/ocultar pestaña, panel de pruebas `F2`.
- `README.md` — Actualizado con las 8 zonas, controles y comandos locales.

### Añadidos
- `js/economy.js` — Fórmulas centralizadas de economía compartidas entre el juego y el simulador.
- `js/save.js` — Guardado local versionado, validación, migración, recuperación ante corrupción y exportar/importar.
- `js/missions.js` — 11 misiones principales, 10 secundarias y 4 plantillas de desafíos breves.
- `js/collections.js` — Resumen de las 5 colecciones y clase `FigureViewer3D`.
- `js/zones.js` — Constructores 3D de arquitectura y mobiliario para Almacén Logístico, Centro de Reciclaje, Megafábrica y Ciudad LEGO.
- `js/automation.js` — Modelos 3D, animaciones y comportamiento `O(1)` de los 3 robots y las 5 máquinas industriales.
- `scripts/simulate_economy.mjs` — Pruebas unitarias automatizadas y simulador de progresión económica para 3 perfiles.
- `CLEANPIECES_2_0.md` — Esta documentación.

## 3. Explicación sencilla de los nuevos sistemas
- **Robots Recolectores:** Se compran en la pestaña *Robots* del mostrador físico (`E`). Buscan el montón más cercano, se desplazan hasta él, recogen piezas reales del suelo y las entregan en la caja (o al instante si hay Cinta Transportadora).
- **Maquinaria Industrial:** Se instala en la pestaña *Maquinaria*. La *Tolva* aumenta capacidad y valor, la *Cinta* evita viajes de vuelta a los robots, la *Estación de Clasificación* sube el valor y piezas especiales, la *Red de Succión* absorbe piezas reales del suelo y la *Prensa de Ensamblaje* acelera y asiste la mesa de montaje.
- **Piezas Especiales:** *Plateadas* (×8, desde Salón), *Doradas* (×25, desde Juguetería) y *Arcoíris* (×60 + 15s de Fiebre ×1.5, desde Almacén). Además de aparecer en el suelo con destello y por probabilidad, un contador garantizado y las misiones/figuras aseguran que nunca te quedes atascado por mala suerte.
- **Colecciones y Visor 3D (`C`):** Cada figura completada se desbloquea en la vitrina 3D interactiva. Completar una colección entera otorga un bono permanente (velocidad, valor, figuras, automatización o piezas especiales).
- **Prestigio (*Reconstrucción Industrial*):** Opcional, se desbloquea al llegar a la Megafábrica. Otorga *Planos Maestros* permanentes (+25% valor, +15% automatización/montaje, +10% capacidad por plano) conservando tus zonas desbloqueadas, colecciones, piezas especiales y misiones.

## 4. Tabla de progresión por zonas (estimación simulada)

| Zona | Piezas lógicas | Instancias 3D máx. | Valor base | Mecánica diferenciadora | Objetivo | Simulación Promedio (limpieza activa) |
|---|---:|---:|---:|---|---|---:|
| 01. Habitación | 4.800 | 4.800 | $1 | Recogida manual y primeras figuras | 0–10 min | 7,6 min (acum. 7,6) |
| 02. Salón | 42.000 | 12.000 | $2 | Barrido amplio y piezas plateadas | 10–25 min | 12,7 min (acum. 20,3) |
| 03. Juguetería | 220.000 | 18.000 | $4 | Robots compactos y piezas doradas | 25–45 min | 17,3 min (acum. 37,5) |
| 04. Fábrica LEGO | 1.500.000 | 22.000 | $8 | Tolvas, cintas y robot clasificador | 45–70 min | 23,0 min (acum. 60,5) |
| 05. Almacén Logístico | 4.500.000 | 24.000 | $16 | Pasillos por color (+30%) y Cañón Magnético | 70–100 min | 29,8 min (acum. 90,3) |
| 06. Centro de Reciclaje | 19.000.000 | 26.000 | $32 | Alta pureza (+45% especiales) y Robot Industrial | 100–135 min | 30,3 min (acum. 120,6) |
| 07. Megafábrica | 36.000.000 | 28.000 | $65 | Sinergia industrial (+25%) y Prestigio | 135–185 min | 44,5 min (acum. 165,1) |
| 08. Ciudad LEGO | 42.000.000 | 30.000 | $130 | Diorama a cielo abierto (+0,5× figuras) | 185–240 min | 56,8 min (acum. 221,8) |

> **Nota importante:** Estos tiempos proceden de la simulación automatizada (`scripts/simulate_economy.mjs`) de limpieza activa continua. Sumando compras, lectura de misiones, visor 3D y desafíos (~20–30 min reales), la estimación para un jugador promedio se sitúa en **~240 minutos (4 horas)**. Se recomienda realizar una prueba real de juego para validar la sensación de ritmo final.

## 5. Tabla de economía y herramientas principales

| Herramienta | Tecla | Precio base | Cap. base | Rol / Ventaja única |
|---|---:|---:|---:|---|
| Mano | `1` | $0 | 20 | ×2 detección de piezas especiales y desafíos de precisión |
| Cubo | `2` | $120 | 90 | Clasificación por color (+20% misiones de color) |
| Escoba y recogedor | `3` | $2.200 | 220 | Barrido fluido con velocidad extra al caminar |
| Aspiradora de mano | `4` | $18.000 | 850 | Cono frontal ampliable (Boquilla ciclónica) |
| Aspiradora industrial / Carro | `5` | $140.000 | 3.200 | Ruedas motorizadas + succión lateral pasiva al moverte |
| Cañón Magnético | `6` | $1.200.000 | 11.000 | Largo alcance + pulso clasificador de piezas especiales |
| Colector Conectado | `7` | $14.000.000 | 32.000 | Auto-depósito directo a tolvas (20%–70% venta instantánea) |

## 6. Resultados de pruebas y simulaciones
- **Pruebas unitarias (`node scripts/simulate_economy.mjs`)**: 100% superadas (8 zonas, 24 figuras con planos 3D válidos, 5 colecciones, guardado/carga, recuperación ante JSON corrupto, migración, exportar/importar, misiones/desafíos y prestigio).
- **Verificación de sintaxis y enlaces DOM**: todos los módulos `js/*.js` validados con `node --check` y todos los `getElementById` verificados contra `index.html`.
- **Simulación de 3 perfiles**:
  - **Casual:** ~386 min estimados (6,4 h), 8 figuras.
  - **Promedio:** ~222 min de limpieza activa (~240 min con gestión/menús = 4,0 h), 16 figuras.
  - **Optimizador:** ~168 min estimados (2,8 h), 23 figuras.

## 7. Problemas conocidos / Pendientes de validación en vivo
- La validación visual automatizada en Chrome no pudo conectarse en este entorno porque Chrome no tenía habilitado el puerto de depuración remota (`chrome://inspect/#remote-debugging`). Todas las comprobaciones lógicas, de sintaxis, DOM y simulación económica pasaron sin errores; queda recomendada una prueba rápida manual en navegador usando el panel `F2` para verificar visualmente las 4 zonas nuevas y el visor 3D.

## 8. Cómo ejecutar localmente y publicar en GitHub Pages
1. **Ejecutar localmente:** abre una terminal en la carpeta del proyecto y ejecuta `npx serve .` o `python -m http.server 8080`, luego entra en `http://localhost:8080`.
2. **Probar rápido cualquier sistema:** pulsa `F2` en partida para abrir el Panel de Administrador (saltar a cualquiera de las 8 zonas, añadir dinero/especiales, desplegar robots y maquinaria, probar prestigio y completar figuras).
3. **Publicar en GitHub Pages (cuando lo autorices):**
   ```bash
   git add -A
   git commit -m "CleanPieces 2.0: 8 zonas, robots, maquinaria, misiones, colecciones y guardado"
   git checkout main
   git merge feat/cleanpieces-2.0
   git push origin main
   ```
   *(No se ha publicado ni modificado `main` automáticamente, respetando tus instrucciones.)*
