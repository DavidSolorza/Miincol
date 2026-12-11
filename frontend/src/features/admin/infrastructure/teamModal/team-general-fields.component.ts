// Campos de identidad territorial del formulario de misión (nombre, etnia, municipio y departamento)
import { Component, ChangeDetectionStrategy, Input, Output, EventEmitter } from '@angular/core';
import type { CreateTeamDto } from '../../domain/admin.types';
import { COLOMBIA_DEPARTMENTS, normalizeText } from '../map/colombiaLocations';

@Component({
  selector: 'app-team-general-fields',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="space-y-3">
      <h4 class="text-xs font-bold text-stone-700 uppercase tracking-wider">Identidad Territorial</h4>
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label class="block text-xs font-bold text-stone-600 mb-1">Nombre de la Misión *</label>
          <input
            type="text"
            [value]="formData.name"
            (input)="updateChange.emit({ name: $any($event.target).value })"
            placeholder="ej. Misión Pastos - Cumbal"
            [attr.data-invalid]="isInvalid(formData.name) ? 'true' : null"
            [class]="inputClass(formData.name)"
            required
          />
        </div>
        <div>
          <label class="block text-xs font-bold text-stone-600 mb-1">Pueblo Indígena / Etnia *</label>
          <input
            type="text"
            [value]="formData.ethnicity"
            (input)="updateChange.emit({ ethnicity: $any($event.target).value })"
            placeholder="ej. Pastos, Wayuu, Nasa, Emberá"
            [attr.data-invalid]="isInvalid(formData.ethnicity) ? 'true' : null"
            [class]="inputClass(formData.ethnicity)"
            required
          />
        </div>
      </div>

      <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label class="block text-xs font-bold text-stone-600 mb-1">Municipio / Territorio Local *</label>
          <input
            type="text"
            [value]="formData.region"
            (input)="updateChange.emit({ region: $any($event.target).value })"
            placeholder="ej. Cumbal, Uribia, Pueblo Rico, Toribío"
            [attr.data-invalid]="isInvalid(formData.region) ? 'true' : null"
            [class]="inputClass(formData.region)"
            required
          />
          <span class="text-[10px] text-stone-400 block mt-0.5">
            Lugar para georreferenciación exacta en el mapa.
          </span>
        </div>

        <div>
          <label class="block text-xs font-bold text-stone-600 mb-1">Departamento de Colombia *</label>
          <select
            [value]="currentDeptName"
            (change)="updateChange.emit({ department: $any($event.target).value })"
            [attr.data-invalid]="isInvalid(formData.department) ? 'true' : null"
            [class]="inputClass(formData.department, true)"
            required
          >
            <option value="">Seleccione Departamento</option>
            @for (d of sortedDepartments; track d.id) {
              <option [value]="d.name" [selected]="d.name === currentDeptName">{{ d.name }}</option>
            }
          </select>
          <span class="text-[10px] text-stone-400 block mt-0.5">
            Subrayará y demarcará este departamento en el mapa.
          </span>
        </div>
      </div>
    </div>
  `,
})
export class TeamGeneralFieldsComponent {
  @Input({ required: true }) formData!: CreateTeamDto; // Estado actual del formulario de misión
  @Input() showErrors = false;
  @Output() updateChange = new EventEmitter<Partial<CreateTeamDto>>(); // Emite cambios parciales en los campos

  readonly sortedDepartments = COLOMBIA_DEPARTMENTS.slice().sort((a, b) => a.name.localeCompare(b.name));

  isInvalid(val: string | undefined): boolean {
    return this.showErrors && !String(val || '').trim();
  }

  inputClass(val: string | undefined, bold = false): string {
    const base = `w-full px-3 py-2 text-xs rounded-xl border focus:bg-white focus:outline-hidden text-stone-800 ${bold ? 'font-bold' : 'font-medium'}`;
    return this.isInvalid(val)
      ? `${base} border-rose-500 ring-2 ring-rose-500/20 bg-rose-50/40`
      : `${base} border-stone-200 bg-stone-50 focus:border-stone-400 focus:ring-1 focus:ring-stone-300`;
  }

  // Normaliza y obtiene el nombre oficial del departamento seleccionado actualmente
  get currentDeptName(): string {
    const q = normalizeText(this.formData.department);
    if (!q) return '';
    const exact = COLOMBIA_DEPARTMENTS.find((d) => normalizeText(d.name) === q);
    if (exact) return exact.name;
    const partial = COLOMBIA_DEPARTMENTS.find((d) => q.includes(normalizeText(d.name)));
    return partial?.name || this.formData.department || '';
  }
}

