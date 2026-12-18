export type CalendarEventType = 'MEETING' | 'ACTIVITY_CLOSURE' | 'DOCUMENT_DEADLINE' | 'SCHEDULED_ACTIVITY';
export type CalendarEventStatus = 'SCHEDULED' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED';

export interface CalendarEvent {
  id: string;
  teamId: string;
  teamName?: string;
  title: string;
  description?: string;
  eventType: CalendarEventType;
  status: CalendarEventStatus;
  startDate: string;
  endDate?: string;
  dueDate?: string;
  location?: string;
  createdBy?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface CalendarEventFilters {
  teamId?: string;
  from?: string;
  to?: string;
  eventType?: CalendarEventType | '';
  status?: CalendarEventStatus | '';
}

export interface CreateCalendarEventDto {
  teamId: string;
  title: string;
  description?: string;
  eventType: CalendarEventType;
  status?: CalendarEventStatus;
  startDate: string;
  endDate?: string;
  dueDate?: string;
  location?: string;
}

export type UpdateCalendarEventDto = Partial<CreateCalendarEventDto>;

export const CALENDAR_EVENT_TYPE_LABELS: Record<CalendarEventType, string> = {
  MEETING: 'Reunión',
  ACTIVITY_CLOSURE: 'Cierre de Actividad',
  DOCUMENT_DEADLINE: 'Plazo de Documento',
  SCHEDULED_ACTIVITY: 'Actividad Programada',
};

export const CALENDAR_EVENT_STATUS_LABELS: Record<CalendarEventStatus, string> = {
  SCHEDULED: 'Programado',
  IN_PROGRESS: 'En Curso',
  COMPLETED: 'Completado',
  CANCELLED: 'Cancelado',
};
