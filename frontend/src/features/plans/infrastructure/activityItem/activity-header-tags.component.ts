import { Component, ChangeDetectionStrategy, input, output } from '@angular/core';
import { AppIconComponent } from '../../../../shared/components/icon/app-icon.component';
import type { ActivityState, EssentialArea } from '../../domain/plan.types';

const STATE_STYLES: Record<ActivityState, string> = {
  Pendiente: 'bg-amber-50/90 text-amber-900 border-amber-200/80 shadow-2xs',
  Iniciado: 'bg-sky-50/90 text-sky-900 border-sky-200/80 shadow-2xs',
  'En Proceso': 'bg-orange-50/90 text-orange-900 border-orange-200/80 shadow-2xs',
  Consolidado: 'bg-indigo-50/90 text-indigo-900 border-indigo-200/80 shadow-2xs',
  Terminado: 'bg-emerald-50/90 text-emerald-900 border-emerald-200/80 shadow-2xs',
  Completado: 'bg-emerald-50/90 text-emerald-900 border-emerald-200/80 shadow-2xs',
};

@Component({
  selector: 'app-activity-header-tags',
  standalone: true,
  imports: [AppIconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="flex items-center gap-2 flex-wrap">
      @if (essentialArea()) {
        <span class="inline-flex items-center text-[10.5px] font-bold text-amber-900 bg-amber-100/80 px-2 py-0.5 rounded-lg border border-amber-200/60 font-['Outfit']" title="Pilar">
          {{ essentialArea() }}
        </span>
      }

      @if (stage()) {
        <span class="inline-flex items-center gap-1 text-[10.5px] font-bold text-stone-800 bg-stone-100/90 px-2 py-0.5 rounded-lg border border-stone-200/80 font-['Outfit']" title="Etapa">
          <app-icon name="compass" className="w-3 h-3 text-[#E67324]" />
          {{ stage() }}
        </span>
      }

      @if (canEditState()) {
        <div class="relative inline-flex items-center">
          <app-icon
            [name]="stateIcon(state())"
            className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
          />
          <select
            [value]="state()"
            (change)="onSelectState($event)"
            class="text-[11px] font-bold py-1 pl-7 pr-6 rounded-xl border transition cursor-pointer appearance-none font-['Outfit']"
            [class]="getStyle(state())"
            title="Cambiar condición / estado de mi actividad"
          >
            <option value="Pendiente">Pendiente (0%)</option>
            <option value="Iniciado">Iniciado (25%)</option>
            <option value="En Proceso">En Proceso (50%)</option>
            <option value="Consolidado">Consolidado (75%)</option>
            <option value="Terminado">Terminado (100%)</option>
          </select>
          <app-icon name="chevron-down" className="w-4 h-4 text-stone-400 absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none" />
        </div>
      } @else {
        <span
          class="inline-flex items-center gap-1.5 text-[11px] font-bold py-1 px-2.5 rounded-xl border font-['Outfit'] select-none opacity-90"
          [class]="getStyle(state())"
          title="Solo lectura: actividad asignada a otro colaborador"
        >
          <app-icon name="lock" className="w-3.5 h-3.5 text-stone-400" />
          <app-icon [name]="stateIcon(state())" className="w-3.5 h-3.5" />
          {{ stateLabel(state()) }}
        </span>
      }

      <span class="text-[11px] font-semibold text-stone-400">• {{ frequency() }}</span>
    </div>
  `,
})
export class ActivityHeaderTagsComponent {
  readonly state = input.required<ActivityState>();
  readonly stage = input<string | undefined>(undefined);
  readonly frequency = input.required<string>();
  readonly essentialArea = input<EssentialArea | undefined>();
  readonly canEditState = input<boolean>(true);
  readonly stateChanged = output<ActivityState>();

  getStyle(state: ActivityState): string {
    return STATE_STYLES[state] || STATE_STYLES.Pendiente;
  }

  stateIcon(state: ActivityState): 'clock' | 'trending-up' | 'activity' | 'check-square' | 'check-circle-2' {
    switch (state) {
      case 'Pendiente': return 'clock';
      case 'Iniciado': return 'trending-up';
      case 'En Proceso': return 'activity';
      case 'Consolidado': return 'check-square';
      case 'Terminado':
      case 'Completado': return 'check-circle-2';
      default: return 'clock';
    }
  }

  stateLabel(state: ActivityState): string {
    switch (state) {
      case 'Pendiente': return 'Pendiente (0%)';
      case 'Iniciado': return 'Iniciado (25%)';
      case 'En Proceso': return 'En Proceso (50%)';
      case 'Consolidado': return 'Consolidado (75%)';
      case 'Terminado':
      case 'Completado': return 'Terminado (100%)';
      default: return state;
    }
  }

  onSelectState(event: Event): void {
    this.stateChanged.emit((event.target as HTMLSelectElement).value as ActivityState);
  }
}
