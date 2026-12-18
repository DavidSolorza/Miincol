import { Component, ChangeDetectionStrategy, inject, signal, computed } from '@angular/core';
import { AppSessionService } from '../../../app/auth/app-session.service';
import { SecurityMatrixService } from '../application/security-matrix.service';
import { SecurityUsersService } from '../application/security-users.service';
import { AdminDashboardService } from '../../admin/application/admin-dashboard.service';
import { SecurityRolesHeaderComponent } from './components/security-roles-header.component';
import { SecurityMatrixTableComponent } from './components/security-matrix-table.component';
import { SecurityUsersTableComponent } from './components/security-users-table.component';
import type { CreateSystemUserDto } from '../domain/security-users.types';

@Component({
  selector: 'app-security-roles-view',
  standalone: true,
  imports: [SecurityRolesHeaderComponent, SecurityMatrixTableComponent, SecurityUsersTableComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="w-full space-y-4 max-w-full pb-20 animate-fadeIn select-none">
      <app-security-roles-header
        [activeTab]="activeTab()"
        [isSaving]="securitySvc.isSaving() || usersSvc.isSaving()"
        (tabChanged)="activeTab.set($event)"
        (saveMatrix)="securitySvc.saveMatrixToBackend()"
        (saveUsers)="usersSvc.saveUsersToBackend()"
        (resetDefaults)="securitySvc.resetToDefaults()"
      />

      @if (activeTab() === 'matrix') {
        <app-security-matrix-table
          [matrix]="securitySvc.matrix()"
          (toggle)="securitySvc.togglePermission($event.role, $event.perm)"
        />
      } @else {
        <app-security-users-table
          [users]="usersSvc.users()"
          [teams]="dashboardSvc.allTeams()"
          [isSaving]="usersSvc.isSaving()"
          [canCurrentUserResetPasswords]="canResetPasswords()"
          (roleChanged)="usersSvc.updateUserRole($event.userId, $event.newRole)"
          (userSaved)="handleUserSaved($event)"
          (userDeleted)="handleUserDeleted($event)"
          (passwordReset)="handlePasswordReset($event)"
        />
      }
    </div>
  `,
})
export class SecurityRolesViewComponent {
  readonly securitySvc = inject(SecurityMatrixService);
  readonly usersSvc = inject(SecurityUsersService);
  readonly dashboardSvc = inject(AdminDashboardService);
  private readonly sessionSvc = inject(AppSessionService);
  readonly activeTab = signal<'matrix' | 'users'>('matrix');

  readonly canResetPasswords = computed(() => {
    const s = this.sessionSvc.session();
    if (!s || s.role !== 'admin') return false;
    return !s.backendRole || ['ROLE_NACIONAL', 'ROLE_COORDINADORA_NACIONAL'].includes(s.backendRole.toUpperCase());
  });

  handleUserSaved(payload: { id?: string; data: CreateSystemUserDto }): void {
    const user = payload.id ? this.usersSvc.updateUser(payload.id, payload.data) : this.usersSvc.createUser(payload.data);
    if (user && payload.data.teamId && (payload.data.role === 'team_member' || payload.data.role === 'team_leader')) {
      const team = this.dashboardSvc.allTeams().find((t) => t.id === payload.data.teamId || t.slug === payload.data.teamId);
      if (team) {
        const members = (team.members || []).includes(user.fullName) ? (team.members || []) : [...(team.members || []), user.fullName];
        const accs = team.membersWithAccounts || [];
        const hasAcc = accs.some((a) => a.email.toLowerCase() === user.email.toLowerCase());
        const membersWithAccounts = hasAcc ? accs : [...accs, { fullName: user.fullName, email: user.email, roleInTeam: payload.data.role === 'team_leader' ? 'Líder de equipo' : 'Misionero' }];
        this.dashboardSvc.handleUpdateTeam(team.id, { members, membersWithAccounts });
      }
    }
  }

  handleUserDeleted(userId: string): void {
    this.usersSvc.deleteUser(userId);
  }

  handlePasswordReset(payload: { userId: string; email: string; newPassword: string }): void {
    void this.usersSvc.resetUserPassword(payload.userId, payload.newPassword, payload.email);
  }
}
