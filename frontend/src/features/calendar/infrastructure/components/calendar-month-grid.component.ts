import { Component, ChangeDetectionStrategy, input, output, signal, computed } from '@angular/core';
import { AppIconComponent } from '../../../../shared/components/icon/app-icon.component';
import type { CalendarEvent, CalendarEventType } from '../../domain/calendar.types';

interface CalendarDayCell {
  date: Date;
  isoDate: string;
  dayNumber: number;
  inCurrentMonth: boolean;
  isToday: boolean;
  events: CalendarEvent[];
}

const WEEKDAYS = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];

@Component({
  selector: 'app-calendar-month-grid',
  standalone: true,
  imports: [AppIconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="bg-white rounded-2xl border border-stone-200/90 shadow-xs overflow-hidden">
      <div class="px-4 py-3 bg-[#FAF7F2] border-b border-stone-200 flex items-center justify-between gap-2">
        <div class="flex items-center gap-2">
          <app-icon name="calendar" className="w-4 h-4 text-[#8B251E]" />
          <h3 class="text-sm sm:text-base font-black text-stone-900 capitalize font-['Outfit']">{{ monthLabel() }}</h3>
        </div>
        <div class="flex items-center gap-1.5">
          <button type="button" (click)="prevMonth()" class="p-1.5 rounded-lg border border-stone-200 bg-white hover:bg-stone-100 text-stone-700 cursor-pointer" title="Mes anterior">
            <app-icon name="chevron-left" className="w-4 h-4" />
          </button>
          <button type="button" (click)="goToday()" class="px-2.5 py-1 rounded-lg border border-stone-200 bg-white hover:bg-stone-100 text-stone-800 text-[11px] font-bold cursor-pointer font-['Outfit']">
            Hoy
          </button>
          <button type="button" (click)="nextMonth()" class="p-1.5 rounded-lg border border-stone-200 bg-white hover:bg-stone-100 text-stone-700 cursor-pointer" title="Mes siguiente">
            <app-icon name="chevron-right" className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div class="grid grid-cols-7 border-b border-stone-200 bg-stone-50/70">
        @for (day of weekdays; track day) {
          <div class="py-2 text-center text-[10px] font-black uppercase tracking-wider text-stone-500 font-['Outfit']">{{ day }}</div>
        }
      </div>

      <div class="grid grid-cols-7 divide-x divide-y divide-stone-100">
        @for (cell of dayCells(); track cell.isoDate) {
          <div
            [class]="'min-h-[78px] sm:min-h-[96px] p-1.5 flex flex-col gap-1 transition-colors ' + (cell.inCurrentMonth ? 'bg-white' : 'bg-stone-50/60 opacity-55')"
          >
            <div class="flex items-center justify-between">
              <span
                [class]="'w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-bold ' + (cell.isToday ? 'bg-[#8B251E] text-white' : 'text-stone-700')"
              >
                {{ cell.dayNumber }}
              </span>
              @if (canMutate() && cell.inCurrentMonth) {
                <button
                  type="button" (click)="createOnDate.emit(cell.isoDate)"
                  class="w-5 h-5 rounded-md text-stone-400 hover:text-[#8B251E] hover:bg-stone-100 flex items-center justify-center text-xs font-bold cursor-pointer"
                  title="Agregar evento en esta fecha"
                >+</button>
              }
            </div>

            <div class="space-y-1 overflow-y-auto max-h-[58px]">
              @for (evt of cell.events; track evt.id) {
                <button
                  type="button" (click)="selectEvent.emit(evt)"
                  [class]="'w-full text-left px-1.5 py-0.5 rounded-md text-[10px] font-bold truncate border cursor-pointer ' + getPillClass(evt.eventType)"
                  [title]="evt.title"
                >
                  {{ evt.title }}
                </button>
              }
            </div>
          </div>
        }
      </div>
    </div>
  `,
})
export class CalendarMonthGridComponent {
  readonly events = input.required<CalendarEvent[]>();
  readonly canMutate = input<boolean>(false);
  readonly selectEvent = output<CalendarEvent>();
  readonly createOnDate = output<string>();

  readonly weekdays = WEEKDAYS;
  readonly currentMonth = signal<Date>(new Date(new Date().getFullYear(), new Date().getMonth(), 1));

  readonly monthLabel = computed(() =>
    this.currentMonth().toLocaleDateString('es-CO', { month: 'long', year: 'numeric' })
  );

  readonly dayCells = computed<CalendarDayCell[]>(() => {
    const base = this.currentMonth();
    const year = base.getFullYear();
    const month = base.getMonth();
    const firstDayOfMonth = new Date(year, month, 1);
    const offset = (firstDayOfMonth.getDay() + 6) % 7;
    const gridStart = new Date(year, month, 1 - offset);
    const todayIso = new Date().toISOString().slice(0, 10);
    const evts = this.events();

    const cells: CalendarDayCell[] = [];
    for (let i = 0; i < 42; i++) {
      const d = new Date(gridStart.getFullYear(), gridStart.getMonth(), gridStart.getDate() + i);
      const isoDate = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      const dayEvents = evts.filter((e) => (e.startDate || '').slice(0, 10) === isoDate);
      cells.push({
        date: d, isoDate, dayNumber: d.getDate(),
        inCurrentMonth: d.getMonth() === month, isToday: isoDate === todayIso, events: dayEvents,
      });
    }
    return cells;
  });

  prevMonth(): void { const d = this.currentMonth(); this.currentMonth.set(new Date(d.getFullYear(), d.getMonth() - 1, 1)); }
  nextMonth(): void { const d = this.currentMonth(); this.currentMonth.set(new Date(d.getFullYear(), d.getMonth() + 1, 1)); }
  goToday(): void { const n = new Date(); this.currentMonth.set(new Date(n.getFullYear(), n.getMonth(), 1)); }

  getPillClass(type: CalendarEventType): string {
    if (type === 'MEETING') return 'bg-blue-50 text-blue-800 border-blue-200 hover:bg-blue-100';
    if (type === 'ACTIVITY_CLOSURE') return 'bg-amber-50 text-amber-900 border-amber-200 hover:bg-amber-100';
    if (type === 'DOCUMENT_DEADLINE') return 'bg-rose-50 text-rose-800 border-rose-200 hover:bg-rose-100';
    return 'bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100';
  }
}
