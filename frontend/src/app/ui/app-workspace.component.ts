import { Component, ChangeDetectionStrategy, input, signal, computed, effect, inject } from '@angular/core';
import type { MissionaryTeam } from '../../features/auth/domain/auth.types';
import type { TeamSupervisionSummary } from '../../features/admin/domain/admin.types';
import type { PhaseType, EssentialArea, AreaLevel } from '../../features/plans/domain/plan.types';
import { AppSessionService } from '../auth/app-session.service';
import { PlanService } from '../../features/plans/application/plan.service';
import { AdminDashboardService } from '../../features/admin/application/admin-dashboard.service';
import { SecurityMatrixService } from '../../features/security/application/security-matrix.service';
import type { SystemRoleId } from '../../features/security/domain/security.types';
import { ToastService } from '../../shared/components/toast/toast.service';
import { PlanSidebarComponent } from '../../features/plans/infrastructure/plan-sidebar.component';
import { AppHeaderSectionComponent } from './app-header-section.component';
import { SuperAdminViewComponent } from '../../features/admin/infrastructure/super-admin-view.component';
import { PhaseViewComponent } from '../../features/plans/infrastructure/phase-view.component';
import { GeneralInfoViewComponent } from '../../features/general-info/infrastructure/general-info-view.component';
import { SecurityRolesViewComponent } from '../../features/security/infrastructure/security-roles-view.component';
import { AuditHistoryViewComponent } from '../../features/audit/infrastructure/audit-history-view.component';
import { ReportModalComponent } from '../../features/reports/infrastructure/report-modal.component';
import { AccountingTeamModalComponent } from '../../features/reports/infrastructure/accounting/accounting-team-modal.component';
import { AccountingGeneralModalComponent } from '../../features/reports/infrastructure/accounting/accounting-general-modal.component';
import { TeamNotesModalComponent } from '../../features/notes/infrastructure/team-notes-modal.component';
import { TeamSelectorComponent } from '../../features/auth/infrastructure/team-selector.component';
import { ReferenceDocumentsModalComponent } from '../../features/documents/infrastructure/reference-documents-modal.component';
import { MonthlyBudgetViewComponent } from '../../features/plans/infrastructure/monthly-budget-view.component';
import { CalendarViewComponent } from '../../features/calendar/infrastructure/calendar-view.component';
@Component({
  selector: 'app-workspace',
  standalone: true,
  imports: [PlanSidebarComponent, AppHeaderSectionComponent, SuperAdminViewComponent, PhaseViewComponent, GeneralInfoViewComponent, ReportModalComponent, AccountingTeamModalComponent, AccountingGeneralModalComponent, TeamNotesModalComponent, TeamSelectorComponent, SecurityRolesViewComponent, AuditHistoryViewComponent, ReferenceDocumentsModalComponent, MonthlyBudgetViewComponent, CalendarViewComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div
      class="min-h-screen bg-[#FAF7F2] flex font-sans text-stone-900 selection:bg-stone-900 selection:text-white"
      [class.lg:h-screen]="sessionSvc.activeView() === 'superadmin'"
      [class.lg:overflow-hidden]="sessionSvc.activeView() === 'superadmin'"
    >
      @if (shouldShowSidebar()) {
        <app-plan-sidebar
          [allPlans]="planService.allPlans()" [activePhaseId]="planService.activePhaseId()"
          [metrics]="planService.metrics()" [activeTeam]="activeTeam()" [activeView]="sessionSvc.activeView()"
          [isCollapsed]="isSidebarCollapsed()" [isOpenMobile]="isMobileSidebarOpen()" [userRole]="sessionSvc.session()!.role"
          [isAdminPreview]="sessionSvc.isAdminPreview()" [whatsappUrl]="whatsappUrl()"
          (selectPhase)="onSelectPhase($event)" (openReportModal)="isReportModalOpen.set(true)"
          (openNotesModal)="isNotesModalOpen.set(true)" (openDocsModal)="isDocsModalOpen.set(true)" (changeView)="sessionSvc.activeView.set($event)"
          (toggleCollapse)="isSidebarCollapsed.set(!isSidebarCollapsed())" (closeMobile)="isMobileSidebarOpen.set(false)"
          (logout)="sessionSvc.handleLogout()" (backToAdmin)="sessionSvc.handleBackToAdmin()"
        />
      }
      <div [class]="'flex-1 flex flex-col min-w-0 ' + (sessionSvc.activeView() === 'superadmin' ? 'h-full lg:h-screen lg:overflow-hidden' : 'min-h-screen')">
        <app-header-section
          [isAdminPreview]="sessionSvc.isAdminPreview()" [activeTeam]="activeTeam()" [whatsappUrl]="whatsappUrl()"
          [shouldShowSidebar]="shouldShowSidebar()" [isSuperAdmin]="isSuperAdmin()" [activeView]="sessionSvc.activeView()"
          [mappedTeams]="mappedTeams()" [activeTeamId]="sessionSvc.activeTeamId()" [session]="sessionSvc.session()!"
          [canManageSecurity]="canManageSecurity()" [canViewAudit]="canViewAudit()" [canManageNotes]="canManageNotes()" [canViewCalendar]="canViewCalendar()"
          (backToAdmin)="sessionSvc.handleBackToAdmin()" (openMobileSidebar)="isMobileSidebarOpen.set(true)"
          (selectTeam)="onSelectTeam($event)" (goToSuperAdmin)="onGoToSuperAdmin()" (goToSecurity)="onGoToSecurity()"
          (goToAudit)="onGoToAudit()" (goToCalendar)="sessionSvc.activeView.set('calendar')" (logout)="sessionSvc.handleLogout()" (openReportModal)="isReportModalOpen.set(true)" (openNotesModal)="isNotesModalOpen.set(true)"
        />
        <main id="main-content" [class]="'flex-1 w-full mx-auto px-4 sm:px-6 lg:px-8 ' + (sessionSvc.activeView() === 'superadmin' ? 'flex flex-col min-h-0 max-w-[1680px] py-2 sm:py-2.5' : (sessionSvc.activeView() === 'security' || sessionSvc.activeView() === 'audit' ? 'max-w-[1680px] py-2.5 sm:py-3 pb-24' : 'max-w-[1600px] py-3.5 sm:py-4 pb-16'))">
          @if (sessionSvc.activeView() === 'superadmin' && isSuperAdmin()) {
            <app-super-admin-view (inspectTeam)="onInspectTeam($event)" (openReportModal)="isReportModalOpen.set(true)" />
          } @else if (sessionSvc.activeView() === 'security' && canManageSecurity()) {
            <app-security-roles-view />
          } @else if (sessionSvc.activeView() === 'audit' && canViewAudit()) {
            <app-audit-history-view (backToDashboard)="onGoToSuperAdmin()" />
          } @else if (sessionSvc.activeView() === 'general') {
            <app-general-info-view [activeTeam]="activeTeam()" [isAdmin]="isSuperAdmin()" (assignTask)="onAssignTaskToMember($event)" />
          } @else if (sessionSvc.activeView() === 'monthly-budget') {
            <app-monthly-budget-view (backToPlans)="sessionSvc.activeView.set('plans')" />
          } @else if (sessionSvc.activeView() === 'calendar' && canViewCalendar()) {
            <app-calendar-view [teams]="mappedTeams()" [activeTeamId]="activeTeam().id" [session]="sessionSvc.session()!" [isAdminPreview]="sessionSvc.isAdminPreview()" />
          } @else {
            <app-phase-view
              [plan]="planService.plan()" [activeObjectiveNumber]="activeObjectiveNumber()" [activeTeam]="activeTeam()"
              (selectObjective)="activeObjectiveNumber.set($event)" (activityUpdated)="planService.updateActivity($event.activityId, $event.updatedFields)"
              (activityDeleted)="planService.deleteActivity($event)" (activityAdded)="planService.addActivity($event.objectiveNumber, $event.activity)"
              (objectiveUpdated)="planService.updateObjective($event.objectiveNumber, $event.updates)" (objectiveAdded)="onAddObjective($event)"
              (objectiveDeleted)="onDeleteObjective($event)" (resetToDefaults)="planService.resetToDefaults(activeTeamSummary())"
              (toggleMobileMenu)="isMobileSidebarOpen.set(true)"
            />
          }
        </main>
      </div>
      @if (sessionSvc.session()?.role === 'administradora') {
        @if (sessionSvc.activeView() === 'superadmin') { <app-accounting-general-modal [isOpen]="isReportModalOpen()" [teams]="dashboardSvc.allTeams()" (closed)="isReportModalOpen.set(false)" /> }
        @else { <app-accounting-team-modal [isOpen]="isReportModalOpen()" [activeTeam]="activeTeam()" [teamSummary]="activeTeamSummary()" [allPlans]="planService.allPlans()" (closed)="isReportModalOpen.set(false)" /> }
      } @else { <app-report-modal [isOpen]="isReportModalOpen()" [plan]="planService.plan()" [allPlans]="planService.allPlans()" [activeTeam]="activeTeam()" [teamId]="activeTeam().id" (closed)="isReportModalOpen.set(false)" /> }
      <app-team-notes-modal [isOpen]="isNotesModalOpen()" [activeTeam]="activeTeam()" (closed)="isNotesModalOpen.set(false)" />
      <app-reference-documents-modal [isOpen]="isDocsModalOpen()" (closed)="isDocsModalOpen.set(false)" />
      @if (isSuperAdmin()) { <app-team-selector [isOpen]="isTeamModalOpen()" [teams]="mappedTeams()" [activeTeamId]="activeTeam().id" (close)="isTeamModalOpen.set(false)" (selectTeam)="onModalSelectTeam($event)" /> }
    </div>
  `,
})
export class AppWorkspaceComponent {
  readonly sessionSvc = inject(AppSessionService);
  readonly planService = inject(PlanService);
  readonly dashboardSvc = inject(AdminDashboardService);
  private readonly securitySvc = inject(SecurityMatrixService);
  private readonly toastService = inject(ToastService);
  readonly activeTeam = input.required<MissionaryTeam>();
  readonly activeTeamSummary = input<TeamSupervisionSummary | undefined>(undefined);
  readonly mappedTeams = input.required<MissionaryTeam[]>();
  readonly activeObjectiveNumber = signal(1);
  readonly isReportModalOpen = signal(false);
  readonly isNotesModalOpen = signal(false);
  readonly isDocsModalOpen = signal(false);
  readonly isTeamModalOpen = signal(false);
  readonly isSidebarCollapsed = signal(false);
  readonly isMobileSidebarOpen = signal(false);

  readonly systemRole = computed<SystemRoleId>(() => {
    const r = this.sessionSvc.session()?.role;
    return r === 'admin' ? 'national_director' : r === 'director_general' ? 'director_general' : r === 'administradora' ? 'administradora' : r === 'team' ? 'team_leader' : 'team_member';
  });
  readonly isSuperAdmin = computed(() => ['admin', 'director_general', 'administradora'].includes(this.sessionSvc.session()?.role || ''));
  readonly canManageSecurity = computed(() => this.sessionSvc.session()?.role === 'admin' && this.securitySvc.hasPermission(this.systemRole(), 'security.roles.manage'));
  readonly canViewAudit = computed(() => this.isSuperAdmin() && this.securitySvc.hasPermission(this.systemRole(), 'audit.history.view'));
  readonly canManageNotes = computed(() => this.securitySvc.hasPermission(this.systemRole(), 'notes.manage'));
  readonly canViewCalendar = computed(() => this.securitySvc.hasPermission(this.systemRole(), 'calendar.view'));
  readonly shouldShowSidebar = computed(() => !this.isSuperAdmin() || (this.sessionSvc.activeView() !== 'superadmin' && this.sessionSvc.activeView() !== 'security' && this.sessionSvc.activeView() !== 'audit' && this.sessionSvc.activeView() !== 'calendar'));
  readonly whatsappUrl = computed(() => null);
  private lastLoadedTeamId = '';
  constructor() {
    effect(() => {
      const team = this.activeTeam(), summary = this.activeTeamSummary();
      if (team.id !== this.lastLoadedTeamId) {
        this.lastLoadedTeamId = team.id;
        this.planService.loadTeamPlans(team.id, summary);
        if (summary?.currentPhaseId) this.planService.switchPhase(summary.currentPhaseId);
      }
    });
  }

  onSelectPhase(phaseId: PhaseType): void { this.planService.switchPhase(phaseId); this.sessionSvc.activeView.set('plans'); this.activeObjectiveNumber.set(1); }
  onSelectTeam(teamId: string): void { this.sessionSvc.activeTeamId.set(teamId); this.activeObjectiveNumber.set(1); }
  onInspectTeam(teamId: string): void { if (!this.isSuperAdmin()) return; if (!this.securitySvc.hasPermission(this.systemRole(), 'pdm.view')) { this.toastService.toast.warning('Acceso a planes PDM restringido por la matriz de permisos.', 'Acceso Restringido'); return; } this.sessionSvc.handleInspectTeamFromAdmin(teamId, this.dashboardSvc.allTeams()); this.activeObjectiveNumber.set(1); }
  onGoToSuperAdmin(): void { if (!this.isSuperAdmin()) return; this.sessionSvc.isAdminPreview.set(false); this.sessionSvc.activeView.set('superadmin'); }
  onGoToSecurity(): void { if (!this.canManageSecurity()) return; this.sessionSvc.isAdminPreview.set(false); this.sessionSvc.activeView.set('security'); }
  onGoToAudit(): void { if (!this.canViewAudit()) return; this.sessionSvc.isAdminPreview.set(false); this.sessionSvc.activeView.set('audit'); }
  onAddObjective(newObj: { title: string; description: string; essentialArea?: EssentialArea; areaLevel?: AreaLevel; stage?: string; shortTermGoal?: string; mediumTermGoal?: string; longTermGoal?: string }): void { const num = this.planService.addObjective(newObj); if (num) this.activeObjectiveNumber.set(num); }
  onDeleteObjective(objNum: number): void { if (this.planService.deleteObjective(objNum)) { const rem = this.planService.plan().objectives; if (rem.length > 0) this.activeObjectiveNumber.set(rem[0].number); } }
  onModalSelectTeam(selectedId: string): void { this.onSelectTeam(selectedId); const chosen = this.mappedTeams().find((t) => t.id === selectedId); if (chosen) this.toastService.toast.info(`Misión seleccionada: ${chosen.name}`, 'Equipo Activo'); }
  onAssignTaskToMember(name: string): void { this.planService.pendingAssignee.set(name); this.sessionSvc.activeView.set('plans'); this.toastService.toast.info(`Asignando iniciativa para ${name}`, 'Plan Ministerial'); }
}
