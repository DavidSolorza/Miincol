import { describe, it, expect, beforeEach } from 'vitest';
import { DocumentsLibraryService } from './documents-library.service';

describe('DocumentsLibraryService (CRUD Libros y Notas)', () => {
  let service: DocumentsLibraryService;

  beforeEach(() => {
    localStorage.clear();
    service = new DocumentsLibraryService();
  });

  it('crea, actualiza y elimina un libro junto con sus notas', () => {
    const created = service.addDocument({
      title: 'Manual de Campo',
      author: 'Misincol',
      category: 'Guía Metodológica',
      description: 'Guía base',
      pages: 12,
      pdfUrl: 'https://example.com/manual.pdf',
    });
    expect(service.documents().length).toBe(1);

    service.updateDocument(created.id, { title: 'Manual de Campo 2026', pages: 15 });
    expect(service.documents()[0].title).toBe('Manual de Campo 2026');
    expect(service.documents()[0].pages).toBe(15);

    service.addNote(created.id, 'Idea clave capítulo 1', 'Hugo', 4);
    expect(service.getNotesForDoc(created.id).length).toBe(1);
    expect(service.getNotesForDoc(created.id)[0].page).toBe(4);

    service.removeDocument(created.id);
    expect(service.documents().length).toBe(0);
    expect(service.getNotesForDoc(created.id).length).toBe(0);
  });
});
