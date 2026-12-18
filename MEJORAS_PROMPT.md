# Prompt de Mejoras — LegoClean (v2)

## Objetivo
Evolucionar **LegoClean** desde su primera versión jugable hacia un acabado más denso, táctil y realista en primera persona, sin perder el rendimiento a 60 FPS ni la estética artesanal propia de manual de construcción.

## Requisitos a implementar

1. **Aumentar la densidad de piezas en todas las salas**
   - Escalar el número de ladrillos LEGO repartidos por el suelo:
     - **Habitación:** 900 piezas.
     - **Salón:** 2.400 piezas.
     - **Juguetería:** 4.800 piezas.
     - **Fábrica de LEGO:** 9.500 piezas.
   - Reequilibrar el coste de piezas de las 12 figuras y la velocidad base de montaje para acompañar la nueva escala sin perder fluidez.

2. **Ampliar las tiendas con mejoras realmente diferenciadas**
   - Añadir una **tercera mejora única por herramienta** con mecánica propia (no solo capacidad/radio):
     - *Mano:* Pinza de precisión (posibilidad de agarrar una pieza extra cercana + bonus de valor en caja).
     - *Cubo:* Rejilla clasificadora (+valor de dinero en piezas recogidas con el cubo).
     - *Escoba y recogedor:* Barrido fluido (velocidad extra mientras barres y menor enfriamiento).
     - *Aspiradora de mano:* Boquilla ciclónica (cono más amplio y mayor atracción frontal).
     - *Aspiradora industrial / Carro:* Ruedas motorizadas (bonus de velocidad de movimiento con el carro y succión lateral pasiva al avanzar).
   - Ampliar las **mejoras de personaje y taller** a 6 mejoras distintas (velocidad al caminar, velocidad de montaje, alcance/imán, clasificación por color en la caja, acabado de vitrina para multiplicar aún más el pago de figuras y encaje experto con probabilidad de pieza doble).
   - Mantener la tienda rápida (`B`) como catálogo reducido frente al catálogo completo del mostrador físico (`E`).

3. **Evitar que las piezas sueltas se traspasen entre sí**
   - Implementar una **rejilla espacial (spatial hash)** al generar las piezas en el suelo para garantizar una separación mínima real entre ladrillos en la misma altura.
   - Cuando una zona de acumulación esté llena, apilar piezas limpiamente en una capa superior (`y + altura_ladrillo`) en lugar de solapar geometrías.

4. **Rediseñar la arquitectura de las 4 habitaciones**
   - Dotar a cada sala de personalidad arquitectónica propia:
     - *Habitación:* ventana real empotrada con marco y luz diurna, zócalo bicolor, pósteres enmarcados, lámpara de techo y alfombra tejida.
     - *Salón:* chimenea con repisa y resplandor cálido, ventanal con cortinas, vigas de madera en el techo y lámpara colgante.
     - *Juguetería:* escaparates con franja comercial, banderines colgantes por pasillo, paneles LED de techo y vitrinas iluminadas.
     - *Fábrica de LEGO:* cerchas metálicas en el techo, carriles amarillos de seguridad, luminarias industriales colgantes y puente grúa superior.

5. **Cambio de sala físico y realista (sin tarjeta de transición artificial)**
   - Construir un **hueco real en la pared norte** conectado a un **pasillo / vestíbulo 3D** detrás de la puerta.
   - Al alcanzar el 100% de limpieza, el jugador puede abrir físicamente la puerta (batiente sobre bisagras con sonido de pestillo) y **caminar a través del umbral** hacia la siguiente sala, entrando por la puerta trasera que se cierra suavemente detrás, sin carteles emergentes bloqueando la pantalla.

6. **Puertas realistas (eliminar el rectángulo plano oscuro)**
   - Modelar puertas arquitectónicas multipieza adaptadas a cada entorno (madera con cuarterones en Habitación/Salón, puerta acristalada de aluminio en Juguetería, puerta industrial metálica con franjas de seguridad y ojo de buey en Fábrica).
   - Incluir marco moldurado, umbral metálico, 3 bisagras, manilla 3D con roseta en ambos lados, mirilla/cristal superior y piloto de estado integrado junto al cierre.

7. **Mobiliario realista multipieza**
   - Sustituir bloques simples por muebles construidos con múltiples componentes en todas las salas y estaciones:
     - *Estaciones:* Caja con asas, refuerzos, interior hueco con ladrillos visibles y tapa abisagrada; Mesa de montaje con patas, travesaños, cajonera, lámpara flexo y placa verde con pivotes; Mostrador de tienda con caja registradora, vitrina frontal y sets expuestos.
     - *Mobiliario por sala:* Cama con cabecero, almohadas, edredón y mesilla con lámpara; escritorio con silla de ruedas y monitor; estantería con libros; sofá con cojines y reposabrazos; mesa de centro con bandeja; mueble de TV con pantalla y altavoces; planta en maceta con hojas; góndolas de juguetería con cajas de sets y vitrina con maqueta; cintas transportadoras con rodillos y piezas, prensas de inyección con tolva y palés con cajas en la fábrica.

## Restricciones técnicas
- Mantener la arquitectura modular (`index.html`, `style.css`, `js/data.js`, `js/world.js`, `js/game.js`).
- Preservar el renderizado instanciado en Three.js para soportar hasta 9.500 ladrillos con fluidez.
- Mantener toda la interfaz en español y la estética limpia de manual técnico.
