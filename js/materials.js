// CleanPieces — Biblioteca de materiales y geometrías "Toy Factory Premium 2.0" (stylized low poly).
// Reutilizable en las 8 zonas: todos los materiales, texturas y geometrías se cachean y se comparten.
// Los materiales se registran en las cachés del mundo (matCache/texCache) para que
// _disposeRoomResources() no los libere al cambiar de sala.
import * as THREE from 'three';

// ---------------------------------------------------------------------------
// PALETA BASE (Biblia Visual 2.0)
// ---------------------------------------------------------------------------
export const TOY_PALETTE = {
  red: 0xd93829,
  redDeep: 0x9e1f17,
  terracotta: 0xd97a38,
  blue: 0x2665c9,
  tealWall: 0x5b829d,
  tealDeep: 0x3f627a,
  sky: 0x8bb6d4,
  yellow: 0xf4be1a,
  mustard: 0xe3a82b,
  green: 0x2a8a56,
  cream: 0xf6eedf,
  warmWhite: 0xfaf6ee,
  oatmeal: 0xf2e6d0,
  woodHoney: 0xc2864d,
  woodLight: 0xd8ae7e,
  woodMid: 0xb27643,
  woodDark: 0x6e4324,
  graphite: 0x282e38,
  steel: 0xa6b2c2,
  brass: 0xd8ac4e,
};

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shade(hex, f) {
  const c = new THREE.Color(hex);
  c.r = Math.min(1, c.r * f);
  c.g = Math.min(1, c.g * f);
  c.b = Math.min(1, c.b * f);
  return `#${c.getHexString()}`;
}

function finishTex(canvas, repeat = true) {
  const tex = new THREE.CanvasTexture(canvas);
  if (repeat) tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

// ---------------------------------------------------------------------------
// TEXTURAS PROCEDURALES LIGERAS (STYLIZED LOW POLY)
// ---------------------------------------------------------------------------

// Tablones de madera miel con biseles claros, variación cálida y veta estilizada
export function createPlankTexture(baseHex, size = 512) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const ctx = c.getContext('2d');
  const rnd = mulberry32(2026);
  const rows = 8;
  const rh = size / rows;
  for (let r = 0; r < rows; r++) {
    const j0 = rnd() * size;
    const j1 = (j0 + size * 0.5) % size;
    const bounds = [0, ...[j0, j1].sort((a, b) => a - b), size];
    for (let s = 0; s < bounds.length - 1; s++) {
      const x0 = bounds[s];
      const x1 = bounds[s + 1];
      ctx.fillStyle = shade(baseHex, 0.86 + rnd() * 0.26);
      ctx.fillRect(x0, r * rh, x1 - x0, rh);
      // veta cálida suave
      for (let g = 0; g < 5; g++) {
        const gy = r * rh + rh * (0.12 + g * 0.19) + rnd() * 2;
        ctx.strokeStyle = `rgba(62,32,10,${0.06 + rnd() * 0.07})`;
        ctx.lineWidth = Math.max(1, size / 256);
        ctx.beginPath();
        ctx.moveTo(x0, gy);
        for (let x = x0; x <= x1; x += size / 16) {
          ctx.lineTo(x, gy + Math.sin(x * 0.03 + g + r) * (size / 220));
        }
        ctx.stroke();
      }
      // junta de testa con bisel
      ctx.fillStyle = 'rgba(38,18,6,0.55)';
      ctx.fillRect(x0, r * rh, Math.max(1.5, size / 220), rh);
      ctx.fillStyle = 'rgba(255,235,200,0.16)';
      ctx.fillRect(x0 + Math.max(1.5, size / 220), r * rh, 1.5, rh);
    }
    // junta horizontal con sombra y bisel superior
    const gH = Math.max(2, size / 180);
    ctx.fillStyle = 'rgba(38,18,6,0.58)';
    ctx.fillRect(0, r * rh + rh - gH, size, gH);
    ctx.fillStyle = 'rgba(255,240,210,0.18)';
    ctx.fillRect(0, r * rh, size, gH * 0.6);
  }
  return finishTex(c);
}

// Veta de madera estilizada para muebles
export function createWoodGrainTexture(baseHex, size = 128) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const ctx = c.getContext('2d');
  const rnd = mulberry32(baseHex ^ 0x9e37);
  ctx.fillStyle = shade(baseHex, 1);
  ctx.fillRect(0, 0, size, size);
  for (let y = 0; y < size; y += 2) {
    const a = 0.035 + rnd() * 0.06;
    ctx.fillStyle = rnd() > 0.45 ? `rgba(55,28,8,${a})` : `rgba(255,236,205,${a * 0.85})`;
    ctx.fillRect(0, y, size, 1 + (rnd() > 0.65 ? 1 : 0));
  }
  return finishTex(c);
}

// Papel pintado infantil de rayas verticales suaves (cálido, con personalidad)
export function createWallpaperTexture(baseHex, stripeHex, size = 128) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const ctx = c.getContext('2d');
  ctx.fillStyle = shade(baseHex, 1);
  ctx.fillRect(0, 0, size, size);
  const stripes = 4;
  const sw = size / stripes;
  ctx.fillStyle = shade(stripeHex, 1);
  for (let i = 0; i < stripes; i += 2) {
    ctx.fillRect(i * sw, 0, sw * 0.46, size);
  }
  // textura fina de papel
  const rnd = mulberry32(baseHex ^ 0x2411);
  for (let i = 0; i < 180; i++) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.03)' : 'rgba(60,40,20,0.025)';
    ctx.fillRect(rnd() * size, rnd() * size, 2, 2);
  }
  return finishTex(c);
}

// Tejido estilizado con trama suave
export function createWeaveTexture(baseHex, size = 128) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const ctx = c.getContext('2d');
  ctx.fillStyle = shade(baseHex, 1);
  ctx.fillRect(0, 0, size, size);
  for (let y = 0; y < size; y += 4) {
    ctx.fillStyle = y % 8 === 0 ? 'rgba(255,255,255,0.07)' : 'rgba(0,0,0,0.06)';
    ctx.fillRect(0, y, size, 2);
  }
  for (let x = 0; x < size; x += 4) {
    ctx.fillStyle = x % 8 === 0 ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.05)';
    ctx.fillRect(x, 0, 2, size);
  }
  return finishTex(c);
}

// Colcha acolchada con patrón de costuras en rombos/cuadrícula
export function createQuiltTexture(baseHex, size = 128) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const ctx = c.getContext('2d');
  ctx.fillStyle = shade(baseHex, 1);
  ctx.fillRect(0, 0, size, size);
  const step = size / 4;
  ctx.strokeStyle = 'rgba(255,255,255,0.16)';
  ctx.lineWidth = 2;
  for (let i = -size; i <= size * 2; i += step) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + size, size);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(i, size);
    ctx.lineTo(i + size, 0);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(0,0,0,0.14)';
  for (let y = step / 2; y < size; y += step) {
    for (let x = step / 2; x < size; x += step) {
      ctx.beginPath();
      ctx.arc(x, y, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  return finishTex(c);
}

// Pintura mate con ligero rodillo vertical
export function createPaintTexture(baseHex, size = 128) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const ctx = c.getContext('2d');
  const rnd = mulberry32(baseHex ^ 0x51ed);
  ctx.fillStyle = shade(baseHex, 1);
  ctx.fillRect(0, 0, size, size);
  for (let x = 0; x < size; x += 3) {
    ctx.fillStyle = `rgba(${rnd() > 0.5 ? '255,255,255' : '50,38,24'},${0.015 + rnd() * 0.02})`;
    ctx.fillRect(x, 0, 2 + rnd() * 3, size);
  }
  return finishTex(c);
}

// Toldo a rayas rojo y crema para la Tienda Taller
export function createAwningTexture(colorA = '#d93829', colorB = '#faf4e6', size = 256) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const ctx = c.getContext('2d');
  const stripes = 8;
  const w = size / stripes;
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 === 0 ? colorA : colorB;
    ctx.fillRect(i * w, 0, w, size);
  }
  // borde inferior sutil
  ctx.fillStyle = 'rgba(0,0,0,0.08)';
  ctx.fillRect(0, size - 14, size, 14);
  return finishTex(c);
}

// Cielo exterior estilizado con nubes y colinas verdes (para la ventana)
export function createWindowSkyTexture(size = 256) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 0, size);
  g.addColorStop(0, '#6db8f2');
  g.addColorStop(0.58, '#bae2ff');
  g.addColorStop(0.76, '#fff1d0');
  g.addColorStop(1, '#cde6a8');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);

  // Sol suave
  ctx.fillStyle = 'rgba(255,248,210,0.92)';
  ctx.beginPath();
  ctx.arc(size * 0.24, size * 0.24, size * 0.11, 0, Math.PI * 2);
  ctx.fill();

  // Nubes estilizadas
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  const cloud = (cx, cy, r) => {
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.arc(cx + r * 0.85, cy + r * 0.1, r * 0.78, 0, Math.PI * 2);
    ctx.arc(cx - r * 0.8, cy + r * 0.15, r * 0.7, 0, Math.PI * 2);
    ctx.fill();
  };
  cloud(size * 0.68, size * 0.28, size * 0.085);
  cloud(size * 0.35, size * 0.46, size * 0.065);

  // Colinas lejanas
  ctx.fillStyle = '#7bbf6a';
  ctx.beginPath();
  ctx.moveTo(0, size);
  ctx.quadraticCurveTo(size * 0.28, size * 0.72, size * 0.6, size * 0.84);
  ctx.quadraticCurveTo(size * 0.85, size * 0.92, size, size * 0.78);
  ctx.lineTo(size, size);
  ctx.fill();

  ctx.fillStyle = '#569c52';
  ctx.beginPath();
  ctx.moveTo(0, size);
  ctx.quadraticCurveTo(size * 0.4, size * 0.84, size * 0.82, size * 0.94);
  ctx.lineTo(size, size);
  ctx.fill();

  return finishTex(c, false);
}

// Mancha de luz de ventana (cuatro cristales con sombra del marco)
export function createWindowLightTexture(size = 128) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, size, size);
  ctx.filter = 'blur(4px)';
  ctx.fillStyle = 'rgba(255,232,175,1)';
  const g = size * 0.07;
  const half = size / 2;
  for (const [x, y] of [[g, g], [half + g / 2, g], [g, half + g / 2], [half + g / 2, half + g / 2]]) {
    ctx.fillRect(x, y, half - g * 1.5, half - g * 1.5);
  }
  return finishTex(c, false);
}

// Haz volumétrico suave con bordes difuminados en horizontal y vertical
export function createSunbeamTexture(size = 128) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(size * 0.5, size * 0.15, size * 0.04, size * 0.5, size * 0.45, size * 0.52);
  g.addColorStop(0, 'rgba(255,240,198,0.34)');
  g.addColorStop(0.55, 'rgba(255,236,188,0.12)');
  g.addColorStop(1, 'rgba(255,236,188,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  return finishTex(c, false);
}

// Pósters estilizados (cohete blueprint, Bauhaus LEGO, castillo/montañas)
export function createPosterTexture(variant = 'rocket', size = 256) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const ctx = c.getContext('2d');

  if (variant === 'rocket') {
    ctx.fillStyle = '#1d3557';
    ctx.fillRect(0, 0, size, size);
    // cuadrícula blueprint
    ctx.strokeStyle = 'rgba(168,218,220,0.18)';
    ctx.lineWidth = 1;
    for (let i = 0; i < size; i += 24) {
      ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, size); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(size, i); ctx.stroke();
    }
    // círculo lunar
    ctx.fillStyle = '#f4be1a';
    ctx.beginPath(); ctx.arc(size * 0.72, size * 0.24, size * 0.12, 0, Math.PI * 2); ctx.fill();
    // cohete estilizado
    ctx.fillStyle = '#faf6ee';
    ctx.beginPath();
    ctx.moveTo(size * 0.5, size * 0.16);
    ctx.quadraticCurveTo(size * 0.64, size * 0.36, size * 0.6, size * 0.68);
    ctx.lineTo(size * 0.4, size * 0.68);
    ctx.quadraticCurveTo(size * 0.36, size * 0.36, size * 0.5, size * 0.16);
    ctx.fill();
    // punta y aletas rojas
    ctx.fillStyle = '#d93829';
    ctx.beginPath();
    ctx.moveTo(size * 0.5, size * 0.16);
    ctx.lineTo(size * 0.57, size * 0.3);
    ctx.lineTo(size * 0.43, size * 0.3);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(size * 0.4, size * 0.56); ctx.lineTo(size * 0.28, size * 0.74); ctx.lineTo(size * 0.42, size * 0.68); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(size * 0.6, size * 0.56); ctx.lineTo(size * 0.72, size * 0.74); ctx.lineTo(size * 0.58, size * 0.68); ctx.fill();
    // ventanilla
    ctx.fillStyle = '#5bb8f5';
    ctx.beginPath(); ctx.arc(size * 0.5, size * 0.44, size * 0.065, 0, Math.PI * 2); ctx.fill();
    // llama
    ctx.fillStyle = '#f4be1a';
    ctx.beginPath();
    ctx.moveTo(size * 0.44, size * 0.69); ctx.lineTo(size * 0.5, size * 0.86); ctx.lineTo(size * 0.56, size * 0.69); ctx.fill();
  } else if (variant === 'bauhaus') {
    ctx.fillStyle = '#faf3e3';
    ctx.fillRect(0, 0, size, size);
    // composición geométrica de bloques de juguete
    ctx.fillStyle = '#2665c9';
    ctx.fillRect(size * 0.12, size * 0.14, size * 0.44, size * 0.32);
    ctx.fillStyle = '#1b4a96';
    ctx.fillRect(size * 0.18, size * 0.09, size * 0.12, size * 0.05);
    ctx.fillRect(size * 0.38, size * 0.09, size * 0.12, size * 0.05);

    ctx.fillStyle = '#d93829';
    ctx.beginPath(); ctx.arc(size * 0.68, size * 0.54, size * 0.22, 0, Math.PI * 2); ctx.fill();

    ctx.fillStyle = '#f4be1a';
    ctx.fillRect(size * 0.12, size * 0.54, size * 0.48, size * 0.28);
    ctx.fillStyle = '#d49d10';
    ctx.fillRect(size * 0.18, size * 0.49, size * 0.12, size * 0.05);
    ctx.fillRect(size * 0.4, size * 0.49, size * 0.12, size * 0.05);

    ctx.fillStyle = '#282e38';
    ctx.fillRect(size * 0.12, size * 0.87, size * 0.76, size * 0.04);
  } else {
    // paisaje / castillo de bloques
    ctx.fillStyle = '#f8e6c8';
    ctx.fillRect(0, 0, size, size);
    ctx.fillStyle = '#e38a3b';
    ctx.beginPath(); ctx.arc(size * 0.5, size * 0.44, size * 0.28, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#5b829d';
    ctx.beginPath(); ctx.moveTo(0, size * 0.82); ctx.lineTo(size * 0.36, size * 0.46); ctx.lineTo(size * 0.7, size * 0.82); ctx.fill();
    ctx.fillStyle = '#3f627a';
    ctx.beginPath(); ctx.moveTo(size * 0.35, size * 0.82); ctx.lineTo(size * 0.74, size * 0.4); ctx.lineTo(size, size * 0.82); ctx.fill();
    ctx.fillStyle = '#2a8a56';
    ctx.fillRect(0, size * 0.78, size, size * 0.22);
  }
  return finishTex(c, false);
}

// Pantalla del monitor del escritorio (interfaz blueprint CleanPieces)
export function createMonitorTexture(size = 256) {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size * 0.6;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#0f1c2e';
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.strokeStyle = 'rgba(56,189,248,0.18)';
  for (let i = 0; i < c.width; i += 16) {
    ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, c.height); ctx.stroke();
  }
  for (let j = 0; j < c.height; j += 16) {
    ctx.beginPath(); ctx.moveTo(0, j); ctx.lineTo(c.width, j); ctx.stroke();
  }
  // barra superior
  ctx.fillStyle = '#1e3a5f';
  ctx.fillRect(0, 0, c.width, 20);
  ctx.fillStyle = '#f4be1a'; ctx.fillRect(8, 6, 8, 8);
  ctx.fillStyle = '#d93829'; ctx.fillRect(20, 6, 8, 8);
  ctx.fillStyle = '#2a8a56'; ctx.fillRect(32, 6, 8, 8);
  // bloque 3D estilizado en pantalla
  ctx.fillStyle = '#38bdf8';
  ctx.fillRect(92, 46, 72, 44);
  ctx.fillStyle = '#f4be1a';
  ctx.fillRect(102, 36, 16, 10);
  ctx.fillRect(138, 36, 16, 10);
  // barras laterales
  ctx.fillStyle = 'rgba(255,255,255,0.22)';
  ctx.fillRect(12, 34, 52, 8);
  ctx.fillRect(12, 50, 40, 8);
  ctx.fillRect(12, 66, 46, 8);
  ctx.fillStyle = '#22c55e';
  ctx.fillRect(12, 118, 120, 10);
  return finishTex(c, false);
}

// Tapete de corte / baseplate de la Mesa de Montaje
export function createCuttingMatTexture(size = 256) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#1d7a46';
  ctx.fillRect(0, 0, size, size);
  ctx.strokeStyle = 'rgba(255,255,255,0.28)';
  ctx.lineWidth = 1;
  const step = size / 12;
  for (let i = step; i < size; i += step) {
    ctx.beginPath(); ctx.moveTo(i, 10); ctx.lineTo(i, size - 10); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(10, i); ctx.lineTo(size - 10, i); ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(255,255,255,0.65)';
  ctx.lineWidth = 3;
  ctx.strokeRect(10, 10, size - 20, size - 20);
  return finishTex(c, false);
}

// Alfombra de juegos estilizada con borde cosido y geometría cálida
export function createPlayRugTexture(size = 256) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#e7d7b9';
  ctx.fillRect(0, 0, size, size);
  // marco azul pizarra
  ctx.strokeStyle = '#3f627a';
  ctx.lineWidth = 14;
  ctx.strokeRect(18, 18, size - 36, size - 36);
  // línea discontinua crema (costura)
  ctx.strokeStyle = '#faf4e6';
  ctx.lineWidth = 3;
  ctx.setLineDash([8, 6]);
  ctx.strokeRect(18, 18, size - 36, size - 36);
  ctx.setLineDash([]);
  // patrón central geométrico suave
  ctx.fillStyle = '#d97a38';
  ctx.beginPath(); ctx.arc(size * 0.5, size * 0.5, size * 0.2, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#f4be1a';
  ctx.beginPath(); ctx.arc(size * 0.5, size * 0.5, size * 0.12, 0, Math.PI * 2); ctx.fill();
  return finishTex(c, false);
}

// Esfera del reloj de pared
export function createClockTexture(size = 128) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const ctx = c.getContext('2d');
  const cx = size / 2;
  ctx.fillStyle = '#faf6ee';
  ctx.beginPath(); ctx.arc(cx, cx, cx - 2, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#282e38';
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    ctx.lineWidth = i % 3 === 0 ? 3 : 1.5;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * (cx * 0.72), cx + Math.sin(a) * (cx * 0.72));
    ctx.lineTo(cx + Math.cos(a) * (cx * 0.88), cx + Math.sin(a) * (cx * 0.88));
    ctx.stroke();
  }
  ctx.lineWidth = 3.5;
  ctx.beginPath(); ctx.moveTo(cx, cx); ctx.lineTo(cx - cx * 0.35, cx - cx * 0.25); ctx.stroke();
  ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.moveTo(cx, cx); ctx.lineTo(cx + cx * 0.42, cx - cx * 0.4); ctx.stroke();
  ctx.fillStyle = '#d93829';
  ctx.beginPath(); ctx.arc(cx, cx, 4, 0, Math.PI * 2); ctx.fill();
  return finishTex(c, false);
}

// ---------------------------------------------------------------------------
// GEOMETRÍAS REUTILIZABLES
// ---------------------------------------------------------------------------
const _geoCache = new Map();

export function roundedBoxGeometry(w, h, d, r = 0.03, segments = 2) {
  const rr = Math.min(r, w / 2 - 0.001, h / 2 - 0.001, d / 2 - 0.001);
  const key = `rb|${w}|${h}|${d}|${rr}|${segments}`;
  let g = _geoCache.get(key);
  if (g) return g;
  const iw = Math.max(0.001, w - rr * 2);
  const ih = Math.max(0.001, h - rr * 2);
  const id = Math.max(0.001, d - rr * 2);
  const shape = new THREE.Shape();
  shape.moveTo(-iw / 2, -ih / 2);
  shape.lineTo(iw / 2, -ih / 2);
  shape.lineTo(iw / 2, ih / 2);
  shape.lineTo(-iw / 2, ih / 2);
  shape.closePath();
  g = new THREE.ExtrudeGeometry(shape, {
    depth: id,
    bevelEnabled: true,
    bevelThickness: rr,
    bevelSize: rr,
    bevelSegments: segments,
    steps: 1,
    curveSegments: 1,
  });
  g.translate(0, 0, -id / 2);
  g.computeVertexNormals();
  _geoCache.set(key, g);
  return g;
}

// Cubo/recipiente con pared gruesa, nervaduras y asa metálica con empuñadura de madera
export function createBucketGeometries(segments = 28) {
  const key = `bucket2|${segments}`;
  let cached = _geoCache.get(key);
  if (cached) return cached;
  const P = (r, y) => new THREE.Vector2(r, y);
  const outerProfile = [
    P(0.0, -0.13), P(0.108, -0.13), P(0.126, -0.122), P(0.132, -0.106),
    P(0.156, 0.095), P(0.168, 0.12), P(0.176, 0.134), P(0.174, 0.146),
  ];
  const innerProfile = [
    P(0.166, 0.148), P(0.16, 0.136), P(0.138, -0.09), P(0.122, -0.108), P(0.0, -0.108),
  ];
  cached = {
    outer: new THREE.LatheGeometry(outerProfile, segments),
    inner: new THREE.LatheGeometry(innerProfile, segments),
    rim: new THREE.TorusGeometry(0.171, 0.011, 8, segments),
    band: new THREE.TorusGeometry(0.156, 0.007, 6, segments),
    bandLow: new THREE.TorusGeometry(0.142, 0.0055, 6, segments),
    lug: new THREE.CylinderGeometry(0.013, 0.013, 0.026, 8),
    bail: new THREE.TorusGeometry(0.178, 0.0055, 6, segments, Math.PI),
    grip: new THREE.CylinderGeometry(0.012, 0.012, 0.085, 10),
  };
  _geoCache.set(key, cached);
  return cached;
}

// ---------------------------------------------------------------------------
// BIBLIOTECA DE MATERIALES
// ---------------------------------------------------------------------------
export class MaterialLibrary {
  constructor({ isMobile = false, matCache = new Map(), texCache = new Map() } = {}) {
    this.isMobile = isMobile;
    this.env = isMobile ? 0.55 : 0.9;
    this._mats = matCache;
    this._texs = texCache;
  }

  _tex(key, factory) {
    let t = this._texs.get(key);
    if (!t) {
      t = factory();
      this._texs.set(key, t);
    }
    return t;
  }

  _get(key, factory) {
    let m = this._mats.get(key);
    if (!m) {
      m = factory();
      this._mats.set(key, m);
    }
    return m;
  }

  // Plástico ABS de piezas de construcción (instancias con color por instancia)
  brickPlastic() {
    return this._get('pbr:brick', () =>
      this.isMobile
        ? new THREE.MeshStandardMaterial({ roughness: 0.28, metalness: 0.02, envMapIntensity: 0.58 })
        : new THREE.MeshPhysicalMaterial({
            roughness: 0.26,
            metalness: 0.02,
            clearcoat: 0.45,
            clearcoatRoughness: 0.14,
            envMapIntensity: 0.9,
          })
    );
  }

  plastic(hex, roughness = 0.32) {
    return this._get(`pbr:plastic|${hex}|${roughness}`, () =>
      new THREE.MeshStandardMaterial({ color: hex, roughness, metalness: 0.02, envMapIntensity: this.env })
    );
  }

  toolPlastic(hex, roughness = 0.24, side = THREE.FrontSide) {
    return this._get(`pbr:tool|${hex}|${roughness}|${side}`, () =>
      this.isMobile
        ? new THREE.MeshStandardMaterial({ color: hex, roughness, metalness: 0.03, envMapIntensity: this.env, side })
        : new THREE.MeshPhysicalMaterial({
            color: hex,
            roughness: roughness + 0.06,
            metalness: 0.03,
            clearcoat: 0.6,
            clearcoatRoughness: 0.12,
            envMapIntensity: this.env,
            side,
          })
    );
  }

  paintedMetal(hex, roughness = 0.36) {
    return this._get(`pbr:pmetal|${hex}|${roughness}`, () =>
      new THREE.MeshStandardMaterial({ color: hex, roughness, metalness: 0.58, envMapIntensity: this.env + 0.15 })
    );
  }

  industrialMetal(hex = 0x6b7280, roughness = 0.38) {
    return this._get(`pbr:imetal|${hex}|${roughness}`, () =>
      new THREE.MeshStandardMaterial({ color: hex, roughness, metalness: 0.86, envMapIntensity: this.env + 0.2 })
    );
  }

  rubber(hex = 0x22262d) {
    return this._get(`pbr:rubber|${hex}`, () =>
      new THREE.MeshStandardMaterial({ color: hex, roughness: 0.92, metalness: 0, envMapIntensity: 0.25 })
    );
  }

  wood(hex, roughness = 0.54) {
    return this._get(`pbr:wood|${hex}|${roughness}`, () =>
      new THREE.MeshStandardMaterial({
        map: this._tex(`tex:wood|${hex}`, () => createWoodGrainTexture(hex, this.isMobile ? 64 : 128)),
        roughness,
        metalness: 0.02,
        envMapIntensity: 0.52,
      })
    );
  }

  fabric(hex, roughness = 0.9) {
    return this._get(`pbr:fabric|${hex}|${roughness}`, () =>
      new THREE.MeshStandardMaterial({
        map: this._tex(`tex:weave|${hex}`, () => createWeaveTexture(hex, this.isMobile ? 64 : 128)),
        roughness,
        metalness: 0,
        envMapIntensity: 0.22,
      })
    );
  }

  quilt(hex) {
    return this._get(`pbr:quilt|${hex}`, () =>
      new THREE.MeshStandardMaterial({
        map: this._tex(`tex:quilt|${hex}`, () => createQuiltTexture(hex, this.isMobile ? 64 : 128)),
        roughness: 0.88,
        metalness: 0,
        envMapIntensity: 0.22,
      })
    );
  }

  glass(hex = 0xdceefa, opacity = 0.32) {
    return this._get(`pbr:glass|${hex}|${opacity}`, () =>
      new THREE.MeshStandardMaterial({
        color: hex,
        roughness: 0.06,
        metalness: 0.12,
        transparent: true,
        opacity,
        envMapIntensity: 1.3,
        depthWrite: false,
      })
    );
  }

  emissive(hex, intensity = 0.9, glow = hex) {
    return this._get(`pbr:emi|${hex}|${intensity}|${glow}`, () =>
      new THREE.MeshStandardMaterial({ color: hex, roughness: 0.35, emissive: glow, emissiveIntensity: intensity })
    );
  }

  // --- Arquitectura y texturas dedicadas ---
  floorPlanks(hex, W, D, tile = 2.2) {
    const tex = this._tex(`tex:planks2|${hex}|${this.isMobile ? 128 : 512}`, () =>
      createPlankTexture(hex, this.isMobile ? 128 : 512)
    );
    tex.repeat.set(W / tile, D / tile);
    return this._get(`pbr:floorPlanks2|${hex}`, () =>
      new THREE.MeshStandardMaterial({
        map: tex,
        bumpMap: tex,
        bumpScale: 0.016,
        roughness: 0.48,
        metalness: 0.03,
        envMapIntensity: 0.62,
      })
    );
  }

  wallPaint(hex, repX = 4, repY = 2) {
    const tex = this._tex(`tex:paint|${hex}`, () => createPaintTexture(hex, this.isMobile ? 64 : 128));
    tex.repeat.set(repX, repY);
    return this._get(`pbr:wallPaint|${hex}`, () =>
      new THREE.MeshStandardMaterial({ map: tex, roughness: 0.86, metalness: 0, envMapIntensity: 0.28 })
    );
  }

  wallpaper(baseHex, stripeHex, repX = 6, repY = 1) {
    const tex = this._tex(`tex:wp|${baseHex}|${stripeHex}`, () =>
      createWallpaperTexture(baseHex, stripeHex, this.isMobile ? 64 : 128)
    );
    tex.repeat.set(repX, repY);
    return this._get(`pbr:wp|${baseHex}|${stripeHex}`, () =>
      new THREE.MeshStandardMaterial({ map: tex, roughness: 0.88, metalness: 0, envMapIntensity: 0.25 })
    );
  }

  ceiling(hex = 0xf6eedf) {
    return this._get(`pbr:ceiling2|${hex}`, () =>
      new THREE.MeshStandardMaterial({ color: hex, roughness: 0.92, emissive: 0xebd9be, emissiveIntensity: 0.14 })
    );
  }

  awning() {
    const tex = this._tex('tex:awning', () => createAwningTexture('#d93829', '#faf4e6', this.isMobile ? 128 : 256));
    tex.repeat.set(1.5, 1);
    return this._get('pbr:awning', () =>
      new THREE.MeshStandardMaterial({ map: tex, roughness: 0.82, side: THREE.DoubleSide })
    );
  }

  windowSky() {
    const tex = this._tex('tex:winskydio', () => createWindowSkyTexture(this.isMobile ? 128 : 256));
    return this._get('pbr:winskydio', () =>
      new THREE.MeshStandardMaterial({ map: tex, roughness: 0.4, emissive: 0xd9f0ff, emissiveMap: tex, emissiveIntensity: 0.78 })
    );
  }

  poster(variant) {
    const tex = this._tex(`tex:poster|${variant}`, () => createPosterTexture(variant, this.isMobile ? 128 : 256));
    return this._get(`pbr:poster|${variant}`, () =>
      new THREE.MeshStandardMaterial({ map: tex, roughness: 0.65, metalness: 0 })
    );
  }

  monitorScreen() {
    const tex = this._tex('tex:monitor', () => createMonitorTexture(this.isMobile ? 128 : 256));
    return this._get('pbr:monitor', () =>
      new THREE.MeshStandardMaterial({ map: tex, roughness: 0.2, emissive: 0x38bdf8, emissiveMap: tex, emissiveIntensity: 0.75 })
    );
  }

  cuttingMat() {
    const tex = this._tex('tex:cutmat', () => createCuttingMatTexture(this.isMobile ? 128 : 256));
    return this._get('pbr:cutmat', () =>
      new THREE.MeshStandardMaterial({ map: tex, roughness: 0.45, metalness: 0.02 })
    );
  }

  playRug() {
    const tex = this._tex('tex:playrug', () => createPlayRugTexture(this.isMobile ? 128 : 256));
    return this._get('pbr:playrug', () =>
      new THREE.MeshStandardMaterial({ map: tex, roughness: 0.94, metalness: 0 })
    );
  }

  clockFace() {
    const tex = this._tex('tex:clock', () => createClockTexture(this.isMobile ? 64 : 128));
    return this._get('pbr:clock', () =>
      new THREE.MeshStandardMaterial({ map: tex, roughness: 0.55 })
    );
  }

  windowLightPatch(opacity = 0.26) {
    const tex = this._tex('tex:windowlight', () => createWindowLightTexture(this.isMobile ? 64 : 128));
    return this._get(`pbr:windowlight|${opacity}`, () =>
      new THREE.MeshBasicMaterial({
        map: tex,
        transparent: true,
        opacity,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        toneMapped: false,
      })
    );
  }

  sunbeam(opacity = 0.14) {
    const tex = this._tex('tex:sunbeam', () => createSunbeamTexture(this.isMobile ? 64 : 128));
    return this._get(`pbr:sunbeam|${opacity}`, () =>
      new THREE.MeshBasicMaterial({
        map: tex,
        transparent: true,
        opacity,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
        toneMapped: false,
      })
    );
  }
}
