import type { Bucket, Folder, UploadedFile } from './types';

const DB_NAME = 'edu-cloud-storage';
const DB_VERSION = 1;

let dbPromise: Promise<IDBDatabase> | null = null;

function openDb(): Promise<IDBDatabase> {
  if (!dbPromise) {
    dbPromise = new Promise((resolve, reject) => {
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains('buckets')) {
          db.createObjectStore('buckets', { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains('folders')) {
          const s = db.createObjectStore('folders', { keyPath: 'id' });
          s.createIndex('bucketId', 'bucketId');
        }
        if (!db.objectStoreNames.contains('files')) {
          const s = db.createObjectStore('files', { keyPath: 'id' });
          s.createIndex('bucketId', 'bucketId');
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }
  return dbPromise;
}

async function withStore<T>(
  storeName: string,
  mode: IDBTransactionMode,
  fn: (store: IDBObjectStore) => IDBRequest<T> | void,
): Promise<T | undefined> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, mode);
    const store = tx.objectStore(storeName);
    const req = fn(store);
    let result: T | undefined;
    if (req) {
      req.onsuccess = () => {
        result = req.result;
      };
    }
    tx.oncomplete = () => resolve(result);
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error);
  });
}

function txDone(tx: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error);
  });
}

export async function getAllBuckets(): Promise<Bucket[]> {
  const rows = (await withStore<Bucket[]>('buckets', 'readonly', (s) => s.getAll())) ?? [];
  return rows.sort((a, b) => a.name.localeCompare(b.name));
}

export async function putBucket(bucket: Bucket): Promise<void> {
  const db = await openDb();
  const tx = db.transaction('buckets', 'readwrite');
  tx.objectStore('buckets').put(bucket);
  await txDone(tx);
}

export async function deleteBucketCascade(bucketId: string): Promise<void> {
  const db = await openDb();
  const tx = db.transaction(['buckets', 'folders', 'files'], 'readwrite');
  tx.objectStore('buckets').delete(bucketId);
  const folderStore = tx.objectStore('folders');
  const folderIndex = folderStore.index('bucketId');
  const folderCursorReq = folderIndex.openCursor(IDBKeyRange.only(bucketId));
  folderCursorReq.onsuccess = () => {
    const cursor = folderCursorReq.result;
    if (cursor) {
      cursor.delete();
      cursor.continue();
    }
  };
  const fileStore = tx.objectStore('files');
  const fileIndex = fileStore.index('bucketId');
  const fileCursorReq = fileIndex.openCursor(IDBKeyRange.only(bucketId));
  fileCursorReq.onsuccess = () => {
    const cursor = fileCursorReq.result;
    if (cursor) {
      cursor.delete();
      cursor.continue();
    }
  };
  await txDone(tx);
}

export async function getAllFolders(): Promise<Folder[]> {
  return (await withStore<Folder[]>('folders', 'readonly', (s) => s.getAll())) ?? [];
}

export async function putFolder(folder: Folder): Promise<void> {
  const db = await openDb();
  const tx = db.transaction('folders', 'readwrite');
  tx.objectStore('folders').put(folder);
  await txDone(tx);
}

export async function deleteFolderCascade(folderId: string): Promise<void> {
  const db = await openDb();
  const tx = db.transaction(['folders', 'files'], 'readwrite');
  const folderStore = tx.objectStore('folders');
  const fileStore = tx.objectStore('files');

  const allFolders = await new Promise<Folder[]>((resolve) => {
    const req = folderStore.getAll();
    req.onsuccess = () => resolve(req.result as Folder[]);
  });

  const toDelete = new Set<string>([folderId]);
  let changed = true;
  while (changed) {
    changed = false;
    for (const f of allFolders) {
      if (f.parentId && toDelete.has(f.parentId) && !toDelete.has(f.id)) {
        toDelete.add(f.id);
        changed = true;
      }
    }
  }

  for (const id of toDelete) {
    folderStore.delete(id);
  }

  const fileCursorReq = fileStore.openCursor();
  fileCursorReq.onsuccess = () => {
    const cursor = fileCursorReq.result;
    if (cursor) {
      const file = cursor.value as UploadedFile;
      if (file.folderId && toDelete.has(file.folderId)) {
        cursor.delete();
      }
      cursor.continue();
    }
  };

  await txDone(tx);
}

export async function getAllFiles(): Promise<UploadedFile[]> {
  return (await withStore<UploadedFile[]>('files', 'readonly', (s) => s.getAll())) ?? [];
}

export async function getFilesFor(bucketId: string): Promise<UploadedFile[]> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction('files', 'readonly');
    const index = tx.objectStore('files').index('bucketId');
    const req = index.getAll(IDBKeyRange.only(bucketId));
    req.onsuccess = () => resolve(req.result as UploadedFile[]);
    req.onerror = () => reject(req.error);
  });
}

export async function putFile(file: UploadedFile): Promise<void> {
  const db = await openDb();
  const tx = db.transaction('files', 'readwrite');
  tx.objectStore('files').put(file);
  await txDone(tx);
}

export async function deleteFile(id: string): Promise<void> {
  const db = await openDb();
  const tx = db.transaction('files', 'readwrite');
  tx.objectStore('files').delete(id);
  await txDone(tx);
}

export async function clearAll(): Promise<void> {
  const db = await openDb();
  const tx = db.transaction(['buckets', 'folders', 'files'], 'readwrite');
  tx.objectStore('buckets').clear();
  tx.objectStore('folders').clear();
  tx.objectStore('files').clear();
  await txDone(tx);
}
