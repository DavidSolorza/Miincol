import { Component, ChangeDetectionStrategy, input, output, signal, computed, effect, inject, OnDestroy } from '@angular/core';
import { AppIconComponent } from '../../../shared/components/icon/app-icon.component';
import type { MissionaryTeam } from '../../auth/domain/auth.types';
import type { TeamNote, NoteCategory } from '../domain/notes.types';
import { getInitialTeamNotes, stripLegacySeedNotes } from '../application/initialTeamNotes';
import { fetchNotesFromBackend, filterAndSortNotes, syncNoteCreateToBackend, syncNotePinToBackend, syncNoteDeleteToBackend } from '../application/notes-sync.helper';
import { appendAuditLog } from '../../audit/application/auditStorage';
import { serviceBus, type ServiceBusSubscription } from '../../../core/bus';
import { AppSessionService } from '../../../app/auth/app-session.service';
import { NotesModalHeaderComponent } from './notesModal/notes-modal-header.component';
import { NoteEditorFormComponent, type NoteDraftPayload } from './notesModal/note-editor-form.component';
import { NotesFilterTabsComponent } from './notesModal/notes-filter-tabs.component';
import { NoteItemCardComponent } from './notesModal/note-item-card.component';

@Component({
  selector: 'app-team-notes-modal',
  standalone: true,
  imports: [
    AppIconComponent,
    NotesModalHeaderComponent,
    NoteEditorFormComponent,
    NotesFilterTabsComponent,
    NoteItemCardComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '(document:keydown.escape)': 'isOpen() && closed.emit()' },
  template: `
    @if (isOpen()) {
      <div class="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/60 backdrop-blur-2xs animate-fadeIn selection:bg-stone-900/10 selection:text-stone-900" (click)="closed.emit()">
        <div
          class="w-full max-w-2xl bg-white rounded-2xl sm:rounded-3xl shadow-2xl border border-stone-200/90 flex flex-col max-h-[90vh] overflow-hidden animate-slideUp"
          (click)="$event.stopPropagation()"
        >
          <app-notes-modal-header [activeTeam]="activeTeam()" [totalNotes]="notes().length" (closed)="closed.emit()" />

          <div class="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4 no-scrollbar">
            <app-note-editor-form (noteAdded)="addNote($event)" />
            <app-notes-filter-tabs
              [selectedCategory]="selectedCategory()"
              [searchTerm]="searchTerm()"
              (categorySelected)="selectedCategory.set($event)"
              (searchChanged)="searchTerm.set($event)"
            />

            @if (filteredNotes().length === 0) {
              <div class="p-8 text-center rounded-xl bg-stone-50 border border-dashed border-stone-200 space-y-2">
                <app-icon name="notebook-pen" className="w-8 h-8 text-stone-300 mx-auto" />
                <p class="text-xs font-bold text-stone-600">No se encontraron notas con este criterio</p>
                <p class="text-[11px] text-stone-400">Usa el formulario superior para registrar una nueva idea de actividad o motivo de oración.</p>
              </div>
            } @else {
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                @for (note of filteredNotes(); track note.id) {
                  <app-note-item-card [note]="note" (togglePin)="togglePin($event)" (deleted)="deleteNote($event)" />
                }
              </div>
            }
          </div>
        </div>
      </div>
    }
  `,
})
export class TeamNotesModalComponent implements OnDestroy {
  private readonly sessionSvc = inject(AppSessionService);
  readonly isOpen = input.required<boolean>();
  readonly activeTeam = input.required<MissionaryTeam>();
  readonly closed = output<void>();

  readonly notes = signal<TeamNote[]>([]);
  readonly globalNotes = signal<TeamNote[]>(this.loadGlobalNotes());
  readonly selectedCategory = signal<NoteCategory | 'all'>('all');
  readonly searchTerm = signal('');
  private readonly syncSub: ServiceBusSubscription;

  readonly filteredNotes = computed(() =>
    filterAndSortNotes([...this.globalNotes(), ...this.notes()], this.activeTeam().id, this.selectedCategory(), this.searchTerm(), this.sessionSvc.session())
  );

  constructor() {
    effect(() => {
      const team = this.activeTeam();
      this.globalNotes.set(this.loadGlobalNotes());
    try { const s = localStorage.getItem(`misincol_team_notes_${team.id}`); this.notes.set(s ? stripLegacySeedNotes(JSON.parse(s), team.id) : getInitialTeamNotes(team.id, team.name, team.leader)); } catch { this.notes.set([]); }
      this.refreshRemoteNotes(team.id);
    });
    this.syncSub = serviceBus.subscribe('offline:sync_reconcile', () => {
      if (this.isOpen()) this.refreshRemoteNotes(this.activeTeam().id);
    });
  }

  ngOnDestroy(): void { this.syncSub.unsubscribe(); }

  private refreshRemoteNotes(teamId: string): void {
    fetchNotesFromBackend(teamId).then((remote) => {
      if (!remote) return;
      const clean = stripLegacySeedNotes(remote, teamId);
      this.saveGlobalNotes(clean.filter((n) => n.visibility === 'all'));
      this.saveNotes(clean.filter((n) => n.visibility !== 'all'));
    });
  }

  private loadGlobalNotes(): TeamNote[] { try { const r = localStorage.getItem('misincol_global_notes_v1'); return r ? JSON.parse(r) : []; } catch { return []; } }
  private saveNotes(updated: TeamNote[]): void { this.notes.set(updated); try { localStorage.setItem(`misincol_team_notes_${this.activeTeam().id}`, JSON.stringify(updated)); } catch { /* ignore */ } }
  private saveGlobalNotes(updated: TeamNote[]): void { this.globalNotes.set(updated); try { localStorage.setItem('misincol_global_notes_v1', JSON.stringify(updated)); } catch { /* ignore */ } }

  addNote(draft: NoteDraftPayload): void {
    const team = this.activeTeam(), sess = this.sessionSvc.session();
    const author = sess?.userName || team.leader || 'Integrante';
    const authorEmail = (sess as { email?: string } | null)?.email || (team as { leaderEmail?: string }).leaderEmail;
    const newNote: TeamNote = {
      id: `note-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
      teamId: team.id, title: draft.title.trim(), content: draft.content.trim(),
      category: draft.category, visibility: draft.visibility || 'team', isPinned: draft.isPinned,
      author, authorEmail, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(),
    };
    if (newNote.visibility === 'all') this.saveGlobalNotes([newNote, ...this.globalNotes()]);
    else this.saveNotes([newNote, ...this.notes()]);
    syncNoteCreateToBackend(newNote).then((saved) => {
      if (!saved) return;
      if (saved.visibility === 'all') this.saveGlobalNotes(this.globalNotes().map((n) => (n.id === newNote.id ? saved : n)));
      else this.saveNotes(this.notes().map((n) => (n.id === newNote.id ? saved : n)));
    });
    const logPayload = { teamId: team.id, teamName: team.name, userName: author, userEmail: authorEmail, actionType: 'note_add' as const, title: `Nota en agenda: ${draft.title.trim().slice(0, 30)}`, detail: `[${draft.category}] ${draft.content.trim().slice(0, 80)}` };
    appendAuditLog(team.id, logPayload, author);
    serviceBus.publish('audit:log', logPayload);
    serviceBus.publish('ui:toast', { message: 'Nota agregada a la agenda territorial', type: 'success' });
  }

  togglePin(id: string): void {
    const target = [...this.globalNotes(), ...this.notes()].find((n) => n.id === id);
    if (this.globalNotes().some((n) => n.id === id)) this.saveGlobalNotes(this.globalNotes().map((n) => (n.id === id ? { ...n, isPinned: !n.isPinned } : n)));
    else this.saveNotes(this.notes().map((n) => (n.id === id ? { ...n, isPinned: !n.isPinned } : n)));
    if (target) syncNotePinToBackend(id, !target.isPinned);
  }
  deleteNote(id: string): void {
    if (this.globalNotes().some((n) => n.id === id)) this.saveGlobalNotes(this.globalNotes().filter((n) => n.id !== id));
    else this.saveNotes(this.notes().filter((n) => n.id !== id));
    syncNoteDeleteToBackend(id);
    serviceBus.publish('ui:toast', { message: 'Nota eliminada', type: 'info' });
  }
}
