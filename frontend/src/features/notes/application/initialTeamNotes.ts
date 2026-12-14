import type { TeamNote } from '../domain/notes.types';

// Retorna lista vacía; las notas reales provienen del backend o creación del usuario
export const getInitialTeamNotes = (_teamId: string, _teamName: string, _leader: string): TeamNote[] => [];

// Filtra notas semilla heredadas de versiones anteriores para no mostrar fechas ficticias
export function stripLegacySeedNotes(notes: TeamNote[], teamId: string): TeamNote[] {
  const legacyIds = new Set([`note-${teamId}-1`, `note-${teamId}-2`, `note-${teamId}-3`]);
  return notes.filter((n) => !legacyIds.has(n.id));
}
