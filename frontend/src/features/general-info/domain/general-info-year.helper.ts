export function getStoredGlobalYear(storageKey: string): number {
  try {
    const s = typeof localStorage !== 'undefined' ? localStorage.getItem(storageKey) : null;
    if (s) {
      const parsed = parseInt(s, 10);
      if (!isNaN(parsed) && parsed >= 2024 && parsed <= 2040) return parsed;
    }
  } catch { /* ignore */ }
  return 2026;
}

// Helper para sincronizar el año ministerial activo en todos los equipos almacenados
export function syncGlobalMinisterialYear(storagePrefix: string, year: number): void {
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key && key.startsWith(storagePrefix)) {
        try {
          const raw = localStorage.getItem(key);
          if (raw) {
            const parsed = JSON.parse(raw);
            if (parsed.teamData) {
              parsed.teamData.year = year;
              parsed.teamData.isYearClosed = false;
              localStorage.setItem(key, JSON.stringify(parsed));
            }
          }
        } catch { /* ignore */ }
      }
    }
  } catch { /* ignore */ }
}

