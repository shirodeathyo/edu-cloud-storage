import { useMemo } from 'react';
import {
  ChevronRight,
  CloudUpload,
  Database,
  FileText,
  Folder,
  HardDrive,
  Layers,
  Plus,
} from 'lucide-react';
import { formatBytes } from '@/lib/format';
import { useStore } from '@/lib/store';
import type { Page } from '@/components/Sidebar';

interface DashboardPageProps {
  onNavigate: (page: Page) => void;
  onOpenBucket: (bucketId: string) => void;
  onCreateBucket: () => void;
}

const CARD_ICONS = [
  { icon: Database, label: 'Total Bucket', accent: 'bg-emerald-50 text-emerald-600' },
  { icon: FileText, label: 'Total File', accent: 'bg-sky-50 text-sky-600' },
  { icon: Folder, label: 'Total Folder', accent: 'bg-amber-50 text-amber-600' },
  { icon: HardDrive, label: 'Kapasitas Terpakai', accent: 'bg-violet-50 text-violet-600' },
];

export default function DashboardPage({ onNavigate, onOpenBucket, onCreateBucket }: DashboardPageProps) {
  const { buckets, folders, files, stats } = useStore();

  const bucketSummaries = useMemo(
    () =>
      buckets.map((b) => {
        const bFolders = folders.filter((f) => f.bucketId === b.id).length;
        const bFiles = files.filter((f) => f.bucketId === b.id);
        const size = bFiles.reduce((s, f) => s + f.size, 0);
        return { bucket: b, folderCount: bFolders, fileCount: bFiles.length, size };
      }),
    [buckets, folders, files],
  );

  const cards = [
    { ...CARD_ICONS[0], value: String(stats.totalBuckets) },
    { ...CARD_ICONS[1], value: String(stats.totalFiles) },
    { ...CARD_ICONS[2], value: String(stats.totalFolders) },
    { ...CARD_ICONS[3], value: formatBytes(stats.usedBytes) },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-gray-900">Dashboard</h1>
        <p className="mt-1 text-sm text-gray-500">
          Ringkasan penyimpanan dokumen akademik pada {stats.totalBuckets} bucket.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map((c) => {
          const Icon = c.icon;
          return (
            <div
              key={c.label}
              className="flex items-center gap-4 rounded-2xl border border-gray-200 bg-white p-5 shadow-sm transition hover:shadow-md"
            >
              <div className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ${c.accent}`}>
                <Icon size={22} />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-medium text-gray-500">{c.label}</p>
                <p className="mt-0.5 truncate text-xl font-bold text-gray-900">{c.value}</p>
              </div>
            </div>
          );
        })}
      </div>

      <div className="rounded-2xl border border-gray-200 bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-100 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <Layers size={18} className="text-emerald-600" />
            <h2 className="text-base font-semibold text-gray-900">Daftar Bucket</h2>
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => onNavigate('buckets')}
              className="rounded-lg border border-gray-200 px-3.5 py-2 text-sm font-medium text-gray-700 transition hover:bg-gray-50"
            >
              Kelola Bucket
            </button>
            <button
              onClick={onCreateBucket}
              className="flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-2 text-sm font-semibold text-white transition hover:bg-emerald-700"
            >
              <Plus size={16} />
              Bucket Baru
            </button>
          </div>
        </div>

        {bucketSummaries.length === 0 ? (
          <div className="flex flex-col items-center px-6 py-14 text-center">
            <CloudUpload size={44} className="text-gray-300" />
            <p className="mt-3 text-sm text-gray-500">Belum ada bucket. Buat bucket pertama Anda.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 p-5 md:grid-cols-2 xl:grid-cols-3">
            {bucketSummaries.map(({ bucket, folderCount, fileCount, size }) => (
              <button
                key={bucket.id}
                onClick={() => onOpenBucket(bucket.id)}
                className="group flex flex-col rounded-xl border border-gray-200 bg-white p-4 text-left transition hover:border-emerald-300 hover:shadow-md"
              >
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
                    <Database size={18} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-gray-900">{bucket.name}</p>
                    <p className="text-xs text-gray-400">
                      {fileCount} file · {folderCount} folder
                    </p>
                  </div>
                  <ChevronRight
                    size={18}
                    className="shrink-0 text-gray-300 transition group-hover:translate-x-0.5 group-hover:text-emerald-500"
                  />
                </div>
                <div className="mt-3 border-t border-gray-100 pt-3">
                  <p className="text-xs font-medium text-gray-500">
                    Kapasitas: <span className="font-semibold text-emerald-600">{formatBytes(size)}</span>
                  </p>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
