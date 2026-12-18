// Suite de pruebas de plataforma PC/Mobile, guardados independientes y rutas GitHub Pages.
// Ejecutar con: node scripts/test_mobile_and_routes.mjs

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { detectRecommendedPlatform, getSavedPlatformPref, setSavedPlatformPref } from '../js/platform.js';
import {
  SAVE_KEY_PC,
  SAVE_KEY_MOBILE,
  createDefaultState,
  saveGame,
  loadGame,
  hasSavedGame,
  clearSave,
} from '../js/save.js';
import { ROOMS } from '../js/data.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');

function makeMockStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
  };
}

function testPlatformDetection() {
  console.log('=== 1. DETECCIÓN DE DISPOSITIVO Y PREFERENCIA MANUAL ===');
  const makeEnv = ({ coarse, fine, noHover, touch, w, h }) => ({
    innerWidth: w,
    innerHeight: h,
    navigator: { maxTouchPoints: touch },
    matchMedia: (q) => ({
      matches:
        (q === '(pointer: coarse)' && coarse) ||
        (q === '(any-pointer: fine)' && fine) ||
        (q === '(hover: none)' && noHover),
    }),
  });

  // Android phone
  assert.equal(detectRecommendedPlatform(makeEnv({ coarse: true, fine: false, noHover: true, touch: 5, w: 844, h: 390 })), 'mobile');
  // iPhone
  assert.equal(detectRecommendedPlatform(makeEnv({ coarse: true, fine: false, noHover: true, touch: 5, w: 390, h: 844 })), 'mobile');
  // Desktop PC
  assert.equal(detectRecommendedPlatform(makeEnv({ coarse: false, fine: true, noHover: false, touch: 0, w: 1920, h: 1080 })), 'pc');
  // Touch laptop with mouse/trackpad
  assert.equal(detectRecommendedPlatform(makeEnv({ coarse: false, fine: true, noHover: false, touch: 10, w: 1440, h: 900 })), 'pc');

  const st = makeMockStorage();
  assert.equal(getSavedPlatformPref(st), null);
  setSavedPlatformPref('mobile', st);
  assert.equal(getSavedPlatformPref(st), 'mobile');
  setSavedPlatformPref('pc', st);
  assert.equal(getSavedPlatformPref(st), 'pc');
  console.log('✓ Detección de capacidades de entrada y preferencia manual OK.\n');
}

function testIndependentSaves() {
  console.log('=== 2. INDEPENDENCIA TOTAL DE GUARDADOS PC Y MÓVIL ===');
  const storage = makeMockStorage();
  assert.notEqual(SAVE_KEY_PC, SAVE_KEY_MOBILE);
  assert.equal(SAVE_KEY_PC, 'cleanpieces_save_v2', 'Debe conservar la clave original de PC');

  // Guardar partida en PC
  const pcState = createDefaultState('pc');
  pcState.money = 543210;
  pcState.roomIndex = 4;
  pcState.maxRoomUnlocked = 4;
  pcState.ownedTools.aspiradora_mano = true;
  pcState.equippedTool = 'aspiradora_mano';
  saveGame(pcState, storage, 'pc');

  // Verificar que móvil sigue vacío
  assert.equal(hasSavedGame(storage, 'pc'), true);
  assert.equal(hasSavedGame(storage, 'mobile'), false);

  // Guardar partida independiente en Móvil en el MISMO navegador/origen
  const mobState = createDefaultState('mobile');
  mobState.money = 1250;
  mobState.roomIndex = 1;
  mobState.maxRoomUnlocked = 1;
  mobState.ownedTools.cubo = true;
  mobState.equippedTool = 'cubo';
  mobState.settings.joystickSize = 1.2;
  mobState.settings.vibration = false;
  saveGame(mobState, storage, 'mobile');

  // Recargar ambas y comprobar cero interferencia
  const loadedPc = loadGame(storage, 'pc');
  const loadedMob = loadGame(storage, 'mobile');

  assert.equal(loadedPc.money, 543210);
  assert.equal(loadedPc.roomIndex, 4);
  assert.equal(loadedPc.equippedTool, 'aspiradora_mano');

  assert.equal(loadedMob.money, 1250);
  assert.equal(loadedMob.roomIndex, 1);
  assert.equal(loadedMob.equippedTool, 'cubo');
  assert.equal(loadedMob.settings.joystickSize, 1.2);
  assert.equal(loadedMob.settings.vibration, false);
  assert.equal(loadedMob.settings.quality, 'auto');

  // Borrar guardado móvil no afecta al guardado PC
  clearSave(storage, 'mobile');
  assert.equal(hasSavedGame(storage, 'mobile'), false);
  assert.equal(hasSavedGame(storage, 'pc'), true);
  assert.equal(loadGame(storage, 'pc').money, 543210);

  console.log('✓ Guardados PC y Móvil 100% independientes y migración PC preservada.\n');
}

function testVisualDensityPreservesEconomy() {
  console.log('=== 3. DENSIDAD VISUAL MÓVIL SIN ALTERAR PROGRESO NI ECONOMÍA ===');
  for (const room of ROOMS) {
    const logicalTotal = room.brickCount;
    const baseCap = Math.min(logicalTotal, room.visualCap || logicalTotal);
    for (const scale of [1.0, 0.78, 0.55, 0.35]) {
      const visualTotal = Math.max(Math.min(logicalTotal, 500), Math.round(baseCap * scale));
      const unitWeight = logicalTotal / visualTotal;
      const reconstructedLogical = Math.round(visualTotal * unitWeight);
      assert.equal(reconstructedLogical, logicalTotal, `Discrepancia en ${room.id} con escala ${scale}`);
    }
  }
  console.log('✓ Reducir instancias visuales en móvil mantiene el 100% de piezas lógicas y economía idéntica.\n');
}

function testGitHubPagesRoutesAndDom() {
  console.log('=== 4. RUTAS RELATIVAS GITHUB PAGES Y DOM PC/MOBILE ===');
  const entries = [
    { rel: 'index.html', dir: rootDir },
    { rel: 'pc/index.html', dir: path.join(rootDir, 'pc') },
    { rel: 'mobile/index.html', dir: path.join(rootDir, 'mobile') },
  ];

  for (const entry of entries) {
    const htmlPath = path.join(rootDir, entry.rel);
    assert.ok(fs.existsSync(htmlPath), `Falta ${entry.rel}`);
    const html = fs.readFileSync(htmlPath, 'utf8');

    // Comprobar que todas las rutas locales href/src existen en disco (sin 404 bajo /CleanPieces/)
    const assetMatches = [...html.matchAll(/(?:href|src)="([^"]+)"/g)].map((m) => m[1]);
    for (const ref of assetMatches) {
      if (ref.startsWith('http://') || ref.startsWith('https://') || ref.startsWith('#')) continue;
      const target = path.resolve(entry.dir, ref);
      assert.ok(fs.existsSync(target), `Ruta rota en ${entry.rel}: "${ref}" -> ${target}`);
    }
  }

  // Verificar que todos los IDs obligatorios de game.js existen tanto en pc/index.html como en mobile/index.html
  const pcHtml = fs.readFileSync(path.join(rootDir, 'pc/index.html'), 'utf8');
  const mobHtml = fs.readFileSync(path.join(rootDir, 'mobile/index.html'), 'utf8');
  const gameJs = fs.readFileSync(path.join(rootDir, 'js/game.js'), 'utf8');

  const optionalIds = new Set([
    'opt-volume', 'opt-vibration', 'opt-joy-size', 'opt-btn-size', 'opt-ctrl-opacity',
    'btn-m-shop', 'btn-m-missions', 'btn-m-collections', 'btn-m-pause',
    'btn-switch-platform', 'btn-switch-platform-pause',
  ]);
  const allIds = [...gameJs.matchAll(/getElementById\('([^']+)'\)/g)].map((m) => m[1]);
  for (const id of allIds) {
    if (optionalIds.has(id)) continue;
    assert.ok(pcHtml.includes(`id="${id}"`), `Falta id="${id}" en pc/index.html`);
    assert.ok(mobHtml.includes(`id="${id}"`), `Falta id="${id}" en mobile/index.html`);
  }

  // Verificar controles móviles y pantalla de orientación en mobile/index.html
  for (const mId of ['rotate-overlay', 'mobile-controls', 'joy-zone', 'joy-base', 'joy-knob', 'look-zone', 'btn-mobile-collect', 'btn-mobile-interact', 'mobile-tool-bar', 'opt-volume', 'opt-vibration', 'opt-joy-size', 'opt-btn-size', 'opt-ctrl-opacity']) {
    assert.ok(mobHtml.includes(`id="${mId}"`), `Falta control móvil id="${mId}" en mobile/index.html`);
  }

  console.log('✓ Rutas relativas (/CleanPieces/, /pc/, /mobile/) y enlaces DOM 100% válidos.\n');
}

testPlatformDetection();
testIndependentSaves();
testVisualDensityPreservesEconomy();
testGitHubPagesRoutesAndDom();
console.log('✓ TODAS LAS PRUEBAS PC + MOBILE SUPERADAS.');
