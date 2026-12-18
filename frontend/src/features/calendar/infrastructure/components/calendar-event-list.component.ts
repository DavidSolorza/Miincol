import { Component, ChangeDetectionStrategy, input, output } from '@angular/core';
import { AppIconComponent } from '../../../../shared/components/icon/app-icon.component';
import {
  CALENDAR_EVENT_STATUS_LABELS,
  CALENDAR_EVENT_TYPE_LABELS,
  type CalendarEvent,
  type CalendarEventStatus,
  type CalendarEventType,
} from '../../domain/calendar.types';

@Component({
  selector: 'app-calendar-event-list',
  standalone: true,
  imports: [AppIconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5">
      @for (evt of events(); track evt.id) {
        <button
          type="button"
          (click)="selectEvent.emit(evt)"
          class="text-left p-4 rounded-2xl border border-stone-200/90 bg-white hover:border-[#E67324]/60 hover:shadow-md transition-all cursor-pointer flex flex-col justify-between gap-3 group"
        >
          <div class="space-y-2">
            <div class="flex items-center justify-between gap-2">
              <span [class]="'text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full border ' + getTypeClass(evt.eventType)">
                {{ typeLabel(evt.eventType) }}
              </span>
              <span [class]="'text-[10px] font-bold px-2 py-0.5 rounded-full border ' + getStatusClass(evt.status)">
                {{ statusLabel(evt.status) }}
              </span>
            </div>
            <h4 class="text-sm font-black text-stone-900 group-hover:text-[#8B251E] transition-colors font-['Outfit'] line-clamp-2">
              {{ evt.title }}
            </h4>
            @if (evt.description) {
              <p class="text-xs text-stone-500 line-clamp-2">{{ evt.description }}</p>
            }
          </div>

          <div class="pt-2.5 border-t border-stone-100 flex items-center justify-between text-[11px] text-stone-600 font-medium">
            <span class="inline-flex items-center gap-1.5">
              <app-icon name="calendar" className="w-3.5 h-3.5 text-[#E67324]" />
              {{ formatDate(evt.startDate) }}
            </span>
            @if (evt.teamName) {
              <span class="truncate max-w-[120px] font-bold text-stone-700">{{ evt.teamName }}</span>
            }
          </div>
        </button>
      }
    </div>
  `,
})
export class CalendarEventListComponent {
  readonly events = input.required<CalendarEvent[]>();
  readonly selectEvent = output<CalendarEvent>();

  typeLabel(type: CalendarEventType): string { return CALENDAR_EVENT_TYPE_LABELS[type] || type; }
  statusLabel(status: CalendarEventStatus): string { return CALENDAR_EVENT_STATUS_LABELS[status] || status; }

  getTypeClass(type: CalendarEventType): string {
    if (type === 'MEETING') return 'bg-blue-50 text-blue-800 border-blue-200';
    if (type === 'ACTIVITY_CLOSURE') return 'bg-amber-50 text-amber-900 border-amber-200';
    if (type === 'DOCUMENT_DEADLINE') return 'bg-rose-50 text-rose-800 border-rose-200';
    return 'bg-emerald-50 text-emerald-800 border-emerald-200';
  }

  getStatusClass(status: CalendarEventStatus): string {
    if (status === 'COMPLETED') return 'bg-emerald-100 text-emerald-900 border-emerald-300';
    if (status === 'IN_PROGRESS') return 'bg-amber-100 text-amber-900 border-amber-300';
    if (status === 'CANCELLED') return 'bg-stone-100 text-stone-500 border-stone-200 line-through';
    return 'bg-stone-900 text-white border-stone-800';
  }

  formatDate(iso: string): string {
    try {
      return new Date(iso).toLocaleString('es-CO', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });
    } catch {
      return iso;
    }
  }
}
