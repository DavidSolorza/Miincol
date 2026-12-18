import { Component, ChangeDetectionStrategy, input, output, signal, effect, inject } from '@angular/core';
import { ModalComponent } from '../../../../shared/components/modal.component';
import { AppIconComponent } from '../../../../shared/components/icon/app-icon.component';
import { formatCurrencyCOP } from '../../../../shared/utils/formatters';
import type { TeamSupervisionSummary } from '../../../admin/domain/admin.types';
import { GeneralInfoService } from '../../../general-info/application/general-info.service';
import type { AccountingGeneralReport } from '../../application/accounting/accounting-report.types';
import { buildAccountingGeneralReport } from '../../application/accounting/accounting-report-builder.helper';
import { loadPlansByTeamForAccounting } from '../../application/accounting/accounting-plans-loader.helper';
import { generateGeneralAccountingPdf } from '../../application/accounting/accounting-pdf.helper';
import { exportAccountingGeneralExcel } from '../../application/accounting/accounting-excel.helper';

@Component({
  selector: 'app-accounting-general-modal',
  standalone: true,
  imports: [ModalComponent, AppIconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-modal [isOpen]="isOpen()" title="Informe Contable General — MISINCOL" subtitle="Consolidado nacional de presupuestos, conciliación por equipo y auditoría Excel" maxWidth="4xl" (close)="closed.emit()">
      <div class="space-y-4 text-xs font-['Outfit'] text-stone-800">
        @if (isLoading()) {
          <div class="p-8 text-center text-stone-500 font-medium">Consolidando información contable de todos los equipos...</div>
        } @else if (report(); as rep) {
          <div class="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-2xl bg-purple-50/70 border border-purple-200">
            <div>
              <p class="font-bold text-stone-900">{{ rep.periodLabel }} • Moneda: {{ rep.currency }} • Estado: {{ rep.overallStatus }}</p>
              <p class="text-[11px] text-stone-500">Corte: {{ rep.generatedAt }} • Equipos con datos: {{ rep.includedTeamsCount }} ({{ rep.emptyTeamsCount }} sin datos)</p>
            </div>
            <div class="flex flex-wrap items-center gap-2">
              <button type="button" [disabled]="isExporting()" (click)="onPdf('open')" class="px-3 py-1.5 rounded-xl border border-stone-200 bg-white hover:bg-stone-50 font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50">
                <app-icon name="eye" className="w-3.5 h-3.5 text-purple-700" /><span>Ver PDF</span>
              </button>
              <button type="button" [disabled]="isExporting()" (click)="onPdf('download')" class="px-3 py-1.5 rounded-xl bg-stone-900 hover:bg-stone-800 text-white font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50">
                <app-icon name="file-down" className="w-3.5 h-3.5 text-purple-300" /><span>Descargar PDF</span>
              </button>
              <button type="button" [disabled]="isExporting()" (click)="onExcel()" class="px-3 py-1.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50">
                <app-icon name="file-bar-chart" className="w-3.5 h-3.5 text-emerald-200" /><span>Excel (.xlsx)</span>
              </button>
            </div>
          </div>

          <div class="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            <div class="p-3 rounded-xl bg-white border border-stone-200"><span class="text-[10px] font-bold uppercase text-stone-400 block">Presupuesto Consolidado</span><span class="text-sm font-black text-[#8B251E]">{{ fmt(rep.totalConsolidatedBudget) }}</span></div>
            <div class="p-3 rounded-xl bg-white border border-stone-200"><span class="text-[10px] font-bold uppercase text-stone-400 block">Volumen Contabilizado</span><span class="text-sm font-black text-stone-900">{{ rep.totalObjectivesCount }} Obj / {{ rep.totalActivitiesCount }} Act</span></div>
            <div class="p-3 rounded-xl bg-white border border-stone-200"><span class="text-[10px] font-bold uppercase text-stone-400 block">Suma Actividades</span><span class="text-sm font-black text-stone-900">{{ fmt(rep.totalActivitiesSum) }}</span></div>
            <div class="p-3 rounded-xl bg-white border border-stone-200">
              <span class="text-[10px] font-bold uppercase text-stone-400 block">Descuadre Global</span>
              <span [class]="'text-sm font-black ' + (rep.totalDifference === 0 ? 'text-emerald-700' : 'text-rose-600')">{{ fmt(rep.totalDifference) }}</span>
            </div>
          </div>

          <div class="overflow-x-auto max-h-[340px] border border-stone-200 rounded-2xl">
            <table class="w-full text-left border-collapse min-w-[680px]">
              <thead class="sticky top-0 bg-stone-50 border-b border-stone-200 text-[10.5px] uppercase text-stone-500">
                <tr>
                  <th class="py-2 px-3">Equipo / Líder</th><th class="py-2 px-2 text-center">Obj / Act</th>
                  <th class="py-2 px-3 text-right">Asignado</th><th class="py-2 px-3 text-right">Distribuido</th>
                  <th class="py-2 px-3 text-right">Actividades</th><th class="py-2 px-3 text-right">Diferencia</th>
                  <th class="py-2 px-3 text-center">Estado</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-stone-100">
                @for (t of rep.teams; track t.teamId) {
                  <tr class="hover:bg-stone-50/70">
                    <td class="py-2 px-3"><div class="font-bold text-stone-900">{{ t.teamName }}</div><div class="text-[10px] text-stone-400">{{ t.leader }} • {{ t.territory }}</div></td>
                    <td class="py-2 px-2 text-center">{{ t.validObjectivesCount }} / {{ t.validActivitiesCount }}</td>
                    <td class="py-2 px-3 text-right font-mono">{{ fmt(t.assignedBudget) }}</td>
                    <td class="py-2 px-3 text-right font-mono">{{ fmt(t.distributedObjectivesSum) }}</td>
                    <td class="py-2 px-3 text-right font-mono font-bold">{{ fmt(t.activitiesSum) }}</td>
                    <td [class]="'py-2 px-3 text-right font-mono font-bold ' + (t.differenceAssignedVsActivities === 0 ? 'text-emerald-700' : 'text-rose-600')">{{ fmt(t.differenceAssignedVsActivities) }}</td>
                    <td class="py-2 px-3 text-center"><span class="px-2 py-0.5 rounded-md text-[10px] font-bold bg-stone-100 border border-stone-200">{{ t.reviewState }}</span></td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        }

        <div class="flex justify-end pt-2 border-t border-stone-200">
          <button type="button" (click)="closed.emit()" class="px-4 py-1.5 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-700 font-bold cursor-pointer">Cerrar</button>
        </div>
      </div>
    </app-modal>
  `,
})
export class AccountingGeneralModalComponent {
  private readonly generalInfoSvc = inject(GeneralInfoService);
  readonly isOpen = input.required<boolean>();
  readonly teams = input.required<TeamSupervisionSummary[]>();
  readonly closed = output<void>();

  readonly isLoading = signal(false);
  readonly isExporting = signal(false);
  readonly report = signal<AccountingGeneralReport | null>(null);

  constructor() {
    effect(() => {
      if (this.isOpen()) void this.refreshReport();
    });
  }

  fmt(v: number): string { return formatCurrencyCOP(v); }

  private async refreshReport(): Promise<void> {
    this.isLoading.set(true);
    try {
      const plansByTeam = await loadPlansByTeamForAccounting(this.teams());
      this.report.set(buildAccountingGeneralReport(this.teams(), plansByTeam, this.generalInfoSvc.activeGlobalYear()));
    } finally {
      this.isLoading.set(false);
    }
  }

  async onPdf(mode: 'open' | 'download'): Promise<void> {
    const rep = this.report();
    if (!rep) return;
    this.isExporting.set(true);
    try { await generateGeneralAccountingPdf(rep, mode); } finally { this.isExporting.set(false); }
  }

  async onExcel(): Promise<void> {
    const rep = this.report();
    if (!rep) return;
    this.isExporting.set(true);
    try { await exportAccountingGeneralExcel(rep); } finally { this.isExporting.set(false); }
  }
}
