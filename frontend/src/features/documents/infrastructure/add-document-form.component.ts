import { Component, ChangeDetectionStrategy, input, output, signal, effect } from '@angular/core';
import { AppIconComponent } from '../../../shared/components/icon/app-icon.component';
import type { ReferenceDoc, DocumentDraft } from '../domain/documents.types';

@Component({
  selector: 'app-add-document-form',
  standalone: true,
  imports: [AppIconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <form (submit)="handleSubmit($event)" class="p-3.5 rounded-2xl bg-stone-50 border border-stone-200/80 space-y-2.5">
      <div class="flex items-center justify-between gap-2">
        <span class="text-xs font-black text-stone-800">
          {{ editingDoc() ? 'Editar Libro o Guía' : 'Subir Nuevo Material a la Biblioteca' }}
        </span>
        <span class="text-[10px] text-stone-500 font-medium">Visible para todos los equipos</span>
      </div>

      <div class="grid grid-cols-1 sm:grid-cols-4 gap-2">
        <input type="text" [value]="title()" (input)="title.set($any($event.target).value)" placeholder="Título del libro o guía *" required class="sm:col-span-2 px-3 py-1.5 rounded-xl border border-stone-200 bg-white text-xs" />
        <input type="text" [value]="author()" (input)="author.set($any($event.target).value)" placeholder="Autor / Editorial" class="px-3 py-1.5 rounded-xl border border-stone-200 bg-white text-xs" />
        <select [value]="category()" (change)="category.set($any($event.target).value)" class="px-2.5 py-1.5 rounded-xl border border-stone-200 bg-white text-xs font-medium">
          <option value="Libro / Estudio">Libro / Estudio</option>
          <option value="Guía Metodológica">Guía Metodológica</option>
          <option value="Normativa Territorial">Normativa Territorial</option>
          <option value="Material de Campo">Material de Campo</option>
        </select>
      </div>

      <div class="grid grid-cols-1 sm:grid-cols-4 gap-2">
        <input type="text" [value]="description()" (input)="description.set($any($event.target).value)" placeholder="Breve descripción del contenido..." class="sm:col-span-3 px-3 py-1.5 rounded-xl border border-stone-200 bg-white text-xs" />
        <input type="number" min="1" [value]="pages() || ''" (input)="pages.set(+$any($event.target).value || undefined)" placeholder="Páginas (opc.)" class="px-3 py-1.5 rounded-xl border border-stone-200 bg-white text-xs" />
      </div>

      <div class="grid grid-cols-1 sm:grid-cols-2 gap-2 items-center">
        <input
          type="url"
          [value]="pdfUrl().startsWith('data:') ? '' : pdfUrl()"
          (input)="pdfUrl.set($any($event.target).value); fileName.set('')"
          [placeholder]="pdfUrl().startsWith('data:') ? 'Archivo PDF cargado (' + (fileName() || 'PDF') + ')' : 'Enlace PDF / Drive (https://...) o sube archivo'"
          class="px-3 py-1.5 rounded-xl border border-stone-200 bg-white text-xs"
        />
        <input type="file" accept="application/pdf,.pdf" (change)="onFileSelected($event)" class="text-[11px] text-stone-600 file:mr-2 file:py-1 file:px-2.5 file:rounded-lg file:border-0 file:bg-stone-200 file:text-stone-800 file:font-bold cursor-pointer" />
      </div>

      <div class="flex justify-end gap-2">
        @if (editingDoc()) {
          <button type="button" (click)="cancelled.emit()" class="px-3 py-1.5 rounded-xl border border-stone-300 text-stone-700 text-xs font-bold hover:bg-stone-100 cursor-pointer">Cancelar</button>
        }
        <button type="submit" class="px-4 py-1.5 rounded-xl bg-stone-900 hover:bg-stone-800 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer">
          <app-icon [name]="editingDoc() ? 'check' : 'plus-circle'" className="w-3.5 h-3.5 text-[#E67324]" />
          <span>{{ editingDoc() ? 'Guardar Cambios' : 'Publicar en Biblioteca' }}</span>
        </button>
      </div>
    </form>
  `,
})
export class AddDocumentFormComponent {
  readonly editingDoc = input<ReferenceDoc | null>(null);
  readonly documentSaved = output<DocumentDraft>();
  readonly cancelled = output<void>();

  readonly title = signal('');
  readonly author = signal('');
  readonly category = signal('Libro / Estudio');
  readonly description = signal('');
  readonly pages = signal<number | undefined>(undefined);
  readonly pdfUrl = signal('');
  readonly fileName = signal('');

  constructor() {
    effect(() => {
      const doc = this.editingDoc();
      this.title.set(doc?.title || '');
      this.author.set(doc?.author || '');
      this.category.set(doc?.category || 'Libro / Estudio');
      this.description.set(doc?.description || '');
      this.pages.set(doc?.pages);
      this.pdfUrl.set(doc?.pdfUrl || '');
      this.fileName.set(doc?.fileName || '');
    });
  }

  onFileSelected(event: Event): void {
    const file = (event.target as HTMLInputElement).files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        this.pdfUrl.set(reader.result);
        this.fileName.set(file.name);
        if (!this.title().trim()) this.title.set(file.name.replace(/\.pdf$/i, ''));
      }
    };
    reader.readAsDataURL(file);
  }

  handleSubmit(e: Event): void {
    e.preventDefault();
    if (!this.title().trim() || !this.pdfUrl().trim()) return;
    this.documentSaved.emit({
      title: this.title().trim(),
      author: this.author().trim() || undefined,
      category: this.category(),
      description: this.description().trim() || 'Material de apoyo compartido.',
      pages: this.pages(),
      pdfUrl: this.pdfUrl().trim(),
      fileName: this.fileName().trim() || undefined,
    });
    if (!this.editingDoc()) {
      this.title.set(''); this.author.set(''); this.description.set('');
      this.pages.set(undefined); this.pdfUrl.set(''); this.fileName.set('');
    }
  }
}
