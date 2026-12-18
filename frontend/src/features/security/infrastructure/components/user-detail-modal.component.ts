import { Component, ChangeDetectionStrategy, input, output, computed, signal } from '@angular/core';
import { ModalComponent } from '../../../../shared/components/modal.component';
import { AppIconComponent } from '../../../../shared/components/icon/app-icon.component';
import { USER_ROLE_OPTIONS, type SystemUser } from '../../domain/security-users.types';
import type { TeamSupervisionSummary } from '../../../admin/domain/admin.types';
import { getAllStoredAuditLogs, formatTimeHour } from '../../../audit/application/auditStorage';
import type { Activity, PhasePlan } from '../../../plans/domain/plan.types';

const NATIONAL_ROLES = new Set(['national_director', 'director_general', 'administradora']);

@Component({
  selector: 'app-user-detail-modal',
  standalone: true,
  imports: [ModalComponent, AppIconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-modal [isOpen]="!!user()" title="Detalle del Colaborador" [subtitle]="user()?.email || ''" maxWidth="2xl" (closed)="closed.emit()">
      @if (user(); as u) {
        <div class="space-y-4 text-xs font-['Outfit']">
          <div class="p-3.5 rounded-2xl bg-stone-50 border border-stone-200/80 flex flex-wrap items-start justify-between gap-3">
            <div class="grid grid-cols-1 sm:grid-cols-3 gap-3 flex-1 min-w-0">
              <div><span class="text-[10px] font-bold uppercase text-stone-400 block">Nombre</span><span class="font-bold text-stone-900">{{ u.fullName }}</span></div>
              <div><span class="text-[10px] font-bold uppercase text-stone-400 block">Correo</span><span class="font-medium text-stone-700 break-all">{{ u.email }}</span></div>
              <div><span class="text-[10px] font-bold uppercase text-stone-400 block">Teléfono / Territorio</span><span class="font-medium text-stone-700">{{ u.phone || u.territory || 'No registrado' }}</span></div>
            </div>
            <div class="flex items-center gap-1.5 shrink-0">
              @if (canResetPassword()) {
                <button type="button" (click)="passwordRequested.emit(u); closed.emit()" class="px-2.5 py-1.5 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-200 text-[11px] font-bold inline-flex items-center gap-1.5 cursor-pointer">
                  <app-icon name="key-round" className="w-3.5 h-3.5 text-amber-600" />
                  <span>Clave</span>
                </button>
              }
              <button type="button" (click)="editRequested.emit(u); closed.emit()" class="px-3 py-1.5 rounded-xl bg-stone-900 hover:bg-stone-800 text-white text-[11px] font-bold inline-flex items-center gap-1.5 cursor-pointer">
                <app-icon name="edit-3" className="w-3.5 h-3.5 text-[#E67324]" />
                <span>Editar</span>
              </button>
            </div>
          </div>

          <div class="space-y-2">
            <h4 class="font-black text-stone-800 uppercase tracking-wider text-[11px]">Roles y Credenciales de Acceso</h4>
            @for (m of userMemberships(); track (m.teamId + '-' + m.role)) {
              <div class="p-3 rounded-xl bg-white border border-stone-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div><span class="font-bold text-stone-900">{{ m.teamName }}</span><span class="ml-2 text-[10px] font-bold px-2 py-0.5 rounded-md bg-stone-100 text-stone-700 border border-stone-200">{{ m.roleLabel }}</span></div>
                @if (m.isNational) {
                  <span class="text-[10.5px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-lg">Acceso nacional (correo y clave personal)</span>
                } @else {
                  <div class="flex flex-wrap items-center gap-2 font-mono text-[11px]">
                    <span class="text-stone-400 font-sans font-bold">PIN Equipo:</span>
                    <span class="px-2 py-0.5 rounded bg-amber-50 border border-amber-200 text-amber-900 font-bold">{{ showPins() ? m.accessPin : '••••••••' }}</span>
                    <button type="button" (click)="showPins.set(!showPins())" class="text-[10px] font-sans font-bold text-[#8B251E] hover:underline cursor-pointer">{{ showPins() ? 'Ocultar' : 'Ver' }}</button>
                    <span class="text-[10px] font-sans text-stone-400">(Gestionado desde equipo)</span>
                  </div>
                }
              </div>
            }
          </div>

          <div class="space-y-2">
            <h4 class="font-black text-stone-800 uppercase tracking-wider text-[11px]">Actividades Asignadas ({{ userActivities().length }})</h4>
            @if (userActivities().length === 0) {
              <p class="text-[11px] text-stone-400 italic">No hay actividades asignadas directamente a este nombre en caché local.</p>
            } @else {
              <div class="max-h-36 overflow-y-auto space-y-1.5 pr-1">
                @for (a of userActivities(); track a.id) {
                  <div class="p-2 rounded-xl bg-stone-50 border border-stone-200/70 flex items-center justify-between gap-2">
                    <span class="font-medium text-stone-800 truncate">{{ a.description }}</span>
                    <span class="text-[10px] font-bold px-2 py-0.5 rounded bg-white border border-stone-200 shrink-0">{{ a.state }}</span>
                  </div>
                }
              </div>
            }
          </div>

          <div class="space-y-2">
            <h4 class="font-black text-stone-800 uppercase tracking-wider text-[11px]">Historial Reciente ({{ userAudit().length }})</h4>
            @if (userAudit().length === 0) {
              <p class="text-[11px] text-stone-400 italic">Sin registros de historial recientes para este usuario.</p>
            } @else {
              <div class="max-h-36 overflow-y-auto space-y-1.5 pr-1">
                @for (log of userAudit(); track log.id) {
                  <div class="p-2 rounded-xl bg-stone-50 border border-stone-200/70 flex items-center justify-between gap-2">
                    <div class="min-w-0"><span class="font-bold text-stone-800 block truncate">{{ log.title }}</span><span class="text-[10px] text-stone-500 block truncate">{{ log.detail }}</span></div>
                    <span class="text-[10px] text-stone-400 shrink-0">{{ fmtTime(log.timestamp) }}</span>
                  </div>
                }
              </div>
            }
          </div>
        </div>
      }
    </app-modal>
  `,
})
export class UserDetailModalComponent {
  readonly user = input<SystemUser | null>(null);
  readonly allUsers = input<SystemUser[]>([]);
  readonly teams = input<TeamSupervisionSummary[]>([]);
  readonly canResetPassword = input<boolean>(false);
  readonly closed = output<void>();
  readonly editRequested = output<SystemUser>();
  readonly passwordRequested = output<SystemUser>();
  readonly showPins = signal(false);
  readonly userMemberships = computed(() => {
    const u = this.user();
    if (!u) return [];
    const email = String(u.email ?? '').trim().toLowerCase();
    const matches = this.allUsers().filter((x) => String(x.email ?? '').trim().toLowerCase() === email);
    const seen = new Set<string>();
    return (matches.length > 0 ? matches : [u]).flatMap((m) => {
      const isNational = NATIONAL_ROLES.has(m.role);
      const team = !isNational ? this.teams().find((t) => t.id === m.teamId || t.slug === m.teamId) : undefined;
      const teamId = isNational ? 'national' : (team?.id || m.teamId || 'national');
      const key = `${teamId}::${m.role}`;
      if (seen.has(key)) return [];
      seen.add(key);
      const pin = team?.accessPin || (team ? `${(team.slug || team.id).replace(/^team-/, '')}2026` : 'Sin PIN local');
      const roleLabel = USER_ROLE_OPTIONS.find((r) => r.id === m.role)?.label || m.role;
      return [{ teamId, teamName: isNational ? 'Coordinación Nacional' : (team?.name || m.teamName || 'Equipo Territorial'), role: m.role, roleLabel, isNational, accessPin: pin }];
    });
  });
  readonly userActivities = computed(() => {
    const u = this.user();
    if (!u || typeof localStorage === 'undefined') return [];
    const name = String(u.fullName ?? '').toLowerCase().trim();
    const ids = new Set<string>([...this.userMemberships().map((m) => m.teamId), ...this.teams().map((t) => t.id)]);
    const acts: Activity[] = [];
    for (const tid of ids) {
      if (!tid || tid === 'national') continue;
      try {
        const raw = localStorage.getItem(`misincol_pdm_plans_${tid}`);
        if (!raw) continue;
        const plans = JSON.parse(raw) as Record<string, PhasePlan>;
        Object.values(plans).forEach((p) => (p.objectives || []).forEach((o) => (o.activities || []).forEach((a) => {
          if (String(a.responsible ?? '').toLowerCase().includes(name)) acts.push(a);
        })));
      } catch { /* ignore */ }
    }
    return acts;
  });
  readonly userAudit = computed(() => {
    const u = this.user();
    if (!u) return [];
    const name = String(u.fullName ?? '').toLowerCase(), email = String(u.email ?? '').toLowerCase();
    return getAllStoredAuditLogs().filter((l) => String(l.userName ?? '').toLowerCase().includes(name) || String(l.detail ?? '').toLowerCase().includes(email)).slice(0, 15);
  });
  fmtTime(ts: string): string { return formatTimeHour(ts); }
}
