export interface Bucket {
  id: string;
  name: string;
  createdAt: string;
}

export interface Folder {
  id: string;
  bucketId: string;
  parentId: string | null;
  name: string;
  createdAt: string;
}

export type StorageObjectKind = 'file' | 'folder';

export interface UploadedFile {
  id: string;
  bucketId: string;
  folderId: string | null;
  name: string;
  size: number;
  type: string;
  uploadedAt: string;
  blob: Blob;
}

export interface Stats {
  totalBuckets: number;
  totalFiles: number;
  totalFolders: number;
  usedBytes: number;
}

export const PREVIEWABLE_PREFIXES = [
  'image/',
  'video/',
  'audio/',
  'text/',
  'application/pdf',
  'application/json',
];

export function isPreviewable(type: string, name: string): boolean {
  if (PREVIEWABLE_PREFIXES.some((p) => type.startsWith(p))) return true;
  return /\.(txt|json|md|csv|log)$/i.test(name);
}
