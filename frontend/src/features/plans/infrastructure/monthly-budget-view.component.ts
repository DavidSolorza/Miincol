import { Component, ChangeDetectionStrategy, inject, signal, computed, output, effect } from '@angular/core';
import type { PhaseType } from '../domain/plan.types';
import { PlanService } from '../application/plan.service';
import { GeneralInfoService } from '../../general-info/application/general-info.service';
import { AppSessionService } from '../../../app/auth/app-session.service';
import { PHASE_NAMES_MAP } from '../application/teamPlanLoader';
import { formatCurrencyCOP } from '../../../shared/utils/formatters';
import { AppIconComponent } from '../../../shared/components/icon/app-icon.component';

const MONTHS = ['ENE', 'FEB', 'MAR', 'ABR', 'MAY', 'JUN', 'JUL', 'AGO', 'SEP', 'OCT', 'NOV', 'DIC'];

@Component({
  selector: 'app-monthly-budget-view',
  standalone: true,
  imports: [AppIconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="space-y-4 font-['Outfit']">
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-4 sm:p-5 rounded-2xl border border-stone-200/80 shadow-2xs">
        <div>
          <h2 class="text-lg sm:text-xl font-black text-stone-900 tracking-tight">Historial de Gastos (COP)</h2>
          <p class="text-xs text-stone-500 mt-0.5">
            Registro mensual consolidado de gastos globales del equipo frente al presupuesto proyectado.
          </p>
        </div>
        <button
          type="button"
          (click)="backToPlans.emit()"
          class="px-3 py-2 rounded-xl border border-stone-200 bg-white hover:bg-stone-50 text-xs font-bold text-stone-700 flex items-center gap-1.5 cursor-pointer self-start sm:self-auto"
        >
          <app-icon name="arrow-left" className="w-3.5 h-3.5" />
          <span>Volver al Plan</span>
        </button>
      </div>

      <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div class="bg-white rounded-2xl border border-stone-200/80 p-4">
          <span class="text-[10px] font-bold uppercase tracking-wider text-stone-400">Presupuesto Proyectado</span>
          <p class="text-lg font-black font-mono text-stone-900 mt-1">{{ formatCOP(totalRequested()) }}</p>
        </div>
        <div class="bg-white rounded-2xl border border-stone-200/80 p-4">
          <span class="text-[10px] font-bold uppercase tracking-wider text-stone-400">Usado (Meses)</span>
          <p class="text-lg font-black font-mono text-[#8B251E] mt-1">{{ formatCOP(totalSpent()) }}</p>
        </div>
        <div class="bg-white rounded-2xl border border-stone-200/80 p-4">
          <span class="text-[10px] font-bold uppercase tracking-wider text-stone-400">Lo que queda</span>
          <p [class]="'text-lg font-black font-mono mt-1 ' + (totalRemaining() < 0 ? 'text-rose-600' : 'text-emerald-700')">
            {{ formatCOP(totalRemaining()) }}
          </p>
        </div>
      </div>

      <div class="bg-white rounded-2xl border border-stone-200/80 p-4 sm:p-5 space-y-3 shadow-2xs">
        <div class="flex items-center justify-between gap-2">
          <h3 class="text-xs sm:text-sm font-black text-stone-900 uppercase tracking-wider">Tabla Global de Gastos Mensuales</h3>
          <span class="text-[11px] font-bold text-stone-500">Vista única del equipo</span>
        </div>
        <div class="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2.5">
          @for (m of months; track $index) {
            <div class="bg-stone-50 border border-stone-200/80 rounded-xl p-2.5">
              <span class="text-[10px] font-black text-stone-500 block mb-1">{{ m }}</span>
              <input
                type="number"
                min="0"
                [disabled]="isReadOnly()"
                [value]="expenses()[$index + 1] ?? 0"
                (input)="onMonthInput($index + 1, $any($event.target).value)"
                class="w-full px-2 py-1.5 rounded-lg border border-stone-200 bg-white text-xs font-mono font-bold text-stone-900 text-right focus:outline-hidden focus:border-[#8B251E] disabled:bg-stone-100"
              />
            </div>
          }
        </div>
      </div>
    </div>
  `,
})
export class MonthlyBudgetViewComponent {
  private readonly planService = inject(PlanService);
  private readonly generalInfoSvc = inject(GeneralInfoService);
  private readonly sessionSvc = inject(AppSessionService);

  readonly backToPlans = output<void>();
  readonly months = MONTHS;
  readonly isReadOnly = computed(() => ['member', 'director_general', 'administradora'].includes(this.sessionSvc.session()?.role || ''));
  readonly expenses = signal<Record<number, number>>({});

  constructor() {
    effect(() => {
      const tid = this.planService.activeTeamId();
      this.expenses.set(this.loadTeamExpenses(tid));
    });
  }

  private loadTeamExpenses(teamId: string): Record<number, number> {
    try {
      const raw = typeof localStorage !== 'undefined' ? localStorage.getItem(`misincol_monthly_expenses_${teamId}`) : null;
      if (raw) return JSON.parse(raw);
    } catch { /* ignore */ }
    return {};
  }

  readonly totalRequested = computed(() => {
    const plans = this.planService.allPlans();
    let sum = 0;
    for (const p of Object.keys(PHASE_NAMES_MAP) as PhaseType[]) {
      for (const obj of plans[p]?.objectives || []) {
        for (const a of obj.activities || []) {
          const u = Number(a.unitBudget) || 0, t = Number(a.timesPerYear) || 1;
          sum += u > 0 ? u * t : (Number(a.totalBudget) || 0);
        }
      }
    }
    return sum > 0 ? sum : this.planService.teamTotalBudget();
  });

  readonly totalSpent = computed(() =>
    Object.values(this.expenses()).reduce((s, v) => s + (Number(v) || 0), 0)
  );

  readonly totalRemaining = computed(() => this.totalRequested() - this.totalSpent());

  formatCOP(val: number): string {
    return formatCurrencyCOP(val);
  }

  onMonthInput(month: number, raw: string): void {
    const val = Math.max(0, Number(raw) || 0);
    const updated = { ...this.expenses(), [month]: val };
    this.expenses.set(updated);
    const tid = this.planService.activeTeamId();
    try { localStorage.setItem(`misincol_monthly_expenses_${tid}`, JSON.stringify(updated)); } catch { /* ignore */ }
    const spent = Object.values(updated).reduce((s, v) => s + (Number(v) || 0), 0);
    this.generalInfoSvc.updateBudgetBreakdown({ executedTotalBudget: spent });
  }
}
