// Contenedor principal del mapa de Colombia con filtros, insignia departamental, lienzo SVG y tooltip
import { Component, ChangeDetectionStrategy, Input, Output, EventEmitter, signal } from '@angular/core';
import type { TeamSupervisionSummary } from '../../domain/admin.types';
import { resolveTeamLocation, normalizeText } from './colombiaLocations';
import { AppIconComponent } from '../../../../shared/components/icon/app-icon.component';
import { ColombiaMapFiltersComponent } from './colombia-map-filters.component';
import { ColombiaMapSvgComponent } from './colombia-map-svg.component';
import { ColombiaMapTooltipComponent } from './colombia-map-tooltip.component';

@Component({
  selector: 'app-colombia-map-card',
  standalone: true,
  imports: [AppIconComponent, ColombiaMapFiltersComponent, ColombiaMapSvgComponent, ColombiaMapTooltipComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="bg-white rounded-2xl sm:rounded-3xl border border-stone-200/90 shadow-sm flex flex-col h-full min-h-0 relative overflow-hidden group">
      <app-colombia-map-filters
        [selectedDept]="selectedDept()" (selectDept)="selectedDept.set($event)"
        [selectedStatus]="selectedStatus()" (selectStatus)="selectedStatus.set($event)"
        [selectedPhase]="selectedPhase()" (selectPhase)="selectedPhase.set($event)"
        [selectedEthnicity]="selectedEthnicity()" (selectEthnicity)="selectedEthnicity.set($event)"
        [departments]="departments" [ethnicities]="ethnicities"
      />

      <div class="flex-1 min-h-0 relative flex items-center justify-center p-2 sm:p-4 overflow-hidden bg-gradient-to-b from-[#FFFDF9] via-white to-[#FAF8F5]">
        @if (canCreateTeam) {
          <button
            type="button"
            (click)="createTeam.emit()"
            class="absolute top-3 left-3 z-20 flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-stone-900 hover:bg-stone-800 text-white text-xs font-bold transition shadow-xs hover:shadow-sm active:scale-95 cursor-pointer font-['Outfit']"
            title="Registrar nuevo equipo misionero"
          >
            <app-icon name="plus" className="w-3.5 h-3.5 text-[#E67324]" />
            <span>Nueva Misión</span>
          </button>
        }

        <div class="w-full h-full max-w-[620px] max-h-[740px] aspect-[520/660] flex items-center justify-center transition-all duration-300">
          <app-colombia-map-svg
            [teams]="filteredTeams"
            [selectedTeamId]="selectedTeamId"
            [hoveredTeamId]="hoveredTeam()?.id || null"
            [selectedDeptName]="selectedDept()"
            (selectTeam)="selectTeamId.emit($event ? $event.id : null)"
            (hoverTeam)="hoveredTeam.set($event)"
            (hoverDept)="hoveredDept.set($event)"
            (selectDept)="toggleDept($event)"
          />
        </div>

        <app-colombia-map-tooltip
          [team]="activeTeam"
          [regionTeams]="regionTeams"
          (selectRegionTeam)="selectTeamId.emit($event)"
          (close)="selectTeamId.emit(null); hoveredTeam.set(null)"
          (inspect)="inspectTeam.emit($event)"
        />
      </div>
    </div>
  `,
  styles: [`:host { display: flex; flex-direction: column; height: 100%; min-height: 0; }`],
})
export class ColombiaMapCardComponent {
  @Input() teams: TeamSupervisionSummary[] = []; // Equipos recibidos desde el tablero de supervisión
  @Input() selectedTeamId: string | null = null; // ID del equipo actualmente seleccionado
  @Input() canCreateTeam = true;
  @Output() selectTeamId = new EventEmitter<string | null>();
  @Output() inspectTeam = new EventEmitter<string>();
  @Output() createTeam = new EventEmitter<void>();

  readonly selectedDept = signal('ALL'); // Filtro local de departamento en el mapa
  readonly selectedStatus = signal('ALL'); // Filtro local por estado de salud
  readonly selectedPhase = signal('ALL'); // Filtro local por fase del PDM
  readonly selectedEthnicity = signal('ALL'); // Filtro local por etnia indígena
  readonly hoveredTeam = signal<TeamSupervisionSummary | null>(null); // Equipo bajo el cursor en el mapa
  readonly hoveredDept = signal<string | null>(null); // Departamento bajo el cursor en el mapa

  // Obtiene la lista ordenada de departamentos únicos con presencia misionera
  get departments(): string[] {
    const list = Array.from(new Set(this.teams.map((t) => resolveTeamLocation(t).departmentName))).filter(Boolean);
    return list.sort();
  }

  // Obtiene la lista ordenada de etnias únicas de los equipos registrados
  get ethnicities(): string[] {
    const list = Array.from(new Set(this.teams.map((t) => t.ethnicity))).filter(Boolean);
    return list.sort();
  }

  // Filtra los equipos a renderizar en el mapa según los 4 selectores superiores
  get filteredTeams(): TeamSupervisionSummary[] {
    const dept = this.selectedDept();
    const status = this.selectedStatus();
    const phase = this.selectedPhase();
    const eth = this.selectedEthnicity();

    return this.teams.filter((t) => {
      const loc = resolveTeamLocation(t);
      const matchDept =
        dept === 'ALL' ||
        normalizeText(loc.departmentName) === normalizeText(dept) ||
        normalizeText(t.department).includes(normalizeText(dept));
      const matchStatus = status === 'ALL' || t.healthStatus === status;
      const matchPhase = phase === 'ALL' || t.currentPhaseId === phase;
      const matchEth = eth === 'ALL' || String(t.ethnicity ?? '').toLowerCase().includes(String(eth ?? '').toLowerCase());
      return matchDept && matchStatus && matchPhase && matchEth;
    });
  }

  // Devuelve el equipo activo para mostrar en el tooltip inferior (seleccionado o en hover)
  get activeTeam(): TeamSupervisionSummary | null {
    return this.teams.find((t) => t.id === this.selectedTeamId) || this.hoveredTeam() || this.regionTeams[0] || null;
  }

  get regionTeams(): TeamSupervisionSummary[] {
    const active = this.teams.find((t) => t.id === this.selectedTeamId) || this.hoveredTeam();
    const dept = active ? resolveTeamLocation(active).departmentName : (this.selectedDept() !== 'ALL' ? this.selectedDept() : null);
    if (!dept) return [];
    const norm = normalizeText(dept);
    return this.filteredTeams.filter((t) => normalizeText(resolveTeamLocation(t).departmentName) === norm);
  }

  // Determina el nombre del departamento a mostrar en la insignia superior izquierda
  get currentBadgeDept(): string | null {
    return this.hoveredDept() || (this.selectedDept() !== 'ALL' ? this.selectedDept() : null);
  }

  // Busca si existe una misión activa dentro del departamento actualmente resaltado en la insignia
  get currentBadgeTeam(): TeamSupervisionSummary | null {
    const hd = this.hoveredDept();
    if (hd) {
      const norm = normalizeText(hd);
      return this.teams.find((t) => normalizeText(resolveTeamLocation(t).departmentName) === norm) || null;
    }
    const sd = this.selectedDept();
    if (sd !== 'ALL') {
      const norm = normalizeText(sd);
      return this.teams.find((t) => normalizeText(resolveTeamLocation(t).departmentName) === norm) || null;
    }
    return null;
  }

  // Alterna la selección de un departamento al hacer clic sobre su silueta en el mapa
  toggleDept(dept: string) {
    this.selectedDept.set(this.selectedDept() === dept ? 'ALL' : dept);
  }
}

