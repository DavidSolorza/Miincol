/**
 * Domain types and contracts for Executive Ministerial Reports
 * Aligned with Technical Governance Contract v2026.4.0 (< 150 lines)
 */

import type { PhasePlan } from '../../plans/domain/plan.types';
import type { MissionaryTeam } from '../../auth/domain/auth.types';

// Opciones de configuración para la generación y exportación del informe ministerial
export interface ReportGenerationOptions {
  includeFinancialSummary?: boolean;
  includeDetailedActivities?: boolean;
  targetFormat?: 'html' | 'pdf' | 'print';
}

// Resumen ejecutivo consolidado con métricas operativas y financieras de una fase del PDM
export interface ReportExecutiveSummary {
  team: MissionaryTeam;
  phase: PhasePlan;
  totalActivitiesCount: number;
  completedActivitiesCount: number;
  pendingActivitiesCount: number;
  inProgressActivitiesCount: number;
  totalEstimatedBudget: number;
  completionPercentage: number;
}

export interface MinistryActivityReport {
  id: string;
  title?: string;
  description?: string;
  name?: string;
  budgetedCost?: number;
  estimatedCost?: number;
  cost?: number;
  status?: string;
  frequency?: string;
}

export interface MinistryObjectiveReport {
  id?: string;
  number?: number;
  pillarName?: string;
  title: string;
  distributedCost?: number;
  allocatedBudget?: number;
  totalBudget?: number;
  activities: MinistryActivityReport[];
}

export interface MinistryBudgetReportData {
  teamId: string;
  teamName: string;
  leaderName?: string;
  totalBudget: number;
  objectives: MinistryObjectiveReport[];
  generatedAt?: string;
}
