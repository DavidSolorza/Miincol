import { Component, ChangeDetectionStrategy, Input } from '@angular/core';
import type { TeamSupervisionSummary, PillarWorkSummary } from '../../domain/admin.types';
import { formatCurrencyCOP } from '../../../../shared/utils/formatters';

const DEFAULT_PILLARS: PillarWorkSummary[] = [
  { id: 'investigacion', label: 'Investigación y Diagnóstico', objectivesCount: 0, activitiesCount: 0 },
  { id: 'encarnacion', label: 'Encarnación y Convivencia', objectivesCount: 0, activitiesCount: 0 },
  { id: 'evangelizacion', label: 'Evangelización', objectivesCount: 0, activitiesCount: 0 },
  { id: 'entrenamiento', label: 'Entrenamiento Ministerial', objectivesCount: 0, activitiesCount: 0 },
];

@Component({
  selector: 'app-team-card-metrics',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="space-y-2.5 pt-2 border-t border-stone-100 text-left">
      <!-- Resumen Numérico de Actividades -->
      <div class="grid grid-cols-4 gap-1.5 text-center">
        <div class="rounded-xl bg-stone-50 border border-stone-200/70 py-1.5 px-1 cursor-help" [title]="'Total de actividades registradas en los planes de este equipo: ' + team.totalActivities">
          <div class="text-xs font-black text-stone-900 leading-tight">{{ team.totalActivities }}</div>
          <div class="text-[9px] font-bold text-stone-400 uppercase">Total</div>
        </div>
        <div class="rounded-xl bg-emerald-50/70 border border-emerald-200/70 py-1.5 px-1 cursor-help" [title]="'Actividades completadas al 100% (Terminado): ' + team.completedActivities + ' de ' + team.totalActivities">
          <div class="text-xs font-black text-emerald-700 leading-tight">{{ team.completedActivities }}</div>
          <div class="text-[9px] font-bold text-emerald-600 uppercase">Listas</div>
        </div>
        <div class="rounded-xl bg-amber-50/70 border border-amber-200/70 py-1.5 px-1 cursor-help" [title]="'Actividades en desarrollo (Iniciado 25%, En Proceso 50% o Consolidado 75%): ' + team.inProgressActivities">
          <div class="text-xs font-black text-amber-700 leading-tight">{{ team.inProgressActivities }}</div>
          <div class="text-[9px] font-bold text-amber-600 uppercase">Curso</div>
        </div>
        <div class="rounded-xl bg-stone-50 border border-stone-200/70 py-1.5 px-1 cursor-help" [title]="'Actividades pendientes por iniciar (0%): ' + team.pendingActivities">
          <div class="text-xs font-black text-stone-600 leading-tight">{{ team.pendingActivities }}</div>
          <div class="text-[9px] font-bold text-stone-400 uppercase">Pend.</div>
        </div>
      </div>

      <!-- Resumen Numérico de Presupuesto (sin barras) -->
      <div class="grid grid-cols-3 gap-1.5">
        <div class="rounded-xl bg-stone-50 border border-stone-200/70 px-2 py-1.5 min-w-0 cursor-help" [title]="'Presupuesto anual asignado al equipo: ' + formattedBudget">
          <div class="text-[9px] font-bold text-stone-400 uppercase">Asignado</div>
          <div class="text-[11px] font-black font-mono text-stone-900 truncate">{{ formattedBudget }}</div>
        </div>
        <div class="rounded-xl bg-rose-50/60 border border-rose-200/70 px-2 py-1.5 min-w-0 cursor-help" [title]="'Presupuesto ejecutado / usado hasta la fecha: ' + formattedExecuted">
          <div class="text-[9px] font-bold text-[#8B251E] uppercase">Usado</div>
          <div class="text-[11px] font-black font-mono text-[#8B251E] truncate">{{ formattedExecuted }}</div>
        </div>
        <div class="rounded-xl bg-emerald-50/60 border border-emerald-200/70 px-2 py-1.5 min-w-0 cursor-help" [title]="'Saldo disponible (Asignado − Usado): ' + formattedRemaining">
          <div class="text-[9px] font-bold text-emerald-700 uppercase">Disponible</div>
          <div class="text-[11px] font-black font-mono text-emerald-700 truncate">{{ formattedRemaining }}</div>
        </div>
      </div>

      <!-- Los 4 Pilares Base en Trabajo -->
      <div class="pt-1 border-t border-stone-100 space-y-1">
        <span class="text-[9.5px] font-black uppercase tracking-wider text-stone-400 block" title="Cantidad de pilares base que tienen al menos un objetivo o actividad registrada">
          Pilares en Trabajo ({{ activePillarsCount }}/4)
        </span>
        <ul class="space-y-1">
          @for (p of pillarsList; track p.id) {
            @let isActive = p.objectivesCount > 0 || p.activitiesCount > 0;
            <li [class]="'flex items-center justify-between text-[10.5px] px-2.5 py-1 rounded-lg border cursor-help ' + (isActive ? 'bg-amber-50/60 border-amber-200/80 text-stone-900' : 'bg-stone-50/60 border-stone-200/60 text-stone-400')" [title]="'Pilar ' + p.label + ': ' + p.objectivesCount + ' objetivos creados y ' + p.activitiesCount + ' actividades registradas'">
              <span class="font-bold truncate flex items-center gap-1.5">
                <span [class]="'w-1.5 h-1.5 rounded-full shrink-0 ' + (isActive ? 'bg-emerald-500' : 'bg-stone-300')"></span>
                <span class="truncate">{{ p.label }}</span>
              </span>
              <span class="font-mono text-[10px] font-bold shrink-0 ml-2">{{ p.objectivesCount }} obj · {{ p.activitiesCount }} act</span>
            </li>
          }
        </ul>
      </div>
    </div>
  `,
})
export class TeamCardMetricsComponent {
  @Input({ required: true }) team!: TeamSupervisionSummary;
  @Input() themeColor = '#8B251E';

  get budgetPercentage(): number {
    if (!this.team.totalBudget || this.team.totalBudget <= 0) return 0;
    return Math.min(100, Math.round(((this.team.executedBudget || 0) / this.team.totalBudget) * 100));
  }
  get remainingBudget(): number { return Math.max(0, (this.team.totalBudget || 0) - (this.team.executedBudget || 0)); }
  get formattedBudget(): string { return formatCurrencyCOP(this.team.totalBudget || 0); }
  get formattedExecuted(): string { return formatCurrencyCOP(this.team.executedBudget || 0); }
  get formattedRemaining(): string { return formatCurrencyCOP(this.remainingBudget); }
  get progressColorClass(): string { return this.budgetPercentage >= 100 ? 'bg-[#8B251E]' : this.budgetPercentage > 80 ? 'bg-amber-500' : 'bg-emerald-600'; }

  get activeStages(): string[] {
    const fromActs = (this.team.activeInitiatives || []).map((i) => i.stage).filter((s): s is string => !!s);
    return Array.from(new Set(fromActs.length > 0 ? fromActs : ['Contacto', 'Comunicar'])).slice(0, 3);
  }

  get pillarsList(): PillarWorkSummary[] {
    if (this.team.pillarSummary && this.team.pillarSummary.length > 0) return this.team.pillarSummary;
    return DEFAULT_PILLARS.map((p) => ({
      ...p,
      activitiesCount: (this.team.activeInitiatives || []).filter((i) => i.pillarId === p.id).length,
    }));
  }

  get activePillarsCount(): number {
    return this.pillarsList.filter((p) => p.objectivesCount > 0 || p.activitiesCount > 0).length;
  }
}
