oyeimport { Component, ChangeDetectionStrategy, input, output, computed, effect, inject } from '@angular/core';
import { ModalComponent } from '../../../shared/components/modal.component';
import type { PhasePlan } from '../../plans/domain/plan.types';
import type { MissionaryTeam } from '../../auth/domain/auth.types';
import { buildReportData } from '../application/report-data.helper';
import { MinistryReportService } from '../application/ministry-report.service';
import { PdfmakeReportService } from '../application/pdfmake/pdfmake-report.service';
import { GeneralInfoService } from '../../general-info/application/general-info.service';
import { ReportHeaderAndSummaryComponent } from './reportModal/report-header-and-summary.component';
import { ReportObjectivesTableComponent } from './reportModal/report-objectives-table.component';
import { ReportActivitiesDetailComponent } from './reportModal/report-activities-detail.component';
import { ReportMinistryPreviewComponent } from './reportModal/report-ministry-preview.component';

@Component({
  selector: 'app-report-modal',
  standalone: true,
  imports: [
    ModalComponent,
    ReportHeaderAndSummaryComponent,
    ReportObjectivesTableComponent,
    ReportActivitiesDetailComponent,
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

        <app-report-ministry-preview
          class="no-print block"
          [data]="ministryReportSvc.reportData()"
          [isLoading]="ministryReportSvc.isLoading()"
          [error]="ministryReportSvc.error()"
        />

        <div id="pdm-printable-report" class="print-card bg-white p-6 sm:p-8 rounded-2xl border border-stone-200 shadow-xs space-y-6">
          <app-report-objectives-table
            [objectivesSummary]="report().objectivesSummary"
            [totalBudget]="report().totalBudget"
          />
          <app-report-activities-detail
            [objectivesSummary]="report().objectivesSummary"
            [teamLeader]="report().teamLeader"
            [teamName]="report().teamName"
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

  readonly report = computed(() => buildReportData(this.plan()));
  readonly resolvedTeamId = computed(() => this.teamId() || (this.plan() as any)?.teamId || '');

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

