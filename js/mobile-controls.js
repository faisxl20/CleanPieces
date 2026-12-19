// Sistema completo de controles táctiles multitouch para CleanPieces Mobile.
// Usa Pointer Events con seguimiento independiente por pointerId:
// - Joystick izquierdo proporcional con zona muerta
// - Zona derecha de cámara sin saltos bruscos
// - Botón grande de recogida continua (admite arrastrar ligeramente para mirar con el mismo dedo o multitouch real)
// - Botón contextual de interacción (tap y mantener pulsado para montar figuras)
// - Liberación segura ante pointercancel, blur y visibilitychange

export class MobileControls {
  constructor(callbacks) {
    this.cb = callbacks || {};
    this.enabled = false;

    // Estado del joystick (-1..1)
    this.moveForward = 0;
    this.moveRight = 0;
    this.deadZone = 0.14;
    this.joyPointerId = null;
    this.joyOriginX = 0;
    this.joyOriginY = 0;
    this.joyMaxRadius = 36;

    // Estado de cámara táctil
    this.lookPointerId = null;
    this.lookLastX = 0;
    this.lookLastY = 0;

    // Botones de acción
    this.collectPointerId = null;
    this.isCollecting = false;
    this.interactPointerId = null;
    this.isHoldingInteract = false;

    // Cachés DOM para evitar reflows y reconstrucciones repetidas en cada frame/recogida
    this._lastToolSig = '';
    this._lastInteractSig = '';

    // Referencias DOM
    this.root = document.getElementById('mobile-controls');
    this.joyZone = document.getElementById('joy-zone');
    this.joyBase = document.getElementById('joy-base');
    this.joyKnob = document.getElementById('joy-knob');
    this.lookZone = document.getElementById('look-zone');
    this.btnCollect = document.getElementById('btn-mobile-collect');
    this.btnInteract = document.getElementById('btn-mobile-interact');
    this.btnInteractLabel = document.getElementById('btn-mobile-interact-label');
    this.toolBar = document.getElementById('mobile-tool-bar');

    if (this.root) {
      this._bindPointerEvents();
    }
  }

  setEnabled(flag) {
    this.enabled = Boolean(flag);
    if (this.root) {
      this.root.classList.toggle('hidden', !this.enabled);
    }
    if (!this.enabled) this.resetAll();
  }

  applyLayoutPreferences({ joystickSize = 1.0, buttonSize = 1.0, controlsOpacity = 0.85 } = {}) {
    if (!this.root) return;
    this.root.style.setProperty('--joy-scale', String(joystickSize));
    this.root.style.setProperty('--btn-scale', String(buttonSize));
    this.root.style.setProperty('--ctrl-opacity', String(controlsOpacity));
    this.joyMaxRadius = Math.round(36 * joystickSize);
  }

  resetAll() {
    this.joyPointerId = null;
    this.moveForward = 0;
    this.moveRight = 0;
    if (this.joyKnob) this.joyKnob.style.transform = 'translate3d(0px, 0px, 0px)';
    if (this.joyBase) this.joyBase.classList.remove('active');

    this.lookPointerId = null;

    this.collectPointerId = null;
    this.isCollecting = false;
    if (this.btnCollect) this.btnCollect.classList.remove('pressed');

    this.interactPointerId = null;
    this.isHoldingInteract = false;
    if (this.btnInteract) this.btnInteract.classList.remove('pressed');
  }

  vibrate(ms = 12) {
    if (this.cb.canVibrate && !this.cb.canVibrate()) return;
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      try {
        navigator.vibrate(ms);
      } catch {
        // ignore
      }
    }
  }

  setInteractState(visible, label = 'Usar', highlight = false) {
    if (!this.btnInteract) return;
    const sig = `${visible ? 1 : 0}|${label}|${highlight ? 1 : 0}`;
    if (sig === this._lastInteractSig) return;
    this._lastInteractSig = sig;

    this.btnInteract.classList.toggle('hidden', !visible);
    this.btnInteract.classList.toggle('ready', Boolean(highlight));
    if (this.btnInteractLabel) this.btnInteractLabel.textContent = label;
    if (!visible) {
      this.isHoldingInteract = false;
      this.interactPointerId = null;
      this.btnInteract.classList.remove('pressed');
    }
  }

  renderToolBar(tools, ownedTools, equippedId, iconsMap, onEquip) {
    if (!this.toolBar) return;
    let sig = `${equippedId}|`;
    for (const t of tools) if (ownedTools[t.id]) sig += `${t.id},`;
    if (sig === this._lastToolSig) return;
    this._lastToolSig = sig;

    this.toolBar.innerHTML = '';
    for (const t of tools) {
      if (!ownedTools[t.id]) continue;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `m-tool-btn${t.id === equippedId ? ' active' : ''}`;
      btn.setAttribute('aria-label', t.name);
      btn.innerHTML = iconsMap[t.id] || t.name.slice(0, 2);
      btn.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        e.stopPropagation();
        this.vibrate(10);
        onEquip(t.id);
      });
      this.toolBar.appendChild(btn);
    }
  }

  _bindPointerEvents() {
    // 1. Joystick izquierdo (pointerId dedicado)
    this.joyZone.addEventListener('pointerdown', (e) => {
      if (!this.enabled || this.joyPointerId !== null) return;
      e.preventDefault();
      this.joyPointerId = e.pointerId;
      this.joyZone.setPointerCapture(e.pointerId);
      const rect = this.joyBase.getBoundingClientRect();
      this.joyOriginX = rect.left + rect.width / 2;
      this.joyOriginY = rect.top + rect.height / 2;
      this.joyBase.classList.add('active');
      this._updateJoystick(e.clientX, e.clientY);
    });

    this.joyZone.addEventListener('pointermove', (e) => {
      if (e.pointerId !== this.joyPointerId) return;
      e.preventDefault();
      this._updateJoystick(e.clientX, e.clientY);
    });

    const releaseJoy = (e) => {
      if (e.pointerId !== this.joyPointerId) return;
      this.joyPointerId = null;
      this.moveForward = 0;
      this.moveRight = 0;
      if (this.joyKnob) this.joyKnob.style.transform = 'translate3d(0px, 0px, 0px)';
      if (this.joyBase) this.joyBase.classList.remove('active');
    };
    this.joyZone.addEventListener('pointerup', releaseJoy);
    this.joyZone.addEventListener('pointercancel', releaseJoy);

    // 2. Zona de cámara derecha (pointerId dedicado, sin saltos bruscos)
    this.lookZone.addEventListener('pointerdown', (e) => {
      if (!this.enabled || this.lookPointerId !== null) return;
      e.preventDefault();
      this.lookPointerId = e.pointerId;
      this.lookLastX = e.clientX;
      this.lookLastY = e.clientY;
      this.lookZone.setPointerCapture(e.pointerId);
    });

    this.lookZone.addEventListener('pointermove', (e) => {
      if (e.pointerId !== this.lookPointerId) return;
      e.preventDefault();
      const dx = Math.max(-90, Math.min(90, e.clientX - this.lookLastX));
      const dy = Math.max(-90, Math.min(90, e.clientY - this.lookLastY));
      this.lookLastX = e.clientX;
      this.lookLastY = e.clientY;
      if (this.cb.onLookDelta) this.cb.onLookDelta(dx * 1.45, dy * 1.35);
    });

    const releaseLook = (e) => {
      if (e.pointerId !== this.lookPointerId) return;
      this.lookPointerId = null;
    };
    this.lookZone.addEventListener('pointerup', releaseLook);
    this.lookZone.addEventListener('pointercancel', releaseLook);

    // 3. Botón de recogida continua (soporta mantener pulsado + multitouch con joystick y cámara)
    this.btnCollect.addEventListener('pointerdown', (e) => {
      if (!this.enabled) return;
      e.preventDefault();
      e.stopPropagation();
      this.collectPointerId = e.pointerId;
      this.isCollecting = true;
      this.btnCollect.setPointerCapture(e.pointerId);
      this.btnCollect.classList.add('pressed');
      this.vibrate(14);
    });

    const releaseCollect = (e) => {
      if (e.pointerId !== this.collectPointerId) return;
      this.collectPointerId = null;
      this.isCollecting = false;
      this.btnCollect.classList.remove('pressed');
    };
    this.btnCollect.addEventListener('pointerup', releaseCollect);
    this.btnCollect.addEventListener('pointercancel', releaseCollect);

    // 4. Botón contextual de interacción (tap inmediato + mantener para montar figuras)
    this.btnInteract.addEventListener('pointerdown', (e) => {
      if (!this.enabled) return;
      e.preventDefault();
      e.stopPropagation();
      this.interactPointerId = e.pointerId;
      this.isHoldingInteract = true;
      this.btnInteract.setPointerCapture(e.pointerId);
      this.btnInteract.classList.add('pressed');
      this.vibrate(15);
      if (this.cb.onInteractTap) this.cb.onInteractTap();
    });

    const releaseInteract = (e) => {
      if (e.pointerId !== this.interactPointerId) return;
      this.interactPointerId = null;
      this.isHoldingInteract = false;
      this.btnInteract.classList.remove('pressed');
    };
    this.btnInteract.addEventListener('pointerup', releaseInteract);
    this.btnInteract.addEventListener('pointercancel', releaseInteract);

    // 5. Liberación segura ante pérdida de foco o cambio de app
    window.addEventListener('blur', () => this.resetAll());
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) this.resetAll();
    });
  }

  _updateJoystick(clientX, clientY) {
    const dx = clientX - this.joyOriginX;
    const dy = clientY - this.joyOriginY;
    const dist = Math.hypot(dx, dy);
    const maxR = Math.max(24, this.joyMaxRadius);
    const clamped = Math.min(maxR, dist);
    const angle = Math.atan2(dy, dx);
    const nx = dist > 0.001 ? (Math.cos(angle) * clamped) / maxR : 0;
    const ny = dist > 0.001 ? (Math.sin(angle) * clamped) / maxR : 0;

    if (this.joyKnob) {
      this.joyKnob.style.transform = `translate3d(${Math.cos(angle) * clamped}px, ${Math.sin(angle) * clamped}px, 0px)`;
    }

    const mag = Math.hypot(nx, ny);
    if (mag < this.deadZone) {
      this.moveRight = 0;
      this.moveForward = 0;
    } else {
      const scaled = (mag - this.deadZone) / (1 - this.deadZone);
      this.moveRight = (nx / mag) * scaled;
      this.moveForward = -(ny / mag) * scaled;
    }
  }
}
