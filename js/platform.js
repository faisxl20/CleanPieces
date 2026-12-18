// Detección inteligente de plataforma (PC vs Móvil) basada en capacidades de entrada reales,
// con soporte de preferencia manual persistente y compatibilidad con subdirectorios de GitHub Pages.

export const PLATFORM_PREF_KEY = 'cleanpieces_platform_pref';

export function detectRecommendedPlatform(env = typeof window !== 'undefined' ? window : null) {
  if (!env) return 'pc';

  const nav = env.navigator || {};
  const maxTouch = typeof nav.maxTouchPoints === 'number' ? nav.maxTouchPoints : 0;
  const hasCoarse = typeof env.matchMedia === 'function' ? env.matchMedia('(pointer: coarse)').matches : false;
  const hasAnyFine = typeof env.matchMedia === 'function' ? env.matchMedia('(any-pointer: fine)').matches : false;
  const noHover = typeof env.matchMedia === 'function' ? env.matchMedia('(hover: none)').matches : false;
  const shortSide = Math.min(env.innerWidth || 1280, env.innerHeight || 720);

  // Dispositivo táctil principal sin ratón fino (Android / iPhone / tablet táctil)
  if (hasCoarse && !hasAnyFine) return 'mobile';
  if (maxTouch > 0 && noHover && shortSide <= 900) return 'mobile';
  if (maxTouch > 1 && hasCoarse && shortSide <= 820) return 'mobile';

  return 'pc';
}

export function getSavedPlatformPref(storage = typeof localStorage !== 'undefined' ? localStorage : null) {
  if (!storage) return null;
  try {
    const val = storage.getItem(PLATFORM_PREF_KEY);
    return val === 'pc' || val === 'mobile' ? val : null;
  } catch {
    return null;
  }
}

export function setSavedPlatformPref(platform, storage = typeof localStorage !== 'undefined' ? localStorage : null) {
  if (!storage) return;
  try {
    if (platform === 'pc' || platform === 'mobile') {
      storage.setItem(PLATFORM_PREF_KEY, platform);
    } else {
      storage.removeItem(PLATFORM_PREF_KEY);
    }
  } catch {
    // ignore
  }
}

export function getActivePlatform() {
  if (typeof document !== 'undefined' && document.body && document.body.dataset.platform) {
    return document.body.dataset.platform === 'mobile' ? 'mobile' : 'pc';
  }
  return 'pc';
}
