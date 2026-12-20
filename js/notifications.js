// Sistema centralizado de notificaciones de CleanPieces (PC y Móvil).
// - SpecialRewardNotifier: agrupa piezas especiales (Plateadas, Doradas, Arcoíris) en máx. 3 líneas.
// - NotificationManager: gestiona avisos generales en la columna izquierda con agrupación (500-1000 ms),
//   máximo 3 avisos visibles, cola acotada para eventos prioritarios y ciclo de vida sin fugas de temporizadores.

import { SPECIAL_BRICKS } from './data.js';

const SPECIAL_ORDER = ['silver', 'gold', 'rainbow'];

export class SpecialRewardNotifier {
  constructor(containerEl = null, { mergeWindowMs = 800, holdMs = 2200, fadeMs = 350 } = {}) {
    this.containerEl = containerEl;
    this.mergeWindowMs = mergeWindowMs;
    this.holdMs = holdMs;
    this.fadeMs = fadeMs;

    this.slots = {};
    this.domNodes = {};

    for (const id of SPECIAL_ORDER) {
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
      void el.offsetWidth;
      el.classList.add('bump');
    }
  }

  update(nowMs = Date.now()) {
    for (const id of SPECIAL_ORDER) {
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
    for (const id of SPECIAL_ORDER) {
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
    for (const id of SPECIAL_ORDER) {
      const s = this.slots[id];
      if (s.visible) {
        out.push({ typeId: id, qty: s.qty, cash: s.cash, text: this._formatLine(id, s.qty, s.cash) });
      }
    }
    return out;
  }
}

export class NotificationManager {
  constructor(
    generalContainerEl = null,
    specialContainerEl = null,
    {
      maxVisible = 3,
      maxQueue = 6,
      mergeWindowMs = 800,
      holdMs = 2400,
      fadeMs = 280,
    } = {}
  ) {
    this.generalContainerEl = generalContainerEl;
    this.maxVisible = maxVisible;
    this.maxQueue = maxQueue;
    this.mergeWindowMs = mergeWindowMs;
    this.holdMs = holdMs;
    this.fadeMs = fadeMs;

    this.special = new SpecialRewardNotifier(specialContainerEl, {
      mergeWindowMs,
      holdMs: 2200,
      fadeMs: 320,
    });

    this.active = [];
    this.queue = [];
    this._seq = 0;
  }

  recordSpecial(typeId, qty, cashBonus, nowMs = Date.now()) {
    this.special.record(typeId, qty, cashBonus, nowMs);
  }

  push(message, tone = '', opts = {}) {
    if (!message) return null;
    const nowMs = opts.nowMs ?? (typeof performance !== 'undefined' ? performance.now() : Date.now());
    const groupKey = opts.groupKey || `msg:${tone}:${message}`;
    const priority = Boolean(opts.priority || tone === 'gold');
    const amount = Number(opts.amount || 0);
    const countDelta = Number(opts.count || 1);
    const formatter = typeof opts.format === 'function' ? opts.format : null;

    // 1. Intentar agrupar con un aviso activo del mismo tipo dentro de la ventana
    const existing = this.active.find(
      (item) => item.groupKey === groupKey && (!item.fading || nowMs - item.updatedAt <= this.mergeWindowMs)
    );
    if (existing) {
      existing.count += countDelta;
      existing.amount += amount;
      existing.updatedAt = nowMs;
      existing.fading = false;
      existing.text = formatter
        ? formatter(existing.count, existing.amount)
        : (existing.count > 1 ? `${message} (×${existing.count})` : message);
      this._syncItemDom(existing, true);
      return existing;
    }

    // 2. Intentar agrupar en la cola pendiente
    const queued = this.queue.find((item) => item.groupKey === groupKey);
    if (queued) {
      queued.count += countDelta;
      queued.amount += amount;
      queued.updatedAt = nowMs;
      queued.text = formatter
        ? formatter(queued.count, queued.amount)
        : (queued.count > 1 ? `${message} (×${queued.count})` : message);
      return queued;
    }

    const entry = {
      id: ++this._seq,
      groupKey,
      tone,
      priority,
      baseMessage: message,
      count: countDelta,
      amount,
      formatter,
      text: formatter ? formatter(countDelta, amount) : message,
      createdAt: nowMs,
      updatedAt: nowMs,
      fading: false,
      el: null,
    };

    if (this.active.length < this.maxVisible) {
      this._mountEntry(entry);
      return entry;
    }

    // Si está lleno: los avisos prioritarios reemplazan al no prioritario más antiguo o entran en cola acotada
    if (priority) {
      const nonPrioIdx = this.active.findIndex((i) => !i.priority);
      if (nonPrioIdx >= 0) {
        this._removeActiveAt(nonPrioIdx);
        this._mountEntry(entry);
        return entry;
      }
      if (this.queue.length >= this.maxQueue) {
        this.queue.shift();
      }
      this.queue.push(entry);
      return entry;
    }

    // Aviso informativo normal con el cupo lleno: reemplaza al más antiguo
    this._removeActiveAt(0);
    this._mountEntry(entry);
    return entry;
  }

  _mountEntry(entry) {
    if (this.generalContainerEl && typeof document !== 'undefined') {
      const div = document.createElement('div');
      div.className = `toast${entry.tone ? ' ' + entry.tone : ''}`;
      div.textContent = entry.text;
      this.generalContainerEl.appendChild(div);
      entry.el = div;
    }
    this.active.push(entry);
  }

  _syncItemDom(entry, pulse = false) {
    if (!entry.el) return;
    entry.el.textContent = entry.text;
    entry.el.classList.remove('fading');
    if (pulse) {
      entry.el.classList.remove('bump');
      void entry.el.offsetWidth;
      entry.el.classList.add('bump');
    }
  }

  _removeActiveAt(idx) {
    const [removed] = this.active.splice(idx, 1);
    if (removed && removed.el) removed.el.remove();
  }

  update(nowMs = Date.now()) {
    this.special.update(nowMs);

    for (let i = this.active.length - 1; i >= 0; i--) {
      const item = this.active[i];
      const idle = nowMs - item.updatedAt;
      if (idle >= this.holdMs + this.fadeMs) {
        this._removeActiveAt(i);
      } else if (idle >= this.holdMs && !item.fading) {
        item.fading = true;
        if (item.el) item.el.classList.add('fading');
      }
    }

    while (this.active.length < this.maxVisible && this.queue.length > 0) {
      const next = this.queue.shift();
      next.updatedAt = nowMs;
      this._mountEntry(next);
    }
  }

  clear() {
    this.special.clear();
    for (const item of this.active) {
      if (item.el) item.el.remove();
    }
    this.active.length = 0;
    this.queue.length = 0;
  }

  getActiveGeneral() {
    return this.active.map((i) => ({
      text: i.text,
      tone: i.tone,
      count: i.count,
      amount: i.amount,
      fading: i.fading,
    }));
  }
}
