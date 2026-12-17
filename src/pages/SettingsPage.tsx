import { useState } from 'react';
import { Cloud, Database, Info, Trash2 } from 'lucide-react';
import { useStore } from '@/lib/store';
import ConfirmDialog from '@/components/ConfirmDialog';

export default function SettingsPage() {
  const { stats, resetAll } = useStore();
  const [confirmReset, setConfirmReset] = useState(false);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-gray-900">Pengaturan</h1>
        <p className="mt-1 text-sm text-gray-500">Kelola preferensi penyimpanan aplikasi.</p>
      </div>

      <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
            <Cloud size={20} />
          </div>
          <div>
            <h2 className="text-base font-semibold text-gray-900">Tentang Aplikasi</h2>
            <p className="mt-1 max-w-2xl text-sm leading-relaxed text-gray-600">
              EDU CLOUD STORAGE adalah simulasi sistem penyimpanan dokumen berbasis cloud untuk institusi
              pendidikan. Seluruh data disimpan secara lokal di perangkat Anda menggunakan IndexedDB,
              sehingga tetap tersedia setelah halaman di-refresh.
            </p>
          </div>
        </div>
        <div className="mt-5 grid grid-cols-2 gap-4 border-t border-gray-100 pt-5 sm:grid-cols-3">
          <div className="flex items-center gap-2.5">
            <Database size={16} className="text-gray-400" />
            <div>
              <p className="text-xs text-gray-500">Bucket</p>
              <p className="text-sm font-semibold text-gray-900">{stats.totalBuckets}</p>
            </div>
          </div>
          <div className="flex items-center gap-2.5">
            <Info size={16} className="text-gray-400" />
            <div>
              <p className="text-xs text-gray-500">File tersimpan</p>
              <p className="text-sm font-semibold text-gray-900">{stats.totalFiles}</p>
            </div>
          </div>
          <div className="flex items-center gap-2.5">
            <Info size={16} className="text-gray-400" />
            <div>
              <p className="text-xs text-gray-500">Kapasitas terpakai</p>
              <p className="text-sm font-semibold text-gray-900">
                {(stats.usedBytes / (1024 * 1024)).toFixed(2)} MB
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="rounded-2xl border border-red-200 bg-red-50/50 p-6">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-red-100 text-red-600">
            <Trash2 size={20} />
          </div>
          <div className="min-w-0 flex-1">
            <h2 className="text-base font-semibold text-gray-900">Reset Seluruh Data</h2>
            <p className="mt-1 text-sm text-gray-600">
              Menghapus semua bucket, folder, dan file, lalu mengembalikan 5 bucket default beserta
              struktur foldernya. Tindakan ini tidak dapat dibatalkan.
            </p>
            <button
              onClick={() => setConfirmReset(true)}
              className="mt-4 rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-red-700"
            >
              Reset Data
            </button>
          </div>
        </div>
      </div>

      <ConfirmDialog
        open={confirmReset}
        title="Reset Seluruh Data"
        message="Semua bucket, folder, dan file yang Anda simpan akan dihapus permanen dan dikembalikan ke kondisi awal. Lanjutkan?"
        confirmLabel="Reset Sekarang"
        onConfirm={() => {
          void resetAll();
          setConfirmReset(false);
        }}
        onCancel={() => setConfirmReset(false)}
      />
    </div>
  );
}
