import { Component, ChangeDetectionStrategy, input, computed } from '@angular/core';
import { AppIconComponent } from '../../../../shared/components/icon/app-icon.component';
import { formatCurrencyCOP } from '../../../../shared/utils/formatters';
import type { MinistryBudgetReportData, MinistryObjectiveReport, MinistryActivityReport } from '../../domain/report.types';

interface PillarGroup {
  pillarName: string;
  objectives: MinistryObjectiveReport[];
}

@Component({
  selector: 'app-report-ministry-preview',
  standalone: true,
  imports: [AppIconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="rounded-2xl border border-stone-200 bg-[#FAF7F2]/70 p-4 sm:p-5 space-y-4">
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-stone-200">
        <div>
          <span class="text-[10px] font-black uppercase tracking-wider text-[#8B251E]">Estructura Oficial del PDF</span>
          <h3 class="text-sm sm:text-base font-black text-stone-900 font-['Outfit']">
            Presupuesto por Ministerio: {{ data()?.teamName || 'Equipo' }}
          </h3>
        </div>
        <div class="px-3.5 py-2 rounded-xl bg-stone-900 text-white text-right">
          <span class="text-[10px] uppercase tracking-wider text-stone-300 block font-bold">Presupuesto Total del Ministerio</span>
          <span class="text-base sm:text-lg font-black text-[#E67324] font-['Outfit']">{{ formatCOP(data()?.totalBudget || 0) }}</span>
        </div>
      </div>

      @if (isLoading()) {
        <div class="py-6 text-center text-xs text-stone-500 font-medium">Cargando desglose oficial del ministerio...</div>
      } @else if (error()) {
        <div class="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 flex items-center gap-2">
          <app-icon name="alert-triangle" className="w-4 h-4 shrink-0" />
          <span>{{ error() }}</span>
        </div>
      } @else if (groupedByPillar().length) {
        <div class="space-y-4">
          @for (group of groupedByPillar(); track group.pillarName) {
            <div class="space-y-2.5">
              @if (group.pillarName) {
                <h4 class="text-xs sm:text-sm font-black text-black font-['Outfit'] tracking-tight flex items-center gap-2">
                  <span class="w-2 h-2 rounded-full bg-black shrink-0"></span>
                  <span>Pilar: {{ group.pillarName }}</span>
                </h4>
              }

              <div [class]="group.pillarName ? 'pl-4 border-l-2 border-stone-300 space-y-2.5' : 'space-y-2.5'">
                @for (obj of group.objectives; track obj.id || $index) {
                  <div class="rounded-xl border border-stone-200 bg-white overflow-hidden">
                    <div class="px-4 py-2.5 bg-stone-100/80 border-b border-stone-200 flex items-center justify-between gap-2">
                      <div class="text-xs font-normal text-[#9E3B33] font-['Outfit'] leading-snug">
                        <span class="font-medium mr-1">Objetivo {{ obj.number || ($index + 1) }}:</span>{{ obj.title }}
                      </div>
                      <span class="shrink-0 text-xs font-bold text-stone-800 bg-white px-2.5 py-1 rounded-lg border border-stone-200">
                        Costo distribuido: {{ formatCOP(getObjectiveCost(obj)) }}
                      </span>
                    </div>
                    @if (obj.activities.length) {
                      <ul class="divide-y divide-stone-100 pl-4">
                        @for (act of obj.activities; track act.id || $index) {
                          <li class="px-4 py-2 flex items-center justify-between gap-3 text-xs">
                            <span class="text-stone-700 font-medium">{{ act.title || act.name || act.description || 'Actividad' }}</span>
                            <span class="shrink-0 font-bold text-stone-800">{{ formatCOP(getActivityCost(act)) }}</span>
                          </li>
                        }
                      </ul>
                    } @else {
                      <p class="px-8 py-2 text-[11px] text-stone-400 italic">Sin actividades registradas en este objetivo.</p>
                    }
                  </div>
                }
              </div>
            </div>
          }
        </div>
      } @else {
        <p class="text-xs text-stone-500 text-center py-4">No hay objetivos presupuestados disponibles para este ministerio.</p>
      }
    </div>
  `,
})
export class ReportMinistryPreviewComponent {
  readonly data = input<MinistryBudgetReportData | null>(null);
  readonly isLoading = input<boolean>(false);
  readonly error = input<string | null>(null);

  readonly groupedByPillar = computed<PillarGroup[]>(() => {
    const objs = this.data()?.objectives || [];
    const groups: PillarGroup[] = [];
    for (const obj of objs) {
      const cleaned: MinistryObjectiveReport = {
        ...obj,
        activities: (obj.activities || []).filter((a) => !this.isTestItem(a.title || a.name || a.description || '')),
      };
      const pName = obj.pillarName || '';
      const existing = groups.find((g) => g.pillarName === pName);
      if (existing) existing.objectives.push(cleaned);
      else groups.push({ pillarName: pName, objectives: [cleaned] });
    }
    return groups;
  });

  private isTestItem(text: string): boolean {
    const clean = text.trim().toLowerCase();
    if (!clean || clean.length < 3) return true;
    if (/^(.)\1{2,}$/.test(clean)) return true;
    return /^(sdsdsd|dcsdcsd|asdf+|qwer+|test\d*)$/i.test(clean);
  }

  formatCOP(val: number): string { return formatCurrencyCOP(val); }
  getObjectiveCost(obj: MinistryObjectiveReport): number { return Number(obj.distributedCost ?? obj.allocatedBudget ?? obj.totalBudget ?? 0); }
  getActivityCost(act: MinistryActivityReport): number { return Number(act.budgetedCost ?? act.estimatedCost ?? act.cost ?? 0); }
}
