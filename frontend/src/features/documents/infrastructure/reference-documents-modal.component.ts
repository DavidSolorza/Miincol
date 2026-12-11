import { Component, ChangeDetectionStrategy, input, output, inject, computed, signal } from '@angular/core';
import { ModalComponent } from '../../../shared/components/modal.component';
import { AppIconComponent } from '../../../shared/components/icon/app-icon.component';
import { DocumentsLibraryService } from '../application/documents-library.service';
import { SecurityMatrixService } from '../../security/application/security-matrix.service';
import { AppSessionService } from '../../../app/auth/app-session.service';
import type { SystemRoleId } from '../../security/domain/security.types';
import { AddDocumentFormComponent } from './add-document-form.component';
import { ToastService } from '../../../shared/components/toast/toast.service';

@Component({
  selector: 'app-reference-documents-modal',
  standalone: true,
  imports: [ModalComponent, AppIconComponent, AddDocumentFormComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-modal
      [isOpen]="isOpen()"
      title="Biblioteca de Documentos & Guías Metodológicas"
      subtitle="Material oficial y libros de consulta rápida para obreros y líderes de campo"
      maxWidth="3xl"
      (closed)="closed.emit()"
    >
      <div class="space-y-4 text-xs font-['Outfit'] select-none">
        <div class="p-3 bg-amber-50/80 rounded-2xl border border-amber-200/70 flex items-center justify-between gap-3">
          <div class="flex items-center gap-3">
            <div class="w-8 h-8 rounded-xl bg-amber-100 text-amber-900 flex items-center justify-center shrink-0">
              <app-icon name="file-text" className="w-4 h-4 text-[#8B251E]" />
            </div>
            <div>
              <h4 class="font-bold text-stone-900 text-xs sm:text-sm">Biblioteca Institucional</h4>
              <p class="text-[11px] text-stone-600">Material disponible para todos los equipos misioneros.</p>
            </div>
          </div>
          @if (canUpload()) {
            <button
              type="button"
              (click)="showUploadForm.set(!showUploadForm())"
              class="px-3 py-1.5 rounded-xl bg-stone-900 hover:bg-stone-800 text-white font-bold text-[11px] inline-flex items-center gap-1.5 cursor-pointer shrink-0"
            >
              <app-icon name="plus" className="w-3.5 h-3.5 text-[#E67324]" />
              <span>{{ showUploadForm() ? 'Cerrar' : 'Subir Material' }}</span>
            </button>
          }
        </div>

        @if (canUpload() && showUploadForm()) {
          <app-add-document-form (documentAdded)="onDocumentAdded($event)" />
        }

        @if (librarySvc.documents().length === 0) {
          <div class="p-6 rounded-2xl border border-dashed border-stone-200 text-center text-stone-400">
            No hay documentos publicados aún en la biblioteca.
          </div>
        }
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          @for (doc of librarySvc.documents(); track doc.id) {
            <div class="bg-white p-4 rounded-2xl border border-stone-200/80 shadow-2xs hover:border-[#E67324]/50 transition flex flex-col justify-between space-y-3">
              <div class="space-y-1.5">
                <div class="flex items-center justify-between gap-2">
                  <span class="text-[9.5px] font-black uppercase tracking-wider px-2 py-0.5 rounded-md bg-stone-100 text-stone-600">
                    {{ doc.category }}
                  </span>
                  @if (doc.pages) {
                    <span class="text-[10px] text-stone-400 font-mono font-bold">{{ doc.pages }} pág.</span>
                  }
                </div>
                <h4 class="text-xs sm:text-sm font-extrabold text-stone-900 leading-snug">{{ doc.title }}</h4>
                <p class="text-[11px] text-stone-500 leading-relaxed">{{ doc.description }}</p>
              </div>

              <div class="pt-2 border-t border-stone-100 flex items-center justify-between gap-2">
                <button
                  type="button"
                  (click)="openDocument(doc.pdfUrl, doc.title)"
                  class="flex-1 py-1.5 px-3 rounded-xl bg-stone-900 hover:bg-stone-800 text-white font-bold text-[11px] text-center transition flex items-center justify-center gap-1.5 shadow-2xs cursor-pointer"
                >
                  <app-icon name="external-link" className="w-3.5 h-3.5 text-[#E67324]" />
                  <span>Abrir Documento</span>
                </button>
                @if (canUpload()) {
                  <button
                    type="button"
                    (click)="librarySvc.removeDocument(doc.id)"
                    class="p-1.5 rounded-xl border border-rose-200 text-rose-600 hover:bg-rose-50 cursor-pointer"
                    title="Eliminar documento"
                  >
                    <app-icon name="trash-2" className="w-3.5 h-3.5" />
                  </button>
                }
              </div>
            </div>
          }
        </div>
      </div>
    </app-modal>
  `,
})
export class ReferenceDocumentsModalComponent {
  readonly librarySvc = inject(DocumentsLibraryService);
  private readonly securitySvc = inject(SecurityMatrixService);
  private readonly sessionSvc = inject(AppSessionService);
  private readonly toastSvc = inject(ToastService);

  readonly isOpen = input.required<boolean>();
  readonly closed = output<void>();
  readonly showUploadForm = signal(false);

  readonly canUpload = computed(() => {
    const role = this.sessionSvc.session()?.role;
    const map: Record<string, SystemRoleId> = {
      admin: 'national_director', team: 'team_leader', member: 'team_member',
      director_general: 'director_general', administradora: 'administradora',
    };
    const sysRole = map[role || 'team_member'] || 'team_member';
    return this.securitySvc.hasPermission(sysRole, 'documents.upload');
  });

  onDocumentAdded(doc: { title: string; category: string; description: string; pdfUrl: string }): void {
    this.librarySvc.addDocument({ ...doc, uploadedBy: this.sessionSvc.session()?.userName });
    this.showUploadForm.set(false);
    this.toastSvc.toast.success(`Material "${doc.title}" publicado en la biblioteca`, 'Biblioteca');
  }

  openDocument(pdfUrl: string, title: string): void {
    if (!pdfUrl || pdfUrl === '#') { this.toastSvc.toast.warning('El archivo no tiene una URL válida.'); return; }
    if (!pdfUrl.startsWith('data:')) { window.open(pdfUrl, '_blank', 'noopener'); return; }
    try {
      const [header, b64] = pdfUrl.split(',');
      const mime = header.match(/data:([^;]+)/)?.[1] || 'application/pdf';
      const bin = atob(b64);
      const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      const blobUrl = URL.createObjectURL(new Blob([bytes], { type: mime }));
      const win = window.open(blobUrl, '_blank');
      if (!win) { const a = document.createElement('a'); a.href = blobUrl; a.download = `${title || 'documento'}.pdf`; a.click(); }
      setTimeout(() => URL.revokeObjectURL(blobUrl), 60000);
    } catch { this.toastSvc.toast.error('No se pudo abrir el documento en este dispositivo.'); }
  }
}
