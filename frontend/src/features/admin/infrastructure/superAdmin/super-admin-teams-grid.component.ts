import { Component, ChangeDetectionStrategy, Input, Output, EventEmitter } from '@angular/core';
import type { TeamSupervisionSummary } from '../../domain/admin.types';
import { TeamOverviewCardComponent } from '../team-overview-card.component';
import { AppIconComponent } from '../../../../shared/components/icon/app-icon.component';

@Component({
  selector: 'app-super-admin-teams-grid',
  standalone: true,
  imports: [TeamOverviewCardComponent, AppIconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="w-full grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-4.5">
      @for (team of teams; track team.id) {
        <app-team-overview-card
          [team]="team"
          [isSelected]="selectedTeamId === team.id"
          [canManageTeams]="canManageTeams"
          [canInspectTeams]="canInspectTeams"
          (select)="selectTeamId.emit(team.id)"
          (inspectTeam)="inspectTeam.emit($event)"
          (editTeam)="editTeam.emit($event)"
          (deleteTeam)="deleteTeam.emit($event)"
        />
      } @empty {
        <div class="col-span-full py-12 px-6 text-center bg-white/80 rounded-2xl border border-dashed border-stone-300 font-['Outfit'] space-y-2">
          <div class="w-12 h-12 rounded-2xl bg-amber-50 text-amber-800 flex items-center justify-center mx-auto shadow-2xs">
            <app-icon name="map-pin" className="w-6 h-6 text-[#8B251E]" />
          </div>
          <h4 class="text-sm font-bold text-stone-800">No hay misiones territoriales registradas</h4>
          <p class="text-xs text-stone-500 max-w-sm mx-auto">
            La plataforma se encuentra limpia. Utilice el botón superior <strong>"+ Nueva Misión"</strong> para registrar una nueva misión territorial.
          </p>
        </div>
      }
    </div>
  `,
})
export class SuperAdminTeamsGridComponent {
  @Input() teams: TeamSupervisionSummary[] = [];
  @Input() selectedTeamId: string | null = null;
  @Input() canManageTeams = true;
  @Input() canInspectTeams = true;
  @Output() selectTeamId = new EventEmitter<string>();
  @Output() inspectTeam = new EventEmitter<string>();
  @Output() editTeam = new EventEmitter<TeamSupervisionSummary>();
  @Output() deleteTeam = new EventEmitter<TeamSupervisionSummary>();
}
