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
    <div class="space-y-3 pt-2.5 border-t border-stone-100 text-left">
      <!-- Objetivos y Actividades (barra unificada minimalista) -->
      <div class="space-y-1">
        <div class="flex items-center justify-between">
          <span class="text-[9.5px] font-black uppercase tracking-wider text-stone-400">Objetivos y Actividades</span>
          <span class="text-[9.5px] font-bold text-stone-500 font-mono">{{ totalObjectives }} obj · {{ team.totalActivities }} act</span>
        </div>
        <div class="grid grid-cols-5 divide-x divide-stone-200/70 rounded-2xl bg-[#FAF7F2]/80 border border-stone-200/60 py-2 text-center">
          <div class="px-1 cursor-help" [title]="'Objetivos estratégicos creados en los pilares del equipo: ' + totalObjectives">
            <div class="text-sm font-black text-[#8B251E] leading-none">{{ totalObjectives }}</div>
            <div class="text-[8.5px] font-bold text-[#8B251E]/80 uppercase mt-1 tracking-wider">Obj.</div>
          </div>
          <div class="px-1 cursor-help" [title]="'Total de actividades registradas: ' + team.totalActivities">
            <div class="text-sm font-black text-stone-900 leading-none">{{ team.totalActivities }}</div>
            <div class="text-[8.5px] font-bold text-stone-400 uppercase mt-1 tracking-wider">Act.</div>
          </div>
          <div class="px-1 cursor-help" [title]="'Actividades completadas al 100% (Terminado): ' + team.completedActivities + ' de ' + team.totalActivities">
            <div class="text-sm font-black text-emerald-700 leading-none">{{ team.completedActivities }}</div>
            <div class="text-[8.5px] font-bold text-emerald-600/80 uppercase mt-1 tracking-wider">Listas</div>
          </div>
          <div class="px-1 cursor-help" [title]="'Actividades en desarrollo (Iniciado, En Proceso o Consolidado): ' + team.inProgressActivities">
            <div class="text-sm font-black text-[#E67324] leading-none">{{ team.inProgressActivities }}</div>
            <div class="text-[8.5px] font-bold text-[#E67324]/80 uppercase mt-1 tracking-wider">Curso</div>
          </div>
          <div class="px-1 cursor-help" [title]="'Actividades pendientes por iniciar (0%): ' + team.pendingActivities">
            <div class="text-sm font-black text-stone-500 leading-none">{{ team.pendingActivities }}</div>
            <div class="text-[8.5px] font-bold text-stone-400 uppercase mt-1 tracking-wider">Pend.</div>
          </div>
        </div>
      </div>

      <!-- Presupuesto (tira unificada minimalista) -->
      <div class="space-y-1">
        <span class="text-[9.5px] font-black uppercase tracking-wider text-stone-400 block">Presupuesto del Plan</span>
        <div class="grid grid-cols-3 divide-x divide-stone-200/70 rounded-2xl bg-stone-50/70 border border-stone-200/60 py-2">
          <div class="px-2.5 min-w-0 cursor-help" [title]="'Presupuesto anual asignado (suma de actividades): ' + formattedBudget">
            <div class="text-[9px] font-bold text-stone-400 uppercase tracking-wider">Asignado</div>
            <div class="text-[11px] font-black font-mono text-stone-900 truncate mt-0.5">{{ formattedBudget }}</div>
          </div>
          <div class="px-2.5 min-w-0 cursor-help" [title]="'Presupuesto usado / ejecutado: ' + formattedExecuted">
            <div class="text-[9px] font-bold text-[#8B251E]/80 uppercase tracking-wider">Usado</div>
            <div class="text-[11px] font-black font-mono text-[#8B251E] truncate mt-0.5">{{ formattedExecuted }}</div>
          </div>
          <div class="px-2.5 min-w-0 cursor-help" [title]="'Saldo disponible (Asignado − Usado): ' + formattedRemaining">
            <div class="text-[9px] font-bold text-emerald-700/80 uppercase tracking-wider">Disponible</div>
            <div class="text-[11px] font-black font-mono text-emerald-700 truncate mt-0.5">{{ formattedRemaining }}</div>
          </div>
        </div>
      </div>

      <!-- Los 4 Pilares Base en Trabajo (lista minimalista) -->
      <div class="space-y-1">
        <span class="text-[9.5px] font-black uppercase tracking-wider text-stone-400 block" title="Pilares base con al menos un objetivo o actividad registrada">
          Pilares en Trabajo ({{ activePillarsCount }}/4)
        </span>
        <ul class="divide-y divide-stone-100 rounded-xl border border-stone-200/60 bg-white overflow-hidden">
          @for (p of pillarsList; track p.id) {
            @let isActive = p.objectivesCount > 0 || p.activitiesCount > 0;
            <li [class]="'flex items-center justify-between text-[10.5px] px-2.5 py-1.5 cursor-help ' + (isActive ? 'text-stone-900 bg-[#FAF7F2]/40' : 'text-stone-400')" [title]="'Pilar ' + p.label + ': ' + p.objectivesCount + ' objetivos y ' + p.activitiesCount + ' actividades'">
              <span class="font-semibold truncate flex items-center gap-2">
                <span [class]="'w-1.5 h-1.5 rounded-full shrink-0 ' + (isActive ? 'bg-[#E67324]' : 'bg-stone-300')"></span>
                <span class="truncate">{{ p.label }}</span>
              </span>
              <span [class]="'font-mono text-[10px] shrink-0 ml-2 ' + (isActive ? 'font-bold text-[#8B251E]' : 'text-stone-400')">{{ p.objectivesCount }} obj · {{ p.activitiesCount }} act</span>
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

  get totalObjectives(): number {
    return this.pillarsList.reduce((sum, p) => sum + (p.objectivesCount || 0), 0);
  }
}
