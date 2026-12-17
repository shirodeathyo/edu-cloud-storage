import { useMemo } from 'react';
import { BarChart3, Database, FileText, Folder, HardDrive } from 'lucide-react';
import { formatBytes } from '@/lib/format';
import { useStore } from '@/lib/store';

export default function StatsPage() {
  const { buckets, folders, files, stats } = useStore();

  const perBucket = useMemo(
    () =>
      buckets
        .map((b) => {
          const bFiles = files.filter((f) => f.bucketId === b.id);
          return {
            name: b.name,
            fileCount: bFiles.length,
            size: bFiles.reduce((s, f) => s + f.size, 0),
          };
        })
        .sort((a, b) => b.fileCount - a.fileCount),
    [buckets, files],
  );

  const byType = useMemo(() => {
    const map = new Map<string, number>();
    for (const f of files) {
      const ext = f.name.includes('.') ? f.name.split('.').pop()!.toUpperCase() : 'LAINNYA';
      map.set(ext, (map.get(ext) ?? 0) + 1);
    }
    return Array.from(map.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 8);
  }, [files]);

  const maxBucketFiles = Math.max(1, ...perBucket.map((b) => b.fileCount));
  const maxTypeCount = Math.max(1, ...byType.map((t) => t.count));

  const summaryCards = [
    { icon: Database, label: 'Total Bucket', value: String(stats.totalBuckets), accent: 'bg-emerald-50 text-emerald-600' },
    { icon: FileText, label: 'Total File', value: String(stats.totalFiles), accent: 'bg-sky-50 text-sky-600' },
    { icon: Folder, label: 'Total Folder', value: String(stats.totalFolders), accent: 'bg-amber-50 text-amber-600' },
    { icon: HardDrive, label: 'Total Ukuran', value: formatBytes(stats.usedBytes), accent: 'bg-violet-50 text-violet-600' },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-gray-900">Statistik Penyimpanan</h1>
        <p className="mt-1 text-sm text-gray-500">Ringkasan otomatis berdasarkan data yang tersimpan.</p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {summaryCards.map((c) => {
          const Icon = c.icon;
          return (
            <div key={c.label} className="flex items-center gap-4 rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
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

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
        <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
          <div className="flex items-center gap-2.5">
            <BarChart3 size={18} className="text-emerald-600" />
            <h2 className="text-base font-semibold text-gray-900">Distribusi File per Bucket</h2>
          </div>
          {perBucket.length === 0 ? (
            <p className="mt-6 text-sm text-gray-500">Belum ada data bucket.</p>
          ) : (
            <div className="mt-5 space-y-4">
              {perBucket.map((b) => (
                <div key={b.name}>
                  <div className="mb-1.5 flex items-center justify-between text-xs">
                    <span className="truncate font-medium text-gray-700">{b.name}</span>
                    <span className="ml-2 shrink-0 text-gray-500">
                      {b.fileCount} file · {formatBytes(b.size)}
                    </span>
                  </div>
                  <div className="h-2.5 overflow-hidden rounded-full bg-gray-100">
                    <div
                      className="h-full rounded-full bg-emerald-500 transition-all duration-500"
                      style={{ width: `${(b.fileCount / maxBucketFiles) * 100}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
          <div className="flex items-center gap-2.5">
            <FileText size={18} className="text-emerald-600" />
            <h2 className="text-base font-semibold text-gray-900">Jenis File Terbanyak</h2>
          </div>
          {byType.length === 0 ? (
            <p className="mt-6 text-sm text-gray-500">
              Belum ada file yang diunggah. Unggah file untuk melihat statistik jenis file.
            </p>
          ) : (
            <div className="mt-5 space-y-4">
              {byType.map((t) => (
                <div key={t.name}>
                  <div className="mb-1.5 flex items-center justify-between text-xs">
                    <span className="font-medium text-gray-700">.{t.name.toLowerCase()}</span>
                    <span className="text-gray-500">{t.count} file</span>
                  </div>
                  <div className="h-2.5 overflow-hidden rounded-full bg-gray-100">
                    <div
                      className="h-full rounded-full bg-sky-500 transition-all duration-500"
                      style={{ width: `${(t.count / maxTypeCount) * 100}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
