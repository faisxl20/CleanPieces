import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { LEGO_PALETTE, SPECIAL_BRICKS, generateFigureBlueprint } from './data.js';
import { buildNewZoneArchitecture } from './zones.js';
import { MaterialLibrary, TOY_PALETTE, roundedBoxGeometry, createBucketGeometries } from './materials.js?v=20261220e';

function mergeGeometries(geos) {
  let totalVerts = 0;
  const nonIndexed = geos.map((g) => (g.index ? g.toNonIndexed() : g));
  for (const g of nonIndexed) totalVerts += g.attributes.position.count;

  const positions = new Float32Array(totalVerts * 3);
  const normals = new Float32Array(totalVerts * 3);
  let offset = 0;

  for (const g of nonIndexed) {
    const pos = g.attributes.position.array;
    const norm = g.attributes.normal.array;
    positions.set(pos, offset);
    normals.set(norm, offset);
    offset += pos.length;
  }

  const merged = new THREE.BufferGeometry();
  merged.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  merged.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  return merged;
}

// Geometría LEGO ultra-optimizada (~54 triángulos en vez de ~340) para soportar 60.000 ladrillos a 60 FPS
function createOptimizedLegoBrickGeometry() {
  const parts = [];
  const body = new THREE.BoxGeometry(0.16, 0.076, 0.092);
  body.translate(0, 0.038, 0);
  parts.push(body);

  // 4 pivotes hexagonales/cuadrados estilizados de 5 caras para mantener silueta LEGO nítida con muy pocos triángulos
  const xs = [-0.044, 0.044];
  const zs = [-0.022, 0.022];
  for (const x of xs) {
    for (const z of zs) {
      const stud = new THREE.CylinderGeometry(0.017, 0.017, 0.018, 5, 1, false);
      stud.translate(x, 0.085, z);
      parts.push(stud);
    }
  }
  return mergeGeometries(parts);
}

// Geometría LEGO ligera exclusiva para móvil (~28 triángulos vs ~58 en PC, -52% carga GPU)
function createMobileLegoBrickGeometry() {
  const parts = [];
  const body = new THREE.BoxGeometry(0.16, 0.076, 0.092);
  body.translate(0, 0.038, 0);
  parts.push(body);

  for (const x of [-0.042, 0.042]) {
    const stud = new THREE.BoxGeometry(0.032, 0.018, 0.032);
    stud.translate(x, 0.085, 0);
    parts.push(stud);
  }
  return mergeGeometries(parts);
}

function createVoxelBrickGeometry() {
  const parts = [];
  const body = new THREE.BoxGeometry(0.96, 0.96, 0.96);
  parts.push(body);
  const stud = new THREE.CylinderGeometry(0.28, 0.28, 0.2, 8);
  stud.translate(0, 0.56, 0);
  parts.push(stud);
  return mergeGeometries(parts);
}

// Mapa de entorno procedural (PMREM) para dar reflejos realistas al plástico ABS, metal y cristal
function createStudioEnvironment(renderer) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(0xdbe3ee);

  const panels = [
    { pos: [0, 8, 0], scale: [14, 0.2, 14], col: 0xffffff },
    { pos: [10, 4, 4], scale: [0.3, 6, 10], col: 0xfff0d4 },
    { pos: [-10, 3, -3], scale: [0.3, 6, 10], col: 0xd4e9ff },
    { pos: [0, -5, 0], scale: [18, 0.2, 18], col: 0x8f8272 },
  ];
  for (const p of panels) {
    const m = new THREE.Mesh(
      new THREE.BoxGeometry(1, 1, 1),
      new THREE.MeshBasicMaterial({ color: p.col })
    );
    m.position.set(...p.pos);
    m.scale.set(...p.scale);
    envScene.add(m);
  }

  const tex = pmrem.fromScene(envScene, 0.04).texture;
  pmrem.dispose();
  return tex;
}

// Sombra de contacto suave (Ambient Occlusion falso bajo muebles para eliminar aspecto flotante)
function createContactShadowTexture() {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(64, 64, 10, 64, 64, 62);
  g.addColorStop(0, 'rgba(18,22,28,0.42)');
  g.addColorStop(0.6, 'rgba(18,22,28,0.18)');
  g.addColorStop(1, 'rgba(18,22,28,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}

// Texturas PBR procedurales con relieve sutil (madera, tela, yeso, hormigón)
function createGrainTexture(baseHex, mode = 'plaster', size = 256) {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  const col = new THREE.Color(baseHex);
  ctx.fillStyle = `#${col.getHexString()}`;
  ctx.fillRect(0, 0, size, size);
  const scale = size / 256;
  ctx.save();
  ctx.scale(scale, scale);

  if (mode === 'wood') {
    for (let y = 0; y < 256; y += 3) {
      const a = 0.03 + Math.sin(y * 0.14) * 0.025;
      ctx.fillStyle = a > 0.03 ? `rgba(65,36,12,${a})` : `rgba(255,245,225,0.03)`;
      ctx.fillRect(0, y, 256, 2);
    }
    for (let y = 0; y < 256; y += 32) {
      ctx.fillStyle = 'rgba(35,18,6,0.22)';
      ctx.fillRect(0, y, 256, 2);
      const off = (y / 32) % 2 === 0 ? 86 : 182;
      ctx.fillRect(off, y, 2, 32);
    }
  } else if (mode === 'fabric') {
    for (let y = 0; y < 256; y += 4) {
      ctx.fillStyle = y % 8 === 0 ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.05)';
      ctx.fillRect(0, y, 256, 2);
    }
    for (let x = 0; x < 256; x += 4) {
      ctx.fillStyle = x % 8 === 0 ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.04)';
      ctx.fillRect(x, 0, 2, 256);
    }
  } else if (mode === 'tile') {
    ctx.fillStyle = 'rgba(255,255,255,0.52)';
    ctx.fillRect(0, 0, 128, 128);
    ctx.fillRect(128, 128, 128, 128);
    ctx.strokeStyle = 'rgba(28,34,42,0.11)';
    ctx.lineWidth = 3;
    ctx.strokeRect(1.5, 1.5, 125, 125);
    ctx.strokeRect(129.5, 129.5, 125, 125);
  } else if (mode === 'concrete') {
    for (let i = 0; i < 900; i++) {
      const x = (i * 73) % 256;
      const y = (i * 137) % 256;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.045)' : 'rgba(18,22,28,0.065)';
      ctx.fillRect(x, y, 4, 4);
    }
    ctx.strokeStyle = 'rgba(255,255,255,0.07)';
    ctx.lineWidth = 2;
    ctx.strokeRect(2, 2, 252, 252);
    ctx.fillStyle = 'rgba(245,196,0,0.28)';
    ctx.fillRect(0, 238, 256, 18);
  } else {
    for (let i = 0; i < 650; i++) {
      const x = (i * 97) % 256;
      const y = (i * 53) % 256;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.035)' : 'rgba(30,26,20,0.03)';
      ctx.fillRect(x, y, 3, 3);
    }
  }

  ctx.restore();
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export class World {
  constructor(canvas, { isMobile = false } = {}) {
    this.canvas = canvas;
    this.isMobile = Boolean(isMobile);
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: !this.isMobile, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, this.isMobile ? 1.25 : 1.75));
    this.renderer.setSize(window.innerWidth, window.innerHeight, false);
    this.renderer.shadowMap.enabled = !this.isMobile;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;

    this.contextLost = false;
    this.canvas.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
      this.contextLost = true;
    });
    this.canvas.addEventListener('webglcontextrestored', () => {
      this.contextLost = false;
      this.onResize();
    });

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0xdbe8f5);
    this.scene.environment = createStudioEnvironment(this.renderer);

    this.camera = new THREE.PerspectiveCamera(72, window.innerWidth / window.innerHeight, 0.08, 75);
    this.scene.add(this.camera);

    this.contactShadowTex = createContactShadowTexture();
    this.contactShadowMat = new THREE.MeshBasicMaterial({
      map: this.contactShadowTex,
      transparent: true,
      depthWrite: false,
    });

    // Cachés reutilizables de materiales y texturas (deben inicializarse antes de _buildFirstPersonTools)
    this._matCache = new Map();
    this._grainTexCache = new Map();
    // Biblioteca PBR compartida (materials.js): sus materiales/texturas viven en las mismas cachés
    this.mats = new MaterialLibrary({ isMobile: this.isMobile, matCache: this._matCache, texCache: this._grainTexCache });
    this.gltfLoader = new GLTFLoader();
    this._glbCache = new Map();
    this._roomLoadToken = 0;
    this._bedGlbStats = null;
    this._zeroMat = new THREE.Matrix4().makeScale(0, 0, 0);
    this._vOffset = new THREE.Vector3(0, -0.3, 0);

    // Rig de herramientas en primera persona
    this.toolMount = new THREE.Group();
    this.camera.add(this.toolMount);
    this.toolModels = {};
    this.currentToolId = 'mano';
    this.toolAnimTimer = 0;
    this.bobTimer = 0;
    this.cameraRoll = 0;
    this._buildFirstPersonTools();

    // Geometrías y materiales compartidos (plástico ABS con brillo y reflejo de entorno)
    this.brickGeo = this.isMobile ? createMobileLegoBrickGeometry() : createOptimizedLegoBrickGeometry();
    this.brickMat = this.mats.brickPlastic();
    this.voxelGeo = createVoxelBrickGeometry();
    this.voxelMat = new THREE.MeshStandardMaterial({ roughness: 0.2, metalness: 0.05, envMapIntensity: this.isMobile ? 0.6 : 0.9 });

    // Pool dedicado de ladrillos volando al recoger (256 slots — evita re-subir 60.000 matrices por frame!)
    this.maxFlyingBricks = 256;
    this.flyingMesh = new THREE.InstancedMesh(this.brickGeo, this.brickMat, this.maxFlyingBricks);
    this.flyingMesh.frustumCulled = false;
    this.flyingMesh.count = 0;
    this.scene.add(this.flyingMesh);
    this.flyingPool = [];

    // Pool dedicado de bloques volando hacia la mesa de montaje (animación real pieza a pieza)
    this.maxAsmFlying = 48;
    this.asmFlyMesh = new THREE.InstancedMesh(this.voxelGeo, this.voxelMat, this.maxAsmFlying);
    this.asmFlyMesh.frustumCulled = false;
    this.asmFlyMesh.count = 0;
    this.scene.add(this.asmFlyMesh);
    this.asmFlying = [];

    // Pool ligero de partículas "juicy" al aspirar y encajar piezas
    this.maxParticles = 90;
    this.partMesh = new THREE.InstancedMesh(
      new THREE.BoxGeometry(0.032, 0.032, 0.032),
      new THREE.MeshBasicMaterial({ color: 0xffffff }),
      this.maxParticles
    );
    this.partMesh.frustumCulled = false;
    this.partMesh.count = 0;
    this.scene.add(this.partMesh);
    this.particles = [];

    // Estado de sala
    this.roomGroup = new THREE.Group();
    this.scene.add(this.roomGroup);
    this.colliders = [];
    this.stations = {};
    this.animatedProps = [];
    this.specialBeacons = new Map();
    this.roomBounds = { halfW: 6, halfD: 6, doorHalfW: 0.78, corridorEndZ: -8.5, hd: 6.5 };
    this.qualityMode = this.isMobile ? 'auto' : 'high';
    this.quality = this.isMobile ? 'medium' : 'high';
    this.visualDensityScale = this.isMobile ? 0.55 : 1.0;
    this.fpsAccum = 0;
    this.fpsFrames = 0;
    this.autoQualityCooldown = 4.0;
    this.unitWeight = 1;

    // Estado del jugador
    this.playerPos = new THREE.Vector3(0, 1.62, 4);
    this.yaw = 0;
    this.pitch = -0.1;
    this.playerRadius = 0.4;

    // Ladrillos en el suelo divididos en chunks espaciales + Spatial Hash O(1) para recogida instantánea
    this.bricks = [];
    this.chunkMeshes = [];
    this.brickGrid = new Map();
    this.gridCellSize = 0.65;
    this.remainingBricks = 0;
    this.totalBricks = 0;

    // Radar
    this.radarGroup = new THREE.Group();
    this.scene.add(this.radarGroup);
    this.radarActive = false;
    this.radarTimer = 0;

    // Figura sobre la mesa
    this.figureGroup = new THREE.Group();
    this.scene.add(this.figureGroup);
    this.figureBuiltMesh = null;
    this.figureGhostMesh = null;
    this.figureVoxels = [];
    this.figureScale = 0.08;
    this.figureQueuedCount = 0;
    this.figureBuiltCount = 0;
    this.figurePopTimers = new Map();

    // Minifigura dorada
    this.minifigGroup = null;
    this.minifigCollected = false;

    // Puerta física batiente + pasillo
    this.doorPivot = null;
    this.entryDoorPivot = null;
    this.doorLampMat = null;
    this.doorUnlocked = false;
    this.doorOpened = false;
    this.doorAngle = 0;
    this.entryDoorAngle = 0;

    // Auxiliares
    this._dummy = new THREE.Object3D();
    this._col = new THREE.Color();
    this._v1 = new THREE.Vector3();
    this._v2 = new THREE.Vector3();
    this._v3 = new THREE.Vector3();

    const triggerResize = () => this.onResize();
    window.addEventListener('resize', triggerResize);
    document.addEventListener('fullscreenchange', triggerResize);
    document.addEventListener('webkitfullscreenchange', triggerResize);
  }

  _pickInitialAutoQuality() {
    if (!this.isMobile) return 'high';
    const cores = (typeof navigator !== 'undefined' && navigator.hardwareConcurrency) || 4;
    const mem = (typeof navigator !== 'undefined' && navigator.deviceMemory) || 4;
    return (cores <= 4 || mem <= 4) ? 'low' : 'medium';
  }

  setQuality(level) {
    this.qualityMode = level;
    const effective = level === 'auto' ? this._pickInitialAutoQuality() : level;
    this._applyEffectiveQuality(effective);
  }

  _applyEffectiveQuality(effective) {
    this.quality = effective;
    const dpr = window.devicePixelRatio || 1;
    if (effective === 'low') {
      this.renderer.setPixelRatio(Math.min(dpr, this.isMobile ? 0.85 : 1.0));
      this.renderer.shadowMap.enabled = false;
      this.camera.far = this.isMobile ? 46 : 65;
      this.maxParticles = this.isMobile ? 16 : 24;
      this.maxFlyingBricks = this.isMobile ? 48 : 72;
      this.visualDensityScale = this.isMobile ? 0.22 : 0.75;
    } else if (effective === 'medium') {
      this.renderer.setPixelRatio(Math.min(dpr, this.isMobile ? 1.1 : 1.35));
      this.renderer.shadowMap.enabled = !this.isMobile;
      this.camera.far = this.isMobile ? 58 : 75;
      this.maxParticles = this.isMobile ? 36 : 50;
      this.maxFlyingBricks = this.isMobile ? 96 : 140;
      this.visualDensityScale = this.isMobile ? 0.38 : 1.0;
    } else {
      this.renderer.setPixelRatio(Math.min(dpr, this.isMobile ? 1.35 : 1.75));
      this.renderer.shadowMap.enabled = true;
      this.camera.far = 80;
      this.maxParticles = this.isMobile ? 64 : 90;
      this.maxFlyingBricks = this.isMobile ? 160 : 256;
      this.visualDensityScale = this.isMobile ? 0.6 : 1.0;
    }
    this.camera.updateProjectionMatrix();
    this.onResize();
  }

  _updateAutoQuality(dt) {
    if (this.qualityMode !== 'auto') return;
    this.autoQualityCooldown = Math.max(0, this.autoQualityCooldown - dt);
    this.fpsAccum += dt;
    this.fpsFrames++;
    if (this.fpsAccum >= 3.0) {
      const avgFps = this.fpsFrames / this.fpsAccum;
      this.fpsAccum = 0;
      this.fpsFrames = 0;
      if (this.autoQualityCooldown <= 0) {
        if (avgFps < 28 && this.quality !== 'low') {
          this._applyEffectiveQuality(this.quality === 'high' ? 'medium' : 'low');
          this.autoQualityCooldown = 6.0;
        } else if (avgFps > 52 && this.quality !== 'high') {
          this._applyEffectiveQuality(this.quality === 'low' ? 'medium' : 'high');
          this.autoQualityCooldown = 8.0;
        }
      }
    }
  }

  getRenderStats() {
    const info = this.renderer.info;
    return {
      drawCalls: info.render.calls,
      triangles: info.render.triangles,
      geometries: info.memory.geometries,
      textures: info.memory.textures,
      visibleBricks: this.remainingVisualBricks || 0,
      totalVisualBricks: this.bricks ? this.bricks.length : 0,
      quality: this.quality,
      qualityMode: this.qualityMode,
    };
  }

  onResize(width = null, height = null) {
    const cw = this.canvas ? this.canvas.clientWidth : 0;
    const ch = this.canvas ? this.canvas.clientHeight : 0;
    const vv = typeof window !== 'undefined' ? window.visualViewport : null;
    const isStandalone = typeof document !== 'undefined' && document.body && document.body.classList.contains('pwa-standalone');
    let w;
    let h;
    if (!this.isMobile) {
      w = Math.max(1, Math.round(width || window.innerWidth || cw));
      h = Math.max(1, Math.round(height || window.innerHeight || ch));
    } else {
      w = Math.max(1, Math.round(isStandalone ? (cw || window.innerWidth) : (width || cw || (vv && vv.width) || window.innerWidth)));
      h = Math.max(1, Math.round(isStandalone ? (ch || window.innerHeight) : (height || ch || (vv && vv.height) || window.innerHeight)));
    }
    this._lastViewportW = w;
    this._lastViewportH = h;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h, false);
  }

  _getGrainTex(baseHex, mode = 'plaster') {
    const size = this.isMobile ? 128 : 256;
    const key = `${baseHex}|${mode}|${size}`;
    let tex = this._grainTexCache.get(key);
    if (!tex) {
      tex = createGrainTexture(baseHex, mode, size);
      this._grainTexCache.set(key, tex);
    }
    return tex;
  }

  _mat(color, roughness = 0.55, metalness = 0.06, extra = {}) {
    const hasExtra = extra && Object.keys(extra).length > 0;
    const key = hasExtra
      ? `${color}|${roughness}|${metalness}|${JSON.stringify(extra)}`
      : `${color}|${roughness}|${metalness}`;
    let mat = this._matCache.get(key);
    if (!mat) {
      mat = new THREE.MeshStandardMaterial({
        color,
        roughness,
        metalness,
        envMapIntensity: this.isMobile ? 0.55 : 0.85,
        ...extra,
      });
      this._matCache.set(key, mat);
    }
    return mat;
  }

  _addContactShadow(x, z, w, d) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w * 1.24, d * 1.24), this.contactShadowMat);
    m.rotation.x = -Math.PI / 2;
    m.position.set(x, 0.003, z);
    this.roomGroup.add(m);
  }

  // Herramientas en primera persona rediseñadas sin huecos ni solapes de geometría
  _buildFirstPersonTools() {
    // 1. Mano y brazo limpios (manga redondeada + puño cerrado + muñeca + palma y pinza acopladas sin z-fighting)
    const mano = new THREE.Group();
    const sleeveMat = this._mat(0x1b5fd1, 0.58, 0.02);
    const cuffMat = this._mat(0xf2f0eb, 0.62, 0.02);
    const skinMat = this._mat(0xf5c400, 0.22, 0.04);

    // Antebrazo cilíndrico suave
    const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.072, 0.36, 16), sleeveMat);
    sleeve.rotation.x = Math.PI / 2;
    sleeve.position.set(0.31, -0.32, -0.26);

    // Puño de manga limpio que sella exactamente el borde del antebrazo (sin hueco ni solape)
    const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.059, 0.059, 0.036, 16), cuffMat);
    cuff.rotation.x = Math.PI / 2;
    cuff.position.set(0.31, -0.32, -0.452);

    // Muñeca amarilla emergiendo limpia por delante del puño
    const wrist = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.044, 0.062, 14), skinMat);
    wrist.rotation.x = Math.PI / 2;
    wrist.position.set(0.31, -0.32, -0.498);

    // Palma sólida redondeada
    const palm = new THREE.Mesh(new THREE.SphereGeometry(0.052, 14, 12), skinMat);
    palm.scale.set(1.08, 0.72, 0.92);
    palm.position.set(0.31, -0.315, -0.545);

    // Pinza clásica LEGO en forma de C con puntas redondeadas y sin solapar la muñeca
    const claw = new THREE.Mesh(new THREE.TorusGeometry(0.056, 0.019, 10, 18, Math.PI * 1.38), skinMat);
    claw.position.set(0.31, -0.312, -0.605);
    claw.rotation.set(Math.PI / 2, 0, Math.PI * 0.81);

    const tipL = new THREE.Mesh(new THREE.SphereGeometry(0.019, 10, 8), skinMat);
    tipL.position.set(0.268, -0.312, -0.642);
    const tipR = tipL.clone();
    tipR.position.x = 0.352;

    mano.add(sleeve, cuff, wrist, palm, claw, tipL, tipR);
    this.toolModels.mano = mano;

    // 2. Cubo rojo: recipiente con pared gruesa, borde redondeado y plástico lacado (materials.js)
    this.toolModels.cubo = this._buildBucketModel();

    // 3. Escoba y recogedor
    const escoba = new THREE.Group();
    const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.9, 10), this._mat(0xc69355, 0.55));
    stick.position.set(0.32, -0.22, -0.56);
    stick.rotation.set(0.45, 0, 0.2);
    const broomHead = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.06, 0.07), this._mat(0xd92323, 0.3));
    broomHead.position.set(0.22, -0.56, -0.78);
    const bristles = new THREE.Mesh(new THREE.BoxGeometry(0.27, 0.11, 0.055), this._mat(0xf5c400, 0.72));
    bristles.position.set(0.22, -0.64, -0.78);
    const pan = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.03, 0.24), this._mat(0x1b5fd1, 0.28));
    pan.position.set(-0.26, -0.44, -0.62);
    pan.rotation.x = 0.2;
    escoba.add(stick, broomHead, bristles, pan);
    this.toolModels.escoba = escoba;

    // 4. Aspiradora de mano estilizada
    const vac = new THREE.Group();
    const vacBody = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.088, 0.36, 14), this._mat(0xf5c400, 0.22));
    vacBody.rotation.x = Math.PI / 2;
    vacBody.position.set(0.32, -0.28, -0.48);
    const vacNozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.062, 0.28, 12), this._mat(0x2b313c, 0.3, 0.35));
    vacNozzle.rotation.x = Math.PI / 2;
    vacNozzle.position.set(0.32, -0.29, -0.78);
    const vacFilter = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.12, 12), this._mat(0x22c7e5, 0.18));
    vacFilter.rotation.z = Math.PI / 2;
    vacFilter.position.set(0.32, -0.24, -0.46);
    vac.add(vacBody, vacNozzle, vacFilter);
    this.toolModels.aspiradora_mano = vac;

    // 5. Aspiradora industrial / Carro
    const ind = new THREE.Group();
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.019, 0.019, 0.68, 10), this._mat(0x252a33, 0.28, 0.7));
    bar.rotation.z = Math.PI / 2;
    bar.position.set(0, -0.34, -0.52);
    const leftPipe = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.5, 12), this._mat(0xf5c400, 0.24));
    leftPipe.rotation.x = Math.PI / 2;
    leftPipe.position.set(-0.28, -0.42, -0.74);
    const rightPipe = leftPipe.clone();
    rightPipe.position.x = 0.28;
    const intake = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.09, 0.18), this._mat(0x1e2229, 0.35, 0.45));
    intake.position.set(0, -0.52, -0.94);
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.77, 0.026, 0.185), this._mat(0xf5c400, 0.28));
    stripe.position.set(0, -0.49, -0.94);
    ind.add(bar, leftPipe, rightPipe, intake, stripe);
    this.toolModels.aspiradora_industrial = ind;

    // 6. Cañón Magnético (herramienta direccional de largo alcance)
    const mag = new THREE.Group();
    const magBody = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.082, 0.56, 14), this._mat(0x1e293b, 0.3, 0.65));
    magBody.rotation.x = Math.PI / 2;
    magBody.position.set(0.32, -0.28, -0.58);
    const coil1 = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.015, 8, 18), this._mat(0x22d3ee, 0.15, 0.2, { emissive: 0x06b6d4, emissiveIntensity: 0.9 }));
    coil1.position.set(0.32, -0.28, -0.72);
    const coil2 = coil1.clone();
    coil2.position.z = -0.84;
    const magCore = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.34, 12), this._mat(0x38bdf8, 0.15, 0, { emissive: 0x0284c7, emissiveIntensity: 0.85 }));
    magCore.rotation.x = Math.PI / 2;
    magCore.position.set(0.32, -0.28, -0.8);
    mag.add(magBody, coil1, coil2, magCore);
    this.toolModels.canon_magnetico = mag;

    // 7. Colector Conectado (doble haz con enlace neumático a tolvas)
    const orb = new THREE.Group();
    const orbFrame = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.08, 0.22), this._mat(0x1e2229, 0.32, 0.65));
    orbFrame.position.set(0, -0.38, -0.62);
    const tubeL = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.052, 0.58, 12), this._mat(0xe86a17, 0.28, 0.25));
    tubeL.rotation.x = Math.PI / 2;
    tubeL.position.set(-0.26, -0.38, -0.84);
    const tubeR = tubeL.clone();
    tubeR.position.x = 0.26;
    const uplink = new THREE.Mesh(new THREE.SphereGeometry(0.06, 12, 10), this._mat(0xf5c400, 0.15, 0.2, { emissive: 0xf59e0b, emissiveIntensity: 0.95 }));
    uplink.position.set(0, -0.3, -0.68);
    orb.add(orbFrame, tubeL, tubeR, uplink);
    this.toolModels.colector_orbital = orb;

    for (const [id, mesh] of Object.entries(this.toolModels)) {
      mesh.visible = id === 'mano';
      this.toolMount.add(mesh);
    }
  }

  setTool(toolId) {
    this.currentToolId = toolId;
    for (const [id, mesh] of Object.entries(this.toolModels)) {
      mesh.visible = id === toolId;
    }
  }

  _addPart(geo, mat, x, y, z, rx = 0, ry = 0, rz = 0, parent = this.roomGroup, shadow = true) {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.rotation.set(rx, ry, rz);
    if (shadow) {
      m.castShadow = true;
      m.receiveShadow = true;
    }
    parent.add(m);
    return m;
  }

  _addCollider(x, z, w, d, tag = 'prop') {
    this.colliders.push({
      tag,
      x,
      z,
      w,
      d,
      minX: x - w / 2 - 0.06,
      maxX: x + w / 2 + 0.06,
      minZ: z - d / 2 - 0.06,
      maxZ: z + d / 2 + 0.06,
    });
  }

  // Comprobación reutilizable de solapes entre estaciones importantes y maquinaria/mobiliario
  validateRoomLayout() {
    const issues = [];
    const stationTags = new Set(['shop', 'box', 'table']);
    for (let i = 0; i < this.colliders.length; i++) {
      const a = this.colliders[i];
      if (!stationTags.has(a.tag)) continue;
      // Margen de acceso adicional alrededor de la tienda para garantizar paso del jugador
      const padFrontX = a.tag === 'shop' ? 0.9 : 0.25;
      const padZ = a.tag === 'shop' ? 0.35 : 0.2;
      const aMinX = a.minX;
      const aMaxX = a.maxX + padFrontX;
      const aMinZ = a.minZ - padZ;
      const aMaxZ = a.maxZ + padZ;

      for (let j = 0; j < this.colliders.length; j++) {
        if (i === j) continue;
        const b = this.colliders[j];
        const overlapX = aMinX < b.maxX && aMaxX > b.minX;
        const overlapZ = aMinZ < b.maxZ && aMaxZ > b.minZ;
        if (overlapX && overlapZ) {
          issues.push(`Solape detectado entre estación "${a.tag}" (${a.x.toFixed(1)}, ${a.z.toFixed(1)}) y "${b.tag}" (${b.x.toFixed(1)}, ${b.z.toFixed(1)})`);
        }
      }
    }
    return issues;
  }

  _disposeRoomResources() {
    const cachedMats = new Set(this._matCache.values());
    const cachedTexs = new Set(this._grainTexCache.values());
    this.roomGroup.traverse((obj) => {
      if (obj.isMesh || obj.isInstancedMesh) {
        if (obj.userData && obj.userData.sharedAsset) return;
        if (obj.geometry && obj.geometry !== this.brickGeo && obj.geometry !== this.voxelGeo) {
          obj.geometry.dispose();
        }
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        for (const m of mats) {
          if (!m || m === this.brickMat || m === this.voxelMat || m === this.contactShadowMat || cachedMats.has(m)) continue;
          if (m.map && m.map !== this.contactShadowTex && !cachedTexs.has(m.map)) m.map.dispose();
          if (m.bumpMap && m.bumpMap !== m.map && !cachedTexs.has(m.bumpMap)) m.bumpMap.dispose();
          m.dispose();
        }
      }
    });
    while (this.roomGroup.children.length > 0) {
      this.roomGroup.remove(this.roomGroup.children[0]);
    }
  }

  // Cargar sala optimizada (1 luz direccional + Hemisphere + PMREM + niebla suave + chunks espaciales)
  loadRoom(roomData, hasGoldenMinifig, nextRoomData = null, enteredFromDoor = false, initialCleanedLogical = 0, roomIndex = 0) {
    this._roomLoadToken++;
    this._disposeRoomResources();
    this.clearFigure();
    this._clearRadar();
    this.colliders = [];
    this.stations = {};
    this.animatedProps = [];
    this.specialBeacons.clear();
    this.minifigGroup = null;
    this.minifigCollected = false;
    this.doorUnlocked = false;
    this.doorOpened = false;
    this.doorAngle = 0;
    this.entryDoorAngle = enteredFromDoor ? 1.45 : 0;
    this.doorPivot = null;
    this.entryDoorPivot = null;
    this.flyingPool = [];
    this.flyingMesh.count = 0;
    this.asmFlying = [];
    this.asmFlyMesh.count = 0;
    this.particles = [];
    this.partMesh.count = 0;
    this.chunkMeshes = [];
    this.brickGrid.clear();

    const { width: W, depth: D, height: H } = roomData;
    const hw = W / 2;
    const hd = D / 2;
    const doorW = 1.62;
    const doorH = 2.42;

    this.scene.background = new THREE.Color(roomData.fogColor);
    this.scene.fog = new THREE.FogExp2(roomData.fogColor, roomData.fogDensity);

    this.roomBounds = {
      halfW: hw - 0.52,
      halfD: hd - 0.52,
      doorHalfW: doorW / 2 - 0.22,
      corridorEndZ: -hd - 2.35,
      hd,
    };

    // Iluminación optimizada (0 PointLights pesados sobre miles de ladrillos)
    const isZ1 = roomData.id === 'habitacion';
    if (isZ1) {
      this.scene.background = new THREE.Color(0xeae0cf);
      this.scene.fog = new THREE.FogExp2(0xeae0cf, 0.011);
    }
    const hemi = new THREE.HemisphereLight(
      isZ1 ? 0xebf5ff : roomData.ambient,
      isZ1 ? 0x8c5a32 : 0x7a7062,
      isZ1 ? 0.56 : (roomData.openSky ? 1.05 : 0.9)
    );
    this.roomGroup.add(hemi);

    const sun = new THREE.DirectionalLight(isZ1 ? 0xffdfa8 : 0xfffaf0, isZ1 ? 1.85 : roomData.sunIntensity);
    // Zona 01: luz cálida direccional entrando desde la ventana (pared -X) con contraste real
    if (isZ1) sun.position.set(-hw * 1.15, H + 2.2, -2.5);
    else sun.position.set(hw * 0.58, H + 4.5, hd * 0.42);
    sun.castShadow = this.quality !== 'low';
    const shadowRes = isZ1 && !this.isMobile ? 2048 : 1024;
    sun.shadow.mapSize.set(shadowRes, shadowRes);
    if (isZ1) sun.shadow.normalBias = 0.025;
    sun.shadow.bias = isZ1 ? -0.0003 : -0.0004;
    sun.shadow.camera.near = 1;
    sun.shadow.camera.far = 65;
    const sc = Math.max(hw, hd) + 4;
    sun.shadow.camera.left = -sc;
    sun.shadow.camera.right = sc;
    sun.shadow.camera.top = sc;
    sun.shadow.camera.bottom = -sc;
    this.roomGroup.add(sun);

    // Suelo con textura procedural rica y bump sutil
    const floorMode =
      roomData.id === 'habitacion' || roomData.id === 'salon' ? 'wood' :
      roomData.id === 'jugueteria' ? 'tile' : 'concrete';
    const floorTex = this._getGrainTex(roomData.floorColor, floorMode);
    floorTex.repeat.set(Math.round(W / 2.2), Math.round(D / 2.2));
    const floorMat = new THREE.MeshStandardMaterial({
      map: floorTex,
      bumpMap: floorTex,
      bumpScale: 0.015,
      roughness: floorMode === 'tile' ? 0.34 : floorMode === 'wood' ? 0.62 : 0.72,
      metalness: 0.04,
      envMapIntensity: floorMode === 'tile' ? 1.1 : 0.65,
    });
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(W, D), isZ1 ? this.mats.floorPlanks(TOY_PALETTE.woodHoney, W, D) : floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    this.roomGroup.add(floor);

    // Techo (omitido en Ciudad LEGO a cielo abierto)
    if (!roomData.openSky) {
      const ceilColor =
        roomData.id === 'fabrica' || roomData.id === 'megafabrica' ? 0x5c6470 :
        roomData.id === 'almacen' ? 0xcfd6de :
        roomData.id === 'reciclaje' ? 0xdbeee4 : 0xf8f5ee;
      const ceil = new THREE.Mesh(new THREE.PlaneGeometry(W, D), isZ1 ? this.mats.ceiling(ceilColor) : this._mat(ceilColor, 0.9));
      ceil.rotation.x = Math.PI / 2;
      ceil.position.y = H;
      this.roomGroup.add(ceil);
    }

    // Paredes arquitectónicas + puerta física + pasillo
    this._buildArchitecturalWalls(roomData, doorW, doorH);
    this._buildRealisticExitDoorAndCorridor(0, -hd, doorW, doorH, roomData, nextRoomData);
    this._buildEntryBackDoor(0, hd, doorW, doorH, roomData);

    // Estaciones con sombras de contacto (posiciones despejadas y validadas por zona)
    const stationZ = hd - 2.35;
    if (isZ1) {
      this._buildZone1ToyBox(-Math.min(4.2, hw - 2.1), stationZ);
      this._buildZone1AssemblyTable(Math.min(4.2, hw - 2.1), stationZ);
    } else {
      this._buildRealisticToyBox(-Math.min(4.2, hw - 2.1), stationZ);
      this._buildRealisticAssemblyTable(Math.min(4.2, hw - 2.1), stationZ);
    }
    const shopZByRoom = {
      reciclaje: 4.2,
      megafabrica: 1.8,
      ciudad: 3.4,
    };
    const shopZ = shopZByRoom[roomData.id] !== undefined ? shopZByRoom[roomData.id] : 0.6;
    if (isZ1) this._buildZone1ShopCounter(-hw + 1.45, shopZ);
    else this._buildRealisticShopCounter(-hw + 1.45, shopZ);

    // Mobiliario y arquitectura de la sala
    this._buildRoomArchitectureAndFurniture(roomData);

    const layoutIssues = this.validateRoomLayout();
    if (layoutIssues.length > 0 && typeof console !== 'undefined') {
      console.warn(`[CleanPieces] Aviso de distribución en ${roomData.id}:`, layoutIssues);
    }

    if (hasGoldenMinifig) {
      this._spawnGoldenMinifig(roomData);
    }

    this.playerPos.set(0, 1.62, hd - 1.55);
    this.yaw = 0;
    this.pitch = -0.12;
    this._syncCamera();

    // Generar ladrillos SIN solapes divididos en chunks espaciales
    this._spawnBricksChunked(roomData, initialCleanedLogical, roomIndex);
  }

  _buildArchitecturalWalls(roomData, doorW, doorH) {
    const { width: W, depth: D, height: H, wallColor, lowerWallColor } = roomData;
    const hw = W / 2;
    const hd = D / 2;
    const wallTex = this._getGrainTex(wallColor, 'plaster');
    wallTex.repeat.set(4, 2);
    const isZ1 = roomData.id === 'habitacion';
    const upperMat = isZ1 ? this.mats.wallpaper(TOY_PALETTE.oatmeal, 0xe7d6ba, 6, 1) : new THREE.MeshStandardMaterial({ map: wallTex, roughness: 0.86, envMapIntensity: 0.4 });
    const lowerMat = isZ1 ? this.mats.wallPaint(TOY_PALETTE.tealWall, 4, 1) : this._mat(lowerWallColor, 0.82);
    const trimMat = isZ1 ? this.mats.wood(TOY_PALETTE.warmWhite, 0.56) : this._mat(roomData.id === 'fabrica' ? 0x3a404a : 0xfaf7f0, 0.5);
    const crownMat = isZ1 ? this.mats.wood(TOY_PALETTE.woodMid, 0.55) : trimMat;
    const railH = isZ1 ? 1.18 : 1.12;

    const addSolidWall = (len, x, z, ry) => {
      const g = new THREE.Group();
      g.position.set(x, 0, z);
      g.rotation.y = ry;

      const low = new THREE.Mesh(new THREE.PlaneGeometry(len, railH), lowerMat);
      low.position.set(0, railH / 2, 0);
      low.receiveShadow = true;
      const hi = new THREE.Mesh(new THREE.PlaneGeometry(len, H - railH), upperMat);
      hi.position.set(0, railH + (H - railH) / 2, 0);
      hi.receiveShadow = true;
      const baseTrim = new THREE.Mesh(new THREE.BoxGeometry(len, 0.14, 0.06), trimMat);
      baseTrim.position.set(0, 0.07, 0.02);
      const midRail = new THREE.Mesh(new THREE.BoxGeometry(len, 0.07, 0.05), trimMat);
      midRail.position.set(0, railH, 0.02);
      const crown = new THREE.Mesh(new THREE.BoxGeometry(len, isZ1 ? 0.16 : 0.1, isZ1 ? 0.12 : 0.07), crownMat);
      crown.position.set(0, H - (isZ1 ? 0.08 : 0.05), isZ1 ? 0.05 : 0.02);

      g.add(low, hi, baseTrim, midRail, crown);
      if (isZ1) this._addZone1WallBattens(g, len, railH);
      this.roomGroup.add(g);
    };

    addSolidWall(W, 0, hd, Math.PI);
    addSolidWall(D, -hw, 0, Math.PI / 2);
    addSolidWall(D, hw, 0, -Math.PI / 2);

    const sideLen = (W - doorW) / 2;
    addSolidWall(sideLen, -hw + sideLen / 2, -hd, 0);
    addSolidWall(sideLen, hw - sideLen / 2, -hd, 0);
    if (isZ1) this._addZone1CornerPosts(hw, hd, H);

    const lintelH = H - doorH;
    if (lintelH > 0.05) {
      const lintel = new THREE.Mesh(new THREE.PlaneGeometry(doorW, lintelH), upperMat);
      lintel.position.set(0, doorH + lintelH / 2, -hd);
      lintel.receiveShadow = true;
      this.roomGroup.add(lintel);

      const topCrown = new THREE.Mesh(new THREE.BoxGeometry(doorW, isZ1 ? 0.16 : 0.1, isZ1 ? 0.12 : 0.07), crownMat);
      topCrown.position.set(0, H - (isZ1 ? 0.08 : 0.05), -hd + (isZ1 ? 0.05 : 0.02));
      this.roomGroup.add(topCrown);
    }
  }

  _buildDoorLeafMesh(w, h, style) {
    const group = new THREE.Group();
    const isFactory = style === 'factory' || style === 'warehouse' || style === 'recycle' || style === 'megafactory';
    const isStore = style === 'store' || style === 'city';

    const leafColor =
      style === 'wood' ? 0xb57b48 :
      style === 'living' ? 0x8b5a34 :
      style === 'store' ? 0xeef3f8 :
      style === 'warehouse' ? 0xe86a17 :
      style === 'recycle' ? 0x1f8a4c :
      style === 'megafactory' ? 0x1e293b :
      style === 'city' ? 0xf5c400 : 0x4b5563;

    const panelColor =
      style === 'wood' ? 0x9c6638 :
      style === 'living' ? 0x6f4425 :
      style === 'store' ? 0xd92323 :
      style === 'warehouse' ? 0x334155 :
      style === 'recycle' ? 0x14532d :
      style === 'megafactory' ? 0x0ea5a4 :
      style === 'city' ? 0x1b5fd1 : 0x374151;

    const leafMat = this._mat(leafColor, isFactory ? 0.38 : 0.52, isFactory ? 0.42 : 0.05);
    const panelMat = this._mat(panelColor, 0.48, isFactory ? 0.35 : 0.05);
    const metalMat = this._mat(style === 'store' || isFactory ? 0xd8dfe8 : 0xe0b248, 0.2, 0.9);
    const glassMat = this._mat(0xd7eefc, 0.08, 0.1, { transparent: true, opacity: 0.48 });

    const cx = w / 2;
    const thick = 0.08;

    if (isStore) {
      this._addPart(new THREE.BoxGeometry(w, 0.22, thick), leafMat, cx, 0.11, 0, 0, 0, 0, group);
      this._addPart(new THREE.BoxGeometry(w, 0.2, thick), leafMat, cx, h - 0.1, 0, 0, 0, 0, group);
      this._addPart(new THREE.BoxGeometry(0.18, h, thick), leafMat, 0.09, h / 2, 0, 0, 0, 0, group);
      this._addPart(new THREE.BoxGeometry(0.18, h, thick), leafMat, w - 0.09, h / 2, 0, 0, 0, 0, group);
      this._addPart(new THREE.BoxGeometry(w - 0.36, 0.16, thick), panelMat, cx, 1.02, 0, 0, 0, 0, group);
      this._addPart(new THREE.BoxGeometry(w - 0.36, h - 0.42, 0.025), glassMat, cx, h / 2, 0, 0, 0, 0, group, false);
    } else {
      this._addPart(new THREE.BoxGeometry(w, h, thick), leafMat, cx, h / 2, 0, 0, 0, 0, group);
      for (const side of [-1, 1]) {
        const zOff = side * (thick / 2 + 0.012);
        this._addPart(new THREE.BoxGeometry(w * 0.72, 0.68, 0.022), panelMat, cx, 0.54, zOff, 0, 0, 0, group, false);
        if (isFactory) {
          this._addPart(new THREE.BoxGeometry(w * 0.88, 0.16, 0.024), this._mat(0xf5c400, 0.35), cx, 1.08, zOff, 0, 0, 0, group, false);
          this._addPart(new THREE.CylinderGeometry(0.24, 0.24, 0.03, 18), metalMat, cx, 1.72, zOff, Math.PI / 2, 0, 0, group, false);
          this._addPart(new THREE.CylinderGeometry(0.18, 0.18, 0.04, 16), glassMat, cx, 1.72, zOff, Math.PI / 2, 0, 0, group, false);
        } else {
          this._addPart(new THREE.BoxGeometry(w * 0.66, 0.78, 0.024), panelMat, cx, 1.66, zOff, 0, 0, 0, group, false);
          this._addPart(new THREE.BoxGeometry(w * 0.56, 0.66, 0.03), glassMat, cx, 1.66, zOff, 0, 0, 0, group, false);
          this._addPart(new THREE.BoxGeometry(w * 0.58, 0.035, 0.036), leafMat, cx, 1.66, zOff, 0, 0, 0, group, false);
          this._addPart(new THREE.BoxGeometry(0.035, 0.68, 0.036), leafMat, cx, 1.66, zOff, 0, 0, 0, group, false);
        }
      }
    }

    for (const hy of [0.35, h * 0.5, h - 0.35]) {
      this._addPart(new THREE.CylinderGeometry(0.022, 0.022, 0.13, 8), metalMat, 0.01, hy, thick / 2 + 0.01, 0, 0, 0, group, false);
    }

    const handleX = w - 0.17;
    for (const side of [-1, 1]) {
      const zFace = side * (thick / 2 + 0.015);
      this._addPart(new THREE.BoxGeometry(0.06, 0.22, 0.018), metalMat, handleX, 1.04, zFace, 0, 0, 0, group, false);
      this._addPart(new THREE.CylinderGeometry(0.015, 0.015, 0.07, 8), metalMat, handleX, 1.07, zFace + side * 0.03, Math.PI / 2, 0, 0, group, false);
      this._addPart(new THREE.CylinderGeometry(0.014, 0.014, 0.14, 8), metalMat, handleX - 0.06, 1.07, zFace + side * 0.065, 0, 0, Math.PI / 2, group, false);
    }

    return group;
  }

  _buildRealisticExitDoorAndCorridor(x, z, doorW, doorH, roomData, nextRoomData) {
    const frameColor =
      roomData.doorStyle === 'factory' ? 0x333a45 :
      roomData.doorStyle === 'store' ? 0xd92323 : 0xf5efe2;
    const frameMat = this._mat(frameColor, 0.42, roomData.doorStyle === 'factory' ? 0.35 : 0.05);

    const jambT = 0.13;
    this._addPart(new THREE.BoxGeometry(jambT, doorH + 0.1, 0.24), frameMat, x - doorW / 2 - jambT / 2 + 0.02, (doorH + 0.1) / 2, z);
    this._addPart(new THREE.BoxGeometry(jambT, doorH + 0.1, 0.24), frameMat, x + doorW / 2 + jambT / 2 - 0.02, (doorH + 0.1) / 2, z);
    this._addPart(new THREE.BoxGeometry(doorW + jambT * 2, 0.14, 0.26), frameMat, x, doorH + 0.06, z);
    this._addPart(new THREE.BoxGeometry(doorW + 0.1, 0.025, 0.26), this._mat(0xb8c0ca, 0.25, 0.75), x, 0.012, z, 0, 0, 0, this.roomGroup, false);

    this.doorPivot = new THREE.Group();
    this.doorPivot.position.set(x - doorW / 2 + 0.03, 0, z);
    this.doorPivot.add(this._buildDoorLeafMesh(doorW - 0.06, doorH - 0.02, roomData.doorStyle));
    this.roomGroup.add(this.doorPivot);

    this.doorLampMat = new THREE.MeshStandardMaterial({
      color: 0xd92323,
      emissive: 0xd92323,
      emissiveIntensity: 0.9,
      roughness: 0.2,
    });
    this._addPart(new THREE.BoxGeometry(0.11, 0.22, 0.05), this._mat(0x252a33, 0.4), x + doorW / 2 + 0.2, 1.32, z + 0.04, 0, 0, 0, this.roomGroup, false);
    this._addPart(new THREE.CylinderGeometry(0.032, 0.032, 0.04, 12), this.doorLampMat, x + doorW / 2 + 0.2, 1.35, z + 0.07, Math.PI / 2, 0, 0, this.roomGroup, false);

    const plaqueTitle = nextRoomData ? nextRoomData.name.toUpperCase() : 'SALIDA FINAL';
    const sign = this._makeSignSprite(plaqueTitle, nextRoomData ? 'Pasillo siguiente sala' : 'Finalizar turno', '#F6F2E8', '#1E2229');
    sign.scale.setScalar(0.76);
    sign.position.set(x, doorH + 0.36, z + 0.08);
    this.roomGroup.add(sign);

    // Pasillo 3D detrás de la puerta (iluminado con material emisivo suave, cero PointLight costoso)
    const corDepth = 3.2;
    const corW = doorW + 0.65;
    const corH = doorH + 0.45;
    const nextWallCol = nextRoomData ? nextRoomData.wallColor : 0xdbeeff;
    const nextFloorCol = nextRoomData ? nextRoomData.floorColor : 0xe5dec9;
    const corWallMat = this._mat(nextWallCol, 0.8, 0, { emissive: nextWallCol, emissiveIntensity: 0.2 });
    const corFloorMat = this._mat(nextFloorCol, 0.72, 0, { emissive: nextFloorCol, emissiveIntensity: 0.12 });

    this._addPart(new THREE.PlaneGeometry(corW, corDepth), corFloorMat, x, 0.002, z - corDepth / 2, -Math.PI / 2, 0, 0, this.roomGroup, false);
    this._addPart(new THREE.PlaneGeometry(corW, corDepth), this._mat(0xffffff, 0.6, 0, { emissive: 0xfff8e6, emissiveIntensity: 0.45 }), x, corH, z - corDepth / 2, Math.PI / 2, 0, 0, this.roomGroup, false);
    this._addPart(new THREE.PlaneGeometry(corDepth, corH), corWallMat, x - corW / 2, corH / 2, z - corDepth / 2, 0, Math.PI / 2, 0, this.roomGroup, false);
    this._addPart(new THREE.PlaneGeometry(corDepth, corH), corWallMat, x + corW / 2, corH / 2, z - corDepth / 2, 0, -Math.PI / 2, 0, this.roomGroup, false);
    this._addPart(new THREE.PlaneGeometry(corW, corH), this._mat(nextWallCol, 0.7, 0, { emissive: nextWallCol, emissiveIntensity: 0.32 }), x, corH / 2, z - corDepth, 0, 0, 0, this.roomGroup, false);

    this.stations.door = new THREE.Vector3(x, 1.2, z + 0.35);
  }

  _buildEntryBackDoor(x, z, doorW, doorH, roomData) {
    const frameMat = this._mat(roomData.doorStyle === 'factory' ? 0x333a45 : 0xf5efe2, 0.45);
    this._addPart(new THREE.BoxGeometry(0.12, doorH + 0.08, 0.16), frameMat, x - doorW / 2, (doorH + 0.08) / 2, z - 0.02, 0, 0, 0, this.roomGroup, false);
    this._addPart(new THREE.BoxGeometry(0.12, doorH + 0.08, 0.16), frameMat, x + doorW / 2, (doorH + 0.08) / 2, z - 0.02, 0, 0, 0, this.roomGroup, false);
    this._addPart(new THREE.BoxGeometry(doorW + 0.2, 0.12, 0.18), frameMat, x, doorH + 0.04, z - 0.02, 0, 0, 0, this.roomGroup, false);

    this.entryDoorPivot = new THREE.Group();
    this.entryDoorPivot.position.set(x + doorW / 2 - 0.03, 0, z - 0.04);
    this.entryDoorPivot.rotation.y = Math.PI - this.entryDoorAngle;
    this.entryDoorPivot.add(this._buildDoorLeafMesh(doorW - 0.06, doorH - 0.02, roomData.doorStyle));
    this.roomGroup.add(this.entryDoorPivot);
  }

  setDoorUnlocked(unlocked) {
    this.doorUnlocked = unlocked;
    if (this.doorLampMat) {
      const col = unlocked ? 0x22c55e : 0xd92323;
      this.doorLampMat.color.setHex(col);
      this.doorLampMat.emissive.setHex(col);
    }
  }

  openExitDoor() {
    if (!this.doorUnlocked || this.doorOpened) return false;
    this.doorOpened = true;
    return true;
  }

  forceOpenExitDoor() {
    this.setDoorUnlocked(true);
    this.doorOpened = true;
  }

  hasCrossedExitThreshold() {
    return this.doorOpened && this.playerPos.z < -this.roomBounds.hd - 1.15;
  }

  _makeSignSprite(title, sub, bgHex = '#1E2229', fgHex = '#FFFFFF') {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 152;
    const ctx = c.getContext('2d');
    ctx.fillStyle = bgHex;
    ctx.fillRect(0, 0, 512, 152);
    ctx.strokeStyle = '#1E2229';
    ctx.lineWidth = 10;
    ctx.strokeRect(5, 5, 502, 142);
    ctx.fillStyle = fgHex;
    ctx.font = '700 42px "Space Grotesk", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(title, 256, 72);
    ctx.font = '600 26px "Space Grotesk", sans-serif';
    ctx.fillStyle = bgHex === '#F5C400' || bgHex === '#F6F2E8' ? '#475569' : '#E2E8F0';
    ctx.fillText(sub, 256, 118);

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return new THREE.Mesh(
      new THREE.PlaneGeometry(1.42, 0.42),
      new THREE.MeshBasicMaterial({ map: tex })
    );
  }

  // --- ESTACIONES INTERACTIVAS REALISTAS ---
  _buildRealisticToyBox(x, z) {
    this._addContactShadow(x, z, 1.55, 1.15);
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    const blue = this._mat(0x1b5fd1, 0.28);
    const darkBlue = this._mat(0x144599, 0.34);
    const red = this._mat(0xd92323, 0.26);
    const metal = this._mat(0xb8c2ce, 0.25, 0.8);

    this._addPart(new THREE.BoxGeometry(1.36, 0.08, 0.94), darkBlue, 0, 0.04, 0, 0, 0, 0, g);
    this._addPart(new THREE.BoxGeometry(1.36, 0.66, 0.08), blue, 0, 0.4, -0.43, 0, 0, 0, g);
    this._addPart(new THREE.BoxGeometry(1.36, 0.66, 0.08), blue, 0, 0.4, 0.43, 0, 0, 0, g);
    this._addPart(new THREE.BoxGeometry(0.08, 0.66, 0.82), blue, -0.64, 0.4, 0, 0, 0, 0, g);
    this._addPart(new THREE.BoxGeometry(0.08, 0.66, 0.82), blue, 0.64, 0.4, 0, 0, 0, 0, g);
    this._addPart(new THREE.BoxGeometry(1.42, 0.07, 1.0), darkBlue, 0, 0.73, 0, 0, 0, 0, g);
    this._addPart(new THREE.BoxGeometry(0.06, 0.08, 0.28), metal, -0.7, 0.52, 0, 0, 0, 0, g);
    this._addPart(new THREE.BoxGeometry(0.06, 0.08, 0.28), metal, 0.7, 0.52, 0, 0, 0, 0, g);

    // Ladrillos instanciados dentro de la caja (1 draw call)
    const innerBricks = new THREE.InstancedMesh(this.brickGeo, this.brickMat, 16);
    for (let i = 0; i < 16; i++) {
      this._dummy.position.set((Math.random() - 0.5) * 0.9, 0.45 + (i % 3) * 0.075, (Math.random() - 0.5) * 0.54);
      this._dummy.rotation.set(0.08, Math.random() * 3.14, 0.06);
      this._dummy.scale.set(1.15, 1.15, 1.15);
      this._dummy.updateMatrix();
      innerBricks.setMatrixAt(i, this._dummy.matrix);
      this._col.setHex(LEGO_PALETTE[i % LEGO_PALETTE.length]);
      innerBricks.setColorAt(i, this._col);
    }
    innerBricks.instanceMatrix.needsUpdate = true;
    if (innerBricks.instanceColor) innerBricks.instanceColor.needsUpdate = true;
    g.add(innerBricks);

    this._addPart(new THREE.BoxGeometry(1.4, 0.07, 0.96), red, 0, 1.12, 0.52, -1.32, 0, 0, g);
    const sign = this._makeSignSprite('CAJA DE PIEZAS', 'Venta rápida', '#1B5FD1', '#FFFFFF');
    sign.position.set(0, 1.56, 0.18);
    sign.rotation.y = Math.PI;
    g.add(sign);

    this.roomGroup.add(g);
    this._addCollider(x, z, 1.48, 1.1, 'box');
    this.stations.box = new THREE.Vector3(x, 0.65, z);
  }

  _buildRealisticAssemblyTable(x, z) {
    this._addContactShadow(x, z, 2.15, 1.4);
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    const wood = this._mat(0xc89d6c, 0.55);
    const darkWood = this._mat(0x8e643a, 0.62);
    const green = this._mat(0x1f8a4c, 0.25);
    const metal = this._mat(0x2b313c, 0.3, 0.7);

    for (const sx of [-0.88, 0.88]) {
      for (const sz of [-0.52, 0.52]) {
        this._addPart(new THREE.BoxGeometry(0.1, 0.84, 0.1), darkWood, sx, 0.42, sz, 0, 0, 0, g);
      }
    }
    this._addPart(new THREE.BoxGeometry(1.76, 0.06, 0.07), darkWood, 0, 0.22, 0.48, 0, 0, 0, g);
    this._addPart(new THREE.BoxGeometry(1.76, 0.06, 0.07), darkWood, 0, 0.22, -0.48, 0, 0, 0, g);

    this._addPart(new THREE.BoxGeometry(0.46, 0.54, 0.96), wood, 0.62, 0.54, 0, 0, 0, 0, g);
    for (const dy of [0.38, 0.54, 0.7]) {
      this._addPart(new THREE.BoxGeometry(0.4, 0.13, 0.03), darkWood, 0.62, dy, -0.49, 0, 0, 0, g, false);
      this._addPart(new THREE.BoxGeometry(0.12, 0.025, 0.04), metal, 0.62, dy, -0.51, 0, 0, 0, g, false);
    }

    this._addPart(new THREE.BoxGeometry(1.96, 0.09, 1.22), wood, 0, 0.86, 0, 0, 0, 0, g);
    this._addPart(new THREE.BoxGeometry(1.36, 0.035, 0.94), green, -0.14, 0.92, 0, 0, 0, 0, g);

    this._addPart(new THREE.CylinderGeometry(0.1, 0.11, 0.04, 12), metal, -0.82, 0.92, 0.44, 0, 0, 0, g);
    this._addPart(new THREE.CylinderGeometry(0.018, 0.018, 0.56, 8), metal, -0.82, 1.18, 0.42, 0.2, 0, -0.15, g);
    this._addPart(new THREE.ConeGeometry(0.11, 0.16, 12), this._mat(0xd92323, 0.26), -0.7, 1.44, 0.32, 0.5, 0, -0.5, g);
    this._addPart(new THREE.SphereGeometry(0.045, 8, 8), this._mat(0xfff5d6, 0.2, 0, { emissive: 0xffe49e, emissiveIntensity: 0.95 }), -0.66, 1.4, 0.29, 0, 0, 0, g, false);

    this._addPart(new THREE.BoxGeometry(0.32, 0.018, 0.24), this._mat(0xfaf7f0, 0.68), 0.72, 0.915, -0.22, 0, 0.18, 0, g, false);

    const sign = this._makeSignSprite('MESA DE MONTAJE', 'Figuras 3D bloque a bloque', '#1F8A4C', '#FFFFFF');
    sign.position.set(0, 1.9, 0.5);
    sign.rotation.y = Math.PI;
    g.add(sign);

    this.roomGroup.add(g);
    this._addCollider(x, z, 2.02, 1.28, 'table');
    this.stations.table = new THREE.Vector3(x, 0.95, z);
    this.figureGroup.position.set(x - 0.14, 0.94, z);
  }

  _buildRealisticShopCounter(x, z) {
    this._addContactShadow(x, z, 1.35, 2.45);
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = Math.PI / 2;

    const red = this._mat(0xd92323, 0.32);
    const cream = this._mat(0xf6f2e8, 0.42);
    const dark = this._mat(0x252a33, 0.35, 0.35);
    const glass = this._mat(0xdceefa, 0.08, 0.1, { transparent: true, opacity: 0.42 });

    this._addPart(new THREE.BoxGeometry(2.1, 0.12, 0.88), dark, 0, 0.06, 0, 0, 0, 0, g);
    this._addPart(new THREE.BoxGeometry(2.14, 0.82, 0.92), red, 0, 0.53, 0, 0, 0, 0, g);
    this._addPart(new THREE.BoxGeometry(2.24, 0.08, 1.02), cream, 0, 0.98, 0, 0, 0, 0, g);

    this._addPart(new THREE.BoxGeometry(0.42, 0.12, 0.36), dark, -0.55, 1.08, -0.05, 0, 0.15, 0, g);
    this._addPart(new THREE.BoxGeometry(0.36, 0.16, 0.22), this._mat(0x475569, 0.35), -0.55, 1.2, -0.1, 0.2, 0.15, 0, g);
    this._addPart(new THREE.BoxGeometry(0.28, 0.14, 0.04), this._mat(0x10b981, 0.2, 0, { emissive: 0x059669, emissiveIntensity: 0.65 }), -0.55, 1.32, -0.16, -0.12, 0.15, 0, g, false);

    this._addPart(new THREE.BoxGeometry(0.76, 0.34, 0.42), glass, 0.45, 1.19, 0, 0, 0, 0, g, false);
    this._addPart(new THREE.BoxGeometry(0.18, 0.18, 0.18), this._mat(0xf5c400, 0.22), 0.3, 1.11, 0, 0, 0.3, 0, g, false);
    this._addPart(new THREE.BoxGeometry(0.22, 0.14, 0.16), this._mat(0x1b5fd1, 0.22), 0.6, 1.09, 0.04, 0, -0.4, 0, g, false);

    const sign = this._makeSignSprite('TIENDA TALLER', 'Catálogo completo', '#F5C400', '#1E2229');
    sign.position.set(0, 1.72, 0);
    g.add(sign);

    this.roomGroup.add(g);
    this._addCollider(x, z, 1.12, 2.3, 'shop');
    this.stations.shop = new THREE.Vector3(x + 0.4, 0.95, z);
  }

  _addWindow(x, y, z, w, h, ry, withCurtains = false) {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.rotation.y = ry;
    const frame = this._mat(0xfaf7f0, 0.45);
    const sky = this._mat(0xbfe4ff, 0.15, 0, { emissive: 0x9ed4ff, emissiveIntensity: 0.65 });

    this._addPart(new THREE.PlaneGeometry(w, h), sky, 0, 0, 0.02, 0, 0, 0, g, false);
    this._addPart(new THREE.BoxGeometry(w + 0.18, 0.1, 0.12), frame, 0, h / 2 + 0.04, 0.05, 0, 0, 0, g, false);
    this._addPart(new THREE.BoxGeometry(w + 0.22, 0.11, 0.18), frame, 0, -h / 2 - 0.04, 0.08, 0, 0, 0, g, false);
    this._addPart(new THREE.BoxGeometry(0.1, h + 0.12, 0.12), frame, -w / 2 - 0.04, 0, 0.05, 0, 0, 0, g, false);
    this._addPart(new THREE.BoxGeometry(0.1, h + 0.12, 0.12), frame, w / 2 + 0.04, 0, 0.05, 0, 0, 0, g, false);
    this._addPart(new THREE.BoxGeometry(0.06, h, 0.08), frame, 0, 0, 0.05, 0, 0, 0, g, false);
    this._addPart(new THREE.BoxGeometry(w, 0.06, 0.08), frame, 0, 0, 0.05, 0, 0, 0, g, false);

    if (withCurtains) {
      const clothTex = createGrainTexture(0xd7c7ad, 'fabric');
      const cloth = new THREE.MeshStandardMaterial({ map: clothTex, roughness: 0.9 });
      this._addPart(new THREE.CylinderGeometry(0.025, 0.025, w + 0.9, 8), this._mat(0x3a322c, 0.35, 0.65), 0, h / 2 + 0.2, 0.16, 0, 0, Math.PI / 2, g, false);
      this._addPart(new THREE.BoxGeometry(0.42, h + 0.55, 0.12), cloth, -w / 2 - 0.22, -0.05, 0.15, 0, 0, 0, g, false);
      this._addPart(new THREE.BoxGeometry(0.42, h + 0.55, 0.12), cloth, w / 2 + 0.22, -0.05, 0.15, 0, 0, 0, g, false);
    }
    this.roomGroup.add(g);
  }

  _addFramedArt(x, y, z, w, h, ry, artHex) {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.rotation.y = ry;
    this._addPart(new THREE.BoxGeometry(w + 0.1, h + 0.1, 0.04), this._mat(0x2a2f38, 0.45), 0, 0, 0.02, 0, 0, 0, g, false);
    this._addPart(new THREE.PlaneGeometry(w, h), this._mat(artHex, 0.6), 0, 0, 0.045, 0, 0, 0, g, false);
    this._addPart(new THREE.PlaneGeometry(w * 0.45, h * 0.35), this._mat(0xf5c400, 0.45), 0, 0.05, 0.048, 0, 0, 0, g, false);
    this.roomGroup.add(g);
  }

  _addPottedPlant(x, z) {
    this._addContactShadow(x, z, 0.72, 0.72);
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    this._addPart(new THREE.CylinderGeometry(0.28, 0.2, 0.44, 12), this._mat(0xc2653b, 0.7), 0, 0.22, 0, 0, 0, 0, g);
    this._addPart(new THREE.CylinderGeometry(0.26, 0.26, 0.04, 12), this._mat(0x4b3423, 0.9), 0, 0.43, 0, 0, 0, 0, g, false);
    this._addPart(new THREE.CylinderGeometry(0.035, 0.045, 0.55, 8), this._mat(0x5c3c24, 0.8), 0, 0.68, 0, 0, 0, 0, g);
    const leafMat = this._mat(0x2e8b57, 0.6);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      this._addPart(new THREE.SphereGeometry(0.22, 8, 6), leafMat, Math.cos(a) * 0.2, 0.98 + (i % 2) * 0.18, Math.sin(a) * 0.2, 0, a, 0.3, g);
    }
    this.roomGroup.add(g);
    this._addCollider(x, z, 0.62, 0.62);
  }

  // ---------------------------------------------------------------------------
  // ZONA 01 — "TOY FACTORY PREMIUM 2.0": rediseño integral de habitación,
  // iluminación, mobiliario, estaciones y cubo en primera persona
  // ---------------------------------------------------------------------------
  _buildBucketModel() {
    const cubo = new THREE.Group();
    const geo = createBucketGeometries(this.isMobile ? 18 : 28);
    const M = this.mats;
    const P = TOY_PALETTE;
    const bucket = new THREE.Group();

    bucket.add(new THREE.Mesh(geo.outer, M.toolPlastic(P.red, 0.2, THREE.DoubleSide)));
    bucket.add(new THREE.Mesh(geo.inner, M.toolPlastic(P.redDeep, 0.34, THREE.DoubleSide)));

    const rim = new THREE.Mesh(geo.rim, M.toolPlastic(P.warmWhite, 0.2));
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 0.14;
    bucket.add(rim);

    const bandTop = new THREE.Mesh(geo.band, M.toolPlastic(P.yellow, 0.24));
    bandTop.rotation.x = Math.PI / 2;
    bandTop.position.y = 0.065;
    bucket.add(bandTop);

    const bandLow = new THREE.Mesh(geo.bandLow, M.toolPlastic(P.redDeep, 0.3));
    bandLow.rotation.x = Math.PI / 2;
    bandLow.position.y = -0.04;
    bucket.add(bandLow);

    for (const sx of [-1, 1]) {
      const lug = new THREE.Mesh(geo.lug, M.paintedMetal(P.graphite, 0.35));
      lug.rotation.z = Math.PI / 2;
      lug.position.set(sx * 0.172, 0.105, 0);
      bucket.add(lug);
    }
    const bail = new THREE.Mesh(geo.bail, M.industrialMetal(P.steel, 0.28));
    bail.position.set(0, 0.105, 0);
    bail.rotation.x = 1.28;
    bucket.add(bail);

    const grip = new THREE.Mesh(geo.grip, M.wood(P.woodHoney, 0.5));
    grip.rotation.z = Math.PI / 2;
    grip.position.set(0, 0.155, 0.17);
    bucket.add(grip);

    bucket.position.set(0.36, -0.39, -0.62);
    bucket.rotation.set(0.28, -0.14, 0.04);
    bucket.scale.setScalar(0.84);
    cubo.add(bucket);
    return cubo;
  }

  _addZone1WallBattens(group, len, railH) {
    const M = this.mats;
    const panelMat = M.wood(TOY_PALETTE.warmWhite, 0.62);
    const recessMat = M.wallPaint(TOY_PALETTE.tealDeep, 2, 1);
    const count = Math.max(1, Math.round(len / 1.18));
    const cellW = len / count;

    const stileGeo = roundedBoxGeometry(0.085, railH - 0.22, 0.032, 0.008, 1);
    const stiles = new THREE.InstancedMesh(stileGeo, panelMat, count + 1);
    for (let i = 0; i <= count; i++) {
      this._dummy.position.set(-len / 2 + i * cellW, 0.14 + (railH - 0.22) / 2, 0.028);
      this._dummy.rotation.set(0, 0, 0);
      this._dummy.scale.set(1, 1, 1);
      this._dummy.updateMatrix();
      stiles.setMatrixAt(i, this._dummy.matrix);
    }
    stiles.instanceMatrix.needsUpdate = true;
    group.add(stiles);

    const insetGeo = new THREE.BoxGeometry(Math.max(0.2, cellW - 0.22), railH - 0.42, 0.014);
    const insets = new THREE.InstancedMesh(insetGeo, recessMat, count);
    for (let i = 0; i < count; i++) {
      this._dummy.position.set(-len / 2 + (i + 0.5) * cellW, 0.14 + (railH - 0.22) / 2, 0.012);
      this._dummy.rotation.set(0, 0, 0);
      this._dummy.scale.set(1, 1, 1);
      this._dummy.updateMatrix();
      insets.setMatrixAt(i, this._dummy.matrix);
    }
    insets.instanceMatrix.needsUpdate = true;
    group.add(insets);
  }

  _addZone1CornerPosts(hw, hd, H) {
    const M = this.mats;
    const wood = M.wood(TOY_PALETTE.woodMid, 0.56);
    const dark = M.wood(TOY_PALETTE.woodDark, 0.62);
    const posts = new THREE.InstancedMesh(roundedBoxGeometry(0.18, H, 0.18, 0.02, 1), wood, 4);
    const plinths = new THREE.InstancedMesh(roundedBoxGeometry(0.24, 0.24, 0.24, 0.02, 1), dark, 4);
    let i = 0;
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        this._dummy.position.set(sx * (hw - 0.09), H / 2, sz * (hd - 0.09));
        this._dummy.rotation.set(0, 0, 0);
        this._dummy.scale.set(1, 1, 1);
        this._dummy.updateMatrix();
        posts.setMatrixAt(i, this._dummy.matrix);
        this._dummy.position.set(sx * (hw - 0.09), 0.12, sz * (hd - 0.09));
        this._dummy.updateMatrix();
        plinths.setMatrixAt(i, this._dummy.matrix);
        i++;
      }
    }
    posts.instanceMatrix.needsUpdate = true;
    plinths.instanceMatrix.needsUpdate = true;
    this.roomGroup.add(posts, plinths);
  }

  _buildZone1ToyBox(x, z) {
    this._addContactShadow(x, z, 1.65, 1.25);
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    const M = this.mats;
    const P = TOY_PALETTE;
    const RB = roundedBoxGeometry;

    const blue = M.toolPlastic(P.blue, 0.26);
    const navy = M.toolPlastic(0x164491, 0.34);
    const red = M.toolPlastic(P.red, 0.24);
    const yellow = M.toolPlastic(P.yellow, 0.24);
    const wood = M.wood(P.woodHoney, 0.54);

    this._addPart(RB(1.42, 0.1, 0.98, 0.025), navy, 0, 0.07, 0, 0, 0, 0, g);
    this._addPart(RB(1.38, 0.64, 0.09, 0.025), blue, 0, 0.42, -0.43, 0, 0, 0, g);
    this._addPart(RB(1.38, 0.64, 0.09, 0.025), blue, 0, 0.42, 0.43, 0, 0, 0, g);
    this._addPart(RB(0.09, 0.64, 0.84, 0.025), blue, -0.64, 0.42, 0, 0, 0, 0, g);
    this._addPart(RB(0.09, 0.64, 0.84, 0.025), blue, 0.64, 0.42, 0, 0, 0, 0, g);
    this._addPart(RB(1.46, 0.08, 0.11, 0.02), wood, 0, 0.74, -0.45, 0, 0, 0, g);
    this._addPart(RB(1.46, 0.08, 0.11, 0.02), wood, 0, 0.74, 0.45, 0, 0, 0, g);
    this._addPart(RB(0.11, 0.08, 0.86, 0.02), wood, -0.66, 0.74, 0, 0, 0, 0, g);
    this._addPart(RB(0.11, 0.08, 0.86, 0.02), wood, 0.66, 0.74, 0, 0, 0, 0, g);

    for (const sx of [-0.67, 0.67]) {
      for (const sz of [-0.46, 0.46]) {
        this._addPart(RB(0.11, 0.64, 0.11, 0.02), yellow, sx, 0.42, sz, 0, 0, 0, g);
      }
      this._addPart(RB(0.06, 0.09, 0.3, 0.02), M.paintedMetal(P.graphite, 0.35), sx * 1.07, 0.52, 0, 0, 0, 0, g);
    }

    const innerBricks = new THREE.InstancedMesh(this.brickGeo, this.brickMat, 16);
    for (let i = 0; i < 16; i++) {
      this._dummy.position.set((Math.random() - 0.5) * 0.9, 0.45 + (i % 3) * 0.075, (Math.random() - 0.5) * 0.54);
      this._dummy.rotation.set(0.08, Math.random() * 3.14, 0.06);
      this._dummy.scale.set(1.15, 1.15, 1.15);
      this._dummy.updateMatrix();
      innerBricks.setMatrixAt(i, this._dummy.matrix);
      this._col.setHex(LEGO_PALETTE[i % LEGO_PALETTE.length]);
      innerBricks.setColorAt(i, this._col);
    }
    innerBricks.instanceMatrix.needsUpdate = true;
    if (innerBricks.instanceColor) innerBricks.instanceColor.needsUpdate = true;
    g.add(innerBricks);

    const lid = new THREE.Group();
    lid.position.set(0, 1.14, 0.52);
    lid.rotation.x = -1.32;
    this._addPart(RB(1.42, 0.08, 0.96, 0.025), red, 0, 0, 0, 0, 0, 0, lid);
    const studs = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.11, 0.11, 0.045, 12), red, 6);
    let si = 0;
    for (const sx of [-0.42, 0, 0.42]) {
      for (const sz of [-0.22, 0.22]) {
        this._dummy.position.set(sx, 0.055, sz);
        this._dummy.rotation.set(0, 0, 0);
        this._dummy.scale.set(1, 1, 1);
        this._dummy.updateMatrix();
        studs.setMatrixAt(si++, this._dummy.matrix);
      }
    }
    studs.instanceMatrix.needsUpdate = true;
    lid.add(studs);
    g.add(lid);

    const sign = this._makeSignSprite('CAJA DE PIEZAS', 'Venta rápida', '#1B5FD1', '#FFFFFF');
    sign.position.set(0, 1.62, 0.18);
    sign.rotation.y = Math.PI;
    g.add(sign);

    this.roomGroup.add(g);
    this._addCollider(x, z, 1.48, 1.1, 'box');
    this.stations.box = new THREE.Vector3(x, 0.65, z);
  }

  _buildZone1AssemblyTable(x, z) {
    this._addContactShadow(x, z, 2.25, 1.45);
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    const M = this.mats;
    const P = TOY_PALETTE;
    const RB = roundedBoxGeometry;

    const oak = M.wood(P.woodHoney, 0.5);
    const darkOak = M.wood(P.woodDark, 0.58);
    const graphite = M.paintedMetal(P.graphite, 0.36);
    const brass = M.paintedMetal(P.brass, 0.3);

    for (const sx of [-0.88, 0.88]) {
      for (const sz of [-0.52, 0.52]) {
        this._addPart(RB(0.11, 0.84, 0.11, 0.02), darkOak, sx, 0.42, sz, 0, 0, 0, g);
      }
      this._addPart(RB(0.08, 0.08, 1.04, 0.015), darkOak, sx, 0.2, 0, 0, 0, 0, g);
    }
    this._addPart(RB(1.74, 0.045, 0.94, 0.015), oak, 0, 0.22, 0, 0, 0, 0, g);

    this._addPart(RB(0.46, 0.22, 0.38, 0.025), M.toolPlastic(P.red, 0.28), -0.52, 0.35, -0.1, 0, 0.08, 0, g);
    this._addPart(RB(0.46, 0.22, 0.38, 0.025), M.toolPlastic(P.yellow, 0.28), 0.02, 0.35, 0.08, 0, -0.05, 0, g);

    this._addPart(RB(0.48, 0.56, 0.96, 0.025), oak, 0.62, 0.54, 0, 0, 0, 0, g);
    for (const dy of [0.36, 0.54, 0.72]) {
      this._addPart(RB(0.42, 0.14, 0.03, 0.01), M.wood(P.woodLight, 0.52), 0.62, dy, -0.49, 0, 0, 0, g, false);
      this._addPart(RB(0.14, 0.025, 0.04, 0.008), brass, 0.62, dy, -0.515, 0, 0, 0, g, false);
    }

    this._addPart(RB(2.04, 0.1, 1.28, 0.03), oak, 0, 0.86, 0, 0, 0, 0, g);
    this._addPart(RB(1.38, 0.03, 0.96, 0.012), M.cuttingMat(), -0.14, 0.92, 0, 0, 0, 0, g);

    this._addPart(RB(0.24, 0.07, 0.18, 0.015), M.toolPlastic(P.blue, 0.28), 0.74, 0.94, 0.34, 0, 0.1, 0, g);
    this._addPart(RB(0.24, 0.07, 0.18, 0.015), M.toolPlastic(P.yellow, 0.28), 0.74, 0.94, 0.12, 0, -0.06, 0, g);
    this._addPart(new THREE.CylinderGeometry(0.035, 0.035, 0.42, 10), M.fabric(0xe8f4ff, 0.8), 0.74, 0.945, -0.28, Math.PI / 2, 0, 0.22, g, false);

    this._addPart(new THREE.CylinderGeometry(0.11, 0.12, 0.04, 14), graphite, -0.84, 0.92, 0.46, 0, 0, 0, g);
    this._addPart(new THREE.CylinderGeometry(0.018, 0.018, 0.52, 8), graphite, -0.84, 1.16, 0.44, 0.22, 0, -0.16, g);
    this._addPart(new THREE.ConeGeometry(0.13, 0.18, 16), M.toolPlastic(P.red, 0.24), -0.7, 1.44, 0.32, 0.52, 0, -0.5, g);
    this._addPart(new THREE.SphereGeometry(0.05, 10, 8), M.emissive(0xfff5d6, 1.15, 0xffe08a), -0.66, 1.39, 0.29, 0, 0, 0, g, false);

    for (const sx of [-0.74, 0.74]) {
      this._addPart(RB(0.055, 1.05, 0.055, 0.012), darkOak, sx, 1.42, 0.56, 0, 0, 0, g);
    }
    this._addPart(RB(1.56, 0.5, 0.06, 0.02), darkOak, 0, 1.9, 0.56, 0, 0, 0, g);
    const sign = this._makeSignSprite('MESA DE MONTAJE', 'Figuras 3D bloque a bloque', '#1F8A4C', '#FFFFFF');
    sign.position.set(0, 1.9, 0.525);
    sign.rotation.y = Math.PI;
    g.add(sign);

    this.roomGroup.add(g);
    this._addCollider(x, z, 2.02, 1.28, 'table');
    this.stations.table = new THREE.Vector3(x, 0.95, z);
    this.figureGroup.position.set(x - 0.14, 0.94, z);
  }

  _buildZone1ShopCounter(x, z) {
    this._addContactShadow(x, z, 1.45, 2.55);
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = Math.PI / 2;

    const M = this.mats;
    const P = TOY_PALETTE;
    const RB = roundedBoxGeometry;

    const red = M.toolPlastic(P.red, 0.28);
    const wood = M.wood(P.woodHoney, 0.5);
    const darkWood = M.wood(P.woodDark, 0.58);
    const cream = M.wood(P.warmWhite, 0.55);
    const graphite = M.paintedMetal(P.graphite, 0.36);
    const brass = M.paintedMetal(P.brass, 0.3);
    const glass = M.glass(0xdceefa, 0.32);

    this._addPart(RB(2.14, 0.12, 0.9, 0.02), darkWood, 0, 0.06, 0, 0, 0, 0, g);
    this._addPart(RB(2.16, 0.82, 0.92, 0.03), red, 0, 0.53, 0, 0, 0, 0, g);
    this._addPart(RB(2.3, 0.1, 1.06, 0.03), wood, 0, 0.98, 0, 0, 0, 0, g);

    for (const px of [-0.66, 0, 0.66]) {
      this._addPart(RB(0.56, 0.62, 0.035, 0.015), cream, px, 0.53, 0.465, 0, 0, 0, g);
      this._addPart(RB(0.44, 0.5, 0.02, 0.01), red, px, 0.53, 0.48, 0, 0, 0, g);
    }

    const trimStuds = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.032, 0.032, 0.025, 10), M.toolPlastic(P.yellow, 0.24), 11);
    for (let i = 0; i < 11; i++) {
      this._dummy.position.set(-0.95 + i * 0.19, 0.9, 0.475);
      this._dummy.rotation.set(Math.PI / 2, 0, 0);
      this._dummy.scale.set(1, 1, 1);
      this._dummy.updateMatrix();
      trimStuds.setMatrixAt(i, this._dummy.matrix);
    }
    trimStuds.instanceMatrix.needsUpdate = true;
    g.add(trimStuds);

    for (const sx of [-1.02, 1.02]) {
      this._addPart(RB(0.075, 1.48, 0.075, 0.018), darkWood, sx, 1.72, -0.34, 0, 0, 0, g);
      this._addPart(RB(0.065, 1.24, 0.065, 0.016), darkWood, sx, 1.6, 0.4, 0, 0, 0, g);
    }
    this._addPart(new THREE.BoxGeometry(2.38, 0.06, 1.12), M.awning(), 0, 2.34, 0.06, 0.26, 0, 0, g);
    this._addPart(new THREE.BoxGeometry(2.38, 0.2, 0.045), M.awning(), 0, 2.13, 0.6, 0, 0, 0, g);

    const bulbs = new THREE.InstancedMesh(new THREE.SphereGeometry(0.042, 8, 6), M.emissive(0xfff1c4, 1.25, 0xffd166), 7);
    for (let i = 0; i < 7; i++) {
      this._dummy.position.set(-0.9 + i * 0.3, 2.02, 0.52);
      this._dummy.rotation.set(0, 0, 0);
      this._dummy.scale.set(1, 1, 1);
      this._dummy.updateMatrix();
      bulbs.setMatrixAt(i, this._dummy.matrix);
    }
    bulbs.instanceMatrix.needsUpdate = true;
    g.add(bulbs);

    this._addPart(RB(0.46, 0.13, 0.38, 0.025), graphite, -0.56, 1.09, -0.04, 0, 0.14, 0, g);
    this._addPart(RB(0.38, 0.16, 0.24, 0.02), M.toolPlastic(0x475569, 0.32), -0.56, 1.22, -0.09, 0.22, 0.14, 0, g);
    this._addPart(RB(0.32, 0.2, 0.04, 0.012), graphite, -0.56, 1.38, -0.15, -0.14, 0.14, 0, g);
    this._addPart(new THREE.PlaneGeometry(0.26, 0.15), M.emissive(0x34d399, 0.85, 0x10b981), -0.556, 1.38, -0.125, -0.14, 0.14, 0, g, false);
    this._addPart(new THREE.CylinderGeometry(0.032, 0.032, 0.09, 10), M.fabric(P.warmWhite, 0.85), -0.78, 1.2, -0.12, 0, 0, Math.PI / 2, g, false);

    this._addPart(RB(0.84, 0.04, 0.48, 0.012), darkWood, 0.44, 1.05, 0.02, 0, 0, 0, g);
    this._addPart(new THREE.BoxGeometry(0.8, 0.38, 0.44), glass, 0.44, 1.25, 0.02, 0, 0, 0, g, false);
    for (const vx of [0.04, 0.84]) {
      for (const vz of [-0.2, 0.24]) {
        this._addPart(new THREE.BoxGeometry(0.025, 0.4, 0.025), brass, vx, 1.25, vz, 0, 0, 0, g, false);
      }
    }
    this._addPart(RB(0.84, 0.03, 0.48, 0.01), darkWood, 0.44, 1.45, 0.02, 0, 0, 0, g);
    this._addPart(RB(0.18, 0.16, 0.18, 0.02), M.toolPlastic(P.yellow, 0.22), 0.26, 1.15, 0.02, 0, 0.35, 0, g, false);
    this._addPart(RB(0.12, 0.1, 0.12, 0.015), M.toolPlastic(P.red, 0.22), 0.26, 1.27, 0.02, 0, 0.35, 0, g, false);
    this._addPart(RB(0.22, 0.14, 0.16, 0.02), M.toolPlastic(P.blue, 0.22), 0.62, 1.14, 0.04, 0, -0.35, 0, g, false);
    this._addPart(RB(0.14, 0.12, 0.12, 0.015), M.toolPlastic(P.green, 0.22), 0.62, 1.26, 0.04, 0, -0.35, 0, g, false);

    this._addPart(RB(1.56, 0.5, 0.08, 0.02), darkWood, 0, 2.72, 0.22, 0, 0, 0, g);
    const sign = this._makeSignSprite('TIENDA TALLER', 'Catálogo completo', '#F5C400', '#1E2229');
    sign.position.set(0, 2.72, 0.265);
    g.add(sign);

    this.roomGroup.add(g);
    this._addCollider(x, z, 1.12, 2.3, 'shop');
    this.stations.shop = new THREE.Vector3(x + 0.4, 0.95, z);
  }

  _buildZone1Window(x, y, z, w, h, ry) {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.rotation.y = ry;
    const M = this.mats;
    const P = TOY_PALETTE;
    const RB = roundedBoxGeometry;

    const frame = M.wood(P.warmWhite, 0.48);
    const sillWood = M.wood(P.woodHoney, 0.5);
    const brass = M.paintedMetal(P.brass, 0.3);
    const curtainMat = M.fabric(P.terracotta, 0.9);
    const tieMat = M.fabric(P.yellow, 0.85);

    this._addPart(new THREE.PlaneGeometry(w, h), M.windowSky(), 0, 0, 0.025, 0, 0, 0, g, false);

    this._addPart(RB(w + 0.28, 0.14, 0.16, 0.025), frame, 0, h / 2 + 0.06, 0.06, 0, 0, 0, g);
    this._addPart(RB(w + 0.38, 0.08, 0.22, 0.02), sillWood, 0, h / 2 + 0.15, 0.08, 0, 0, 0, g);
    this._addPart(RB(w + 0.36, 0.11, 0.28, 0.025), sillWood, 0, -h / 2 - 0.05, 0.12, 0, 0, 0, g);
    this._addPart(RB(0.13, h + 0.16, 0.15, 0.02), frame, -w / 2 - 0.06, 0, 0.06, 0, 0, 0, g);
    this._addPart(RB(0.13, h + 0.16, 0.15, 0.02), frame, w / 2 + 0.06, 0, 0.06, 0, 0, 0, g);
    this._addPart(RB(0.075, h, 0.1, 0.015), frame, 0, 0, 0.06, 0, 0, 0, g, false);
    this._addPart(RB(w, 0.075, 0.1, 0.015), frame, 0, 0.08, 0.06, 0, 0, 0, g, false);

    const rodY = h / 2 + 0.28;
    this._addPart(new THREE.CylinderGeometry(0.024, 0.024, w + 1.08, 10), brass, 0, rodY, 0.22, 0, 0, Math.PI / 2, g, false);
    for (const sx of [-1, 1]) {
      this._addPart(new THREE.SphereGeometry(0.055, 10, 8), brass, sx * (w / 2 + 0.56), rodY, 0.22, 0, 0, 0, g, false);
      for (let f = 0; f < 3; f++) {
        const fx = sx * (w / 2 + 0.12 + f * 0.13);
        this._addPart(new THREE.CylinderGeometry(0.075, 0.095, h + 0.72, 10), curtainMat, fx, -0.06, 0.21 + (f % 2) * 0.03, 0, 0, 0, g);
      }
      this._addPart(RB(0.42, 0.07, 0.18, 0.02), tieMat, sx * (w / 2 + 0.24), -0.32, 0.22, 0, 0, 0, g, false);
    }

    this._addPart(new THREE.CylinderGeometry(0.09, 0.065, 0.14, 10), M.toolPlastic(0xc85d34, 0.65), -0.55, -h / 2 + 0.07, 0.17, 0, 0, 0, g, false);
    this._addPart(new THREE.SphereGeometry(0.11, 10, 8), M.plastic(P.green, 0.65), -0.55, -h / 2 + 0.2, 0.17, 0, 0, 0, g, false);
    this._addPart(RB(0.14, 0.09, 0.12, 0.02), M.toolPlastic(P.yellow, 0.25), 0.58, -h / 2 + 0.05, 0.17, 0, -0.3, 0, g, false);

    this.roomGroup.add(g);
  }

  _buildZone1Poster(x, y, z, w, h, ry, variant) {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.rotation.y = ry;
    const M = this.mats;
    const P = TOY_PALETTE;
    const RB = roundedBoxGeometry;
    const wood = M.wood(P.woodDark, 0.54);
    const matBoard = M.fabric(P.warmWhite, 0.85);

    this._addPart(RB(w + 0.16, h + 0.16, 0.055, 0.015), wood, 0, 0, 0.025, 0, 0, 0, g);
    this._addPart(new THREE.PlaneGeometry(w + 0.06, h + 0.06), matBoard, 0, 0, 0.056, 0, 0, 0, g, false);
    this._addPart(new THREE.PlaneGeometry(w - 0.04, h - 0.04), M.poster(variant), 0, 0, 0.061, 0, 0, 0, g, false);
    this.roomGroup.add(g);
  }

  _mountZone1BedGLB(anchor, fallbackGroup) {
    const token = this._roomLoadToken;
    const url = new URL('../assets/models/cama_z1.glb?v=20261220e', import.meta.url).href;
    const t0 = performance.now();

    const applyScene = (template, loadMs) => {
      if (token !== this._roomLoadToken || !anchor.parent) return;
      const model = template.clone(true);
      let triangles = 0;
      let meshes = 0;
      const matSet = new Set();
      model.traverse((obj) => {
        if (obj.isMesh) {
          meshes++;
          obj.userData.sharedAsset = true;
          obj.castShadow = !this.isMobile;
          obj.receiveShadow = true;
          if (obj.geometry) {
            const idx = obj.geometry.index;
            triangles += idx ? idx.count / 3 : obj.geometry.attributes.position.count / 3;
          }
          const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
          for (const m of mats) {
            if (!m) continue;
            matSet.add(m.name || m.uuid);
            m.envMapIntensity = this.isMobile ? 0.5 : 0.78;
          }
        }
      });
      if (fallbackGroup && fallbackGroup.parent) {
        fallbackGroup.parent.remove(fallbackGroup);
      }
      anchor.add(model);
      this._bedGlbStats = {
        url: 'assets/models/cama_z1.glb',
        loadMs: Math.round(loadMs),
        meshes,
        materials: matSet.size,
        triangles: Math.round(triangles),
      };
    };

    const cached = this._glbCache.get(url);
    if (cached) {
      applyScene(cached, 0);
      return;
    }

    this.gltfLoader.load(
      url,
      (gltf) => {
        this._glbCache.set(url, gltf.scene);
        applyScene(gltf.scene, performance.now() - t0);
      },
      undefined,
      (err) => {
        if (typeof console !== 'undefined') {
          console.warn('[CleanPieces] No se pudo cargar cama_z1.glb, usando respaldo procedural:', err);
        }
      }
    );
  }

  _buildZone1Furniture(roomData) {
    const hw = roomData.width / 2;
    const hd = roomData.depth / 2;
    const H = roomData.height;
    const M = this.mats;
    const RB = roundedBoxGeometry;
    const P = TOY_PALETTE;

    const woodHoney = M.wood(P.woodHoney, 0.52);
    const woodBed = M.wood(P.woodMid, 0.55);
    const woodLight = M.wood(P.woodLight, 0.5);
    const woodDark = M.wood(P.woodDark, 0.6);
    const brass = M.paintedMetal(P.brass, 0.28);
    const graphite = M.paintedMetal(P.graphite, 0.36);

    // 1. TECHO CON VIGAS DE MADERA VISTAS + LÁMPARA DE DISEÑO TOY FACTORY
    for (const bz of [-4.6, -2.3, 0, 2.3, 4.6]) {
      this._addPart(RB(roomData.width - 0.12, 0.22, 0.24, 0.025), woodBed, 0, H - 0.11, bz, 0, 0, 0, this.roomGroup, false);
    }
    const lampY = H - 0.62;
    this._addPart(new THREE.CylinderGeometry(0.11, 0.11, 0.05, 14), brass, 0, H - 0.025, -0.5, 0, 0, 0, this.roomGroup, false);
    this._addPart(new THREE.CylinderGeometry(0.016, 0.016, 0.55, 8), M.rubber(0x1c1f26), 0, H - 0.3, -0.5, 0, 0, 0, this.roomGroup, false);
    this._addPart(new THREE.CylinderGeometry(0.24, 0.52, 0.28, 22, 1, true), M.toolPlastic(P.tealDeep, 0.35, THREE.DoubleSide), 0, lampY, -0.5, 0, 0, 0, this.roomGroup, false);
    this._addPart(new THREE.TorusGeometry(0.51, 0.022, 8, 24), brass, 0, lampY - 0.14, -0.5, Math.PI / 2, 0, 0, this.roomGroup, false);
    this._addPart(new THREE.SphereGeometry(0.14, 14, 12), M.emissive(0xfff4d4, 1.35, 0xffd984), 0, lampY - 0.1, -0.5, 0, 0, 0, this.roomGroup, false);

    // 2. VENTANA ARQUITECTÓNICA + HACES VOLUMÉTRICOS DE LUZ NATURAL
    this._buildZone1Window(-hw, 2.1, -2.5, 2.3, 1.55, Math.PI / 2);

    const patch = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 2.9), M.windowLightPatch(this.isMobile ? 0.2 : 0.26));
    patch.rotation.x = -Math.PI / 2;
    patch.position.set(-hw + 2.7, 0.016, -2.2);
    this.roomGroup.add(patch);

    if (!this.isMobile) {
      const beamMat = M.sunbeam(0.12);
      const beam1 = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 3.8), beamMat);
      beam1.position.set(-hw + 1.5, 1.35, -2.45);
      beam1.rotation.set(0, Math.PI / 2, -0.62);
      this.roomGroup.add(beam1);

      const beam2 = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 3.6), beamMat);
      beam2.position.set(-hw + 1.5, 1.35, -2.45);
      beam2.rotation.set(0.58, 0.25, -0.55);
      this.roomGroup.add(beam2);
    }

    // 3. PORTAL ARQUITECTÓNICO PARA LA PUERTA DE SALIDA (pared -hd)
    const doorPortalG = new THREE.Group();
    doorPortalG.position.set(0, 0, -hd + 0.05);
    this._addPart(RB(0.16, 2.52, 0.14, 0.02), woodHoney, -0.92, 1.26, 0, 0, 0, 0, doorPortalG);
    this._addPart(RB(0.16, 2.52, 0.14, 0.02), woodHoney, 0.92, 1.26, 0, 0, 0, 0, doorPortalG);
    this._addPart(RB(2.12, 0.18, 0.18, 0.025), woodDark, 0, 2.54, 0.02, 0, 0, 0, doorPortalG);
    this.roomGroup.add(doorPortalG);

    // 4. PÓSTERS ESTILIZADOS + RELOJ DE PARED + GUIRNALDA DE BANDERINES
    this._buildZone1Poster(hw, 2.25, -2.55, 1.05, 1.25, -Math.PI / 2, 'rocket');
    this._buildZone1Poster(hw, 2.25, -0.85, 1.05, 1.25, -Math.PI / 2, 'bauhaus');
    this._buildZone1Poster(-hw + 2.4, 2.3, -hd, 1.15, 0.9, 0, 'castle');

    const clk = new THREE.Group();
    clk.position.set(hw - 0.04, 2.55, 2.35);
    clk.rotation.y = -Math.PI / 2;
    this._addPart(new THREE.CylinderGeometry(0.32, 0.32, 0.06, 20), woodDark, 0, 0, 0, Math.PI / 2, 0, 0, clk, false);
    this._addPart(new THREE.CircleGeometry(0.27, 20), M.clockFace(), 0, 0, 0.035, 0, 0, 0, clk, false);
    this.roomGroup.add(clk);

    const flagGeo = new THREE.ConeGeometry(0.13, 0.24, 3);
    const flags = new THREE.InstancedMesh(flagGeo, this._mat(0xffffff, 0.72), 11);
    const flagColors = [P.red, P.yellow, P.blue, P.green, P.terracotta];
    for (let i = 0; i < 11; i++) {
      const t = i / 10;
      const fx = -hw + 0.35 + t * 4.4;
      const fz = -hd + 3.6 - t * 3.1;
      const sag = Math.sin(t * Math.PI) * 0.42;
      this._dummy.position.set(fx, H - 0.55 - sag, fz);
      this._dummy.rotation.set(Math.PI, Math.PI * 0.25, 0);
      this._dummy.scale.set(1, 1, 0.25);
      this._dummy.updateMatrix();
      flags.setMatrixAt(i, this._dummy.matrix);
      this._col.setHex(flagColors[i % flagColors.length]);
      flags.setColorAt(i, this._col);
    }
    flags.instanceMatrix.needsUpdate = true;
    if (flags.instanceColor) flags.instanceColor.needsUpdate = true;
    this.roomGroup.add(flags);

    // 5. CAMA ZONA 01 — Modelo 3D profesional creado en Blender (.glb) con fallback no bloqueante
    const bx = -hw + 1.45;
    const bz = -hd + 2.1;
    this._addContactShadow(bx, bz, 2.45, 3.35);
    const bedAnchor = new THREE.Group();
    bedAnchor.position.set(bx, 0, bz);
    this.roomGroup.add(bedAnchor);

    // Copia funcional de respaldo (se sustituye en cuanto carga cama_z1.glb sin bloquear la partida)
    const fallbackBed = new THREE.Group();
    this._addPart(RB(2.16, 0.32, 3.06, 0.04), woodBed, 0, 0.34, 0, 0, 0, 0, fallbackBed);
    this._addPart(RB(2.24, 1.12, 0.13, 0.04), woodBed, 0, 0.84, -1.52, 0, 0, 0, fallbackBed);
    this._addPart(RB(2.04, 0.3, 2.86, 0.1), M.fabric(P.warmWhite, 0.88), 0, 0.62, 0, 0, 0, 0, fallbackBed);
    this._addPart(RB(2.14, 0.26, 2.08, 0.09), M.quilt(P.blue), 0, 0.76, 0.38, 0, 0, 0, fallbackBed);
    bedAnchor.add(fallbackBed);
    this._mountZone1BedGLB(bedAnchor, fallbackBed);
    this._addCollider(bx, bz, 2.25, 3.16);

    // 6. MESILLA DE NOCHE + LÁMPARA SETA DE DISEÑO
    const nx = bx + 1.5;
    const nz = bz - 1.12;
    this._addContactShadow(nx, nz, 0.78, 0.72);
    for (const lx of [-0.25, 0.25]) {
      for (const lz of [-0.21, 0.21]) {
        this._addPart(new THREE.CylinderGeometry(0.032, 0.02, 0.16, 8), woodDark, nx + lx, 0.08, nz + lz);
      }
    }
    this._addPart(RB(0.64, 0.46, 0.56, 0.035), woodHoney, nx, 0.38, nz);
    this._addPart(RB(0.54, 0.2, 0.025, 0.012), woodLight, nx, 0.48, nz + 0.285, 0, 0, 0, this.roomGroup, false);
    this._addPart(RB(0.16, 0.025, 0.03, 0.008), brass, nx, 0.48, nz + 0.305, 0, 0, 0, this.roomGroup, false);
    this._addPart(RB(0.52, 0.15, 0.02, 0.008), woodDark, nx, 0.26, nz + 0.28, 0, 0, 0, this.roomGroup, false);
    this._addPart(new THREE.CylinderGeometry(0.085, 0.11, 0.14, 14), brass, nx, 0.68, nz);
    this._addPart(new THREE.SphereGeometry(0.2, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.56), M.toolPlastic(P.warmWhite, 0.35), nx, 0.77, nz);
    this._addPart(new THREE.SphereGeometry(0.08, 10, 8), M.emissive(0xfff1c4, 1.25, 0xffd166), nx, 0.78, nz, 0, 0, 0, this.roomGroup, false);
    this._addCollider(nx, nz, 0.68, 0.62);

    // 7. ESCRITORIO CREATIVO + TABLERO PERFORADO + MONITOR BLUEPRINT
    const dx = hw - 0.85;
    const dz = -hd + 2.2;
    this._addContactShadow(dx, dz, 1.38, 2.26);
    this._addPart(RB(1.14, 0.08, 2.04, 0.028), woodHoney, dx, 0.79, dz);
    this._addPart(RB(1.02, 0.72, 0.54, 0.025), woodBed, dx, 0.39, dz + 0.72);
    for (const dy of [0.19, 0.4, 0.61]) {
      this._addPart(RB(0.025, 0.17, 0.44, 0.01), woodLight, dx - 0.515, dy, dz + 0.72, 0, 0, 0, this.roomGroup, false);
      this._addPart(RB(0.03, 0.025, 0.14, 0.008), brass, dx - 0.535, dy, dz + 0.72, 0, 0, 0, this.roomGroup, false);
    }
    for (const lx of [-0.46, 0.46]) {
      this._addPart(RB(0.075, 0.76, 0.075, 0.018), graphite, dx + lx, 0.38, dz - 0.9);
    }
    this._addPart(RB(0.92, 0.06, 0.06, 0.015), graphite, dx, 0.24, dz - 0.9);

    this._addPart(RB(0.24, 0.025, 0.36, 0.012), M.industrialMetal(P.steel, 0.28), dx + 0.24, 0.84, dz - 0.15);
    this._addPart(RB(0.045, 0.26, 0.06, 0.01), M.industrialMetal(P.steel, 0.28), dx + 0.3, 0.98, dz - 0.15);
    this._addPart(RB(0.055, 0.5, 0.84, 0.022), M.toolPlastic(0x1b2029, 0.28), dx + 0.26, 1.24, dz - 0.15);
    this._addPart(new THREE.PlaneGeometry(0.76, 0.43), M.monitorScreen(), dx + 0.228, 1.24, dz - 0.15, 0, -Math.PI / 2, 0, this.roomGroup, false);

    this._addPart(RB(0.36, 0.01, 0.78, 0.005), M.fabric(P.tealDeep, 0.92), dx - 0.12, 0.835, dz - 0.05, 0, 0, 0, this.roomGroup, false);
    this._addPart(RB(0.16, 0.028, 0.44, 0.01), M.toolPlastic(0x282e38, 0.35), dx - 0.12, 0.85, dz - 0.16);
    this._addPart(RB(0.065, 0.032, 0.1, 0.016), M.toolPlastic(P.warmWhite, 0.3), dx - 0.12, 0.852, dz + 0.2);
    this._addPart(new THREE.CylinderGeometry(0.075, 0.085, 0.03, 12), M.toolPlastic(P.yellow, 0.24), dx + 0.18, 0.845, dz - 0.76);
    this._addPart(new THREE.CylinderGeometry(0.015, 0.015, 0.42, 8), graphite, dx + 0.18, 1.04, dz - 0.76, 0.15, 0, 0.22);
    this._addPart(new THREE.ConeGeometry(0.095, 0.13, 14), M.toolPlastic(P.yellow, 0.24), dx + 0.08, 1.24, dz - 0.72, 0.35, 0, 0.55);
    this._addPart(new THREE.CylinderGeometry(0.045, 0.04, 0.11, 10), M.toolPlastic(P.terracotta, 0.32), dx + 0.15, 0.885, dz + 0.56);
    this._addPart(RB(0.12, 0.07, 0.12, 0.014), M.toolPlastic(P.blue, 0.24), dx - 0.22, 0.865, dz + 0.64, 0, 0.25, 0);
    this._addPart(RB(0.09, 0.07, 0.09, 0.012), M.toolPlastic(P.red, 0.24), dx - 0.22, 0.93, dz + 0.64, 0, 0.55, 0);

    this._addPart(RB(0.04, 0.78, 1.35, 0.015), woodLight, hw - 0.03, 1.72, dz - 0.15, 0, 0, 0, this.roomGroup, false);
    this._addPart(RB(0.18, 0.035, 0.52, 0.01), woodHoney, hw - 0.11, 1.9, dz + 0.18, 0, 0, 0, this.roomGroup, false);
    this._addPart(RB(0.12, 0.12, 0.12, 0.018), M.toolPlastic(P.yellow, 0.25), hw - 0.11, 1.98, dz + 0.1, 0, 0.3, 0, this.roomGroup, false);
    this._addPart(RB(0.1, 0.16, 0.1, 0.015), M.toolPlastic(P.green, 0.25), hw - 0.11, 2.0, dz + 0.3, 0, -0.2, 0, this.roomGroup, false);
    this._addPart(new THREE.PlaneGeometry(0.14, 0.14), M.fabric(P.yellow, 0.85), hw - 0.055, 1.66, dz - 0.56, 0, -Math.PI / 2, 0.08, this.roomGroup, false);
    this._addPart(new THREE.PlaneGeometry(0.14, 0.14), M.fabric(0xffa69e, 0.85), hw - 0.055, 1.84, dz - 0.44, 0, -Math.PI / 2, -0.06, this.roomGroup, false);
    this._addCollider(dx, dz, 1.2, 2.08);

    // 8. SILLA ERGONÓMICA ESTILIZADA CON REPOSABRAZOS
    const cx = dx - 0.95;
    const cz = dz - 0.15;
    this._addContactShadow(cx, cz, 0.74, 0.74);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      this._addPart(RB(0.3, 0.038, 0.055, 0.012), graphite, cx + Math.cos(a) * 0.15, 0.09, cz + Math.sin(a) * 0.15, 0, -a, 0);
      this._addPart(new THREE.SphereGeometry(0.032, 8, 6), M.rubber(), cx + Math.cos(a) * 0.28, 0.038, cz + Math.sin(a) * 0.28, 0, 0, 0, this.roomGroup, false);
    }
    this._addPart(new THREE.CylinderGeometry(0.042, 0.052, 0.38, 12), M.industrialMetal(P.steel, 0.25), cx, 0.28, cz);
    this._addPart(RB(0.54, 0.11, 0.54, 0.045), M.fabric(P.red, 0.82), cx, 0.5, cz);
    this._addPart(RB(0.1, 0.54, 0.48, 0.045), M.fabric(P.red, 0.82), cx - 0.25, 0.82, cz, 0, 0, -0.1);
    this._addPart(RB(0.05, 0.28, 0.38, 0.02), M.fabric(P.warmWhite, 0.88), cx - 0.21, 0.82, cz, 0, 0, -0.1, this.roomGroup, false);
    for (const szArm of [-0.27, 0.27]) {
      this._addPart(RB(0.36, 0.045, 0.06, 0.018), graphite, cx - 0.04, 0.7, cz + szArm);
      this._addPart(RB(0.045, 0.18, 0.045, 0.012), graphite, cx - 0.08, 0.6, cz + szArm);
    }
    this._addCollider(cx, cz, 0.62, 0.62);

    // 9. ESTANTERÍA / MUEBLE EXPOSITOR MODULAR
    const sx = hw - 0.48;
    const sz = 0.7;
    this._addContactShadow(sx, sz, 0.92, 2.15);
    for (const lsz of [-0.82, 0.82]) {
      for (const lsx of [-0.24, 0.24]) {
        this._addPart(new THREE.CylinderGeometry(0.035, 0.024, 0.12, 8), woodDark, sx + lsx, 0.06, sz + lsz);
      }
    }
    this._addPart(RB(0.66, 0.56, 1.92, 0.028), woodHoney, sx, 0.4, sz);
    for (const dzz of [-0.46, 0.46]) {
      this._addPart(RB(0.03, 0.46, 0.84, 0.012), woodLight, sx - 0.335, 0.4, sz + dzz, 0, 0, 0, this.roomGroup, false);
      this._addPart(RB(0.03, 0.14, 0.028, 0.008), brass, sx - 0.355, 0.44, sz + dzz * 0.18, 0, 0, 0, this.roomGroup, false);
    }
    for (const sdz of [-1, 1]) this._addPart(RB(0.56, 1.66, 0.05, 0.015), woodBed, sx + 0.04, 1.5, sz + sdz * 0.91);
    this._addPart(RB(0.62, 0.06, 1.96, 0.02), woodDark, sx + 0.03, 2.34, sz);
    this._addPart(RB(0.03, 1.62, 1.82, 0.005), M.wallPaint(P.tealDeep, 2, 2), sx + 0.31, 1.5, sz, 0, 0, 0, this.roomGroup, false);
    for (const sy of [0.7, 1.12, 1.54, 1.96]) {
      this._addPart(RB(0.54, 0.04, 1.8, 0.012), woodLight, sx + 0.04, sy, sz);
    }
    const books = new THREE.InstancedMesh(RB(0.3, 0.27, 0.1, 0.012, 1), this._mat(0xffffff, 0.55), 18);
    let bi = 0;
    for (let shelf = 0; shelf < 3; shelf++) {
      const sy = 0.72 + shelf * 0.42;
      for (let b = 0; b < 6; b++) {
        const tilt = b === 5 ? 0.18 : 0;
        this._dummy.position.set(sx - 0.08, sy + 0.15, sz - 0.72 + b * 0.13 + (b === 5 ? 0.04 : 0));
        this._dummy.rotation.set(tilt, 0, 0);
        this._dummy.scale.set(1, 0.84 + (b % 3) * 0.16, 1);
        this._dummy.updateMatrix();
        books.setMatrixAt(bi, this._dummy.matrix);
        this._col.setHex(LEGO_PALETTE[(b + shelf * 2) % 5]);
        books.setColorAt(bi, this._col);
        bi++;
      }
    }
    books.instanceMatrix.needsUpdate = true;
    if (books.instanceColor) books.instanceColor.needsUpdate = true;
    books.castShadow = true;
    this.roomGroup.add(books);

    this._addPart(RB(0.36, 0.24, 0.44, 0.025), M.fabric(P.terracotta, 0.9), sx - 0.02, 0.85, sz + 0.56);
    this._addPart(RB(0.36, 0.24, 0.44, 0.025), M.fabric(P.yellow, 0.9), sx - 0.02, 1.27, sz + 0.56);
    this._addPart(new THREE.CylinderGeometry(0.055, 0.075, 0.22, 10), M.toolPlastic(P.warmWhite, 0.28), sx - 0.04, 1.67, sz + 0.55);
    this._addPart(new THREE.ConeGeometry(0.06, 0.1, 10), M.toolPlastic(P.red, 0.26), sx - 0.04, 1.83, sz + 0.55);
    this._addPart(new THREE.CylinderGeometry(0.08, 0.05, 0.14, 10), M.toolPlastic(P.yellow, 0.22), sx - 0.04, 2.05, sz - 0.48);
    this._addPart(new THREE.CylinderGeometry(0.11, 0.08, 0.18, 10), M.toolPlastic(0xc85d34, 0.65), sx - 0.02, 2.46, sz + 0.58);
    this._addPart(new THREE.SphereGeometry(0.16, 10, 8), M.plastic(P.green, 0.65), sx - 0.02, 2.62, sz + 0.58);
    this._addPart(RB(0.34, 0.22, 0.34, 0.025), M.toolPlastic(P.blue, 0.28), sx - 0.02, 2.48, sz - 0.52, 0, 0.25, 0);
    this._addCollider(sx, sz, 0.76, 1.92);

    // 10. ALFOMBRA DE JUEGOS ESTILIZADA CON TEXTURA PROCEDURAL
    const rug = new THREE.Mesh(new THREE.PlaneGeometry(4.8, 3.8), M.playRug());
    rug.rotation.x = -Math.PI / 2;
    rug.position.set(-0.1, 0.006, -0.3);
    rug.receiveShadow = true;
    this.roomGroup.add(rug);
  }

  _buildRoomArchitectureAndFurniture(roomData) {
    const hw = roomData.width / 2;
    const hd = roomData.depth / 2;
    const H = roomData.height;

    if (roomData.id === 'habitacion') {
      this._buildZone1Furniture(roomData);
    } else if (roomData.id === 'salon') {
      for (let z = -hd + 2.5; z < hd - 1.5; z += 3.6) {
        this._addPart(new THREE.BoxGeometry(roomData.width, 0.22, 0.24), this._mat(0x6e472b, 0.68), 0, H - 0.11, z, 0, 0, 0, this.roomGroup, false);
      }
      this._addWindow(-hw, 2.2, -3.2, 3.2, 1.85, Math.PI / 2, true);
      this._addFramedArt(hw, 2.45, -3.4, 1.4, 0.95, -Math.PI / 2, 0x2f6f5e);

      // Chimenea cálida
      const fx = -hw + 0.48;
      const fz = -hd + 2.3;
      this._addContactShadow(fx + 0.15, fz, 1.2, 2.4);
      this._addPart(new THREE.BoxGeometry(0.88, H, 2.2), this._mat(0xc9bfb0, 0.85), fx, H / 2, fz);
      this._addPart(new THREE.BoxGeometry(1.06, 0.14, 2.45), this._mat(0x6e472b, 0.52), fx + 0.08, 1.38, fz);
      this._addPart(new THREE.BoxGeometry(0.12, 0.86, 1.15), this._mat(0x1c1917, 0.9), fx + 0.42, 0.45, fz, 0, 0, 0, this.roomGroup, false);
      this._addPart(new THREE.BoxGeometry(0.22, 0.28, 0.65), this._mat(0xf97316, 0.3, 0, { emissive: 0xea580c, emissiveIntensity: 1.1 }), fx + 0.35, 0.22, fz, 0, 0, 0, this.roomGroup, false);
      this._addCollider(fx, fz, 1.0, 2.3);

      // Sofá de tela tejida
      const sx = -1.6;
      const sz = -1.5;
      this._addContactShadow(sx, sz, 4.1, 1.38);
      const fabric = new THREE.MeshStandardMaterial({ map: createGrainTexture(0x2f6f5e, 'fabric'), roughness: 0.9 });
      const cushion = new THREE.MeshStandardMaterial({ map: createGrainTexture(0x3a826f, 'fabric'), roughness: 0.9 });
      this._addPart(new THREE.BoxGeometry(3.8, 0.28, 1.12), fabric, sx, 0.24, sz);
      this._addPart(new THREE.BoxGeometry(3.8, 0.72, 0.24), fabric, sx, 0.72, sz - 0.46);
      this._addPart(new THREE.BoxGeometry(0.28, 0.56, 1.12), fabric, sx - 1.78, 0.48, sz);
      this._addPart(new THREE.BoxGeometry(0.28, 0.56, 1.12), fabric, sx + 1.78, 0.48, sz);
      for (const cx of [-1.05, 0, 1.05]) {
        this._addPart(new THREE.BoxGeometry(1.02, 0.18, 0.88), cushion, sx + cx, 0.46, sz + 0.08);
        this._addPart(new THREE.BoxGeometry(1.0, 0.48, 0.2), cushion, sx + cx, 0.78, sz - 0.26, -0.14, 0, 0);
      }
      this._addPart(new THREE.BoxGeometry(0.42, 0.38, 0.14), this._mat(0xeab308, 0.85), sx - 1.38, 0.68, sz - 0.02, -0.2, 0.45, 0.1);
      this._addPart(new THREE.BoxGeometry(0.42, 0.38, 0.14), this._mat(0xd92323, 0.85), sx + 1.38, 0.68, sz - 0.02, -0.2, -0.45, -0.1);
      this._addCollider(sx, sz, 3.95, 1.24);

      // Mesa de centro
      const tx = -1.6;
      const tz = 0.65;
      this._addContactShadow(tx, tz, 2.3, 1.2);
      const oak = this._mat(0x8d5b34, 0.5);
      this._addPart(new THREE.BoxGeometry(2.15, 0.07, 1.05), oak, tx, 0.44, tz);
      this._addPart(new THREE.BoxGeometry(1.85, 0.04, 0.8), oak, tx, 0.18, tz);
      for (const lx of [-0.96, 0.96]) {
        for (const lz of [-0.42, 0.42]) {
          this._addPart(new THREE.CylinderGeometry(0.035, 0.025, 0.42, 8), oak, tx + lx, 0.21, tz + lz);
        }
      }
      this._addCollider(tx, tz, 2.24, 1.14);

      // Mueble TV + pantalla reflectante
      const tvx = hw - 0.62;
      const tvz = -0.3;
      this._addContactShadow(tvx, tvz, 1.0, 4.0);
      this._addPart(new THREE.BoxGeometry(0.76, 0.56, 3.8), this._mat(0x5b3f2b, 0.52), tvx, 0.34, tvz);
      this._addPart(new THREE.BoxGeometry(0.28, 0.04, 0.72), this._mat(0x1e2229, 0.25, 0.7), tvx, 0.64, tvz);
      this._addPart(new THREE.BoxGeometry(0.08, 0.22, 0.16), this._mat(0x1e2229, 0.25, 0.7), tvx, 0.75, tvz);
      this._addPart(new THREE.BoxGeometry(0.07, 1.18, 2.16), this._mat(0x15181e, 0.15, 0.2), tvx, 1.4, tvz);
      this._addPart(new THREE.PlaneGeometry(2.04, 1.06), this._mat(0x1e3a5f, 0.12, 0.1, { emissive: 0x0f2544, emissiveIntensity: 0.45 }), tvx - 0.04, 1.4, tvz, 0, -Math.PI / 2, 0, this.roomGroup, false);
      for (const szOff of [-1.52, 1.52]) {
        this._addPart(new THREE.BoxGeometry(0.32, 0.62, 0.32), this._mat(0x252a33, 0.45), tvx, 0.93, tvz + szOff);
      }
      this._addCollider(tvx, tvz, 0.92, 3.92);

      this._addPottedPlant(hw - 1.1, -hd + 1.2);
      this._addPottedPlant(-hw + 1.2, hd - 4.3);
      const salonRug = new THREE.MeshStandardMaterial({ map: createGrainTexture(0xdfd1ba, 'fabric'), roughness: 0.95 });
      this._addPart(new THREE.PlaneGeometry(6.2, 4.4), salonRug, -1.3, 0.005, -0.35, -Math.PI / 2, 0, 0, this.roomGroup, false);
    } else if (roomData.id === 'jugueteria') {
      // Escaparates + paneles LED + banderines
      this._addWindow(hw, 2.25, -4.0, 4.4, 2.1, -Math.PI / 2, false);
      this._addWindow(hw, 2.25, 2.4, 4.4, 2.1, -Math.PI / 2, false);
      for (const lz of [-5, 0, 5]) {
        this._addPart(new THREE.BoxGeometry(3.2, 0.08, 0.65), this._mat(0xffffff, 0.2, 0, { emissive: 0xffffff, emissiveIntensity: 0.75 }), -4.5, H - 0.06, lz, 0, 0, 0, this.roomGroup, false);
        this._addPart(new THREE.BoxGeometry(3.2, 0.08, 0.65), this._mat(0xffffff, 0.2, 0, { emissive: 0xffffff, emissiveIntensity: 0.75 }), 4.5, H - 0.06, lz, 0, 0, 0, this.roomGroup, false);
      }
      const bannerCols = [0xd92323, 0x1b5fd1, 0xf5c400, 0x1f8a4c];
      for (let i = 0; i < 4; i++) {
        this._addPart(new THREE.BoxGeometry(1.4, 0.55, 0.06), this._mat(bannerCols[i], 0.35), -6 + i * 4, H - 0.75, -2.2, 0, 0, 0, this.roomGroup, false);
      }

      // Góndolas optimizadas: TODAS las cajas de sets en 1 ÚNICO InstancedMesh (de 120 draw calls a 1!)
      const steel = this._mat(0xf1f5f9, 0.35, 0.35);
      const trim = this._mat(0xd92323, 0.3);
      const boxInstances = new THREE.InstancedMesh(new THREE.BoxGeometry(0.36, 0.32, 0.62), this._mat(0xffffff, 0.26), 112);
      let bi = 0;

      for (const sx of [-4.8, 4.8]) {
        this._addContactShadow(sx, -1.6, 1.5, 7.5);
        this._addPart(new THREE.BoxGeometry(0.14, 2.4, 7.2), steel, sx, 1.2, -1.6);
        this._addPart(new THREE.BoxGeometry(1.18, 0.16, 7.25), trim, sx, 0.08, -1.6);
        this._addPart(new THREE.BoxGeometry(1.22, 0.24, 7.28), trim, sx, 2.38, -1.6);

        for (let tier = 0; tier < 4; tier++) {
          const ty = 0.46 + tier * 0.48;
          this._addPart(new THREE.BoxGeometry(1.12, 0.05, 7.16), steel, sx, ty, -1.6, 0, 0, 0, this.roomGroup, false);
          for (let b = 0; b < 7; b++) {
            const bz = -1.6 - 2.9 + b * 0.96;
            for (const side of [-0.3, 0.3]) {
              this._dummy.position.set(sx + side, ty + 0.18, bz);
              this._dummy.rotation.set(0, 0, 0);
              this._dummy.scale.set(1, 1, 1);
              this._dummy.updateMatrix();
              boxInstances.setMatrixAt(bi, this._dummy.matrix);
              this._col.setHex(LEGO_PALETTE[(b + tier + (side > 0 ? 3 : 0)) % LEGO_PALETTE.length]);
              boxInstances.setColorAt(bi, this._col);
              bi++;
            }
          }
        }
        this._addCollider(sx, -1.6, 1.32, 7.36);
      }
      boxInstances.instanceMatrix.needsUpdate = true;
      if (boxInstances.instanceColor) boxInstances.instanceColor.needsUpdate = true;
      this.roomGroup.add(boxInstances);

      // Vitrina central
      const vx = 0;
      const vz = -2.0;
      this._addContactShadow(vx, vz, 2.3, 2.3);
      this._addPart(new THREE.BoxGeometry(2.0, 0.92, 2.0), this._mat(0xd92323, 0.3), vx, 0.46, vz);
      this._addPart(new THREE.BoxGeometry(2.08, 0.08, 2.08), this._mat(0xf5c400, 0.25), vx, 0.94, vz);
      this._addPart(new THREE.BoxGeometry(1.86, 1.35, 1.86), this._mat(0xdceefa, 0.06, 0.15, { transparent: true, opacity: 0.28 }), vx, 1.65, vz, 0, 0, 0, this.roomGroup, false);
      this._addPart(new THREE.BoxGeometry(0.75, 0.35, 0.75), this._mat(0x1b5fd1, 0.22), vx, 1.15, vz, 0, 0.2, 0, this.roomGroup, false);
      this._addPart(new THREE.BoxGeometry(0.52, 0.42, 0.52), this._mat(0xf5c400, 0.22), vx, 1.54, vz, 0, 0.5, 0, this.roomGroup, false);
      this._addPart(new THREE.BoxGeometry(0.32, 0.32, 0.32), this._mat(0xd92323, 0.22), vx, 1.9, vz, 0, 0.1, 0, this.roomGroup, false);
      this._addCollider(vx, vz, 2.16, 2.16);
    } else if (roomData.id === 'fabrica') {
      // Fábrica de LEGO optimizada
      const steel = this._mat(0x475569, 0.4, 0.65);
      const yellow = this._mat(0xf5c400, 0.3, 0.18);
      const dark = this._mat(0x252a33, 0.4, 0.45);

      for (let z = -hd + 4; z < hd - 2; z += 5.2) {
        this._addPart(new THREE.BoxGeometry(roomData.width, 0.32, 0.28), steel, 0, H - 0.3, z, 0, 0, 0, this.roomGroup, false);
        for (const lx of [-7, 0, 7]) {
          this._addPart(new THREE.ConeGeometry(0.45, 0.34, 8), dark, lx, H - 0.65, z, 0, 0, 0, this.roomGroup, false);
          this._addPart(new THREE.CylinderGeometry(0.28, 0.28, 0.08, 8), this._mat(0xffffff, 0.2, 0, { emissive: 0xeaf4ff, emissiveIntensity: 0.9 }), lx, H - 0.82, z, 0, 0, 0, this.roomGroup, false);
        }
      }
      this._addPart(new THREE.BoxGeometry(roomData.width - 1, 0.42, 0.55), yellow, 0, H - 1.15, -3.5, 0, 0, 0, this.roomGroup, false);

      for (const sx of [-7.6, 7.6]) {
        const len = 11.4;
        const cz = -1.8;
        this._addContactShadow(sx, cz, 1.85, len + 0.5);
        this._addPart(new THREE.BoxGeometry(1.56, 0.16, len), steel, sx, 0.88, cz);
        this._addPart(new THREE.BoxGeometry(1.26, 0.06, len - 0.2), dark, sx, 0.98, cz);
        this._addPart(new THREE.BoxGeometry(0.08, 0.14, len), yellow, sx - 0.78, 1.0, cz);
        this._addPart(new THREE.BoxGeometry(0.08, 0.14, len), yellow, sx + 0.78, 1.0, cz);
        for (let lz = cz - 5.2; lz <= cz + 5.2; lz += 2.6) {
          this._addPart(new THREE.BoxGeometry(0.12, 0.84, 0.12), steel, sx - 0.65, 0.42, lz);
          this._addPart(new THREE.BoxGeometry(0.12, 0.84, 0.12), steel, sx + 0.65, 0.42, lz);
        }
        for (let k = 0; k < 4; k++) {
          this._addPart(new THREE.BoxGeometry(0.75, 0.28, 0.95), this._mat(LEGO_PALETTE[k % 4], 0.3), sx, 1.15, cz - 4.0 + k * 2.6, 0, 0, 0, this.roomGroup, false);
        }
        this._addCollider(sx, cz, 1.72, len + 0.2);

        for (const pz of [-8.6, 4.8]) {
          this._addPart(new THREE.BoxGeometry(0.74, H, 0.74), steel, sx, H / 2, pz);
          this._addPart(new THREE.BoxGeometry(0.84, 1.2, 0.84), yellow, sx, 0.6, pz);
          this._addCollider(sx, pz, 0.92, 0.92);
        }
      }

      const mx = 0;
      const mz = -6.8;
      this._addContactShadow(mx + 0.3, mz, 5.6, 2.7);
      this._addPart(new THREE.BoxGeometry(4.2, 0.5, 2.2), dark, mx, 0.25, mz);
      this._addPart(new THREE.BoxGeometry(3.6, 2.0, 1.8), this._mat(0xd92323, 0.34, 0.22), mx, 1.5, mz);
      this._addPart(new THREE.CylinderGeometry(0.16, 0.16, 2.1, 12), this._mat(0xcbd5e1, 0.18, 0.9), mx - 1.2, 2.75, mz);
      this._addPart(new THREE.CylinderGeometry(0.16, 0.16, 2.1, 12), this._mat(0xcbd5e1, 0.18, 0.9), mx + 1.2, 2.75, mz);
      this._addPart(new THREE.ConeGeometry(0.85, 1.1, 12), steel, mx, 3.2, mz, Math.PI, 0, 0);
      this._addPart(new THREE.BoxGeometry(0.95, 1.15, 0.55), steel, mx + 2.35, 0.58, mz + 0.4);
      this._addPart(new THREE.BoxGeometry(0.8, 0.28, 0.06), this._mat(0x22c55e, 0.2, 0, { emissive: 0x16a34a, emissiveIntensity: 0.65 }), mx + 2.35, 1.05, mz + 0.68, -0.3, 0, 0, this.roomGroup, false);
      this._addCollider(mx + 0.35, mz, 5.4, 2.45);

      const px = hw - 2.3;
      const pz = 2.6;
      this._addContactShadow(px, pz, 1.85, 1.65);
      this._addPart(new THREE.BoxGeometry(1.6, 0.16, 1.4), this._mat(0xb88b55, 0.78), px, 0.08, pz);
      this._addPart(new THREE.BoxGeometry(0.68, 0.62, 0.62), this._mat(0x1b5fd1, 0.32), px - 0.36, 0.47, pz - 0.32);
      this._addPart(new THREE.BoxGeometry(0.68, 0.62, 0.62), yellow, px + 0.36, 0.47, pz - 0.32);
      this._addPart(new THREE.BoxGeometry(0.68, 0.62, 0.62), this._mat(0xd92323, 0.32), px, 0.47, pz + 0.34);
      this._addPart(new THREE.BoxGeometry(0.68, 0.62, 0.62), this._mat(0x1f8a4c, 0.32), px - 0.15, 1.09, pz - 0.12);
      this._addCollider(px, pz, 1.72, 1.52);
    } else {
      buildNewZoneArchitecture(this, roomData);
    }
  }

  _spawnGoldenMinifig(roomData) {
    const hw = roomData.width / 2;
    const hd = roomData.depth / 2;
    const spots = {
      habitacion: new THREE.Vector3(hw - 1.5, 0.0, -hd + 0.9),
      salon: new THREE.Vector3(-hw + 1.8, 0.0, -hd + 0.9),
      jugueteria: new THREE.Vector3(-hw + 1.6, 0.0, -hd + 2.2),
      fabrica: new THREE.Vector3(hw - 2.1, 0.0, -hd + 2.4),
      almacen: new THREE.Vector3(-hw + 2.4, 0.0, -hd + 2.4),
      reciclaje: new THREE.Vector3(hw - 2.8, 0.0, -hd + 2.6),
      megafabrica: new THREE.Vector3(-hw + 3.2, 0.0, -hd + 3.0),
      ciudad: new THREE.Vector3(hw - 3.5, 0.0, -hd + 3.5),
    };
    const p = spots[roomData.id] || new THREE.Vector3(2, 0, -2);

    const g = new THREE.Group();
    const goldMat = new THREE.MeshStandardMaterial({
      color: 0xffd740,
      metalness: 0.96,
      roughness: 0.08,
      emissive: 0x7a5000,
      emissiveIntensity: 0.38,
      envMapIntensity: 1.4,
    });

    const legL = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.24, 0.12), goldMat);
    legL.position.set(-0.065, 0.12, 0);
    const legR = legL.clone();
    legR.position.x = 0.065;
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.26, 0.13), goldMat);
    torso.position.y = 0.37;
    const armL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.22, 0.09), goldMat);
    armL.position.set(-0.18, 0.36, 0);
    armL.rotation.z = 0.14;
    const armR = armL.clone();
    armR.position.x = 0.18;
    armR.rotation.z = -0.14;
    const head = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.095, 0.17, 14), goldMat);
    head.position.y = 0.59;
    const stud = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 0.05, 12), goldMat);
    stud.position.y = 0.7;

    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.24, 0.32, 24),
      new THREE.MeshBasicMaterial({ color: 0xffdf5e, side: THREE.DoubleSide, transparent: true, opacity: 0.78 })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.02;

    g.add(legL, legR, torso, armL, armR, head, stud, ring);
    g.position.copy(p);
    this.roomGroup.add(g);
    this.minifigGroup = g;
    this.stations.minifig = p.clone().add(new THREE.Vector3(0, 0.45, 0));
  }

  collectGoldenMinifig() {
    if (!this.minifigGroup) return;
    this.roomGroup.remove(this.minifigGroup);
    this.minifigGroup = null;
    this.minifigCollected = true;
    delete this.stations.minifig;
  }

  _isBlocked(x, z, pad = 0.18) {
    for (const c of this.colliders) {
      if (x >= c.minX - pad && x <= c.maxX + pad && z >= c.minZ - pad && z <= c.maxZ + pad) {
        return true;
      }
    }
    return false;
  }

  _gridKey(cx, cz) {
    return (cx + 500) * 1000 + (cz + 500);
  }

  // Generación rápida O(N) con densidad visual controlada (hasta 30.000 instancias representando hasta 1.000.000 de piezas lógicas)
  _spawnBricksChunked(roomData, initialCleanedLogical = 0, roomIndex = 0) {
    const logicalTotal = roomData.brickCount;
    const baseVisualCap = Math.min(logicalTotal, roomData.visualCap || logicalTotal);
    const visualTotal = Math.max(Math.min(logicalTotal, 500), Math.round(baseVisualCap * (this.visualDensityScale || 1.0)));
    const unitWeight = logicalTotal / visualTotal;
    this.unitWeight = unitWeight;

    const hw = roomData.width / 2 - 0.58;
    const hd = roomData.depth / 2 - 0.58;
    const step = 0.21;
    const layerHeight = 0.08;

    const mounds = [];
    const moundCount = Math.min(20, Math.max(6, Math.floor(visualTotal / 1500)));
    for (let i = 0; i < moundCount; i++) {
      mounds.push({
        x: (Math.random() * 2 - 1) * (hw - 1.4),
        z: (Math.random() * 2 - 1) * (hd - 1.8) - 0.4,
        r: 1.8 + Math.random() * 3.4,
      });
    }

    const slots = [];
    for (let gx = -hw + 0.1; gx <= hw - 0.1; gx += step) {
      for (let gz = -hd + 0.4; gz <= hd - 2.3; gz += step) {
        const jx = gx + (Math.random() - 0.5) * 0.022;
        const jz = gz + (Math.random() - 0.5) * 0.022;
        if (this._isBlocked(jx, jz, 0.17)) continue;

        let moundWeight = Math.random() * 0.35;
        for (let m = 0; m < mounds.length; m++) {
          const md = mounds[m];
          const d2 = (jx - md.x) ** 2 + (jz - md.z) ** 2;
          const r2 = md.r * md.r;
          if (d2 < r2) moundWeight += (1 - d2 / r2) * 1.4;
        }
        slots.push({ x: jx, z: jz, w: moundWeight, layers: 0 });
      }
    }

    slots.sort((a, b) => b.w - a.w);

    const chunkCols = roomData.width >= 20 ? 4 : 3;
    const chunkRows = roomData.depth >= 18 ? 4 : 3;
    const numChunks = chunkCols * chunkRows;
    const chunkBuckets = Array.from({ length: numChunks }, () => []);

    const cleanedVisual = Math.min(visualTotal, Math.floor((initialCleanedLogical / logicalTotal) * visualTotal));
    const remainingVisual = Math.max(0, visualTotal - cleanedVisual);

    this.bricks = new Array(remainingVisual);
    let slotCursor = 0;
    let pass = 0;

    // Presupuesto controlado de piezas especiales visibles en el suelo (con balizas sutiles)
    const maxBeacons = roomIndex === 0 ? 0 : Math.min(24, 6 + roomIndex * 3);
    let beaconsCreated = 0;
    const beaconGeo = new THREE.CylinderGeometry(0.028, 0.055, 0.9, 6, 1, true);

    for (let i = 0; i < remainingVisual; i++) {
      const activeSpan = pass === 0 ? slots.length : Math.max(1, Math.floor(slots.length * Math.max(0.45, 0.92 - pass * 0.08)));
      if (slotCursor >= activeSpan) {
        slotCursor = 0;
        pass++;
      }
      const sl = slots[slotCursor++];
      const layer = sl.layers++;

      const x = sl.x;
      const z = sl.z;
      const y = 0.002 + layer * layerHeight;
      const rotY = Math.random() * Math.PI * 2;
      const shapeRoll = Math.random();
      const sx = shapeRoll < 0.32 ? 0.64 : 1.0;
      const sz = shapeRoll < 0.16 ? 0.64 : 1.0;

      // En Almacén Logístico agrupamos colores por franjas X para reforzar su mecánica
      let colorIdx = i % LEGO_PALETTE.length;
      if (roomData.id === 'almacen') {
        const band = Math.min(3, Math.max(0, Math.floor(((x + hw) / (hw * 2)) * 4)));
        colorIdx = Math.random() < 0.72 ? band : (i % LEGO_PALETTE.length);
      }

      let specialType = null;
      let colorHex = LEGO_PALETTE[colorIdx];
      if (beaconsCreated < maxBeacons && i > 20 && i % Math.max(18, Math.floor(remainingVisual / (maxBeacons + 1))) === 0) {
        const r = Math.random();
        if (roomIndex >= SPECIAL_BRICKS.rainbow.minRoomIndex && r < 0.22) specialType = 'rainbow';
        else if (roomIndex >= SPECIAL_BRICKS.gold.minRoomIndex && r < 0.56) specialType = 'gold';
        else if (roomIndex >= SPECIAL_BRICKS.silver.minRoomIndex) specialType = 'silver';

        if (specialType) {
          colorHex = SPECIAL_BRICKS[specialType].color;
          const bMat = new THREE.MeshBasicMaterial({
            color: SPECIAL_BRICKS[specialType].color,
            transparent: true,
            opacity: 0.42,
            side: THREE.DoubleSide,
            depthWrite: false,
          });
          const beam = new THREE.Mesh(beaconGeo, bMat);
          beam.position.set(x, y + 0.48, z);
          beam.userData.specialType = specialType;
          this.roomGroup.add(beam);
          this.specialBeacons.set(i, beam);
          beaconsCreated++;
        }
      }

      const colIdx = Math.min(chunkCols - 1, Math.max(0, Math.floor(((x + hw) / (hw * 2)) * chunkCols)));
      const rowIdx = Math.min(chunkRows - 1, Math.max(0, Math.floor(((z + hd) / (hd * 2)) * chunkRows)));
      const chunkId = rowIdx * chunkCols + colIdx;
      const localIdx = chunkBuckets[chunkId].length;

      const brick = { i, x, y, z, layer, rotY, sx, sz, colorIdx, colorHex, specialType, chunkId, localIdx, state: 0 };
      this.bricks[i] = brick;
      chunkBuckets[chunkId].push(brick);

      const gk = this._gridKey(Math.floor(x / this.gridCellSize), Math.floor(z / this.gridCellSize));
      let cell = this.brickGrid.get(gk);
      if (!cell) {
        cell = [];
        this.brickGrid.set(gk, cell);
      }
      cell.push(i);
    }

    this.chunkMeshes = new Array(numChunks).fill(null);
    for (let c = 0; c < numChunks; c++) {
      const list = chunkBuckets[c];
      if (list.length === 0) continue;

      const mesh = new THREE.InstancedMesh(this.brickGeo, this.brickMat, list.length);
      mesh.castShadow = false;
      mesh.receiveShadow = true;

      let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity, maxY = 0.2;
      for (let k = 0; k < list.length; k++) {
        const b = list[k];
        this._dummy.position.set(b.x, b.y, b.z);
        this._dummy.rotation.set(0, b.rotY, 0);
        this._dummy.scale.set(b.sx, 1, b.sz);
        this._dummy.updateMatrix();
        mesh.setMatrixAt(k, this._dummy.matrix);
        this._col.setHex(b.colorHex);
        mesh.setColorAt(k, this._col);

        if (b.x < minX) minX = b.x;
        if (b.x > maxX) maxX = b.x;
        if (b.z < minZ) minZ = b.z;
        if (b.z > maxZ) maxZ = b.z;
        if (b.y > maxY) maxY = b.y;
      }

      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
      mesh.boundingBox = new THREE.Box3(
        new THREE.Vector3(minX - 0.3, -0.1, minZ - 0.3),
        new THREE.Vector3(maxX + 0.3, maxY + 0.3, maxZ + 0.3)
      );
      mesh.boundingSphere = new THREE.Sphere();
      mesh.boundingBox.getBoundingSphere(mesh.boundingSphere);

      this.roomGroup.add(mesh);
      this.chunkMeshes[c] = mesh;
    }

    this.totalBricks = logicalTotal;
    this.remainingBricks = Math.max(0, Math.round(remainingVisual * unitWeight));
    this.remainingVisualBricks = remainingVisual;
  }

  _spawnParticles(x, y, z, colorHex, amount = 4) {
    for (let i = 0; i < amount; i++) {
      if (this.particles.length >= this.maxParticles) break;
      this.particles.push({
        x, y, z,
        vx: (Math.random() - 0.5) * 1.6,
        vy: 0.7 + Math.random() * 1.4,
        vz: (Math.random() - 0.5) * 1.6,
        life: 1,
        colorHex,
      });
    }
  }

  _removeSpecialBeacon(brickIdx) {
    const beam = this.specialBeacons.get(brickIdx);
    if (beam) {
      this.roomGroup.remove(beam);
      if (beam.material) beam.material.dispose();
      this.specialBeacons.delete(brickIdx);
    }
  }

  // Recogida O(1) con Spatial Hash + retirada desde la capa superior hacia abajo (pela montones realistas)
  collectBricks({ reach, radius, maxTake, mode, aroundPlayer = false, coneDotMin = 0.25 }) {
    const empty = { logicalCount: 0, visualCount: 0, colorCounts: [0, 0, 0, 0, 0, 0, 0, 0], specials: { silver: 0, gold: 0, rainbow: 0 } };
    if (maxTake <= 0 || this.remainingBricks <= 0) return empty;

    this.camera.getWorldDirection(this._v1);
    let targetX = this.playerPos.x;
    let targetZ = this.playerPos.z;

    if (!aroundPlayer) {
      if (this._v1.y < -0.05) {
        const t = Math.min(reach, (this.playerPos.y - 0.05) / -this._v1.y);
        targetX = this.playerPos.x + this._v1.x * t;
        targetZ = this.playerPos.z + this._v1.z * t;
      } else {
        targetX = this.playerPos.x + this._v1.x * (reach * 0.72);
        targetZ = this.playerPos.z + this._v1.z * (reach * 0.72);
      }
    }

    const rSq = radius * radius;
    const reachSq = (reach + radius) * (reach + radius);
    const minCx = Math.floor((targetX - radius) / this.gridCellSize);
    const maxCx = Math.floor((targetX + radius) / this.gridCellSize);
    const minCz = Math.floor((targetZ - radius) / this.gridCellSize);
    const maxCz = Math.floor((targetZ + radius) / this.gridCellSize);

    const candidates = [];
    for (let cx = minCx; cx <= maxCx; cx++) {
      for (let cz = minCz; cz <= maxCz; cz++) {
        const list = this.brickGrid.get(this._gridKey(cx, cz));
        if (!list || list.length === 0) continue;

        for (let k = list.length - 1; k >= 0; k--) {
          const idx = list[k];
          const b = this.bricks[idx];
          if (b.state !== 0) {
            list[k] = list[list.length - 1];
            list.pop();
            continue;
          }

          const dxT = b.x - targetX;
          const dzT = b.z - targetZ;
          const dTargetSq = dxT * dxT + dzT * dzT;
          if (dTargetSq > rSq) continue;

          const dxP = b.x - this.playerPos.x;
          const dzP = b.z - this.playerPos.z;
          const dPlayerSq = dxP * dxP + dzP * dzP;
          if (dPlayerSq > reachSq) continue;

          if (!aroundPlayer && (mode === 'vacuum' || mode === 'industrial' || mode === 'magnetic' || mode === 'connected')) {
            const horizLen = Math.hypot(this._v1.x, this._v1.z) || 1;
            const dot = (dxP * this._v1.x + dzP * this._v1.z) / (Math.sqrt(dPlayerSq) * horizLen + 0.0001);
            if (dot < coneDotMin && dPlayerSq > 1.2) continue;
          }

          candidates.push({ idx, score: dTargetSq - b.layer * 0.45 - (b.specialType ? 0.8 : 0) });
        }
      }
    }

    if (candidates.length === 0) return empty;
    candidates.sort((a, b) => a.score - b.score);

    const maxVisualTake = Math.max(1, Math.ceil(maxTake / this.unitWeight));
    const takeVisual = Math.min(maxVisualTake, candidates.length);
    const dirtyChunks = new Set();
    const zeroMat = this._zeroMat;
    const colorCounts = [0, 0, 0, 0, 0, 0, 0, 0];
    const specials = { silver: 0, gold: 0, rainbow: 0 };

    for (let k = 0; k < takeVisual; k++) {
      const b = this.bricks[candidates[k].idx];
      b.state = 1;
      colorCounts[b.colorIdx] += Math.round(this.unitWeight);
      if (b.specialType) {
        specials[b.specialType]++;
        this._removeSpecialBeacon(b.i);
      }

      const chunkMesh = this.chunkMeshes[b.chunkId];
      if (chunkMesh) {
        chunkMesh.setMatrixAt(b.localIdx, zeroMat);
        dirtyChunks.add(b.chunkId);
      }

      if (this.flyingPool.length < this.maxFlyingBricks && (k < 16 || takeVisual <= 20)) {
        this.flyingPool.push({
          fx: b.x, fy: b.y, fz: b.z,
          rotY: b.rotY, sx: b.sx, sz: b.sz,
          colorHex: b.colorHex,
          t: 0,
        });
      }
      if (k < 2) this._spawnParticles(b.x, b.y + 0.05, b.z, b.colorHex, 2);
    }

    for (const cid of dirtyChunks) {
      this.chunkMeshes[cid].instanceMatrix.needsUpdate = true;
    }

    this.remainingVisualBricks = Math.max(0, this.remainingVisualBricks - takeVisual);
    const logicalCount = this.remainingVisualBricks === 0
      ? this.remainingBricks
      : Math.min(this.remainingBricks, Math.max(1, Math.round(takeVisual * this.unitWeight)));
    this.remainingBricks = Math.max(0, this.remainingBricks - logicalCount);

    return { logicalCount, visualCount: takeVisual, colorCounts, specials };
  }

  // Búsqueda rápida O(1) para Robots Recolectores
  findNearestBrickPosition(x, z, maxRange) {
    const rCells = Math.min(18, Math.ceil(maxRange / this.gridCellSize));
    const baseCx = Math.floor(x / this.gridCellSize);
    const baseCz = Math.floor(z / this.gridCellSize);

    for (let ring = 0; ring <= rCells; ring += 2) {
      for (let dx = -ring; dx <= ring; dx += Math.max(1, Math.floor(ring / 2))) {
        for (let dz = -ring; dz <= ring; dz += Math.max(1, Math.floor(ring / 2))) {
          const list = this.brickGrid.get(this._gridKey(baseCx + dx, baseCz + dz));
          if (!list || list.length === 0) continue;
          for (let k = list.length - 1; k >= 0; k--) {
            const b = this.bricks[list[k]];
            if (b && b.state === 0) return { x: b.x, z: b.z };
          }
        }
      }
    }
    // Fallback ligero: buscar cualquier ladrillo activo restante
    for (let i = 0; i < this.bricks.length; i += Math.max(1, Math.floor(this.bricks.length / 80))) {
      const b = this.bricks[i];
      if (b && b.state === 0) return { x: b.x, z: b.z };
    }
    return null;
  }

  // Recogida espacial alrededor de un punto (usada por Robots y Red de Succión)
  collectBricksNearPoint(x, z, radius, maxLogicalTake, spawnParticles = false) {
    const empty = { logicalCount: 0, visualCount: 0, colorCounts: [0, 0, 0, 0, 0, 0, 0, 0], specials: { silver: 0, gold: 0, rainbow: 0 } };
    if (maxLogicalTake <= 0 || this.remainingBricks <= 0) return empty;

    const rSq = radius * radius;
    const minCx = Math.floor((x - radius) / this.gridCellSize);
    const maxCx = Math.floor((x + radius) / this.gridCellSize);
    const minCz = Math.floor((z - radius) / this.gridCellSize);
    const maxCz = Math.floor((z + radius) / this.gridCellSize);

    const maxVisual = Math.max(1, Math.ceil(maxLogicalTake / this.unitWeight));
    const picked = [];

    outer: for (let cx = minCx; cx <= maxCx; cx++) {
      for (let cz = minCz; cz <= maxCz; cz++) {
        const list = this.brickGrid.get(this._gridKey(cx, cz));
        if (!list || list.length === 0) continue;
        for (let k = list.length - 1; k >= 0; k--) {
          const idx = list[k];
          const b = this.bricks[idx];
          if (b.state !== 0) {
            list[k] = list[list.length - 1];
            list.pop();
            continue;
          }
          const dx = b.x - x;
          const dz = b.z - z;
          if (dx * dx + dz * dz <= rSq) {
            picked.push(idx);
            if (picked.length >= maxVisual) break outer;
          }
        }
      }
    }

    if (picked.length === 0) return empty;

    const dirtyChunks = new Set();
    const zeroMat = this._zeroMat;
    const colorCounts = [0, 0, 0, 0, 0, 0, 0, 0];
    const specials = { silver: 0, gold: 0, rainbow: 0 };

    for (let k = 0; k < picked.length; k++) {
      const b = this.bricks[picked[k]];
      b.state = 1;
      colorCounts[b.colorIdx] += Math.round(this.unitWeight);
      if (b.specialType) {
        specials[b.specialType]++;
        this._removeSpecialBeacon(b.i);
      }
      const chunkMesh = this.chunkMeshes[b.chunkId];
      if (chunkMesh) {
        chunkMesh.setMatrixAt(b.localIdx, zeroMat);
        dirtyChunks.add(b.chunkId);
      }
      if (spawnParticles && k < 2) this._spawnParticles(b.x, b.y + 0.08, b.z, b.colorHex, 1);
    }

    for (const cid of dirtyChunks) {
      this.chunkMeshes[cid].instanceMatrix.needsUpdate = true;
    }

    this.remainingVisualBricks = Math.max(0, this.remainingVisualBricks - picked.length);
    const logicalCount = this.remainingVisualBricks === 0
      ? this.remainingBricks
      : Math.min(this.remainingBricks, Math.max(1, Math.round(picked.length * this.unitWeight)));
    this.remainingBricks = Math.max(0, this.remainingBricks - logicalCount);

    return { logicalCount, visualCount: picked.length, colorCounts, specials };
  }

  // --- MESA DE MONTAJE: SIN PARPADEO Y CON ANIMACIÓN REAL DE BLOQUES VOLANDO A LA FIGURA ---
  setActiveFigure(figureId) {
    this.clearFigure();
    const voxels = generateFigureBlueprint(figureId);
    this.figureVoxels = voxels;
    this.figureQueuedCount = 0;
    this.figureBuiltCount = 0;
    this.figurePopTimers.clear();

    let maxSpan = 1;
    for (const v of voxels) {
      maxSpan = Math.max(maxSpan, Math.abs(v.x) * 2 + 1, Math.abs(v.z) * 2 + 1, v.y + 1);
    }
    const s = Math.min(0.105, 1.02 / maxSpan);
    this.figureScale = s;

    const ghostMat = new THREE.MeshBasicMaterial({
      color: 0x1b5fd1,
      transparent: true,
      opacity: 0.13,
      depthWrite: false,
    });
    const ghost = new THREE.InstancedMesh(this.voxelGeo, ghostMat, voxels.length);
    ghost.frustumCulled = false; // Evita cualquier parpadeo o desaparición
    for (let i = 0; i < voxels.length; i++) {
      const v = voxels[i];
      this._dummy.position.set(v.x * s, v.y * s + s * 0.5, v.z * s);
      this._dummy.rotation.set(0, 0, 0);
      this._dummy.scale.setScalar(s * 0.98);
      this._dummy.updateMatrix();
      ghost.setMatrixAt(i, this._dummy.matrix);
    }
    ghost.instanceMatrix.needsUpdate = true;
    this.figureGroup.add(ghost);
    this.figureGhostMesh = ghost;

    const built = new THREE.InstancedMesh(this.voxelGeo, this.voxelMat, voxels.length);
    built.frustumCulled = false; // Clave: nunca desaparece al crecer dinámicamente
    for (let i = 0; i < voxels.length; i++) {
      const v = voxels[i];
      // Inicializar oculto (escala 0) hasta que cada bloque aterrice físicamente en su sitio
      this._dummy.position.set(v.x * s, v.y * s + s * 0.5, v.z * s);
      this._dummy.rotation.set(0, 0, 0);
      this._dummy.scale.setScalar(0);
      this._dummy.updateMatrix();
      built.setMatrixAt(i, this._dummy.matrix);
      this._col.setHex(v.c);
      built.setColorAt(i, this._col);
    }
    built.instanceMatrix.needsUpdate = true;
    if (built.instanceColor) built.instanceColor.needsUpdate = true;
    built.count = voxels.length;
    this.figureGroup.add(built);
    this.figureBuiltMesh = built;
  }

  _commitFigureVoxel(idx, withPop = true) {
    if (!this.figureBuiltMesh || idx >= this.figureVoxels.length) return;
    const v = this.figureVoxels[idx];
    const s = this.figureScale;
    const sc = withPop ? s * 1.28 : s;
    this._dummy.position.set(v.x * s, v.y * s + s * 0.5, v.z * s);
    this._dummy.rotation.set(0, 0, 0);
    this._dummy.scale.setScalar(sc);
    this._dummy.updateMatrix();
    this.figureBuiltMesh.setMatrixAt(idx, this._dummy.matrix);
    this.figureBuiltMesh.instanceMatrix.needsUpdate = true;
    if (withPop) {
      this.figurePopTimers.set(idx, 1.0);
      const wx = this.figureGroup.position.x + v.x * s;
      const wy = this.figureGroup.position.y + v.y * s + s * 0.5;
      const wz = this.figureGroup.position.z + v.z * s;
      this._spawnParticles(wx, wy, wz, v.c, 2);
    }
    this.figureBuiltCount = Math.max(this.figureBuiltCount, idx + 1);
  }

  updateFigureProgress(ratio) {
    if (!this.figureBuiltMesh) return;
    const clamped = Math.max(0, Math.min(1, ratio));
    const targetCount = Math.floor(clamped * this.figureVoxels.length);

    if (targetCount > this.figureQueuedCount) {
      this.camera.getWorldDirection(this._v1);
      const startX = this.playerPos.x + this._v1.x * 0.45;
      const startY = this.playerPos.y - 0.25;
      const startZ = this.playerPos.z + this._v1.z * 0.45;
      const s = this.figureScale;

      const delta = targetCount - this.figureQueuedCount;
      for (let idx = this.figureQueuedCount; idx < targetCount; idx++) {
        // Si se añaden muchos bloques en un solo tick, animamos los últimos en vuelo y encajamos los anteriores directo
        const shouldFly = this.asmFlying.length < this.maxAsmFlying && idx >= targetCount - Math.min(delta, 5);
        if (shouldFly) {
          const v = this.figureVoxels[idx];
          this.asmFlying.push({
            idx,
            t: 0,
            sx: startX + (Math.random() - 0.5) * 0.14,
            sy: startY + (Math.random() - 0.5) * 0.1,
            sz: startZ + (Math.random() - 0.5) * 0.14,
            tx: this.figureGroup.position.x + v.x * s,
            ty: this.figureGroup.position.y + v.y * s + s * 0.5,
            tz: this.figureGroup.position.z + v.z * s,
            colorHex: v.c,
          });
        } else {
          this._commitFigureVoxel(idx, false);
        }
      }
      this.figureQueuedCount = targetCount;
    }

    if (this.figureGhostMesh && clamped >= 1) {
      this.figureGhostMesh.visible = false;
    }
  }

  clearFigure() {
    while (this.figureGroup.children.length > 0) {
      this.figureGroup.remove(this.figureGroup.children[0]);
    }
    this.figureBuiltMesh = null;
    this.figureGhostMesh = null;
    this.figureVoxels = [];
    this.figureQueuedCount = 0;
    this.figureBuiltCount = 0;
    this.figurePopTimers.clear();
    this.asmFlying = [];
    this.asmFlyMesh.count = 0;
  }

  setRadarActive(active) {
    if (active === this.radarActive) return;
    this.radarActive = active;
    if (!active) this._clearRadar();
    else this._refreshRadarBeams();
  }

  _clearRadar() {
    while (this.radarGroup.children.length > 0) {
      this.radarGroup.remove(this.radarGroup.children[0]);
    }
  }

  _refreshRadarBeams() {
    this._clearRadar();
    if (!this.radarActive) return;

    const beamGeo = new THREE.CylinderGeometry(0.035, 0.08, 2.4, 6, 1, true);
    const beamMat = new THREE.MeshBasicMaterial({
      color: 0xffd740,
      transparent: true,
      opacity: 0.45,
      side: THREE.DoubleSide,
      depthWrite: false,
    });

    let drawn = 0;
    for (let i = 0; i < this.bricks.length && drawn < 40; i++) {
      const b = this.bricks[i];
      if (b.state !== 0) continue;
      const beam = new THREE.Mesh(beamGeo, beamMat);
      beam.position.set(b.x, 1.2, b.z);
      this.radarGroup.add(beam);
      drawn++;
    }
  }

  movePlayer(forward, right, speed, dt) {
    const sinY = Math.sin(this.yaw);
    const cosY = Math.cos(this.yaw);

    let mx = -sinY * forward + cosY * right;
    let mz = -cosY * forward - sinY * right;
    const len = Math.hypot(mx, mz);
    if (len > 0.001) {
      // Mantiene magnitud proporcional para joystick móvil (<= 1.0) y normaliza diagonales de teclado (> 1.0)
      const factor = len > 1 ? 1 / len : 1;
      mx = mx * factor * speed * dt;
      mz = mz * factor * speed * dt;
    }

    // Inclinación lateral sutil de cámara (feeling fluido estilo indie moderno)
    const targetRoll = -right * 0.018;
    this.cameraRoll += (targetRoll - this.cameraRoll) * Math.min(1, dt * 10);

    const inCorridor = this.playerPos.z < -this.roomBounds.halfD;
    const xLimit = inCorridor ? this.roomBounds.doorHalfW : this.roomBounds.halfW;
    const nx = Math.max(-xLimit, Math.min(xLimit, this.playerPos.x + mx));
    if (!this._isBlocked(nx, this.playerPos.z, this.playerRadius)) {
      this.playerPos.x = nx;
    }

    const canEnterDoor = this.doorOpened && Math.abs(this.playerPos.x) < this.roomBounds.doorHalfW;
    const minZ = canEnterDoor ? this.roomBounds.corridorEndZ : -this.roomBounds.halfD;
    const nz = Math.max(minZ, Math.min(this.roomBounds.halfD, this.playerPos.z + mz));
    if (!this._isBlocked(this.playerPos.x, nz, this.playerRadius)) {
      this.playerPos.z = nz;
    }

    this._syncCamera();
    return len > 0.001;
  }

  rotateLook(dx, dy, sensitivity) {
    this.yaw -= dx * 0.0022 * sensitivity;
    this.pitch = Math.max(-1.35, Math.min(1.2, this.pitch - dy * 0.0022 * sensitivity));
    this._syncCamera();
  }

  _syncCamera() {
    this.camera.position.copy(this.playerPos);
    this.camera.rotation.order = 'YXZ';
    this.camera.rotation.y = this.yaw;
    this.camera.rotation.x = this.pitch;
    this.camera.rotation.z = this.cameraRoll;
  }

  getNearestStation(touchAssist = false) {
    this.camera.getWorldDirection(this._v1);
    let best = null;
    let bestScore = Infinity;
    const minDot = touchAssist ? 0.18 : 0.4;
    const distBonus = touchAssist ? 0.45 : 0;

    for (const [type, pos] of Object.entries(this.stations)) {
      if (type === 'door' && this.doorOpened) continue;
      const dist = this.playerPos.distanceTo(pos);
      const maxDist = (type === 'door' ? 3.2 : 3.0) + distBonus;
      if (dist > maxDist) continue;

      this._v2.copy(pos).sub(this.playerPos).normalize();
      const dot = this._v1.dot(this._v2);
      if (dot < minDot && dist > 1.65) continue;

      const score = dist - dot * 0.8;
      if (score < bestScore) {
        bestScore = score;
        best = { type, dist, pos };
      }
    }
    return best;
  }

  update(dt, isMoving, isUsingTool, titleMode = false) {
    if (this.contextLost) return;
    // Auto-corrección inmediata tras giro o cambio de barras (tanto en Safari navegador como en PWA standalone)
    const isStandalone = typeof document !== 'undefined' && document.body && document.body.classList.contains('pwa-standalone');
    const vv = typeof window !== 'undefined' ? window.visualViewport : null;
    const curW = Math.round(
      !this.isMobile
        ? window.innerWidth
        : (isStandalone ? ((this.canvas && this.canvas.clientWidth) || window.innerWidth) : ((vv && vv.width) || window.innerWidth))
    );
    const curH = Math.round(
      !this.isMobile
        ? window.innerHeight
        : (isStandalone ? ((this.canvas && this.canvas.clientHeight) || window.innerHeight) : ((vv && vv.height) || window.innerHeight))
    );
    if (curW !== this._lastViewportW || curH !== this._lastViewportH) {
      this.onResize(curW, curH);
    }
    if (!titleMode) this._updateAutoQuality(dt);
    if (titleMode) {
      const t = performance.now() * 0.00028;
      this.camera.position.set(Math.sin(t) * 4.5, 2.35, Math.cos(t) * 4.5);
      this.camera.lookAt(0, 0.8, -0.6);
      this.toolMount.visible = false;
    } else {
      this.toolMount.visible = true;
      if (isMoving) this.bobTimer += dt * 9.5;
      const bobX = isMoving ? Math.cos(this.bobTimer) * 0.015 : 0;
      const bobY = isMoving ? Math.abs(Math.sin(this.bobTimer)) * 0.017 : 0;

      if (isUsingTool) this.toolAnimTimer += dt * 16;
      else this.toolAnimTimer *= Math.max(0, 1 - dt * 10);

      const swing = isUsingTool ? Math.sin(this.toolAnimTimer) : 0;
      this.toolMount.position.set(bobX, -bobY + (isUsingTool ? -0.02 : 0), isUsingTool ? -0.04 : 0);
      if (this.currentToolId === 'escoba') {
        this.toolMount.rotation.set(0, swing * 0.22, swing * 0.06);
      } else if (this.currentToolId === 'aspiradora_mano' || this.currentToolId === 'aspiradora_industrial') {
        this.toolMount.rotation.set(swing * 0.016, 0, swing * 0.016);
      } else {
        this.toolMount.rotation.set(Math.max(0, swing) * 0.14, 0, 0);
      }
    }

    // Puertas batientes
    if (this.doorPivot) {
      const targetAngle = this.doorOpened ? 1.72 : 0;
      this.doorAngle += (targetAngle - this.doorAngle) * Math.min(1, dt * 6.5);
      this.doorPivot.rotation.y = this.doorAngle;
    }
    if (this.entryDoorPivot && this.entryDoorAngle > 0.002) {
      this.entryDoorAngle = Math.max(0, this.entryDoorAngle - dt * 3.4);
      this.entryDoorPivot.rotation.y = Math.PI - this.entryDoorAngle;
    }

    // 1. Pool ligero de piezas volando al recoger (sin tocar los chunks estáticos!)
    if (this.flyingPool.length > 0) {
      this.camera.getWorldDirection(this._v1);
      this._v2
        .copy(this.playerPos)
        .addScaledVector(this._v1, 0.55)
        .add(this._vOffset);

      for (let i = this.flyingPool.length - 1; i >= 0; i--) {
        const p = this.flyingPool[i];
        p.t += dt * 6.2;
        if (p.t >= 1) {
          this.flyingPool[i] = this.flyingPool[this.flyingPool.length - 1];
          this.flyingPool.pop();
        }
      }

      const n = this.flyingPool.length;
      this.flyingMesh.count = n;
      for (let i = 0; i < n; i++) {
        const p = this.flyingPool[i];
        const ease = p.t * p.t;
        const px = p.fx + (this._v2.x - p.fx) * ease;
        const py = p.fy + (this._v2.y - p.fy) * ease + Math.sin(p.t * Math.PI) * 0.24;
        const pz = p.fz + (this._v2.z - p.fz) * ease;
        const sc = 1 - p.t * 0.65;

        this._dummy.position.set(px, py, pz);
        this._dummy.rotation.set(p.t * 6, p.rotY + p.t * 5, 0);
        this._dummy.scale.set(p.sx * sc, sc, p.sz * sc);
        this._dummy.updateMatrix();
        this.flyingMesh.setMatrixAt(i, this._dummy.matrix);
        this._col.setHex(p.colorHex);
        this.flyingMesh.setColorAt(i, this._col);
      }
      this.flyingMesh.instanceMatrix.needsUpdate = true;
      if (this.flyingMesh.instanceColor) this.flyingMesh.instanceColor.needsUpdate = true;
    } else if (this.flyingMesh.count !== 0) {
      this.flyingMesh.count = 0;
    }

    // 2. Bloques volando desde el jugador hasta encajar en la figura de la mesa
    if (this.asmFlying.length > 0) {
      for (let i = this.asmFlying.length - 1; i >= 0; i--) {
        const f = this.asmFlying[i];
        f.t += dt * 5.2;
        if (f.t >= 1) {
          this._commitFigureVoxel(f.idx, true);
          this.asmFlying[i] = this.asmFlying[this.asmFlying.length - 1];
          this.asmFlying.pop();
        }
      }

      const m = this.asmFlying.length;
      this.asmFlyMesh.count = m;
      const s = this.figureScale;
      for (let i = 0; i < m; i++) {
        const f = this.asmFlying[i];
        const u = 1 - (1 - f.t) * (1 - f.t);
        const px = f.sx + (f.tx - f.sx) * u;
        const py = f.sy + (f.ty - f.sy) * u + Math.sin(f.t * Math.PI) * 0.34;
        const pz = f.sz + (f.tz - f.sz) * u;
        this._dummy.position.set(px, py, pz);
        this._dummy.rotation.set((1 - u) * 3.5, (1 - u) * 4.5, 0);
        this._dummy.scale.setScalar(s * (0.75 + 0.25 * u));
        this._dummy.updateMatrix();
        this.asmFlyMesh.setMatrixAt(i, this._dummy.matrix);
        this._col.setHex(f.colorHex);
        this.asmFlyMesh.setColorAt(i, this._col);
      }
      this.asmFlyMesh.instanceMatrix.needsUpdate = true;
      if (this.asmFlyMesh.instanceColor) this.asmFlyMesh.instanceColor.needsUpdate = true;
    } else if (this.asmFlyMesh.count !== 0) {
      this.asmFlyMesh.count = 0;
    }

    // Rebote suave ("pop") al encajar cada bloque en la figura
    if (this.figurePopTimers.size > 0 && this.figureBuiltMesh) {
      const s = this.figureScale;
      for (const [idx, val] of this.figurePopTimers.entries()) {
        const nv = val - dt * 6.5;
        const v = this.figureVoxels[idx];
        if (!v) {
          this.figurePopTimers.delete(idx);
          continue;
        }
        const sc = nv <= 0 ? s : s * (1 + nv * 0.28);
        this._dummy.position.set(v.x * s, v.y * s + s * 0.5, v.z * s);
        this._dummy.rotation.set(0, 0, 0);
        this._dummy.scale.setScalar(sc);
        this._dummy.updateMatrix();
        this.figureBuiltMesh.setMatrixAt(idx, this._dummy.matrix);
        if (nv <= 0) this.figurePopTimers.delete(idx);
        else this.figurePopTimers.set(idx, nv);
      }
      this.figureBuiltMesh.instanceMatrix.needsUpdate = true;
    }

    // 3. Partículas ligeras al aspirar y montar
    if (this.particles.length > 0) {
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const pt = this.particles[i];
        pt.life -= dt * 3.0;
        if (pt.life <= 0) {
          this.particles[i] = this.particles[this.particles.length - 1];
          this.particles.pop();
        } else {
          pt.vy -= 4.5 * dt;
          pt.x += pt.vx * dt;
          pt.y += pt.vy * dt;
          pt.z += pt.vz * dt;
        }
      }
      const pn = this.particles.length;
      this.partMesh.count = pn;
      for (let i = 0; i < pn; i++) {
        const pt = this.particles[i];
        this._dummy.position.set(pt.x, Math.max(0.02, pt.y), pt.z);
        this._dummy.rotation.set(pt.life * 4, pt.life * 6, 0);
        this._dummy.scale.setScalar(pt.life);
        this._dummy.updateMatrix();
        this.partMesh.setMatrixAt(i, this._dummy.matrix);
        this._col.setHex(pt.colorHex);
        this.partMesh.setColorAt(i, this._col);
      }
      this.partMesh.instanceMatrix.needsUpdate = true;
      if (this.partMesh.instanceColor) this.partMesh.instanceColor.needsUpdate = true;
    } else if (this.partMesh.count !== 0) {
      this.partMesh.count = 0;
    }

    if (this.minifigGroup) {
      const t = performance.now() * 0.0025;
      this.minifigGroup.rotation.y = t;
      this.minifigGroup.position.y = Math.sin(t * 1.6) * 0.06;
    }

    // Animar props de las zonas nuevas (tambores, brazos robóticos, nubes, monorraíl)
    if (this.animatedProps.length > 0) {
      const t = performance.now() * 0.001;
      for (const p of this.animatedProps) {
        if (p.type === 'spinX') p.mesh.rotation.x += dt * p.speed;
        else if (p.type === 'oscillateY') p.mesh.rotation.y = p.base + Math.sin(t * p.speed) * p.amp;
        else if (p.type === 'driftX') {
          p.mesh.position.x += dt * p.speed;
          if (p.mesh.position.x > p.limit) p.mesh.position.x = -p.limit;
        }
      }
    }

    // Animación sutil de piezas arcoíris en el suelo
    if (this.specialBeacons.size > 0) {
      const hue = (performance.now() * 0.00025) % 1;
      for (const beam of this.specialBeacons.values()) {
        if (beam.userData.specialType === 'rainbow') {
          beam.material.color.setHSL(hue, 0.85, 0.62);
        }
      }
    }

    if (this.radarActive) {
      this.radarTimer += dt;
      if (this.radarTimer > 0.5) {
        this.radarTimer = 0;
        this._refreshRadarBeams();
      }
    }

    this.renderer.render(this.scene, this.camera);
  }
}
