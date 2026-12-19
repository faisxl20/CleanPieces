// Gestión de pantalla completa para móviles (Android Fullscreen API + PWA Standalone iOS)
// y adaptación dinámica de viewport (visualViewport, dvh, orientación y safe areas).

export function isStandalonePWA(win = typeof window !== 'undefined' ? window : null) {
  if (!win) return false;
  const mq = typeof win.matchMedia === 'function' && win.matchMedia('(display-mode: standalone)').matches;
  const iosStandalone = Boolean(win.navigator && win.navigator.standalone);
  return mq || iosStandalone;
}

export function isIOSDevice(win = typeof window !== 'undefined' ? window : null) {
  if (!win || !win.navigator) return false;
  const ua = win.navigator.userAgent || '';
  const platform = win.navigator.platform || '';
  const touchPts = win.navigator.maxTouchPoints || 0;
  return /iPhone|iPad|iPod/i.test(ua) || (platform === 'MacIntel' && touchPts > 1);
}

export function canUseFullscreenAPI(doc = typeof document !== 'undefined' ? document : null, win = typeof window !== 'undefined' ? window : null) {
  if (!doc || !doc.documentElement) return false;
  // iPhone Safari no soporta Fullscreen API estándar en documentElement
  if (isIOSDevice(win) && /iPhone/i.test((win && win.navigator && win.navigator.userAgent) || '')) {
    return false;
  }
  const el = doc.documentElement;
  const hasFn = typeof el.requestFullscreen === 'function' || typeof el.webkitRequestFullscreen === 'function';
  const enabled = doc.fullscreenEnabled !== false && doc.webkitFullscreenEnabled !== false;
  return hasFn && enabled;
}

export function getViewportDimensions(win = typeof window !== 'undefined' ? window : null) {
  if (!win) return { width: 1280, height: 720, top: 0, left: 0 };
  const vv = win.visualViewport;
  const standalone = isStandalonePWA(win);
  if (standalone) {
    // En PWA standalone iOS, innerWidth/innerHeight llenan de borde a borde con viewport-fit=cover
    return {
      width: Math.round(win.innerWidth || (vv && vv.width) || 1280),
      height: Math.round(win.innerHeight || (vv && vv.height) || 720),
      top: 0,
      left: 0,
    };
  }
  const width = Math.round(Math.max(win.innerWidth || 0, (vv && vv.width) || 0) || 1280);
  const height = Math.round((vv && vv.height) || win.innerHeight || 720);
  const top = Math.round((vv && vv.offsetTop) || 0);
  const left = 0;
  return { width, height, top, left };
}

export class MobileViewportManager {
  constructor({ onViewportChange, onFullscreenChange, onShowIOSGuide } = {}) {
    this.onViewportChange = onViewportChange || (() => {});
    this.onFullscreenChange = onFullscreenChange || (() => {});
    this.onShowIOSGuide = onShowIOSGuide || (() => {});

    this.fullscreenSupported = canUseFullscreenAPI();
    this.standalone = isStandalonePWA();
    this.isIOS = isIOSDevice();
    this.resizeRaf = null;

    this._bindEvents();
    this.syncViewport();
  }

  isFullscreen() {
    return Boolean(document.fullscreenElement || document.webkitFullscreenElement);
  }

  async toggleFullscreen() {
    if (!this.fullscreenSupported) return false;
    try {
      if (this.isFullscreen()) {
        if (document.exitFullscreen) await document.exitFullscreen();
        else if (document.webkitExitFullscreen) await document.webkitExitFullscreen();
      } else {
        const el = document.documentElement;
        if (el.requestFullscreen) await el.requestFullscreen({ navigationUI: 'hide' });
        else if (el.webkitRequestFullscreen) await el.webkitRequestFullscreen();
      }
      this.syncViewport();
      return true;
    } catch {
      this.syncViewport();
      return false;
    }
  }

  bindButtons({ topFsBtn, pauseFsBtn, iosInstallBtn, topIosBtn } = {}) {
    this.topFsBtn = topFsBtn || null;
    this.pauseFsBtn = pauseFsBtn || null;
    this.iosInstallBtn = iosInstallBtn || null;
    this.topIosBtn = topIosBtn || null;

    if (this.fullscreenSupported && !this.standalone) {
      const handleToggle = () => this.toggleFullscreen();
      if (this.topFsBtn) {
        this.topFsBtn.classList.remove('hidden');
        this.topFsBtn.addEventListener('click', handleToggle);
      }
      if (this.pauseFsBtn) {
        this.pauseFsBtn.classList.remove('hidden');
        this.pauseFsBtn.addEventListener('click', handleToggle);
      }
      if (this.iosInstallBtn) this.iosInstallBtn.classList.add('hidden');
      if (this.topIosBtn) this.topIosBtn.classList.add('hidden');
    } else if (!this.standalone && this.isIOS) {
      // iPhone/Safari: ocultar botón de Fullscreen API no soportado y mostrar guía PWA
      if (this.topFsBtn) this.topFsBtn.classList.add('hidden');
      if (this.pauseFsBtn) this.pauseFsBtn.classList.add('hidden');
      if (this.iosInstallBtn) {
        this.iosInstallBtn.classList.remove('hidden');
        this.iosInstallBtn.addEventListener('click', () => this.onShowIOSGuide());
      }
      if (this.topIosBtn) {
        this.topIosBtn.classList.remove('hidden');
        this.topIosBtn.addEventListener('click', () => this.onShowIOSGuide());
      }
    } else {
      // Ya abierto en modo standalone o sin soporte
      if (this.topFsBtn) this.topFsBtn.classList.add('hidden');
      if (this.pauseFsBtn) this.pauseFsBtn.classList.add('hidden');
      if (this.iosInstallBtn) this.iosInstallBtn.classList.add('hidden');
      if (this.topIosBtn) this.topIosBtn.classList.add('hidden');
    }

    this._updateButtonLabels();
  }

  _updateButtonLabels() {
    const active = this.isFullscreen();
    if (this.topFsBtn) {
      this.topFsBtn.textContent = active ? '⤢' : '⛶';
      this.topFsBtn.setAttribute('aria-label', active ? 'Salir de pantalla completa' : 'Pantalla completa');
    }
    if (this.pauseFsBtn) {
      this.pauseFsBtn.textContent = active ? 'Salir pantalla completa' : 'Pantalla completa';
    }
  }

  syncViewport() {
    if (typeof document === 'undefined' || typeof window === 'undefined') return;
    if (document.body) {
      document.body.classList.toggle('pwa-standalone', this.standalone);
    }
    if (window.scrollX !== 0 || window.scrollY !== 0) {
      try { window.scrollTo(0, 0); } catch { /* ignore */ }
    }
    const { width, height, top, left } = getViewportDimensions(window);
    const root = document.documentElement.style;
    if (this.standalone) {
      root.removeProperty('--vv-w');
      root.removeProperty('--vv-h');
      root.removeProperty('--vv-top');
      root.removeProperty('--vv-left');
    } else {
      root.setProperty('--vv-w', `${width}px`);
      root.setProperty('--vv-h', `${height}px`);
      root.setProperty('--vv-top', `${top}px`);
      root.setProperty('--vv-left', `${left}px`);
    }
    this.onViewportChange(width, height);
  }

  _scheduleOrientationSettle() {
    // Safari iOS actualiza visualViewport varios cientos de ms después de terminar el giro
    this._scheduleSync();
    for (const ms of [120, 320, 600, 1000]) {
      setTimeout(() => this._scheduleSync(), ms);
    }
  }

  _scheduleSync() {
    if (this.resizeRaf) return;
    this.resizeRaf = requestAnimationFrame(() => {
      this.resizeRaf = null;
      this.syncViewport();
    });
  }

  _bindEvents() {
    if (typeof window === 'undefined' || typeof document === 'undefined') return;

    const onFsChange = () => {
      this._updateButtonLabels();
      this._scheduleOrientationSettle();
      this.onFullscreenChange(this.isFullscreen());
    };

    document.addEventListener('fullscreenchange', onFsChange);
    document.addEventListener('webkitfullscreenchange', onFsChange);
    document.addEventListener('fullscreenerror', () => this._updateButtonLabels());

    window.addEventListener('resize', () => this._scheduleOrientationSettle());
    window.addEventListener('orientationchange', () => this._scheduleOrientationSettle());
    if (window.screen && window.screen.orientation && typeof window.screen.orientation.addEventListener === 'function') {
      window.screen.orientation.addEventListener('change', () => this._scheduleOrientationSettle());
    }
    if (typeof window.matchMedia === 'function') {
      const mq = window.matchMedia('(orientation: landscape)');
      if (typeof mq.addEventListener === 'function') {
        mq.addEventListener('change', () => this._scheduleOrientationSettle());
      }
    }
    if (window.visualViewport) {
      window.visualViewport.addEventListener('resize', () => this._scheduleSync());
      window.visualViewport.addEventListener('scroll', () => this._scheduleSync());
    }
  }
}
