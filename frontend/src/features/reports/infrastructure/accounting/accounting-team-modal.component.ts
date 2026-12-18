import { Component, ChangeDetectionStrategy, input, output, computed, signal } from '@angular/core';
import { ModalComponent } from '../../../../shared/components/modal.component';
import { AppIconComponent } from '../../../../shared/components/icon/app-icon.component';
import { formatCurrencyCOP } from '../../../../shared/utils/formatters';
import type { MissionaryTeam } from '../../../auth/domain/auth.types';
import type { TeamSupervisionSummary } from '../../../admin/domain/admin.types';
import type { PhasePlan } from '../../../plans/domain/plan.types';
import { buildAccountingTeamReport } from '../../application/accounting/accounting-report-builder.helper';
import { generateTeamAccountingPdf } from '../../application/accounting/accounting-pdf.helper';
import { exportAccountingTeamExcel } from '../../application/accounting/accounting-excel.helper';

@Component({
  selector: 'app-accounting-team-modal',
  standalone: true,
  imports: [ModalComponent, AppIconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-modal [isOpen]="isOpen()" [title]="'Informe Contable — ' + report().teamName" subtitle="Control presupuestal, conciliación de objetivos y detalle de actividades" maxWidth="4xl" (close)="closed.emit()">
      <div class="space-y-4 text-xs font-['Outfit'] text-stone-800">
        <div class="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-2xl bg-purple-50/70 border border-purple-200">
          <div>
            <p class="font-bold text-stone-900">{{ report().leader }} • {{ report().territory }}</p>
            <p class="text-[11px] text-stone-500">Corte: {{ report().issuedAt }} • Integrantes: {{ report().members.length ? report().members.join(', ') : 'No registrados en el reporte' }}</p>
          </div>
          <div class="flex items-center gap-2">
            <button type="button" [disabled]="isGenerating()" (click)="exportPdf('open')" class="px-3 py-1.5 rounded-xl border border-stone-200 bg-white hover:bg-stone-50 font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50">
              <app-icon name="eye" className="w-3.5 h-3.5 text-purple-700" /><span>Ver PDF</span>
            </button>
            <button type="button" [disabled]="isGenerating()" (click)="exportPdf('download')" class="px-3.5 py-1.5 rounded-xl bg-stone-900 hover:bg-stone-800 text-white font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50">
              <app-icon name="file-down" className="w-3.5 h-3.5 text-purple-300" /><span>Descargar PDF</span>
            </button>
            <button type="button" [disabled]="isGenerating()" (click)="exportExcel()" class="px-3.5 py-1.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50">
              <app-icon name="file-bar-chart" className="w-3.5 h-3.5 text-emerald-200" /><span>Excel (.xlsx)</span>
            </button>
          </div>
        </div>

        <div class="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          <div class="p-3 rounded-xl bg-white border border-stone-200"><span class="text-[10px] font-bold uppercase text-stone-400 block">Presupuesto Total</span><span class="text-sm font-black text-[#8B251E]">{{ fmt(report().assignedBudget) }}</span></div>
          <div class="p-3 rounded-xl bg-white border border-stone-200"><span class="text-[10px] font-bold uppercase text-stone-400 block">Distribuido Obj.</span><span class="text-sm font-black text-stone-900">{{ fmt(report().distributedObjectivesSum) }}</span></div>
          <div class="p-3 rounded-xl bg-white border border-stone-200"><span class="text-[10px] font-bold uppercase text-stone-400 block">Suma Actividades</span><span class="text-sm font-black text-stone-900">{{ fmt(report().activitiesSum) }}</span></div>
          <div class="p-3 rounded-xl bg-white border border-stone-200">
            <span class="text-[10px] font-bold uppercase text-stone-400 block">Conciliación ({{ report().reviewState }})</span>
            <span [class]="'text-sm font-black ' + (report().differenceAssignedVsActivities === 0 ? 'text-emerald-700' : 'text-rose-600')">
              {{ report().differenceAssignedVsActivities === 0 ? 'Cuadrado ($ 0)' : fmt(report().differenceAssignedVsActivities) }}
            </span>
          </div>
        </div>

        <div class="space-y-3 max-h-[420px] overflow-y-auto pr-1">
          @for (obj of report().objectives; track (obj.pillarName + '-' + obj.objectiveNumber + '-' + $index)) {
            <div class="rounded-2xl border border-stone-200 bg-white overflow-hidden">
              <div class="px-3.5 py-2.5 bg-stone-50/80 border-b border-stone-200 flex items-center justify-between gap-2">
                <div class="min-w-0">
                  <span class="text-[10px] font-bold uppercase text-stone-500 mr-1.5">{{ obj.pillarName }} •</span>
                  <span class="font-normal text-[#8B251E]">Objetivo {{ obj.objectiveNumber }}: {{ obj.title }}</span>
                </div>
                <span class="text-[11px] font-bold text-stone-800 shrink-0">Distribuido: {{ fmt(obj.distributedCost) }}</span>
              </div>
              @if (obj.activities.length === 0) {
                <p class="px-3.5 py-2.5 text-[11px] italic text-stone-400">Sin actividades válidas registradas.</p>
              } @else {
                <table class="w-full text-left border-collapse">
                  <tbody class="divide-y divide-stone-100">
                    @for (a of obj.activities; track a.itemNumber) {
                      <tr>
                        <td class="py-2 px-3 w-8 text-center text-stone-400">{{ a.itemNumber }}</td>
                        <td class="py-2 px-2 text-stone-800">{{ a.description }}</td>
                        <td class="py-2 px-3 text-right font-mono font-bold text-stone-900 whitespace-nowrap">{{ fmt(a.budgetedCost) }}</td>
                      </tr>
                    }
                  </tbody>
                </table>
              }
            </div>
          }
        </div>

        <div class="flex items-center justify-between text-[11px] text-stone-500 pt-2 border-t border-stone-200">
          <span>{{ report().validObjectivesCount }} objetivos • {{ report().validActivitiesCount }} actividades válidas @if (report().omittedItemsCount > 0) { • {{ report().omittedItemsCount }} ítem(s) omitido(s) }</span>
          <button type="button" (click)="closed.emit()" class="px-4 py-1.5 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-700 font-bold cursor-pointer">Cerrar</button>
        </div>
      </div>
    </app-modal>
  `,
})
export class AccountingTeamModalComponent {
  readonly isOpen = input.required<boolean>();
  readonly activeTeam = input.required<MissionaryTeam>();
  readonly teamSummary = input<TeamSupervisionSummary | undefined>(undefined);
  readonly allPlans = input<Record<string, PhasePlan>>({});
  readonly closed = output<void>();
  readonly isGenerating = signal(false);

  readonly report = computed(() => buildAccountingTeamReport(this.activeTeam(), this.allPlans(), this.teamSummary()));
  fmt(v: number): string { return formatCurrencyCOP(v); }

  async exportPdf(mode: 'open' | 'download'): Promise<void> {
    this.isGenerating.set(true);
    try { await generateTeamAccountingPdf(this.report(), mode); } finally { this.isGenerating.set(false); }
  }

  async exportExcel(): Promise<void> {
    this.isGenerating.set(true);
    try { await exportAccountingTeamExcel(this.report()); } finally { this.isGenerating.set(false); }
  }
}
