import {
  ROOMS,
  TOOLS,
  CHAR_UPGRADES,
  FIGURES,
  ROBOTS,
  MACHINERY,
  SPECIAL_BRICKS,
  rollBlessings,
} from './data.js';
import {
  hasBlessing,
  getToolLevel,
  getRobotCount,
  getRobotLevel,
  getMachineryLevel,
  getPrice,
  canAffordSpecial,
  spendSpecial,
  getToolStats,
  getMoveSpeed,
  getBuildRate,
  getBoxValuePerBrick,
  getFigureMultiplier,
  getFigurePayout,
  getSpecialChance,
  getPrestigeBonuses,
  calculatePrestigeGain,
} from './economy.js';
import {
  createDefaultState,
  saveGame,
  loadGame,
  hasSavedGame,
  clearSave,
  exportSaveString,
  importSaveString,
} from './save.js';
import {
  MAIN_MISSIONS,
  SECONDARY_MISSIONS,
  CHALLENGE_TEMPLATES,
  getActiveMainMission,
  startChallengeInstance,
} from './missions.js';
import { getCollectionSummary, FigureViewer3D } from './collections.js';
import { AutomationSystem } from './automation.js';
import { NotificationManager } from './notifications.js?v=20261220a';
import { ModalEscapeController } from './escape-controller.js?v=20261220a';
import { MobileControls } from './mobile-controls.js';
import { MobileViewportManager } from './fullscreen.js?v=20261219f';
import { getActivePlatform, setSavedPlatformPref } from './platform.js';
import { World } from './world.js?v=20261219f';

const NUM_FMT = new Intl.NumberFormat('es-ES');

class SoundFX {
  constructor() {
    this.ctx = null;
    this.enabled = true;
    this.volume = 1.0;
  }

  unlock() {
    this._ensure();
  }

  _ensure() {
    if (!this.enabled || this.volume <= 0.001) return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) this.ctx = new AudioCtx();
    }
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
    return this.ctx;
  }

  tone(freq, dur, type = 'triangle', gainVal = 0.09, slideTo = null) {
    const ctx = this._ensure();
    if (!ctx) return;
    const vol = Math.max(0.001, gainVal * this.volume);
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, now + dur);
    g.gain.setValueAtTime(vol, now);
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

  special() {
    this.tone(880, 0.1, 'sine', 0.09, 1320);
    setTimeout(() => this.tone(1320, 0.16, 'triangle', 0.08, 1760), 70);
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
  canon_magnetico: `<svg viewBox="0 0 24 24" fill="none" stroke="#1E2229" stroke-width="2"><rect x="4" y="8" width="12" height="8" rx="2" fill="#22D3EE"/><path d="M16 9l5-2v10l-5-2"/></svg>`,
  colector_orbital: `<svg viewBox="0 0 24 24" fill="none" stroke="#1E2229" stroke-width="2"><circle cx="12" cy="12" r="5" fill="#E86A17"/><path d="M3 12h4m10 0h4M12 3v4m0 10v4"/></svg>`,
};

class LegoCleanGame {
  constructor() {
    this.platform = getActivePlatform();
    this.isMobile = this.platform === 'mobile';
    this.canvas = document.getElementById('game-canvas');
    this.world = new World(this.canvas, { isMobile: this.isMobile });
    this.automation = new AutomationSystem(this.world);
    this.sfx = new SoundFX();
    this.viewer3D = null;

    this.el = {
      hud: document.getElementById('hud'),
      roomStep: document.getElementById('hud-room-step'),
      roomName: document.getElementById('hud-room-name'),
      roomBar: document.getElementById('hud-room-bar'),
      roomCount: document.getElementById('hud-room-count'),
      roomPct: document.getElementById('hud-room-pct'),
      missionMini: document.getElementById('hud-mission-mini'),
      missionTag: document.getElementById('hud-mission-tag'),
      missionTitle: document.getElementById('hud-mission-title'),
      missionProg: document.getElementById('hud-mission-prog'),
      missionSub: document.getElementById('hud-mission-sub'),
      feverPill: document.getElementById('hud-fever-pill'),
      feverTime: document.getElementById('hud-fever-time'),
      spSilver: document.getElementById('hud-sp-silver'),
      spGold: document.getElementById('hud-sp-gold'),
      spRainbow: document.getElementById('hud-sp-rainbow'),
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
      specialToasts: document.getElementById('special-toast-stack'),
      title: document.getElementById('screen-title'),
      btnContinue: document.getElementById('btn-continue'),
      shopModal: document.getElementById('modal-shop'),
      shopBadge: document.getElementById('shop-badge'),
      shopTitle: document.getElementById('shop-title'),
      shopMoney: document.getElementById('shop-money'),
      shopNotice: document.getElementById('shop-quick-notice'),
      shopTabs: document.getElementById('shop-tabs'),
      shopBody: document.getElementById('shop-body'),
      missionsModal: document.getElementById('modal-missions'),
      missionsTabs: document.getElementById('missions-tabs'),
      missionsBody: document.getElementById('missions-body'),
      collectionsModal: document.getElementById('modal-collections'),
      collectionsList: document.getElementById('collections-list'),
      viewerCanvas: document.getElementById('collection-viewer-canvas'),
      viewerName: document.getElementById('viewer-fig-name'),
      viewerSub: document.getElementById('viewer-fig-sub'),
      viewerDesc: document.getElementById('viewer-fig-desc'),
      prestigeModal: document.getElementById('modal-prestige'),
      prestigeBody: document.getElementById('prestige-body'),
      btnOpenPrestige: document.getElementById('btn-open-prestige'),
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
    this.notifications = new NotificationManager(this.el.toasts, this.el.specialToasts);
    this.specialNotifier = this.notifications.special;
    this.escapeCtrl = new ModalEscapeController({
      getMode: () => this.mode,
      getActiveOverlay: () => this._getActiveOverlay(),
      closeOverlay: (overlayId) => {
        if (overlayId === 'ios-guide') {
          const iosModal = document.getElementById('modal-ios-guide');
          if (iosModal) iosModal.classList.add('hidden');
          return;
        }
        // Al cerrar con Escape nunca solicitamos Pointer Lock en el mismo evento keydown,
        // evitando que el navegador lo cancele de inmediato y abra el menú de pausa.
        this.resumePlay({ requestLock: false });
      },
      openPause: () => this._openPause(),
    });
    this.specialSoundCooldown = 0;
    this.keys = {};
    this.mouseDown = false;
    this.pointerLocked = false;
    this._intentionalPointerUnlock = false;
    this.pickupCooldown = 0;
    this.autoMagnetCooldown = 0;
    this.passiveCartCooldown = 0;
    this.buildAccum = 0;
    this.snapSoundCooldown = 0;
    this.autosaveTimer = 0;
    this.hudDirty = true;
    this.hudRefreshTimer = 0;
    this.missionCheckDirty = false;
    this.missionCheckTimer = 0;
    this.promptTimer = 0;
    this.idleRenderTimer = 0;
    this.perfEnabled = false;
    this.perfOverlay = document.getElementById('perf-overlay');
    this.perfFpsFrames = 0;
    this.perfFpsAccum = 0;
    this.perfAvgFps = 60;
    this.perfLastDtMs = 16.6;
    this.perfUpdateTimer = 0;
    this.shopMode = 'physical';
    this.shopTab = 'tools';
    this.missionTab = 'main';
    this.nearestStation = null;
    this.steppingRoom = false;

    this.state = createDefaultState(this.platform);
    this.mobileControls = this.isMobile
      ? new MobileControls({
          onLookDelta: (dx, dy) => {
            if (this.mode === 'playing') {
              this.world.rotateLook(dx, dy, this.state.settings.sensitivity);
            }
          },
          onInteractTap: () => {
            if (this.mode === 'playing') this._handleInteractTap();
          },
          canVibrate: () => Boolean(this.state.settings.vibration),
        })
      : null;

    this.viewportMgr = this.isMobile
      ? new MobileViewportManager({
          onViewportChange: (w, h) => {
            this.world.onResize(w, h);
            if (this.mobileControls) this.mobileControls.resetAll();
          },
          onShowIOSGuide: () => {
            const modal = document.getElementById('modal-ios-guide');
            if (modal) modal.classList.remove('hidden');
          },
        })
      : null;

    this._bindEvents();

    if (this.viewportMgr) {
      this.viewportMgr.bindButtons({
        topFsBtn: document.getElementById('btn-m-fullscreen'),
        pauseFsBtn: document.getElementById('btn-pause-fullscreen'),
        iosInstallBtn: document.getElementById('btn-ios-install'),
        topIosBtn: document.getElementById('btn-m-ios-install'),
      });
    }

    if (hasSavedGame(localStorage, this.platform)) {
      this.el.btnContinue.classList.remove('hidden');
    }

    this.world.loadRoom(ROOMS[0], false, ROOMS[1], false, 0, 0);
    this.lastTime = performance.now();
    requestAnimationFrame((t) => this._loop(t));
  }

  _applySettings() {
    const s = this.state.settings;
    const setVal = (id, val) => { const el = document.getElementById(id); if (el) el.value = String(val); };
    const setChk = (id, val) => { const el = document.getElementById(id); if (el) el.checked = Boolean(val); };

    setVal('opt-sens', s.sensitivity);
    setChk('opt-sound', s.sound);
    setVal('opt-quality', s.quality);
    setVal('opt-volume', s.volume ?? 1.0);
    setChk('opt-vibration', s.vibration !== false);
    setVal('opt-joy-size', s.joystickSize ?? 1.0);
    setVal('opt-btn-size', s.buttonSize ?? 1.0);
    setVal('opt-ctrl-opacity', s.controlsOpacity ?? 0.85);

    this.sfx.enabled = s.sound;
    this.sfx.volume = s.volume ?? 1.0;
    this.world.setQuality(s.quality);

    if (this.mobileControls) {
      this.mobileControls.applyLayoutPreferences({
        joystickSize: s.joystickSize ?? 1.0,
        buttonSize: s.buttonSize ?? 1.0,
        controlsOpacity: s.controlsOpacity ?? 0.85,
      });
    }
  }

  _persistSave() {
    const room = ROOMS[this.state.roomIndex];
    if (room && this.mode !== 'title') {
      const cleaned = Math.max(0, (this.world.totalBricks || room.brickCount) - this.world.remainingBricks);
      this.state.roomProgress[room.id] = {
        cleaned,
        total: room.brickCount,
        completed: this.world.remainingBricks === 0 || Boolean(this.state.roomProgress[room.id]?.completed),
      };
    }
    saveGame(this.state, localStorage, this.platform);
  }

  _bindEvents() {
    this.el.btnContinue.addEventListener('click', () => {
      this.sfx.unlock();
      this.continueSavedRun();
    });
    document.getElementById('btn-play').addEventListener('click', () => {
      try { this.sfx.unlock(); } catch { /* ignore */ }
      if (hasSavedGame(localStorage, this.platform)) {
        try {
          if (!confirm('¿Iniciar una nueva partida? Se sobrescribirá el guardado actual de este dispositivo.')) return;
        } catch {
          // Algunos navegadores embebidos bloquean confirm()
        }
      }
      this.startNewRun();
    });

    // Botones de cambio manual de versión (PC <-> Móvil)
    const switchPlatform = () => {
      const target = this.isMobile ? 'pc' : 'mobile';
      this._persistSave();
      setSavedPlatformPref(target);
      window.location.href = target === 'mobile' ? '../mobile/' : '../pc/';
    };
    const sw1 = document.getElementById('btn-switch-platform');
    if (sw1) sw1.addEventListener('click', switchPlatform);
    const sw2 = document.getElementById('btn-switch-platform-pause');
    if (sw2) sw2.addEventListener('click', switchPlatform);

    // Botones de menú táctil en versión móvil
    const bindTouchMenu = (id, fn) => {
      const el = document.getElementById(id);
      if (el) el.addEventListener('click', () => { this.sfx.unlock(); fn(); });
    };
    bindTouchMenu('btn-m-shop', () => this._openShop('quick'));
    bindTouchMenu('btn-m-missions', () => this._openMissionsModal());
    bindTouchMenu('btn-m-collections', () => this._openCollectionsModal());
    bindTouchMenu('btn-m-pause', () => this._openPause());

    // Desplegable compacto del indicador de misión en móvil
    if (this.isMobile && this.el.missionMini) {
      this.el.missionMini.addEventListener('click', (e) => {
        e.stopPropagation();
        const open = this.el.missionMini.classList.toggle('expanded');
        this.el.missionMini.setAttribute('aria-expanded', String(open));
      });
    }

    // Desbloqueo seguro de audio en iOS Safari / Android Chrome al primer toque
    window.addEventListener('pointerdown', () => this.sfx.unlock(), { once: true });
    document.getElementById('btn-new-run').addEventListener('click', () => {
      if (!confirm('¿Empezar una nueva partida desde cero?')) return;
      this.startNewRun();
    });
    document.getElementById('btn-keep-playing').addEventListener('click', () => {
      this.el.victoryScreen.classList.add('hidden');
      this.resumePlay();
    });
    document.getElementById('btn-restart-pause').addEventListener('click', () => {
      if (!confirm('¿Reiniciar la partida y borrar el progreso actual?')) return;
      this.startNewRun();
    });

    document.getElementById('btn-resume').addEventListener('click', () => this.resumePlay());
    document.getElementById('btn-close-shop').addEventListener('click', () => this.resumePlay());
    document.getElementById('btn-close-missions').addEventListener('click', () => this.resumePlay());
    document.getElementById('btn-close-collections').addEventListener('click', () => this.resumePlay());
    document.getElementById('btn-close-prestige').addEventListener('click', () => this.resumePlay());
    document.getElementById('btn-close-figure').addEventListener('click', () => this.resumePlay());
    document.getElementById('btn-open-admin').addEventListener('click', () => this._openAdminModal());
    document.getElementById('btn-close-admin').addEventListener('click', () => this.resumePlay());
    this.el.btnOpenPrestige.addEventListener('click', () => this._openPrestigeModal());
    document.getElementById('btn-confirm-prestige').addEventListener('click', () => this._executePrestige());

    // Exportar / Importar guardado
    document.getElementById('btn-export-save').addEventListener('click', () => {
      this._persistSave();
      const json = exportSaveString(this.state);
      const blob = new Blob([json], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `cleanpieces_save_${Date.now()}.json`;
      a.click();
      URL.revokeObjectURL(url);
      this._toast('Guardado exportado como archivo JSON.', 'good');
    });

    document.getElementById('btn-import-save').addEventListener('click', () => {
      const pasted = prompt('Pega aquí el contenido JSON de tu archivo de guardado:');
      if (!pasted) return;
      try {
        const imported = importSaveString(pasted, this.platform);
        this.state = imported;
        saveGame(this.state, localStorage, this.platform);
        this._applySettings();
        this._loadRoom(this.state.roomIndex, false, true);
        this._toast('Guardado importado correctamente.', 'gold');
        this.resumePlay();
      } catch {
        this._toast('Error: el texto pegado no es un guardado válido.', 'warn');
      }
    });

    // Panel Admin (F2)
    document.getElementById('adm-money-25k').addEventListener('click', () => {
      this._addMoney(25000);
      this.sfx.cash();
      this._updateHUD();
      this._toast('[ADMIN] +$25.000', 'gold');
    });
    document.getElementById('adm-money-500k').addEventListener('click', () => {
      this._addMoney(500000);
      this.sfx.cash();
      this._updateHUD();
      this._toast('[ADMIN] +$500.000', 'gold');
    });
    document.getElementById('adm-money-5m').addEventListener('click', () => {
      this._addMoney(5000000);
      this.sfx.cash();
      this._updateHUD();
      this._toast('[ADMIN] +$5.000.000', 'gold');
    });
    document.getElementById('adm-unlock-tools').addEventListener('click', () => {
      for (const t of TOOLS) this.state.ownedTools[t.id] = true;
      this._equipTool('colector_orbital');
      this.sfx.fanfare();
      this._toast('[ADMIN] 7 herramientas desbloqueadas (teclas 1-7)', 'gold');
    });
    document.getElementById('adm-add-special').addEventListener('click', () => {
      this.state.specialBricks.silver += 20;
      this.state.specialBricks.gold += 20;
      this.state.specialBricks.rainbow += 20;
      this.state.specialStats.silver += 20;
      this.state.specialStats.gold += 20;
      this.state.specialStats.rainbow += 20;
      this.sfx.special();
      this._updateHUD();
      this._toast('[ADMIN] +20 Plateadas, Doradas y Arcoíris', 'gold');
    });
    document.getElementById('adm-spawn-auto').addEventListener('click', () => {
      this.state.robots.compact.count = Math.max(1, this.state.robots.compact.count);
      this.state.robots.sorter.count = Math.max(1, this.state.robots.sorter.count);
      this.state.robots.industrial.count = Math.max(1, this.state.robots.industrial.count);
      for (const m of MACHINERY) this.state.machinery[m.id] = Math.max(1, this.state.machinery[m.id]);
      this.automation.syncWithState(this.state);
      this.sfx.fanfare();
      this._toast('[ADMIN] Robots y maquinaria desplegados en sala', 'gold');
    });
    document.getElementById('adm-open-door').addEventListener('click', () => {
      this.world.forceOpenExitDoor();
      this.sfx.doorOpen();
      this._toast('[ADMIN] Puerta de salida abierta', 'gold');
      this.resumePlay();
    });
    document.getElementById('adm-clear-room').addEventListener('click', () => {
      this.world.remainingBricks = 0;
      this.world.remainingVisualBricks = 0;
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
    document.getElementById('adm-prestige').addEventListener('click', () => {
      this.state.maxRoomUnlocked = Math.max(this.state.maxRoomUnlocked, 6);
      this.el.adminModal.classList.add('hidden');
      this._openPrestigeModal();
    });
    document.getElementById('adm-complete-figs').addEventListener('click', () => {
      const sample = ['patito', 'coche', 'casa_arbol', 'perro_robot', 'trex'];
      for (const id of sample) this.state.completedFigures[id] = (this.state.completedFigures[id] || 0) + 1;
      this.state.figuresCompleted += 5;
      this._checkMissions();
      this.sfx.fanfare();
      this._toast('[ADMIN] 5 figuras añadidas a colecciones (pulsa C)', 'gold');
    });
    document.getElementById('adm-clear-save').addEventListener('click', () => {
      clearSave(localStorage, this.platform);
      this._toast('[ADMIN] Guardado local eliminado', 'warn');
    });

    // Ajustes en pausa (PC y Móvil)
    document.getElementById('opt-sens').addEventListener('input', (e) => {
      this.state.settings.sensitivity = parseFloat(e.target.value);
    });
    document.getElementById('opt-sound').addEventListener('change', (e) => {
      this.state.settings.sound = e.target.checked;
      this.sfx.enabled = e.target.checked;
    });
    document.getElementById('opt-quality').addEventListener('change', (e) => {
      this.state.settings.quality = e.target.value;
      this.world.setQuality(e.target.value);
      this._persistSave();
    });

    const optVol = document.getElementById('opt-volume');
    if (optVol) optVol.addEventListener('input', (e) => {
      this.state.settings.volume = parseFloat(e.target.value);
      this.sfx.volume = this.state.settings.volume;
    });
    const optVib = document.getElementById('opt-vibration');
    if (optVib) optVib.addEventListener('change', (e) => {
      this.state.settings.vibration = e.target.checked;
    });
    const optPerf = document.getElementById('opt-perf-diag');
    if (optPerf) optPerf.addEventListener('change', (e) => {
      this.perfEnabled = e.target.checked;
      if (this.perfOverlay) this.perfOverlay.classList.toggle('hidden', !this.perfEnabled);
    });
    const closeIos = document.getElementById('btn-close-ios-guide');
    if (closeIos) closeIos.addEventListener('click', () => {
      const m = document.getElementById('modal-ios-guide');
      if (m) m.classList.add('hidden');
    });
    const bindLayoutOpt = (id, key) => {
      const el = document.getElementById(id);
      if (!el) return;
      el.addEventListener('input', (e) => {
        this.state.settings[key] = parseFloat(e.target.value);
        if (this.mobileControls) this.mobileControls.applyLayoutPreferences(this.state.settings);
      });
    };
    bindLayoutOpt('opt-joy-size', 'joystickSize');
    bindLayoutOpt('opt-btn-size', 'buttonSize');
    bindLayoutOpt('opt-ctrl-opacity', 'controlsOpacity');

    // Pestañas tienda y misiones
    this.el.shopTabs.querySelectorAll('.tab-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.shopTab = btn.dataset.tab;
        this._renderShop();
      });
    });
    this.el.missionsTabs.querySelectorAll('.tab-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.missionTab = btn.dataset.mtab;
        this._renderMissions();
      });
    });

    // Guardado seguro y pausa automática en móvil al cambiar de aplicación / llamada
    window.addEventListener('beforeunload', () => this._persistSave());
    document.addEventListener('visibilitychange', () => {
      if (document.hidden && this.mode !== 'title') {
        this._persistSave();
        if (this.isMobile && this.mode === 'playing') {
          this._openPause();
        }
      }
    });

    if (!this.isMobile) {
      document.addEventListener('pointerlockchange', () => {
        const wasLocked = this.pointerLocked;
        this.pointerLocked = document.pointerLockElement === this.canvas;
        if (this._intentionalPointerUnlock) {
          this._intentionalPointerUnlock = false;
          return;
        }
        if (wasLocked && !this.pointerLocked && this.mode === 'playing') {
          this.mouseDown = false;
          this.keys = {};
          this.escapeCtrl.handlePointerLockLost(wasLocked, this.pointerLocked);
        }
      });

      this.canvas.addEventListener('mousedown', (e) => {
        if (e.button !== 0) return;
        if (this.mode === 'playing') {
          if (!this.pointerLocked) this._requestPointerLockSafe();
          else this.mouseDown = true;
        }
      });

      window.addEventListener('mouseup', (e) => {
        if (e.button === 0) this.mouseDown = false;
      });

      window.addEventListener('mousemove', (e) => {
        if (this.mode === 'playing' && this.pointerLocked) {
          this.world.rotateLook(e.movementX, e.movementY, this.state.settings.sensitivity);
        }
      });
    }

    window.addEventListener('keydown', (e) => {
      const code = e.code;

      if (code === 'Escape') {
        this.escapeCtrl.handleEscapeKey(e);
        return;
      }

      if (this.mode === 'playing' || this.mode === 'modal' || this.mode === 'pause') {
        if (code === 'F2' && !e.repeat) {
          e.preventDefault();
          if (!this.el.adminModal.classList.contains('hidden')) this.resumePlay();
          else this._openAdminModal();
          return;
        }
      }

      this.keys[code] = true;

      if (this.mode === 'playing') {
        if (code === 'KeyB' && !e.repeat) {
          e.preventDefault();
          this._openShop('quick');
        } else if (code === 'KeyM' && !e.repeat) {
          e.preventDefault();
          this._openMissionsModal();
        } else if (code === 'KeyC' && !e.repeat) {
          e.preventDefault();
          this._openCollectionsModal();
        } else if (code === 'KeyE' && !e.repeat) {
          e.preventDefault();
          this._handleInteractTap();
        } else if (code >= 'Digit1' && code <= 'Digit7' && !e.repeat) {
          const idx = parseInt(code.slice(-1), 10) - 1;
          const tool = TOOLS[idx];
          if (tool && this.state.ownedTools[tool.id]) {
            this._equipTool(tool.id);
          }
        }
      } else if (this.mode === 'modal' && !e.repeat && (code === 'KeyB' || code === 'KeyM' || code === 'KeyC')) {
        if (!this.el.blessingModal.classList.contains('hidden')) return;
        e.preventDefault();
        this.resumePlay();
      }
    });

    window.addEventListener('keyup', (e) => {
      this.keys[e.code] = false;
    });
  }

  continueSavedRun() {
    const loaded = loadGame(localStorage, this.platform);
    if (!loaded) {
      this.startNewRun();
      return;
    }
    this.state = loaded;
    this._applySettings();
    this._hideAllOverlays();
    this.el.hud.classList.remove('hidden');
    this._loadRoom(this.state.roomIndex, false, true);
    this._toast('Partida cargada automáticamente.', 'good');
    this.resumePlay();
  }

  startNewRun() {
    clearSave(localStorage, this.platform);
    this.state = createDefaultState(this.platform);
    this._applySettings();
    this._hideAllOverlays();
    this.el.hud.classList.remove('hidden');
    this._loadRoom(0, false, false);
    this.notifications.clear();
    this._persistSave();
    this.resumePlay();
  }

  _getActiveOverlay() {
    const iosModal = document.getElementById('modal-ios-guide');
    if (iosModal && !iosModal.classList.contains('hidden')) return { id: 'ios-guide', dismissible: true };
    if (!this.el.blessingModal.classList.contains('hidden')) return { id: 'blessing', dismissible: false };
    if (!this.el.adminModal.classList.contains('hidden')) return { id: 'admin', dismissible: true };
    if (!this.el.prestigeModal.classList.contains('hidden')) return { id: 'prestige', dismissible: true };
    if (!this.el.figureModal.classList.contains('hidden')) return { id: 'figure', dismissible: true };
    if (!this.el.collectionsModal.classList.contains('hidden')) return { id: 'collections', dismissible: true };
    if (!this.el.missionsModal.classList.contains('hidden')) return { id: 'missions', dismissible: true };
    if (!this.el.shopModal.classList.contains('hidden')) return { id: 'shop', dismissible: true };
    if (!this.el.pauseModal.classList.contains('hidden')) return { id: 'pause', dismissible: true };
    return null;
  }

  _requestPointerLockSafe() {
    if (this.isMobile || !this.canvas || typeof this.canvas.requestPointerLock !== 'function') return;
    this._intentionalPointerUnlock = false;
    try {
      const res = this.canvas.requestPointerLock();
      if (res && typeof res.catch === 'function') res.catch(() => {});
    } catch {
      // Algunos navegadores bloquean requestPointerLock justo tras Escape; el siguiente click lo reactiva.
    }
  }

  _exitPointerLockIntentional() {
    if (document.pointerLockElement) {
      this._intentionalPointerUnlock = true;
      document.exitPointerLock();
    }
  }

  _hideAllOverlays() {
    this.el.title.classList.add('hidden');
    this.el.victoryScreen.classList.add('hidden');
    this.el.pauseModal.classList.add('hidden');
    this.el.shopModal.classList.add('hidden');
    this.el.missionsModal.classList.add('hidden');
    this.el.collectionsModal.classList.add('hidden');
    this.el.prestigeModal.classList.add('hidden');
    this.el.figureModal.classList.add('hidden');
    this.el.blessingModal.classList.add('hidden');
    this.el.adminModal.classList.add('hidden');
    const iosModal = document.getElementById('modal-ios-guide');
    if (iosModal) iosModal.classList.add('hidden');
    if (this.mobileControls) this.mobileControls.setEnabled(false);
    if (this.viewer3D) this.viewer3D.stop();
  }

  _loadRoom(index, enteredFromDoor = false, restoreProgress = false) {
    this.state.roomIndex = index;
    this.notifications.clear();
    this.state.maxRoomUnlocked = Math.max(this.state.maxRoomUnlocked || 0, index);
    if (!restoreProgress) this.state.activeFigure = null;
    this.state.roomUnlockedAnnounced = false;

    const room = ROOMS[index];
    const nextRoom = ROOMS[index + 1] || null;
    const hasGolden = !this.state.goldenFound && this.state.goldenRoomIndex === index;
    const savedProg = restoreProgress && this.state.roomProgress[room.id] ? this.state.roomProgress[room.id].cleaned : 0;

    this.world.loadRoom(room, hasGolden, nextRoom, enteredFromDoor, savedProg, index);
    this.world.setTool(this.state.equippedTool);

    if (restoreProgress && this.state.activeFigure && FIGURES[this.state.activeFigure.id]) {
      this.world.setActiveFigure(this.state.activeFigure.id);
      const fig = FIGURES[this.state.activeFigure.id];
      this.world.updateFigureProgress(this.state.activeFigure.built / fig.cost);
    }

    this.automation.syncWithState(this.state);
    this._checkMissions();
    this._updateHUD();
    this._persistSave();

    if (enteredFromDoor) {
      setTimeout(() => this.sfx.doorClose(), 260);
    }
  }

  _crossIntoNextRoom() {
    if (this.steppingRoom) return;
    const currRoom = ROOMS[this.state.roomIndex];
    this.state.roomProgress[currRoom.id] = { cleaned: currRoom.brickCount, total: currRoom.brickCount, completed: true };

    if (this.state.roomIndex >= ROOMS.length - 1) {
      this._checkMissions();
      this._persistSave();
      this._openVictory();
      return;
    }

    this.steppingRoom = true;
    this.el.stepFade.classList.add('on');
    setTimeout(() => {
      this._loadRoom(this.state.roomIndex + 1, true, false);
      setTimeout(() => {
        this.el.stepFade.classList.remove('on');
        this.steppingRoom = false;
      }, 90);
    }, 130);
  }

  resumePlay({ requestLock = true } = {}) {
    this._hideAllOverlays();
    this.mode = 'playing';
    this.keys = {};
    this.mouseDown = false;
    if (this.isMobile) {
      if (this.mobileControls) this.mobileControls.setEnabled(true);
    } else if (requestLock) {
      this._requestPointerLockSafe();
    }
    this._updateHUD();
  }

  _openPause() {
    this._persistSave();
    this.mode = 'pause';
    if (this.mobileControls) this.mobileControls.setEnabled(false);
    this.el.btnOpenPrestige.classList.toggle('hidden', (this.state.maxRoomUnlocked || 0) < 6);
    this.el.pauseModal.classList.remove('hidden');
  }

  _openAdminModal() {
    this.mode = 'modal';
    this._exitPointerLockIntentional();
    this._hideAllOverlays();

    this.el.adminRoomsGrid.innerHTML = '';
    ROOMS.forEach((room, idx) => {
      const btn = document.createElement('button');
      const isCurr = idx === this.state.roomIndex;
      btn.className = `btn sm ${isCurr ? 'blue' : 'secondary'}`;
      btn.textContent = `${room.step} · ${room.name}${isCurr ? ' (actual)' : ''}`;
      btn.onclick = () => {
        this._loadRoom(idx, true, false);
        this._toast(`[ADMIN] Zona -> ${room.name}`, 'gold');
        this.resumePlay();
      };
      this.el.adminRoomsGrid.appendChild(btn);
    });

    this.el.adminModal.classList.remove('hidden');
  }

  _addMoney(amount) {
    const rounded = Math.round(amount);
    if (rounded <= 0) return;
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

  _grantSpecialBrick(typeId, qty = 1, silent = false) {
    if (qty <= 0 || !SPECIAL_BRICKS[typeId]) return;
    const spec = SPECIAL_BRICKS[typeId];
    this.state.specialBricks[typeId] = (this.state.specialBricks[typeId] || 0) + qty;
    this.state.specialStats[typeId] = (this.state.specialStats[typeId] || 0) + qty;
    const cashBonus = Math.round(qty * getBoxValuePerBrick(this.state) * spec.valueMult);
    this._addMoney(cashBonus);

    if (typeId === 'rainbow') {
      this.state.feverTimer = Math.max(this.state.feverTimer || 0, spec.feverSeconds || 12);
    }
    if (!silent) {
      if (this.specialSoundCooldown <= 0) {
        this.sfx.special();
        this.specialSoundCooldown = 0.35;
      }
      this.specialNotifier.record(typeId, qty, cashBonus, performance.now());
    }
  }

  _processCollectedResult(res, sourceToolId = null, isRobot = false, isMachinery = false) {
    if (!res || res.logicalCount <= 0) return;
    const qty = res.logicalCount;
    this.state.totalBricksCleaned += qty;
    if (isRobot) this.state.robotBricksCleaned += qty;
    if (isMachinery) this.state.machineryBricksCleaned += qty;
    if (sourceToolId) {
      this.state.toolCleaned[sourceToolId] = (this.state.toolCleaned[sourceToolId] || 0) + qty;
    }

    // Colores recogidos
    const colorMult = sourceToolId === 'cubo' ? 1 + getToolLevel(this.state, 'cubo', 'sort') * 0.2 : 1;
    for (let c = 0; c < 8; c++) {
      if (res.colorCounts[c] > 0) {
        this.state.colorCleaned[c] += Math.round(res.colorCounts[c] * colorMult);
      }
    }

    // Desafío activo
    const ch = this.state.missions.activeChallenge;
    if (ch && !isRobot && !isMachinery) {
      let gain = 0;
      if (ch.rule === 'any') gain = qty;
      else if (ch.rule === 'tool' && sourceToolId === ch.toolId) gain = qty;
      else if (ch.rule === 'color' && ch.colorIdx >= 0) gain = Math.round(res.colorCounts[ch.colorIdx] * colorMult);
      if (gain > 0) {
        ch.current = Math.min(ch.goal, ch.current + gain);
        if (ch.current >= ch.goal) this._completeActiveChallenge();
      }
    }

    // Piezas especiales encontradas físicamente en el suelo
    for (const typeId of ['silver', 'gold', 'rainbow']) {
      if (res.specials[typeId] > 0) {
        this._grantSpecialBrick(typeId, res.specials[typeId], isRobot || isMachinery);
      }
    }

    // Sistema de probabilidad controlada + contador garantizado (pity sobre ladrillos físicos recogidos)
    const visualQty = Math.max(1, res.visualCount || 1);
    for (const typeId of ['silver', 'gold', 'rainbow']) {
      const spec = SPECIAL_BRICKS[typeId];
      if (this.state.roomIndex < spec.minRoomIndex) continue;
      const pityThreshold = spec.pityEveryVisual || 100;
      this.state.pityCounters[typeId] = (this.state.pityCounters[typeId] || 0) + visualQty;

      if (this.state.pityCounters[typeId] >= pityThreshold) {
        const guaranteed = Math.floor(this.state.pityCounters[typeId] / pityThreshold);
        this.state.pityCounters[typeId] %= pityThreshold;
        this._grantSpecialBrick(typeId, guaranteed, isRobot || isMachinery);
      } else if (!isMachinery) {
        const chance = getSpecialChance(this.state, typeId, sourceToolId || this.state.equippedTool);
        if (chance > 0 && Math.random() < Math.min(0.28, chance * Math.min(3, Math.sqrt(visualQty)))) {
          this.state.pityCounters[typeId] = 0;
          this._grantSpecialBrick(typeId, 1, isRobot);
        }
      }
    }

    this.missionCheckDirty = true;
  }

  _applyReward(reward, label) {
    if (!reward) return;
    if (reward.money) this._addMoney(reward.money);
    if (reward.special) {
      for (const [k, qty] of Object.entries(reward.special)) {
        if (qty > 0) {
          this.state.specialBricks[k] = (this.state.specialBricks[k] || 0) + qty;
          this.state.specialStats[k] = (this.state.specialStats[k] || 0) + qty;
        }
      }
    }
    this.sfx.fanfare();
    const parts = [];
    if (reward.money) parts.push(`+${this._fmtMoney(reward.money)}`);
    if (reward.special) {
      for (const [k, qty] of Object.entries(reward.special)) {
        if (qty > 0) parts.push(`+${qty} ${SPECIAL_BRICKS[k].name}`);
      }
    }
    this._toast(`${label}: ${parts.join(' · ')}`, 'gold');
  }

  _checkMissions() {
    for (const m of MAIN_MISSIONS) {
      if (this.state.missions.completedMain[m.id]) continue;
      if (m.progress(this.state) >= m.goal) {
        this.state.missions.completedMain[m.id] = true;
        this._applyReward(m.reward, `Misión completada · ${m.title}`);
      }
    }
    for (const s of SECONDARY_MISSIONS) {
      if (this.state.missions.completedSecondary[s.id]) continue;
      if (s.progress(this.state) >= s.goal) {
        this.state.missions.completedSecondary[s.id] = true;
        this._applyReward(s.reward, `Objetivo secundario · ${s.title}`);
      }
    }
  }

  _completeActiveChallenge() {
    const ch = this.state.missions.activeChallenge;
    if (!ch) return;
    this.state.missions.activeChallenge = null;
    this.state.missions.challengesCompleted++;
    this._applyReward(ch.reward, `${ch.name} superado`);
    this._persistSave();
  }

  _handleInteractTap() {
    if (!this.nearestStation) return;
    const type = this.nearestStation.type;

    if (type === 'box') {
      if (this.state.carried <= 0) {
        this._toast('No llevas piezas encima.', 'warn');
        return;
      }
      const payout = Math.round(this.state.carried * getBoxValuePerBrick(this.state));
      const qty = this.state.carried;
      this.state.carried = 0;
      this._addMoney(payout);
      this.sfx.cash();
      this._toast(`+${this._fmtMoney(payout)} (${qty.toLocaleString('es-ES')} piezas en caja)`, 'good', {
        groupKey: 'box-deposit',
        count: qty,
        amount: payout,
        format: (totalPieces, totalCash) =>
          `+${this._fmtMoney(totalCash)} (${totalPieces.toLocaleString('es-ES')} piezas en caja)`,
      });
      this._updateHUD();
    } else if (type === 'table') {
      if (!this.state.activeFigure) {
        this._openFigurePicker();
      } else {
        const fig = FIGURES[this.state.activeFigure.id];
        if (this.state.activeFigure.built >= fig.cost) {
          const payout = getFigurePayout(this.state, fig);
          this._addMoney(payout);
          this.state.figuresCompleted++;
          this.state.completedFigures[fig.id] = (this.state.completedFigures[fig.id] || 0) + 1;
          this.state.activeFigure = null;
          this.world.clearFigure();
          // Garantizar 1 pieza especial al completar figuras en salas avanzadas
          if (this.state.roomIndex >= 4) this._grantSpecialBrick('rainbow', 1, true);
          else if (this.state.roomIndex >= 2) this._grantSpecialBrick('gold', 1, true);
          else if (this.state.roomIndex >= 1) this._grantSpecialBrick('silver', 1, true);

          this.sfx.fanfare();
          this._toast(`Figura vendida: ${fig.name} (+${this._fmtMoney(payout)})`, 'gold');
          this._checkMissions();
          this._persistSave();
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
        this._toast(`Aún quedan ${this.world.remainingBricks.toLocaleString('es-ES')} piezas en esta zona.`, 'warn');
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
    const holdingE = !!this.keys.KeyE || Boolean(this.mobileControls && this.mobileControls.isHoldingInteract);
    const atTable = this.nearestStation && this.nearestStation.type === 'table';
    const af = this.state.activeFigure;
    const pressLv = getMachineryLevel(this.state, 'assembly_press');

    // Prensa de ensamblaje asiste suavemente incluso sin mantener E si el jugador lleva piezas
    const autoAssist = pressLv > 0 && af && this.state.carried > 0 && !holdingE;

    if ((!holdingE || !atTable) && !autoAssist) {
      this.el.asmMeter.classList.add('hidden');
      this.buildAccum = 0;
      return;
    }
    if (!af) {
      this.el.asmMeter.classList.add('hidden');
      return;
    }

    const fig = FIGURES[af.id];
    if (af.built >= fig.cost || this.state.carried <= 0) {
      this.el.asmMeter.classList.add('hidden');
      return;
    }

    if (holdingE && atTable) this.el.asmMeter.classList.remove('hidden');
    else this.el.asmMeter.classList.add('hidden');

    const rate = autoAssist ? getBuildRate(this.state) * (0.08 * pressLv) : getBuildRate(this.state);
    this.buildAccum += rate * dt;
    const whole = Math.floor(this.buildAccum);

    if (whole > 0) {
      this.buildAccum -= whole;
      const toConsume = Math.min(whole, this.state.carried, fig.cost - af.built);
      let addedProgress = toConsume;

      const doubleChance =
        (this.state.charUpgrades.doubleSnap || 0) * 0.08 + (hasBlessing(this.state, 'fantasma') ? 0.3 : 0);

      if (doubleChance > 0) {
        if (toConsume > 30) addedProgress += Math.round(toConsume * doubleChance);
        else {
          for (let i = 0; i < toConsume; i++) if (Math.random() < doubleChance) addedProgress++;
        }
      }

      this.state.carried -= toConsume;
      af.built = Math.min(fig.cost, af.built + addedProgress);
      this.world.updateFigureProgress(af.built / fig.cost);

      if (!autoAssist && this.snapSoundCooldown <= 0) {
        this.sfx.snap();
        this.snapSoundCooldown = 0.065;
      }

      if (af.built >= fig.cost) {
        this.sfx.fanfare();
        this._toast(`${fig.name} terminada. Pulsa E en la mesa para venderla.`, 'gold');
      }
      this._updateHUD();
    }

    if (holdingE && atTable) {
      const pct = Math.min(100, Math.floor((af.built / fig.cost) * 100));
      this.el.asmName.textContent = `Montando ${fig.name}`;
      this.el.asmPct.textContent = `${pct}%`;
      this.el.asmBar.style.width = `${pct}%`;
    }
  }

  _openShop(shopMode) {
    this.shopMode = shopMode;
    this.mode = 'modal';
    this._exitPointerLockIntentional();
    this._hideAllOverlays();

    const isQuick = shopMode === 'quick';
    this.el.shopBadge.textContent = isQuick ? 'TIENDA RÁPIDA (B)' : 'MOSTRADOR DEL TALLER';
    this.el.shopTitle.textContent = isQuick ? 'Mejoras de bolsillo' : 'Catálogo completo';
    this.el.shopNotice.classList.toggle('hidden', !isQuick);

    this.el.shopTabs.querySelectorAll('.tab-btn').forEach((b) => {
      const tab = b.dataset.tab;
      const hideInQuick = isQuick && (tab === 'tools' || tab === 'robots' || tab === 'machinery' || tab === 'zones');
      b.classList.toggle('hidden', hideInQuick);
    });
    if (isQuick && !['tool-upgrades', 'character'].includes(this.shopTab)) {
      this.shopTab = 'tool-upgrades';
    }

    this._renderShop();
    this.el.shopModal.classList.remove('hidden');
  }

  _fmtSpecialReq(req) {
    if (!req) return '';
    return Object.entries(req)
      .filter(([, q]) => q > 0)
      .map(([k, q]) => `<span class="req-pill">${q} ${SPECIAL_BRICKS[k].name}</span>`)
      .join('');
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
        const lockedByRoom = tool.minRoomIndex && this.state.maxRoomUnlocked < tool.minRoomIndex;
        const owned = !!this.state.ownedTools[tool.id];
        const equipped = this.state.equippedTool === tool.id;
        const price = getPrice(this.state, tool.price);

        const row = document.createElement('div');
        row.className = `shop-item${equipped ? ' equipped' : ''}`;
        row.innerHTML = `
          <div class="shop-item-left">
            <div class="tool-icon-box">${TOOL_ICONS[tool.id]}</div>
            <div>
              <h3>${tool.name}${lockedByRoom ? ` <span class="upg-tag">Desbloquea en ${ROOMS[tool.minRoomIndex].name}</span>` : ''}</h3>
              <p>${tool.shortDesc} · Cap. base ${tool.baseCap.toLocaleString('es-ES')}</p>
            </div>
          </div>
        `;
        const btn = document.createElement('button');
        if (lockedByRoom && !owned) {
          btn.className = 'btn ghost sm';
          btn.textContent = 'Bloqueada';
          btn.disabled = true;
        } else if (equipped) {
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
            this._checkMissions();
            this._persistSave();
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
        head.textContent = `Mejoras · ${tool.name}`;
        body.appendChild(head);

        const upgs = isQuick ? tool.upgrades.filter((u) => u.quickAvailable) : tool.upgrades;
        for (const upg of upgs) {
          const lv = getToolLevel(this.state, tool.id, upg.id);
          const maxLv = upg.costs.length;
          const isMax = lv >= maxLv;
          const cost = isMax ? 0 : getPrice(this.state, upg.costs[lv]);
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
              this._persistSave();
              this._updateHUD();
              this._renderShop();
            };
          }
          row.appendChild(btn);
          body.appendChild(row);
        }
      }
    } else if (this.shopTab === 'character') {
      const isQuick = this.shopMode === 'quick';
      const upgs = isQuick ? CHAR_UPGRADES.filter((u) => u.quickAvailable) : CHAR_UPGRADES;

      for (const upg of upgs) {
        const lv = this.state.charUpgrades[upg.id] || 0;
        const maxLv = upg.costs.length;
        const isMax = lv >= maxLv;
        const cost = isMax ? 0 : getPrice(this.state, upg.costs[lv]);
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
            this._persistSave();
            this._updateHUD();
            this._renderShop();
          };
        }
        row.appendChild(btn);
        body.appendChild(row);
      }
    } else if (this.shopTab === 'robots') {
      for (const r of ROBOTS) {
        const locked = this.state.maxRoomUnlocked < r.minRoomIndex && getRobotCount(this.state, r.id) === 0;
        const count = getRobotCount(this.state, r.id);
        const isMaxUnits = count >= r.maxUnits;
        const unitCost = isMaxUnits ? 0 : getPrice(this.state, r.unitCosts[count]);
        const specReq = count === 0 ? r.specialCost : null;

        const head = document.createElement('div');
        head.className = 'shop-group-title';
        head.textContent = `${r.name} (${count}/${r.maxUnits} unidades) · ${r.role}`;
        body.appendChild(head);

        const row = document.createElement('div');
        row.className = 'shop-item';
        row.innerHTML = `
          <div>
            <h3>Desplegar ${r.name}${this._fmtSpecialReq(specReq)}</h3>
            <p>${r.desc}</p>
          </div>
        `;
        const btn = document.createElement('button');
        if (locked) {
          btn.className = 'btn ghost sm';
          btn.textContent = `Zona ${r.minRoomIndex + 1}`;
          btn.disabled = true;
        } else if (isMaxUnits) {
          btn.className = 'btn ghost sm';
          btn.textContent = 'Flota completa';
          btn.disabled = true;
        } else {
          btn.className = 'btn green sm';
          btn.textContent = `Comprar ${this._fmtMoney(unitCost)}`;
          btn.disabled = this.state.money < unitCost || !canAffordSpecial(this.state, specReq);
          btn.onclick = () => {
            if (this.state.money < unitCost || !canAffordSpecial(this.state, specReq)) return;
            this.state.money -= unitCost;
            spendSpecial(this.state, specReq);
            this.state.robots[r.id].count++;
            this.automation.syncWithState(this.state);
            this.sfx.fanfare();
            this._checkMissions();
            this._persistSave();
            this._updateHUD();
            this._renderShop();
          };
        }
        row.appendChild(btn);
        body.appendChild(row);

        if (count > 0) {
          for (const upg of r.upgrades) {
            const lv = getRobotLevel(this.state, r.id, upg.id);
            const maxLv = upg.costs.length;
            const isMax = lv >= maxLv;
            const cost = isMax ? 0 : getPrice(this.state, upg.costs[lv]);
            const req = !isMax && lv === 0 ? upg.specialReq : null;
            const uRow = document.createElement('div');
            uRow.className = 'shop-item';
            uRow.innerHTML = `
              <div>
                <h3>${upg.name}${this._fmtSpecialReq(req)}</h3>
                <p>${upg.desc}</p>
                <div class="level-pips">
                  ${Array.from({ length: maxLv }, (_, i) => `<span class="level-pip${i < lv ? ' on' : ''}"></span>`).join('')}
                </div>
              </div>
            `;
            const uBtn = document.createElement('button');
            if (isMax) {
              uBtn.className = 'btn ghost sm';
              uBtn.textContent = 'Máximo';
              uBtn.disabled = true;
            } else {
              uBtn.className = 'btn primary sm';
              uBtn.textContent = `Mejorar ${this._fmtMoney(cost)}`;
              uBtn.disabled = this.state.money < cost || !canAffordSpecial(this.state, req);
              uBtn.onclick = () => {
                if (this.state.money < cost || !canAffordSpecial(this.state, req)) return;
                this.state.money -= cost;
                spendSpecial(this.state, req);
                this.state.robots[r.id].upgrades[upg.id] = lv + 1;
                this.sfx.cash();
                this._persistSave();
                this._updateHUD();
                this._renderShop();
              };
            }
            uRow.appendChild(uBtn);
            body.appendChild(uRow);
          }
        }
      }
    } else if (this.shopTab === 'machinery') {
      for (const m of MACHINERY) {
        const lv = getMachineryLevel(this.state, m.id);
        const locked = this.state.maxRoomUnlocked < m.minRoomIndex && lv === 0;
        const maxLv = m.costs.length;
        const isMax = lv >= maxLv;
        const cost = isMax ? 0 : getPrice(this.state, m.costs[lv]);
        const req = isMax ? null : m.specialReq[lv];

        const row = document.createElement('div');
        row.className = 'shop-item';
        row.innerHTML = `
          <div>
            <h3>${m.name}${this._fmtSpecialReq(req)}</h3>
            <p>${m.desc}</p>
            <div class="level-pips">
              ${Array.from({ length: maxLv }, (_, i) => `<span class="level-pip${i < lv ? ' on' : ''}"></span>`).join('')}
            </div>
          </div>
        `;
        const btn = document.createElement('button');
        if (locked) {
          btn.className = 'btn ghost sm';
          btn.textContent = `Zona ${m.minRoomIndex + 1}`;
          btn.disabled = true;
        } else if (isMax) {
          btn.className = 'btn ghost sm';
          btn.textContent = 'Máximo';
          btn.disabled = true;
        } else {
          btn.className = 'btn primary sm';
          btn.textContent = `${lv === 0 ? 'Instalar' : 'Mejorar'} ${this._fmtMoney(cost)}`;
          btn.disabled = this.state.money < cost || !canAffordSpecial(this.state, req);
          btn.onclick = () => {
            if (this.state.money < cost || !canAffordSpecial(this.state, req)) return;
            this.state.money -= cost;
            spendSpecial(this.state, req);
            this.state.machinery[m.id] = lv + 1;
            this.automation.syncWithState(this.state);
            this.sfx.fanfare();
            this._checkMissions();
            this._persistSave();
            this._updateHUD();
            this._renderShop();
          };
        }
        row.appendChild(btn);
        body.appendChild(row);
      }
    } else if (this.shopTab === 'zones') {
      ROOMS.forEach((room, idx) => {
        const unlocked = idx <= (this.state.maxRoomUnlocked || 0);
        const isCurr = idx === this.state.roomIndex;
        const rp = this.state.roomProgress[room.id];
        const pct = rp ? Math.min(100, Math.floor((rp.cleaned / room.brickCount) * 100)) : 0;

        const row = document.createElement('div');
        row.className = `shop-item${isCurr ? ' equipped' : ''}`;
        row.innerHTML = `
          <div>
            <h3>${room.step} · ${room.name} <span class="upg-tag">${room.brickCount.toLocaleString('es-ES')} piezas</span></h3>
            <p>${room.mechanicLabel} · Progreso guardado: ${pct}%</p>
          </div>
        `;
        const btn = document.createElement('button');
        if (!unlocked) {
          btn.className = 'btn ghost sm';
          btn.textContent = 'Bloqueada';
          btn.disabled = true;
        } else if (isCurr) {
          btn.className = 'btn ghost sm';
          btn.textContent = 'Zona actual';
          btn.disabled = true;
        } else {
          btn.className = 'btn blue sm';
          btn.textContent = 'Viajar aquí';
          btn.onclick = () => {
            this._persistSave();
            this._loadRoom(idx, true, true);
            this.resumePlay();
          };
        }
        row.appendChild(btn);
        body.appendChild(row);
      });
    }
  }

  _openMissionsModal() {
    this.mode = 'modal';
    this._exitPointerLockIntentional();
    this._hideAllOverlays();
    this._renderMissions();
    this.el.missionsModal.classList.remove('hidden');
  }

  _renderMissions() {
    this.el.missionsTabs.querySelectorAll('.tab-btn').forEach((b) => {
      b.classList.toggle('active', b.dataset.mtab === this.missionTab);
    });
    const body = this.el.missionsBody;
    body.innerHTML = '';

    if (this.missionTab === 'main') {
      for (const m of MAIN_MISSIONS) {
        const done = Boolean(this.state.missions.completedMain[m.id]);
        const cur = m.progress(this.state);
        const row = document.createElement('div');
        row.className = `shop-item${done ? ' equipped' : ''}`;
        row.innerHTML = `
          <div>
            <h3>${m.title} ${done ? '<span class="upg-tag">Completada</span>' : ''}</h3>
            <p>${m.desc} · Recompensa: ${this._fmtMoney(m.reward.money || 0)}${this._fmtSpecialReq(m.reward.special)}</p>
          </div>
          <strong>${cur}/${m.goal}</strong>
        `;
        body.appendChild(row);
      }
    } else if (this.missionTab === 'secondary') {
      for (const s of SECONDARY_MISSIONS) {
        const done = Boolean(this.state.missions.completedSecondary[s.id]);
        const cur = s.progress(this.state);
        const row = document.createElement('div');
        row.className = `shop-item${done ? ' equipped' : ''}`;
        row.innerHTML = `
          <div>
            <h3>${s.title} ${done ? '<span class="upg-tag">Completada</span>' : ''}</h3>
            <p>${s.desc} · Recompensa: ${this._fmtMoney(s.reward.money || 0)}${this._fmtSpecialReq(s.reward.special)}</p>
          </div>
          <strong>${cur.toLocaleString('es-ES')}/${s.goal.toLocaleString('es-ES')}</strong>
        `;
        body.appendChild(row);
      }
    } else {
      const active = this.state.missions.activeChallenge;
      if (active) {
        const banner = document.createElement('div');
        banner.className = 'shop-item equipped';
        banner.innerHTML = `
          <div>
            <h3>${active.name} (En curso)</h3>
            <p>${active.desc} · Tiempo restante: ${Math.ceil(active.timeLeft)}s</p>
          </div>
          <strong>${active.current}/${active.goal}</strong>
        `;
        body.appendChild(banner);
      }
      for (const tpl of CHALLENGE_TEMPLATES) {
        const locked = this.state.maxRoomUnlocked < tpl.minRoomIndex;
        const rew = tpl.reward(this.state.roomIndex);
        const row = document.createElement('div');
        row.className = 'shop-item';
        const descText = typeof tpl.desc === 'function' ? 'Recoge 120 piezas de un color concreto en 60 segundos.' : tpl.desc;
        row.innerHTML = `
          <div>
            <h3>${tpl.name}</h3>
            <p>${descText} · Recompensa: ${this._fmtMoney(rew.money)}${this._fmtSpecialReq(rew.special)}</p>
          </div>
        `;
        const btn = document.createElement('button');
        btn.className = 'btn primary sm';
        btn.textContent = locked ? `Zona ${tpl.minRoomIndex + 1}` : active ? 'Otro activo' : 'Iniciar desafío';
        btn.disabled = locked || Boolean(active);
        btn.onclick = () => {
          this.state.missions.activeChallenge = startChallengeInstance(tpl, this.state.roomIndex);
          this._toast(`Iniciado: ${this.state.missions.activeChallenge.name}`, 'gold');
          this.resumePlay();
        };
        row.appendChild(btn);
        body.appendChild(row);
      }
    }
  }

  _openCollectionsModal() {
    this.mode = 'modal';
    this._exitPointerLockIntentional();
    this._hideAllOverlays();

    if (!this.viewer3D) {
      this.viewer3D = new FigureViewer3D(this.el.viewerCanvas);
    }

    const summary = getCollectionSummary(this.state);
    this.el.collectionsList.innerHTML = '';
    let firstCompleted = null;

    for (const col of summary) {
      const box = document.createElement('div');
      box.className = `col-group${col.isComplete ? ' done' : ''}`;
      box.innerHTML = `
        <div class="col-group-head">
          <span>${col.icon} ${col.name}</span>
          <span>${col.completedCount}/${col.total}${col.isComplete ? ' · ACTIVA' : ''}</span>
        </div>
        <div class="col-group-reward">Recompensa: ${col.rewardDesc}</div>
      `;
      const row = document.createElement('div');
      row.className = 'col-figs-row';
      for (const item of col.items) {
        const b = document.createElement('button');
        b.className = `col-fig-btn ${item.completed ? 'completed' : 'locked'}`;
        b.textContent = item.completed ? `✓ ${item.fig.name}` : `🔒 ${item.fig.name}`;
        b.onclick = () => {
          if (!item.completed) {
            this.el.viewerName.textContent = item.fig.name;
            this.el.viewerSub.textContent = 'Pendiente de construir';
            this.el.viewerDesc.textContent = `${item.fig.desc} (Construible en ${ROOMS.find((r) => r.id === item.fig.roomId)?.name || 'su zona'}).`;
            return;
          }
          this._showFigureInViewer(item.fig);
        };
        if (item.completed && !firstCompleted) firstCompleted = item.fig;
        row.appendChild(b);
      }
      box.appendChild(row);
      this.el.collectionsList.appendChild(box);
    }

    this.el.collectionsModal.classList.remove('hidden');
    if (firstCompleted) {
      this._showFigureInViewer(firstCompleted);
    } else {
      this.viewer3D.stop();
    }
  }

  _showFigureInViewer(fig) {
    this.el.viewerName.textContent = fig.name;
    this.el.viewerSub.textContent = 'Arrastra para rotar en 3D';
    this.el.viewerDesc.textContent = fig.desc;
    this.viewer3D.showFigure(fig.id);
  }

  _openPrestigeModal() {
    this.mode = 'modal';
    this._exitPointerLockIntentional();
    this._hideAllOverlays();

    const gain = calculatePrestigeGain(this.state);
    const cur = getPrestigeBonuses(this.state);
    this.el.prestigeBody.innerHTML = `
      <div class="prestige-box">
        <h4>Planos Maestros actuales: <strong>${cur.points}</strong> (+${cur.points * 25}% valor, +${cur.points * 15}% automatización y montaje)</h4>
        <p>Al reconstruir ahora ganarás <strong>+${gain} Planos Maestros</strong> permanentes.</p>
      </div>
      <div class="prestige-box">
        <h4>Qué CONSERVAS (nunca se pierde):</h4>
        <p>Todas las <b>zonas desbloqueadas</b> (puedes viajar a cualquiera desde la tienda), tus <b>colecciones y figuras 3D</b>, <b>piezas especiales</b>, <b>misiones completadas</b> y tu <b>bendición</b>.</p>
      </div>
      <div class="prestige-box">
        <h4>Qué SE REINICIA:</h4>
        <p>Dinero actual, mejoras temporales de herramientas/personaje, unidades de robots/maquinaria y el estado de limpieza de la sala actual.</p>
      </div>
    `;
    document.getElementById('btn-confirm-prestige').disabled = gain <= 0;
    this.el.prestigeModal.classList.remove('hidden');
  }

  _executePrestige() {
    const gain = calculatePrestigeGain(this.state);
    if (gain <= 0) return;
    if (!confirm(`¿Confirmar Reconstrucción Industrial por +${gain} Planos Maestros permanentes?`)) return;

    const keep = {
      maxRoomUnlocked: this.state.maxRoomUnlocked,
      completedFigures: { ...this.state.completedFigures },
      figuresCompleted: this.state.figuresCompleted,
      specialBricks: { ...this.state.specialBricks },
      specialStats: { ...this.state.specialStats },
      missions: this.state.missions,
      goldenFound: this.state.goldenFound,
      blessing: this.state.blessing,
      settings: { ...this.state.settings },
      playTimeSeconds: this.state.playTimeSeconds,
      prestige: {
        count: (this.state.prestige.count || 0) + 1,
        points: (this.state.prestige.points || 0) + gain,
      },
    };

    this.state = createDefaultState(this.platform);
    Object.assign(this.state, keep);
    this.state.roomIndex = Math.min(this.state.maxRoomUnlocked, 3); // Arranca directo en zona avanzada si quiere, o puede viajar a cualquiera
    this._loadRoom(this.state.roomIndex, false, false);
    this.sfx.golden();
    this._toast(`Reconstrucción completada: +${gain} Planos Maestros activos.`, 'gold');
    this.resumePlay();
  }

  _openFigurePicker() {
    this.mode = 'modal';
    this._exitPointerLockIntentional();
    this._hideAllOverlays();

    const room = ROOMS[this.state.roomIndex];
    this.el.figureMultLabel.textContent = `×${getFigureMultiplier(this.state)}`;
    this.el.figureGrid.innerHTML = '';

    for (const figId of room.figures) {
      const fig = FIGURES[figId];
      const payout = getFigurePayout(this.state, fig);
      const done = Boolean(this.state.completedFigures[fig.id]);
      const card = document.createElement('div');
      card.className = 'figure-card';
      card.innerHTML = `
        <div>
          <span class="step-tag">${room.name}${done ? ' · ✓' : ''}</span>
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
    this._exitPointerLockIntentional();
    this._hideAllOverlays();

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
        this._persistSave();
        this.resumePlay();
      };
      this.el.blessingGrid.appendChild(card);
    }

    this.el.blessingModal.classList.remove('hidden');
  }

  _openVictory() {
    this.mode = 'victory';
    this._exitPointerLockIntentional();
    this._hideAllOverlays();
    this.sfx.fanfare();

    const totalSec = Math.floor(this.state.playTimeSeconds || 0);
    const hrs = Math.floor(totalSec / 3600);
    const mins = Math.floor((totalSec % 3600) / 60);
    const secs = String(totalSec % 60).padStart(2, '0');
    const timeLabel = hrs > 0 ? `${hrs}h ${String(mins).padStart(2, '0')}m` : `${mins}:${secs}`;
    const bestTool = TOOLS.find((t) => t.id === this.state.equippedTool)?.name || 'Mano';

    const stats = [
      ['Tiempo jugado', timeLabel],
      ['Piezas limpiadas', this.state.totalBricksCleaned.toLocaleString('es-ES')],
      ['Dinero acumulado', this._fmtMoney(this.state.totalMoneyEarned)],
      ['Figuras montadas', `${Object.keys(this.state.completedFigures).length}/24 (${this.state.figuresCompleted} tot.)`],
      ['Limpiadas por robots', (this.state.robotBricksCleaned || 0).toLocaleString('es-ES')],
      ['Herramienta final', bestTool],
    ];

    this.el.victoryStats.innerHTML = stats
      .map(([label, val]) => `<div class="stat-box"><span>${label}</span><strong>${val}</strong></div>`)
      .join('');
    this.el.victoryScreen.classList.remove('hidden');
  }

  _updateHUD() {
    const room = ROOMS[this.state.roomIndex];
    const total = this.world.totalBricks || room.brickCount;
    const cleaned = Math.max(0, total - this.world.remainingBricks);
    const pct = total > 0 ? Math.floor((cleaned / total) * 100) : 0;

    this.el.roomStep.textContent = room.step;
    this.el.roomName.textContent = room.name;
    this.el.roomCount.textContent = `${cleaned.toLocaleString('es-ES')} / ${total.toLocaleString('es-ES')} piezas`;
    this.el.roomPct.textContent = `${pct}%`;
    this.el.roomBar.style.width = `${pct}%`;

    // Misión o desafío activo en HUD
    const ch = this.state.missions.activeChallenge;
    if (ch) {
      this.el.missionMini.classList.remove('hidden');
      this.el.missionTag.textContent = `DESAFÍO ${Math.ceil(ch.timeLeft)}s`;
      this.el.missionTag.className = 'mini-tag orange';
      this.el.missionTitle.textContent = ch.name.replace('Desafío: ', '');
      this.el.missionProg.textContent = `${ch.current}/${ch.goal}`;
      this.el.missionSub.textContent = ch.desc;
    } else {
      const m = getActiveMainMission(this.state);
      if (m) {
        this.el.missionMini.classList.remove('hidden');
        this.el.missionTag.textContent = 'MISIÓN';
        this.el.missionTag.className = 'mini-tag blue';
        this.el.missionTitle.textContent = m.title;
        this.el.missionProg.textContent = `${m.progress(this.state)}/${m.goal}`;
        this.el.missionSub.textContent = m.desc;
      } else {
        this.el.missionMini.classList.add('hidden');
      }
    }

    // Piezas especiales y fiebre
    this.el.spSilver.textContent = `● ${this.state.specialBricks.silver || 0}`;
    this.el.spGold.textContent = `● ${this.state.specialBricks.gold || 0}`;
    this.el.spRainbow.textContent = `● ${this.state.specialBricks.rainbow || 0}`;
    if ((this.state.feverTimer || 0) > 0) {
      this.el.feverPill.classList.remove('hidden');
      this.el.feverTime.textContent = `${Math.ceil(this.state.feverTimer)}s`;
    } else {
      this.el.feverPill.classList.add('hidden');
    }

    this.el.money.textContent = this._fmtMoney(this.state.money);

    if (this.state.blessing) {
      this.el.blessingPill.classList.remove('hidden');
      this.el.blessingName.textContent = this.state.blessing.name;
    } else {
      this.el.blessingPill.classList.add('hidden');
    }

    const st = getToolStats(this.state);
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
      this.el.figValue.textContent = `+${this._fmtMoney(getFigurePayout(this.state, fig))}`;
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
        next ? `Zona al 100%. Abre la puerta hacia ${next.name}.` : 'Ciudad LEGO al 100%. Abre la salida monumental.',
        'gold'
      );
      this._persistSave();
    }

    const remainRatio = total > 0 ? this.world.remainingBricks / total : 1;
    this.world.setRadarActive(hasBlessing(this.state, 'radar') && remainRatio > 0 && remainRatio < 0.15);

    if (this.mobileControls) {
      this.mobileControls.renderToolBar(TOOLS, this.state.ownedTools, this.state.equippedTool, TOOL_ICONS, (tid) => {
        this._equipTool(tid);
      });
    }
  }

  _updatePrompt() {
    this.nearestStation = this.world.getNearestStation(this.isMobile);
    if (!this.nearestStation || this.mode !== 'playing') {
      this.el.prompt.classList.add('hidden');
      this.el.crosshair.classList.remove('active');
      if (this.mobileControls) this.mobileControls.setInteractState(false);
      return;
    }

    this.el.crosshair.classList.add('active');
    const type = this.nearestStation.type;
    let key = this.isMobile ? 'Tocar' : 'E';
    let text = '';
    let mobileLabel = 'Usar';
    let highlight = true;

    if (type === 'box') {
      if (this.state.carried > 0) {
        const pay = Math.round(this.state.carried * getBoxValuePerBrick(this.state));
        text = `Depositar ${this.state.carried.toLocaleString('es-ES')} piezas (+${this._fmtMoney(pay)})`;
        mobileLabel = 'Vender';
      } else {
        text = 'Caja de piezas (recoge piezas primero)';
        mobileLabel = 'Caja';
        highlight = false;
      }
    } else if (type === 'table') {
      if (!this.state.activeFigure) {
        text = 'Elegir figura para montar';
        mobileLabel = 'Elegir';
      } else {
        const fig = FIGURES[this.state.activeFigure.id];
        if (this.state.activeFigure.built >= fig.cost) {
          text = `Vender ${fig.name} (+${this._fmtMoney(getFigurePayout(this.state, fig))})`;
          mobileLabel = 'Cobrar';
        } else if (this.state.carried > 0) {
          key = this.isMobile ? 'Mantener' : 'Mantén E';
          text = `Montar ${fig.name} (${this.state.activeFigure.built.toLocaleString('es-ES')}/${fig.cost.toLocaleString('es-ES')})`;
          mobileLabel = 'Montar';
        } else {
          text = `Trae piezas para seguir montando ${fig.name}`;
          mobileLabel = 'Sin piezas';
          highlight = false;
        }
      }
    } else if (type === 'shop') {
      text = 'Abrir tienda completa del taller';
      mobileLabel = 'Tienda';
    } else if (type === 'minifig') {
      text = 'Recoger Minifigura Dorada Cromada';
      mobileLabel = 'Recoger';
    } else if (type === 'door') {
      if (this.world.remainingBricks > 0) {
        text = `Puerta cerrada (quedan ${this.world.remainingBricks.toLocaleString('es-ES')} piezas)`;
        mobileLabel = 'Cerrada';
        highlight = false;
      } else if (this.state.roomIndex < ROOMS.length - 1) {
        text = `Abrir puerta hacia ${ROOMS[this.state.roomIndex + 1].name}`;
        mobileLabel = 'Abrir';
      } else {
        text = 'Abrir salida final de Ciudad LEGO';
        mobileLabel = 'Salir';
      }
    }

    this.el.promptKey.textContent = key;
    this.el.promptText.textContent = text;
    this.el.prompt.classList.remove('hidden');
    if (this.mobileControls) this.mobileControls.setInteractState(true, mobileLabel, highlight);
  }

  _toast(msg, tone = '', opts = {}) {
    this.notifications.push(msg, tone, opts);
  }

  _fmtMoney(val) {
    return `$${NUM_FMT.format(Math.round(val))}`;
  }

  _updatePerfDiagnostics(dt) {
    this.perfLastDtMs = dt * 1000;
    this.perfFpsFrames++;
    this.perfFpsAccum += dt;
    this.perfUpdateTimer += dt;
    if (this.perfUpdateTimer >= 0.5) {
      const curFps = this.perfFpsAccum > 0 ? this.perfFpsFrames / this.perfFpsAccum : 0;
      this.perfAvgFps = this.perfAvgFps * 0.75 + curFps * 0.25;
      this.perfFpsFrames = 0;
      this.perfFpsAccum = 0;
      this.perfUpdateTimer = 0;

      if (this.perfEnabled && this.perfOverlay) {
        const st = this.world.getRenderStats();
        this.perfOverlay.textContent =
          `FPS: ${Math.round(curFps)} (med ${Math.round(this.perfAvgFps)}) | ${this.perfLastDtMs.toFixed(1)} ms\n` +
          `Calls: ${st.drawCalls} | Tris: ${NUM_FMT.format(st.triangles)}\n` +
          `Piezas vis.: ${NUM_FMT.format(st.visibleBricks)} | Cal: ${st.quality}${st.qualityMode === 'auto' ? ' (auto)' : ''}`;
      }
    }
  }

  _loop(now) {
    const dt = Math.min(0.05, (now - this.lastTime) / 1000);
    this.lastTime = now;

    // Ahorro energético/térmico: no renderizar cuando la pestaña está oculta o el móvil está en vertical
    const vv = window.visualViewport;
    const vw = (vv && vv.width) || window.innerWidth;
    const vh = (vv && vv.height) || window.innerHeight;
    const portraitBlocked = this.isMobile && vh > vw;
    if (this.viewportMgr && (vw !== this.world._lastViewportW || vh !== this.world._lastViewportH)) {
      this.viewportMgr.syncViewport();
    }
    if (document.hidden || portraitBlocked) {
      requestAnimationFrame((t) => this._loop(t));
      return;
    }

    if (this.notifications) {
      this.notifications.update(now);
    }

    if (this.mode === 'playing') {
      this.state.playTimeSeconds = (this.state.playTimeSeconds || 0) + dt;
      this.specialSoundCooldown = Math.max(0, this.specialSoundCooldown - dt);
      if ((this.state.feverTimer || 0) > 0) {
        this.state.feverTimer = Math.max(0, this.state.feverTimer - dt);
      }

      // Temporizador de desafío activo
      const ch = this.state.missions.activeChallenge;
      if (ch) {
        ch.timeLeft -= dt;
        if (ch.timeLeft <= 0) {
          this.state.missions.activeChallenge = null;
          this._toast(`Tiempo agotado en ${ch.name}.`, 'warn');
          this.hudDirty = true;
        }
      }

      // Auto-guardado periódico cada 15s
      this.autosaveTimer += dt;
      if (this.autosaveTimer >= 15) {
        this.autosaveTimer = 0;
        this._persistSave();
      }

      const fwd = this.isMobile && this.mobileControls
        ? this.mobileControls.moveForward
        : (this.keys.KeyW || this.keys.ArrowUp ? 1 : 0) - (this.keys.KeyS || this.keys.ArrowDown ? 1 : 0);
      const right = this.isMobile && this.mobileControls
        ? this.mobileControls.moveRight
        : (this.keys.KeyD || this.keys.ArrowRight ? 1 : 0) - (this.keys.KeyA || this.keys.ArrowLeft ? 1 : 0);
      const usingTool = this.isMobile && this.mobileControls
        ? this.mobileControls.isCollecting
        : (this.mouseDown && this.pointerLocked);
      const isMoving = this.world.movePlayer(fwd, right, getMoveSpeed(this.state, usingTool), dt);

      if (this.world.hasCrossedExitThreshold()) {
        this._crossIntoNextRoom();
      }

      const st = getToolStats(this.state);
      this.pickupCooldown = Math.max(0, this.pickupCooldown - dt);

      if (usingTool && this.pickupCooldown <= 0) {
        const space = st.cap - this.state.carried;
        const canAuto = st.autoDepositRatio > 0;
        if (space > 0 || canAuto) {
          let batchTake = st.batch;
          if (st.tool.id === 'mano' && st.specLv > 0 && Math.random() < st.specLv * 0.25) {
            batchTake += 1;
          }
          const maxTake = canAuto ? batchTake : Math.min(space, batchTake);
          const touchComfort = this.isMobile ? 1.08 : 1.0;
          const res = this.world.collectBricks({
            reach: st.reach * touchComfort,
            radius: st.radius * touchComfort,
            maxTake,
            mode: st.tool.mode,
            coneDotMin: this.isMobile ? Math.min(st.coneDotMin, 0.12) : st.coneDotMin,
          });
          if (res.logicalCount > 0) {
            const autoQty = canAuto ? Math.round(res.logicalCount * st.autoDepositRatio) : 0;
            const carryQty = Math.min(space, res.logicalCount - autoQty);
            const overflowAuto = res.logicalCount - autoQty - carryQty;
            this.state.carried += carryQty;
            if (autoQty + overflowAuto > 0) {
              this._addMoney((autoQty + overflowAuto) * getBoxValuePerBrick(this.state, st.tool.id));
            }
            this._processCollectedResult(res, st.tool.id, false, false);
            this.pickupCooldown = st.cooldown;
            this.sfx.pickup(Math.min(5, res.visualCount));
            this.hudDirty = true;
          }
        }
      }

      if (isMoving && st.tool.id === 'aspiradora_industrial' && st.specLv > 0) {
        this.passiveCartCooldown = Math.max(0, this.passiveCartCooldown - dt);
        const space = st.cap - this.state.carried;
        if (space > 0 && this.passiveCartCooldown <= 0) {
          const res = this.world.collectBricks({
            reach: 2.3 + st.specLv * 0.4,
            radius: 2.1 + st.specLv * 0.4,
            maxTake: Math.min(space, 14 + st.specLv * 12),
            mode: 'industrial',
            aroundPlayer: true,
          });
          if (res.logicalCount > 0) {
            this.state.carried += res.logicalCount;
            this._processCollectedResult(res, st.tool.id, false, false);
            this.passiveCartCooldown = 0.11;
            this.sfx.pickup(1);
            this.hudDirty = true;
          }
        }
      }

      if (hasBlessing(this.state, 'arquitecto')) {
        this.autoMagnetCooldown = Math.max(0, this.autoMagnetCooldown - dt);
        const space = st.cap - this.state.carried;
        if (space > 0 && this.autoMagnetCooldown <= 0) {
          const res = this.world.collectBricks({
            reach: 3.6,
            radius: 3.4,
            maxTake: Math.min(space, 55),
            mode: 'industrial',
            aroundPlayer: true,
          });
          if (res.logicalCount > 0) {
            this.state.carried += res.logicalCount;
            this._processCollectedResult(res, st.tool.id, false, false);
            this.autoMagnetCooldown = 0.075;
            this.sfx.pickup(2);
            this.hudDirty = true;
          }
        }
      }

      // Actualizar robots y maquinaria industrial
      this.automation.update(dt, this.state, {
        onRobotDeposit: (robotId, qty, valueMult, res) => {
          const pay = Math.round(qty * getBoxValuePerBrick(this.state) * valueMult);
          this._addMoney(pay);
          this._processCollectedResult(res, null, true, false);
          this.hudDirty = true;
        },
        onMachineryCollect: (res) => {
          const pay = Math.round(res.logicalCount * getBoxValuePerBrick(this.state));
          this._addMoney(pay);
          this._processCollectedResult(res, null, false, true);
          this.hudDirty = true;
        },
      });

      // Comprobación de misiones y refresco de HUD/prompt por intervalos (evita reflows 60×/s)
      this.missionCheckTimer += dt;
      if (this.missionCheckDirty && this.missionCheckTimer >= 0.35) {
        this.missionCheckDirty = false;
        this.missionCheckTimer = 0;
        this._checkMissions();
        this.hudDirty = true;
      }

      this.hudRefreshTimer += dt;
      if (this.hudDirty && this.hudRefreshTimer >= 0.1) {
        this.hudDirty = false;
        this.hudRefreshTimer = 0;
        this._updateHUD();
      }

      this.promptTimer += dt;
      if (!this.isMobile || this.promptTimer >= 0.08) {
        this.promptTimer = 0;
        this._updatePrompt();
      }

      this._updateAssemblyHold(dt);
      this.world.update(dt, isMoving, usingTool, false);
      if (this.perfEnabled) this._updatePerfDiagnostics(dt);
    } else if (this.mode === 'title') {
      this.world.update(dt, false, false, true);
    } else {
      // En pausa o modales, reducir render a ~4 FPS para evitar sobrecalentamiento en móvil
      this.idleRenderTimer += dt;
      if (this.idleRenderTimer >= 0.25) {
        this.idleRenderTimer = 0;
        this.world.update(0.016, false, false, false);
      }
    }

    requestAnimationFrame((t) => this._loop(t));
  }
}

new LegoCleanGame();
