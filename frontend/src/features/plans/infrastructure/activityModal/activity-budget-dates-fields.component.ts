import { Component, ChangeDetectionStrategy, input, output } from '@angular/core';
import { formatCurrencyCOP } from '../../../../shared/utils/formatters';

@Component({
  selector: 'app-activity-budget-dates-fields',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="bg-[#FAF7F2]/70 p-4 sm:p-5 rounded-2xl border border-stone-200/70 space-y-3.5">
      <div class="flex items-center justify-between pb-1 border-b border-stone-200/60">
        <div class="flex items-center gap-2">
          <span class="w-6 h-6 rounded-lg bg-stone-100 border border-stone-200/80 text-stone-900 flex items-center justify-center font-black text-xs font-['Outfit']">2</span>
          <h4 class="font-['Outfit'] font-extrabold text-sm text-stone-900 tracking-tight">Cronograma &amp; Total Pedido</h4>
        </div>
        <div class="text-right">
          <span class="text-[10px] text-stone-400 font-bold uppercase tracking-wider block">Total Actividad:</span>
          <span class="font-mono font-black text-stone-900 text-sm sm:text-base">{{ formatCurrency(calculatedTotal()) }}</span>
          @if (maxAllowedBudget() !== undefined && calculatedTotal() > maxAllowedBudget()!) {
            <span class="text-[10px] text-[#8B251E] font-bold block">⚠️ Supera el disponible (Máx: {{ formatCurrency(maxAllowedBudget()!) }})</span>
          } @else if (maxAllowedBudget() !== undefined) {
            <span class="text-[9.5px] text-emerald-700 font-semibold block">Disponible: {{ formatCurrency(maxAllowedBudget()! - calculatedTotal()) }}</span>
          }
        </div>
      </div>

      <!-- Fechas de inicio y fin -->
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
        <div>
          <label class="font-bold text-stone-700 block mb-1 text-[11px]">Fecha de Inicio</label>
          <input
            type="date"
            [value]="startDate()"
            (input)="onStartDateInput($event)"
            class="w-full p-2.5 rounded-xl border border-stone-200 bg-white hover:border-stone-300 focus:border-[#E67324] focus:ring-2 focus:ring-[#E67324]/20 focus:outline-hidden transition-all text-xs"
            required
          />
        </div>

        <div>
          <label class="font-bold text-stone-700 block mb-1 text-[11px]">Fecha de Finalización</label>
          <input
            type="date"
            [value]="endDate()"
            (input)="onEndDateInput($event)"
            class="w-full p-2.5 rounded-xl border border-stone-200 bg-white hover:border-stone-300 focus:border-[#E67324] focus:ring-2 focus:ring-[#E67324]/20 focus:outline-hidden transition-all text-xs"
            required
          />
        </div>
      </div>
    </div>
  `,
})
export class ActivityBudgetDatesFieldsComponent {
  readonly calculatedTotal = input.required<number>();
  readonly startDate = input.required<string>();
  readonly endDate = input.required<string>();
  readonly maxAllowedBudget = input<number | undefined>(undefined);

  readonly startDateChanged = output<string>();
  readonly endDateChanged = output<string>();

  formatCurrency(val: number): string {
    return formatCurrencyCOP(val);
  }

  onStartDateInput(event: Event): void {
    this.startDateChanged.emit((event.target as HTMLInputElement).value);
  }

  onEndDateInput(event: Event): void {
    this.endDateChanged.emit((event.target as HTMLInputElement).value);
  }
}
