import { Component, ChangeDetectionStrategy, input, output, inject, signal, effect, OnDestroy } from '@angular/core';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { AppIconComponent } from '../../../shared/components/icon/app-icon.component';
import { DocumentsLibraryService } from '../application/documents-library.service';
import type { ReferenceDoc } from '../domain/documents.types';
import { ToastService } from '../../../shared/components/toast/toast.service';
import { PdfNotesPanelComponent } from './pdf-notes-panel.component';

@Component({
  selector: 'app-pdf-reader-notes-modal',
  standalone: true,
  imports: [AppIconComponent, PdfNotesPanelComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '(document:keydown.escape)': 'doc() && closed.emit()' },
  template: `
    @if (doc()) {
      <div class="fixed inset-0 z-110 bg-stone-950/80 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4 font-['Outfit']" (click)="closed.emit()">
        <div class="bg-white w-full max-w-6xl h-[92vh] rounded-2xl shadow-2xl border border-stone-200 flex flex-col overflow-hidden" (click)="$event.stopPropagation()">
          <div class="px-4 py-3 bg-stone-900 text-white flex flex-wrap items-center justify-between gap-2 shrink-0">
            <div class="flex items-center gap-2.5 min-w-0">
              <button type="button" (click)="closed.emit()" class="px-2.5 py-1.5 rounded-xl bg-stone-800 hover:bg-stone-700 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer shrink-0">
                <app-icon name="arrow-left" className="w-3.5 h-3.5 text-[#E67324]" />
                <span>Biblioteca</span>
              </button>
              <div class="min-w-0">
                <h3 class="text-xs sm:text-sm font-extrabold truncate">{{ doc()!.title }}</h3>
                <p class="text-[10px] text-stone-300 truncate">{{ doc()!.category }} @if (doc()!.author) { · {{ doc()!.author }} }</p>
              </div>
            </div>
            <div class="flex items-center gap-2 shrink-0">
              <button type="button" (click)="downloadCurrent()" class="px-3 py-1.5 rounded-xl bg-[#8B251E] hover:bg-[#721F19] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer">
                <app-icon name="file-down" className="w-3.5 h-3.5" />
                <span>Descargar PDF</span>
              </button>
              <button type="button" (click)="openExternal()" class="px-2.5 py-1.5 rounded-xl bg-stone-800 hover:bg-stone-700 text-stone-200 text-xs font-bold inline-flex items-center gap-1 cursor-pointer" title="Abrir en nueva pestaña">
                <app-icon name="arrow-up-right" className="w-3.5 h-3.5" />
              </button>
              <button type="button" (click)="closed.emit()" class="p-1.5 rounded-xl hover:bg-stone-800 text-stone-300 cursor-pointer" title="Cerrar visor">
                <app-icon name="x" className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div class="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12">
            <div class="lg:col-span-8 bg-stone-100 h-full min-h-[45vh] relative border-b lg:border-b-0 lg:border-r border-stone-200">
              @if (safeUrl()) {
                <iframe [src]="safeUrl()!" class="w-full h-full border-0" title="Visor PDF"></iframe>
              } @else {
                <div class="h-full flex flex-col items-center justify-center p-6 text-center text-stone-500 space-y-2">
                  <app-icon name="file-text" className="w-10 h-10 text-stone-400" />
                  <p class="text-xs font-bold text-stone-700">No se pudo previsualizar este enlace directamente.</p>
                  <button type="button" (click)="openExternal()" class="px-3 py-1.5 rounded-xl bg-stone-900 text-white text-xs font-bold cursor-pointer">Abrir en nueva pestaña</button>
                </div>
              }
            </div>
            <app-pdf-notes-panel class="lg:col-span-4 h-full min-h-0 block" [doc]="doc()!" />
          </div>
        </div>
      </div>
    }
  `,
})
export class PdfReaderNotesModalComponent implements OnDestroy {
  readonly librarySvc = inject(DocumentsLibraryService);
  private readonly sanitizer = inject(DomSanitizer);
  private readonly toastSvc = inject(ToastService);

  readonly doc = input<ReferenceDoc | null>(null);
  readonly closed = output<void>();
  readonly safeUrl = signal<SafeResourceUrl | null>(null);
  private activeObjectUrl: string | null = null;

  constructor() {
    effect(() => {
      this.revokeActiveUrl();
      const d = this.doc();
      if (!d) { this.safeUrl.set(null); return; }
      const built = this.librarySvc.createPdfObjectUrl(d.pdfUrl);
      if (!built) { this.safeUrl.set(null); return; }
      if (built.isObjectUrl) this.activeObjectUrl = built.url;
      this.safeUrl.set(this.sanitizer.bypassSecurityTrustResourceUrl(built.url));
    });
  }

  ngOnDestroy(): void { this.revokeActiveUrl(); }

  private revokeActiveUrl(): void {
    if (this.activeObjectUrl) { URL.revokeObjectURL(this.activeObjectUrl); this.activeObjectUrl = null; }
  }

  downloadCurrent(): void {
    const d = this.doc();
    if (!d || !this.librarySvc.downloadDocument(d)) this.toastSvc.toast.warning('No se pudo descargar el documento.');
  }

  openExternal(): void {
    const d = this.doc();
    if (!d) return;
    const built = this.librarySvc.createPdfObjectUrl(d.pdfUrl);
    if (built) window.open(built.url, '_blank', 'noopener');
  }
}
