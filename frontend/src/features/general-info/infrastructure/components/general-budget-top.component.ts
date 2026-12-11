import { Component, ChangeDetectionStrategy, input } from '@angular/core';
import type { PillarBudgetBreakdown } from '../../domain/general-info.types';
import { formatCurrencyCOP } from '../../../../shared/utils/formatters';
import { AppIconComponent } from '../../../../shared/components/icon/app-icon.component';

@Component({
  selector: 'app-general-budget-top',
  standalone: true,
  imports: [AppIconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="bg-white/95 rounded-2xl border border-stone-200/90 shadow-2xs p-4 sm:p-5 space-y-3.5 text-left font-['Outfit'] select-none">
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-stone-100 pb-3">
        <div class="flex items-center gap-2">
          <div class="w-8 h-8 rounded-xl bg-[#E67324]/10 text-[#E67324] flex items-center justify-center font-bold">
            <app-icon name="dollar-sign" className="w-4 h-4" />
          </div>
          <div>
            <h3 class="text-sm sm:text-base font-black text-stone-900 tracking-tight">Resumen de Presupuesto y Avance</h3>
            <p class="text-[11px] text-stone-500">Proyección financiera y etapas activas del equipo</p>
          </div>
        </div>

        <div class="flex items-center gap-2 flex-wrap">
          <div class="text-right bg-stone-50 px-3 py-1.5 rounded-xl border border-stone-200/80">
            <span class="text-[10px] uppercase font-bold tracking-wider text-stone-400 block">Avance del Plan</span>
            <span class="text-sm sm:text-base font-black text-emerald-700 font-mono">{{ planProgressPercentage() }}%</span>
          </div>
          <div class="text-right bg-stone-50 px-3 py-1.5 rounded-xl border border-stone-200/80">
            <span class="text-[10px] uppercase font-bold tracking-wider text-stone-400 block">Objetivos vs. Actividades</span>
            <span class="text-sm sm:text-base font-black text-stone-900 font-mono">{{ objectivesCount() }} Obj / {{ activitiesCount() }} Act</span>
          </div>
          <div class="text-right bg-[#FAF7F2] px-3.5 py-1.5 rounded-xl border border-stone-200/80">
            <span class="text-[10px] uppercase font-bold tracking-wider text-stone-400 block">Presupuesto Asignado</span>
            <span class="text-base sm:text-lg font-black text-[#8B251E] font-mono">{{ formatCurrency(totalBudget()) }}</span>
          </div>
        </div>
      </div>

      <!-- Barra de porcentaje y desglose monetario (Usado vs Lo que queda) -->
      <div class="bg-stone-50 p-3 rounded-xl border border-stone-200/80 space-y-2">
        <div class="flex items-center justify-between text-xs">
          <span class="font-extrabold text-stone-700 text-[11px] uppercase tracking-wider">
            Consumo Presupuestal Global
          </span>
          <span class="font-black text-stone-900 text-xs sm:text-sm">
            {{ budgetPercentage() }}% Usado
          </span>
        </div>

        <div class="w-full bg-stone-200/70 rounded-full h-2.5 overflow-hidden">
          <div
            class="h-full rounded-full transition-all duration-500"
            [class]="progressColorClass"
            [style.width.%]="budgetPercentage()"
          ></div>
        </div>

        <div class="flex items-center justify-between text-[11px] font-mono pt-1 border-t border-stone-200/70">
          <span class="text-stone-600 font-bold">
            Usado: <strong class="text-[#8B251E] font-extrabold">{{ formatCurrency(executedBudget()) }}</strong> ({{ budgetPercentage() }}%)
          </span>
          <span class="text-stone-600 font-bold">
            Lo que queda: <strong class="text-emerald-700 font-extrabold">{{ formatCurrency(remainingBudget) }}</strong> ({{ remainingPercentage }}%)
          </span>
        </div>
      </div>

      <!-- Etapas Activas hacia abajo -->
      <div class="space-y-2 pt-1">
        <span class="text-[10px] uppercase font-extrabold tracking-wider text-stone-500 block">Etapas Activas</span>
        @if (activeStages().length === 0) {
          <p class="text-xs text-stone-400 italic">No hay etapas activas registradas aún.</p>
        } @else {
          <div class="flex flex-col gap-2">
            @for (st of activeStages(); track st.stage) {
              <div class="px-3 py-2 rounded-xl bg-stone-50/80 border border-stone-200/80 flex items-center justify-between gap-2">
                <div class="flex items-center gap-2">
                  <span class="w-2 h-2 rounded-full bg-[#E67324]"></span>
                  <span class="text-xs font-bold text-stone-800">{{ st.stage }}</span>
                  <span class="text-[10px] font-semibold text-stone-500 bg-white px-2 py-0.5 rounded-md border border-stone-200/70">{{ st.count }} act.</span>
                </div>
                <span class="text-xs font-black text-stone-900 font-mono">{{ formatCurrency(st.budget) }}</span>
              </div>
            }
          </div>
        }
      </div>
    </div>
  `,
})
export class GeneralBudgetTopComponent {
  readonly budget = input.required<PillarBudgetBreakdown>();
  readonly totalBudget = input.required<number>();
  readonly budgetPercentage = input.required<number>();
  readonly executedBudget = input<number>(0);
  readonly planProgressPercentage = input<number>(0);
  readonly objectivesCount = input<number>(0);
  readonly activitiesCount = input<number>(0);
  readonly activeStages = input<Array<{ stage: string; count: number; budget: number }>>([]);

  readonly pillars = [
    { key: 'investigacionBudget' as const, label: '1. Inv. y Diagnóstico' },
    { key: 'encarnacionBudget' as const, label: '2. Encarnación y Convivencia' },
    { key: 'evangelizacionBudget' as const, label: '3. Evangelización' },
    { key: 'entrenamientoBudget' as const, label: '4. Entrenamiento' },
    { key: 'autocuidadoBudget' as const, label: '5. Autocuidado Obrero' },
  ];

  get remainingBudget(): number {
    const executed = this.executedBudget() || 0;
    return Math.max(0, this.totalBudget() - executed);
  }

  get remainingPercentage(): number {
    return Math.max(0, 100 - this.budgetPercentage());
  }

  get progressColorClass(): string {
    const pct = this.budgetPercentage();
    if (pct >= 100) return 'bg-[#8B251E]';
    if (pct > 80) return 'bg-amber-500';
    return 'bg-emerald-600';
  }

  getBudgetAmount(key: keyof PillarBudgetBreakdown): number {
    return Number(this.budget()[key]) || 0;
  }

  formatCurrency(amount: number): string {
    return formatCurrencyCOP(amount);
  }
}
