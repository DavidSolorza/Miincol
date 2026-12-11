import { Injectable, signal } from '@angular/core';
import type { ReferenceDoc, DocumentNote, DocumentDraft } from '../domain/documents.types';

export type { ReferenceDoc, DocumentNote, DocumentDraft };

const DOCS_STORAGE_KEY = 'misincol_library_docs_v1';
const NOTES_STORAGE_KEY = 'misincol_library_notes_v1';

@Injectable({ providedIn: 'root' })
export class DocumentsLibraryService {
  readonly documents = signal<ReferenceDoc[]>(this.loadDocs());
  readonly notes = signal<DocumentNote[]>(this.loadNotes());

  private loadDocs(): ReferenceDoc[] {
    try {
      const raw = typeof localStorage !== 'undefined' ? localStorage.getItem(DOCS_STORAGE_KEY) : null;
      if (raw) return (JSON.parse(raw) as ReferenceDoc[]).filter((d) => !d.isDefault);
    } catch { /* ignore */ }
    return [];
  }

  private loadNotes(): DocumentNote[] {
    try {
      const raw = typeof localStorage !== 'undefined' ? localStorage.getItem(NOTES_STORAGE_KEY) : null;
      if (raw) return JSON.parse(raw) as DocumentNote[];
    } catch { /* ignore */ }
    return [];
  }

  private persistDocs(docs: ReferenceDoc[]): void {
    this.documents.set(docs);
    try {
      localStorage.setItem(DOCS_STORAGE_KEY, JSON.stringify(docs.filter((d) => !d.isDefault)));
    } catch { /* ignore */ }
  }

  private persistNotes(notes: DocumentNote[]): void {
    this.notes.set(notes);
    try {
      localStorage.setItem(NOTES_STORAGE_KEY, JSON.stringify(notes));
    } catch { /* ignore */ }
  }

  addDocument(doc: DocumentDraft): ReferenceDoc {
    const entry: ReferenceDoc = {
      ...doc,
      id: `doc-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      updatedAt: new Date().toISOString(),
      isDefault: false,
    };
    this.persistDocs([entry, ...this.documents()]);
    return entry;
  }

  updateDocument(id: string, patch: Partial<DocumentDraft>): void {
    const updatedAt = new Date().toISOString();
    this.persistDocs(
      this.documents().map((d) => (d.id === id ? { ...d, ...patch, updatedAt } : d))
    );
  }

  removeDocument(id: string): void {
    this.persistDocs(this.documents().filter((d) => d.id !== id));
    this.persistNotes(this.notes().filter((n) => n.docId !== id));
  }

  getNotesForDoc(docId: string): DocumentNote[] {
    return this.notes().filter((n) => n.docId === docId);
  }

  addNote(docId: string, content: string, authorName: string, page?: number): void {
    const clean = content.trim();
    if (!clean) return;
    const entry: DocumentNote = {
      id: `dnote-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      docId,
      page: page && page > 0 ? page : undefined,
      content: clean,
      authorName: authorName || 'Usuario',
      createdAt: new Date().toISOString(),
    };
    this.persistNotes([entry, ...this.notes()]);
  }

  updateNote(noteId: string, content: string): void {
    const clean = content.trim();
    if (!clean) return;
    const updatedAt = new Date().toISOString();
    this.persistNotes(
      this.notes().map((n) => (n.id === noteId ? { ...n, content: clean, updatedAt } : n))
    );
  }

  removeNote(noteId: string): void {
    this.persistNotes(this.notes().filter((n) => n.id !== noteId));
  }

  createPdfObjectUrl(pdfUrl: string): { url: string; isObjectUrl: boolean } | null {
    if (!pdfUrl || pdfUrl === '#') return null;
    if (!pdfUrl.startsWith('data:')) return { url: pdfUrl, isObjectUrl: false };
    try {
      const [header, b64] = pdfUrl.split(',');
      const mime = header.match(/data:([^;]+)/)?.[1] || 'application/pdf';
      const bin = atob(b64);
      const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      return { url: URL.createObjectURL(new Blob([bytes], { type: mime })), isObjectUrl: true };
    } catch {
      return null;
    }
  }

  downloadDocument(doc: ReferenceDoc): boolean {
    const built = this.createPdfObjectUrl(doc.pdfUrl);
    if (!built) return false;
    const safeName = (doc.fileName || doc.title || 'documento').replace(/[^\w\s.-]+/g, '').trim() || 'documento';
    const fileName = safeName.toLowerCase().endsWith('.pdf') ? safeName : `${safeName}.pdf`;
    const a = document.createElement('a');
    a.href = built.url;
    a.download = fileName;
    if (!built.isObjectUrl) a.target = '_blank';
    a.rel = 'noopener';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    if (built.isObjectUrl) setTimeout(() => URL.revokeObjectURL(built.url), 60000);
    return true;
  }
}
