// Gestor centralizado de la tecla Escape y la jerarquía de menús (PC y Móvil).
// Garantiza que cada pulsación física de Escape provoque exactamente UNA transición de estado
// y evita conflictos con la liberación de Pointer Lock en navegadores de escritorio.

export class ModalEscapeController {
  /**
   * @param {Object} hooks
   * @param {() => string} hooks.getMode - 'title' | 'playing' | 'modal' | 'pause' | 'victory'
   * @param {() => ({ id: string, dismissible: boolean } | null)} hooks.getActiveOverlay
   * @param {(overlayId: string) => void} hooks.closeOverlay
   * @param {() => void} hooks.openPause
   */
  constructor({ getMode, getActiveOverlay, closeOverlay, openPause }) {
    this.getMode = getMode;
    this.getActiveOverlay = getActiveOverlay;
    this.closeOverlay = closeOverlay;
    this.openPause = openPause;
    this._pauseOpenedByPointerLock = false;
  }

  /**
   * Llamar cuando `pointerlockchange` detecta una pérdida real de Pointer Lock
   * mientras el jugador estaba en modo 'playing'.
   */
  handlePointerLockLost(wasLocked, isLockedNow) {
    if (!wasLocked || isLockedNow) return false;
    if (this.getMode() !== 'playing') return false;

    this._pauseOpenedByPointerLock = true;
    this.openPause();

    // Limpiar el marcador al finalizar el turno actual de eventos/fotograma
    // para que una segunda pulsación real de Escape cierre Pausa normalmente.
    if (typeof requestAnimationFrame === 'function') {
      requestAnimationFrame(() => {
        this._pauseOpenedByPointerLock = false;
      });
    } else {
      queueMicrotask(() => {
        this._pauseOpenedByPointerLock = false;
      });
    }
    return true;
  }

  /**
   * Procesa una pulsación de la tecla Escape.
   * Devuelve la acción realizada: 'ignored' | 'blocked' | 'closed' | 'opened_pause'.
   */
  handleEscapeKey(event = null) {
    if (event && event.repeat) {
      if (typeof event.preventDefault === 'function') event.preventDefault();
      return 'ignored';
    }

    const mode = this.getMode();
    if (mode === 'title' || mode === 'victory') {
      return 'ignored';
    }

    if (event && typeof event.preventDefault === 'function') {
      event.preventDefault();
    }

    // Si pointerlockchange acaba de abrir Pausa por esta misma pulsación de Escape,
    // ignoramos este keydown duplicado para no cerrar Pausa inmediatamente.
    if (this._pauseOpenedByPointerLock && mode === 'pause') {
      this._pauseOpenedByPointerLock = false;
      return 'ignored';
    }

    // 1. Si hay algún menú o modal abierto, cerrar únicamente el prioritario y terminar.
    const active = this.getActiveOverlay();
    if (active) {
      if (!active.dismissible) return 'blocked';
      this.closeOverlay(active.id);
      return 'closed';
    }

    // 2. Si no hay ningún menú abierto y estamos jugando, abrir el menú de pausa/ajustes.
    if (mode === 'playing') {
      this.openPause();
      return 'opened_pause';
    }

    return 'ignored';
  }
}
