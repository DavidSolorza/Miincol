import { Component, ChangeDetectionStrategy, input, output, signal, effect } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ModalComponent } from '../../../../shared/components/modal.component';
import type { MissionaryTeam } from '../../../auth/domain/auth.types';
import type { CalendarEvent, CalendarEventStatus, CalendarEventType, CreateCalendarEventDto } from '../../domain/calendar.types';

@Component({
  selector: 'app-calendar-event-form-modal',
  standalone: true,
  imports: [ModalComponent, FormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-modal [isOpen]="isOpen()" [title]="editingEvent() ? 'Editar Evento' : 'Nuevo Evento de Calendario'" maxWidth="lg" (close)="closed.emit()">
      <form (ngSubmit)="handleSubmit()" class="space-y-3.5 text-xs">
        @if (validationError()) {
          <div class="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 font-bold">{{ validationError() }}</div>
        }
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label class="block font-bold text-stone-700 mb-1">Equipo / Ministerio</label>
            <select [(ngModel)]="teamId" name="teamId" [disabled]="!canSelectTeam()" class="w-full p-2.5 rounded-xl border border-stone-200 bg-stone-50 disabled:opacity-60">
              @for (t of teams(); track t.id) { <option [value]="t.id">{{ t.name }}</option> }
            </select>
          </div>
          <div>
            <label class="block font-bold text-stone-700 mb-1">Tipo de Evento</label>
            <select [(ngModel)]="eventType" name="eventType" class="w-full p-2.5 rounded-xl border border-stone-200 bg-stone-50">
              <option value="MEETING">Reunión</option>
              <option value="ACTIVITY_CLOSURE">Cierre de Actividad</option>
              <option value="DOCUMENT_DEADLINE">Plazo de Documento</option>
              <option value="SCHEDULED_ACTIVITY">Actividad Programada</option>
            </select>
          </div>
        </div>
        <div>
          <label class="block font-bold text-stone-700 mb-1">Título *</label>
          <input type="text" [(ngModel)]="title" name="title" required class="w-full p-2.5 rounded-xl border border-stone-200 bg-stone-50" placeholder="Ej. Reunión de seguimiento territorial" />
        </div>
        <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label class="block font-bold text-stone-700 mb-1">Inicio *</label>
            <input type="datetime-local" [(ngModel)]="startDate" name="startDate" required class="w-full p-2 rounded-xl border border-stone-200 bg-stone-50" />
          </div>
          <div>
            <label class="block font-bold text-stone-700 mb-1">Fin</label>
            <input type="datetime-local" [(ngModel)]="endDate" name="endDate" class="w-full p-2 rounded-xl border border-stone-200 bg-stone-50" />
          </div>
          <div>
            <label class="block font-bold text-stone-700 mb-1">Estado</label>
            <select [(ngModel)]="status" name="status" class="w-full p-2 rounded-xl border border-stone-200 bg-stone-50">
              <option value="SCHEDULED">Programado</option>
              <option value="IN_PROGRESS">En Curso</option>
              <option value="COMPLETED">Completado</option>
              <option value="CANCELLED">Cancelado</option>
            </select>
          </div>
        </div>
        <div>
          <label class="block font-bold text-stone-700 mb-1">Lugar o Enlace</label>
          <input type="text" [(ngModel)]="location" name="location" class="w-full p-2.5 rounded-xl border border-stone-200 bg-stone-50" placeholder="Ej. Sala virtual / Casa misional" />
        </div>
        <div>
          <label class="block font-bold text-stone-700 mb-1">Descripción</label>
          <textarea [(ngModel)]="description" name="description" rows="2" class="w-full p-2.5 rounded-xl border border-stone-200 bg-stone-50"></textarea>
        </div>
        <div class="flex justify-end gap-2 pt-3 border-t border-stone-200">
          <button type="button" (click)="closed.emit()" class="px-4 py-2 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-700 font-bold cursor-pointer">Cancelar</button>
          <button type="submit" [disabled]="isSaving()" class="px-5 py-2 rounded-xl bg-stone-900 hover:bg-stone-800 text-white font-bold cursor-pointer disabled:opacity-50">
            {{ isSaving() ? 'Guardando...' : (editingEvent() ? 'Guardar Cambios' : 'Crear Evento') }}
          </button>
        </div>
      </form>
    </app-modal>
  `,
})
export class CalendarEventFormModalComponent {
  readonly isOpen = input.required<boolean>();
  readonly editingEvent = input<CalendarEvent | null>(null);
  readonly initialDate = input<string | null>(null);
  readonly teams = input.required<MissionaryTeam[]>();
  readonly defaultTeamId = input.required<string>();
  readonly canSelectTeam = input<boolean>(false);
  readonly isSaving = input<boolean>(false);
  readonly closed = output<void>();
  readonly submitted = output<CreateCalendarEventDto>();

  readonly validationError = signal<string | null>(null);
  teamId = ''; title = ''; description = ''; location = '';
  eventType: CalendarEventType = 'MEETING';
  status: CalendarEventStatus = 'SCHEDULED';
  startDate = ''; endDate = '';

  constructor() {
    effect(() => {
      if (!this.isOpen()) return;
      this.validationError.set(null);
      const evt = this.editingEvent();
      this.teamId = evt?.teamId || this.defaultTeamId();
      this.title = evt?.title || '';
      this.description = evt?.description || '';
      this.location = evt?.location || '';
      this.eventType = evt?.eventType || 'MEETING';
      this.status = evt?.status || 'SCHEDULED';
      const prefill = this.initialDate() ? `${this.initialDate()}T09:00` : '';
      this.startDate = evt?.startDate ? evt.startDate.slice(0, 16) : prefill;
      this.endDate = evt?.endDate ? evt.endDate.slice(0, 16) : '';
    });
  }

  handleSubmit(): void {
    if (!this.title.trim() || !this.startDate) {
      this.validationError.set('El título y la fecha de inicio son obligatorios.');
      return;
    }
    if (this.endDate && new Date(this.endDate) < new Date(this.startDate)) {
      this.validationError.set('La fecha de fin debe ser igual o posterior a la fecha de inicio.');
      return;
    }
    this.submitted.emit({
      teamId: this.teamId || this.defaultTeamId(),
      title: this.title.trim(),
      description: this.description.trim() || undefined,
      location: this.location.trim() || undefined,
      eventType: this.eventType,
      status: this.status,
      startDate: new Date(this.startDate).toISOString(),
      endDate: this.endDate ? new Date(this.endDate).toISOString() : undefined,
    });
  }
}
