import { Component, ChangeDetectionStrategy, input, output, signal, effect } from '@angular/core';
import { ModalComponent } from '../../../../shared/components/modal.component';
import { AppIconComponent } from '../../../../shared/components/icon/app-icon.component';
import type { SystemUser } from '../../domain/security-users.types';

@Component({
  selector: 'app-reset-password-modal',
  standalone: true,
  imports: [ModalComponent, AppIconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-modal
      [isOpen]="!!user()"
      title="Restablecer Contraseña"
      [subtitle]="user() ? user()!.fullName + ' • ' + user()!.email : ''"
      maxWidth="sm"
      (closed)="handleClose()"
    >
      <div class="space-y-3.5 text-xs font-['Outfit']">
        <p class="text-[11px] text-stone-600 bg-amber-50/80 border border-amber-200 rounded-xl px-3 py-2">
          Asigna una nueva contraseña de acceso (mínimo 6 caracteres). El usuario deberá iniciar sesión con esta clave.
        </p>

        <div>
          <label class="block font-bold text-stone-700 mb-1">Nueva Contraseña *</label>
          <div class="relative">
            <input
              [type]="showPassword() ? 'text' : 'password'"
              [value]="newPassword()"
              (input)="newPassword.set($any($event.target).value); errorMsg.set('')"
              placeholder="Mínimo 6 caracteres"
              class="w-full p-2.5 pr-9 rounded-xl border border-stone-200 bg-stone-50 focus:bg-white focus:outline-none focus:ring-1 focus:ring-stone-400"
            />
            <button
              type="button"
              (click)="showPassword.set(!showPassword())"
              class="absolute right-2.5 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-700 cursor-pointer"
              [title]="showPassword() ? 'Ocultar contraseña' : 'Ver contraseña'"
            >
              <app-icon [name]="showPassword() ? 'eye-off' : 'eye'" className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div>
          <label class="block font-bold text-stone-700 mb-1">Confirmar Contraseña *</label>
          <input
            [type]="showPassword() ? 'text' : 'password'"
            [value]="confirmPassword()"
            (input)="confirmPassword.set($any($event.target).value); errorMsg.set('')"
            placeholder="Repite la nueva contraseña"
            class="w-full p-2.5 rounded-xl border border-stone-200 bg-stone-50 focus:bg-white focus:outline-none focus:ring-1 focus:ring-stone-400"
          />
        </div>

        @if (errorMsg()) {
          <p class="text-[11px] font-semibold text-rose-600 bg-rose-50 border border-rose-200 rounded-xl px-3 py-2">
            {{ errorMsg() }}
          </p>
        }

        <div class="pt-3 border-t border-stone-100 flex items-center justify-end gap-2">
          <button
            type="button"
            [disabled]="isSaving()"
            (click)="handleClose()"
            class="px-3.5 py-2 rounded-xl border border-stone-200 text-stone-600 font-bold hover:bg-stone-100 transition cursor-pointer disabled:opacity-50"
          >
            Cancelar
          </button>
          <button
            type="button"
            [disabled]="isSaving()"
            (click)="handleSubmit()"
            class="px-4 py-2 rounded-xl bg-stone-900 hover:bg-stone-800 text-white font-bold transition cursor-pointer shadow-2xs active:scale-95 disabled:opacity-50"
          >
            {{ isSaving() ? 'Actualizando...' : 'Guardar Contraseña' }}
          </button>
        </div>
      </div>
    </app-modal>
  `,
})
export class ResetPasswordModalComponent {
  readonly user = input<SystemUser | null>(null);
  readonly isSaving = input<boolean>(false);
  readonly closed = output<void>();
  readonly submitted = output<{ userId: string; email: string; newPassword: string }>();

  readonly newPassword = signal('');
  readonly confirmPassword = signal('');
  readonly showPassword = signal(false);
  readonly errorMsg = signal('');

  constructor() {
    effect(() => {
      this.user();
      this.newPassword.set('');
      this.confirmPassword.set('');
      this.showPassword.set(false);
      this.errorMsg.set('');
    });
  }

  handleClose(): void {
    this.newPassword.set('');
    this.confirmPassword.set('');
    this.errorMsg.set('');
    this.closed.emit();
  }

  handleSubmit(): void {
    const u = this.user();
    if (!u) return;
    const pwd = this.newPassword();
    if (pwd.trim().length < 6) {
      this.errorMsg.set('La contraseña debe tener al menos 6 caracteres.');
      return;
    }
    if (pwd !== this.confirmPassword()) {
      this.errorMsg.set('Las contraseñas no coinciden.');
      return;
    }
    this.submitted.emit({ userId: u.id, email: u.email, newPassword: pwd });
  }
}
