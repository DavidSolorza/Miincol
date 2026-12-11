import { Component, ChangeDetectionStrategy, Input, Output, EventEmitter } from '@angular/core';
import type { TeamSupervisionSummary } from '../../domain/admin.types';

@Component({
  selector: 'app-team-card-bottom-metrics',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="grid grid-cols-2 gap-2 pt-2.5 mt-1 border-t border-stone-100 text-left">
      <div class="min-w-0 cursor-help" [title]="'Porcentaje promedio ponderado de avance del equipo: ' + team.progressPercentage + '% (' + team.completedActivities + ' de ' + team.totalActivities + ' actividades listas)'">
        <div class="text-[10px] font-bold uppercase tracking-wider text-stone-400">
          Avance General
        </div>
        <div class="font-black text-stone-900 text-xs sm:text-sm font-mono truncate mt-0.5">
          {{ team.progressPercentage }}% ({{ team.completedActivities }}/{{ team.totalActivities }})
        </div>
      </div>

      <div class="min-w-0 text-right" (click)="$event.stopPropagation(); openAudit.emit()" title="Última actividad o ingreso registrado del equipo. Haz clic para ver la bitácora completa.">
        <div class="text-[10px] font-bold uppercase tracking-wider text-stone-400">
          Último Acceso
        </div>
        <div class="font-bold text-stone-800 text-xs truncate mt-0.5 hover:text-[#E67324] cursor-pointer transition">
          {{ displayTime }}
        </div>
      </div>
    </div>
  `,
})
export class TeamCardBottomMetricsComponent {
  @Input({ required: true }) team!: TeamSupervisionSummary;
  @Input() lastLoginTime?: string;
  @Output() openAudit = new EventEmitter<void>();

  get displayTime(): string {
    return this.lastLoginTime ? this.lastLoginTime.replace('Hoy, ', '') : (this.team.lastUpdate || '09:00');
  }
}
