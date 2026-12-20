// CleanPieces — Biblioteca de materiales y geometrías "Toy Factory Premium" (stylized low poly).
// Reutilizable en las 8 zonas: todos los materiales/texturas se cachean y se comparten.
// Los materiales se registran en las cachés del mundo (matCache/texCache) para que
// _disposeRoomResources() no los libere al cambiar de sala.
import * as THREE from 'three';

// ---------------------------------------------------------------------------
// PALETA BASE (Biblia Visual)
// ---------------------------------------------------------------------------
export const TOY_PALETTE = {
  red: 0xd92323,
  redDeep: 0xa61717,
  blue: 0x1b5fd1,
  sky: 0x9cc3dc,
  yellow: 0xf5c400,
  green: 0x2e8b57,
  cream: 0xf6f0e2,
  warmWhite: 0xfaf7f0,
  woodLight: 0xd3aa7c,
  woodMid: 0xb98150,
  woodDark: 0x7a4a2a,
  graphite: 0x252a33,
  steel: 0x94a3b8,
  brass: 0xd4a84a,
};

// PRNG determinista (texturas idénticas en cada carga → capturas comparables)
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
// TEXTURAS PROCEDURALES LIGERAS
// ---------------------------------------------------------------------------
// Tablones de madera estilizados: 8 filas por tile, juntas alternas, variación de tono por tablón.
export function createPlankTexture(baseHex, size = 256) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const ctx = c.getContext('2d');
  const rnd = mulberry32(1701);
  const rows = 8;
  const rh = size / rows;
  for (let r = 0; r < rows; r++) {
    const joints = [rnd() * size, 0];
    joints[1] = (joints[0] + size / 2) % size;
    const bounds = [0, ...joints.sort((a, b) => a - b), size];
    for (let s = 0; s < bounds.length - 1; s++) {
      const x0 = bounds[s];
      const x1 = bounds[s + 1];
      ctx.fillStyle = shade(baseHex, 0.9 + rnd() * 0.2);
      ctx.fillRect(x0, r * rh, x1 - x0, rh);
      // veta
      for (let g = 0; g < 4; g++) {
        const gy = r * rh + rh * (0.15 + g * 0.22) + rnd() * 2;
        ctx.strokeStyle = `rgba(70,38,14,${0.05 + rnd() * 0.06})`;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(x0, gy);
        for (let x = x0; x <= x1; x += 16) ctx.lineTo(x, gy + Math.sin(x * 0.05 + g + r) * 1.2);
        ctx.stroke();
      }
      // junta de testa
      ctx.fillStyle = 'rgba(40,20,6,0.42)';
      ctx.fillRect(x0, r * rh, 1.5, rh);
    }
    // hendidura entre tablones + brillo superior
    ctx.fillStyle = 'rgba(40,20,6,0.5)';
    ctx.fillRect(0, r * rh + rh - 1.6, size, 1.6);
    ctx.fillStyle = 'rgba(255,240,215,0.1)';
    ctx.fillRect(0, r * rh, size, 1);
  }
  return finishTex(c);
}

// Veta de madera para muebles (aprovecha UV de ExtrudeGeometry/BoxGeometry)
export function createWoodGrainTexture(baseHex, size = 128) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const ctx = c.getContext('2d');
  const rnd = mulberry32(baseHex ^ 0x9e37);
  ctx.fillStyle = shade(baseHex, 1);
  ctx.fillRect(0, 0, size, size);
  for (let y = 0; y < size; y += 2) {
    const a = 0.025 + rnd() * 0.05;
    ctx.fillStyle = rnd() > 0.5 ? `rgba(60,32,10,${a})` : `rgba(255,236,205,${a * 0.8})`;
    ctx.fillRect(0, y, size, 1 + (rnd() > 0.7 ? 1 : 0));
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
    ctx.fillStyle = y % 8 === 0 ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.05)';
    ctx.fillRect(0, y, size, 2);
  }
  for (let x = 0; x < size; x += 4) {
    ctx.fillStyle = x % 8 === 0 ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.045)';
    ctx.fillRect(x, 0, 2, size);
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
    ctx.fillStyle = `rgba(${rnd() > 0.5 ? '255,255,255' : '60,45,25'},${0.012 + rnd() * 0.02})`;
    ctx.fillRect(x, 0, 2 + rnd() * 3, size);
  }
  return finishTex(c);
}

// Mancha de luz de ventana (cuatro cristales con sombra del marco), blending aditivo
export function createWindowLightTexture(size = 128) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, size, size);
  ctx.filter = 'blur(3px)';
  ctx.fillStyle = 'rgba(255,238,200,1)';
  const g = size * 0.06;
  const half = size / 2;
  for (const [x, y] of [[g, g], [half + g / 2, g], [g, half + g / 2], [half + g / 2, half + g / 2]]) {
    ctx.fillRect(x, y, half - g * 1.5, half - g * 1.5);
  }
  return finishTex(c, false);
}

// ---------------------------------------------------------------------------
// GEOMETRÍAS REUTILIZABLES
// ---------------------------------------------------------------------------
const _geoCache = new Map();

// Caja con bordes biselados (ExtrudeGeometry de núcleo → sin dependencias externas). Centrada.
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

// Cubo/recipiente con pared gruesa: devuelve geometrías exterior, interior y detalles (LatheGeometry).
export function createBucketGeometries(segments = 28) {
  const key = `bucket|${segments}`;
  let cached = _geoCache.get(key);
  if (cached) return cached;
  const P = (r, y) => new THREE.Vector2(r, y);
  const outerProfile = [
    P(0.0, -0.13), P(0.11, -0.13), P(0.127, -0.122), P(0.132, -0.108),
    P(0.158, 0.1), P(0.17, 0.122), P(0.178, 0.134), P(0.176, 0.146),
  ];
  const innerProfile = [
    P(0.168, 0.15), P(0.162, 0.138), P(0.14, -0.09), P(0.125, -0.108), P(0.0, -0.108),
  ];
  cached = {
    outer: new THREE.LatheGeometry(outerProfile, segments),
    inner: new THREE.LatheGeometry(innerProfile, segments),
    rim: new THREE.TorusGeometry(0.173, 0.011, 8, segments),
    band: new THREE.TorusGeometry(0.149, 0.0065, 6, segments),
    lug: new THREE.CylinderGeometry(0.014, 0.014, 0.03, 8),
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
    this.env = isMobile ? 0.55 : 0.85;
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

  // Plástico ABS de piezas de construcción (instancias con color por instancia → base blanca)
  brickPlastic() {
    return this._get('pbr:brick', () =>
      this.isMobile
        ? new THREE.MeshStandardMaterial({ roughness: 0.3, metalness: 0.02, envMapIntensity: 0.55 })
        : new THREE.MeshPhysicalMaterial({
            roughness: 0.3,
            metalness: 0.02,
            clearcoat: 0.35,
            clearcoatRoughness: 0.18,
            envMapIntensity: 0.8,
          })
    );
  }

  plastic(hex, roughness = 0.34) {
    return this._get(`pbr:plastic|${hex}|${roughness}`, () =>
      new THREE.MeshStandardMaterial({ color: hex, roughness, metalness: 0.02, envMapIntensity: this.env })
    );
  }

  // Plástico de herramientas: brillo de juguete con laca (PC) o rugosidad baja (móvil)
  toolPlastic(hex, roughness = 0.26, side = THREE.FrontSide) {
    return this._get(`pbr:tool|${hex}|${roughness}|${side}`, () =>
      this.isMobile
        ? new THREE.MeshStandardMaterial({ color: hex, roughness, metalness: 0.03, envMapIntensity: this.env, side })
        : new THREE.MeshPhysicalMaterial({
            color: hex,
            roughness: roughness + 0.08,
            metalness: 0.03,
            clearcoat: 0.55,
            clearcoatRoughness: 0.14,
            envMapIntensity: this.env,
            side,
          })
    );
  }

  paintedMetal(hex, roughness = 0.4) {
    return this._get(`pbr:pmetal|${hex}|${roughness}`, () =>
      new THREE.MeshStandardMaterial({ color: hex, roughness, metalness: 0.55, envMapIntensity: this.env + 0.1 })
    );
  }

  industrialMetal(hex = 0x6b7280, roughness = 0.45) {
    return this._get(`pbr:imetal|${hex}|${roughness}`, () =>
      new THREE.MeshStandardMaterial({ color: hex, roughness, metalness: 0.85, envMapIntensity: this.env + 0.15 })
    );
  }

  rubber(hex = 0x22262d) {
    return this._get(`pbr:rubber|${hex}`, () =>
      new THREE.MeshStandardMaterial({ color: hex, roughness: 0.92, metalness: 0, envMapIntensity: 0.3 })
    );
  }

  wood(hex, roughness = 0.6) {
    return this._get(`pbr:wood|${hex}|${roughness}`, () =>
      new THREE.MeshStandardMaterial({
        map: this._tex(`tex:wood|${hex}`, () => createWoodGrainTexture(hex, this.isMobile ? 64 : 128)),
        roughness,
        metalness: 0.02,
        envMapIntensity: 0.5,
      })
    );
  }

  fabric(hex, roughness = 0.9) {
    return this._get(`pbr:fabric|${hex}|${roughness}`, () =>
      new THREE.MeshStandardMaterial({
        map: this._tex(`tex:weave|${hex}`, () => createWeaveTexture(hex, this.isMobile ? 64 : 128)),
        roughness,
        metalness: 0,
        envMapIntensity: 0.25,
      })
    );
  }

  glass(hex = 0xdceefa, opacity = 0.35) {
    return this._get(`pbr:glass|${hex}|${opacity}`, () =>
      new THREE.MeshStandardMaterial({
        color: hex,
        roughness: 0.06,
        metalness: 0.1,
        transparent: true,
        opacity,
        envMapIntensity: 1.2,
        depthWrite: false,
      })
    );
  }

  emissive(hex, intensity = 0.8, glow = hex) {
    return this._get(`pbr:emi|${hex}|${intensity}|${glow}`, () =>
      new THREE.MeshStandardMaterial({ color: hex, roughness: 0.4, emissive: glow, emissiveIntensity: intensity })
    );
  }

  // --- Materiales de arquitectura -------------------------------------------------
  floorPlanks(hex, W, D, tile = 2.4) {
    const tex = this._tex(`tex:planks|${hex}|${this.isMobile ? 128 : 512}`, () =>
      createPlankTexture(hex, this.isMobile ? 128 : 512)
    );
    tex.repeat.set(W / tile, D / tile);
    return this._get(`pbr:floorPlanks|${hex}`, () =>
      new THREE.MeshStandardMaterial({
        map: tex,
        bumpMap: tex,
        bumpScale: 0.012,
        roughness: 0.58,
        metalness: 0.03,
        envMapIntensity: 0.55,
      })
    );
  }

  wallPaint(hex, repX = 4, repY = 2) {
    const tex = this._tex(`tex:paint|${hex}`, () => createPaintTexture(hex, this.isMobile ? 64 : 128));
    tex.repeat.set(repX, repY);
    return this._get(`pbr:wallPaint|${hex}`, () =>
      new THREE.MeshStandardMaterial({ map: tex, roughness: 0.88, metalness: 0, envMapIntensity: 0.3 })
    );
  }

  // Techo que no cae en gris oscuro (recibe poca luz directa): ligera emisión cálida
  ceiling(hex = 0xf8f5ee) {
    return this._get(`pbr:ceiling|${hex}`, () =>
      new THREE.MeshStandardMaterial({ color: hex, roughness: 0.92, emissive: 0xf3e6cc, emissiveIntensity: 0.32 })
    );
  }

  windowLightPatch(opacity = 0.2) {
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
}
