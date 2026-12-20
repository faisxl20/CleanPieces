import assert from 'node:assert/strict';
import { NotificationManager, SpecialRewardNotifier } from '../js/notifications.js';
import { ModalEscapeController } from '../js/escape-controller.js';

console.log('=== 1. ESCAPE CONTEXTUAL Y JERARQUÍA DE MENÚS ===');
{
  let mode = 'playing';
  let activeOverlay = null;
  let pauseOpens = 0;
  let closedLog = [];

  const ctrl = new ModalEscapeController({
    getMode: () => mode,
    getActiveOverlay: () => activeOverlay,
    closeOverlay: (id) => {
      closedLog.push(id);
      activeOverlay = null;
      mode = 'playing';
    },
    openPause: () => {
      pauseOpens++;
      activeOverlay = { id: 'pause', dismissible: true };
      mode = 'pause';
    },
  });

  // Caso B: Tienda abierta -> 1 Escape -> cierra tienda, vuelve a playing, NO abre pausa
  mode = 'modal';
  activeOverlay = { id: 'shop', dismissible: true };
  assert.equal(ctrl.handleEscapeKey({ repeat: false, preventDefault() {} }), 'closed');
  assert.equal(mode, 'playing');
  assert.equal(activeOverlay, null);
  assert.equal(pauseOpens, 0);

  // Segundo Escape consecutivo (ya sin menú) -> abre pausa
  assert.equal(ctrl.handleEscapeKey({ repeat: false, preventDefault() {} }), 'opened_pause');
  assert.equal(mode, 'pause');
  assert.equal(activeOverlay.id, 'pause');
  assert.equal(pauseOpens, 1);

  // Caso C: Pausa/Ajustes abiertos -> Escape -> cierra pausa y vuelve a playing
  assert.equal(ctrl.handleEscapeKey({ repeat: false, preventDefault() {} }), 'closed');
  assert.equal(mode, 'playing');
  assert.equal(activeOverlay, null);

  // Caso D: Resto de modales (misiones, colecciones, figura, prestigio, admin, guía iOS)
  for (const id of ['missions', 'collections', 'figure', 'prestige', 'admin', 'ios-guide']) {
    mode = 'modal';
    activeOverlay = { id, dismissible: true };
    const beforePause = pauseOpens;
    assert.equal(ctrl.handleEscapeKey({ repeat: false, preventDefault() {} }), 'closed');
    assert.equal(mode, 'playing');
    assert.equal(activeOverlay, null);
    assert.equal(pauseOpens, beforePause);
  }

  // Modal de bendición obligatorio -> bloqueado
  mode = 'modal';
  activeOverlay = { id: 'blessing', dismissible: false };
  assert.equal(ctrl.handleEscapeKey({ repeat: false, preventDefault() {} }), 'blocked');
  assert.equal(mode, 'modal');

  // Escape mantenido (repeat: true) -> ignorado
  mode = 'modal';
  activeOverlay = { id: 'shop', dismissible: true };
  assert.equal(ctrl.handleEscapeKey({ repeat: true, preventDefault() {} }), 'ignored');
  assert.equal(mode, 'modal');
  assert.equal(activeOverlay.id, 'shop');

  // Pointer Lock perdido al abrir tienda (mode ya es 'modal') -> NO abre pausa
  const beforePause2 = pauseOpens;
  assert.equal(ctrl.handlePointerLockLost(true, false), false);
  assert.equal(pauseOpens, beforePause2);

  // Pointer Lock perdido jugando + keydown Escape duplicado en el mismo turno -> abre pausa 1 sola vez y NO la cierra
  mode = 'playing';
  activeOverlay = null;
  assert.equal(ctrl.handlePointerLockLost(true, false), true);
  assert.equal(mode, 'pause');
  assert.equal(ctrl.handleEscapeKey({ repeat: false, preventDefault() {} }), 'ignored');
  assert.equal(mode, 'pause');
  // Siguiente Escape real sí cierra pausa
  assert.equal(ctrl.handleEscapeKey({ repeat: false, preventDefault() {} }), 'closed');
  assert.equal(mode, 'playing');

  console.log('✓ Escape contextual, repeat, jerarquía de modales y Pointer Lock 100% verificados.');
}

console.log('\n=== 2. NOTIFICACIONES AGRUPADAS, COLA Y CADUCIDAD ===');
{
  const mgr = new NotificationManager(null, null, {
    maxVisible: 3,
    maxQueue: 4,
    mergeWindowMs: 800,
    holdMs: 2000,
    fadeMs: 300,
  });

  // Recogida masiva de piezas especiales (10.000 eventos)
  let t = 1000;
  for (let i = 0; i < 10000; i++) {
    mgr.recordSpecial('silver', 1, 102, t);
    if (i % 5 === 0) mgr.recordSpecial('gold', 1, 320, t);
    if (i % 50 === 0) mgr.recordSpecial('rainbow', 1, 900, t);
  }
  const sp = mgr.special.getActiveSummary();
  assert.equal(sp.length, 3);
  assert.equal(sp[0].qty, 10000);
  assert.equal(sp[0].cash, 1020000);
  assert.equal(sp[1].qty, 2000);
  assert.equal(sp[1].cash, 640000);
  assert.equal(sp[2].qty, 200);
  assert.equal(sp[2].cash, 180000);

  // Agrupación de depósitos repetidos en ventana de 800 ms
  mgr.push('+$100 (10 piezas en caja)', 'good', {
    nowMs: t,
    groupKey: 'box-deposit',
    count: 10,
    amount: 100,
    format: (qty, cash) => `+$${cash} (${qty} piezas en caja)`,
  });
  mgr.push('+$250 (25 piezas en caja)', 'good', {
    nowMs: t + 300,
    groupKey: 'box-deposit',
    count: 25,
    amount: 250,
    format: (qty, cash) => `+$${cash} (${qty} piezas en caja)`,
  });
  assert.equal(mgr.getActiveGeneral().length, 1);
  assert.equal(mgr.getActiveGeneral()[0].text, '+$350 (35 piezas en caja)');

  // Máximo 3 notificaciones generales visibles simultáneas
  mgr.push('Misión completada 1', 'gold', { nowMs: t + 350, priority: true });
  mgr.push('Misión completada 2', 'gold', { nowMs: t + 360, priority: true });
  mgr.push('Misión completada 3', 'gold', { nowMs: t + 370, priority: true });
  mgr.push('Misión completada 4', 'gold', { nowMs: t + 380, priority: true });
  assert.ok(mgr.getActiveGeneral().length <= 3, 'No puede haber más de 3 avisos generales visibles');

  // Caducidad automática (desaparición tras hold + fade) y vaciado de cola prioritaria
  mgr.update(t + 3000); // Caducan Misión 1-3 y entra Misión 4 desde la cola
  assert.equal(mgr.getActiveGeneral().length, 1);
  assert.equal(mgr.getActiveGeneral()[0].text, 'Misión completada 4');
  mgr.update(t + 6000); // Caduca también Misión 4
  assert.equal(mgr.getActiveGeneral().length, 0);
  assert.equal(mgr.special.getActiveSummary().length, 0);

  // Limpieza al cambiar de zona
  mgr.recordSpecial('gold', 3, 960, t + 7000);
  mgr.push('Zona desbloqueada', 'gold', { nowMs: t + 7000 });
  mgr.clear();
  assert.equal(mgr.getActiveGeneral().length, 0);
  assert.equal(mgr.special.getActiveSummary().length, 0);

  console.log('✓ Agrupación, límite de 3 líneas, cola prioritaria, caducidad y limpieza OK.');
}

console.log('\n✓ TODAS LAS PRUEBAS UNITARIAS DE NOTIFICACIONES Y ESCAPE SUPERADAS.');
