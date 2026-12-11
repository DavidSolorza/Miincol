import { Component, ChangeDetectionStrategy, Input } from '@angular/core';
import type { TeamSupervisionSummary } from '../../domain/admin.types';
import { formatCurrencyCOP } from '../../../../shared/utils/formatters';

export interface StageWorkSummary {
  stage: string;
  total: number;
  completed: number;
}

@Component({
  selector: 'app-team-card-metrics',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="space-y-2.5 pt-2 border-t border-stone-100 text-left">
      <!-- Avance de Plan -->
      <div>
        <div class="flex items-center justify-between text-xs mb-1">
          <span class="text-[10px] font-black uppercase tracking-wider text-stone-500 font-['Outfit']">Avance de Plan</span>
          <span class="text-xs font-black text-stone-900 font-['Outfit']">
            {{ team.progressPercentage }}%
            <span class="text-[10px] font-semibold text-stone-400 ml-1">({{ team.completedActivities }}/{{ team.totalActivities }})</span>
          </span>
        </div>
        <div class="w-full bg-stone-100 rounded-full h-2 overflow-hidden">
          <div class="h-full rounded-full transition-all duration-500" [style.width.%]="team.progressPercentage" [style.backgroundColor]="themeColor"></div>
        </div>
      </div>

      <!-- Números Clave de Actividades -->
      <div class="grid grid-cols-4 gap-1.5 text-center">
        <div class="rounded-lg bg-stone-50 border border-stone-200/70 py-1 px-1">
          <div class="text-xs font-black text-stone-900 leading-tight">{{ team.totalActivities }}</div>
          <div class="text-[9px] font-bold text-stone-400 uppercase">Total</div>
        </div>
        <div class="rounded-lg bg-emerald-50/70 border border-emerald-200/70 py-1 px-1">
          <div class="text-xs font-black text-emerald-700 leading-tight">{{ team.completedActivities }}</div>
          <div class="text-[9px] font-bold text-emerald-600 uppercase">Listas</div>
        </div>
        <div class="rounded-lg bg-amber-50/70 border border-amber-200/70 py-1 px-1">
          <div class="text-xs font-black text-amber-700 leading-tight">{{ team.inProgressActivities }}</div>
          <div class="text-[9px] font-bold text-amber-600 uppercase">Curso</div>
        </div>
        <div class="rounded-lg bg-stone-50 border border-stone-200/70 py-1 px-1">
          <div class="text-xs font-black text-stone-600 leading-tight">{{ team.pendingActivities }}</div>
          <div class="text-[9px] font-bold text-stone-400 uppercase">Pend.</div>
        </div>
      </div>

      <!-- Barra de Presupuesto -->
      <div>
        <div class="flex items-center justify-between text-xs mb-1">
          <span class="text-[10px] font-black uppercase tracking-wider text-stone-500 font-['Outfit']">Uso Presupuesto ({{ budgetPercentage }}%)</span>
          <span class="text-[11px] font-bold font-mono text-stone-700">{{ formattedBudget }}</span>
        </div>
        <div class="w-full bg-stone-100 rounded-full h-2 overflow-hidden">
          <div class="h-full rounded-full transition-all duration-500" [class]="progressColorClass" [style.width.%]="budgetPercentage"></div>
        </div>
        <div class="flex items-center justify-between text-[9.5px] font-mono text-stone-500 pt-1">
          <span>Usado: <strong class="text-[#8B251E] font-bold">{{ formattedExecuted }}</strong></span>
          <span>Lo que queda: <strong class="text-emerald-700 font-bold">{{ formattedRemaining }}</strong></span>
        </div>
      </div>

      <!-- Lista de Etapas en Trabajo -->
      <div class="pt-1.5 border-t border-stone-100 space-y-1">
        <div class="flex items-center justify-between">
          <span class="text-[9.5px] font-black uppercase tracking-wider text-stone-400">Etapas en Trabajo ({{ workingStagesSummary.length }})</span>
        </div>
        @if (workingStagesSummary.length > 0) {
          <ul class="space-y-1 max-h-24 overflow-y-auto pr-0.5">
            @for (item of workingStagesSummary; track item.stage) {
              <li class="flex items-center justify-between text-[10.5px] px-2 py-1 rounded-lg bg-stone-50 border border-stone-200/70">
                <span class="font-bold text-stone-800 truncate">• {{ item.stage }}</span>
                <span class="font-mono text-[10px] text-stone-600 shrink-0 ml-2">{{ item.completed }}/{{ item.total }} act.</span>
              </li>
            }
          </ul>
        } @else {
          <p class="text-[10px] text-stone-400 italic">Sin etapas con actividades registradas aún.</p>
        }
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

  get workingStagesSummary(): StageWorkSummary[] {
    const map = new Map<string, StageWorkSummary>();
    for (const init of this.team.activeInitiatives || []) {
      const stage = String(init.stage || '').trim();
      if (!stage) continue;
      const prev = map.get(stage) || { stage, total: 0, completed: 0 };
      prev.total += 1;
      if (init.state === 'Completado') prev.completed += 1;
      map.set(stage, prev);
    }
    return Array.from(map.values());
  }
}
