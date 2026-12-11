export interface RealtimeSyncEvent {
  event: string;
  entity?: string;
  teamId?: string;
  timestamp?: string;
}

export function buildWebSocketUrl(apiBaseUrl: string, token: string): string {
  const cleanBase = (apiBaseUrl || '').replace(/\/+$/, '').replace(/\/api$/i, '');
  const wsBase = cleanBase.replace(/^https:\/\//i, 'wss://').replace(/^http:\/\//i, 'ws://');
  return `${wsBase}/ws?token=${encodeURIComponent(token)}`;
}

export function parseRealtimeMessage(raw: unknown): RealtimeSyncEvent | null {
  if (typeof raw !== 'string' || !raw.trim()) return null;
  try {
    const parsed = JSON.parse(raw) as Partial<RealtimeSyncEvent>;
    if (!parsed || typeof parsed.event !== 'string') return null;
    return {
      event: parsed.event,
      entity: typeof parsed.entity === 'string' ? parsed.entity : undefined,
      teamId: typeof parsed.teamId === 'string' ? parsed.teamId : undefined,
      timestamp: typeof parsed.timestamp === 'string' ? parsed.timestamp : new Date().toISOString(),
    };
  } catch {
    return null;
  }
}
