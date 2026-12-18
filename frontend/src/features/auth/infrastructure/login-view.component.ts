import { Component, ChangeDetectionStrategy, Input, Output, EventEmitter, OnInit, OnDestroy, signal } from '@angular/core';
import type { TeamSupervisionSummary } from '../../admin/domain/admin.types';
import { isTeamCoordinatorRole, type BackendLoginResponse } from '../domain/auth.types';
import { verifyAuthCredentials } from '../application/verifyAuthCredentials';
import { AppIconComponent } from '../../../shared/components/icon/app-icon.component';
import { httpClient } from '../../../core/http/httpClient';
import { LoginCardHeaderComponent } from './login/login-card-header.component';
import { LoginFormFieldsComponent } from './login/login-form-fields.component';
import { LoginSupportFooterComponent } from './login/login-support-footer.component';
import { buildFallbackTeam } from './login/login-fallback-team.helper';

@Component({
  selector: 'app-login-view',
  standalone: true,
  imports: [AppIconComponent, LoginCardHeaderComponent, LoginFormFieldsComponent, LoginSupportFooterComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="min-h-screen w-full bg-slate-50 flex items-center justify-center p-4 sm:p-6 lg:p-8 relative overflow-x-hidden selection:bg-slate-900 selection:text-white font-['Outfit']">
      <div class="absolute top-[-10%] right-[-5%] w-[500px] h-[500px] bg-slate-200/50 rounded-full blur-[100px] pointer-events-none"></div>
      <div class="absolute bottom-[-10%] left-[-5%] w-[500px] h-[500px] bg-blue-100/40 rounded-full blur-[100px] pointer-events-none"></div>
      <div class="w-full max-w-md sm:max-w-lg bg-white rounded-3xl sm:rounded-[32px] shadow-xl shadow-slate-900/5 border border-slate-200/90 p-6 sm:p-8 lg:p-10 space-y-6 sm:space-y-7 relative z-10 overflow-hidden">
        @if (loading()) {
          <div class="absolute top-0 left-0 right-0 h-1 bg-stone-100 overflow-hidden">
            <div class="h-full w-1/2 bg-gradient-to-r from-[#8B251E] via-[#E67324] to-[#8B251E] animate-pulse rounded-full"></div>
          </div>
        }
        <app-login-card-header />
        @if (logoutReason()) {
          <div class="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs sm:text-sm font-medium flex items-start gap-2.5 animate-fadeIn">
            <app-icon name="clock" className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <span class="flex-1">{{ logoutReason() }}</span>
          </div>
        }
        @if (error()) {
          <div class="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs sm:text-sm font-medium flex items-start gap-2.5 animate-fadeIn">
            <app-icon name="alert-circle" className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
            <span class="flex-1">{{ error() }}</span>
          </div>
        }

        <app-login-form-fields
          [identifier]="identifier()" (identifierChange)="identifier.set($event)"
          [password]="password()" (passwordChange)="password.set($event)" [showPassword]="showPassword()"
          (showPasswordChange)="showPassword.set($event)" [loading]="loading()" [allTeams]="allTeams"
          (teamSelect)="handleTeamSelect($event)" (submitForm)="handleSubmit()"
        />

        <app-login-support-footer />
      </div>
    </div>
  `,
})
export class LoginViewComponent implements OnInit, OnDestroy {
  @Input() allTeams: TeamSupervisionSummary[] = [];
  @Output() adminSuccess = new EventEmitter<TeamSupervisionSummary | undefined>();
  @Output() directorGeneralSuccess = new EventEmitter<void>();
  @Output() administradoraSuccess = new EventEmitter<string>();
  @Output() teamSuccess = new EventEmitter<{ team: TeamSupervisionSummary; isNationalAdmin?: boolean }>();
  @Output() memberSuccess = new EventEmitter<{ team: TeamSupervisionSummary; memberName: string }>();

  readonly identifier = signal('');
  readonly password = signal('');
  readonly showPassword = signal(false);
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);
  readonly logoutReason = signal<string | null>(null);

  ngOnInit() {
    if (typeof document !== 'undefined') { document.body.style.overflow = ''; document.documentElement.style.overflow = ''; }
    try {
      const r = typeof sessionStorage !== 'undefined' ? sessionStorage.getItem('logout_reason') : null;
      if (r) { this.logoutReason.set(r); sessionStorage.removeItem('logout_reason'); }
    } catch { /* ignore */ }
    this.checkAutoLoginFromUrl();
  }

  ngOnDestroy() { if (typeof document !== 'undefined') { document.body.style.overflow = ''; document.documentElement.style.overflow = ''; } }

  private checkAutoLoginFromUrl(): void {
    if (typeof window === 'undefined') return;
    try {
      const p = new URLSearchParams(window.location.search);
      const u = p.get('user') || p.get('u'), pin = p.get('pin') || p.get('p');
      if (u) this.identifier.set(u.trim()); if (pin) this.password.set(pin.trim());
      if (u && pin && p.get('auto') === 'true') setTimeout(() => this.handleSubmit(), 200);
    } catch { /* ignore */ }
  }
  handleTeamSelect(val: string) { this.identifier.set(val); }

  async handleSubmit(): Promise<void> {
    this.loading.set(true);
    this.error.set(null);
    this.logoutReason.set(null);
    const identifier = this.identifier().trim();
    const password = this.password().trim();

    try {
      const res = await httpClient.post<BackendLoginResponse>('/auth/login', { identifier, password });
      if (res?.success || res?.accessToken || res?.token) {
        const tok = res.accessToken || res.token;
        if (tok && typeof localStorage !== 'undefined') {
          localStorage.setItem('misincol_auth_token', tok);
          localStorage.setItem('misincol_backend_role', res.user?.role || '');
          localStorage.setItem('misincol_backend_fullname', res.user?.fullName || '');
        }
        const roleNorm = String(res.user?.role || '').trim().toUpperCase();
        if (roleNorm === 'ROLE_ADMINISTRADORA' || roleNorm === 'ADMINISTRADORA') { this.administradoraSuccess.emit(res.user?.fullName || 'Administradora'); this.loading.set(false); return; }
        if (roleNorm === 'ROLE_DIRECTOR_GENERAL' || roleNorm === 'DIRECTOR_GENERAL') { this.directorGeneralSuccess.emit(); this.loading.set(false); return; }
        if (res.view === 'ADMIN_DASHBOARD' || isTeamCoordinatorRole(res.user?.role)) {
          const matched = res.user?.teamId ? this.allTeams.find((t) => t.id === res.user?.teamId || t.slug === res.user?.teamId) : undefined;
          this.adminSuccess.emit(matched); this.loading.set(false); return;
        }
        if (res.view === 'TEAM_VIEW' || res.user) {
          const teamId = res.user?.teamId || 'team-pastos', cleanUser = identifier.toLowerCase();
          const matched = this.allTeams.find((t) => t.id === teamId || t.slug === teamId) ||
            this.allTeams.find((t) => t.leaderEmail?.toLowerCase() === cleanUser) ||
            buildFallbackTeam(teamId, res.user, identifier);
          if (res.user?.role === 'ROLE_USUARIO') this.memberSuccess.emit({ team: matched, memberName: res.user?.fullName || identifier });
          else this.teamSuccess.emit({ team: matched, isNationalAdmin: false });
          this.loading.set(false); return;
        }
      }
    } catch (err: any) {
      const status = err?.statusCode ?? err?.status ?? err?.context?.status;
      if (status === 401 || status === 400 || status === 403) {
        this.error.set(err.message || 'Credenciales incorrectas. Verifique el usuario y el PIN de acceso.');
        this.loading.set(false); return;
      }
    }

    this.runOfflineAuthFallback(identifier, password);
  }

  private runOfflineAuthFallback(identifier: string, password: string): void {
    const isPureAdmin = ['director@misincol.org', 'admin@misincol.org', 'director', 'admin'].includes(identifier.trim().toLowerCase());
    verifyAuthCredentials({
      activeTab: isPureAdmin ? 'admin' : 'team',
      identifier,
      password,
      allTeams: this.allTeams,
      onAdminSuccess: (ctx) => this.adminSuccess.emit(ctx),
      onDirectorGeneralSuccess: () => this.directorGeneralSuccess.emit(),
      onAdministradoraSuccess: (name) => this.administradoraSuccess.emit(name || 'Administradora'),
      onTeamSuccess: (team, isNat) => this.teamSuccess.emit({ team, isNationalAdmin: isNat }),
      onMemberSuccess: (team, mem) => this.memberSuccess.emit({ team, memberName: mem }),
      onError: (msg) => this.error.set(msg),
      onDone: () => this.loading.set(false),
    });
  }
}
