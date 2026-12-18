export type AccountingReconciliationStatus = 'CONCILIADO' | 'CON_OBSERVACIONES' | 'BORRADOR';

export interface AccountingActivityRow {
  itemNumber: number;
  description: string;
  budgetedCost: number;
  responsible: string;
  state: string;
}

export interface AccountingObjectiveBlock {
  pillarName: string;
  objectiveNumber: number;
  title: string;
  distributedCost: number;
  activitiesSum: number;
  difference: number;
  activities: AccountingActivityRow[];
}

export interface AccountingTeamReport {
  teamId: string;
  teamName: string;
  leader: string;
  territory: string;
  issuedAt: string;
  members: string[];
  assignedBudget: number;
  distributedObjectivesSum: number;
  activitiesSum: number;
  differenceAssignedVsActivities: number;
  differenceDistributedVsActivities: number;
  status: AccountingReconciliationStatus;
  reviewState: 'Borrador' | 'Con observaciones' | 'Validado';
  validObjectivesCount: number;
  validActivitiesCount: number;
  omittedItemsCount: number;
  zeroCostActivitiesCount: number;
  objectives: AccountingObjectiveBlock[];
}

export interface AccountingObservationRow {
  teamName: string;
  category: string;
  detail: string;
  difference: number;
}

export interface AccountingGeneralReport {
  title: string;
  generatedAt: string;
  periodLabel: string;
  currency: 'COP';
  includedTeamsCount: number;
  emptyTeamsCount: number;
  overallStatus: AccountingReconciliationStatus;
  totalConsolidatedBudget: number;
  totalDistributedSum: number;
  totalActivitiesSum: number;
  totalObjectivesCount: number;
  totalActivitiesCount: number;
  totalDifference: number;
  totalOmittedItems: number;
  teams: AccountingTeamReport[];
  observations: AccountingObservationRow[];
}
