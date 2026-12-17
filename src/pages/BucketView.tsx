import { useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ChevronRight,
  Download,
  Eye,
  File as FileIcon,
  FileText,
  Folder,
  FolderPlus,
  HardDrive,
  Home,
  Image,
  Music,
  MoreVertical,
  Pencil,
  Search,
  Trash2,
  Upload,
  Video,
  X,
} from 'lucide-react';
import { formatBytes, fileExtension, formatDate } from '@/lib/format';
import { isPreviewable } from '@/lib/types';
import type { Folder as FolderType, UploadedFile } from '@/lib/types';
import { useStore } from '@/lib/store';
import ConfirmDialog from '@/components/ConfirmDialog';
import PromptDialog from '@/components/PromptDialog';

interface BucketViewProps {
  bucketId: string;
  onBack: () => void;
}

function iconForFile(file: UploadedFile) {
  if (file.type.startsWith('image/')) return { Icon: Image, cls: 'bg-sky-50 text-sky-600' };
  if (file.type.startsWith('video/')) return { Icon: Video, cls: 'bg-rose-50 text-rose-600' };
  if (file.type.startsWith('audio/')) return { Icon: Music, cls: 'bg-amber-50 text-amber-600' };
  if (file.type.startsWith('text/') || /\.(txt|json|md|csv|log)$/i.test(file.name))
    return { Icon: FileText, cls: 'bg-emerald-50 text-emerald-600' };
  return { Icon: FileIcon, cls: 'bg-gray-100 text-gray-500' };
}

function FilePreview({
  file,
  url,
  onClose,
}: {
  file: UploadedFile;
  url: string;
  onClose: () => void;
}) {
  return (
    <div
      className="fixed inset-0 z-[90] flex flex-col bg-gray-900/70 animate-fade-in"
      onClick={onClose}
    >
      <div className="flex items-center justify-between border-b border-white/10 px-5 py-3">
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-white">{file.name}</p>
          <p className="text-xs text-gray-300">
            {formatBytes(file.size)} · {fileExtension(file.name)}
          </p>
        </div>
        <button
          onClick={onClose}
          className="rounded-lg p-2 text-gray-300 transition hover:bg-white/10 hover:text-white"
          aria-label="Tutup pratinjau"
        >
          <X size={20} />
        </button>
      </div>
      <div className="flex flex-1 items-center justify-center overflow-auto p-4" onClick={(e) => e.stopPropagation()}>
        {file.type.startsWith('image/') ? (
          <img src={url} alt={file.name} className="max-h-full max-w-full rounded-lg shadow-2xl" />
        ) : file.type.startsWith('video/') ? (
          <video src={url} controls className="max-h-full max-w-full rounded-lg shadow-2xl" />
        ) : file.type.startsWith('audio/') ? (
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
            <p className="mb-4 truncate text-center text-sm font-medium text-gray-900">{file.name}</p>
            <audio src={url} controls className="w-full" />
          </div>
        ) : file.type === 'application/pdf' ? (
          <iframe src={url} title={file.name} className="h-full w-full max-w-4xl rounded-lg bg-white shadow-2xl" />
        ) : (
          <div className="w-full max-w-2xl">
            <iframe src={url} title={file.name} className="h-96 w-full rounded-lg bg-white shadow-2xl" />
          </div>
        )}
      </div>
    </div>
  );
}

export default function BucketView({ bucketId, onBack }: BucketViewProps) {
  const { buckets, folders, files, createFolder, removeFolder, renameFolder, uploadFiles, removeFile, renameFile, removeBucket, notify } =
    useStore();
  const bucket = buckets.find((b) => b.id === bucketId);
  const [currentFolderId, setCurrentFolderId] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [menuOpenId, setMenuOpenId] = useState<string | null>(null);
  const [preview, setPreview] = useState<{ file: UploadedFile; url: string } | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<
    { kind: 'folder' | 'file' | 'bucket'; id: string; name: string } | null
  >(null);
  const [renameTarget, setRenameTarget] = useState<{ kind: 'folder' | 'file'; id: string; name: string } | null>(null);
  const [newFolderOpen, setNewFolderOpen] = useState(false);
  const uploadRef = useRef<HTMLInputElement>(null);

  const currentFolder = folders.find((f) => f.id === currentFolderId) ?? null;

  const breadcrumbs = useMemo(() => {
    const chain: FolderType[] = [];
    let f = currentFolder;
    while (f) {
      chain.unshift(f);
      f = folders.find((x) => x.id === f!.parentId) ?? null;
    }
    return chain;
  }, [currentFolder, folders]);

  const folderPath = breadcrumbs.map((f) => f.name).join('/');

  const childFolders = useMemo(
    () =>
      folders
        .filter((f) => f.bucketId === bucketId && f.parentId === currentFolderId)
        .sort((a, b) => a.name.localeCompare(b.name)),
    [folders, bucketId, currentFolderId],
  );

  const folderFiles = useMemo(
    () =>
      files
        .filter((f) => f.bucketId === bucketId && f.folderId === currentFolderId)
        .sort((a, b) => a.name.localeCompare(b.name)),
    [files, bucketId, currentFolderId],
  );

  const searchResults = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return null;
    return files.filter((f) => f.bucketId === bucketId && f.name.toLowerCase().includes(q));
  }, [files, bucketId, search]);

  const bucketStats = useMemo(() => {
    const bFiles = files.filter((f) => f.bucketId === bucketId);
    return {
      count: bFiles.length,
      size: bFiles.reduce((s, f) => s + f.size, 0),
    };
  }, [files, bucketId]);

  if (!bucket) {
    return (
      <div className="rounded-2xl border border-gray-200 bg-white p-10 text-center text-sm text-gray-500">
        Bucket tidak ditemukan.
      </div>
    );
  }

  const handleUpload = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    await uploadFiles(bucketId, currentFolderId, fileList);
    if (uploadRef.current) uploadRef.current.value = '';
  };

  const openPreview = (file: UploadedFile) => {
    const url = URL.createObjectURL(file.blob);
    setPreview({ file, url });
  };

  const closePreview = () => {
    if (preview) URL.revokeObjectURL(preview.url);
    setPreview(null);
  };

  const handleDownload = (file: UploadedFile) => {
    const url = URL.createObjectURL(file.blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = file.name;
    a.click();
    URL.revokeObjectURL(url);
    notify('success', `File "${file.name}" berhasil diunduh.`);
  };

  const listFolderCount = (id: string) =>
    folders.filter((f) => f.bucketId === bucketId && f.parentId === id).length;

  const renderFileRow = (file: UploadedFile) => {
    const { Icon, cls } = iconForFile(file);
    return (
      <div
        key={file.id}
        className="group flex items-center gap-3 px-5 py-3 transition hover:bg-gray-50/70"
      >
        <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${cls}`}>
          <Icon size={18} />
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium text-gray-900">{file.name}</p>
          <p className="text-xs text-gray-400">
            {formatBytes(file.size)} · {fileExtension(file.name)} · Diunggah {formatDate(file.uploadedAt)}
          </p>
        </div>
        <span className="hidden truncate text-xs text-gray-400 sm:block sm:max-w-[180px]">
          {file.folderId ? folders.find((f) => f.id === file.folderId)?.name ?? '-' : 'Root'}
        </span>
        <div className="relative">
          <button
            onClick={() => setMenuOpenId(menuOpenId === file.id ? null : file.id)}
            className="rounded-lg p-2 text-gray-400 transition hover:bg-gray-100 hover:text-gray-700"
            aria-label="Menu file"
          >
            <MoreVertical size={16} />
          </button>
          {menuOpenId === file.id && (
            <>
              <div className="fixed inset-0 z-20" onClick={() => setMenuOpenId(null)} />
              <div className="absolute right-0 top-full z-30 mt-1 w-48 overflow-hidden rounded-xl border border-gray-200 bg-white py-1 shadow-xl">
                {isPreviewable(file.type, file.name) && (
                  <button
                    onClick={() => {
                      setMenuOpenId(null);
                      openPreview(file);
                    }}
                    className="flex w-full items-center gap-2.5 px-3.5 py-2 text-sm text-gray-700 transition hover:bg-gray-50"
                  >
                    <Eye size={15} className="text-gray-400" />
                    Preview
                  </button>
                )}
                <button
                  onClick={() => {
                    setMenuOpenId(null);
                    handleDownload(file);
                  }}
                  className="flex w-full items-center gap-2.5 px-3.5 py-2 text-sm text-gray-700 transition hover:bg-gray-50"
                >
                  <Download size={15} className="text-gray-400" />
                  Download
                </button>
                <button
                  onClick={() => {
                    setMenuOpenId(null);
                    setRenameTarget({ kind: 'file', id: file.id, name: file.name });
                  }}
                  className="flex w-full items-center gap-2.5 px-3.5 py-2 text-sm text-gray-700 transition hover:bg-gray-50"
                >
                  <Pencil size={15} className="text-gray-400" />
                  Rename
                </button>
                <button
                  onClick={() => {
                    setMenuOpenId(null);
                    setConfirmDelete({ kind: 'file', id: file.id, name: file.name });
                  }}
                  className="flex w-full items-center gap-2.5 px-3.5 py-2 text-sm text-red-600 transition hover:bg-red-50"
                >
                  <Trash2 size={15} />
                  Hapus
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    );
  };

  const renderFolderRow = (folder: FolderType) => (
    <div key={folder.id} className="group flex items-center gap-3 px-5 py-3 transition hover:bg-gray-50/70">
      <button
        onClick={() => {
          setCurrentFolderId(folder.id);
          setSearch('');
        }}
        className="flex min-w-0 flex-1 items-center gap-3 text-left"
      >
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-amber-50 text-amber-500">
          <Folder size={18} />
        </div>
        <div className="min-w-0">
          <p className="truncate text-sm font-medium text-gray-900">{folder.name}</p>
          <p className="text-xs text-gray-400">
            {listFolderCount(folder.id)} subfolder · dibuat {formatDate(folder.createdAt)}
          </p>
        </div>
        <ChevronRight size={16} className="shrink-0 text-gray-300 group-hover:text-emerald-500" />
      </button>
      <div className="flex shrink-0 items-center gap-1">
        <button
          onClick={() => setRenameTarget({ kind: 'folder', id: folder.id, name: folder.name })}
          className="rounded-lg p-2 text-gray-400 transition hover:bg-gray-100 hover:text-gray-700"
          title="Rename folder"
        >
          <Pencil size={15} />
        </button>
        <button
          onClick={() => setConfirmDelete({ kind: 'folder', id: folder.id, name: folder.name })}
          className="rounded-lg p-2 text-gray-400 transition hover:bg-red-50 hover:text-red-600"
          title="Hapus folder"
        >
          <Trash2 size={15} />
        </button>
      </div>
    </div>
  );

  const isEmpty = searchResults
    ? searchResults.length === 0
    : childFolders.length === 0 && folderFiles.length === 0;

  return (
    <div className="space-y-5">
      <input
        ref={uploadRef}
        type="file"
        multiple
        hidden
        onChange={(e) => void handleUpload(e.target.files)}
      />

      <div className="flex flex-wrap items-center gap-3">
        <button
          onClick={onBack}
          className="flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm font-medium text-gray-700 transition hover:bg-gray-50"
        >
          <ArrowLeft size={15} />
          Kembali
        </button>
        <div className="min-w-0">
          <h1 className="truncate text-2xl font-bold tracking-tight text-gray-900">{bucket.name}</h1>
          <p className="mt-0.5 text-xs text-gray-500">
            {bucketStats.count} file · {formatBytes(bucketStats.size)} terpakai
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2.5">
        <div className="relative min-w-[200px] flex-1 sm:max-w-xs">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari file di bucket ini..."
            className="w-full rounded-lg border border-gray-300 bg-white py-2.5 pl-9 pr-3 text-sm text-gray-900 outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
          />
        </div>
        <button
          onClick={() => setNewFolderOpen(true)}
          className="flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-3.5 py-2.5 text-sm font-medium text-gray-700 transition hover:border-emerald-300 hover:text-emerald-700"
        >
          <FolderPlus size={16} />
          Folder Baru
        </button>
        <button
          onClick={() => uploadRef.current?.click()}
          className="flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700"
        >
          <Upload size={16} />
          Upload File
        </button>
        <button
          onClick={() => setConfirmDelete({ kind: 'bucket', id: bucketId, name: bucket.name })}
          className="flex items-center gap-1.5 rounded-lg border border-red-200 bg-white px-3.5 py-2.5 text-sm font-medium text-red-600 transition hover:bg-red-50"
        >
          <Trash2 size={16} />
          Hapus Bucket
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm shadow-sm">
        <Home size={14} className="text-gray-400" />
        <button
          onClick={() => setCurrentFolderId(null)}
          className={`rounded px-1.5 py-0.5 font-medium transition hover:text-emerald-600 ${
            currentFolderId === null ? 'text-emerald-600' : 'text-gray-600'
          }`}
        >
          {bucket.name}
        </button>
        {breadcrumbs.map((f) => (
          <span key={f.id} className="flex items-center gap-1.5">
            <ChevronRight size={13} className="text-gray-300" />
            <button
              onClick={() => setCurrentFolderId(f.id)}
              className="rounded px-1.5 py-0.5 font-medium text-gray-600 transition hover:text-emerald-600"
            >
              {f.name}
            </button>
          </span>
        ))}
      </div>

      <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
        {isEmpty ? (
          <div className="flex flex-col items-center px-6 py-16 text-center">
            <Folder size={44} className="text-gray-300" />
            <p className="mt-3 text-sm text-gray-500">
              {searchResults
                ? 'File tidak ditemukan'
                : 'Folder ini kosong. Unggah file atau buat folder baru.'}
            </p>
          </div>
        ) : (
          <div className="divide-y divide-gray-100">
            {searchResults ? (
              <>
                <div className="bg-gray-50/60 px-5 py-2.5 text-xs font-semibold uppercase tracking-wide text-gray-500">
                  Hasil pencarian: {searchResults.length} file
                </div>
                {searchResults.map(renderFileRow)}
              </>
            ) : (
              <>
                {childFolders.length > 0 && (
                  <div className="bg-gray-50/60 px-5 py-2.5 text-xs font-semibold uppercase tracking-wide text-gray-500">
                    Folder
                  </div>
                )}
                {childFolders.map(renderFolderRow)}
                {folderFiles.length > 0 && (
                  <div className="bg-gray-50/60 px-5 py-2.5 text-xs font-semibold uppercase tracking-wide text-gray-500">
                    File
                  </div>
                )}
                {folderFiles.map(renderFileRow)}
              </>
            )}
          </div>
        )}
      </div>

      <p className="flex items-center gap-1.5 text-xs text-gray-400">
        <HardDrive size={13} />
        Lokasi penyimpanan saat ini: {bucket.name}
        {folderPath ? `/${folderPath}` : '/ (root)'}
      </p>

      <PromptDialog
        open={newFolderOpen}
        title="Buat Folder Baru"
        label="Nama folder"
        placeholder="misal: Dokumen-Pendaftaran"
        confirmLabel="Buat Folder"
        onConfirm={(v) => {
          void createFolder(bucketId, currentFolderId, v).then((ok) => {
            if (ok) setNewFolderOpen(false);
          });
        }}
        onCancel={() => setNewFolderOpen(false)}
      />

      {renameTarget && (
        <PromptDialog
          open
          title={renameTarget.kind === 'file' ? 'Rename File' : 'Rename Folder'}
          label="Nama baru"
          initial={renameTarget.name}
          onConfirm={(v) => {
            const done = renameTarget.kind === 'file' ? renameFile(renameTarget.id, v) : renameFolder(renameTarget.id, v);
            void done.then((ok) => {
              if (ok) setRenameTarget(null);
            });
          }}
          onCancel={() => setRenameTarget(null)}
        />
      )}

      <ConfirmDialog
        open={confirmDelete !== null}
        title={
          confirmDelete?.kind === 'bucket'
            ? 'Hapus Bucket'
            : confirmDelete?.kind === 'folder'
              ? 'Hapus Folder'
              : 'Hapus File'
        }
        message={
          confirmDelete?.kind === 'bucket'
            ? `Seluruh folder dan file di dalam bucket "${confirmDelete?.name}" akan dihapus secara permanen. Lanjutkan?`
            : `"${confirmDelete?.name}" akan dihapus secara permanen. Lanjutkan?`
        }
        onConfirm={() => {
          if (!confirmDelete) return;
          if (confirmDelete.kind === 'bucket') {
            void removeBucket(confirmDelete.id).then(onBack);
          } else if (confirmDelete.kind === 'folder') {
            void removeFolder(confirmDelete.id).then(() => {
              if (currentFolderId === confirmDelete.id) setCurrentFolderId(null);
            });
          } else {
            void removeFile(confirmDelete.id);
          }
          setConfirmDelete(null);
        }}
        onCancel={() => setConfirmDelete(null)}
      />

      {preview && <FilePreview file={preview.file} url={preview.url} onClose={closePreview} />}
    </div>
  );
}
