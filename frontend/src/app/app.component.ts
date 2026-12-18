import { Component, ChangeDetectionStrategy, computed, inject } from '@angular/core';
import { ToastContainerComponent } from '../shared/components/toast/toast-container.component';
import { AdminDashboardService } from '../features/admin/application/admin-dashboard.service';
import { AppSessionService } from './auth/app-session.service';
import { SyncCoordinatorService } from '../core/offline/application/sync-coordinator.service';
import { RealtimeSocketService } from '../core/realtime/realtime-socket.service';
import { LoginViewComponent } from '../features/auth/infrastructure/login-view.component';
import { AppWorkspaceComponent } from './ui/app-workspace.component';
import type { MissionaryTeam } from '../features/auth/domain/auth.types';
import type { TeamSupervisionSummary } from '../features/admin/domain/admin.types';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [ToastContainerComponent, LoginViewComponent, AppWorkspaceComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <a
      href="#main-content"
      class="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:px-4 focus:py-2 focus:rounded-xl focus:bg-stone-900 focus:text-white focus:text-xs focus:font-bold focus:shadow-lg"
    >
      Saltar al contenido principal
    </a>
    @if (!sessionService.session()) {
      <main id="main-content">
        <app-login-view
          [allTeams]="dashboardService.allTeams()"
          (adminSuccess)="onAdminLogin($event)"
          (directorGeneralSuccess)="onDirectorGeneralLogin()"
          (administradoraSuccess)="onAdministradoraLogin($event)"
          (teamSuccess)="onTeamLogin($event)"
          (memberSuccess)="onMemberLogin($event)"
        />
      </main>
    } @else {
      @defer (when sessionService.session()) {
        <app-workspace
          [activeTeam]="activeTeam()"
          [activeTeamSummary]="activeTeamSummary()"
          [mappedTeams]="mappedTeams()"
        />
      } @placeholder {
        <main id="main-content" class="min-h-screen bg-[#FAF7F2] flex items-center justify-center text-xs font-bold text-stone-500">
          Cargando espacio ministerial...
        </main>
      }
    }
    <app-toast-container />
  `,
})
export class AppComponent {
  readonly dashboardService = inject(AdminDashboardService);
  readonly sessionService = inject(AppSessionService);
  // Garantiza sincronización Outbox y WebSocket /ws activos para todos los roles (incluyendo LIDER y USUARIO)
  readonly syncCoordinator = inject(SyncCoordinatorService);
  readonly realtimeSocket = inject(RealtimeSocketService);

  readonly mappedTeams = computed<MissionaryTeam[]>(() =>
    this.dashboardService.allTeams().map((t) => ({
      id: t.id,
      name: t.name,
      ethnicity: t.ethnicity,
      region: t.region,
      leader: t.leader,
      members: t.members && t.members.length > 0 ? t.members : [t.leader],
      themeColor: t.themeColor,
      leaderPhone: t.leaderPhone,
    }))
  );

  readonly activeTeamSummary = computed(() => {
    const id = this.sessionService.activeTeamId();
    const teams = this.dashboardService.allTeams();
    return teams.find((t) => t.id === id || t.slug === id) || teams[0];
  });

  readonly activeTeam = computed<MissionaryTeam>(() => {
    const id = this.sessionService.activeTeamId();
    const summaryId = this.activeTeamSummary()?.id;
    const teams = this.mappedTeams();
    return (
      teams.find((t) => t.id === id || (!!summaryId && t.id === summaryId)) || {
        id: id || '',
        name: 'Cargando misión...',
        ethnicity: 'Misión',
        region: 'Colombia',
        leader: this.sessionService.session()?.userName || 'Líder',
        members: [],
        themeColor: '#8B251E',
      }
    );
  });

  onAdminLogin(teamContext?: TeamSupervisionSummary): void {
    this.sessionService.handleAdminLogin(teamContext);
    this.dashboardService.syncFromBackend();
  }

  onTeamLogin(event: { team: TeamSupervisionSummary; isNationalAdmin?: boolean }): void {
    this.sessionService.handleTeamLogin(event.team, event.isNationalAdmin);
    this.dashboardService.syncFromBackend();
  }

  onMemberLogin(event: { team: TeamSupervisionSummary; memberName: string }): void {
    this.sessionService.handleMemberLogin(event.team, event.memberName);
    this.dashboardService.syncFromBackend();
  }

  onDirectorGeneralLogin(): void { this.sessionService.handleDirectorGeneralLogin(); this.dashboardService.syncFromBackend(); }

  onAdministradoraLogin(name?: string): void { this.sessionService.handleAdministradoraLogin(name); this.dashboardService.syncFromBackend(); }
}
