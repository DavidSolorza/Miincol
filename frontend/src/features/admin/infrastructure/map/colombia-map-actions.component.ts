import { Component, ChangeDetectionStrategy, output } from '@angular/core';
import { AppIconComponent } from '../../../../shared/components/icon/app-icon.component';

@Component({
  selector: 'app-colombia-map-actions',
  standalone: true,
  imports: [AppIconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="absolute top-3 right-3 z-20 flex items-center gap-2">
      <button
        type="button"
        (click)="openReport.emit()"
        class="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-stone-200/90 bg-white/95 backdrop-blur-xs hover:bg-stone-50 text-stone-700 text-xs font-bold transition shadow-xs hover:shadow-sm active:scale-95 cursor-pointer font-['Outfit']"
        title="Descargar informe consolidado nacional"
      >
        <app-icon name="file-down" className="w-3.5 h-3.5 text-[#E67324]" />
        <span class="hidden sm:inline">Informe Consolidado</span>
      </button>

      <button
        type="button"
        (click)="createTeam.emit()"
        class="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-stone-900 hover:bg-stone-800 text-white text-xs font-bold transition shadow-xs hover:shadow-sm active:scale-95 cursor-pointer font-['Outfit']"
        title="Registrar nuevo equipo misionero"
      >
        <app-icon name="plus" className="w-3.5 h-3.5 text-[#E67324]" />
        <span>Nueva Misión</span>
      </button>
    </div>
  `,
})
export class ColombiaMapActionsComponent {
  readonly openReport = output<void>();
  readonly createTeam = output<void>();
}
