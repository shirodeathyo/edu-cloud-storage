import { useMemo, useState } from 'react';
import {
  ChevronRight,
  Database,
  FileText,
  Folder,
  HardDrive,
  Pencil,
  Plus,
  Trash2,
} from 'lucide-react';
import { formatBytes } from '@/lib/format';
import { useStore } from '@/lib/store';
import ConfirmDialog from '@/components/ConfirmDialog';
import PromptDialog from '@/components/PromptDialog';

interface BucketsPageProps {
  onOpenBucket: (bucketId: string) => void;
}

export default function BucketsPage({ onOpenBucket }: BucketsPageProps) {
  const { buckets, folders, files, createBucket, removeBucket } = useStore();
  const [showCreate, setShowCreate] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<{ id: string; name: string } | null>(null);

  const summaries = useMemo(
    () =>
      buckets.map((b) => {
        const bFolders = folders.filter((f) => f.bucketId === b.id).length;
        const bFiles = files.filter((f) => f.bucketId === b.id);
        return {
          bucket: b,
          folderCount: bFolders,
          fileCount: bFiles.length,
          size: bFiles.reduce((s, f) => s + f.size, 0),
        };
      }),
    [buckets, folders, files],
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-gray-900">Daftar Bucket</h1>
          <p className="mt-1 text-sm text-gray-500">
            Kelola {buckets.length} bucket penyimpanan dokumen akademik.
          </p>
        </div>
        <button
          onClick={() => setShowCreate(true)}
          className="flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700"
        >
          <Plus size={16} />
          Bucket Baru
        </button>
      </div>

      {summaries.length === 0 ? (
        <div className="flex flex-col items-center rounded-2xl border border-dashed border-gray-300 bg-white px-6 py-16 text-center">
          <Database size={44} className="text-gray-300" />
          <p className="mt-3 text-sm text-gray-500">Belum ada bucket. Buat bucket pertama Anda.</p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
          <div className="hidden grid-cols-[1fr_90px_90px_140px_120px] gap-4 border-b border-gray-100 bg-gray-50/60 px-5 py-3 text-xs font-semibold uppercase tracking-wide text-gray-500 md:grid">
            <span>Nama Bucket</span>
            <span className="text-center">File</span>
            <span className="text-center">Folder</span>
            <span>Kapasitas</span>
            <span className="text-right">Aksi</span>
          </div>
          <div className="divide-y divide-gray-100">
            {summaries.map(({ bucket, folderCount, fileCount, size }) => (
              <div
                key={bucket.id}
                className="grid grid-cols-1 items-center gap-3 px-5 py-4 transition hover:bg-gray-50/60 md:grid-cols-[1fr_90px_90px_140px_120px] md:gap-4"
              >
                <button
                  onClick={() => onOpenBucket(bucket.id)}
                  className="flex items-center gap-3 text-left"
                >
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
                    <Database size={18} />
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-gray-900">{bucket.name}</p>
                    <p className="text-xs text-gray-400 md:hidden">
                      {fileCount} file · {folderCount} folder · {formatBytes(size)}
                    </p>
                  </div>
                  <ChevronRight size={16} className="shrink-0 text-gray-300" />
                </button>
                <span className="hidden items-center justify-center gap-1.5 text-sm text-gray-600 md:flex">
                  <FileText size={14} className="text-gray-400" />
                  {fileCount}
                </span>
                <span className="hidden items-center justify-center gap-1.5 text-sm text-gray-600 md:flex">
                  <Folder size={14} className="text-gray-400" />
                  {folderCount}
                </span>
                <span className="hidden items-center gap-1.5 text-sm font-medium text-gray-700 md:flex">
                  <HardDrive size={14} className="text-gray-400" />
                  {formatBytes(size)}
                </span>
                <div className="flex justify-end gap-1.5">
                  <button
                    onClick={() => onOpenBucket(bucket.id)}
                    className="rounded-lg border border-gray-200 p-2 text-gray-500 transition hover:border-emerald-300 hover:text-emerald-600"
                    title="Buka bucket"
                  >
                    <ChevronRight size={15} />
                  </button>
                  <button
                    onClick={() => setDeleteTarget({ id: bucket.id, name: bucket.name })}
                    className="rounded-lg border border-gray-200 p-2 text-gray-500 transition hover:border-red-300 hover:text-red-600"
                    title="Hapus bucket"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <PromptDialog
        open={showCreate}
        title="Buat Bucket Baru"
        label="Nama bucket"
        placeholder="misal: bucket-seminar"
        confirmLabel="Buat Bucket"
        onConfirm={(v) => {
          void createBucket(v).then((ok) => {
            if (ok) setShowCreate(false);
          });
        }}
        onCancel={() => setShowCreate(false)}
      />

      <ConfirmDialog
        open={deleteTarget !== null}
        title="Hapus Bucket"
        message={`Seluruh folder dan file di dalam bucket "${deleteTarget?.name ?? ''}" akan dihapus secara permanen. Lanjutkan?`}
        onConfirm={() => {
          if (deleteTarget) void removeBucket(deleteTarget.id);
          setDeleteTarget(null);
        }}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
