import { Component, ChangeDetectionStrategy, output, signal } from '@angular/core';
import { AppIconComponent } from '../../../shared/components/icon/app-icon.component';
import type { ReferenceDoc } from '../application/documents-library.service';

@Component({
  selector: 'app-add-document-form',
  standalone: true,
  imports: [AppIconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <form (submit)="handleSubmit($event)" class="p-3.5 rounded-2xl bg-stone-50 border border-stone-200/80 space-y-2.5">
      <div class="flex items-center justify-between">
        <span class="text-xs font-black text-stone-800">Subir Nuevo Material a la Biblioteca</span>
        <span class="text-[10px] text-stone-500 font-medium">Visible para todos los equipos</span>
      </div>

      <div class="grid grid-cols-1 sm:grid-cols-3 gap-2">
        <input
          type="text"
          [value]="title()"
          (input)="title.set($any($event.target).value)"
          placeholder="Título del libro, guía o documento *"
          required
          class="sm:col-span-2 px-3 py-1.5 rounded-xl border border-stone-200 bg-white text-xs"
        />
        <select
          [value]="category()"
          (change)="category.set($any($event.target).value)"
          class="px-2.5 py-1.5 rounded-xl border border-stone-200 bg-white text-xs font-medium"
        >
          <option value="Libro / Estudio">Libro / Estudio</option>
          <option value="Normativa Territorial">Normativa Territorial</option>
          <option value="Metodología">Metodología</option>
          <option value="Material de Campo">Material de Campo</option>
        </select>
      </div>

      <input
        type="text"
        [value]="description()"
        (input)="description.set($any($event.target).value)"
        placeholder="Breve descripción del contenido..."
        class="w-full px-3 py-1.5 rounded-xl border border-stone-200 bg-white text-xs"
      />

      <div class="grid grid-cols-1 sm:grid-cols-2 gap-2 items-center">
        <input
          type="url"
          [value]="pdfUrl()"
          (input)="pdfUrl.set($any($event.target).value)"
          placeholder="Enlace PDF / Drive (https://...) o sube un archivo"
          class="px-3 py-1.5 rounded-xl border border-stone-200 bg-white text-xs"
        />
        <input
          type="file"
          accept="application/pdf,.pdf"
          (change)="onFileSelected($event)"
          class="text-[11px] text-stone-600 file:mr-2 file:py-1 file:px-2.5 file:rounded-lg file:border-0 file:bg-stone-200 file:text-stone-800 file:font-bold cursor-pointer"
        />
      </div>

      <div class="flex justify-end">
        <button
          type="submit"
          class="px-4 py-1.5 rounded-xl bg-stone-900 hover:bg-stone-800 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
        >
          <app-icon name="plus-circle" className="w-3.5 h-3.5 text-[#E67324]" />
          <span>Publicar en Biblioteca</span>
        </button>
      </div>
    </form>
  `,
})
export class AddDocumentFormComponent {
  readonly documentAdded = output<Omit<ReferenceDoc, 'id' | 'isDefault'>>();

  readonly title = signal('');
  readonly category = signal('Libro / Estudio');
  readonly description = signal('');
  readonly pdfUrl = signal('');

  onFileSelected(event: Event): void {
    const file = (event.target as HTMLInputElement).files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        this.pdfUrl.set(reader.result);
        if (!this.title().trim()) this.title.set(file.name.replace(/\.pdf$/i, ''));
      }
    };
    reader.readAsDataURL(file);
  }

  handleSubmit(e: Event): void {
    e.preventDefault();
    if (!this.title().trim() || !this.pdfUrl().trim()) return;
    this.documentAdded.emit({
      title: this.title().trim(),
      category: this.category(),
      description: this.description().trim() || 'Material de apoyo ministerial compartido.',
      pdfUrl: this.pdfUrl().trim(),
    });
    this.title.set('');
    this.description.set('');
    this.pdfUrl.set('');
  }
}
