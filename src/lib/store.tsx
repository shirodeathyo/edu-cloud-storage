import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import type { Bucket, Folder, Stats, UploadedFile } from './types';
import {
  deleteBucketCascade,
  deleteFile,
  deleteFolderCascade,
  getAllBuckets,
  getAllFiles,
  getAllFolders,
  putBucket,
  putFile,
  putFolder,
  clearAll,
} from './db';
import { uid } from './format';

const SEED_BUCKETS = [
  'bucket-mahasiswa',
  'bucket-dosen',
  'bucket-materi-kuliah',
  'bucket-akademik',
  'bucket-arsip-administrasi',
];

const SEED_FOLDERS: Record<string, string[]> = {
  'bucket-mahasiswa': ['Data-Mahasiswa', 'Kartu-Hasil-Studi', 'Dokumen-Pendaftaran'],
  'bucket-dosen': ['Data-Dosen', 'Kontrak-Kerja', 'Dokumen-Pengajaran'],
  'bucket-materi-kuliah': ['Semester-1', 'Semester-2', 'Semester-3'],
  'bucket-akademik': ['Kalender-Akademik', 'Kurikulum', 'Jadwal-Kuliah'],
  'bucket-arsip-administrasi': ['Surat-Masuk', 'Surat-Keluar', 'Notulen-Rapat'],
};

export interface Toast {
  id: string;
  kind: 'success' | 'error' | 'info';
  message: string;
}

interface StoreValue {
  ready: boolean;
  buckets: Bucket[];
  folders: Folder[];
  files: UploadedFile[];
  stats: Stats;
  toasts: Toast[];
  notify: (kind: Toast['kind'], message: string) => void;
  dismissToast: (id: string) => void;
  createBucket: (name: string) => Promise<boolean>;
  removeBucket: (bucketId: string) => Promise<void>;
  createFolder: (bucketId: string, parentId: string | null, name: string) => Promise<boolean>;
  removeFolder: (folderId: string) => Promise<void>;
  renameFolder: (folderId: string, name: string) => Promise<boolean>;
  uploadFiles: (bucketId: string, folderId: string | null, fileList: FileList) => Promise<void>;
  removeFile: (fileId: string) => Promise<void>;
  renameFile: (fileId: string, name: string) => Promise<boolean>;
  resetAll: () => Promise<void>;
}

const StoreContext = createContext<StoreValue | null>(null);

function childNameExists(folders: Folder[], parentId: string | null, name: string, bucketId: string): boolean {
  return folders.some(
    (f) => f.bucketId === bucketId && f.parentId === parentId && f.name.toLowerCase() === name.toLowerCase(),
  );
}

function fileNameExists(files: UploadedFile[], bucketId: string, folderId: string | null, name: string): boolean {
  return files.some(
    (f) => f.bucketId === bucketId && f.folderId === folderId && f.name.toLowerCase() === name.toLowerCase(),
  );
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [buckets, setBuckets] = useState<Bucket[]>([]);
  const [folders, setFolders] = useState<Folder[]>([]);
  const [files, setFiles] = useState<UploadedFile[]>([]);
  const [toasts, setToasts] = useState<Toast[]>([]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      let loadedBuckets = await getAllBuckets();
      if (!cancelled && loadedBuckets.length === 0) {
        for (const name of SEED_BUCKETS) {
          const bucket: Bucket = { id: uid(), name, createdAt: new Date().toISOString() };
          await putBucket(bucket);
          for (const folderName of SEED_FOLDERS[name] ?? []) {
            await putFolder({
              id: uid(),
              bucketId: bucket.id,
              parentId: null,
              name: folderName,
              createdAt: new Date().toISOString(),
            });
          }
        }
        loadedBuckets = await getAllBuckets();
      }
      if (cancelled) return;
      const [loadedFolders, loadedFiles] = await Promise.all([getAllFolders(), getAllFiles()]);
      setBuckets(loadedBuckets);
      setFolders(loadedFolders);
      setFiles(loadedFiles);
      setReady(true);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const notify = useCallback(
    (kind: Toast['kind'], message: string) => {
      const id = uid();
      setToasts((prev) => [...prev, { id, kind, message }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 4000);
    },
    [],
  );

  const createBucket = useCallback(
    async (name: string) => {
      const clean = name.trim().toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '');
      if (!clean) {
        notify('error', 'Nama bucket tidak valid.');
        return false;
      }
      if (buckets.some((b) => b.name === clean)) {
        notify('error', `Bucket "${clean}" sudah ada.`);
        return false;
      }
      const bucket: Bucket = { id: uid(), name: clean, createdAt: new Date().toISOString() };
      await putBucket(bucket);
      setBuckets((prev) => [...prev, bucket].sort((a, b) => a.name.localeCompare(b.name)));
      notify('success', `Bucket "${clean}" berhasil dibuat.`);
      return true;
    },
    [buckets, notify],
  );

  const removeBucket = useCallback(
    async (bucketId: string) => {
      await deleteBucketCascade(bucketId);
      setBuckets((prev) => prev.filter((b) => b.id !== bucketId));
      setFolders((prev) => prev.filter((f) => f.bucketId !== bucketId));
      setFiles((prev) => prev.filter((f) => f.bucketId !== bucketId));
      notify('success', 'Bucket beserta seluruh isinya berhasil dihapus.');
    },
    [notify],
  );

  const createFolder = useCallback(
    async (bucketId: string, parentId: string | null, name: string) => {
      const clean = name.trim().replace(/[/\\]+/g, '-').slice(0, 60);
      if (!clean) {
        notify('error', 'Nama folder tidak valid.');
        return false;
      }
      if (childNameExists(folders, parentId, clean, bucketId)) {
        notify('error', `Folder "${clean}" sudah ada di lokasi ini.`);
        return false;
      }
      const folder: Folder = { id: uid(), bucketId, parentId, name: clean, createdAt: new Date().toISOString() };
      await putFolder(folder);
      setFolders((prev) => [...prev, folder]);
      notify('success', `Folder "${clean}" berhasil dibuat.`);
      return true;
    },
    [folders, notify],
  );

  const removeFolder = useCallback(
    async (folderId: string) => {
      await deleteFolderCascade(folderId);
      setFolders((prev) => prev.filter((f) => f.id !== folderId && f.parentId !== folderId));
      setFiles((prev) => prev.filter((f) => f.folderId !== folderId));
      notify('success', 'Folder berhasil dihapus.');
    },
    [notify],
  );

  const renameFolder = useCallback(
    async (folderId: string, name: string) => {
      const folder = folders.find((f) => f.id === folderId);
      if (!folder) return false;
      const clean = name.trim().replace(/[/\\]+/g, '-').slice(0, 60);
      if (!clean) {
        notify('error', 'Nama folder tidak valid.');
        return false;
      }
      if (childNameExists(folders, folder.parentId, clean, folder.bucketId)) {
        notify('error', `Folder "${clean}" sudah ada di lokasi ini.`);
        return false;
      }
      const updated = { ...folder, name: clean };
      await putFolder(updated);
      setFolders((prev) => prev.map((f) => (f.id === folderId ? updated : f)));
      notify('success', 'Folder berhasil diubah namanya.');
      return true;
    },
    [folders, notify],
  );

  const uploadFiles = useCallback(
    async (bucketId: string, folderId: string | null, fileList: FileList) => {
      if (fileList.length === 0) return;
      const existing = await getAllFiles();
      const uploaded: UploadedFile[] = [];
      let skipped = 0;
      for (const file of Array.from(fileList)) {
        if (fileNameExists(existing, bucketId, folderId, file.name)) {
          skipped += 1;
          continue;
        }
        const record: UploadedFile = {
          id: uid(),
          bucketId,
          folderId,
          name: file.name,
          size: file.size,
          type: file.type || 'application/octet-stream',
          uploadedAt: new Date().toISOString(),
          blob: file,
        };
        await putFile(record);
        uploaded.push(record);
      }
      setFiles((prev) => [...prev, ...uploaded]);
      if (uploaded.length > 0) {
        notify('success', `${uploaded.length} file berhasil diunggah.`);
      }
      if (skipped > 0) {
        notify('error', `${skipped} file dilewati karena nama sudah ada di folder ini.`);
      }
    },
    [notify],
  );

  const removeFile = useCallback(
    async (fileId: string) => {
      await deleteFile(fileId);
      setFiles((prev) => prev.filter((f) => f.id !== fileId));
      notify('success', 'File berhasil dihapus.');
    },
    [notify],
  );

  const renameFile = useCallback(
    async (fileId: string, name: string) => {
      const file = files.find((f) => f.id === fileId);
      if (!file) return false;
      const clean = name.trim().replace(/[/\\]+/g, '-').slice(0, 100);
      if (!clean) {
        notify('error', 'Nama file tidak valid.');
        return false;
      }
      if (fileNameExists(files, file.bucketId, file.folderId, clean) && clean !== file.name) {
        notify('error', `File "${clean}" sudah ada di folder ini.`);
        return false;
      }
      const updated = { ...file, name: clean };
      await putFile(updated);
      setFiles((prev) => prev.map((f) => (f.id === fileId ? updated : f)));
      notify('success', 'File berhasil diubah namanya.');
      return true;
    },
    [files, notify],
  );

  const resetAll = useCallback(async () => {
    await clearAll();
    setBuckets([]);
    setFolders([]);
    setFiles([]);
    for (const name of SEED_BUCKETS) {
      const bucket: Bucket = { id: uid(), name, createdAt: new Date().toISOString() };
      await putBucket(bucket);
      for (const folderName of SEED_FOLDERS[name] ?? []) {
        await putFolder({
          id: uid(),
          bucketId: bucket.id,
          parentId: null,
          name: folderName,
          createdAt: new Date().toISOString(),
        });
      }
    }
    setBuckets(await getAllBuckets());
    setFolders(await getAllFolders());
    setFiles(await getAllFiles());
    notify('info', 'Seluruh data berhasil direset ke kondisi awal.');
  }, [notify]);

  const stats = useMemo<Stats>(
    () => ({
      totalBuckets: buckets.length,
      totalFiles: files.length,
      totalFolders: folders.length,
      usedBytes: files.reduce((sum, f) => sum + f.size, 0),
    }),
    [buckets, folders, files],
  );

  const value = useMemo<StoreValue>(
    () => ({
      ready,
      buckets,
      folders,
      files,
      stats,
      toasts,
      notify,
      dismissToast,
      createBucket,
      removeBucket,
      createFolder,
      removeFolder,
      renameFolder,
      uploadFiles,
      removeFile,
      renameFile,
      resetAll,
    }),
    [
      ready,
      buckets,
      folders,
      files,
      stats,
      toasts,
      notify,
      dismissToast,
      createBucket,
      removeBucket,
      createFolder,
      removeFolder,
      renameFolder,
      uploadFiles,
      removeFile,
      renameFile,
      resetAll,
    ],
  );

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore(): StoreValue {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used within StoreProvider');
  return ctx;
}
