import { Injectable, signal } from '@angular/core';

export interface ReferenceDoc {
  id: string;
  title: string;
  category: string;
  description: string;
  pages?: number;
  pdfUrl: string;
  uploadedBy?: string;
  isDefault?: boolean;
}

const STORAGE_KEY = 'misincol_library_docs_v1';

const DEFAULT_DOCUMENTS: ReferenceDoc[] = [
  {
    id: 'doc-pdm-base',
    title: 'Manual de Procedimientos y Etapas PDM 2026',
    category: 'Normativa Territorial',
    description: 'Guía oficial para la formulación de objetivos estratégicos, etapas de campo y asignación de presupuesto.',
    pages: 14,
    pdfUrl: '/manual_pdm_2026.pdf',
    isDefault: true,
  },
  {
    id: 'doc-etapas-guia',
    title: 'Ruta Metodológica de las 8 Etapas Misioneras',
    category: 'Metodología',
    description: 'Detalle de contacto, comunicación del evangelio, discipulado, liderazgo y desarrollo eclesial.',
    pages: 8,
    pdfUrl: '/ruta_metodologica_etapas.pdf',
    isDefault: true,
  },
];

@Injectable({ providedIn: 'root' })
export class DocumentsLibraryService {
  readonly documents = signal<ReferenceDoc[]>(this.loadDocs());

  private loadDocs(): ReferenceDoc[] {
    try {
      const raw = typeof localStorage !== 'undefined' ? localStorage.getItem(STORAGE_KEY) : null;
      if (raw) {
        const custom = (JSON.parse(raw) as ReferenceDoc[]).filter((d) => !d.isDefault);
        return [...DEFAULT_DOCUMENTS, ...custom];
      }
    } catch { /* ignore */ }
    return [...DEFAULT_DOCUMENTS];
  }

  private persist(docs: ReferenceDoc[]): void {
    this.documents.set(docs);
    try {
      const custom = docs.filter((d) => !d.isDefault);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(custom));
    } catch { /* ignore */ }
  }

  addDocument(doc: Omit<ReferenceDoc, 'id' | 'isDefault'>): void {
    const entry: ReferenceDoc = {
      ...doc,
      id: `doc-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      isDefault: false,
    };
    this.persist([entry, ...this.documents()]);
  }

  removeDocument(id: string): void {
    this.persist(this.documents().filter((d) => d.id !== id || d.isDefault));
  }
}
