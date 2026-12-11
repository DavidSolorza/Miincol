import { Component, ChangeDetectionStrategy, input, inject, signal, computed } from '@angular/core';
import { AppIconComponent } from '../../../shared/components/icon/app-icon.component';
import { DocumentsLibraryService } from '../application/documents-library.service';
import type { ReferenceDoc } from '../domain/documents.types';
import { AppSessionService } from '../../../app/auth/app-session.service';
import { formatBogotaDate } from '../../../shared/utils/bogota-time.helper';

@Component({
  selector: 'app-pdf-notes-panel',
  standalone: true,
  imports: [AppIconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="flex flex-col h-full min-h-0 bg-stone-50/70 font-['Outfit']">
      <div class="px-4 py-2.5 border-b border-stone-200 bg-white flex items-center justify-between">
        <div class="flex items-center gap-2">
          <app-icon name="notebook-pen" className="w-4 h-4 text-[#8B251E]" />
          <span class="text-xs font-black text-stone-800">Notas de Lectura ({{ docNotes().length }})</span>
        </div>
        @if (docNotes().length > 0) {
          <button type="button" (click)="exportNotes()" class="text-[11px] font-bold text-[#8B251E] hover:underline cursor-pointer">Exportar .txt</button>
        }
      </div>

      <form (submit)="saveNote($event)" class="p-3 border-b border-stone-200 bg-white space-y-2">
        <textarea
          rows="3"
          [value]="noteText()"
          (input)="noteText.set($any($event.target).value)"
          placeholder="Escribe tus apuntes, citas o ideas clave del libro..."
          class="w-full px-3 py-2 rounded-xl border border-stone-200 text-xs resize-none focus:outline-none focus:border-[#8B251E]"
        ></textarea>
        <div class="flex items-center justify-between gap-2">
          <input
            type="number"
            min="1"
            [value]="notePage() || ''"
            (input)="notePage.set(+$any($event.target).value || undefined)"
            placeholder="Pág. (opc.)"
            class="w-24 px-2.5 py-1 rounded-lg border border-stone-200 text-xs"
          />
          <button type="submit" class="px-3.5 py-1.5 rounded-xl bg-stone-900 hover:bg-stone-800 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer">
            <app-icon name="plus" className="w-3.5 h-3.5 text-[#E67324]" />
            <span>Guardar Nota</span>
          </button>
        </div>
      </form>

      <div class="flex-1 min-h-0 overflow-y-auto p-3 space-y-2">
        @for (n of docNotes(); track n.id) {
          <div class="p-3 rounded-xl bg-white border border-stone-200/90 shadow-2xs space-y-1.5">
            <div class="flex items-center justify-between gap-2 text-[10px] text-stone-500">
              <div class="flex items-center gap-1.5">
                <span class="font-bold text-stone-800">{{ n.authorName }}</span>
                @if (n.page) { <span class="px-1.5 py-0.5 rounded bg-amber-100 text-amber-900 font-bold">Pág. {{ n.page }}</span> }
              </div>
              <div class="flex items-center gap-1.5">
                <span>{{ formatDate(n.createdAt) }}</span>
                <button type="button" (click)="librarySvc.removeNote(n.id)" class="text-rose-500 hover:text-rose-700 cursor-pointer" title="Eliminar nota">
                  <app-icon name="trash-2" className="w-3 h-3" />
                </button>
              </div>
            </div>
            <p class="text-xs text-stone-800 whitespace-pre-wrap leading-relaxed">{{ n.content }}</p>
          </div>
        } @empty {
          <p class="text-center text-xs text-stone-400 py-8">Aún no hay notas para este libro. ¡Empieza a anotar arriba!</p>
        }
      </div>
    </div>
  `,
})
export class PdfNotesPanelComponent {
  readonly librarySvc = inject(DocumentsLibraryService);
  private readonly sessionSvc = inject(AppSessionService);

  readonly doc = input.required<ReferenceDoc>();
  readonly noteText = signal('');
  readonly notePage = signal<number | undefined>(undefined);
  readonly docNotes = computed(() => this.librarySvc.getNotesForDoc(this.doc().id));

  saveNote(e: Event): void {
    e.preventDefault();
    if (!this.noteText().trim()) return;
    this.librarySvc.addNote(this.doc().id, this.noteText(), this.sessionSvc.session()?.userName || 'Usuario', this.notePage());
    this.noteText.set('');
    this.notePage.set(undefined);
  }

  exportNotes(): void {
    const d = this.doc();
    const lines = this.docNotes().map((n) => `[${this.formatDate(n.createdAt)}${n.page ? ` · Pág. ${n.page}` : ''}] ${n.authorName}:\n${n.content}`);
    const blob = new Blob([`NOTAS: ${d.title}\n\n${lines.join('\n\n---\n\n')}`], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `notas-${d.title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.txt`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
  }

  formatDate(iso: string): string { return formatBogotaDate(iso); }
}
