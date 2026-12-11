import { describe, it, expect } from 'vitest';
import { BOGOTA_TIMEZONE, formatBogotaDate, formatBogotaTime, getBogotaDateKey } from './bogota-time.helper';

describe('bogota-time.helper (Zona Horaria America/Bogota)', () => {
  it('usa America/Bogota (UTC-5) para evitar desfase de día en horas nocturnas UTC', () => {
    expect(BOGOTA_TIMEZONE).toBe('America/Bogota');
    // 2026-12-11T02:00:00.000Z son las 21:00 (9:00 p. m.) del 10 de diciembre en Bogotá
    const utcNight = '2026-12-11T02:00:00.000Z';
    expect(getBogotaDateKey(utcNight)).toBe('2026-12-10');
    expect(formatBogotaDate(utcNight)).toBe('10/12/2026');
    const timeStr = formatBogotaTime(utcNight);
    expect(timeStr).toContain('9:00');
  });
});
