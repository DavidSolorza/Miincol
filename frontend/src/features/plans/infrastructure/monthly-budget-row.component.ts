import { Component, ChangeDetectionStrategy, input, output, computed } from '@angular/core';
import type { Activity } from '../domain/plan.types';
import { formatCurrencyCOP } from '../../../shared/utils/formatters';

const MONTHS = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];

@Component({
  selector: 'app-monthly-budget-row',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="bg-white rounded-2xl border border-stone-200/80 p-4 shadow-2xs space-y-3">
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-stone-100">
        <div class="min-w-0">
          <div class="flex flex-wrap items-center gap-1.5 mb-1">
            <span class="px-2 py-0.5 rounded-md bg-stone-100 text-stone-700 text-[10px] font-bold uppercase">{{ phaseName() }}</span>
            <span class="px-2 py-0.5 rounded-md bg-orange-50 text-[#8B251E] text-[10px] font-bold">Obj #{{ activity().objectiveNumber }}</span>
            <span class="text-[11px] text-stone-500 font-medium">• {{ activity().responsible }}</span>
          </div>
          <p class="text-xs sm:text-sm font-bold text-stone-900 leading-snug">{{ activity().description }}</p>
        </div>

        <div class="flex items-center gap-3 shrink-0 text-right font-mono">
          <div>
            <span class="block text-[9.5px] font-sans font-bold uppercase text-stone-400">Pedido</span>
            <span class="text-xs font-extrabold text-stone-900">{{ formatCOP(requestedBudget()) }}</span>
          </div>
          <div>
            <span class="block text-[9.5px] font-sans font-bold uppercase text-stone-400">Gastado</span>
            <span class="text-xs font-extrabold text-sky-700">{{ formatCOP(totalSpent()) }}</span>
          </div>
          <div>
            <span class="block text-[9.5px] font-sans font-bold uppercase text-stone-400">Saldo</span>
            <span [class]="'text-xs font-extrabold ' + (remaining() < 0 ? 'text-rose-600' : 'text-emerald-700')">
              {{ formatCOP(remaining()) }}
            </span>
          </div>
        </div>
      </div>

      <div class="grid grid-cols-3 sm:grid-cols-6 lg:grid-cols-12 gap-1.5">
        @for (m of months; track $index) {
          <div class="text-center">
            <label class="block text-[9.5px] font-bold text-stone-400 uppercase mb-0.5">{{ m }}</label>
            <input
              type="number"
              min="0"
              step="10000"
              placeholder="0"
              [value]="getMonthVal($index + 1)"
              [disabled]="isReadOnly()"
              (change)="onMonthChange($index + 1, $event)"
              class="w-full text-center p-1.5 rounded-lg border border-stone-200 text-xs font-mono font-bold bg-stone-50 focus:bg-white focus:outline-hidden focus:ring-1 focus:ring-stone-400 disabled:opacity-60 disabled:cursor-not-allowed"
            />
          </div>
        }
      </div>
    </div>
  `,
})
export class MonthlyBudgetRowComponent {
  readonly months = MONTHS;
  readonly activity = input.required<Activity>();
  readonly phaseName = input.required<string>();
  readonly isReadOnly = input<boolean>(false);
  readonly budgetChanged = output<Record<number, number>>();

  readonly requestedBudget = computed(() => {
    const unit = Number(this.activity().unitBudget) || 0;
    const times = Number(this.activity().timesPerYear) || 1;
    return unit > 0 ? unit * times : (Number(this.activity().totalBudget) || 0);
  });

  readonly totalSpent = computed(() => {
    const mb = this.activity().monthlyBudget || {};
    return Object.values(mb).reduce((acc, v) => acc + (Number(v) || 0), 0);
  });

  readonly remaining = computed(() => this.requestedBudget() - this.totalSpent());

  formatCOP(val: number): string {
    return formatCurrencyCOP(val);
  }

  getMonthVal(month: number): number | '' {
    const val = this.activity().monthlyBudget?.[month];
    return val !== undefined && val > 0 ? val : '';
  }

  onMonthChange(month: number, event: Event): void {
    const val = Math.max(0, Number((event.target as HTMLInputElement).value) || 0);
    const updated = { ...(this.activity().monthlyBudget || {}), [month]: val };
    this.budgetChanged.emit(updated);
  }
}
