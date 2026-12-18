// Sistema robusto de guardado local versionado e INDEPENDIENTE por plataforma (PC vs Móvil).
// Conserva intacta la clave original de PC ('cleanpieces_save_v2') y usa una clave separada para móvil
// ('cleanpieces_save_mobile_v2') para que nunca se sobrescriban aunque se usen en el mismo navegador.

import { ROOMS, TOOLS, CHAR_UPGRADES, ROBOTS, MACHINERY } from './data.js';

export const SAVE_KEY_PC = 'cleanpieces_save_v2';
export const SAVE_KEY_MOBILE = 'cleanpieces_save_mobile_v2';
export const SAVE_KEY = SAVE_KEY_PC; // Compatibilidad retroactiva
export const SAVE_VERSION = 2;

export function getSaveKeyForPlatform(platform = 'pc') {
  return platform === 'mobile' ? SAVE_KEY_MOBILE : SAVE_KEY_PC;
}

export function createDefaultState(platform = 'pc') {
  const charUpgrades = {};
  for (const u of CHAR_UPGRADES) charUpgrades[u.id] = 0;

  const robots = {};
  for (const r of ROBOTS) {
    robots[r.id] = { count: 0, upgrades: { speed: 0, cap: 0, range: 0, efficiency: 0 } };
  }

  const machinery = {};
  for (const m of MACHINERY) machinery[m.id] = 0;

  return {
    version: SAVE_VERSION,
    platform: platform === 'mobile' ? 'mobile' : 'pc',
    roomIndex: 0,
    maxRoomUnlocked: 0,
    roomProgress: {},
    money: 0,
    totalMoneyEarned: 0,
    carried: 0,
    equippedTool: 'mano',
    ownedTools: { mano: true },
    toolUpgrades: {},
    charUpgrades,
    robots,
    machinery,
    specialBricks: { silver: 0, gold: 0, rainbow: 0 },
    specialStats: { silver: 0, gold: 0, rainbow: 0 },
    pityCounters: { silver: 0, gold: 0, rainbow: 0 },
    feverTimer: 0,
    activeFigure: null,
    completedFigures: {},
    figuresCompleted: 0,
    totalBricksCleaned: 0,
    robotBricksCleaned: 0,
    machineryBricksCleaned: 0,
    colorCleaned: [0, 0, 0, 0, 0, 0, 0, 0],
    toolCleaned: {},
    goldenRoomIndex: Math.floor(Math.random() * Math.min(4, ROOMS.length)),
    goldenFound: false,
    blessing: null,
    roomUnlockedAnnounced: false,
    missions: {
      mainIndex: 0,
      completedMain: {},
      completedSecondary: {},
      activeChallenge: null,
      challengesCompleted: 0,
    },
    prestige: {
      count: 0,
      points: 0,
    },
    settings: {
      sensitivity: 1.0,
      sound: true,
      volume: 1.0,
      quality: platform === 'mobile' ? 'auto' : 'high', // 'auto' | 'high' | 'medium' | 'low'
      vibration: true,
      joystickSize: 1.0,
      buttonSize: 1.0,
      controlsOpacity: 0.85,
    },
    playTimeSeconds: 0,
    lastSavedAt: Date.now(),
  };
}

export function validateAndMigrateState(raw, platform = 'pc') {
  const base = createDefaultState(platform);
  if (!raw || typeof raw !== 'object') return base;

  const safeNum = (v, fallback = 0, min = 0) =>
    typeof v === 'number' && Number.isFinite(v) ? Math.max(min, v) : fallback;

  base.platform = platform === 'mobile' ? 'mobile' : 'pc';
  base.roomIndex = Math.min(ROOMS.length - 1, Math.max(0, Math.floor(safeNum(raw.roomIndex, 0))));
  base.maxRoomUnlocked = Math.min(ROOMS.length - 1, Math.max(base.roomIndex, Math.floor(safeNum(raw.maxRoomUnlocked, base.roomIndex))));
  base.money = safeNum(raw.money, 0);
  base.totalMoneyEarned = Math.max(base.money, safeNum(raw.totalMoneyEarned, 0));
  base.carried = Math.floor(safeNum(raw.carried, 0));

  if (raw.ownedTools && typeof raw.ownedTools === 'object') {
    for (const t of TOOLS) {
      if (raw.ownedTools[t.id]) base.ownedTools[t.id] = true;
    }
  }
  base.ownedTools.mano = true;
  base.equippedTool = base.ownedTools[raw.equippedTool] ? raw.equippedTool : 'mano';

  if (raw.toolUpgrades && typeof raw.toolUpgrades === 'object') {
    for (const [k, v] of Object.entries(raw.toolUpgrades)) {
      base.toolUpgrades[k] = Math.floor(safeNum(v, 0));
    }
  }

  if (raw.charUpgrades && typeof raw.charUpgrades === 'object') {
    for (const u of CHAR_UPGRADES) {
      base.charUpgrades[u.id] = Math.min(u.costs.length, Math.floor(safeNum(raw.charUpgrades[u.id], 0)));
    }
  }

  if (raw.robots && typeof raw.robots === 'object') {
    for (const r of ROBOTS) {
      const rr = raw.robots[r.id];
      if (rr && typeof rr === 'object') {
        base.robots[r.id].count = Math.min(r.maxUnits, Math.floor(safeNum(rr.count, 0)));
        if (rr.upgrades && typeof rr.upgrades === 'object') {
          for (const upg of r.upgrades) {
            base.robots[r.id].upgrades[upg.id] = Math.min(upg.costs.length, Math.floor(safeNum(rr.upgrades[upg.id], 0)));
          }
        }
      }
    }
  }

  if (raw.machinery && typeof raw.machinery === 'object') {
    for (const m of MACHINERY) {
      base.machinery[m.id] = Math.min(m.costs.length, Math.floor(safeNum(raw.machinery[m.id], 0)));
    }
  }

  if (raw.specialBricks && typeof raw.specialBricks === 'object') {
    base.specialBricks.silver = Math.floor(safeNum(raw.specialBricks.silver, 0));
    base.specialBricks.gold = Math.floor(safeNum(raw.specialBricks.gold, 0));
    base.specialBricks.rainbow = Math.floor(safeNum(raw.specialBricks.rainbow, 0));
  }
  if (raw.specialStats && typeof raw.specialStats === 'object') {
    base.specialStats.silver = Math.floor(safeNum(raw.specialStats.silver, 0));
    base.specialStats.gold = Math.floor(safeNum(raw.specialStats.gold, 0));
    base.specialStats.rainbow = Math.floor(safeNum(raw.specialStats.rainbow, 0));
  }
  if (raw.pityCounters && typeof raw.pityCounters === 'object') {
    base.pityCounters.silver = Math.floor(safeNum(raw.pityCounters.silver, 0));
    base.pityCounters.gold = Math.floor(safeNum(raw.pityCounters.gold, 0));
    base.pityCounters.rainbow = Math.floor(safeNum(raw.pityCounters.rainbow, 0));
  }

  if (raw.roomProgress && typeof raw.roomProgress === 'object') {
    for (const room of ROOMS) {
      const rp = raw.roomProgress[room.id];
      if (rp && typeof rp === 'object') {
        base.roomProgress[room.id] = {
          cleaned: Math.min(room.brickCount, Math.floor(safeNum(rp.cleaned, 0))),
          total: room.brickCount,
          completed: Boolean(rp.completed),
        };
      }
    }
  }

  if (raw.activeFigure && typeof raw.activeFigure === 'object' && typeof raw.activeFigure.id === 'string') {
    base.activeFigure = {
      id: raw.activeFigure.id,
      built: Math.floor(safeNum(raw.activeFigure.built, 0)),
    };
  }

  if (raw.completedFigures && typeof raw.completedFigures === 'object') {
    for (const [k, v] of Object.entries(raw.completedFigures)) {
      const n = Math.floor(safeNum(v, 0));
      if (n > 0) base.completedFigures[k] = n;
    }
  }

  base.figuresCompleted = Math.floor(safeNum(raw.figuresCompleted, 0));
  base.totalBricksCleaned = Math.floor(safeNum(raw.totalBricksCleaned, 0));
  base.robotBricksCleaned = Math.floor(safeNum(raw.robotBricksCleaned, 0));
  base.machineryBricksCleaned = Math.floor(safeNum(raw.machineryBricksCleaned, 0));

  if (Array.isArray(raw.colorCleaned) && raw.colorCleaned.length === 8) {
    base.colorCleaned = raw.colorCleaned.map((x) => Math.floor(safeNum(x, 0)));
  }
  if (raw.toolCleaned && typeof raw.toolCleaned === 'object') {
    for (const [k, v] of Object.entries(raw.toolCleaned)) {
      base.toolCleaned[k] = Math.floor(safeNum(v, 0));
    }
  }

  base.goldenRoomIndex = Math.min(ROOMS.length - 1, Math.floor(safeNum(raw.goldenRoomIndex, 0)));
  base.goldenFound = Boolean(raw.goldenFound);
  base.blessing = raw.blessing && typeof raw.blessing === 'object' && raw.blessing.id ? raw.blessing : null;

  if (raw.missions && typeof raw.missions === 'object') {
    base.missions.mainIndex = Math.floor(safeNum(raw.missions.mainIndex, 0));
    base.missions.completedMain = raw.missions.completedMain && typeof raw.missions.completedMain === 'object' ? { ...raw.missions.completedMain } : {};
    base.missions.completedSecondary = raw.missions.completedSecondary && typeof raw.missions.completedSecondary === 'object' ? { ...raw.missions.completedSecondary } : {};
    base.missions.challengesCompleted = Math.floor(safeNum(raw.missions.challengesCompleted, 0));
    base.missions.activeChallenge = null;
  }

  if (raw.prestige && typeof raw.prestige === 'object') {
    base.prestige.count = Math.floor(safeNum(raw.prestige.count, 0));
    base.prestige.points = Math.floor(safeNum(raw.prestige.points, 0));
  }

  if (raw.settings && typeof raw.settings === 'object') {
    base.settings.sensitivity = Math.min(2.2, Math.max(0.4, safeNum(raw.settings.sensitivity, 1.0, 0.4)));
    base.settings.sound = raw.settings.sound !== false;
    base.settings.volume = Math.min(1.0, Math.max(0, safeNum(raw.settings.volume, 1.0, 0)));
    base.settings.quality = ['auto', 'high', 'medium', 'low'].includes(raw.settings.quality)
      ? raw.settings.quality
      : (platform === 'mobile' ? 'auto' : 'high');
    base.settings.vibration = raw.settings.vibration !== false;
    base.settings.joystickSize = Math.min(1.4, Math.max(0.75, safeNum(raw.settings.joystickSize, 1.0, 0.75)));
    base.settings.buttonSize = Math.min(1.35, Math.max(0.8, safeNum(raw.settings.buttonSize, 1.0, 0.8)));
    base.settings.controlsOpacity = Math.min(1.0, Math.max(0.35, safeNum(raw.settings.controlsOpacity, 0.85, 0.35)));
  }

  base.playTimeSeconds = safeNum(raw.playTimeSeconds, 0);
  base.lastSavedAt = safeNum(raw.lastSavedAt, Date.now());
  base.version = SAVE_VERSION;
  return base;
}

export function saveGame(state, storage = typeof localStorage !== 'undefined' ? localStorage : null, platform = null) {
  if (!storage) return false;
  const plat = platform || (state && state.platform) || 'pc';
  const key = getSaveKeyForPlatform(plat);
  try {
    const payload = { ...state, platform: plat, version: SAVE_VERSION, lastSavedAt: Date.now() };
    storage.setItem(key, JSON.stringify(payload));
    return true;
  } catch {
    return false;
  }
}

export function loadGame(storage = typeof localStorage !== 'undefined' ? localStorage : null, platform = 'pc') {
  if (!storage) return null;
  const key = getSaveKeyForPlatform(platform);
  try {
    const str = storage.getItem(key);
    if (!str) return null;
    const parsed = JSON.parse(str);
    return validateAndMigrateState(parsed, platform);
  } catch {
    return null;
  }
}

export function hasSavedGame(storage = typeof localStorage !== 'undefined' ? localStorage : null, platform = 'pc') {
  if (!storage) return false;
  const key = getSaveKeyForPlatform(platform);
  try {
    const str = storage.getItem(key);
    if (!str) return false;
    const parsed = JSON.parse(str);
    return Boolean(parsed && typeof parsed === 'object');
  } catch {
    return false;
  }
}

export function clearSave(storage = typeof localStorage !== 'undefined' ? localStorage : null, platform = 'pc') {
  if (!storage) return;
  const key = getSaveKeyForPlatform(platform);
  try {
    storage.removeItem(key);
  } catch {
    // ignore
  }
}

export function exportSaveString(state) {
  const payload = { ...state, version: SAVE_VERSION, lastSavedAt: Date.now() };
  return JSON.stringify(payload, null, 2);
}

export function importSaveString(jsonStr, platform = 'pc') {
  const parsed = JSON.parse(jsonStr);
  if (!parsed || typeof parsed !== 'object') {
    throw new Error('Formato de guardado inválido.');
  }
  return validateAndMigrateState(parsed, platform);
}
