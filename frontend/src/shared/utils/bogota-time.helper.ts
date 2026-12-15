export const BOGOTA_TIMEZONE = 'America/Bogota';
export const BOGOTA_LOCALE = 'es-CO';

function toValidDate(input: Date | string): Date | null {
  if (input instanceof Date) return Number.isNaN(input.getTime()) ? null : input;
  let raw = String(input ?? '').trim();
  if (!raw) return null;
  if (/^\d{4}-\d{2}-\d{2}[ T]\d{2}:\d{2}(:\d{2}(\.\d+)?)?$/.test(raw)) {
    raw = raw.replace(' ', 'T') + 'Z';
  }
  const d = new Date(raw);
  return Number.isNaN(d.getTime()) ? null : d;
}

export function formatBogotaDate(
  input: Date | string,
  options: Intl.DateTimeFormatOptions = { year: 'numeric', month: '2-digit', day: '2-digit' }
): string {
  const d = toValidDate(input);
  if (!d) return typeof input === 'string' ? input.slice(0, 10) : '-';
  return new Intl.DateTimeFormat(BOGOTA_LOCALE, { ...options, timeZone: BOGOTA_TIMEZONE }).format(d);
}

export function formatBogotaTime(
  input: Date | string,
  options: Intl.DateTimeFormatOptions = { hour: '2-digit', minute: '2-digit', hour12: true }
): string {
  const d = toValidDate(input);
  if (!d) return 'Hora inválida';
  return new Intl.DateTimeFormat(BOGOTA_LOCALE, { ...options, timeZone: BOGOTA_TIMEZONE }).format(d);
}

export function getBogotaDateKey(input: Date | string = new Date()): string {
  const d = toValidDate(input);
  if (!d) return '';
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: BOGOTA_TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(d);
}
