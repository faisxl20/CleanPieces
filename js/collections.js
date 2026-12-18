// Colecciones temáticas y Visor 3D interactivo de figuras terminadas.
import * as THREE from 'three';
import { COLLECTIONS, FIGURES, generateFigureBlueprint } from './data.js';

export function getCollectionSummary(state) {
  const done = state.completedFigures || {};
  return COLLECTIONS.map((col) => {
    const items = col.figures.map((fid) => ({
      fig: FIGURES[fid],
      completed: Boolean(done[fid]),
      count: done[fid] || 0,
    }));
    const completedCount = items.filter((i) => i.completed).length;
    return {
      ...col,
      items,
      completedCount,
      total: items.length,
      isComplete: completedCount >= items.length,
    };
  });
}

export class FigureViewer3D {
  constructor(canvas) {
    this.canvas = canvas;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(canvas.clientWidth || 320, canvas.clientHeight || 260, false);

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(42, (canvas.clientWidth || 320) / (canvas.clientHeight || 260), 0.1, 40);
    this.camera.position.set(0, 1.35, 3.1);
    this.camera.lookAt(0, 0.45, 0);

    const hemi = new THREE.HemisphereLight(0xffffff, 0x7c8594, 1.05);
    const dir = new THREE.DirectionalLight(0xfffaf0, 1.25);
    dir.position.set(3, 5, 4);
    this.scene.add(hemi, dir);

    this.pivot = new THREE.Group();
    this.scene.add(this.pivot);

    // Pedestal estilo placa LEGO
    const base = new THREE.Mesh(
      new THREE.CylinderGeometry(1.15, 1.25, 0.14, 24),
      new THREE.MeshStandardMaterial({ color: 0x1f8a4c, roughness: 0.35 })
    );
    base.position.y = -0.08;
    this.pivot.add(base);

    this.modelMesh = null;
    this.active = false;
    this.rafId = null;
    this.dragging = false;
    this.lastX = 0;
    this.autoRot = 0.6;

    this.voxelGeo = new THREE.BoxGeometry(0.95, 0.95, 0.95);
    this.voxelMat = new THREE.MeshStandardMaterial({ roughness: 0.24, metalness: 0.06 });

    canvas.addEventListener('pointerdown', (e) => {
      this.dragging = true;
      this.lastX = e.clientX;
      canvas.setPointerCapture(e.pointerId);
    });
    canvas.addEventListener('pointermove', (e) => {
      if (!this.dragging) return;
      const dx = e.clientX - this.lastX;
      this.lastX = e.clientX;
      this.pivot.rotation.y += dx * 0.012;
    });
    canvas.addEventListener('pointerup', () => {
      this.dragging = false;
    });
  }

  showFigure(figureId) {
    if (this.modelMesh) {
      this.pivot.remove(this.modelMesh);
      this.modelMesh.dispose();
      this.modelMesh = null;
    }
    const voxels = generateFigureBlueprint(figureId);
    let maxSpan = 1;
    let maxY = 1;
    for (const v of voxels) {
      maxSpan = Math.max(maxSpan, Math.abs(v.x) * 2 + 1, Math.abs(v.z) * 2 + 1, v.y + 1);
      maxY = Math.max(maxY, v.y + 1);
    }
    const s = Math.min(0.16, 1.55 / maxSpan);
    const mesh = new THREE.InstancedMesh(this.voxelGeo, this.voxelMat, voxels.length);
    const dummy = new THREE.Object3D();
    const col = new THREE.Color();

    for (let i = 0; i < voxels.length; i++) {
      const v = voxels[i];
      dummy.position.set(v.x * s, v.y * s + s * 0.5, v.z * s);
      dummy.scale.setScalar(s);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
      col.setHex(v.c);
      mesh.setColorAt(i, col);
    }
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    this.pivot.add(mesh);
    this.modelMesh = mesh;
    this.pivot.rotation.y = 0.55;
    this.camera.lookAt(0, (maxY * s) * 0.45, 0);

    this.resize();
    this.start();
  }

  resize() {
    const w = this.canvas.clientWidth || 320;
    const h = this.canvas.clientHeight || 260;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }

  start() {
    if (this.active) return;
    this.active = true;
    const tick = () => {
      if (!this.active) return;
      if (!this.dragging) this.pivot.rotation.y += 0.008;
      this.renderer.render(this.scene, this.camera);
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  stop() {
    this.active = false;
    if (this.rafId) cancelAnimationFrame(this.rafId);
    this.rafId = null;
  }
}
