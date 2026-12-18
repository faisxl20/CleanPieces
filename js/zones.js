// Constructores 3D de arquitectura y mobiliario para las 4 zonas nuevas de CleanPieces 2.0:
// Zona 05: Almacén Logístico
// Zona 06: Centro de Reciclaje
// Zona 07: Megafábrica
// Zona 08: Ciudad LEGO (a cielo abierto)

import * as THREE from 'three';
import { LEGO_PALETTE } from './data.js';

export function buildNewZoneArchitecture(world, roomData) {
  const hw = roomData.width / 2;
  const hd = roomData.depth / 2;
  const H = roomData.height;

  if (roomData.id === 'almacen') {
    buildAlmacen(world, roomData, hw, hd, H);
  } else if (roomData.id === 'reciclaje') {
    buildReciclaje(world, roomData, hw, hd, H);
  } else if (roomData.id === 'megafabrica') {
    buildMegafabrica(world, roomData, hw, hd, H);
  } else if (roomData.id === 'ciudad') {
    buildCiudadLego(world, roomData, hw, hd, H);
  }
}

function buildAlmacen(w, roomData, hw, hd, H) {
  const steel = w._mat(0x334155, 0.42, 0.65);
  const orange = w._mat(0xe86a17, 0.32, 0.15);
  const blue = w._mat(0x1b5fd1, 0.35, 0.15);
  const yellow = w._mat(0xf5c400, 0.35, 0.1);
  const wood = w._mat(0xb88b55, 0.78);

  // Cerchas de techo y lucernarios
  for (let z = -hd + 3.5; z < hd - 2; z += 5.2) {
    w._addPart(new THREE.BoxGeometry(roomData.width, 0.34, 0.28), steel, 0, H - 0.3, z, 0, 0, 0, w.roomGroup, false);
    w._addPart(
      new THREE.PlaneGeometry(roomData.width * 0.65, 1.5),
      w._mat(0xffffff, 0.2, 0, { emissive: 0xfff8e6, emissiveIntensity: 0.78 }),
      0, H - 0.04, z, Math.PI / 2, 0, 0, w.roomGroup, false
    );
  }

  // Zonas pintadas por color en el suelo (refuerzan la mecánica de clasificación por color)
  const zoneCols = [0xd92323, 0x1b5fd1, 0xf5c400, 0x1f8a4c];
  for (let i = 0; i < 4; i++) {
    const zx = -9 + i * 6;
    w._addPart(
      new THREE.PlaneGeometry(4.4, 3.6),
      w._mat(zoneCols[i], 0.85, 0, { transparent: true, opacity: 0.22 }),
      zx, 0.005, -2.5, -Math.PI / 2, 0, 0, w.roomGroup, false
    );
  }

  // Estanterías industriales de paletización (cajas instanciadas en 1 draw call)
  const crateMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(0.95, 0.75, 0.95), w._mat(0xffffff, 0.55), 96);
  let ci = 0;
  for (const rx of [-9.5, 9.5]) {
    const rackLen = 13.5;
    const rz = -1.6;
    w._addContactShadow(rx, rz, 2.2, rackLen + 0.6);
    for (let z = rz - 6.2; z <= rz + 6.3; z += 3.1) {
      w._addPart(new THREE.BoxGeometry(0.14, 5.2, 0.14), blue, rx - 0.75, 2.6, z);
      w._addPart(new THREE.BoxGeometry(0.14, 5.2, 0.14), blue, rx + 0.75, 2.6, z);
    }
    for (let tier = 0; tier < 3; tier++) {
      const ty = 1.2 + tier * 1.65;
      w._addPart(new THREE.BoxGeometry(0.12, 0.16, rackLen), orange, rx - 0.75, ty, rz, 0, 0, 0, w.roomGroup, false);
      w._addPart(new THREE.BoxGeometry(0.12, 0.16, rackLen), orange, rx + 0.75, ty, rz, 0, 0, 0, w.roomGroup, false);
      for (let slot = 0; slot < 8; slot++) {
        const sz = rz - 5.6 + slot * 1.6;
        if (ci < 96) {
          w._dummy.position.set(rx, ty + 0.48, sz);
          w._dummy.rotation.set(0, 0, 0);
          w._dummy.scale.set(1, 0.9 + (slot % 2) * 0.2, 1);
          w._dummy.updateMatrix();
          crateMesh.setMatrixAt(ci, w._dummy.matrix);
          w._col.setHex(slot % 3 === 0 ? 0xc2935b : LEGO_PALETTE[(slot + tier) % 6]);
          crateMesh.setColorAt(ci, w._col);
          ci++;
        }
      }
    }
    w._addCollider(rx, rz, 1.9, rackLen + 0.3);
  }
  crateMesh.count = ci;
  crateMesh.instanceMatrix.needsUpdate = true;
  if (crateMesh.instanceColor) crateMesh.instanceColor.needsUpdate = true;
  w.roomGroup.add(crateMesh);

  // Muelles de carga (persianas metálicas en pared este)
  for (const dz of [-6.0, 1.5]) {
    w._addPart(new THREE.BoxGeometry(0.12, 3.6, 3.8), w._mat(0x94a3b8, 0.4, 0.55), hw - 0.08, 1.8, dz, 0, 0, 0, w.roomGroup, false);
    w._addPart(new THREE.BoxGeometry(0.24, 3.8, 0.22), yellow, hw - 0.14, 1.9, dz - 2.0, 0, 0, 0, w.roomGroup, false);
    w._addPart(new THREE.BoxGeometry(0.24, 3.8, 0.22), yellow, hw - 0.14, 1.9, dz + 2.0, 0, 0, 0, w.roomGroup, false);
  }

  // Carretilla elevadora 3D aparcada
  const fx = 4.2;
  const fz = -7.2;
  w._addContactShadow(fx, fz, 2.2, 3.2);
  const forkGroup = new THREE.Group();
  forkGroup.position.set(fx, 0, fz);
  forkGroup.rotation.y = -0.35;
  w._addPart(new THREE.BoxGeometry(1.3, 0.8, 1.9), yellow, 0, 0.62, 0, 0, 0, 0, forkGroup);
  w._addPart(new THREE.BoxGeometry(1.35, 0.72, 0.5), steel, 0, 0.58, -1.05, 0, 0, 0, forkGroup);
  for (const lx of [-0.58, 0.58]) {
    for (const lz of [-0.65, 0.55]) {
      w._addPart(new THREE.CylinderGeometry(0.28, 0.28, 0.22, 12), w._mat(0x1e2229, 0.7), lx * 1.15, 0.28, lz, 0, 0, Math.PI / 2, forkGroup);
      w._addPart(new THREE.BoxGeometry(0.08, 1.25, 0.08), steel, lx, 1.55, lz, 0, 0, 0, forkGroup);
    }
  }
  w._addPart(new THREE.BoxGeometry(1.26, 0.08, 1.35), steel, 0, 2.18, -0.05, 0, 0, 0, forkGroup);
  w._addPart(new THREE.BoxGeometry(0.12, 2.6, 0.12), steel, -0.36, 1.35, 1.05, 0, 0, 0, forkGroup);
  w._addPart(new THREE.BoxGeometry(0.12, 2.6, 0.12), steel, 0.36, 1.35, 1.05, 0, 0, 0, forkGroup);
  w._addPart(new THREE.BoxGeometry(0.14, 0.06, 1.1), steel, -0.36, 0.18, 1.6, 0, 0, 0, forkGroup);
  w._addPart(new THREE.BoxGeometry(0.14, 0.06, 1.1), steel, 0.36, 0.18, 1.6, 0, 0, 0, forkGroup);
  w._addPart(new THREE.BoxGeometry(1.15, 0.14, 1.0), wood, 0, 0.28, 1.6, 0, 0, 0, forkGroup);
  w._addPart(new THREE.BoxGeometry(0.95, 0.72, 0.85), blue, 0, 0.7, 1.6, 0, 0, 0, forkGroup);
  w.roomGroup.add(forkGroup);
  w._addCollider(fx, fz, 2.1, 3.0);
}

function buildReciclaje(w, roomData, hw, hd, H) {
  const ecoGreen = w._mat(0x1f8a4c, 0.38, 0.15);
  const steel = w._mat(0x475569, 0.38, 0.62);
  const dark = w._mat(0x1e293b, 0.45, 0.4);
  const tubeMat = w._mat(0xa7f3d0, 0.12, 0.1, { transparent: true, opacity: 0.45 });

  // Vigas verdes y luminarias lineales
  for (let z = -hd + 4; z < hd - 2; z += 5.5) {
    w._addPart(new THREE.BoxGeometry(roomData.width, 0.3, 0.28), ecoGreen, 0, H - 0.28, z, 0, 0, 0, w.roomGroup, false);
    w._addPart(
      new THREE.BoxGeometry(14, 0.1, 0.45),
      w._mat(0xffffff, 0.2, 0, { emissive: 0xd1fae5, emissiveIntensity: 0.85 }),
      0, H - 0.55, z, 0, 0, 0, w.roomGroup, false
    );
  }

  // 4 grandes tolvas de reciclaje por color (Rojo, Azul, Amarillo, Verde)
  // En pared oeste (side = -1) se concentran en zona norte/centro-norte para dejar bahía libre a la tienda (z = 4.2)
  const binColors = [0xd92323, 0x1b5fd1, 0xf5c400, 0x1f8a4c];
  const binPositions = [
    { x: -(hw - 2.3), z: -8.2 },
    { x: -(hw - 2.3), z: -2.2 },
    { x: hw - 2.3, z: -6.5 },
    { x: hw - 2.3, z: 1.5 },
  ];
  for (let i = 0; i < 4; i++) {
    const { x: bx, z: bz } = binPositions[i];
    w._addContactShadow(bx, bz, 2.8, 2.8);
    w._addPart(new THREE.BoxGeometry(2.2, 1.8, 2.2), w._mat(binColors[i], 0.3, 0.12), bx, 0.9, bz);
    w._addPart(new THREE.CylinderGeometry(1.35, 0.9, 1.1, 8), steel, bx, 2.35, bz);
    // Tubo neumático elevado conectando hacia el centro
    const tubeLen = Math.abs(bx) - 1.5;
    w._addPart(
      new THREE.CylinderGeometry(0.28, 0.28, tubeLen, 10),
      tubeMat,
      bx * 0.5, 4.4, bz,
      0, 0, Math.PI / 2, w.roomGroup, false
    );
    w._addPart(new THREE.CylinderGeometry(0.26, 0.26, 1.7, 10), tubeMat, bx, 3.6, bz, 0, 0, 0, w.roomGroup, false);
    w._addCollider(bx, bz, 2.5, 2.5);
  }

  // Arco clasificador óptico central
  const ox = 0;
  const oz = -5.8;
  w._addContactShadow(ox, oz, 6.2, 2.6);
  w._addPart(new THREE.BoxGeometry(0.85, 3.8, 2.0), steel, ox - 2.6, 1.9, oz);
  w._addPart(new THREE.BoxGeometry(0.85, 3.8, 2.0), steel, ox + 2.6, 1.9, oz);
  w._addPart(new THREE.BoxGeometry(6.2, 0.95, 2.2), ecoGreen, ox, 4.1, oz);
  w._addPart(
    new THREE.BoxGeometry(4.4, 0.14, 0.4),
    w._mat(0x34d399, 0.15, 0, { emissive: 0x10b981, emissiveIntensity: 1.1 }),
    ox, 3.55, oz, 0, 0, 0, w.roomGroup, false
  );
  // Cilindro óptico animado registrado en animatedProps
  const drum = w._addPart(new THREE.CylinderGeometry(0.65, 0.65, 3.6, 16), dark, ox, 4.95, oz, 0, 0, Math.PI / 2);
  w.animatedProps.push({ mesh: drum, type: 'spinX', speed: 1.4 });
  w._addCollider(ox - 2.6, oz, 1.0, 2.1);
  w._addCollider(ox + 2.6, oz, 1.0, 2.1);
}

function buildMegafabrica(w, roomData, hw, hd, H) {
  const darkSteel = w._mat(0x1e293b, 0.32, 0.72);
  const slate = w._mat(0x475569, 0.36, 0.6);
  const cyanNeon = w._mat(0x22d3ee, 0.15, 0, { emissive: 0x06b6d4, emissiveIntensity: 1.1 });
  const amberNeon = w._mat(0xfbbf24, 0.18, 0, { emissive: 0xf59e0b, emissiveIntensity: 0.95 });

  // Estructura de techo futurista + neón cian
  for (let z = -hd + 4; z < hd - 2; z += 5.8) {
    w._addPart(new THREE.BoxGeometry(roomData.width, 0.45, 0.36), darkSteel, 0, H - 0.35, z, 0, 0, 0, w.roomGroup, false);
    w._addPart(new THREE.BoxGeometry(roomData.width * 0.78, 0.08, 0.18), cyanNeon, 0, H - 0.62, z, 0, 0, 0, w.roomGroup, false);
  }

  // Silos gigantes de polímero ABS en las paredes laterales
  // En pared oeste (side = -1) dejamos una bahía amplia (z ∈ [-2.5, +6.0]) libre para la tienda en z = 1.8
  const westSiloZs = [-10.2, -5.2, 8.4];
  const eastSiloZs = [-9.5, -2.0, 5.5];
  for (const side of [-1, 1]) {
    const zList = side === -1 ? westSiloZs : eastSiloZs;
    for (let i = 0; i < zList.length; i++) {
      const sx = side * (hw - 2.1);
      const sz = zList[i];
      w._addContactShadow(sx, sz, 2.9, 2.9);
      w._addPart(new THREE.CylinderGeometry(1.25, 1.25, 5.4, 16), slate, sx, 2.7, sz);
      w._addPart(new THREE.CylinderGeometry(1.32, 1.32, 0.25, 16), darkSteel, sx, 1.4, sz);
      w._addPart(new THREE.CylinderGeometry(1.32, 1.32, 0.25, 16), darkSteel, sx, 4.0, sz);
      w._addPart(new THREE.BoxGeometry(0.18, 3.2, 0.18), i % 2 === 0 ? cyanNeon : amberNeon, sx - side * 1.26, 2.7, sz, 0, 0, 0, w.roomGroup, false);
      w._addCollider(sx, sz, 2.7, 2.7);
    }
  }

  // Dos reactores de inyección gemelos con brazos robóticos articulados animados
  for (const rx of [-7.5, 7.5]) {
    const rz = -5.2;
    w._addContactShadow(rx, rz, 3.6, 3.6);
    w._addPart(new THREE.BoxGeometry(3.1, 0.6, 3.1), darkSteel, rx, 0.3, rz);
    w._addPart(new THREE.CylinderGeometry(0.95, 1.15, 3.8, 16), slate, rx, 2.4, rz);
    w._addPart(new THREE.CylinderGeometry(0.55, 0.55, 4.2, 14), cyanNeon, rx, 2.5, rz, 0, 0, 0, w.roomGroup, false);

    // Brazo robótico articulado giratorio
    const armPivot = new THREE.Group();
    armPivot.position.set(rx, 4.4, rz);
    w._addPart(new THREE.BoxGeometry(2.6, 0.34, 0.34), amberNeon, 1.1, 0.2, 0, 0, 0, 0.18, armPivot);
    w._addPart(new THREE.BoxGeometry(0.32, 1.1, 0.32), darkSteel, 2.3, -0.25, 0, 0, 0, 0, armPivot);
    w.roomGroup.add(armPivot);
    w.animatedProps.push({ mesh: armPivot, type: 'oscillateY', speed: 0.9, amp: 0.95, base: rx < 0 ? 0 : Math.PI });
    w._addCollider(rx, rz, 3.3, 3.3);
  }

  // Puente de control elevado en zona norte
  w._addPart(new THREE.BoxGeometry(14, 0.45, 2.2), darkSteel, 0, 5.2, -hd + 3.2, 0, 0, 0, w.roomGroup, false);
  w._addPart(new THREE.BoxGeometry(14, 0.14, 0.16), amberNeon, 0, 6.0, -hd + 4.25, 0, 0, 0, w.roomGroup, false);
}

function buildCiudadLego(w, roomData, hw, hd, H) {
  const asphalt = w._mat(0x3f4652, 0.85);
  const sidewalk = w._mat(0xd6d3cc, 0.78);
  const grass = w._mat(0x229452, 0.82);
  const whitePaint = w._mat(0xf8fafc, 0.6);
  const yellowPaint = w._mat(0xf5c400, 0.5);
  const water = w._mat(0x38bdf8, 0.12, 0.1, { emissive: 0x0284c7, emissiveIntensity: 0.35 });

  // Avenidas en cruz + pasos de cebra
  w._addPart(new THREE.PlaneGeometry(7.2, roomData.depth - 1), asphalt, 0, 0.004, 0, -Math.PI / 2, 0, 0, w.roomGroup, false);
  w._addPart(new THREE.PlaneGeometry(roomData.width - 1, 6.8), asphalt, 0, 0.005, -1.5, -Math.PI / 2, 0, 0, w.roomGroup, false);

  for (let z = -hd + 3; z < hd - 3; z += 3.2) {
    if (Math.abs(z + 1.5) < 4.5) continue;
    w._addPart(new THREE.PlaneGeometry(0.22, 1.5), yellowPaint, 0, 0.008, z, -Math.PI / 2, 0, 0, w.roomGroup, false);
  }
  for (let s = -2.4; s <= 2.4; s += 0.95) {
    w._addPart(new THREE.PlaneGeometry(0.45, 1.8), whitePaint, s, 0.008, 3.0, -Math.PI / 2, 0, 0, w.roomGroup, false);
    w._addPart(new THREE.PlaneGeometry(0.45, 1.8), whitePaint, s, 0.008, -6.0, -Math.PI / 2, 0, 0, w.roomGroup, false);
  }

  // Nubes LEGO flotando en el cielo abierto
  const cloudMat = w._mat(0xffffff, 0.9, 0, { emissive: 0xf8fafc, emissiveIntensity: 0.3 });
  for (let i = 0; i < 6; i++) {
    const cg = new THREE.Group();
    const cx = -16 + i * 6.5;
    const cz = -12 + (i % 3) * 10;
    w._addPart(new THREE.BoxGeometry(3.8, 0.9, 2.2), cloudMat, 0, 0, 0, 0, 0, 0, cg, false);
    w._addPart(new THREE.BoxGeometry(2.2, 0.7, 1.6), cloudMat, 0.4, 0.65, 0, 0, 0, 0, cg, false);
    cg.position.set(cx, H - 1.2 + (i % 2) * 1.1, cz);
    w.roomGroup.add(cg);
    w.animatedProps.push({ mesh: cg, type: 'driftX', speed: 0.35 + (i % 3) * 0.12, limit: hw + 4 });
  }

  // Edificios modulares LEGO en las 4 esquinas / perímetro
  const buildings = [
    { x: -hw + 4.0, z: -hd + 4.8, bw: 5.2, bd: 5.2, bh: 9.5, col: 0x1b5fd1 },
    { x: hw - 4.0, z: -hd + 4.8, bw: 5.4, bd: 5.0, bh: 10.8, col: 0xd92323 },
    { x: -hw + 4.0, z: hd - 6.5, bw: 5.0, bd: 4.8, bh: 8.2, col: 0xf5c400 },
    { x: hw - 4.0, z: hd - 6.5, bw: 5.2, bd: 5.0, bh: 9.0, col: 0x0ea5a4 },
  ];
  const winGeo = new THREE.BoxGeometry(0.75, 0.95, 0.08);
  const winMat = w._mat(0xdbeafe, 0.15, 0.1, { emissive: 0x93c5fd, emissiveIntensity: 0.4 });
  const winInst = new THREE.InstancedMesh(winGeo, winMat, 128);
  let wi = 0;

  for (const b of buildings) {
    w._addContactShadow(b.x, b.z, b.bw + 0.8, b.bd + 0.8);
    w._addPart(new THREE.BoxGeometry(b.bw + 0.8, 0.18, b.bd + 0.8), sidewalk, b.x, 0.09, b.z);
    w._addPart(new THREE.BoxGeometry(b.bw, b.bh, b.bd), w._mat(b.col, 0.38), b.x, b.bh / 2 + 0.18, b.z);
    w._addPart(new THREE.BoxGeometry(b.bw + 0.25, 0.32, b.bd + 0.25), whitePaint, b.x, b.bh + 0.3, b.z);
    w._addCollider(b.x, b.z, b.bw + 0.9, b.bd + 0.9);

    const faceZ = b.z > 0 ? b.z - b.bd / 2 - 0.04 : b.z + b.bd / 2 + 0.04;
    for (let fy = 1.8; fy < b.bh - 0.6; fy += 1.65) {
      for (const fxOff of [-1.4, 0, 1.4]) {
        if (wi < 128) {
          w._dummy.position.set(b.x + fxOff, fy, faceZ);
          w._dummy.rotation.set(0, 0, 0);
          w._dummy.scale.set(1, 1, 1);
          w._dummy.updateMatrix();
          winInst.setMatrixAt(wi++, w._dummy.matrix);
        }
      }
    }
  }
  winInst.count = wi;
  winInst.instanceMatrix.needsUpdate = true;
  w.roomGroup.add(winInst);

  // Parque central con fuente LEGO
  const px = 0;
  const pz = -1.5;
  w._addPart(new THREE.CylinderGeometry(3.4, 3.5, 0.16, 24), grass, px, 0.08, pz);
  w._addPart(new THREE.CylinderGeometry(1.75, 1.9, 0.55, 18), sidewalk, px, 0.35, pz);
  w._addPart(new THREE.CylinderGeometry(1.5, 1.5, 0.12, 18), water, px, 0.6, pz, 0, 0, 0, w.roomGroup, false);
  w._addPart(new THREE.CylinderGeometry(0.28, 0.42, 1.35, 12), sidewalk, px, 0.95, pz);
  w._addPart(new THREE.SphereGeometry(0.32, 12, 10), water, px, 1.72, pz, 0, 0, 0, w.roomGroup, false);
  w._addCollider(px, pz, 3.8, 3.8);

  // Árboles LEGO en las esquinas del parque
  for (const [tx, tz] of [[-7.2, -7.2], [7.2, -7.2], [-7.2, 4.8], [7.2, 4.8]]) {
    w._addPart(new THREE.CylinderGeometry(0.24, 0.3, 1.6, 8), w._mat(0x7c4a26, 0.78), tx, 0.8, tz);
    w._addPart(new THREE.BoxGeometry(1.8, 1.3, 1.8), grass, tx, 2.0, tz);
    w._addPart(new THREE.BoxGeometry(1.2, 0.9, 1.2), w._mat(0x1f8a4c, 0.75), tx, 2.95, tz);
    w._addCollider(tx, tz, 0.9, 0.9);
  }

  // Viga elevada de monorraíl cruzando la ciudad
  w._addPart(new THREE.BoxGeometry(roomData.width - 2, 0.52, 0.85), w._mat(0xe2e8f0, 0.35, 0.3), 0, 7.6, -9.8, 0, 0, 0, w.roomGroup, false);
  const monorail = new THREE.Group();
  w._addPart(new THREE.BoxGeometry(5.2, 1.05, 1.15), w._mat(0xd92323, 0.25), 0, 0, 0, 0, 0, 0, monorail, false);
  w._addPart(new THREE.BoxGeometry(4.6, 0.42, 1.2), w._mat(0x38bdf8, 0.15), 0, 0.18, 0, 0, 0, 0, monorail, false);
  monorail.position.set(0, 8.38, -9.8);
  w.roomGroup.add(monorail);
  w.animatedProps.push({ mesh: monorail, type: 'driftX', speed: 4.2, limit: hw - 3 });
}
