import { Component, ChangeDetectionStrategy, input, output, computed, effect, inject } from '@angular/core';
import { ModalComponent } from '../../../shared/components/modal.component';
import type { PhasePlan } from '../../plans/domain/plan.types';
import type { MissionaryTeam } from '../../auth/domain/auth.types';
import { buildConsolidatedReportData, buildMinistryPreviewFromPlans } from '../application/report-data.helper';
import { MinistryReportService } from '../application/ministry-report.service';
import { PdfmakeReportService } from '../application/pdfmake/pdfmake-report.service';
import { GeneralInfoService } from '../../general-info/application/general-info.service';
import { ReportHeaderAndSummaryComponent } from './reportModal/report-header-and-summary.component';
import { ReportMinistryPreviewComponent } from './reportModal/report-ministry-preview.component';

@Component({
  selector: 'app-report-modal',
  standalone: true,
  imports: [
    ModalComponent,
    ReportHeaderAndSummaryComponent,
    ReportMinistryPreviewComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-modal
      [isOpen]="isOpen()"
      title="Informe Ejecutivo - Plan de Desarrollo Ministerial"
      subtitle="Documento consolidado de avance operativo, metas y presupuesto para acompañamiento ministerial"
      maxWidth="4xl"
      (close)="closed.emit()"
    >
      <div class="space-y-6 text-stone-800">
        <app-report-header-and-summary
          [report]="report()"
          [isDownloadingPdf]="pdfmakeSvc.isGenerating() || ministryReportSvc.isDownloading()"
          (printed)="printReport()"
          (downloadMinistryPdf)="onDownloadMinistryPdf()"
          (previewMinistryPdf)="onPreviewMinistryPdf()"
        />

        <div id="pdm-printable-report" class="print-card bg-white p-4 sm:p-6 rounded-2xl border border-stone-200 shadow-xs">
          <app-report-ministry-preview
            [data]="previewData()"
            [isLoading]="ministryReportSvc.isLoading() && !previewData().objectives.length"
            [error]="previewData().objectives.length ? null : ministryReportSvc.error()"
          />
        </div>

        <div class="no-print flex justify-end pt-3 border-t border-stone-200">
          <button
            type="button"
            (click)="closed.emit()"
            class="px-5 py-2.5 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-700 font-bold text-xs transition cursor-pointer"
          >
            Cerrar Informe
          </button>
        </div>
      </div>
    </app-modal>
  `,
})
// Modal que presenta el Informe Ejecutivo del PDM listo para impresión o exportación a PDF
export class ReportModalComponent {
  readonly ministryReportSvc = inject(MinistryReportService);
  readonly pdfmakeSvc = inject(PdfmakeReportService);
  private readonly generalInfoSvc = inject(GeneralInfoService);
  readonly isOpen = input.required<boolean>();
  readonly plan = input.required<PhasePlan>();
  readonly allPlans = input<Record<string, PhasePlan>>({});
  readonly activeTeam = input<MissionaryTeam | null>(null);
  readonly teamId = input<string>('');
  readonly closed = output<void>();

  readonly report = computed(() => buildConsolidatedReportData(this.allPlans(), this.plan()));
  readonly resolvedTeamId = computed(() => this.teamId() || (this.plan() as any)?.teamId || '');
  readonly previewData = computed(() =>
    buildMinistryPreviewFromPlans(
      this.allPlans(),
      this.resolvedTeamId(),
      this.activeTeam()?.name || this.plan().teamName,
      this.activeTeam()?.leader || this.plan().teamLeader,
      this.ministryReportSvc.reportData()
    )
  );

  constructor() {
    effect(() => {
      const tid = this.resolvedTeamId();
      if (this.isOpen() && tid) this.ministryReportSvc.loadMinistryReport(tid);
    });
  }

  private buildFullPdfInput() {
    const p = this.plan();
    const plansMap = Object.keys(this.allPlans()).length ? this.allPlans() : { [p.phaseId]: p };
    const team: MissionaryTeam = this.activeTeam() || {
      id: this.resolvedTeamId(), name: p.teamName, ethnicity: 'Misión',
      region: this.generalInfoSvc.currentInfo().teamData.territory || 'Colombia',
      leader: p.teamLeader, members: p.teamMembers || [],
    };
    return { team, allPlans: plansMap, info: this.generalInfoSvc.currentInfo() };
  }

  printReport(): void { window.print(); }
  onDownloadMinistryPdf(): void { this.pdfmakeSvc.downloadTeamFullPdf(this.buildFullPdfInput()); }
  onPreviewMinistryPdf(): void { this.pdfmakeSvc.openTeamFullPdf(this.buildFullPdfInput()); }
}

