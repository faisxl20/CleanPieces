// Módulo centralizado de economía y progresión de CleanPieces 2.0.
// Compartido entre el juego en navegador y el simulador económico en Node.js.

import { ROOMS, TOOLS, CHAR_UPGRADES, ROBOTS, MACHINERY, COLLECTIONS, SPECIAL_BRICKS } from './data.js';

export function hasBlessing(state, id) {
  return Boolean(state.blessing && state.blessing.id === id);
}

export function getToolLevel(state, toolId, upgId) {
  return (state.toolUpgrades && state.toolUpgrades[`${toolId}:${upgId}`]) || 0;
}

export function getRobotCount(state, robotId) {
  return (state.robots && state.robots[robotId] && state.robots[robotId].count) || 0;
}

export function getRobotLevel(state, robotId, upgId) {
  return (state.robots && state.robots[robotId] && state.robots[robotId].upgrades && state.robots[robotId].upgrades[upgId]) || 0;
}

export function getMachineryLevel(state, machId) {
  return (state.machinery && state.machinery[machId]) || 0;
}

export function getCompletedCollections(state) {
  const done = state.completedFigures || {};
  return COLLECTIONS.filter((col) => col.figures.every((fid) => Boolean(done[fid])));
}

export function getCollectionBonuses(state) {
  const bonuses = {
    pickupSpeed: 0,
    boxValue: 0,
    moveSpeed: 0,
    robotSpeed: 0,
    figureMult: 0,
    automationEff: 0,
    specialBonus: 0,
  };
  for (const col of getCompletedCollections(state)) {
    for (const [k, v] of Object.entries(col.bonus)) {
      if (k in bonuses) bonuses[k] += v;
    }
  }
  return bonuses;
}

export function getPrestigeBonuses(state) {
  const pts = (state.prestige && state.prestige.points) || 0;
  return {
    points: pts,
    valueMult: 1 + pts * 0.18,
    automationMult: 1 + pts * 0.14,
    buildSpeedMult: 1 + pts * 0.14,
    capMult: 1 + pts * 0.1,
  };
}

export function calculatePrestigeGain(state) {
  // Desbloqueado al alcanzar Megafábrica (índice 6) o superior
  const unlocked = (state.maxRoomUnlocked || 0) >= 6;
  if (!unlocked) return 0;
  const moneyScore = Math.floor(Math.sqrt(Math.max(0, state.totalMoneyEarned || 0) / 180000));
  const figScore = Math.floor((state.figuresCompleted || 0) * 0.5);
  const roomScore = Math.max(0, (state.maxRoomUnlocked || 0) - 5) * 2;
  const raw = Math.max(1, moneyScore + figScore + roomScore);
  const already = (state.prestige && state.prestige.points) || 0;
  return Math.max(1, Math.round(raw * 0.65) - Math.floor(already * 0.25));
}

export function getPrice(state, basePrice) {
  let p = basePrice;
  if (hasBlessing(state, 'descuento')) p *= 0.7;
  return Math.max(1, Math.round(p));
}

export function canAffordSpecial(state, req) {
  if (!req) return true;
  const inv = state.specialBricks || { silver: 0, gold: 0, rainbow: 0 };
  for (const [k, qty] of Object.entries(req)) {
    if ((inv[k] || 0) < qty) return false;
  }
  return true;
}

export function spendSpecial(state, req) {
  if (!req) return;
  if (!state.specialBricks) state.specialBricks = { silver: 0, gold: 0, rainbow: 0 };
  for (const [k, qty] of Object.entries(req)) {
    state.specialBricks[k] = Math.max(0, (state.specialBricks[k] || 0) - qty);
  }
}

export function getToolStats(state, toolId = state.equippedTool) {
  const t = TOOLS.find((x) => x.id === toolId) || TOOLS[0];
  const capLv = getToolLevel(state, t.id, 'cap');
  const secUpg = t.upgrades[1];
  const secLv = getToolLevel(state, t.id, secUpg.id);
  const specUpg = t.upgrades[2];
  const specLv = getToolLevel(state, t.id, specUpg.id);

  const colB = getCollectionBonuses(state);
  const prest = getPrestigeBonuses(state);
  const feverMult = (state.feverTimer || 0) > 0 ? 1.25 : 1.0;

  let cap = (t.baseCap + capLv * t.upgrades[0].perLevel) * prest.capMult;
  if (hasBlessing(state, 'bolsillos')) cap *= 2;
  if (hasBlessing(state, 'arquitecto')) cap *= 3;

  const charReachMult = 1 + ((state.charUpgrades && state.charUpgrades.reach) || 0) * 0.16;
  const blessReachMult = hasBlessing(state, 'iman') ? 1.5 : 1;

  let reach = t.baseReach * charReachMult * blessReachMult;
  let radius = t.baseRadius * charReachMult * blessReachMult;
  let batch = t.baseBatch;
  let cooldown = t.baseCooldown / (1 + colB.pickupSpeed) / feverMult;
  let coneDotMin = 0.25;
  let autoDepositRatio = t.baseAutoDeposit || 0;

  if (secUpg.id === 'speed') {
    cooldown = cooldown / (1 + secLv * secUpg.perLevel);
  } else {
    batch += secLv * secUpg.perLevel;
    radius *= 1 + secLv * 0.16;
    reach *= 1 + secLv * 0.11;
  }

  if (t.id === 'escoba' && specLv > 0) {
    cooldown *= Math.pow(0.85, specLv);
  }
  if (t.id === 'aspiradora_mano' && specLv > 0) {
    radius *= 1 + specLv * 0.28;
    coneDotMin = Math.max(-0.1, 0.25 - specLv * 0.1);
  }
  if (t.id === 'colector_orbital' && specLv > 0) {
    autoDepositRatio = Math.min(0.7, autoDepositRatio + specLv * specUpg.perLevel);
  }

  return {
    tool: t,
    cap: Math.round(cap),
    reach,
    radius,
    batch: Math.round(batch),
    cooldown: Math.max(0.025, cooldown),
    coneDotMin,
    specLv,
    autoDepositRatio,
  };
}

export function getMoveSpeed(state, isUsingTool = false) {
  const colB = getCollectionBonuses(state);
  const feverMult = (state.feverTimer || 0) > 0 ? 1.25 : 1.0;
  let sp = 4.9 * (1 + ((state.charUpgrades && state.charUpgrades.moveSpeed) || 0) * 0.14 + colB.moveSpeed) * feverMult;
  if (state.equippedTool === 'escoba' && isUsingTool) {
    sp *= 1 + getToolLevel(state, 'escoba', 'momentum') * 0.1;
  }
  if (state.equippedTool === 'aspiradora_industrial') {
    sp *= 1 + getToolLevel(state, 'aspiradora_industrial', 'turbo_cart') * 0.12;
  }
  if (hasBlessing(state, 'botas')) sp *= 1.45;
  if (hasBlessing(state, 'arquitecto')) sp *= 2.0;
  return sp;
}

export function getBuildRate(state) {
  const roomScale = [1, 3.2, 8.5, 19, 40, 82, 170, 340][state.roomIndex] || 1;
  const pressLv = getMachineryLevel(state, 'assembly_press');
  const logLv = (state.charUpgrades && state.charUpgrades.logisticsNet) || 0;
  const prest = getPrestigeBonuses(state);
  let rate =
    45 *
    roomScale *
    (1 + ((state.charUpgrades && state.charUpgrades.buildSpeed) || 0) * 0.35 + pressLv * 0.3 + logLv * 0.12) *
    prest.buildSpeedMult;
  if (hasBlessing(state, 'maestro')) rate *= 2;
  if (hasBlessing(state, 'arquitecto')) rate *= 1.65;
  return rate;
}

export function getBoxValuePerBrick(state, sourceToolId = state.equippedTool) {
  const room = ROOMS[state.roomIndex] || ROOMS[0];
  const colB = getCollectionBonuses(state);
  const prest = getPrestigeBonuses(state);
  const hopperLv = getMachineryLevel(state, 'hopper');
  const convLv = getMachineryLevel(state, 'conveyor');
  const sortStLv = getMachineryLevel(state, 'sorter_station');
  const feverMult = (state.feverTimer || 0) > 0 ? 1.25 : 1.0;

  // Consolidación aditiva controlada de bonos de taller, colección, maquinaria y herramienta
  // Evita la explosión multiplicativa en cascada (×30..×60) en zonas avanzadas.
  let additiveBonus = 1.0;
  additiveBonus += ((state.charUpgrades && state.charUpgrades.boxBonus) || 0) * 0.12;
  additiveBonus += colB.boxValue;
  additiveBonus += hopperLv * 0.1 + convLv * 0.08 + sortStLv * 0.12;

  if (room.colorZoneBonus && (sortStLv > 0 || sourceToolId === 'cubo' || sourceToolId === 'canon_magnetico')) {
    additiveBonus += room.colorZoneBonus;
  }

  if (sourceToolId === 'mano') {
    additiveBonus += getToolLevel(state, 'mano', 'precision') * 0.14;
  } else if (sourceToolId === 'cubo') {
    additiveBonus += getToolLevel(state, 'cubo', 'sort') * 0.15;
  } else if (sourceToolId === 'canon_magnetico') {
    additiveBonus += getToolLevel(state, 'canon_magnetico', 'pulse') * 0.18;
  } else if (sourceToolId === 'colector_orbital') {
    additiveBonus += getToolLevel(state, 'colector_orbital', 'uplink') * 0.12;
  }

  // Factores multiplicativos externos acotados (bendición única, prestigio y fiebre temporal)
  let externalMult = prest.valueMult * feverMult;
  if (hasBlessing(state, 'caja_oro')) externalMult *= 1.35;
  if (hasBlessing(state, 'radar')) externalMult *= 1.15;
  if (hasBlessing(state, 'arquitecto')) externalMult *= 1.5;

  return room.brickValue * additiveBonus * externalMult;
}

export function getFigureMultiplier(state) {
  const room = ROOMS[state.roomIndex] || ROOMS[0];
  const colB = getCollectionBonuses(state);
  const pressLv = getMachineryLevel(state, 'assembly_press');
  let mult =
    2.5 +
    ((state.charUpgrades && state.charUpgrades.figureBonus) || 0) * 0.25 +
    colB.figureMult +
    pressLv * 0.2 +
    (room.figureBonus || 0);
  if (hasBlessing(state, 'coleccionista')) mult += 1.0;
  return Number(mult.toFixed(2));
}

export function getFigurePayout(state, fig) {
  const room = ROOMS[state.roomIndex] || ROOMS[0];
  const prest = getPrestigeBonuses(state);
  let payout = fig.cost * room.brickValue * getFigureMultiplier(state) * prest.valueMult;
  if (hasBlessing(state, 'radar')) payout *= 1.15;
  if (hasBlessing(state, 'arquitecto')) payout *= 1.5;
  return Math.round(payout);
}

export function getSpecialChance(state, typeId, toolId = state.equippedTool) {
  const spec = SPECIAL_BRICKS[typeId];
  const room = ROOMS[state.roomIndex] || ROOMS[0];
  if (!spec || state.roomIndex < spec.minRoomIndex) return 0;

  const tool = TOOLS.find((t) => t.id === toolId);
  const colB = getCollectionBonuses(state);
  const sortStLv = getMachineryLevel(state, 'sorter_station');
  const senseLv = (state.charUpgrades && state.charUpgrades.specialSense) || 0;

  let mult = 1 + senseLv * 0.22 + sortStLv * 0.15 + colB.specialBonus + (room.specialChanceBonus || 0);
  if (tool && tool.specialFindMult) mult *= tool.specialFindMult;
  if (toolId === 'mano') mult *= 1 + getToolLevel(state, 'mano', 'precision') * 0.35;
  if (toolId === 'canon_magnetico') mult *= 1 + getToolLevel(state, 'canon_magnetico', 'pulse') * 0.25;

  return Math.min(0.22, spec.baseChance * mult);
}

export function getRobotStats(state, robotId) {
  const def = ROBOTS.find((r) => r.id === robotId);
  if (!def) return null;
  const room = ROOMS[state.roomIndex] || ROOMS[0];
  const colB = getCollectionBonuses(state);
  const prest = getPrestigeBonuses(state);
  const hopperLv = getMachineryLevel(state, 'hopper');
  const convLv = getMachineryLevel(state, 'conveyor');

  const spLv = getRobotLevel(state, robotId, 'speed');
  const capLv = getRobotLevel(state, robotId, 'cap');
  const rngLv = getRobotLevel(state, robotId, 'range');
  const effLv = getRobotLevel(state, robotId, 'efficiency');

  const logLv = (state.charUpgrades && state.charUpgrades.logisticsNet) || 0;
  const autoGlobal = (1 + colB.automationEff + (room.automationBonus || 0) + logLv * 0.14) * prest.automationMult;
  const speed = def.baseSpeed * (1 + spLv * def.upgrades[0].perLevel + colB.robotSpeed + convLv * 0.24) * Math.sqrt(autoGlobal);
  const cap = Math.round((def.baseCap + capLv * def.upgrades[1].perLevel) * (1 + hopperLv * 0.25) * autoGlobal);
  const range = def.baseRange * (1 + rngLv * def.upgrades[2].perLevel);
  const cycleSec = Math.max(0.35, def.baseCycleSec / ((1 + spLv * 0.18 + convLv * 0.2) * autoGlobal));
  const valueMult = def.valueMult + effLv * (def.upgrades[3].perLevel * 0.65);
  const directDeposit = convLv > 0 || (robotId === 'industrial' && effLv > 0);

  return { def, speed, cap, range, cycleSec, valueMult, directDeposit };
}

export function getSuctionNetRate(state) {
  const lv = getMachineryLevel(state, 'suction_net');
  if (lv <= 0) return 0;
  const def = MACHINERY.find((m) => m.id === 'suction_net');
  const colB = getCollectionBonuses(state);
  const prest = getPrestigeBonuses(state);
  const room = ROOMS[state.roomIndex] || ROOMS[0];
  const logLv = (state.charUpgrades && state.charUpgrades.logisticsNet) || 0;
  const base = def.bricksPerSec[Math.min(lv - 1, def.bricksPerSec.length - 1)] || 0;
  return Math.round(base * (1 + colB.automationEff + (room.automationBonus || 0) + logLv * 0.14) * prest.automationMult);
}
