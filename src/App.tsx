import { useState } from 'react';
import Sidebar from '@/components/Sidebar';
import type { Page } from '@/components/Sidebar';
import ToastHost from '@/components/ToastHost';
import PromptDialog from '@/components/PromptDialog';
import DashboardPage from '@/pages/DashboardPage';
import BucketsPage from '@/pages/BucketsPage';
import BucketView from '@/pages/BucketView';
import StatsPage from '@/pages/StatsPage';
import SettingsPage from '@/pages/SettingsPage';
import { StoreProvider, useStore } from '@/lib/store';

function Shell() {
  const { ready, buckets, createBucket } = useStore();
  const [page, setPage] = useState<Page>('dashboard');
  const [openBucketId, setOpenBucketId] = useState<string | null>(null);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [newBucketOpen, setNewBucketOpen] = useState(false);

  const openBucket = (bucketId: string) => {
    setOpenBucketId(bucketId);
    setMobileNavOpen(false);
  };

  const navigate = (p: Page) => {
    setOpenBucketId(null);
    setPage(p);
  };

  let content;
  if (!ready) {
    content = (
      <div className="flex h-full items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="h-8 w-8 animate-spin rounded-full border-[3px] border-emerald-200 border-t-emerald-600" />
          <p className="text-sm font-medium text-gray-500">Memuat penyimpanan...</p>
        </div>
      </div>
    );
  } else if (openBucketId) {
    content = <BucketView bucketId={openBucketId} onBack={() => setOpenBucketId(null)} />;
  } else if (page === 'dashboard') {
    content = (
      <DashboardPage
        onNavigate={navigate}
        onOpenBucket={openBucket}
        onCreateBucket={() => setNewBucketOpen(true)}
      />
    );
  } else if (page === 'buckets') {
    content = <BucketsPage onOpenBucket={openBucket} />;
  } else if (page === 'stats') {
    content = <StatsPage />;
  } else {
    content = <SettingsPage />;
  }

  return (
    <div className="flex min-h-screen bg-gray-50">
      <Sidebar
        page={page}
        onNavigate={navigate}
        mobileOpen={mobileNavOpen}
        onMobileOpen={() => setMobileNavOpen(true)}
        onMobileClose={() => setMobileNavOpen(false)}
      />
      <main className="min-w-0 flex-1">
        <div className="mx-auto max-w-6xl px-4 py-6 pt-16 sm:px-6 lg:px-8 lg:pt-8">{content}</div>
      </main>
      <ToastHost />
      <PromptDialog
        open={newBucketOpen}
        title="Buat Bucket Baru"
        label="Nama bucket"
        placeholder="misal: bucket-seminar"
        confirmLabel="Buat Bucket"
        onConfirm={(v) => {
          void createBucket(v).then((ok) => {
            if (ok) setNewBucketOpen(false);
          });
        }}
        onCancel={() => setNewBucketOpen(false)}
      />
    </div>
  );
}

export default function App() {
  return (
    <StoreProvider>
      <Shell />
    </StoreProvider>
  );
}
