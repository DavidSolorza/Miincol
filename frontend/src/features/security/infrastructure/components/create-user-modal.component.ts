import { Component, ChangeDetectionStrategy, input, output, signal, inject, effect, computed } from '@angular/core';
import { ModalComponent } from '../../../../shared/components/modal.component';
import { ToastService } from '../../../../shared/components/toast/toast.service';
import type { SystemRoleId } from '../../domain/security.types';
import type { SystemUser, CreateSystemUserDto } from '../../domain/security-users.types';
import type { TeamSupervisionSummary } from '../../../admin/domain/admin.types';

const NATIONAL_ROLES = new Set<SystemRoleId>(['national_director', 'director_general', 'administradora']);

@Component({
  selector: 'app-create-user-modal',
  standalone: true,
  imports: [ModalComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-modal
      [isOpen]="isOpen()"
      [title]="userToEdit() ? 'Editar Colaborador' : 'Registrar Nueva Persona'"
      [subtitle]="userToEdit() ? 'Actualiza datos de contacto, rol y equipo asignado' : 'Asigna identidad, rol y misión territorial'"
      maxWidth="md"
      (closed)="close()"
    >
      <div class="space-y-3.5 text-xs font-['Outfit']">
        <div>
          <label class="block font-bold text-stone-700 mb-1">Nombre Completo *</label>
          <input type="text" [value]="fullName()" (input)="fullName.set($any($event.target).value)" placeholder="Ej. Samuel Mendoza" class="w-full p-2.5 rounded-xl border border-stone-200 bg-stone-50 focus:bg-white focus:outline-none focus:ring-1 focus:ring-stone-400" />
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label class="block font-bold text-stone-700 mb-1">Correo Electrónico *</label>
            <input type="email" [value]="email()" (input)="email.set($any($event.target).value)" placeholder="ejemplo@misincol.org" class="w-full p-2.5 rounded-xl border border-stone-200 bg-stone-50 focus:bg-white focus:outline-none focus:ring-1 focus:ring-stone-400" />
          </div>
          <div>
            <label class="block font-bold text-stone-700 mb-1">Teléfono</label>
            <input type="tel" [value]="phone()" (input)="phone.set($any($event.target).value)" placeholder="+57 300 000 0000" class="w-full p-2.5 rounded-xl border border-stone-200 bg-stone-50 focus:bg-white focus:outline-none focus:ring-1 focus:ring-stone-400" />
          </div>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label class="block font-bold text-stone-700 mb-1">Rol en el Sistema *</label>
            <select [value]="role()" (change)="onRoleChange($any($event.target).value)" class="w-full p-2.5 rounded-xl border border-stone-200 bg-stone-50 focus:bg-white focus:outline-none focus:ring-1 focus:ring-stone-400 font-medium">
              <option value="team_member">Usuario equipo</option>
              <option value="team_leader">Líder equipo</option>
              <option value="director_general">Director general</option>
              <option value="administradora">Administradora (Contadora)</option>
              <option value="national_director">Coordinador de equipos</option>
            </select>
          </div>
          <div>
            <label class="block font-bold text-stone-700 mb-1">Equipo / Territorio *</label>
            <select [disabled]="isNationalRole()" [value]="selectedTeamId()" (change)="selectedTeamId.set($any($event.target).value)" class="w-full p-2.5 rounded-xl border border-stone-200 bg-stone-50 focus:bg-white focus:outline-none focus:ring-1 focus:ring-stone-400 font-medium disabled:opacity-60">
              <option value="national">Coordinación Nacional</option>
              @for (t of teams(); track t.id) { <option [value]="t.id">{{ t.name }}</option> }
            </select>
          </div>
        </div>

        @if (isNationalRole()) {
          <p class="text-[11px] text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-xl px-3 py-2 font-medium">
            Rol nacional: acceso global institucional sin PIN de equipo territorial.
          </p>
        }

        <div class="pt-3 border-t border-stone-100 flex items-center justify-end gap-2">
          <button type="button" [disabled]="isSaving()" (click)="close()" class="px-3.5 py-2 rounded-xl border border-stone-200 text-stone-600 font-bold hover:bg-stone-100 transition cursor-pointer text-xs disabled:opacity-50">Cancelar</button>
          <button type="button" [disabled]="isSaving()" (click)="handleSubmit()" class="px-4 py-2 rounded-xl bg-stone-900 hover:bg-stone-800 text-white font-bold transition cursor-pointer text-xs shadow-2xs active:scale-95 disabled:opacity-50">
            {{ isSaving() ? 'Guardando...' : userToEdit() ? 'Guardar Cambios' : 'Crear Persona' }}
          </button>
        </div>
      </div>
    </app-modal>
  `,
})
export class CreateUserModalComponent {
  private readonly toastSvc = inject(ToastService);
  readonly isOpen = input.required<boolean>();
  readonly userToEdit = input<SystemUser | null>(null);
  readonly teams = input<TeamSupervisionSummary[]>([]);
  readonly isSaving = signal(false);
  readonly closed = output<void>();
  readonly saved = output<{ id?: string; data: CreateSystemUserDto }>();

  readonly fullName = signal('');
  readonly email = signal('');
  readonly phone = signal('');
  readonly role = signal<SystemRoleId>('team_member');
  readonly selectedTeamId = signal('national');
  readonly isNationalRole = computed(() => NATIONAL_ROLES.has(this.role()));

  constructor() {
    effect(() => {
      const u = this.userToEdit();
      if (u) {
        this.fullName.set(u.fullName); this.email.set(u.email); this.phone.set(u.phone || '');
        this.role.set(u.role); this.selectedTeamId.set(NATIONAL_ROLES.has(u.role) ? 'national' : (u.teamId || 'national'));
      } else {
        this.fullName.set(''); this.email.set(''); this.phone.set('');
        this.role.set('team_member'); this.selectedTeamId.set('national');
      }
    });
  }

  onRoleChange(newRole: SystemRoleId): void {
    this.role.set(newRole);
    if (NATIONAL_ROLES.has(newRole)) this.selectedTeamId.set('national');
  }

  close(): void {
    this.fullName.set(''); this.email.set(''); this.phone.set('');
    this.role.set('team_member'); this.selectedTeamId.set('national');
    this.closed.emit();
  }

  handleSubmit(): void {
    const name = this.fullName().trim(), mail = this.email().trim();
    if (!name || !mail) { this.toastSvc.toast.error('Debes completar el nombre y el correo electrónico', 'Campos Incompletos'); return; }
    const isNat = NATIONAL_ROLES.has(this.role());
    const tid = isNat ? 'national' : this.selectedTeamId();
    const teamObj = !isNat ? this.teams().find((t) => t.id === tid) : undefined;
    const teamName = isNat ? 'Coordinación Nacional' : (teamObj?.name || 'Misión Territorial');
    const territory = isNat ? 'Nacional • Colombia' : (teamObj?.department ? `${teamObj.department} • ${teamObj.region}` : teamObj?.region || '');

    this.isSaving.set(true);
    this.saved.emit({
      id: this.userToEdit()?.id,
      data: { fullName: name, email: mail, phone: this.phone().trim(), role: this.role(), teamId: tid === 'national' ? undefined : tid, teamName, territory },
    });
    this.isSaving.set(false);
    this.close();
  }
}
