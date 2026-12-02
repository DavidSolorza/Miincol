// Categorías permitidas para clasificar notas en la agenda territorial
export type NoteCategory = 'idea' | 'actividad' | 'oracion' | 'urgente' | 'advertencia' | 'general';

// Entidad de dominio que representa un apunte o nota de campo del equipo
export interface TeamNote {
  id: string;
  teamId: string;
  title: string;
  content: string;
  category: NoteCategory;
  isPinned: boolean;
  author: string;
  createdAt: string;
  updatedAt: string;
}

export interface NoteCategoryConfig {
  label: string;
  bgClass: string;
  textClass: string;
  borderClass: string;
}

// Mapa de configuración visual (etiquetas y clases Tailwind) por categoría de nota
export const NOTE_CATEGORIES: Record<NoteCategory, NoteCategoryConfig> = {
  idea: { label: 'Idea / Propuesta', bgClass: 'bg-amber-50', textClass: 'text-amber-800', borderClass: 'border-amber-200' },
  actividad: { label: 'Actividad PDM', bgClass: 'bg-emerald-50', textClass: 'text-emerald-800', borderClass: 'border-emerald-200' },
  oracion: { label: 'Petición Oración', bgClass: 'bg-indigo-50', textClass: 'text-indigo-800', borderClass: 'border-indigo-200' },
  urgente: { label: 'Urgente / Alerta', bgClass: 'bg-rose-50', textClass: 'text-rose-800', borderClass: 'border-rose-200' },
  advertencia: { label: 'Advertencia Contable', bgClass: 'bg-red-50', textClass: 'text-red-800', borderClass: 'border-red-300' },
  general: { label: 'Apunte de Campo', bgClass: 'bg-stone-100', textClass: 'text-stone-700', borderClass: 'border-stone-200' },
};
