import { Component, ChangeDetectionStrategy, input, signal, computed, effect, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AppIconComponent } from '../../../shared/components/icon/app-icon.component';
import type { MissionaryTeam } from '../../auth/domain/auth.types';
import type { AuthSession } from '../../../app/auth/appSession.types';
import { CalendarService } from '../application/calendar.service';
import { SecurityMatrixService } from '../../security/application/security-matrix.service';
import type { SystemRoleId } from '../../security/domain/security.types';
import type { CalendarEvent, CalendarEventStatus, CalendarEventType, CreateCalendarEventDto } from '../domain/calendar.types';
import { CalendarMonthGridComponent } from './components/calendar-month-grid.component';
import { CalendarEventListComponent } from './components/calendar-event-list.component';
import { CalendarEventDetailModalComponent } from './components/calendar-event-detail-modal.component';
import { CalendarEventFormModalComponent } from './components/calendar-event-form-modal.component';

@Component({
  selector: 'app-calendar-view',
  standalone: true,
  imports: [
    FormsModule, AppIconComponent, CalendarMonthGridComponent,
    CalendarEventListComponent, CalendarEventDetailModalComponent, CalendarEventFormModalComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="space-y-4 font-sans">
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-4 sm:p-5 rounded-2xl border border-stone-200/80 shadow-xs">
        <div>
          <span class="text-[10px] font-black uppercase tracking-widest text-[#8B251E]">Cronograma Centralizado</span>
          <h1 class="text-xl sm:text-2xl font-black text-stone-900 font-['Outfit']">
            {{ canFilterAllTeams() ? 'Calendario por Equipo' : 'Calendario del Equipo' }}
          </h1>
        </div>
        @if (canMutate()) {
          <button type="button" (click)="openCreateModal()" class="px-4 py-2.5 rounded-xl bg-stone-900 hover:bg-stone-800 text-white text-xs font-bold flex items-center gap-2 cursor-pointer font-['Outfit'] self-start sm:self-auto">
            <app-icon name="plus" className="w-4 h-4 text-[#E67324]" />
            <span>Nuevo Evento</span>
          </button>
        }
      </div>

      <div [class]="'grid grid-cols-1 gap-3 bg-white p-3.5 rounded-2xl border border-stone-200/80 text-xs ' + (canFilterAllTeams() ? 'sm:grid-cols-3' : 'sm:grid-cols-2')">
        @if (canFilterAllTeams()) {
          <div>
            <label class="block text-[10px] font-bold uppercase text-stone-400 mb-1">Equipo / Ministerio</label>
            <select [ngModel]="filterTeamId()" (ngModelChange)="onFilterTeamChange($event)" class="w-full p-2 rounded-xl border border-stone-200 bg-stone-50 font-medium">
              <option value="">Todos los equipos</option>
              @for (t of teams(); track t.id) { <option [value]="t.id">{{ t.name }}</option> }
            </select>
          </div>
        }
        <div>
          <label class="block text-[10px] font-bold uppercase text-stone-400 mb-1">Tipo</label>
          <select [ngModel]="filterType()" (ngModelChange)="filterType.set($event); reload()" class="w-full p-2 rounded-xl border border-stone-200 bg-stone-50 font-medium">
            <option value="">Todos los tipos</option>
            <option value="MEETING">Reunión</option>
            <option value="ACTIVITY_CLOSURE">Cierre de Actividad</option>
            <option value="DOCUMENT_DEADLINE">Plazo de Documento</option>
            <option value="SCHEDULED_ACTIVITY">Actividad Programada</option>
          </select>
        </div>
        <div>
          <label class="block text-[10px] font-bold uppercase text-stone-400 mb-1">Estado</label>
          <select [ngModel]="filterStatus()" (ngModelChange)="filterStatus.set($event); reload()" class="w-full p-2 rounded-xl border border-stone-200 bg-stone-50 font-medium">
            <option value="">Todos los estados</option>
            <option value="SCHEDULED">Programado</option>
            <option value="IN_PROGRESS">En Curso</option>
            <option value="COMPLETED">Completado</option>
            <option value="CANCELLED">Cancelado</option>
          </select>
        </div>
      </div>

      @if (calendarSvc.error()) {
        <div class="p-4 bg-rose-50 border border-rose-200 rounded-2xl text-xs text-rose-800 flex items-center justify-between">
          <span>{{ calendarSvc.error() }}</span>
          <button type="button" (click)="reload()" class="px-3 py-1.5 rounded-lg bg-white border border-rose-300 font-bold cursor-pointer">Reintentar</button>
        </div>
      }

      <app-calendar-month-grid
        [events]="calendarSvc.events()" [canMutate]="canMutate()"
        (selectEvent)="selectedEvent.set($event)" (createOnDate)="openCreateModal($event)"
      />

      @if (calendarSvc.isLoading()) {
        <div class="p-6 text-center bg-white rounded-2xl border border-stone-200 text-xs text-stone-500 font-medium">Cargando eventos del calendario...</div>
      } @else if (calendarSvc.events().length) {
        <app-calendar-event-list [events]="calendarSvc.events()" (selectEvent)="selectedEvent.set($event)" />
      }

      <app-calendar-event-detail-modal
        [event]="selectedEvent()" [canMutate]="canMutate()" (closed)="selectedEvent.set(null)"
        (editEvent)="openEditModal($event)" (cancelEvent)="onCancelEvent($event)" (deleteEvent)="onDeleteEvent($event)"
      />
      <app-calendar-event-form-modal
        [isOpen]="isFormOpen()" [editingEvent]="editingEvent()" [initialDate]="prefillDate()" [teams]="teams()" [defaultTeamId]="activeTeamId()"
        [canSelectTeam]="canFilterAllTeams()" [isSaving]="calendarSvc.isSaving()" (closed)="isFormOpen.set(false)" (submitted)="onSaveEvent($event)"
      />
    </div>
  `,
})
export class CalendarViewComponent {
  readonly calendarSvc = inject(CalendarService);
  private readonly securitySvc = inject(SecurityMatrixService);
  readonly teams = input.required<MissionaryTeam[]>();
  readonly activeTeamId = input.required<string>();
  readonly session = input.required<AuthSession>();
  readonly isAdminPreview = input<boolean>(false);

  readonly filterTeamId = signal<string>('');
  readonly filterType = signal<CalendarEventType | ''>('');
  readonly filterStatus = signal<CalendarEventStatus | ''>('');
  readonly selectedEvent = signal<CalendarEvent | null>(null);
  readonly editingEvent = signal<CalendarEvent | null>(null);
  readonly prefillDate = signal<string | null>(null);
  readonly isFormOpen = signal<boolean>(false);

  readonly systemRole = computed<SystemRoleId>(() => {
    const r = this.session().role;
    return r === 'admin' ? 'national_director' : r === 'director_general' ? 'director_general' : r === 'administradora' ? 'administradora' : r === 'team' ? 'team_leader' : 'team_member';
  });
  readonly canFilterAllTeams = computed(() => !this.isAdminPreview() && ['admin', 'director_general', 'administradora'].includes(this.session().role));
  readonly canMutate = computed(() => this.securitySvc.hasPermission(this.systemRole(), 'calendar.manage'));

  constructor() {
    effect(() => {
      const team = this.canFilterAllTeams() ? this.filterTeamId() : this.activeTeamId();
      if (!this.canFilterAllTeams() && this.filterTeamId() !== this.activeTeamId()) this.filterTeamId.set(this.activeTeamId());
      this.calendarSvc.loadEvents({ teamId: team || undefined, eventType: this.filterType(), status: this.filterStatus() });
    });
  }

  onFilterTeamChange(teamId: string): void { this.filterTeamId.set(teamId); this.reload(); }
  reload(): void { const team = this.canFilterAllTeams() ? this.filterTeamId() : this.activeTeamId(); this.calendarSvc.loadEvents({ teamId: team || undefined, eventType: this.filterType(), status: this.filterStatus() }); }
  openCreateModal(date?: string): void { this.editingEvent.set(null); this.prefillDate.set(date || null); this.isFormOpen.set(true); }
  openEditModal(evt: CalendarEvent): void { this.selectedEvent.set(null); this.prefillDate.set(null); this.editingEvent.set(evt); this.isFormOpen.set(true); }

  async onSaveEvent(dto: CreateCalendarEventDto): Promise<void> {
    const editing = this.editingEvent();
    const res = editing ? await this.calendarSvc.updateEvent(editing.id, dto) : await this.calendarSvc.createEvent(dto);
    if (res) this.isFormOpen.set(false);
  }
  async onCancelEvent(evt: CalendarEvent): Promise<void> { if (await this.calendarSvc.cancelEvent(evt.id)) this.selectedEvent.set(null); }
  async onDeleteEvent(evt: CalendarEvent): Promise<void> { if (await this.calendarSvc.deleteEvent(evt.id)) this.selectedEvent.set(null); }
}
