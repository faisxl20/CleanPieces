// Sistema de notificaciones acumuladas para recompensas de piezas especiales.
// Independiente del cálculo económico: agrupa por categoría (silver, gold, rainbow),
// reutiliza un máximo de 3 nodos DOM y evita crear temporizadores por pieza.

import { SPECIAL_BRICKS } from './data.js';

const ORDER = ['silver', 'gold', 'rainbow'];

export class SpecialRewardNotifier {
  constructor(containerEl = null, { mergeWindowMs = 800, holdMs = 2200, fadeMs = 350 } = {}) {
    this.containerEl = containerEl;
    this.mergeWindowMs = mergeWindowMs;
    this.holdMs = holdMs;
    this.fadeMs = fadeMs;

    this.slots = {};
    this.domNodes = {};

    for (const id of ORDER) {
      this.slots[id] = {
        qty: 0,
        cash: 0,
        visible: false,
        fading: false,
        lastRecordAt: 0,
        lastPulseAt: 0,
      };
      if (this.containerEl && typeof document !== 'undefined') {
        const el = document.createElement('div');
        el.className = `sp-toast sp-${id} hidden`;
        this.containerEl.appendChild(el);
        this.domNodes[id] = el;
      }
    }
  }

  record(typeId, qty, cashBonus, nowMs = Date.now()) {
    const slot = this.slots[typeId];
    if (!slot || qty <= 0) return;

    // Si estaba visible o dentro de la ventana de acumulación, sumamos al acumulado actual
    const withinWindow = slot.visible || (nowMs - slot.lastRecordAt <= this.mergeWindowMs);
    if (!withinWindow) {
      slot.qty = 0;
      slot.cash = 0;
    }

    slot.qty += qty;
    slot.cash += Math.round(cashBonus);
    slot.visible = true;
    slot.fading = false;
    slot.lastRecordAt = nowMs;

    this._renderSlot(typeId, nowMs);
  }

  _formatLine(typeId, qty, cash) {
    const spec = SPECIAL_BRICKS[typeId];
    const label = qty === 1 ? spec.name : spec.plural;
    return `+${qty.toLocaleString('es-ES')} ${label} (+$${Math.round(cash).toLocaleString('es-ES')})`;
  }

  _renderSlot(typeId, nowMs) {
    const el = this.domNodes[typeId];
    const slot = this.slots[typeId];
    if (!el) return;

    el.textContent = this._formatLine(typeId, slot.qty, slot.cash);
    el.classList.remove('hidden', 'fading');

    if (nowMs - slot.lastPulseAt > 260) {
      slot.lastPulseAt = nowMs;
      el.classList.remove('bump');
      // Forzar reflow ligero solo como máximo 4 veces/s
      void el.offsetWidth;
      el.classList.add('bump');
    }
  }

  update(nowMs = Date.now()) {
    for (const id of ORDER) {
      const slot = this.slots[id];
      if (!slot.visible) continue;
      const idle = nowMs - slot.lastRecordAt;
      const el = this.domNodes[id];

      if (idle >= this.holdMs + this.fadeMs) {
        slot.visible = false;
        slot.fading = false;
        slot.qty = 0;
        slot.cash = 0;
        if (el) el.classList.add('hidden');
      } else if (idle >= this.holdMs && !slot.fading) {
        slot.fading = true;
        if (el) el.classList.add('fading');
      }
    }
  }

  clear() {
    for (const id of ORDER) {
      const slot = this.slots[id];
      slot.qty = 0;
      slot.cash = 0;
      slot.visible = false;
      slot.fading = false;
      slot.lastRecordAt = 0;
      if (this.domNodes[id]) {
        this.domNodes[id].classList.add('hidden');
        this.domNodes[id].classList.remove('fading', 'bump');
      }
    }
  }

  getActiveSummary() {
    const out = [];
    for (const id of ORDER) {
      const s = this.slots[id];
      if (s.visible) {
        out.push({ typeId: id, qty: s.qty, cash: s.cash, text: this._formatLine(id, s.qty, s.cash) });
      }
    }
    return out;
  }
}
