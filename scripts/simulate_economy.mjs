// Suite de pruebas automatizadas + simulador económico para CleanPieces 2.0 (post-reequilibrio)
// Ejecutar con: node scripts/simulate_economy.mjs

import assert from 'node:assert/strict';
import { ROOMS, TOOLS, CHAR_UPGRADES, ROBOTS, MACHINERY, FIGURES, COLLECTIONS, SPECIAL_BRICKS, generateFigureBlueprint } from '../js/data.js';
import {
  getToolStats,
  getMoveSpeed,
  getBoxValuePerBrick,
  getFigurePayout,
  getRobotStats,
  getSuctionNetRate,
  getPrice,
  calculatePrestigeGain,
} from '../js/economy.js';
import { createDefaultState, validateAndMigrateState, saveGame, loadGame, exportSaveString, importSaveString } from '../js/save.js';
import { MAIN_MISSIONS, SECONDARY_MISSIONS, CHALLENGE_TEMPLATES, startChallengeInstance } from '../js/missions.js';
import { SpecialRewardNotifier } from '../js/notifications.js';

// === 1. PRUEBAS DE NOTIFICACIONES ACUMULADAS (10, 100, 1.000, 10.000 PIEZAS) ===
function testNotifications() {
  console.log('=== 1. PRUEBAS DE NOTIFICACIONES ACUMULADAS ===');
  for (const batchSize of [10, 100, 1000, 10000]) {
    const notifier = new SpecialRewardNotifier(null, { mergeWindowMs: 800, holdMs: 2200, fadeMs: 350 });
    let t = 1000;
    let expSilver = 0, expGold = 0, expRainbow = 0;
    let expSilverCash = 0, expGoldCash = 0, expRainbowCash = 0;

    for (let i = 0; i < batchSize; i++) {
      t += 2; // alta frecuencia (500 eventos/s)
      if (i % 5 === 0) { notifier.record('silver', 1, 102, t); expSilver++; expSilverCash += 102; }
      if (i % 20 === 0) { notifier.record('gold', 1, 320, t); expGold++; expGoldCash += 320; }
      if (i % 100 === 0) { notifier.record('rainbow', 1, 900, t); expRainbow++; expRainbowCash += 900; }
    }

    const active = notifier.getActiveSummary();
    assert.ok(active.length <= 3, `Máximo 3 líneas, se obtuvieron ${active.length}`);
    assert.equal(notifier.slots.silver.qty, expSilver);
    assert.equal(notifier.slots.silver.cash, expSilverCash);
    assert.equal(notifier.slots.gold.qty, expGold);
    assert.equal(notifier.slots.gold.cash, expGoldCash);
    assert.equal(notifier.slots.rainbow.qty, expRainbow);
    assert.equal(notifier.slots.rainbow.cash, expRainbowCash);

    // Desaparición suave tras inactividad
    notifier.update(t + 2300);
    assert.equal(notifier.slots.silver.fading, true);
    notifier.update(t + 2700);
    assert.equal(notifier.getActiveSummary().length, 0, 'Deben desaparecer tras el fade');

    // Reinicio limpio tras cambiar zona/herramienta
    notifier.record('silver', 3, 306, t + 5000);
    assert.equal(notifier.slots.silver.qty, 3);
    assert.equal(notifier.slots.silver.cash, 306);
  }
  console.log('✓ Notificaciones acumuladas verificadas para 10, 100, 1.000 y 10.000 piezas (máx. 3 líneas, exactitud matemática y fade).\n');
}

// === 2. PRUEBA PREVENTIVA DE COLISIONES DE TIENDA Y MAQUINARIA EN LAS 8 ZONAS ===
function testAllZoneLayouts() {
  console.log('=== 2. AUDITORÍA GEOMÉTRICA DE COLISIONES (8 ZONAS) ===');
  const shopZByRoom = { reciclaje: 4.2, megafabrica: 1.8, ciudad: 3.4 };

  for (const room of ROOMS) {
    const hw = room.width / 2;
    const hd = room.depth / 2;
    const shopX = -hw + 1.45;
    const shopZ = shopZByRoom[room.id] !== undefined ? shopZByRoom[room.id] : 0.6;
    const stationZ = hd - 2.35;

    const colliders = [];
    const addC = (x, z, w, d, tag) => colliders.push({
      tag, x, z,
      minX: x - w / 2 - 0.06, maxX: x + w / 2 + 0.06,
      minZ: z - d / 2 - 0.06, maxZ: z + d / 2 + 0.06,
    });

    addC(-Math.min(4.2, hw - 2.1), stationZ, 1.48, 1.1, 'box');
    addC(Math.min(4.2, hw - 2.1), stationZ, 2.02, 1.28, 'table');
    addC(shopX, shopZ, 1.12, 2.3, 'shop');

    if (room.id === 'habitacion') {
      addC(-hw + 1.45, -hd + 2.1, 2.25, 3.16, 'bed');
      addC(-hw + 2.95, -hd + 0.98, 0.68, 0.62, 'nightstand');
      addC(hw - 0.85, -hd + 2.2, 1.2, 2.08, 'desk');
      addC(hw - 0.48, 0.7, 0.76, 1.92, 'shelf');
    } else if (room.id === 'salon') {
      addC(-hw + 0.48, -hd + 2.3, 1.0, 2.3, 'fireplace');
      addC(-1.6, -1.5, 3.95, 1.24, 'sofa');
      addC(-1.6, 0.65, 2.24, 1.14, 'table_center');
      addC(-hw + 1.2, hd - 4.3, 0.62, 0.62, 'plant');
    } else if (room.id === 'jugueteria') {
      addC(-4.8, -1.6, 1.32, 7.36, 'gondola_L');
      addC(4.8, -1.6, 1.32, 7.36, 'gondola_R');
      addC(0, -2.0, 2.16, 2.16, 'vitrine');
    } else if (room.id === 'fabrica') {
      addC(-7.6, -1.8, 1.72, 11.6, 'conv_L');
      addC(7.6, -1.8, 1.72, 11.6, 'conv_R');
      addC(0.35, -6.8, 5.4, 2.45, 'press');
    } else if (room.id === 'almacen') {
      addC(-9.5, -1.6, 1.9, 13.8, 'rack_L');
      addC(9.5, -1.6, 1.9, 13.8, 'rack_R');
      addC(4.2, -7.2, 2.1, 3.0, 'forklift');
    } else if (room.id === 'reciclaje') {
      addC(-(hw - 2.3), -8.2, 2.5, 2.5, 'hopper_NW');
      addC(-(hw - 2.3), -2.2, 2.5, 2.5, 'hopper_W');
      addC(hw - 2.3, -6.5, 2.5, 2.5, 'hopper_NE');
      addC(hw - 2.3, 1.5, 2.5, 2.5, 'hopper_E');
      addC(-2.6, -5.8, 1.0, 2.1, 'arch_L');
      addC(2.6, -5.8, 1.0, 2.1, 'arch_R');
    } else if (room.id === 'megafabrica') {
      for (const sz of [-10.2, -5.2, 8.4]) addC(-(hw - 2.1), sz, 2.7, 2.7, `silo_W_${sz}`);
      for (const sz of [-9.5, -2.0, 5.5]) addC(hw - 2.1, sz, 2.7, 2.7, `silo_E_${sz}`);
      addC(-7.5, -5.2, 3.3, 3.3, 'reactor_L');
      addC(7.5, -5.2, 3.3, 3.3, 'reactor_R');
    } else if (room.id === 'ciudad') {
      addC(-hw + 4.0, -hd + 4.8, 6.1, 6.1, 'bldg_NW');
      addC(hw - 4.0, -hd + 4.8, 6.3, 5.9, 'bldg_NE');
      addC(-hw + 4.0, hd - 6.5, 5.9, 5.7, 'bldg_SW');
      addC(hw - 4.0, hd - 6.5, 6.1, 5.9, 'bldg_SE');
      addC(0, -1.5, 3.8, 3.8, 'fountain');
    }

    const shop = colliders.find((c) => c.tag === 'shop');
    // Verificar dentro de límites jugables
    assert.ok(shop.minX >= -hw && shop.maxX <= hw && shop.minZ >= -hd && shop.maxZ <= hd, `Tienda fuera de límites en ${room.id}`);
    // Verificar cero solapes con margen frontal de acceso de 0.9m
    for (const other of colliders) {
      if (other === shop) continue;
      const ovX = shop.minX < other.maxX && (shop.maxX + 0.9) > other.minX;
      const ovZ = (shop.minZ - 0.35) < other.maxZ && (shop.maxZ + 0.35) > other.minZ;
      assert.ok(!(ovX && ovZ), `SOLAPE EN ${room.id}: shop (${shop.x}, ${shop.z}) intersecta con ${other.tag} (${other.x}, ${other.z})`);
    }
  }
  console.log('✓ Las 8 zonas (incluidas Zona 06 Reciclaje y Zona 07 Megafábrica) tienen 0 solapes de tienda/maquinaria.\n');
}

// === 3. PRUEBAS UNITARIAS Y COMPATIBILIDAD DE GUARDADOS ===
function runUnitTests() {
  console.log('=== 3. PRUEBAS UNITARIAS Y COMPATIBILIDAD DE GUARDADOS ===');
  assert.equal(ROOMS.length, 8);
  assert.equal(Object.keys(FIGURES).length, 24);
  for (const figId of Object.keys(FIGURES)) {
    assert.ok(generateFigureBlueprint(figId).length >= 20);
  }
  assert.equal(COLLECTIONS.length, 5);

  const mem = new Map();
  const mockStorage = {
    getItem: (k) => (mem.has(k) ? mem.get(k) : null),
    setItem: (k, v) => mem.set(k, String(v)),
    removeItem: (k) => mem.delete(k),
  };

  // Simular un guardado previo de un jugador en Zona 7 sin el nuevo campo logisticsNet
  const legacySave = {
    version: 2,
    roomIndex: 6,
    maxRoomUnlocked: 6,
    money: 5400000,
    totalMoneyEarned: 12000000,
    ownedTools: { mano: true, cubo: true, escoba: true, aspiradora_mano: true, aspiradora_industrial: true, canon_magnetico: true },
    equippedTool: 'canon_magnetico',
    charUpgrades: { moveSpeed: 4, buildSpeed: 3, reach: 4, boxBonus: 3, figureBonus: 2, doubleSnap: 2, specialSense: 2 },
  };
  saveGame(legacySave, mockStorage);
  const loaded = loadGame(mockStorage);
  assert.equal(loaded.money, 5400000, 'No debe reducir el saldo guardado');
  assert.equal(loaded.roomIndex, 6);
  assert.equal(loaded.ownedTools.canon_magnetico, true);
  assert.equal(loaded.charUpgrades.logisticsNet, 0, 'Debe inicializar nuevas mejoras a 0 sin corromper');

  mockStorage.setItem('cleanpieces_save_v2', '{corrupt json!!!');
  assert.equal(loadGame(mockStorage), null);
  const exp = exportSaveString(loaded);
  assert.equal(importSaveString(exp).money, 5400000);
  assert.ok(MAIN_MISSIONS.length >= 10 && SECONDARY_MISSIONS.length >= 8);
  assert.ok(startChallengeInstance(CHALLENGE_TEMPLATES[0], 2).goal > 0);
  assert.equal(calculatePrestigeGain(createDefaultState()), 0);
  console.log('✓ Guardados existentes, migración, corrupción y sistemas base verificados.\n');
}

// === 4. SIMULADOR ECONÓMICO COMPLETO (3 PERFILES) ===
function simulateProfile(profileName, cfg) {
  const state = createDefaultState();
  let totalMinutes = 0;
  let totalSpent = 0;
  const zoneLog = [];

  for (let rIdx = 0; rIdx < ROOMS.length; rIdx++) {
    state.roomIndex = rIdx;
    state.maxRoomUnlocked = Math.max(state.maxRoomUnlocked, rIdx);
    const room = ROOMS[rIdx];
    const unitWeight = room.brickCount / (room.visualCap || room.brickCount);
    let remaining = room.brickCount;
    let zoneSeconds = 0;
    let zoneEarned = 0;
    let zoneSpent = 0;
    let figuresBuiltInZone = 0;

    const stepSec = 5;
    while (remaining > 0 && zoneSeconds < 12000) {
      zoneSeconds += stepSec;
      if (state.feverTimer > 0) state.feverTimer = Math.max(0, state.feverTimer - stepSec);

      const st = getToolStats(state);
      const moveSp = getMoveSpeed(state, true);
      const rawBricksPerSec = (st.batch / st.cooldown) * cfg.aimEfficiency;
      const fillTime = st.cap / Math.max(1, rawBricksPerSec);
      const avgDist = (room.width + room.depth) * 0.24;
      const tripTime = (avgDist * 2) / Math.max(2, moveSp) + 1.5;
      const effectiveManualBps = (st.cap / (fillTime + tripTime * (1 - st.autoDepositRatio))) * cfg.activeUptime;

      let robotBps = 0;
      let robotCashPerSec = 0;
      const boxVal = getBoxValuePerBrick(state);
      for (const r of ROBOTS) {
        const cnt = state.robots[r.id].count;
        if (cnt <= 0) continue;
        const rs = getRobotStats(state, r.id);
        const travel = rs.directDeposit ? 2.5 : (avgDist * 1.5) / Math.max(1.5, rs.speed);
        const bps = cnt * (rs.cap / (rs.cycleSec + travel));
        robotBps += bps;
        robotCashPerSec += bps * boxVal * rs.valueMult;
      }
      const suctionBps = getSuctionNetRate(state);

      const manualBricks = Math.min(remaining, effectiveManualBps * stepSec);
      remaining -= manualBricks;
      const autoBricks = Math.min(remaining, (robotBps + suctionBps) * stepSec);
      remaining -= autoBricks;

      const cleanedThisStep = manualBricks + autoBricks;
      const visualThisStep = cleanedThisStep / unitWeight;
      state.totalBricksCleaned += Math.round(cleanedThisStep);

      const figShare = figuresBuiltInZone < cfg.figuresPerZone ? cfg.figureBrickShare : 0;
      const toBox = manualBricks * (1 - figShare);
      const toFig = manualBricks * figShare;

      let stepCash = toBox * boxVal + robotCashPerSec * stepSec + suctionBps * stepSec * boxVal;

      if (toFig > 0) {
        const figId = room.figures[figuresBuiltInZone % room.figures.length];
        const fig = FIGURES[figId];
        if (!state.activeFigure) state.activeFigure = { id: figId, built: 0 };
        state.activeFigure.built += toFig;
        if (state.activeFigure.built >= fig.cost) {
          stepCash += getFigurePayout(state, fig);
          state.figuresCompleted++;
          state.completedFigures[fig.id] = (state.completedFigures[fig.id] || 0) + 1;
          state.activeFigure = null;
          figuresBuiltInZone++;
        }
      }

      // Piezas especiales garantizadas por ladrillos visuales (igual que en game.js)
      for (const typeId of ['silver', 'gold', 'rainbow']) {
        const spec = SPECIAL_BRICKS[typeId];
        if (rIdx < spec.minRoomIndex) continue;
        state.pityCounters[typeId] += visualThisStep;
        if (state.pityCounters[typeId] >= spec.pityEveryVisual) {
          const got = Math.floor(state.pityCounters[typeId] / spec.pityEveryVisual);
          state.pityCounters[typeId] %= spec.pityEveryVisual;
          state.specialBricks[typeId] += got;
          stepCash += got * boxVal * spec.valueMult;
          if (typeId === 'rainbow') state.feverTimer = Math.max(state.feverTimer, spec.feverSeconds);
        }
      }

      state.money += stepCash;
      state.totalMoneyEarned += stepCash;
      zoneEarned += stepCash;

      const spent = tryBuyUpgrades(state, cfg, rIdx);
      zoneSpent += spent;
      totalSpent += spent;
    }

    const zMins = zoneSeconds / 60;
    totalMinutes += zMins;
    zoneLog.push({
      zone: `${room.step} ${room.name}`,
      zoneMin: zMins.toFixed(1),
      cumMin: totalMinutes.toFixed(1),
      earnPerMin: fmtShort(zoneEarned / zMins),
      spendPerMin: fmtShort(zoneSpent / zMins),
      balance: fmtShort(state.money),
      tool: state.equippedTool,
      robots: ROBOTS.reduce((s, r) => s + state.robots[r.id].count, 0),
    });
  }

  console.log(`=== SIMULACIÓN REEQUILIBRADA: PERFIL ${profileName.toUpperCase()} ===`);
  console.table(zoneLog);
  console.log(
    `Total estimado: ${totalMinutes.toFixed(1)} min (${(totalMinutes / 60).toFixed(2)} h) | ` +
    `Ganado: ${fmtShort(state.totalMoneyEarned)} | Gastado: ${fmtShort(totalSpent)} | Saldo final: ${fmtShort(state.money)} | Figuras: ${state.figuresCompleted}\n`
  );
}

function fmtShort(n) {
  if (n >= 1e9) return `$${(n / 1e9).toFixed(2)}B`;
  if (n >= 1e6) return `$${(n / 1e6).toFixed(2)}M`;
  if (n >= 1e3) return `$${(n / 1e3).toFixed(1)}k`;
  return `$${Math.round(n)}`;
}

function tryBuyUpgrades(state, cfg, roomIdx) {
  let spent = 0;
  for (let pass = 0; pass < 3; pass++) {
    let bought = false;
    // 1. Siguiente herramienta
    for (const t of TOOLS) {
      if (state.ownedTools[t.id]) continue;
      if (t.minRoomIndex && roomIdx < t.minRoomIndex) continue;
      const p = getPrice(state, t.price);
      if (state.money >= p * cfg.buyThreshold) {
        state.money -= p; spent += p; state.ownedTools[t.id] = true; state.equippedTool = t.id; bought = true; break;
      }
    }
    if (bought) continue;

    // 2. Robots y maquinaria
    if (cfg.useAutomation) {
      for (const r of ROBOTS) {
        if (roomIdx < r.minRoomIndex) continue;
        const cnt = state.robots[r.id].count;
        if (cnt < Math.min(r.maxUnits, cfg.maxRobotsPerType)) {
          const cost = getPrice(state, r.unitCosts[cnt]);
          if (state.money >= cost * cfg.buyThreshold) {
            state.money -= cost; spent += cost; state.robots[r.id].count++; bought = true; break;
          }
        }
      }
      if (bought) continue;
      for (const m of MACHINERY) {
        if (roomIdx < m.minRoomIndex) continue;
        const lv = state.machinery[m.id];
        if (lv < m.costs.length) {
          const cost = getPrice(state, m.costs[lv]);
          if (state.money >= cost * cfg.buyThreshold) {
            state.money -= cost; spent += cost; state.machinery[m.id]++; bought = true; break;
          }
        }
      }
      if (bought) continue;
    }

    // 3. Mejoras de herramienta equipada
    const eq = TOOLS.find((t) => t.id === state.equippedTool);
    if (eq) {
      for (const u of eq.upgrades) {
        const key = `${eq.id}:${u.id}`;
        const lv = state.toolUpgrades[key] || 0;
        if (lv < u.costs.length) {
          const cost = getPrice(state, u.costs[lv]);
          if (state.money >= cost * cfg.buyThreshold) {
            state.money -= cost; spent += cost; state.toolUpgrades[key] = lv + 1; bought = true; break;
          }
        }
      }
    }
    if (bought) continue;

    // 4. Mejoras de personaje / Red Logística Global
    for (const u of CHAR_UPGRADES) {
      const lv = state.charUpgrades[u.id] || 0;
      if (lv < u.costs.length) {
        const cost = getPrice(state, u.costs[lv]);
        if (state.money >= cost * cfg.buyThreshold) {
          state.money -= cost; spent += cost; state.charUpgrades[u.id] = lv + 1; bought = true; break;
        }
      }
    }
    if (!bought) break;
  }
  return spent;
}

testNotifications();
testAllZoneLayouts();
runUnitTests();

simulateProfile('Casual', {
  aimEfficiency: 0.45, activeUptime: 0.72, figuresPerZone: 1, figureBrickShare: 0.25,
  useAutomation: true, maxRobotsPerType: 2, buyThreshold: 1.35,
});
simulateProfile('Equilibrado', {
  aimEfficiency: 0.65, activeUptime: 0.85, figuresPerZone: 2, figureBrickShare: 0.35,
  useAutomation: true, maxRobotsPerType: 3, buyThreshold: 1.1,
});
simulateProfile('Optimizador', {
  aimEfficiency: 0.85, activeUptime: 0.95, figuresPerZone: 3, figureBrickShare: 0.45,
  useAutomation: true, maxRobotsPerType: 4, buyThreshold: 1.0,
});
