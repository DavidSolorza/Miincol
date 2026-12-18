import { Injectable, signal } from '@angular/core';
import { httpClient } from '../../../core/http/httpClient';
import { ENV } from '../../../core/config/env.config';
import type { MinistryBudgetReportData } from '../domain/report.types';

@Injectable({ providedIn: 'root' })
export class MinistryReportService {
  readonly reportData = signal<MinistryBudgetReportData | null>(null);
  readonly isLoading = signal<boolean>(false);
  readonly isDownloading = signal<boolean>(false);
  readonly error = signal<string | null>(null);

  async loadMinistryReport(teamId: string): Promise<MinistryBudgetReportData | null> {
    if (!teamId) return null;
    this.isLoading.set(true);
    this.error.set(null);
    try {
      const res = await httpClient.get<any>(`/reports/ministry/${encodeURIComponent(teamId)}/data`);
      const raw = res?.ministryReport || res?.data || res;
      if (raw && (Array.isArray(raw.objectives) || typeof raw.totalBudget === 'number')) {
        const normalized: MinistryBudgetReportData = {
          teamId: raw.teamId || teamId,
          teamName: raw.teamName || 'Ministerio',
          leaderName: raw.leaderName || raw.leader,
          totalBudget: Number(raw.totalBudget ?? raw.totalMinistryBudget ?? 0),
          objectives: Array.isArray(raw.objectives) ? raw.objectives : [],
          generatedAt: raw.generatedAt,
        };
        this.reportData.set(normalized);
        return normalized;
      }
      return null;
    } catch (err: any) {
      this.error.set(err?.message || 'No se pudo cargar el reporte presupuestal del ministerio.');
      return null;
    } finally {
      this.isLoading.set(false);
    }
  }

  async downloadMinistryPdf(teamId: string, teamName?: string): Promise<boolean> {
    return this.fetchPdfAndAct(teamId, 'download', teamName);
  }

  async previewMinistryPdf(teamId: string): Promise<boolean> {
    return this.fetchPdfAndAct(teamId, 'preview');
  }

  private async fetchPdfAndAct(teamId: string, mode: 'download' | 'preview', teamName?: string): Promise<boolean> {
    if (!teamId) return false;
    this.isDownloading.set(true);
    this.error.set(null);
    try {
      const base = ENV.apiBaseUrl.replace(/\/$/, '');
      const token = typeof localStorage !== 'undefined' ? localStorage.getItem('misincol_auth_token') : null;
      const headers: Record<string, string> = { Accept: 'application/pdf' };
      if (token) headers['Authorization'] = `Bearer ${token}`;

      const res = await fetch(`${base}/reports/ministry/${encodeURIComponent(teamId)}/pdf`, { method: 'GET', headers });
      if (!res.ok) throw new Error(`Error HTTP ${res.status} al generar el PDF del ministerio.`);

      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      if (mode === 'preview') {
        window.open(url, '_blank', 'noopener,noreferrer');
      } else {
        const slug = (teamName || teamId).toLowerCase().replace(/[^a-z0-9]+/g, '-');
        const a = document.createElement('a');
        a.href = url;
        a.download = `reporte-ministerio-${slug}.pdf`;
        document.body.appendChild(a);
        a.click();
        a.remove();
      }
      setTimeout(() => URL.revokeObjectURL(url), 15000);
      return true;
    } catch (err: any) {
      this.error.set(err?.message || 'No se pudo descargar el PDF del ministerio.');
      return false;
    } finally {
      this.isDownloading.set(false);
    }
  }
}
