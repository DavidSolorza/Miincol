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
        [attr.data-invalid]="isInvalid() ? 'true' : null"
        [class]="selectClass()"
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
          [attr.data-invalid]="isInvalid() ? 'true' : null"
          [class]="inputClass()"
          required
        />
      }
    </div>
  `,
})
export class ActivityResponsibleSelectComponent {
  private readonly generalInfoService = inject(GeneralInfoService);
  readonly responsible = input.required<string>();
  readonly showErrors = input<boolean>(false);
  readonly responsibleChanged = output<string>();

  readonly isCustom = signal(false);
  readonly members = computed(() => this.generalInfoService.currentInfo().teamData.members);
  readonly leader = computed(() => this.generalInfoService.currentInfo().teamData.teamLeader);

  isInvalid(): boolean {
    return this.showErrors() && !this.responsible().trim();
  }

  selectClass(): string {
    const base = 'w-full p-2.5 rounded-xl border focus:outline-hidden transition-all text-xs text-stone-800 font-medium cursor-pointer';
    return this.isInvalid()
      ? `${base} border-rose-500 ring-2 ring-rose-500/20 bg-rose-50/40`
      : `${base} border-stone-200 bg-white hover:border-stone-300 focus:border-stone-400 focus:ring-2 focus:ring-stone-200/50`;
  }

  inputClass(): string {
    const base = 'w-full mt-1.5 p-2 rounded-xl border text-xs focus:outline-hidden';
    return this.isInvalid()
      ? `${base} border-rose-500 ring-2 ring-rose-500/20 bg-rose-50/40`
      : `${base} border-stone-200 bg-white focus:border-stone-400 focus:ring-2 focus:ring-stone-200/50`;
  }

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
