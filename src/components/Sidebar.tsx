import { Cloud, Database, FolderTree, LayoutDashboard, Menu, Settings, X } from 'lucide-react';
import { formatBytes } from '@/lib/format';
import { useStore } from '@/lib/store';

export type Page = 'dashboard' | 'buckets' | 'stats' | 'settings';

interface SidebarProps {
  page: Page;
  onNavigate: (page: Page) => void;
  mobileOpen: boolean;
  onMobileOpen: () => void;
  onMobileClose: () => void;
}

const NAV_ITEMS: { id: Page; label: string; icon: typeof LayoutDashboard }[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'buckets', label: 'Daftar Bucket', icon: Database },
  { id: 'stats', label: 'Statistik Penyimpanan', icon: FolderTree },
  { id: 'settings', label: 'Pengaturan', icon: Settings },
];

export default function Sidebar({ page, onNavigate, mobileOpen, onMobileOpen, onMobileClose }: SidebarProps) {
  const { buckets, stats } = useStore();

  const handleNavigate = (p: Page) => {
    onNavigate(p);
    onMobileClose();
  };

  const content = (
    <div className="flex h-full flex-col bg-white border-r border-gray-200">
      <div className="flex items-center gap-3 px-5 py-5">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-600 shadow-sm shadow-emerald-600/30">
          <Cloud size={20} className="text-white" />
        </div>
        <div className="min-w-0">
          <h1 className="truncate text-sm font-bold tracking-tight text-gray-900">EDU CLOUD STORAGE</h1>
          <p className="text-[11px] font-medium text-emerald-600">Sistem Penyimpanan Akademik</p>
        </div>
        <button
          onClick={onMobileClose}
          className="ml-auto rounded-lg p-1.5 text-gray-500 hover:bg-gray-100 lg:hidden"
          aria-label="Tutup menu"
        >
          <X size={18} />
        </button>
      </div>

      <nav className="flex-1 space-y-1 px-3 py-3">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = page === item.id;
          return (
            <button
              key={item.id}
              onClick={() => handleNavigate(item.id)}
              className={`flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
                active
                  ? 'bg-emerald-50 text-emerald-700'
                  : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
              }`}
            >
              <Icon size={18} className={active ? 'text-emerald-600' : 'text-gray-400'} />
              {item.label}
            </button>
          );
        })}
      </nav>

      <div className="border-t border-gray-100 p-4">
        <div className="rounded-xl bg-gradient-to-br from-emerald-600 to-emerald-700 p-4 text-white shadow-sm shadow-emerald-600/20">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-emerald-100">
            Total Penyimpanan
          </p>
          <p className="mt-1 text-xl font-bold">{formatBytes(stats.usedBytes)}</p>
          <div className="mt-3 flex items-center justify-between border-t border-emerald-500/40 pt-3 text-xs">
            <span className="text-emerald-100">{buckets.length} Bucket</span>
            <span className="text-emerald-100">{stats.totalFiles} File</span>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <>
      <button
        onClick={onMobileOpen}
        className="fixed left-4 top-4 z-40 rounded-lg border border-gray-200 bg-white p-2 text-gray-600 shadow-sm lg:hidden"
        aria-label="Buka menu"
      >
        <Menu size={20} />
      </button>
      <aside className="hidden w-64 shrink-0 lg:block">
        <div className="fixed inset-y-0 left-0 w-64">{content}</div>
      </aside>
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-gray-900/50 animate-fade-in" onClick={onMobileClose} />
          <div className="absolute inset-y-0 left-0 w-72 animate-slide-in">{content}</div>
        </div>
      )}
    </>
  );
}
