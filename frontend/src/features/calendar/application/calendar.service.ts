import { Injectable, signal, inject } from '@angular/core';
import { httpClient } from '../../../core/http/httpClient';
import { serviceBus } from '../../../core/bus';
import { ToastService } from '../../../shared/components/toast/toast.service';
import type { CalendarEvent, CalendarEventFilters, CreateCalendarEventDto, UpdateCalendarEventDto } from '../domain/calendar.types';

@Injectable({ providedIn: 'root' })
export class CalendarService {
  private readonly toastSvc = inject(ToastService, { optional: true });

  readonly events = signal<CalendarEvent[]>([]);
  readonly isLoading = signal<boolean>(false);
  readonly isSaving = signal<boolean>(false);
  readonly error = signal<string | null>(null);
  readonly selectedEventId = signal<string | null>(null);
  readonly activeFilters = signal<CalendarEventFilters>({});

  constructor() {
    serviceBus.subscribe('offline:sync_reconcile', () => this.loadEvents(this.activeFilters()));
  }

  async loadEvents(filters: CalendarEventFilters = {}): Promise<void> {
    if (typeof localStorage !== 'undefined' && !localStorage.getItem('misincol_auth_token')) return;
    this.activeFilters.set(filters);
    this.isLoading.set(true);
    this.error.set(null);
    try {
      const q = new URLSearchParams();
      if (filters.teamId) q.append('teamId', filters.teamId);
      if (filters.from) q.append('from', filters.from);
      if (filters.to) q.append('to', filters.to);
      if (filters.eventType) q.append('eventType', filters.eventType);
      if (filters.status) q.append('status', filters.status);
      const url = `/calendar/events${q.toString() ? `?${q.toString()}` : ''}`;
      const res = await httpClient.get<{ events?: CalendarEvent[]; data?: CalendarEvent[] } | CalendarEvent[]>(url);
      const list = Array.isArray(res) ? res : (res?.events || res?.data || []);
      this.events.set([...list].sort((a, b) => new Date(a.startDate).getTime() - new Date(b.startDate).getTime()));
    } catch (err: any) {
      this.error.set(err?.message || 'No se pudieron cargar los eventos del calendario.');
    } finally {
      this.isLoading.set(false);
    }
  }

  async createEvent(dto: CreateCalendarEventDto): Promise<CalendarEvent | null> {
    this.isSaving.set(true);
    try {
      const res = await httpClient.post<{ event?: CalendarEvent; data?: CalendarEvent } | CalendarEvent>('/calendar/events', dto);
      const created = (res as any)?.event || (res as any)?.data || res;
      if (created?.id) this.events.update((prev) => [...prev, created].sort((a, b) => new Date(a.startDate).getTime() - new Date(b.startDate).getTime()));
      this.toastSvc?.toast.success('Evento registrado en el calendario del equipo.', 'Calendario');
      return created;
    } catch (err: any) {
      this.toastSvc?.toast.error(err?.message || 'No se pudo crear el evento.', 'Calendario');
      return null;
    } finally {
      this.isSaving.set(false);
    }
  }

  async updateEvent(id: string, dto: UpdateCalendarEventDto): Promise<CalendarEvent | null> {
    this.isSaving.set(true);
    try {
      const res = await httpClient.patch<{ event?: CalendarEvent; data?: CalendarEvent } | CalendarEvent>(`/calendar/events/${id}`, dto);
      const updated = (res as any)?.event || (res as any)?.data || res;
      if (updated?.id) this.events.update((prev) => prev.map((e) => (e.id === id ? updated : e)));
      this.toastSvc?.toast.success('Evento actualizado correctamente.', 'Calendario');
      return updated;
    } catch (err: any) {
      this.toastSvc?.toast.error(err?.message || 'No se pudo actualizar el evento.', 'Calendario');
      return null;
    } finally {
      this.isSaving.set(false);
    }
  }

  async cancelEvent(id: string): Promise<boolean> {
    this.isSaving.set(true);
    try {
      const res = await httpClient.patch<{ event?: CalendarEvent; data?: CalendarEvent } | CalendarEvent>(`/calendar/events/${id}/cancel`, {});
      const updated = (res as any)?.event || (res as any)?.data || res;
      this.events.update((prev) => prev.map((e) => (e.id === id ? (updated?.id ? updated : { ...e, status: 'CANCELLED' }) : e)));
      this.toastSvc?.toast.info('Evento cancelado.', 'Calendario');
      return true;
    } catch (err: any) {
      this.toastSvc?.toast.error(err?.message || 'No se pudo cancelar el evento.', 'Calendario');
      return false;
    } finally {
      this.isSaving.set(false);
    }
  }

  async deleteEvent(id: string): Promise<boolean> {
    this.isSaving.set(true);
    try {
      await httpClient.delete(`/calendar/events/${id}`);
      this.events.update((prev) => prev.filter((e) => e.id !== id));
      this.toastSvc?.toast.success('Evento eliminado del calendario.', 'Calendario');
      return true;
    } catch (err: any) {
      this.toastSvc?.toast.error(err?.message || 'No se pudo eliminar el evento.', 'Calendario');
      return false;
    } finally {
      this.isSaving.set(false);
    }
  }
}
