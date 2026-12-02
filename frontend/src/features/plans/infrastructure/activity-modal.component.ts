import { Component, ChangeDetectionStrategy, input, output, signal, computed, effect, inject } from '@angular/core';
import { ModalComponent } from '../../../shared/components/modal.component';
import { AppIconComponent } from '../../../shared/components/icon/app-icon.component';
import { ToastService } from '../../../shared/components/toast/toast.service';
import type { Activity, EssentialArea } from '../domain/plan.types';
import { calculateWeeks, formatCurrencyCOP } from '../../../shared/utils/formatters';
import { getInitialFormValues, validateActivityForm } from './activityModal/activityModalDefaults';
import { ActivityBasicFieldsComponent } from './activityModal/activity-basic-fields.component';
import { ActivityBudgetDatesFieldsComponent } from './activityModal/activity-budget-dates-fields.component';
import { ActivityGoalsFieldsComponent } from './activityModal/activity-goals-fields.component';
import { ActivityObstaclesFieldsComponent } from './activityModal/activity-obstacles-fields.component';
import { scrollToFirstInvalidField } from '../../../shared/utils/form-validation.helper';

type ActivityFormState = ReturnType<typeof getInitialFormValues>;

@Component({
  selector: 'app-activity-modal',
  standalone: true,
  imports: [
    ModalComponent, AppIconComponent, ActivityBasicFieldsComponent,
    ActivityBudgetDatesFieldsComponent, ActivityGoalsFieldsComponent, ActivityObstaclesFieldsComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-modal
      [isOpen]="isOpen()"
      [title]="mode() === 'edit' ? 'Editar Actividad Ministerial' : 'Nueva Iniciativa / Actividad Ministerial'"
      [subtitle]="mode() === 'edit' ? 'Modifique área, presupuesto mensual y fechas' : 'Registre una acción en el Plan de Desarrollo Ministerial'"
      maxWidth="2xl"
      (closed)="closed.emit()"
    >
      <form (submit)="handleSubmit($event)" novalidate class="space-y-4 text-xs">
        <app-activity-basic-fields
          [objectiveNumber]="form().objectiveNumber" [state]="form().state" [description]="form().description"
          [responsible]="form().responsible" [frequency]="form().frequency" [timesPerYear]="form().timesPerYear"
          [unitBudget]="form().unitBudget" [stage]="form().stage" [essentialArea]="form().essentialArea"
          [showErrors]="showErrors()"
          (objectiveNumberChanged)="patchField('objectiveNumber', $event)" (stateChanged)="patchField('state', $event)"
          (stageChanged)="patchField('stage', $event)" (descriptionChanged)="patchField('description', $event)"
          (responsibleChanged)="patchField('responsible', $event)" (frequencyChanged)="patchField('frequency', $event)"
          (timesPerYearChanged)="patchField('timesPerYear', $event)" (unitBudgetChanged)="patchField('unitBudget', $event)"
        />

        <app-activity-budget-dates-fields
          [unitBudget]="form().unitBudget" [calculatedTotal]="calculatedTotal()" [startDate]="form().startDate"
          [endDate]="form().endDate" [monthlyBudget]="form().monthlyBudget || {}" [maxAllowedBudget]="maxAllowedBudget()"
          (unitBudgetChanged)="patchField('unitBudget', $event)" (monthlyBudgetChanged)="patchField('monthlyBudget', $event)"
          (startDateChanged)="patchField('startDate', $event)" (endDateChanged)="patchField('endDate', $event)"
        />

        <app-activity-goals-fields
          [currentSituation]="form().currentSituation" [shortTermGoal]="form().shortTermGoal"
          [mediumTermGoal]="form().mediumTermGoal" [longTermGoal]="form().longTermGoal"
          (currentSituationChanged)="patchField('currentSituation', $event)" (shortTermGoalChanged)="patchField('shortTermGoal', $event)"
          (mediumTermGoalChanged)="patchField('mediumTermGoal', $event)" (longTermGoalChanged)="patchField('longTermGoal', $event)"
        />

        <app-activity-obstacles-fields [obstacles]="form().obstacles" (obstaclesChanged)="patchField('obstacles', $event)" />

        <div class="sticky bottom-0 bg-white/95 backdrop-blur-xs flex items-center justify-end gap-2.5 pt-3 pb-1 border-t border-stone-200/60 z-10">
          <button type="button" (click)="closed.emit()" class="px-4 py-2 rounded-xl border border-stone-200/80 text-stone-600 hover:bg-stone-100 font-bold text-xs transition cursor-pointer">Cancelar</button>
          <button type="submit" class="px-5 py-2.5 rounded-xl bg-stone-900 hover:bg-stone-800 text-white font-bold text-xs transition flex items-center gap-2 shadow-2xs hover:shadow-xs active:scale-95 cursor-pointer font-['Outfit']">
            <app-icon [name]="mode() === 'edit' ? 'check' : 'plus-circle'" className="w-4 h-4 text-[#E67324]" />
            <span>{{ mode() === 'edit' ? 'Guardar Cambios' : 'Guardar Iniciativa' }}</span>
          </button>
        </div>
      </form>
    </app-modal>
  `,
})
export class ActivityModalComponent {
  private readonly toastService = inject(ToastService);
  readonly isOpen = input.required<boolean>();
  readonly mode = input<'create' | 'edit'>('create');
  readonly activityToEdit = input<Activity | null>(null);
  readonly defaultObjectiveNumber = input.required<1 | 2 | 3 | 4>();
  readonly currentPillarArea = input<EssentialArea>('Investigación');
  readonly defaultResponsible = input<string>('');
  readonly maxAllowedBudget = input<number | undefined>(undefined);
  readonly closed = output<void>();
  readonly saved = output<{ objectiveNumber: 1 | 2 | 3 | 4; activity: Omit<Activity, 'id' | 'objectiveNumber' | 'totalBudget'> }>();
  readonly updated = output<{ activityId: string; updatedFields: Partial<Activity> }>();
  readonly form = signal<ActivityFormState>(getInitialFormValues('create', null, 1));

  readonly calculatedTotal = computed(() => {
    const unitTotal = (Number(this.form().unitBudget) || 0) * (Number(this.form().timesPerYear) || 0);
    if (unitTotal > 0) return unitTotal;
    const mb = this.form().monthlyBudget;
    if (mb && Object.keys(mb).length > 0) {
      return Object.values(mb).reduce((a, b) => a + (Number(b) || 0), 0);
    }
    return 0;
  });

  readonly showErrors = signal(false);

  constructor() {
    effect(() => {
      if (this.isOpen()) {
        this.showErrors.set(false);
        const initial = getInitialFormValues(this.mode(), this.activityToEdit(), this.defaultObjectiveNumber(), this.currentPillarArea());
        if (this.mode() === 'create' && this.defaultResponsible()) initial.responsible = this.defaultResponsible();
        this.form.set(initial);
      }
    });
  }

  patchField<K extends keyof ActivityFormState>(key: K, value: ActivityFormState[K]): void {
    this.form.update((prev) => ({ ...prev, [key]: value }));
  }

  handleSubmit(event: Event): void {
    event.preventDefault();
    const f = this.form();
    if (!validateActivityForm(f.description, f.responsible)) {
      this.showErrors.set(true);
      this.toastService.toast.warning('Por favor complete la descripción y el responsable.', 'Campos Requeridos');
      scrollToFirstInvalidField();
      return;
    }
    if (this.maxAllowedBudget() !== undefined && this.calculatedTotal() > this.maxAllowedBudget()!) {
      this.toastService.toast.error(
        `El valor de la actividad (${formatCurrencyCOP(this.calculatedTotal())}) excede el presupuesto disponible (${formatCurrencyCOP(this.maxAllowedBudget()!)}).`,
        'Límite Presupuestal Superado'
      );
      return;
    }
    const { totalWeeks, remainingWeeks } = calculateWeeks(f.startDate, f.endDate);
    const payload = { ...f, totalWeeks, remainingWeeks };
    const editing = this.activityToEdit();
    if (this.mode() === 'edit' && editing) {
      this.updated.emit({ activityId: editing.id, updatedFields: payload });
      this.toastService.toast.success('Actividad actualizada correctamente', 'Actividad Modificada');
    } else {
      this.saved.emit({ objectiveNumber: f.objectiveNumber, activity: payload });
      this.toastService.toast.success('Nueva actividad guardada en el plan', 'Actividad Creada');
    }
    this.closed.emit();
  }
}
