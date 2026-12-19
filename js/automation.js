// Sistema visual y de comportamiento 3D para Robots Recolectores y Maquinaria Industrial.
// Diseñado para alto rendimiento (consultas O(1) sobre el Spatial Hash, sin pathfinding pesado por frame).

import * as THREE from 'three';
import { ROBOTS } from './data.js';
import { getRobotCount, getRobotStats, getMachineryLevel, getSuctionNetRate } from './economy.js';

export class AutomationSystem {
  constructor(world) {
    this.world = world;
    this.group = new THREE.Group();
    this.world.scene.add(this.group);

    this.robotEntities = [];
    this.machineryMeshes = [];
    this.suctionAccum = 0;
    this.beltScroll = 0;
  }

  clear() {
    this.group.traverse((obj) => {
      if (obj.isMesh && obj.geometry) {
        obj.geometry.dispose();
      }
    });
    while (this.group.children.length > 0) {
      this.group.remove(this.group.children[0]);
    }
    this.robotEntities = [];
    this.machineryMeshes = [];
    this.suctionAccum = 0;
  }

  syncWithState(state) {
    this.clear();
    const boxPos = this.world.stations.box || new THREE.Vector3(-3, 0.5, 4);
    const tablePos = this.world.stations.table || new THREE.Vector3(3, 0.5, 4);

    // 1. Construir robots comprados
    let spawnIndex = 0;
    for (const def of ROBOTS) {
      const count = getRobotCount(state, def.id);
      for (let i = 0; i < count; i++) {
        const mesh = this._createRobotModel(def);
        const angle = (spawnIndex * 1.35) % (Math.PI * 2);
        const startX = Math.max(-this.world.roomBounds.halfW + 1, Math.min(this.world.roomBounds.halfW - 1, boxPos.x + Math.cos(angle) * 1.8));
        const startZ = Math.max(-this.world.roomBounds.halfD + 1, Math.min(this.world.roomBounds.halfD - 1, boxPos.z - 1.8 + Math.sin(angle) * 1.4));
        mesh.position.set(startX, 0, startZ);
        this.group.add(mesh);

        this.robotEntities.push({
          typeId: def.id,
          mesh,
          statusLamp: mesh.userData.lampMat,
          beacon: mesh.userData.beacon,
          arm: mesh.userData.arm,
          state: 'seeking', // 'seeking' | 'moving' | 'collecting' | 'returning'
          targetX: startX,
          targetZ: startZ,
          carried: 0,
          timer: 0.2 + (spawnIndex % 5) * 0.14,
        });
        spawnIndex++;
      }
    }

    // 2. Construir maquinaria industrial instalada en la sala
    const hopperLv = getMachineryLevel(state, 'hopper');
    if (hopperLv > 0) {
      const m = this._createHopperModel(boxPos.x - 1.55, boxPos.z - 0.15, hopperLv);
      this.group.add(m);
      this.machineryMeshes.push({ id: 'hopper', mesh: m });
    }

    const convLv = getMachineryLevel(state, 'conveyor');
    if (convLv > 0) {
      const m = this._createConveyorModel(boxPos.x + 1.55, boxPos.z - 0.9, convLv);
      this.group.add(m);
      this.machineryMeshes.push({ id: 'conveyor', mesh: m });
    }

    const sortLv = getMachineryLevel(state, 'sorter_station');
    if (sortLv > 0) {
      const m = this._createSorterStationModel(boxPos.x, boxPos.z - 1.85, sortLv);
      this.group.add(m);
      this.machineryMeshes.push({ id: 'sorter_station', mesh: m });
    }

    const sucLv = getMachineryLevel(state, 'suction_net');
    if (sucLv > 0) {
      const m = this._createSuctionNetModel(0, -1.0, sucLv);
      this.group.add(m);
      this.machineryMeshes.push({ id: 'suction_net', mesh: m });
    }

    const pressLv = getMachineryLevel(state, 'assembly_press');
    if (pressLv > 0) {
      const m = this._createAssemblyPressModel(tablePos.x + 1.35, tablePos.z, pressLv);
      this.group.add(m);
      this.machineryMeshes.push({ id: 'assembly_press', mesh: m });
    }
  }

  _createRobotModel(def) {
    const g = new THREE.Group();
    const scale = def.id === 'compact' ? 0.85 : def.id === 'sorter' ? 1.05 : 1.32;
    const bodyMat = this.world._mat(def.color, 0.28, 0.18);
    const accMat = this.world._mat(def.accent, 0.35, 0.35);
    const wheelMat = this.world._mat(0x1e2229, 0.72);
    const lampMat = new THREE.MeshStandardMaterial({
      color: 0x22c55e,
      emissive: 0x22c55e,
      emissiveIntensity: 0.9,
      roughness: 0.2,
    });

    // Chasis estilo LEGO rover
    const chassis = new THREE.Mesh(new THREE.BoxGeometry(0.56 * scale, 0.34 * scale, 0.68 * scale), bodyMat);
    chassis.position.y = 0.28 * scale;
    chassis.castShadow = true;
    g.add(chassis);

    const top = new THREE.Mesh(new THREE.BoxGeometry(0.42 * scale, 0.16 * scale, 0.44 * scale), accMat);
    top.position.set(0, 0.52 * scale, -0.04 * scale);
    g.add(top);

    // 4 ruedas
    for (const wx of [-0.31, 0.31]) {
      for (const wz of [-0.22, 0.22]) {
        const w = new THREE.Mesh(new THREE.CylinderGeometry(0.13 * scale, 0.13 * scale, 0.08 * scale, 10), wheelMat);
        w.rotation.z = Math.PI / 2;
        w.position.set(wx * scale, 0.13 * scale, wz * scale);
        g.add(w);
      }
    }

    // Brazo / rodillo delantero animado
    const arm = new THREE.Group();
    arm.position.set(0, 0.22 * scale, 0.38 * scale);
    if (def.id === 'industrial') {
      const roller = new THREE.Mesh(new THREE.CylinderGeometry(0.11 * scale, 0.11 * scale, 0.66 * scale, 10), accMat);
      roller.rotation.z = Math.PI / 2;
      arm.add(roller);
    } else {
      const clawL = new THREE.Mesh(new THREE.BoxGeometry(0.08 * scale, 0.07 * scale, 0.26 * scale), accMat);
      clawL.position.set(-0.16 * scale, 0, 0.1 * scale);
      const clawR = clawL.clone();
      clawR.position.x = 0.16 * scale;
      arm.add(clawL, clawR);
    }
    g.add(arm);

    // Baliza de estado superior
    const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.085 * scale, 10, 8), lampMat);
    beacon.position.set(0, 0.68 * scale, 0);
    g.add(beacon);

    g.userData.lampMat = lampMat;
    g.userData.beacon = beacon;
    g.userData.arm = arm;
    return g;
  }

  _createHopperModel(x, z, lv) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    const steel = this.world._mat(0x475569, 0.38, 0.55);
    const blue = this.world._mat(0x1b5fd1, 0.3, 0.12);
    const m1 = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.8, 0.95), steel);
    m1.position.y = 0.4;
    const m2 = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.38, 0.72, 8), blue);
    m2.position.y = 1.15;
    const led = new THREE.Mesh(
      new THREE.BoxGeometry(0.55, 0.1, 0.08),
      new THREE.MeshStandardMaterial({ color: 0x22c55e, emissive: 0x22c55e, emissiveIntensity: 0.9 })
    );
    led.position.set(0, 0.68, 0.49);
    g.add(m1, m2, led);
    g.scale.setScalar(0.92 + Math.min(0.25, lv * 0.05));
    return g;
  }

  _createConveyorModel(x, z, lv) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    const frame = this.world._mat(0x334155, 0.4, 0.6);
    const belt = this.world._mat(0x1e2229, 0.75);
    const yellow = this.world._mat(0xf5c400, 0.3);
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.35, 2.3), frame);
    base.position.y = 0.25;
    const top = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.06, 2.24), belt);
    top.position.y = 0.45;
    g.add(base, top);

    const bars = [];
    for (let i = 0; i < 5; i++) {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.03, 0.08), yellow);
      bar.position.set(0, 0.49, -0.9 + i * 0.45);
      g.add(bar);
      bars.push(bar);
    }
    g.userData.bars = bars;
    g.userData.lv = lv;
    return g;
  }

  _createSorterStationModel(x, z, lv) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    const body = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.9, 0.8), this.world._mat(0x1f8a4c, 0.32));
    body.position.y = 0.45;
    const scanner = new THREE.Mesh(
      new THREE.CylinderGeometry(0.22, 0.22, 0.28, 12),
      new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0ea5e9, emissiveIntensity: 0.9 })
    );
    scanner.position.y = 1.05;
    g.add(body, scanner);
    g.userData.spinner = scanner;
    g.userData.lv = lv;
    return g;
  }

  _createSuctionNetModel(x, z, lv) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.55, 0.42, 14), this.world._mat(0xe86a17, 0.3, 0.25));
    hub.position.y = 0.21;
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.62, 0.06, 8, 20),
      new THREE.MeshStandardMaterial({ color: 0x22d3ee, emissive: 0x06b6d4, emissiveIntensity: 0.85 })
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.46;
    g.add(hub, ring);
    g.userData.pulseRing = ring;
    g.userData.lv = lv;
    return g;
  }

  _createAssemblyPressModel(x, z, lv) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.32, 1.55, 0.32), this.world._mat(0x334155, 0.35, 0.65));
    post.position.y = 0.78;
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.18, 0.24), this.world._mat(0xf5c400, 0.28));
    arm.position.set(-0.4, 1.45, 0);
    g.add(post, arm);
    g.userData.pressArm = arm;
    g.userData.lv = lv;
    return g;
  }

  update(dt, state, callbacks) {
    const now = performance.now() * 0.001;
    const boxPos = this.world.stations.box || new THREE.Vector3(-3, 0.5, 4);

    // 1. Animar maquinaria industrial
    this.beltScroll = (this.beltScroll + dt * 1.4) % 0.45;
    for (const m of this.machineryMeshes) {
      if (m.id === 'conveyor' && m.mesh.userData.bars) {
        m.mesh.userData.bars.forEach((bar, i) => {
          bar.position.z = -0.9 + i * 0.45 + this.beltScroll;
        });
      } else if (m.id === 'sorter_station' && m.mesh.userData.spinner) {
        m.mesh.userData.spinner.rotation.y += dt * 3.0;
      } else if (m.id === 'suction_net' && m.mesh.userData.pulseRing) {
        const sc = 1 + Math.sin(now * 4) * 0.08;
        m.mesh.userData.pulseRing.scale.set(sc, sc, 1);
      } else if (m.id === 'assembly_press' && m.mesh.userData.pressArm) {
        m.mesh.userData.pressArm.position.y = 1.45 + Math.sin(now * 3.5) * 0.08;
      }
    }

    // 2. Red de Succión Conectada (absorbe piezas reales del suelo)
    const suctionRate = getSuctionNetRate(state);
    if (suctionRate > 0 && this.world.remainingBricks > 0) {
      this.suctionAccum += suctionRate * dt;
      const toTake = Math.floor(this.suctionAccum);
      if (toTake >= 6 || (toTake > 0 && this.world.remainingBricks <= toTake)) {
        this.suctionAccum -= toTake;
        const res = this.world.collectBricksNearPoint(0, -1.0, 14, toTake, false);
        if (res.logicalCount > 0 && callbacks && callbacks.onMachineryCollect) {
          callbacks.onMachineryCollect(res);
        }
      }
    }

    // 3. Actualizar Robots Recolectores
    for (const bot of this.robotEntities) {
      const stats = getRobotStats(state, bot.typeId);
      if (!stats) continue;

      bot.timer -= dt;
      if (bot.arm) {
        if (bot.state === 'collecting') bot.arm.rotation.x = Math.sin(now * 16) * 0.35;
        else bot.arm.rotation.x *= 0.85;
      }

      if (bot.state === 'seeking') {
        bot.statusLamp.color.setHex(0x38bdf8);
        bot.statusLamp.emissive.setHex(0x0284c7);
        if (bot.timer <= 0) {
          const spot = this.world.findNearestBrickPosition(bot.mesh.position.x, bot.mesh.position.z, stats.range);
          if (spot) {
            bot.targetX = spot.x;
            bot.targetZ = spot.z;
            bot.state = 'moving';
          } else {
            bot.timer = 0.6;
          }
        }
      } else if (bot.state === 'moving') {
        bot.statusLamp.color.setHex(0xf5c400);
        bot.statusLamp.emissive.setHex(0xd97706);
        const dx = bot.targetX - bot.mesh.position.x;
        const dz = bot.targetZ - bot.mesh.position.z;
        const dist = Math.hypot(dx, dz);
        if (dist < 0.65) {
          bot.state = 'collecting';
          bot.timer = Math.min(0.75, stats.cycleSec * 0.45);
        } else {
          const step = Math.min(dist, stats.speed * dt);
          bot.mesh.position.x += (dx / dist) * step;
          bot.mesh.position.z += (dz / dist) * step;
          bot.mesh.rotation.y = Math.atan2(dx, dz);
        }
      } else if (bot.state === 'collecting') {
        bot.statusLamp.color.setHex(0x22c55e);
        bot.statusLamp.emissive.setHex(0x16a34a);
        if (bot.timer <= 0) {
          const res = this.world.collectBricksNearPoint(bot.mesh.position.x, bot.mesh.position.z, 2.2, stats.cap, true);
          if (res.logicalCount > 0) {
            bot.carried = res.logicalCount;
            bot.lastRes = res;
            if (stats.directDeposit) {
              // Entrega directa vía cinta/acoplamiento neumático
              if (callbacks && callbacks.onRobotDeposit) {
                callbacks.onRobotDeposit(bot.typeId, bot.carried, stats.valueMult, res);
              }
              bot.carried = 0;
              bot.state = 'seeking';
              bot.timer = stats.cycleSec * 0.35;
            } else {
              bot.targetX = boxPos.x;
              bot.targetZ = boxPos.z - 1.1;
              bot.state = 'returning';
            }
          } else {
            bot.state = 'seeking';
            bot.timer = 0.35;
          }
        }
      } else if (bot.state === 'returning') {
        bot.statusLamp.color.setHex(0xa855f7);
        bot.statusLamp.emissive.setHex(0x7c3aed);
        const dx = bot.targetX - bot.mesh.position.x;
        const dz = bot.targetZ - bot.mesh.position.z;
        const dist = Math.hypot(dx, dz);
        if (dist < 1.15) {
          if (bot.carried > 0 && callbacks && callbacks.onRobotDeposit) {
            callbacks.onRobotDeposit(bot.typeId, bot.carried, stats.valueMult, bot.lastRes);
          }
          bot.carried = 0;
          bot.state = 'seeking';
          bot.timer = 0.25;
        } else {
          const step = Math.min(dist, stats.speed * 1.15 * dt);
          bot.mesh.position.x += (dx / dist) * step;
          bot.mesh.position.z += (dz / dist) * step;
          bot.mesh.rotation.y = Math.atan2(dx, dz);
        }
      }
    }
  }
}
