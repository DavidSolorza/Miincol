// Modal de formulario para crear o editar una misión territorial y su configuración operativa
import { Component, ChangeDetectionStrategy, Input, Output, EventEmitter, OnChanges, inject, signal } from '@angular/core';
import type { TeamSupervisionSummary, CreateTeamDto } from '../domain/admin.types';
import { ModalComponent } from '../../../shared/components/modal.component';
import { ToastService } from '../../../shared/components/toast/toast.service';
import { TeamGeneralFieldsComponent } from './teamModal/team-general-fields.component';
import { TeamLeaderFieldsComponent } from './teamModal/team-leader-fields.component';
import { TeamSettingsFieldsComponent } from './teamModal/team-settings-fields.component';
import { scrollToFirstInvalidField } from '../../../shared/utils/form-validation.helper';

// Valores iniciales por defecto para el registro de una nueva misión
const DEFAULT_FORM: CreateTeamDto = {
  name: '', ethnicity: '', region: '', department: '', leader: '', leaderPhone: '',
  leaderEmail: '', members: [], membersWithAccounts: [],
  currentPhaseId: 'investigacion', totalBudget: 0, themeColor: '#8B251E',
  healthStatus: 'Optimo', slug: '', accessPin: '', criticalAlertMessage: '', criticalAlertType: 'Logística',
};

@Component({
  selector: 'app-team-modal',
  standalone: true,
  imports: [
    ModalComponent,
    TeamGeneralFieldsComponent,
    TeamLeaderFieldsComponent,
    TeamSettingsFieldsComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-modal
      [isOpen]="isOpen"
      (close)="close.emit()"
      [title]="initialData ? 'Editar Misión: ' + initialData.name : 'Registrar Nueva Misión Territorial'"
      [subtitle]="initialData ? 'Actualice la información territorial, liderazgo pastoral y configuración de acceso' : 'Complete el formulario para desplegar una nueva misión indígena en el territorio nacional'"
      maxWidth="3xl"
    >
      <form novalidate (submit)="handleSubmit($event)" class="space-y-4 px-1 py-1">
        <app-team-general-fields [formData]="formData()" [showErrors]="showErrors()" (updateChange)="handleChange($event)" />
        <app-team-leader-fields
          [formData]="formData()"
          [membersInput]="membersInput()"
          [showErrors]="showErrors()"
          (membersInputChange)="membersInput.set($event)"
          (updateChange)="handleChange($event)"
        />
        <app-team-settings-fields
          [formData]="formData()"
          [showPassword]="showPassword()"
          (showPasswordChange)="showPassword.set($event)"
          (updateChange)="handleChange($event)"
        />

        <div class="pt-4 border-t border-stone-100 flex items-center justify-end gap-2.5">
          <button
            type="button"
            (click)="close.emit()"
            class="px-4 py-2 rounded-xl text-xs font-bold text-stone-600 hover:bg-stone-100 border border-stone-200/80 transition cursor-pointer"
          >
            Cancelar
          </button>
          <button
            type="submit"
            [disabled]="saving()"
            class="px-5 py-2.5 rounded-xl text-xs font-bold bg-stone-900 hover:bg-stone-800 text-white shadow-2xs hover:shadow-xs transition active:scale-95 cursor-pointer disabled:opacity-50 font-['Outfit']"
          >
            {{ saving() ? 'Guardando...' : initialData ? 'Guardar Cambios' : 'Crear Misión' }}
          </button>
        </div>
      </form>
    </app-modal>
  `,
})
export class TeamModalComponent implements OnChanges {
  private readonly toastSvc = inject(ToastService);

  @Input() isOpen = false;
  @Input() initialData: TeamSupervisionSummary | null = null;
  @Output() close = new EventEmitter<void>();
  @Output() submitTeam = new EventEmitter<CreateTeamDto>();

  readonly formData = signal<CreateTeamDto>({ ...DEFAULT_FORM });
  readonly membersInput = signal('');
  readonly showPassword = signal(false);
  readonly saving = signal(false);
  readonly showErrors = signal(false);

  ngOnChanges() {
    this.showErrors.set(false);
    if (this.initialData) {
      const derivedEthnicity = this.initialData.ethnicity || this.initialData.name.replace(/^Misi[oó]n\s+/i, '').trim();
      const [deptCandidate, regCandidate] = (this.initialData.department || '').includes(' - ')
        ? this.initialData.department.split(/\s*-\s*/)
        : [this.initialData.department, this.initialData.region];
      const department = deptCandidate || this.initialData.department || '';
      const region = this.initialData.region || regCandidate || '';
      const totalBudget = Number(this.initialData.totalBudget ?? 0);

      this.formData.set({
        name: this.initialData.name || '',
        ethnicity: derivedEthnicity,
        region,
        department,
        leader: this.initialData.leader || '',
        leaderPhone: this.initialData.leaderPhone || '',
        leaderEmail: this.initialData.leaderEmail || '',
        members: this.initialData.members || [],
        membersWithAccounts: this.initialData.membersWithAccounts || [],
        currentPhaseId: this.initialData.currentPhaseId || 'investigacion',
        totalBudget,
        themeColor: this.initialData.themeColor || '#8B251E',
        healthStatus: this.initialData.healthStatus || 'Optimo',
        slug: this.initialData.slug || this.initialData.id || '',
        accessPin: this.initialData.accessPin || '',
        criticalAlertMessage: this.initialData.criticalAlert?.message || '',
        criticalAlertType: this.initialData.criticalAlert?.type || 'Logística',
      });
      this.membersInput.set(
        this.initialData.members?.length ? this.initialData.members.join(', ') : `${this.initialData.leader}, 2 obreros locales`
      );
    } else {
      this.formData.set({ ...DEFAULT_FORM });
      this.membersInput.set('');
    }
  }

  handleChange(updates: Partial<CreateTeamDto>) {
    this.formData.update((prev) => ({ ...prev, ...updates }));
  }

  handleSubmit(e: Event) {
    e.preventDefault();
    const f = this.formData();
    if (!f.name.trim() || !f.ethnicity.trim() || !f.region.trim() || !f.department.trim() || !f.leader.trim() || !(f.leaderEmail || '').trim()) {
      this.showErrors.set(true);
      this.toastSvc.toast.error('Completa las casillas obligatorias marcadas en rojo.');
      scrollToFirstInvalidField();
      return;
    }
    this.saving.set(true);
    try {
      this.submitTeam.emit(f);
      this.toastSvc.toast.success(this.initialData ? 'Misión actualizada correctamente' : 'Nueva misión registrada exitosamente');
      this.close.emit();
    } finally {
      this.saving.set(false);
    }
  }
}
