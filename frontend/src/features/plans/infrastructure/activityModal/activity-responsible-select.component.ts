import { Component, ChangeDetectionStrategy, input, output, inject, computed, signal } from '@angular/core';
import { GeneralInfoService } from '../../../general-info/application/general-info.service';

@Component({
  selector: 'app-activity-responsible-select',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div>
      <div class="flex items-center justify-between mb-1">
        <label class="font-bold text-stone-700 text-[11px]">Responsable</label>
        <span class="text-[9.5px] text-stone-400 font-medium">Asignar de Equipo</span>
      </div>
      <select
        (change)="onMemberSelect($event)"
        class="w-full p-2.5 rounded-xl border border-stone-200 bg-white hover:border-stone-300 focus:border-stone-400 focus:ring-2 focus:ring-stone-200/50 focus:outline-hidden transition-all text-xs text-stone-800 font-medium cursor-pointer"
      >
        <option value="" [selected]="!responsible()">-- Seleccionar integrante --</option>
        @if (leader(); as l) {
          <option [value]="l" [selected]="responsible() === l">{{ l }} (Líder Pastoral)</option>
        }
        @for (m of members(); track m.id) {
          <option [value]="m.name" [selected]="responsible() === m.name">{{ m.name }} ({{ m.role }})</option>
        }
        <option value="__custom__" [selected]="isCustom() || (!isKnownMember(responsible()) && !!responsible())">
          Otro / Escribir manualmente...
        </option>
      </select>
      @if (isCustom() || (!isKnownMember(responsible()) && !!responsible())) {
        <input
          type="text"
          [value]="responsible()"
          (input)="responsibleChanged.emit($any($event.target).value)"
          placeholder="Nombre del responsable..."
          class="w-full mt-1.5 p-2 rounded-xl border border-stone-200 bg-white text-xs focus:border-stone-400 focus:ring-2 focus:ring-stone-200/50 focus:outline-hidden"
          required
        />
      }
    </div>
  `,
})
export class ActivityResponsibleSelectComponent {
  private readonly generalInfoService = inject(GeneralInfoService);
  readonly responsible = input.required<string>();
  readonly responsibleChanged = output<string>();

  readonly isCustom = signal(false);
  readonly members = computed(() => this.generalInfoService.currentInfo().teamData.members);
  readonly leader = computed(() => this.generalInfoService.currentInfo().teamData.teamLeader);

  isKnownMember(name: string): boolean {
    if (!name) return false;
    return name === this.leader() || this.members().some((m) => m.name === name);
  }

  onMemberSelect(event: Event): void {
    const val = (event.target as HTMLSelectElement).value;
    if (val === '__custom__') { this.isCustom.set(true); }
    else { this.isCustom.set(false); this.responsibleChanged.emit(val); }
  }
}
