import { Component, ChangeDetectionStrategy, input, output, signal, effect, inject, computed } from '@angular/core';
import { AppIconComponent } from '../../../shared/components/icon/app-icon.component';
import type { Activity, ActivityState, Objective } from '../domain/plan.types';
import { formatDate } from '../../../shared/utils/formatters';
import { AppSessionService } from '../../../app/auth/app-session.service';
import { SecurityMatrixService } from '../../security/application/security-matrix.service';
import type { SystemRoleId } from '../../security/domain/security.types';
import { ActivityHeaderTagsComponent } from './activityItem/activity-header-tags.component';
import { ActivityBudgetQuickEditComponent } from './activityItem/activity-budget-quick-edit.component';
import { ActivityDetailsAccordionComponent } from './activityItem/activity-details-accordion.component';

@Component({
  selector: 'app-activity-item',
  standalone: true,
  imports: [AppIconComponent, ActivityHeaderTagsComponent, ActivityBudgetQuickEditComponent, ActivityDetailsAccordionComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div
      class="bg-white rounded-2xl border border-stone-200/90 border-l-[4px] border-l-[#E67324] hover:border-l-[#8B251E] hover:border-stone-300 hover:shadow-md transition-all duration-200 flex flex-col overflow-hidden group"
      [class.ring-1]="isMember() && isAssigned()"
      [class.ring-emerald-400/50]="isMember() && isAssigned()"
    >
      <div class="p-3.5 sm:p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div class="flex-1 min-w-0 space-y-2">
          <div class="flex items-center gap-2 flex-wrap">
            <app-activity-header-tags
              [state]="activity().state"
              [stage]="activity().stage"
              [frequency]="activity().frequency"
              [essentialArea]="activity().essentialArea"
              [canEditState]="canEditState()"
              (stateChanged)="onStateChange($event)"
            />
            <span class="inline-flex items-center gap-1 font-bold text-stone-700 bg-stone-50 px-2 py-0.5 rounded-lg border border-stone-200/60 text-[11px]">
              <app-icon name="user" className="w-3.5 h-3.5 text-[#8B251E]" />
              <span class="truncate max-w-[160px]">{{ activity().responsible || 'Sin responsable' }}</span>
              @if (isMember() && isAssigned()) {
                <span class="text-[9px] font-black uppercase text-emerald-800 bg-emerald-100/90 px-1 py-0.2 rounded">Tú</span>
              }
            </span>
            <span class="inline-flex items-center gap-1 text-stone-500 bg-stone-50 px-2 py-0.5 rounded-lg border border-stone-200/60 text-[10px]">
              <app-icon name="calendar" className="w-3 h-3 text-stone-400" />
              {{ fmtDate(activity().startDate) }} ➔ {{ fmtDate(activity().endDate) }}
            </span>
            <span class="inline-flex items-center text-[10px] font-black text-[#8B251E] bg-[#8B251E]/10 px-1.5 py-0.5 rounded-md border border-[#8B251E]/15">
              {{ activity().remainingWeeks }} sem. rest.
            </span>
          </div>

          <h3 class="text-xs sm:text-sm font-extrabold text-stone-900 leading-snug font-['Outfit'] tracking-tight">
            {{ activity().description }}
          </h3>
        </div>

        <div class="flex flex-wrap sm:flex-nowrap items-center justify-between lg:justify-end gap-2.5 shrink-0 pt-2 lg:pt-0 border-t lg:border-t-0 border-stone-100">
          <app-activity-budget-quick-edit
            [totalBudget]="activity().totalBudget"
            [unitBudget]="activity().unitBudget"
            [timesPerYear]="activity().timesPerYear"
            [isEditingBudget]="isEditingBudget()"
            [unitBudgetInput]="unitBudgetInput()"
            [timesPerYearInput]="timesPerYearInput()"
            [canEdit]="canEditFull()"
            (editingBudgetToggled)="isEditingBudget.set($event)"
            (unitBudgetChanged)="unitBudgetInput.set($event)"
            (timesPerYearChanged)="timesPerYearInput.set($event)"
            (budgetSaved)="handleSaveBudget()"
            (deleted)="deleted.emit(activity().id)"
            (edited)="edited.emit(activity())"
          />

          <button
            type="button"
            (click)="isExpanded.set(!isExpanded())"
            class="inline-flex items-center justify-center gap-1.5 py-1.5 px-3 rounded-xl bg-stone-50 hover:bg-stone-100 text-stone-600 hover:text-stone-900 font-bold text-[11px] transition cursor-pointer border border-stone-200/60 shadow-2xs whitespace-nowrap"
          >
            <span>{{ isExpanded() ? 'Ocultar diagnóstico' : 'Diagnóstico y metas' }}</span>
            <app-icon [name]="isExpanded() ? 'chevron-up' : 'chevron-down'" className="w-4 h-4" />
          </button>
        </div>
      </div>

      @if (isExpanded()) {
        <app-activity-details-accordion
          [activity]="activity()"
          [objective]="objective()"
          [canEdit]="canEditFull()"
          (edited)="edited.emit(activity())"
        />
      }
    </div>
  `,
})
export class ActivityItemComponent {
  private readonly sessionSvc = inject(AppSessionService);
  private readonly securitySvc = inject(SecurityMatrixService);

  readonly activity = input.required<Activity>();
  readonly objective = input<Objective | null>(null);
  readonly canEdit = input<boolean>(true);
  readonly updated = output<{ activityId: string; updatedFields: Partial<Activity> }>();
  readonly deleted = output<string>();
  readonly edited = output<Activity>();

  readonly isExpanded = signal(false);
  readonly isEditingBudget = signal(false);
  readonly unitBudgetInput = signal(0);
  readonly timesPerYearInput = signal(1);

  readonly isMember = computed(() => this.sessionSvc.session()?.role === 'member');
  readonly isViewer = computed(() => ['director_general', 'administradora'].includes(this.sessionSvc.session()?.role || ''));
  readonly systemRole = computed<SystemRoleId>(() => {
    const r = this.sessionSvc.session()?.role;
    return r === 'admin' ? 'national_director' : r === 'director_general' ? 'director_general' : r === 'administradora' ? 'administradora' : r === 'team' ? 'team_leader' : 'team_member';
  });
  readonly isAssigned = computed(() => {
    if (!this.isMember()) return true;
    const cur = (this.sessionSvc.session()?.userName || '').toLowerCase().trim();
    const resp = (this.activity().responsible || '').toLowerCase().trim();
    return !!resp && !!cur && (resp.includes(cur) || cur.includes(resp));
  });
  readonly canEditState = computed(() => !this.isViewer() && this.canEdit() && (!this.isMember() || this.isAssigned()));
  readonly canEditFull = computed(() => !this.isViewer() && this.canEdit() && !this.isMember() && this.securitySvc.hasPermission(this.systemRole(), 'pdm.activities.edit'));

  constructor() {
    effect(() => {
      const act = this.activity();
      this.unitBudgetInput.set(act.unitBudget);
      this.timesPerYearInput.set(act.timesPerYear);
    });
  }

  fmtDate(d: string): string { return formatDate(d); }

  onStateChange(state: ActivityState): void {
    if (!this.canEditState()) return;
    this.updated.emit({ activityId: this.activity().id, updatedFields: { state } });
  }

  handleSaveBudget(): void {
    if (!this.canEditFull()) return;
    this.updated.emit({
      activityId: this.activity().id,
      updatedFields: { unitBudget: Number(this.unitBudgetInput()) || 0, timesPerYear: Number(this.timesPerYearInput()) || 1 },
    });
    this.isEditingBudget.set(false);
  }
}

