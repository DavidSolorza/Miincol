export interface ReferenceDoc {
  id: string;
  title: string;
  author?: string;
  category: string;
  description: string;
  pages?: number;
  pdfUrl: string;
  fileName?: string;
  uploadedBy?: string;
  updatedAt?: string;
  isDefault?: boolean;
}

export interface DocumentNote {
  id: string;
  docId: string;
  page?: number;
  content: string;
  authorName: string;
  createdAt: string;
  updatedAt?: string;
}

export type DocumentDraft = Omit<ReferenceDoc, 'id' | 'isDefault' | 'updatedAt'>;
