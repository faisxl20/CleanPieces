import { ROOMS, TOOLS, CHAR_UPGRADES, FIGURES, rollBlessings } from './data.js';
import { World } from './world.js';

class SoundFX {
  constructor() {
    this.ctx = null;
    this.enabled = true;
  }

  _ensure() {
    if (!this.enabled) return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) this.ctx = new AudioCtx();
    }
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
    return this.ctx;
  }

  tone(freq, dur, type = 'triangle', gainVal = 0.09, slideTo = null) {
    const ctx = this._ensure();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, now + dur);
    g.gain.setValueAtTime(gainVal, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + dur);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + dur);
  }

  pickup(pitchBoost = 0) {
    const base = 520 + Math.random() * 240 + pitchBoost * 32;
    this.tone(base, 0.05, 'triangle', 0.068, base * 1.28);
  }

  snap() {
    this.tone(680 + Math.random() * 140, 0.042, 'square', 0.038, 960);
  }

  cash() {
    this.tone(587, 0.08, 'triangle', 0.09);
    setTimeout(() => this.tone(880, 0.14, 'triangle', 0.09), 65);
  }

  doorOpen() {
    this.tone(240, 0.06, 'square', 0.05, 180);
    setTimeout(() => this.tone(175, 0.24, 'triangle', 0.065, 220), 65);
  }

  doorClose() {
    this.tone(150, 0.11, 'triangle', 0.075, 82);
  }

  fanfare() {
    [523, 659, 784, 1046].forEach((f, i) => {
      setTimeout(() => this.tone(f, 0.18, 'triangle', 0.09), i * 80);
    });
  }

  golden() {
    [659, 880, 1175, 1568].forEach((f, i) => {
      setTimeout(() => this.tone(f, 0.24, 'sine', 0.11), i * 75);
    });
  }
}

const TOOL_ICONS = {
  mano: `<svg viewBox="0 0 24 24" fill="none" stroke="#1E2229" stroke-width="2" stroke-linecap="round"><path d="M8 12V6a1.5 1.5 0 0 1 3 0v4m0-4a1.5 1.5 0 0 1 3 0v4m0-2a1.5 1.5 0 0 1 3 0v5a6 6 0 0 1-6 6H9a5 5 0 0 1-4-2l-2-3a1.5 1.5 0 0 1 2.4-1.8L8 14"/></svg>`,
  cubo: `<svg viewBox="0 0 24 24" fill="none" stroke="#1E2229" stroke-width="2"><path d="M5 8h14l-1.5 12h-11L5 8z" fill="#D92323"/><path d="M7 8a5 5 0 0 1 10 0"/></svg>`,
  escoba: `<svg viewBox="0 0 24 24" fill="none" stroke="#1E2229" stroke-width="2" stroke-linecap="round"><path d="M16 3l-6 11"/><path d="M5 17l7-3 4 5-10 2-1-4z" fill="#F5C400"/></svg>`,
  aspiradora_mano: `<svg viewBox="0 0 24 24" fill="none" stroke="#1E2229" stroke-width="2"><rect x="8" y="8" width="11" height="8" rx="3" fill="#F5C400"/><path d="M8 12H3l2-3"/></svg>`,
  aspiradora_industrial: `<svg viewBox="0 0 24 24" fill="none" stroke="#1E2229" stroke-width="2"><rect x="4" y="6" width="12" height="11" rx="2" fill="#F5C400"/><circle cx="7" cy="19" r="2" fill="#1E2229"/><circle cx="14" cy="19" r="2" fill="#1E2229"/><path d="M16 10h4v7"/></svg>`,
};

class LegoCleanGame {
  constructor() {
    this.canvas = document.getElementById('game-canvas');
    this.world = new World(this.canvas);
    this.sfx = new SoundFX();

    this.el = {
      hud: document.getElementById('hud'),
      roomStep: document.getElementById('hud-room-step'),
      roomName: document.getElementById('hud-room-name'),
      roomBar: document.getElementById('hud-room-bar'),
      roomCount: document.getElementById('hud-room-count'),
      roomPct: document.getElementById('hud-room-pct'),
      money: document.getElementById('hud-money'),
      blessingPill: document.getElementById('hud-blessing-pill'),
      blessingName: document.getElementById('hud-blessing-name'),
      crosshair: document.getElementById('crosshair'),
      prompt: document.getElementById('interact-prompt'),
      promptKey: document.getElementById('interact-key'),
      promptText: document.getElementById('interact-text'),
      asmMeter: document.getElementById('assembly-meter'),
      asmName: document.getElementById('assembly-meter-name'),
      asmPct: document.getElementById('assembly-meter-pct'),
      asmBar: document.getElementById('assembly-meter-bar'),
      toolIcon: document.getElementById('hud-tool-icon'),
      toolName: document.getElementById('hud-tool-name'),
      toolSub: document.getElementById('hud-tool-sub'),
      carried: document.getElementById('hud-carried'),
      cap: document.getElementById('hud-cap'),
      capBar: document.getElementById('hud-cap-bar'),
      figMini: document.getElementById('hud-figure-mini'),
      figName: document.getElementById('hud-figure-name'),
      figBar: document.getElementById('hud-figure-bar'),
      figCount: document.getElementById('hud-figure-count'),
      figValue: document.getElementById('hud-figure-value'),
      toasts: document.getElementById('toast-stack'),
      title: document.getElementById('screen-title'),
      shopModal: document.getElementById('modal-shop'),
      shopBadge: document.getElementById('shop-badge'),
      shopTitle: document.getElementById('shop-title'),
      shopMoney: document.getElementById('shop-money'),
      shopNotice: document.getElementById('shop-quick-notice'),
      shopTabs: document.getElementById('shop-tabs'),
      shopBody: document.getElementById('shop-body'),
      figureModal: document.getElementById('modal-figure'),
      figureGrid: document.getElementById('figure-grid'),
      figureMultLabel: document.getElementById('figure-mult-label'),
      blessingModal: document.getElementById('modal-blessing'),
      blessingGrid: document.getElementById('blessing-grid'),
      pauseModal: document.getElementById('modal-pause'),
      adminModal: document.getElementById('modal-admin'),
      adminRoomsGrid: document.getElementById('admin-rooms-grid'),
      victoryScreen: document.getElementById('screen-victory'),
      victoryStats: document.getElementById('victory-stats'),
      stepFade: document.getElementById('step-fade'),
    };

    this.mode = 'title';
    this.keys = {};
    this.mouseDown = false;
    this.pointerLocked = false;
    this.sensitivity = 1.0;
    this.pickupCooldown = 0;
    this.autoMagnetCooldown = 0;
    this.passiveCartCooldown = 0;
    this.buildAccum = 0;
    this.snapSoundCooldown = 0;
    this.shopMode = 'physical';
    this.shopTab = 'tools';
    this.nearestStation = null;
    this.steppingRoom = false;

    this._resetState();
    this._bindEvents();

    this.world.loadRoom(ROOMS[0], false, ROOMS[1], false);

    this.lastTime = performance.now();
    requestAnimationFrame((t) => this._loop(t));
  }

  _resetState() {
    this.state = {
      roomIndex: 0,
      money: 0,
      totalMoneyEarned: 0,
      carried: 0,
      equippedTool: 'mano',
      ownedTools: { mano: true },
      toolUpgrades: {},
      charUpgrades: {
        moveSpeed: 0,
        buildSpeed: 0,
        reach: 0,
        boxBonus: 0,
        figureBonus: 0,
        doubleSnap: 0,
      },
      activeFigure: null,
      figuresCompleted: 0,
      totalBricksCleaned: 0,
      goldenRoomIndex: Math.floor(Math.random() * ROOMS.length),
      goldenFound: false,
      blessing: null,
      roomUnlockedAnnounced: false,
      startTime: performance.now(),
    };
  }

  _bindEvents() {
    document.getElementById('btn-play').addEventListener('click', () => this.startNewRun());
    document.getElementById('btn-new-run').addEventListener('click', () => this.startNewRun());
    document.getElementById('btn-restart-pause').addEventListener('click', () => this.startNewRun());
    document.getElementById('btn-resume').addEventListener('click', () => this.resumePlay());
    document.getElementById('btn-close-shop').addEventListener('click', () => this.resumePlay());
    document.getElementById('btn-close-figure').addEventListener('click', () => this.resumePlay());
    document.getElementById('btn-open-admin').addEventListener('click', () => this._openAdminModal());
    document.getElementById('btn-close-admin').addEventListener('click', () => this.resumePlay());

    document.getElementById('adm-money-25k').addEventListener('click', () => {
      this._addMoney(25000);
      this.sfx.cash();
      this._updateHUD();
      this._toast('[ADMIN] +$25.000', 'gold');
    });
    document.getElementById('adm-money-250k').addEventListener('click', () => {
      this._addMoney(250000);
      this.sfx.cash();
      this._updateHUD();
      this._toast('[ADMIN] +$250.000', 'gold');
    });
    document.getElementById('adm-unlock-tools').addEventListener('click', () => {
      for (const t of TOOLS) this.state.ownedTools[t.id] = true;
      this._equipTool('aspiradora_industrial');
      this.sfx.fanfare();
      this._toast('[ADMIN] Todas las herramientas desbloqueadas (teclas 1-5)', 'gold');
    });
    document.getElementById('adm-open-door').addEventListener('click', () => {
      this.world.forceOpenExitDoor();
      this.sfx.doorOpen();
      this._toast('[ADMIN] Puerta de salida abierta', 'gold');
      this.resumePlay();
    });
    document.getElementById('adm-clear-room').addEventListener('click', () => {
      this.world.remainingBricks = 0;
      for (const m of this.world.chunkMeshes) if (m) m.visible = false;
      this.world.forceOpenExitDoor();
      this._updateHUD();
      this.sfx.fanfare();
      this._toast('[ADMIN] Sala limpiada al 100%', 'gold');
      this.resumePlay();
    });
    document.getElementById('adm-blessing').addEventListener('click', () => {
      this.el.adminModal.classList.add('hidden');
      this.sfx.golden();
      this._openBlessingModal();
    });

    document.getElementById('opt-sens').addEventListener('input', (e) => {
      this.sensitivity = parseFloat(e.target.value);
    });
    document.getElementById('opt-sound').addEventListener('change', (e) => {
      this.sfx.enabled = e.target.checked;
    });

    this.el.shopTabs.querySelectorAll('.tab-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.shopTab = btn.dataset.tab;
        this._renderShop();
      });
    });

    document.addEventListener('pointerlockchange', () => {
      this.pointerLocked = document.pointerLockElement === this.canvas;
      if (!this.pointerLocked && this.mode === 'playing') {
        this.mouseDown = false;
        this.keys = {};
        this._openPause();
      }
    });

    this.canvas.addEventListener('mousedown', (e) => {
      if (e.button !== 0) return;
      if (this.mode === 'playing') {
        if (!this.pointerLocked) {
          this.canvas.requestPointerLock();
        } else {
          this.mouseDown = true;
        }
      }
    });

    window.addEventListener('mouseup', (e) => {
      if (e.button === 0) this.mouseDown = false;
    });

    window.addEventListener('mousemove', (e) => {
      if (this.mode === 'playing' && this.pointerLocked) {
        this.world.rotateLook(e.movementX, e.movementY, this.sensitivity);
      }
    });

    window.addEventListener('keydown', (e) => {
      const code = e.code;

      // ATAJOS DE ADMINISTRADOR OCULTOS (evitan colisiones con atajos de navegador)
      if (this.mode === 'playing' || this.mode === 'modal' || this.mode === 'pause') {
        if (code === 'F2') {
          e.preventDefault();
          if (!this.el.adminModal.classList.contains('hidden')) this.resumePlay();
          else this._openAdminModal();
          return;
        }
        // Siguiente sala: F8 o Alt+N o Ctrl+Shift+FlechaDerecha
        if (code === 'F8' || (e.altKey && code === 'KeyN') || (e.ctrlKey && e.shiftKey && code === 'ArrowRight')) {
          e.preventDefault();
          const next = (this.state.roomIndex + 1) % ROOMS.length;
          this._loadRoom(next, true);
          this._toast(`[ADMIN] Sala -> ${ROOMS[next].name}`, 'gold');
          return;
        }
        // Sala anterior: F7 o Alt+P o Ctrl+Shift+FlechaIzquierda
        if (code === 'F7' || (e.altKey && code === 'KeyP') || (e.ctrlKey && e.shiftKey && code === 'ArrowLeft')) {
          e.preventDefault();
          const prev = (this.state.roomIndex - 1 + ROOMS.length) % ROOMS.length;
          this._loadRoom(prev, true);
          this._toast(`[ADMIN] Sala -> ${ROOMS[prev].name}`, 'gold');
          return;
        }
        // Dinero extra de prueba: F9 o Alt+M
        if (code === 'F9' || (e.altKey && code === 'KeyM')) {
          e.preventDefault();
          this._addMoney(25000);
          this.sfx.cash();
          this._updateHUD();
          if (!this.el.shopModal.classList.contains('hidden')) this._renderShop();
          this._toast('[ADMIN] +$25.000 añadidos', 'gold');
          return;
        }
        // Abrir puerta directamente para probar el paso físico: F6 o Alt+O
        if (code === 'F6' || (e.altKey && code === 'KeyO')) {
          e.preventDefault();
          this.world.forceOpenExitDoor();
          this.sfx.doorOpen();
          this._toast('[ADMIN] Puerta de salida desbloqueada y abierta', 'gold');
          return;
        }
      }

      this.keys[code] = true;

      if (this.mode === 'playing') {
        if (code === 'KeyB') {
          e.preventDefault();
          this._openShop('quick');
        } else if (code === 'KeyE' && !e.repeat) {
          e.preventDefault();
          this._handleInteractTap();
        } else if (code >= 'Digit1' && code <= 'Digit5') {
          const idx = parseInt(code.slice(-1), 10) - 1;
          const tool = TOOLS[idx];
          if (tool && this.state.ownedTools[tool.id]) {
            this._equipTool(tool.id);
          }
        }
      } else if (this.mode === 'modal' && (code === 'Escape' || code === 'KeyB')) {
        if (!this.el.blessingModal.classList.contains('hidden')) return;
        e.preventDefault();
        this.resumePlay();
      } else if (this.mode === 'pause' && code === 'Escape') {
        e.preventDefault();
        this.resumePlay();
      }
    });

    window.addEventListener('keyup', (e) => {
      this.keys[e.code] = false;
    });
  }

  startNewRun() {
    this._resetState();
    this.el.title.classList.add('hidden');
    this.el.victoryScreen.classList.add('hidden');
    this.el.pauseModal.classList.add('hidden');
    this.el.shopModal.classList.add('hidden');
    this.el.figureModal.classList.add('hidden');
    this.el.blessingModal.classList.add('hidden');
    this.el.hud.classList.remove('hidden');

    this._loadRoom(0, false);
    this.resumePlay();
  }

  _loadRoom(index, enteredFromDoor = false) {
    this.state.roomIndex = index;
    this.state.activeFigure = null;
    this.state.roomUnlockedAnnounced = false;
    const room = ROOMS[index];
    const nextRoom = ROOMS[index + 1] || null;
    const hasGolden = !this.state.goldenFound && this.state.goldenRoomIndex === index;

    this.world.loadRoom(room, hasGolden, nextRoom, enteredFromDoor);
    this.world.setTool(this.state.equippedTool);
    this._updateHUD();

    if (enteredFromDoor) {
      setTimeout(() => this.sfx.doorClose(), 260);
    }
  }

  _crossIntoNextRoom() {
    if (this.steppingRoom) return;
    if (this.state.roomIndex >= ROOMS.length - 1) {
      this._openVictory();
      return;
    }

    this.steppingRoom = true;
    this.el.stepFade.classList.add('on');
    setTimeout(() => {
      this._loadRoom(this.state.roomIndex + 1, true);
      setTimeout(() => {
        this.el.stepFade.classList.remove('on');
        this.steppingRoom = false;
      }, 90);
    }, 130);
  }

  resumePlay() {
    this.el.shopModal.classList.add('hidden');
    this.el.figureModal.classList.add('hidden');
    this.el.blessingModal.classList.add('hidden');
    this.el.pauseModal.classList.add('hidden');
    this.el.adminModal.classList.add('hidden');
    this.mode = 'playing';
    this.keys = {};
    this.mouseDown = false;
    this.canvas.requestPointerLock();
    this._updateHUD();
  }

  _openPause() {
    this.mode = 'pause';
    this.el.pauseModal.classList.remove('hidden');
  }

  _openAdminModal() {
    this.mode = 'modal';
    if (document.pointerLockElement) document.exitPointerLock();
    this.el.pauseModal.classList.add('hidden');
    this.el.shopModal.classList.add('hidden');
    this.el.figureModal.classList.add('hidden');

    this.el.adminRoomsGrid.innerHTML = '';
    ROOMS.forEach((room, idx) => {
      const btn = document.createElement('button');
      const isCurr = idx === this.state.roomIndex;
      btn.className = `btn sm ${isCurr ? 'blue' : 'secondary'}`;
      btn.textContent = `${room.step} · ${room.name}${isCurr ? ' (actual)' : ''}`;
      btn.onclick = () => {
        this._loadRoom(idx, true);
        this._toast(`[ADMIN] Sala -> ${room.name}`, 'gold');
        this.resumePlay();
      };
      this.el.adminRoomsGrid.appendChild(btn);
    });

    this.el.adminModal.classList.remove('hidden');
  }

  _hasBlessing(id) {
    return this.state.blessing && this.state.blessing.id === id;
  }

  _getToolLevel(toolId, upgId) {
    return this.state.toolUpgrades[`${toolId}:${upgId}`] || 0;
  }

  _getPrice(basePrice) {
    return this._hasBlessing('descuento') ? Math.max(1, Math.round(basePrice * 0.7)) : basePrice;
  }

  _getCurrentToolStats() {
    const t = TOOLS.find((x) => x.id === this.state.equippedTool);
    const capLv = this._getToolLevel(t.id, 'cap');
    const secUpg = t.upgrades[1];
    const secLv = this._getToolLevel(t.id, secUpg.id);
    const specUpg = t.upgrades[2];
    const specLv = this._getToolLevel(t.id, specUpg.id);

    let cap = t.baseCap + capLv * t.upgrades[0].perLevel;
    if (this._hasBlessing('bolsillos')) cap *= 2;
    if (this._hasBlessing('arquitecto')) cap *= 3;

    const charReachMult = 1 + this.state.charUpgrades.reach * 0.18;
    const blessReachMult = this._hasBlessing('iman') ? 1.5 : 1;

    let reach = t.baseReach * charReachMult * blessReachMult;
    let radius = t.baseRadius * charReachMult * blessReachMult;
    let batch = t.baseBatch;
    let cooldown = t.baseCooldown;
    let coneDotMin = 0.25;

    if (secUpg.id === 'speed') {
      cooldown = t.baseCooldown / (1 + secLv * secUpg.perLevel);
    } else {
      batch += secLv * secUpg.perLevel;
      radius *= 1 + secLv * 0.18;
      reach *= 1 + secLv * 0.12;
    }

    if (t.id === 'escoba' && specLv > 0) {
      cooldown *= Math.pow(0.85, specLv);
    }
    if (t.id === 'aspiradora_mano' && specLv > 0) {
      radius *= 1 + specLv * 0.28;
      coneDotMin = Math.max(-0.1, 0.25 - specLv * 0.1);
    }

    return { tool: t, cap: Math.round(cap), reach, radius, batch, cooldown, coneDotMin, specLv };
  }

  _getMoveSpeed(isUsingTool = false) {
    let sp = 4.9 * (1 + this.state.charUpgrades.moveSpeed * 0.16);
    if (this.state.equippedTool === 'escoba' && isUsingTool) {
      sp *= 1 + this._getToolLevel('escoba', 'momentum') * 0.1;
    }
    if (this.state.equippedTool === 'aspiradora_industrial') {
      sp *= 1 + this._getToolLevel('aspiradora_industrial', 'turbo_cart') * 0.12;
    }
    if (this._hasBlessing('botas')) sp *= 1.45;
    if (this._hasBlessing('arquitecto')) sp *= 2.0;
    return sp;
  }

  _getBuildRate() {
    // Escala fluida para 100.000 piezas totales (de ~50/s en Habitación hasta ~950/s en Fábrica)
    const roomScale = [1, 3.4, 9.5, 22][this.state.roomIndex] || 1;
    let rate = 45 * roomScale * (1 + this.state.charUpgrades.buildSpeed * 0.35);
    if (this._hasBlessing('maestro')) rate *= 2;
    if (this._hasBlessing('arquitecto')) rate *= 2;
    return rate;
  }

  _getBoxValuePerBrick() {
    const room = ROOMS[this.state.roomIndex];
    let v = room.brickValue;
    v *= 1 + this.state.charUpgrades.boxBonus * 0.15;
    if (this.state.equippedTool === 'mano') {
      v *= 1 + this._getToolLevel('mano', 'precision') * 0.14;
    } else if (this.state.equippedTool === 'cubo') {
      v *= 1 + this._getToolLevel('cubo', 'sort') * 0.15;
    }
    if (this._hasBlessing('caja_oro')) v *= 1.6;
    if (this._hasBlessing('radar')) v *= 1.25;
    if (this._hasBlessing('arquitecto')) v *= 2.0;
    return v;
  }

  _getFigureMultiplier() {
    let mult = 2.5 + this.state.charUpgrades.figureBonus * 0.25;
    if (this._hasBlessing('coleccionista')) mult += 1.0;
    return Number(mult.toFixed(2));
  }

  _getFigurePayout(fig) {
    const room = ROOMS[this.state.roomIndex];
    let payout = fig.cost * room.brickValue * this._getFigureMultiplier();
    if (this._hasBlessing('radar')) payout *= 1.25;
    if (this._hasBlessing('arquitecto')) payout *= 2.0;
    return Math.round(payout);
  }

  _addMoney(amount) {
    const rounded = Math.round(amount);
    this.state.money += rounded;
    this.state.totalMoneyEarned += rounded;
  }

  _equipTool(toolId) {
    if (!this.state.ownedTools[toolId]) return;
    this.state.equippedTool = toolId;
    this.world.setTool(toolId);
    const t = TOOLS.find((x) => x.id === toolId);
    this._toast(`Equipada: ${t.name}`);
    this._updateHUD();
  }

  _handleInteractTap() {
    if (!this.nearestStation) return;
    const type = this.nearestStation.type;

    if (type === 'box') {
      if (this.state.carried <= 0) {
        this._toast('No llevas piezas encima.', 'warn');
        return;
      }
      const payout = Math.round(this.state.carried * this._getBoxValuePerBrick());
      const qty = this.state.carried;
      this.state.carried = 0;
      this._addMoney(payout);
      this.sfx.cash();
      this._toast(`+${this._fmtMoney(payout)} (${qty.toLocaleString('es-ES')} piezas en caja)`, 'good');
      this._updateHUD();
    } else if (type === 'table') {
      if (!this.state.activeFigure) {
        this._openFigurePicker();
      } else {
        const fig = FIGURES[this.state.activeFigure.id];
        if (this.state.activeFigure.built >= fig.cost) {
          const payout = this._getFigurePayout(fig);
          this._addMoney(payout);
          this.state.figuresCompleted++;
          this.state.activeFigure = null;
          this.world.clearFigure();
          this.sfx.fanfare();
          this._toast(`Figura vendida: ${fig.name} (+${this._fmtMoney(payout)})`, 'gold');
          this._updateHUD();
        } else if (this.state.carried <= 0) {
          this._toast('Recoge piezas del suelo y mantén E aquí para montar.', 'warn');
        }
      }
    } else if (type === 'shop') {
      this._openShop('physical');
    } else if (type === 'minifig') {
      this.world.collectGoldenMinifig();
      this.state.goldenFound = true;
      this.sfx.golden();
      this._openBlessingModal();
    } else if (type === 'door') {
      if (this.world.remainingBricks > 0) {
        this._toast(`Aún quedan ${this.world.remainingBricks.toLocaleString('es-ES')} piezas en esta sala.`, 'warn');
        return;
      }
      if (this.world.openExitDoor()) {
        this.sfx.doorOpen();
        const next = ROOMS[this.state.roomIndex + 1];
        this._toast(next ? `Puerta abierta. Camina por el pasillo hacia ${next.name}.` : 'Salida abierta. Cruza el umbral para terminar.', 'gold');
      }
    }
  }

  _updateAssemblyHold(dt) {
    this.snapSoundCooldown = Math.max(0, this.snapSoundCooldown - dt);
    const holdingE = !!this.keys.KeyE;
    const atTable = this.nearestStation && this.nearestStation.type === 'table';
    const af = this.state.activeFigure;

    if (!holdingE || !atTable || !af) {
      this.el.asmMeter.classList.add('hidden');
      this.buildAccum = 0;
      return;
    }

    const fig = FIGURES[af.id];
    if (af.built >= fig.cost || this.state.carried <= 0) {
      this.el.asmMeter.classList.add('hidden');
      return;
    }

    this.el.asmMeter.classList.remove('hidden');
    this.buildAccum += this._getBuildRate() * dt;
    const whole = Math.floor(this.buildAccum);

    if (whole > 0) {
      this.buildAccum -= whole;
      const toConsume = Math.min(whole, this.state.carried, fig.cost - af.built);
      let addedProgress = toConsume;

      const doubleChance =
        this.state.charUpgrades.doubleSnap * 0.08 + (this._hasBlessing('fantasma') ? 0.3 : 0);

      if (doubleChance > 0) {
        // Aproximación estadística rápida para lotes grandes
        if (toConsume > 30) {
          addedProgress += Math.round(toConsume * doubleChance);
        } else {
          for (let i = 0; i < toConsume; i++) {
            if (Math.random() < doubleChance) addedProgress++;
          }
        }
      }

      this.state.carried -= toConsume;
      af.built = Math.min(fig.cost, af.built + addedProgress);
      this.world.updateFigureProgress(af.built / fig.cost);

      if (this.snapSoundCooldown <= 0) {
        this.sfx.snap();
        this.snapSoundCooldown = 0.065;
      }

      if (af.built >= fig.cost) {
        this.sfx.fanfare();
        this._toast(`${fig.name} terminada. Pulsa E para venderla.`, 'gold');
      }
      this._updateHUD();
    }

    const pct = Math.min(100, Math.floor((af.built / fig.cost) * 100));
    this.el.asmName.textContent = `Montando ${fig.name}`;
    this.el.asmPct.textContent = `${pct}%`;
    this.el.asmBar.style.width = `${pct}%`;
  }

  _openShop(shopMode) {
    this.shopMode = shopMode;
    this.mode = 'modal';
    if (document.pointerLockElement) document.exitPointerLock();

    const isQuick = shopMode === 'quick';
    this.el.shopBadge.textContent = isQuick ? 'TIENDA RÁPIDA (B)' : 'MOSTRADOR DEL TALLER';
    this.el.shopTitle.textContent = isQuick ? 'Mejoras de bolsillo' : 'Catálogo completo';
    this.el.shopNotice.classList.toggle('hidden', !isQuick);

    const toolsTabBtn = this.el.shopTabs.querySelector('[data-tab="tools"]');
    toolsTabBtn.classList.toggle('hidden', isQuick);
    if (isQuick && this.shopTab === 'tools') {
      this.shopTab = 'tool-upgrades';
    }

    this._renderShop();
    this.el.shopModal.classList.remove('hidden');
  }

  _renderShop() {
    this.el.shopMoney.textContent = this._fmtMoney(this.state.money);
    this.el.shopTabs.querySelectorAll('.tab-btn').forEach((b) => {
      b.classList.toggle('active', b.dataset.tab === this.shopTab);
    });

    const body = this.el.shopBody;
    body.innerHTML = '';

    if (this.shopTab === 'tools') {
      for (const tool of TOOLS) {
        const owned = !!this.state.ownedTools[tool.id];
        const equipped = this.state.equippedTool === tool.id;
        const price = this._getPrice(tool.price);

        const row = document.createElement('div');
        row.className = `shop-item${equipped ? ' equipped' : ''}`;
        row.innerHTML = `
          <div class="shop-item-left">
            <div class="tool-icon-box">${TOOL_ICONS[tool.id]}</div>
            <div>
              <h3>${tool.name}</h3>
              <p>${tool.shortDesc} · Cap. base ${tool.baseCap.toLocaleString('es-ES')}</p>
            </div>
          </div>
        `;
        const btn = document.createElement('button');
        if (equipped) {
          btn.className = 'btn ghost sm';
          btn.textContent = 'Equipada';
          btn.disabled = true;
        } else if (owned) {
          btn.className = 'btn blue sm';
          btn.textContent = 'Equipar';
          btn.onclick = () => {
            this._equipTool(tool.id);
            this._renderShop();
          };
        } else {
          btn.className = 'btn primary sm';
          btn.textContent = `Comprar ${this._fmtMoney(price)}`;
          btn.disabled = this.state.money < price;
          btn.onclick = () => {
            if (this.state.money < price) return;
            this.state.money -= price;
            this.state.ownedTools[tool.id] = true;
            this._equipTool(tool.id);
            this.sfx.cash();
            this._renderShop();
          };
        }
        row.appendChild(btn);
        body.appendChild(row);
      }
    } else if (this.shopTab === 'tool-upgrades') {
      const isQuick = this.shopMode === 'quick';
      const list = isQuick
        ? TOOLS.filter((t) => t.id === this.state.equippedTool)
        : TOOLS.filter((t) => this.state.ownedTools[t.id]);

      for (const tool of list) {
        const head = document.createElement('div');
        head.className = 'shop-group-title';
        head.textContent = `Mejoras independientes · ${tool.name}`;
        body.appendChild(head);

        const upgs = isQuick ? tool.upgrades.filter((u) => u.quickAvailable) : tool.upgrades;
        for (const upg of upgs) {
          const lv = this._getToolLevel(tool.id, upg.id);
          const maxLv = upg.costs.length;
          const isMax = lv >= maxLv;
          const cost = isMax ? 0 : this._getPrice(upg.costs[lv]);
          const tagHtml = upg.tag ? `<span class="upg-tag">${upg.tag}</span>` : '';

          const row = document.createElement('div');
          row.className = 'shop-item';
          row.innerHTML = `
            <div>
              <h3>${upg.name}${tagHtml}</h3>
              <p>${upg.desc}</p>
              <div class="level-pips">
                ${Array.from({ length: maxLv }, (_, i) => `<span class="level-pip${i < lv ? ' on' : ''}"></span>`).join('')}
              </div>
            </div>
          `;
          const btn = document.createElement('button');
          if (isMax) {
            btn.className = 'btn ghost sm';
            btn.textContent = 'Máximo';
            btn.disabled = true;
          } else {
            btn.className = 'btn primary sm';
            btn.textContent = `Mejorar ${this._fmtMoney(cost)}`;
            btn.disabled = this.state.money < cost;
            btn.onclick = () => {
              if (this.state.money < cost) return;
              this.state.money -= cost;
              this.state.toolUpgrades[`${tool.id}:${upg.id}`] = lv + 1;
              this.sfx.cash();
              this._updateHUD();
              this._renderShop();
            };
          }
          row.appendChild(btn);
          body.appendChild(row);
        }
      }
    } else {
      const isQuick = this.shopMode === 'quick';
      const upgs = isQuick ? CHAR_UPGRADES.filter((u) => u.quickAvailable) : CHAR_UPGRADES;

      for (const upg of upgs) {
        const lv = this.state.charUpgrades[upg.id];
        const maxLv = upg.costs.length;
        const isMax = lv >= maxLv;
        const cost = isMax ? 0 : this._getPrice(upg.costs[lv]);
        const tagHtml = upg.tag ? `<span class="upg-tag">${upg.tag}</span>` : '';

        const row = document.createElement('div');
        row.className = 'shop-item';
        row.innerHTML = `
          <div>
            <h3>${upg.name}${tagHtml}</h3>
            <p>${upg.desc}</p>
            <div class="level-pips">
              ${Array.from({ length: maxLv }, (_, i) => `<span class="level-pip${i < lv ? ' on' : ''}"></span>`).join('')}
            </div>
          </div>
        `;
        const btn = document.createElement('button');
        if (isMax) {
          btn.className = 'btn ghost sm';
          btn.textContent = 'Máximo';
          btn.disabled = true;
        } else {
          btn.className = 'btn primary sm';
          btn.textContent = `Mejorar ${this._fmtMoney(cost)}`;
          btn.disabled = this.state.money < cost;
          btn.onclick = () => {
            if (this.state.money < cost) return;
            this.state.money -= cost;
            this.state.charUpgrades[upg.id] = lv + 1;
            this.sfx.cash();
            this._updateHUD();
            this._renderShop();
          };
        }
        row.appendChild(btn);
        body.appendChild(row);
      }
    }
  }

  _openFigurePicker() {
    this.mode = 'modal';
    if (document.pointerLockElement) document.exitPointerLock();

    const room = ROOMS[this.state.roomIndex];
    this.el.figureMultLabel.textContent = `×${this._getFigureMultiplier()}`;
    this.el.figureGrid.innerHTML = '';

    for (const figId of room.figures) {
      const fig = FIGURES[figId];
      const payout = this._getFigurePayout(fig);
      const card = document.createElement('div');
      card.className = 'figure-card';
      card.innerHTML = `
        <div>
          <span class="step-tag">${room.name}</span>
          <h3>${fig.name}</h3>
          <p>${fig.desc}</p>
        </div>
        <div>
          <div class="figure-meta">
            <span>${fig.cost.toLocaleString('es-ES')} piezas</span>
            <strong>+${this._fmtMoney(payout)}</strong>
          </div>
        </div>
      `;
      const btn = document.createElement('button');
      btn.className = 'btn green sm';
      btn.textContent = 'Colocar plano en mesa';
      btn.onclick = () => {
        this.state.activeFigure = { id: fig.id, built: 0 };
        this.world.setActiveFigure(fig.id);
        this._toast(`Plano activo: ${fig.name}. Mantén E en la mesa para montar.`);
        this.resumePlay();
      };
      card.appendChild(btn);
      this.el.figureGrid.appendChild(card);
    }

    this.el.figureModal.classList.remove('hidden');
  }

  _openBlessingModal() {
    this.mode = 'modal';
    if (document.pointerLockElement) document.exitPointerLock();

    const choices = rollBlessings();
    this.el.blessingGrid.innerHTML = '';

    for (const b of choices) {
      const card = document.createElement('button');
      card.className = `blessing-card rar-${b.rarity}`;
      card.innerHTML = `
        <div>
          <span class="rarity-tag ${b.rarity}">${b.rarityLabel}</span>
          <h3>${b.name}</h3>
          <p>${b.desc}</p>
        </div>
        <span class="choose-cta">Elegir esta mejora &rarr;</span>
      `;
      card.onclick = () => {
        this.state.blessing = b;
        if (b.id === 'caja_oro') {
          const bonus = 800 * (this.state.roomIndex + 1);
          this._addMoney(bonus);
          this._toast(`Bono inmediato de Caja de Oro: +${this._fmtMoney(bonus)}`, 'gold');
        } else {
          this._toast(`Bonificación activa: ${b.name}`, 'gold');
        }
        this.sfx.fanfare();
        this.resumePlay();
      };
      this.el.blessingGrid.appendChild(card);
    }

    this.el.blessingModal.classList.remove('hidden');
  }

  _openVictory() {
    this.mode = 'victory';
    if (document.pointerLockElement) document.exitPointerLock();
    this.sfx.fanfare();

    const elapsedSec = Math.floor((performance.now() - this.state.startTime) / 1000);
    const mins = Math.floor(elapsedSec / 60);
    const secs = String(elapsedSec % 60).padStart(2, '0');
    const bestTool = TOOLS.find((t) => t.id === this.state.equippedTool)?.name || 'Mano';

    const stats = [
      ['Tiempo total', `${mins}:${secs}`],
      ['Piezas limpiadas', this.state.totalBricksCleaned.toLocaleString('es-ES')],
      ['Dinero acumulado', this._fmtMoney(this.state.totalMoneyEarned)],
      ['Figuras montadas', String(this.state.figuresCompleted)],
      ['Herramienta final', bestTool],
      ['Minifigura dorada', this.state.blessing ? this.state.blessing.name : 'No encontrada'],
    ];

    this.el.victoryStats.innerHTML = stats
      .map(([label, val]) => `<div class="stat-box"><span>${label}</span><strong>${val}</strong></div>`)
      .join('');
    this.el.victoryScreen.classList.remove('hidden');
  }

  _updateHUD() {
    const room = ROOMS[this.state.roomIndex];
    const total = this.world.totalBricks || room.brickCount;
    const cleaned = total - this.world.remainingBricks;
    const pct = total > 0 ? Math.floor((cleaned / total) * 100) : 0;

    this.el.roomStep.textContent = room.step;
    this.el.roomName.textContent = room.name;
    this.el.roomCount.textContent = `${cleaned.toLocaleString('es-ES')} / ${total.toLocaleString('es-ES')} piezas`;
    this.el.roomPct.textContent = `${pct}%`;
    this.el.roomBar.style.width = `${pct}%`;

    this.el.money.textContent = this._fmtMoney(this.state.money);

    if (this.state.blessing) {
      this.el.blessingPill.classList.remove('hidden');
      this.el.blessingName.textContent = this.state.blessing.name;
    } else {
      this.el.blessingPill.classList.add('hidden');
    }

    const st = this._getCurrentToolStats();
    this.el.toolIcon.innerHTML = TOOL_ICONS[st.tool.id];
    this.el.toolName.textContent = st.tool.name;
    this.el.toolSub.textContent = this.state.carried >= st.cap ? 'Mochila llena — vacía en caja o mesa' : 'Capacidad de carga';
    this.el.carried.textContent = this.state.carried.toLocaleString('es-ES');
    this.el.cap.textContent = `/ ${st.cap.toLocaleString('es-ES')}`;
    const capPct = Math.min(100, (this.state.carried / st.cap) * 100);
    this.el.capBar.style.width = `${capPct}%`;
    this.el.capBar.classList.toggle('full', this.state.carried >= st.cap);

    if (this.state.activeFigure) {
      const fig = FIGURES[this.state.activeFigure.id];
      const fPct = Math.min(100, (this.state.activeFigure.built / fig.cost) * 100);
      this.el.figMini.classList.remove('hidden');
      this.el.figName.textContent = fig.name;
      this.el.figBar.style.width = `${fPct}%`;
      this.el.figCount.textContent = `${this.state.activeFigure.built.toLocaleString('es-ES')} / ${fig.cost.toLocaleString('es-ES')}`;
      this.el.figValue.textContent = `+${this._fmtMoney(this._getFigurePayout(fig))}`;
    } else {
      this.el.figMini.classList.add('hidden');
    }

    const allClean = this.world.remainingBricks === 0;
    this.world.setDoorUnlocked(allClean);
    if (allClean && !this.state.roomUnlockedAnnounced && this.mode === 'playing') {
      this.state.roomUnlockedAnnounced = true;
      this.sfx.fanfare();
      const next = ROOMS[this.state.roomIndex + 1];
      this._toast(
        next ? `Sala al 100%. Abre la puerta para pasar a ${next.name}.` : 'Fábrica al 100%. Abre la puerta de salida final.',
        'gold'
      );
    }

    const remainRatio = total > 0 ? this.world.remainingBricks / total : 1;
    this.world.setRadarActive(this._hasBlessing('radar') && remainRatio > 0 && remainRatio < 0.15);
  }

  _updatePrompt() {
    this.nearestStation = this.world.getNearestStation();
    if (!this.nearestStation || this.mode !== 'playing') {
      this.el.prompt.classList.add('hidden');
      this.el.crosshair.classList.remove('active');
      return;
    }

    this.el.crosshair.classList.add('active');
    const type = this.nearestStation.type;
    let key = 'E';
    let text = '';

    if (type === 'box') {
      if (this.state.carried > 0) {
        const pay = Math.round(this.state.carried * this._getBoxValuePerBrick());
        text = `Depositar ${this.state.carried.toLocaleString('es-ES')} piezas (+${this._fmtMoney(pay)})`;
      } else {
        text = 'Caja de piezas (recoge piezas primero)';
      }
    } else if (type === 'table') {
      if (!this.state.activeFigure) {
        text = 'Elegir figura para montar';
      } else {
        const fig = FIGURES[this.state.activeFigure.id];
        if (this.state.activeFigure.built >= fig.cost) {
          text = `Vender ${fig.name} (+${this._fmtMoney(this._getFigurePayout(fig))})`;
        } else if (this.state.carried > 0) {
          key = 'Mantén E';
          text = `Montar ${fig.name} (${this.state.activeFigure.built.toLocaleString('es-ES')}/${fig.cost.toLocaleString('es-ES')})`;
        } else {
          text = `Trae piezas para seguir montando ${fig.name}`;
        }
      }
    } else if (type === 'shop') {
      text = 'Abrir tienda completa del taller';
    } else if (type === 'minifig') {
      text = 'Recoger Minifigura Dorada Cromada';
    } else if (type === 'door') {
      if (this.world.remainingBricks > 0) {
        text = `Puerta cerrada (quedan ${this.world.remainingBricks.toLocaleString('es-ES')} piezas)`;
      } else if (this.state.roomIndex < ROOMS.length - 1) {
        text = `Abrir puerta hacia ${ROOMS[this.state.roomIndex + 1].name}`;
      } else {
        text = 'Abrir salida final de la fábrica';
      }
    }

    this.el.promptKey.textContent = key;
    this.el.promptText.textContent = text;
    this.el.prompt.classList.remove('hidden');
  }

  _toast(msg, tone = '') {
    const div = document.createElement('div');
    div.className = `toast${tone ? ' ' + tone : ''}`;
    div.textContent = msg;
    this.el.toasts.appendChild(div);
    setTimeout(() => div.remove(), 2700);
  }

  _fmtMoney(val) {
    return `$${Math.round(val).toLocaleString('es-ES')}`;
  }

  _loop(now) {
    const dt = Math.min(0.05, (now - this.lastTime) / 1000);
    this.lastTime = now;

    if (this.mode === 'playing') {
      const fwd = (this.keys.KeyW || this.keys.ArrowUp ? 1 : 0) - (this.keys.KeyS || this.keys.ArrowDown ? 1 : 0);
      const right = (this.keys.KeyD || this.keys.ArrowRight ? 1 : 0) - (this.keys.KeyA || this.keys.ArrowLeft ? 1 : 0);
      const usingTool = this.mouseDown && this.pointerLocked;
      const isMoving = this.world.movePlayer(fwd, right, this._getMoveSpeed(usingTool), dt);

      if (this.world.hasCrossedExitThreshold()) {
        this._crossIntoNextRoom();
      }

      const st = this._getCurrentToolStats();
      this.pickupCooldown = Math.max(0, this.pickupCooldown - dt);

      if (usingTool && this.pickupCooldown <= 0) {
        const space = st.cap - this.state.carried;
        if (space > 0) {
          let batchTake = st.batch;
          if (st.tool.id === 'mano' && st.specLv > 0 && Math.random() < st.specLv * 0.25) {
            batchTake += 1;
          }

          const got = this.world.collectBricks({
            reach: st.reach,
            radius: st.radius,
            maxTake: Math.min(space, batchTake),
            mode: st.tool.mode,
            coneDotMin: st.coneDotMin,
          });
          if (got > 0) {
            this.state.carried += got;
            this.state.totalBricksCleaned += got;
            this.pickupCooldown = st.cooldown;
            this.sfx.pickup(Math.min(5, got));
            this._updateHUD();
          }
        }
      }

      if (isMoving && st.tool.id === 'aspiradora_industrial' && st.specLv > 0) {
        this.passiveCartCooldown = Math.max(0, this.passiveCartCooldown - dt);
        const space = st.cap - this.state.carried;
        if (space > 0 && this.passiveCartCooldown <= 0) {
          const got = this.world.collectBricks({
            reach: 2.3 + st.specLv * 0.4,
            radius: 2.1 + st.specLv * 0.4,
            maxTake: Math.min(space, 12 + st.specLv * 10),
            mode: 'industrial',
            aroundPlayer: true,
          });
          if (got > 0) {
            this.state.carried += got;
            this.state.totalBricksCleaned += got;
            this.passiveCartCooldown = 0.11;
            this.sfx.pickup(1);
            this._updateHUD();
          }
        }
      }

      if (this._hasBlessing('arquitecto')) {
        this.autoMagnetCooldown = Math.max(0, this.autoMagnetCooldown - dt);
        const space = st.cap - this.state.carried;
        if (space > 0 && this.autoMagnetCooldown <= 0) {
          const got = this.world.collectBricks({
            reach: 3.6,
            radius: 3.4,
            maxTake: Math.min(space, 45),
            mode: 'industrial',
            aroundPlayer: true,
          });
          if (got > 0) {
            this.state.carried += got;
            this.state.totalBricksCleaned += got;
            this.autoMagnetCooldown = 0.075;
            this.sfx.pickup(2);
            this._updateHUD();
          }
        }
      }

      this._updatePrompt();
      this._updateAssemblyHold(dt);
      this.world.update(dt, isMoving, usingTool, false);
    } else {
      this.world.update(dt, false, false, this.mode === 'title');
    }

    requestAnimationFrame((t) => this._loop(t));
  }
}

new LegoCleanGame();
