import { Component, ChangeDetectionStrategy, input, output, inject, computed, signal } from '@angular/core';
import { ModalComponent } from '../../../shared/components/modal.component';
import { AppIconComponent } from '../../../shared/components/icon/app-icon.component';
import { DocumentsLibraryService } from '../application/documents-library.service';
import type { ReferenceDoc, DocumentDraft } from '../domain/documents.types';
import { SecurityMatrixService } from '../../security/application/security-matrix.service';
import { AppSessionService } from '../../../app/auth/app-session.service';
import type { SystemRoleId } from '../../security/domain/security.types';
import { AddDocumentFormComponent } from './add-document-form.component';
import { PdfReaderNotesModalComponent } from './pdf-reader-notes-modal.component';
import { ToastService } from '../../../shared/components/toast/toast.service';

@Component({
  selector: 'app-reference-documents-modal',
  standalone: true,
  imports: [ModalComponent, AppIconComponent, AddDocumentFormComponent, PdfReaderNotesModalComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-modal [isOpen]="isOpen()" title="Biblioteca de Libros & Guías Metodológicas" subtitle="Consulta, descarga, lectura PDF y toma de notas para todos los equipos" maxWidth="4xl" (closed)="closed.emit()">
      <div class="space-y-4 text-xs font-['Outfit'] select-none">
        <div class="p-3 bg-amber-50/80 rounded-2xl border border-amber-200/70 flex flex-wrap items-center justify-between gap-3">
          <div class="flex items-center gap-3">
            <div class="w-8 h-8 rounded-xl bg-amber-100 flex items-center justify-center shrink-0"><app-icon name="book-open" className="w-4 h-4 text-[#8B251E]" /></div>
            <div>
              <h4 class="font-bold text-stone-900 text-xs sm:text-sm">Biblioteca Institucional</h4>
              <p class="text-[11px] text-stone-600">{{ canUpload() ? 'Tienes permiso para subir, editar y eliminar libros.' : 'Lectura y notas disponibles. Solicita permiso en Matriz de Roles para subir.' }}</p>
            </div>
          </div>
          @if (canUpload()) {
            <button type="button" (click)="toggleForm()" class="px-3 py-1.5 rounded-xl bg-stone-900 hover:bg-stone-800 text-white font-bold text-[11px] inline-flex items-center gap-1.5 cursor-pointer shrink-0">
              <app-icon [name]="showForm() ? 'x' : 'plus'" className="w-3.5 h-3.5 text-[#E67324]" />
              <span>{{ showForm() ? 'Cerrar' : 'Subir Libro / Guía' }}</span>
            </button>
          }
        </div>

        @if (canUpload() && showForm()) {
          <app-add-document-form [editingDoc]="editingDoc()" (documentSaved)="onDocumentSaved($event)" (cancelled)="cancelEdit()" />
        }

        <div class="flex flex-wrap items-center gap-2">
          <div class="relative flex-1 min-w-[200px]">
            <app-icon name="search" className="w-3.5 h-3.5 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input type="text" [value]="searchTerm()" (input)="searchTerm.set($any($event.target).value)" placeholder="Buscar libro, autor o tema..." class="w-full pl-8 pr-3 py-1.5 rounded-xl border border-stone-200 bg-white text-xs" />
          </div>
          <select [value]="selectedCategory()" (change)="selectedCategory.set($any($event.target).value)" class="px-2.5 py-1.5 rounded-xl border border-stone-200 bg-white text-xs font-semibold">
            <option value="ALL">Todas las categorías</option>
            <option value="Libro / Estudio">Libro / Estudio</option>
            <option value="Guía Metodológica">Guía Metodológica</option>
            <option value="Normativa Territorial">Normativa Territorial</option>
            <option value="Material de Campo">Material de Campo</option>
          </select>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          @for (doc of filteredDocs(); track doc.id) {
            <div class="bg-white p-4 rounded-2xl border border-stone-200/80 shadow-2xs hover:border-[#E67324]/50 transition flex flex-col justify-between space-y-3">
              <div class="space-y-1.5">
                <div class="flex items-center justify-between gap-2">
                  <span class="text-[9.5px] font-black uppercase tracking-wider px-2 py-0.5 rounded-md bg-stone-100 text-stone-600">{{ doc.category }}</span>
                  <div class="flex items-center gap-2 text-[10px] text-stone-400 font-bold">
                    @if (librarySvc.getNotesForDoc(doc.id).length > 0) {
                      <span class="text-[#8B251E]">{{ librarySvc.getNotesForDoc(doc.id).length }} notas</span>
                    }
                    @if (doc.pages) { <span class="font-mono">{{ doc.pages }} pág.</span> }
                  </div>
                </div>
                <h4 class="text-xs sm:text-sm font-extrabold text-stone-900 leading-snug">{{ doc.title }}</h4>
                @if (doc.author) { <p class="text-[11px] font-semibold text-stone-600">Por: {{ doc.author }}</p> }
                <p class="text-[11px] text-stone-500 leading-relaxed">{{ doc.description }}</p>
              </div>
              <div class="pt-2 border-t border-stone-100 flex items-center gap-1.5">
                <button type="button" (click)="readingDoc.set(doc)" class="flex-1 py-1.5 px-3 rounded-xl bg-stone-900 hover:bg-stone-800 text-white font-bold text-[11px] inline-flex items-center justify-center gap-1.5 cursor-pointer">
                  <app-icon name="book-open" className="w-3.5 h-3.5 text-[#E67324]" />
                  <span>Leer & Notas</span>
                </button>
                <button type="button" (click)="downloadDoc(doc)" class="p-1.5 rounded-xl border border-stone-200 text-stone-700 hover:bg-stone-100 cursor-pointer" title="Descargar PDF">
                  <app-icon name="file-down" className="w-3.5 h-3.5" />
                </button>
                @if (canUpload()) {
                  <button type="button" (click)="startEdit(doc)" class="p-1.5 rounded-xl border border-stone-200 text-stone-700 hover:bg-stone-100 cursor-pointer" title="Editar libro">
                    <app-icon name="pencil" className="w-3.5 h-3.5" />
                  </button>
                  <button type="button" (click)="deleteDoc(doc)" class="p-1.5 rounded-xl border border-rose-200 text-rose-600 hover:bg-rose-50 cursor-pointer" title="Eliminar libro">
                    <app-icon name="trash-2" className="w-3.5 h-3.5" />
                  </button>
                }
              </div>
            </div>
          } @empty {
            <div class="col-span-full p-6 rounded-2xl border border-dashed border-stone-200 text-center text-stone-400">No hay libros o guías que coincidan con la búsqueda.</div>
          }
        </div>
      </div>
    </app-modal>

    <app-pdf-reader-notes-modal [doc]="readingDoc()" (closed)="readingDoc.set(null)" />
  `,
})
export class ReferenceDocumentsModalComponent {
  readonly librarySvc = inject(DocumentsLibraryService);
  private readonly securitySvc = inject(SecurityMatrixService);
  private readonly sessionSvc = inject(AppSessionService);
  private readonly toastSvc = inject(ToastService);

  readonly isOpen = input.required<boolean>();
  readonly closed = output<void>();
  readonly showForm = signal(false);
  readonly editingDoc = signal<ReferenceDoc | null>(null);
  readonly readingDoc = signal<ReferenceDoc | null>(null);
  readonly searchTerm = signal('');
  readonly selectedCategory = signal('ALL');

  readonly filteredDocs = computed(() => {
    const q = this.searchTerm().trim().toLowerCase(), cat = this.selectedCategory();
    return this.librarySvc.documents().filter((d) =>
      (cat === 'ALL' || d.category === cat) &&
      (!q || d.title.toLowerCase().includes(q) || (d.author || '').toLowerCase().includes(q) || d.description.toLowerCase().includes(q))
    );
  });

  readonly canUpload = computed(() => {
    const map: Record<string, SystemRoleId> = { admin: 'national_director', team: 'team_leader', member: 'team_member', director_general: 'director_general', administradora: 'administradora' };
    return this.securitySvc.hasPermission(map[this.sessionSvc.session()?.role || 'team_member'] || 'team_member', 'documents.upload');
  });

  toggleForm(): void { if (this.showForm()) this.cancelEdit(); else { this.editingDoc.set(null); this.showForm.set(true); } }
  startEdit(doc: ReferenceDoc): void { this.editingDoc.set(doc); this.showForm.set(true); }
  cancelEdit(): void { this.editingDoc.set(null); this.showForm.set(false); }
  onDocumentSaved(draft: DocumentDraft): void {
    const ed = this.editingDoc();
    if (ed) { this.librarySvc.updateDocument(ed.id, draft); this.toastSvc.toast.success(`"${draft.title}" actualizado`, 'Biblioteca'); }
    else { this.librarySvc.addDocument({ ...draft, uploadedBy: this.sessionSvc.session()?.userName }); this.toastSvc.toast.success(`"${draft.title}" publicado en la biblioteca`, 'Biblioteca'); }
    this.cancelEdit();
  }

  deleteDoc(doc: ReferenceDoc): void {
    this.librarySvc.removeDocument(doc.id);
    if (this.readingDoc()?.id === doc.id) this.readingDoc.set(null);
    this.toastSvc.toast.info(`"${doc.title}" eliminado de la biblioteca.`);
  }

  downloadDoc(doc: ReferenceDoc): void {
    if (!this.librarySvc.downloadDocument(doc)) this.toastSvc.toast.warning('El archivo no tiene una URL válida.');
  }
}
