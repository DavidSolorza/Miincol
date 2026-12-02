import { Component, ChangeDetectionStrategy, inject, signal, computed, output } from '@angular/core';
import type { Activity, PhaseType } from '../domain/plan.types';
import { PlanService } from '../application/plan.service';
import { AppSessionService } from '../../../app/auth/app-session.service';
import { PHASE_NAMES_MAP } from '../application/teamPlanLoader';
import { formatCurrencyCOP } from '../../../shared/utils/formatters';
import { AppIconComponent } from '../../../shared/components/icon/app-icon.component';
import { MonthlyBudgetRowComponent } from './monthly-budget-row.component';

interface FlatActivityRow {
  phaseId: PhaseType;
  phaseName: string;
  activity: Activity;
}

@Component({
  selector: 'app-monthly-budget-view',
  standalone: true,
  imports: [AppIconComponent, MonthlyBudgetRowComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="space-y-4 font-['Outfit']">
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-4 sm:p-5 rounded-2xl border border-stone-200/80 shadow-2xs">
        <div>
          <h2 class="text-lg sm:text-xl font-black text-stone-900 tracking-tight">Control Mensual de Gastos (COP)</h2>
          <p class="text-xs text-stone-500 mt-0.5">
            Registra lo gastado en cada mes frente al presupuesto pedido por actividad para llevar un control exacto.
          </p>
        </div>
        <div class="flex items-center gap-2">
          <select
            [value]="selectedPhase()"
            (change)="selectedPhase.set($any($event.target).value)"
            class="px-3 py-2 rounded-xl border border-stone-200 bg-stone-50 text-xs font-bold text-stone-800 cursor-pointer"
          >
            <option value="all">Todas las Fases</option>
            @for (p of phaseEntries; track p.id) {
              <option [value]="p.id">{{ p.name }}</option>
            }
          </select>
          <button
            type="button"
            (click)="backToPlans.emit()"
            class="px-3 py-2 rounded-xl border border-stone-200 bg-white hover:bg-stone-50 text-xs font-bold text-stone-700 flex items-center gap-1.5 cursor-pointer"
          >
            <app-icon name="arrow-left" className="w-3.5 h-3.5" />
            <span>Volver al Plan</span>
          </button>
        </div>
      </div>

      <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div class="bg-white rounded-2xl border border-stone-200/80 p-4">
          <span class="text-[10px] font-bold uppercase tracking-wider text-stone-400">Total Pedido (Actividades)</span>
          <p class="text-lg font-black font-mono text-stone-900 mt-1">{{ formatCOP(totalRequested()) }}</p>
        </div>
        <div class="bg-white rounded-2xl border border-stone-200/80 p-4">
          <span class="text-[10px] font-bold uppercase tracking-wider text-stone-400">Total Gastado (Meses)</span>
          <p class="text-lg font-black font-mono text-sky-700 mt-1">{{ formatCOP(totalSpent()) }}</p>
        </div>
        <div class="bg-white rounded-2xl border border-stone-200/80 p-4">
          <span class="text-[10px] font-bold uppercase tracking-wider text-stone-400">Saldo Disponible</span>
          <p [class]="'text-lg font-black font-mono mt-1 ' + (totalRemaining() < 0 ? 'text-rose-600' : 'text-emerald-700')">
            {{ formatCOP(totalRemaining()) }}
          </p>
        </div>
      </div>

      @if (filteredRows().length === 0) {
        <div class="bg-white rounded-2xl border border-stone-200/80 p-8 text-center text-xs text-stone-500">
          No hay actividades registradas en esta selección. Crea actividades en el plan para registrar su gasto mensual aquí.
        </div>
      } @else {
        <div class="space-y-3">
          @for (row of filteredRows(); track row.activity.id) {
            <app-monthly-budget-row
              [activity]="row.activity"
              [phaseName]="row.phaseName"
              [isReadOnly]="isReadOnly()"
              (budgetChanged)="onUpdateMonthlyBudget(row.phaseId, row.activity.id, $event)"
            />
          }
        </div>
      }
    </div>
  `,
})
export class MonthlyBudgetViewComponent {
  private readonly planService = inject(PlanService);
  private readonly sessionSvc = inject(AppSessionService);
  readonly backToPlans = output<void>();
  readonly selectedPhase = signal<'all' | PhaseType>('all');
  readonly isReadOnly = computed(() => ['member', 'director_general', 'administradora'].includes(this.sessionSvc.session()?.role || ''));

  readonly phaseEntries = (Object.keys(PHASE_NAMES_MAP) as PhaseType[]).map((id) => ({
    id,
    name: PHASE_NAMES_MAP[id],
  }));

  readonly allRows = computed<FlatActivityRow[]>(() => {
    const plans = this.planService.allPlans();
    const rows: FlatActivityRow[] = [];
    for (const p of this.phaseEntries) {
      const plan = plans[p.id];
      if (!plan) continue;
      for (const obj of plan.objectives || []) {
        for (const activity of obj.activities || []) {
          rows.push({ phaseId: p.id, phaseName: p.name, activity });
        }
      }
    }
    return rows;
  });

  readonly filteredRows = computed(() => {
    const filter = this.selectedPhase();
    return filter === 'all' ? this.allRows() : this.allRows().filter((r) => r.phaseId === filter);
  });

  readonly totalRequested = computed(() =>
    this.filteredRows().reduce((acc, r) => {
      const unit = Number(r.activity.unitBudget) || 0;
      const times = Number(r.activity.timesPerYear) || 1;
      return acc + (unit > 0 ? unit * times : (Number(r.activity.totalBudget) || 0));
    }, 0)
  );

  readonly totalSpent = computed(() =>
    this.filteredRows().reduce((acc, r) => {
      const mb = r.activity.monthlyBudget || {};
      return acc + Object.values(mb).reduce((s, v) => s + (Number(v) || 0), 0);
    }, 0)
  );

  readonly totalRemaining = computed(() => this.totalRequested() - this.totalSpent());

  formatCOP(val: number): string {
    return formatCurrencyCOP(val);
  }

  onUpdateMonthlyBudget(phaseId: PhaseType, activityId: string, monthlyBudget: Record<number, number>): void {
    this.planService.switchPhase(phaseId);
    this.planService.updateActivity(activityId, { monthlyBudget });
  }
}
