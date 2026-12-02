import { Component, ChangeDetectionStrategy, input, output, computed } from '@angular/core';
import { formatCurrencyCOP } from '../../../../shared/utils/formatters';

const FREQUENCY_TO_TIMES: Record<string, number> = {
  Semanal: 52, Quincenal: 24, Mensual: 12, Bimensual: 6,
  Trimestral: 4, Semestral: 2, Anual: 1, 'Única vez': 1,
};

@Component({
  selector: 'app-activity-schedule-fields',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="space-y-2">
      <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div>
          <label class="font-bold text-stone-700 block mb-1 text-[11px]">Costo Actividad (COP)</label>
          <input
            type="number"
            [value]="unitBudget() || ''"
            (input)="onUnitBudgetInput($event)"
            min="0"
            step="1000"
            placeholder="ej. 50000"
            class="w-full p-2.5 rounded-xl border border-stone-200 bg-white hover:border-stone-300 focus:border-[#E67324] focus:ring-2 focus:ring-[#E67324]/20 focus:outline-hidden transition-all text-xs font-mono font-bold text-stone-900"
          />
        </div>

        <div>
          <label class="font-bold text-stone-700 block mb-1 text-[11px]">Frecuencia de la Actividad</label>
          <select
            [value]="frequency()"
            (change)="onFrequencyChange($event)"
            class="w-full p-2.5 rounded-xl border border-stone-200 bg-white hover:border-stone-300 focus:border-stone-400 focus:ring-2 focus:ring-stone-200/50 focus:outline-hidden transition-all text-xs font-medium text-stone-800 cursor-pointer"
          >
            <option value="Semanal">Semanal</option>
            <option value="Quincenal">Quincenal</option>
            <option value="Mensual">Mensual</option>
            <option value="Bimensual">Bimensual</option>
            <option value="Trimestral">Trimestral</option>
            <option value="Semestral">Semestral</option>
            <option value="Anual">Anual</option>
            <option value="Única vez">Única vez</option>
          </select>
        </div>

        <div>
          <label class="font-bold text-stone-700 block mb-1 text-[11px]">Repeticiones / Año</label>
          <input
            type="number"
            [value]="timesPerYear()"
            (input)="onTimesInput($event)"
            min="1"
            max="365"
            class="w-full p-2.5 rounded-xl border border-stone-200 bg-white hover:border-stone-300 focus:border-stone-400 focus:ring-2 focus:ring-stone-200/50 focus:outline-hidden transition-all text-xs font-bold text-stone-800"
            required
          />
        </div>
      </div>

      <div class="flex items-center justify-between px-3 py-1.5 rounded-xl bg-white/90 border border-stone-200/80 text-[11px]">
        <span class="text-stone-500 font-medium">
          Cálculo anual: <strong class="font-mono text-stone-700">{{ formatCOP(unitBudget()) }}</strong> × <strong>{{ timesPerYear() }}</strong>
        </span>
        <span class="font-mono font-black text-[#8B251E]">Total: {{ formatCOP(annualTotal()) }}</span>
      </div>
    </div>
  `,
})
export class ActivityScheduleFieldsComponent {
  readonly unitBudget = input<number>(0);
  readonly frequency = input<string>('Mensual');
  readonly timesPerYear = input<number>(12);

  readonly unitBudgetChanged = output<number>();
  readonly frequencyChanged = output<string>();
  readonly timesPerYearChanged = output<number>();

  readonly annualTotal = computed(() => (Number(this.unitBudget()) || 0) * (Number(this.timesPerYear()) || 0));

  formatCOP(val: number): string {
    return formatCurrencyCOP(val);
  }

  onUnitBudgetInput(event: Event): void {
    const val = Math.max(0, Number((event.target as HTMLInputElement).value) || 0);
    this.unitBudgetChanged.emit(val);
  }

  onFrequencyChange(event: Event): void {
    const freq = (event.target as HTMLSelectElement).value;
    this.frequencyChanged.emit(freq);
    if (FREQUENCY_TO_TIMES[freq]) {
      this.timesPerYearChanged.emit(FREQUENCY_TO_TIMES[freq]);
    }
  }

  onTimesInput(event: Event): void {
    const val = Math.max(1, Number((event.target as HTMLInputElement).value) || 1);
    this.timesPerYearChanged.emit(val);
  }
}
