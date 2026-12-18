import { Component, ChangeDetectionStrategy, input, output } from '@angular/core';
import { ModalComponent } from '../../../../shared/components/modal.component';
import { AppIconComponent } from '../../../../shared/components/icon/app-icon.component';
import {
  CALENDAR_EVENT_STATUS_LABELS,
  CALENDAR_EVENT_TYPE_LABELS,
  type CalendarEvent,
} from '../../domain/calendar.types';

@Component({
  selector: 'app-calendar-event-detail-modal',
  standalone: true,
  imports: [ModalComponent, AppIconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-modal [isOpen]="!!event()" [title]="event()?.title || 'Detalle del Evento'" maxWidth="lg" (close)="closed.emit()">
      @if (event(); as evt) {
        <div class="space-y-4 text-xs text-stone-700">
          <div class="flex flex-wrap items-center gap-2">
            <span class="px-2.5 py-1 rounded-full bg-stone-100 border border-stone-200 font-bold text-stone-800">
              {{ typeLabels[evt.eventType] || evt.eventType }}
            </span>
            <span class="px-2.5 py-1 rounded-full bg-[#FAF7F2] border border-stone-200 font-bold text-[#8B251E]">
              {{ statusLabels[evt.status] || evt.status }}
            </span>
            @if (evt.teamName) {
              <span class="px-2.5 py-1 rounded-full bg-white border border-stone-200 font-bold text-stone-700">
                Equipo: {{ evt.teamName }}
              </span>
            }
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-[#FAF7F2] p-3.5 rounded-xl border border-stone-200">
            <div>
              <span class="text-[10px] font-bold uppercase text-stone-400 block">Inicio</span>
              <span class="font-bold text-stone-900">{{ formatDateTime(evt.startDate) }}</span>
            </div>
            @if (evt.endDate) {
              <div>
                <span class="text-[10px] font-bold uppercase text-stone-400 block">Fin</span>
                <span class="font-bold text-stone-900">{{ formatDateTime(evt.endDate) }}</span>
              </div>
            }
            @if (evt.dueDate) {
              <div>
                <span class="text-[10px] font-bold uppercase text-stone-400 block">Fecha Límite</span>
                <span class="font-bold text-rose-700">{{ formatDateTime(evt.dueDate) }}</span>
              </div>
            }
            @if (evt.location) {
              <div>
                <span class="text-[10px] font-bold uppercase text-stone-400 block">Lugar / Enlace</span>
                <span class="font-bold text-stone-900">{{ evt.location }}</span>
              </div>
            }
          </div>

          @if (evt.description) {
            <div class="p-3.5 rounded-xl border border-stone-200 bg-white">
              <span class="text-[10px] font-bold uppercase text-stone-400 block mb-1">Descripción</span>
              <p class="text-stone-700 whitespace-pre-line leading-relaxed">{{ evt.description }}</p>
            </div>
          }

          <div class="flex flex-wrap items-center justify-end gap-2 pt-3 border-t border-stone-200">
            @if (canMutate()) {
              @if (evt.status !== 'CANCELLED') {
                <button type="button" (click)="cancelEvent.emit(evt)" class="px-3.5 py-2 rounded-xl border border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-900 font-bold cursor-pointer">
                  Cancelar Evento
                </button>
              }
              <button type="button" (click)="deleteEvent.emit(evt)" class="px-3.5 py-2 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-800 font-bold cursor-pointer">
                Eliminar
              </button>
              <button type="button" (click)="editEvent.emit(evt)" class="px-4 py-2 rounded-xl bg-stone-900 hover:bg-stone-800 text-white font-bold cursor-pointer flex items-center gap-1.5">
                <app-icon name="edit" className="w-3.5 h-3.5 text-[#E67324]" />
                <span>Editar</span>
              </button>
            }
            <button type="button" (click)="closed.emit()" class="px-4 py-2 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-700 font-bold cursor-pointer">
              Cerrar
            </button>
          </div>
        </div>
      }
    </app-modal>
  `,
})
export class CalendarEventDetailModalComponent {
  readonly event = input<CalendarEvent | null>(null);
  readonly canMutate = input<boolean>(false);
  readonly closed = output<void>();
  readonly editEvent = output<CalendarEvent>();
  readonly cancelEvent = output<CalendarEvent>();
  readonly deleteEvent = output<CalendarEvent>();

  readonly typeLabels = CALENDAR_EVENT_TYPE_LABELS;
  readonly statusLabels = CALENDAR_EVENT_STATUS_LABELS;

  formatDateTime(iso: string): string {
    try {
      return new Date(iso).toLocaleString('es-CO', { dateStyle: 'medium', timeStyle: 'short' });
    } catch {
      return iso;
    }
  }
}
