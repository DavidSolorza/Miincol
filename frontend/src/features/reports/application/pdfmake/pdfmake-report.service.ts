import { Injectable, signal, inject } from '@angular/core';
import type { MissionaryTeam } from '../../../auth/domain/auth.types';
import type { PhasePlan } from '../../../plans/domain/plan.types';
import type { TeamGeneralInfo } from '../../../general-info/domain/general-info.types';
import { ToastService } from '../../../../shared/components/toast/toast.service';
import { formatBogotaDate } from '../../../../shared/utils/bogota-time.helper';
import { getPdfMakeInstance, loadMisincolLogoDataUrl } from './pdfmake-loader.helper';
import { PDF_STYLES, PDF_COLORS } from './pdfmake-styles.helper';
import { buildPdfHeaderAndTeamSections } from './pdfmake-team-sections.helper';
import { buildPdfPillarsSection, getEffectiveActivityBudget, isValidPdfActivity } from './pdfmake-pillars-section.helper';

export interface TeamFullPdfInput {
  team: MissionaryTeam;
  allPlans: Record<string, PhasePlan>;
  info: TeamGeneralInfo;
}

@Injectable({ providedIn: 'root' })
export class PdfmakeReportService {
  private readonly toastSvc = inject(ToastService, { optional: true });
  readonly isGenerating = signal<boolean>(false);

  async openTeamFullPdf(input: TeamFullPdfInput): Promise<void> {
    await this.generate(input, 'open');
  }

  async downloadTeamFullPdf(input: TeamFullPdfInput): Promise<void> {
    await this.generate(input, 'download');
  }

  private async generate(input: TeamFullPdfInput, mode: 'open' | 'download'): Promise<void> {
    this.isGenerating.set(true);
    try {
      const [pdfMake, logoDataUrl] = await Promise.all([getPdfMakeInstance(), loadMisincolLogoDataUrl()]);
      const plans = Object.values(input.allPlans || {});
      const allActivities = plans.flatMap((p) => (p.objectives || []).flatMap((o) => o.activities || [])).filter((a) => isValidPdfActivity(a));
      const totalBudget = allActivities.reduce((sum, a) => sum + getEffectiveActivityBudget(a), 0);
      const completedActivities = allActivities.filter((a) => a.state === 'Completado').length;
      const inProgressActivities = allActivities.filter((a) => a.state === 'En Proceso').length;
      const generatedAt = formatBogotaDate(new Date());

      const docDefinition: any = {
        pageSize: 'LETTER',
        pageMargins: [36, 36, 36, 48],
        styles: PDF_STYLES,
        defaultStyle: { fontSize: 9, color: PDF_COLORS.dark },
        footer: (currentPage: number, pageCount: number) => ({
          margin: [36, 12, 36, 0],
          columns: [
            { text: `MISINCOL • ${input.team.name} • Informe Oficial PDM`, fontSize: 7.5, color: PDF_COLORS.muted },
            { text: `Página ${currentPage} de ${pageCount}`, fontSize: 7.5, color: PDF_COLORS.muted, alignment: 'right' },
          ],
        }),
        content: [
          ...buildPdfHeaderAndTeamSections({
            team: input.team,
            info: input.info,
            totalBudget,
            executedBudget: input.info.budgetBreakdown?.executedTotalBudget || 0,
            totalActivities: allActivities.length,
            completedActivities,
            inProgressActivities,
            logoDataUrl,
            generatedAt,
          }),
          ...buildPdfPillarsSection(input.allPlans),
        ],
      };

      const pdfDoc = pdfMake.createPdf(docDefinition);
      const slug = (input.team.name || input.team.id || 'equipo').toLowerCase().replace(/[^a-z0-9]+/g, '-');
      const fileName = `informe-completo-${slug}.pdf`;
      if (mode === 'open' && typeof pdfDoc.open === 'function') {
        await pdfDoc.open();
      } else if (mode === 'download' && typeof pdfDoc.download === 'function') {
        await pdfDoc.download(fileName);
      } else if (typeof pdfDoc.getBlob === 'function') {
        const blob: Blob = await pdfDoc.getBlob();
        const url = URL.createObjectURL(blob);
        if (mode === 'open') {
          window.open(url, '_blank', 'noopener,noreferrer');
        } else {
          const a = document.createElement('a');
          a.href = url;
          a.download = fileName;
          document.body.appendChild(a);
          a.click();
          a.remove();
        }
        setTimeout(() => URL.revokeObjectURL(url), 15000);
      }
    } catch (err: any) {
      this.toastSvc?.toast.error(err?.message || 'No se pudo generar el PDF con pdfmake.', 'Reporte PDF');
    } finally {
      this.isGenerating.set(false);
    }
  }
}
