export function devLog(...args: unknown[]) {
  if (__DEV__) {
    console.log('[CargoFleet]', ...args);
  }
}

export function devWarn(...args: unknown[]) {
  if (__DEV__) {
    console.warn('[CargoFleet]', ...args);
  }
}
