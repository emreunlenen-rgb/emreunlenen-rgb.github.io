/**
 * TALAŞ — Per-Product Original Photo Store (IndexedDB + Repository Static Image Resolver)
 *
 * Resolution priority for each of the 108 products:
 *   1. User-uploaded original manufacturer photo stored in IndexedDB (`talas_product_photos_v1`)
 *   2. Static repo photo at `/kilavuzlar/assets/images/{slug}.jpg` (or `.png` / `.webp`)
 *   3. Verified studio reference photograph from `src/data/verifiedReferences.ts`
 *   4. Live 3D PBR studio render snapshot captured from our 54 sculpted Three.js models
 */

const DB_NAME = 'talas_product_photos_v1';
const STORE_NAME = 'photos';
export const PHOTO_UPDATED_EVENT = 'talas-product-photo-updated';

export interface StoredPhotoRecord {
  slug: string;
  fileName: string;
  mimeType: string;
  dataUrl: string;
  updatedAt: string;
}

export interface ResolvedProductPhoto {
  source: 'uploaded' | 'repo' | 'studio-ref';
  url: string;
  labelTr: string;
}

const staticCheckCache = new Map<string, string | null>();

function openPhotoDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, {keyPath: 'slug'});
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(reader.error || new Error('Dosya okunamadı.'));
    reader.readAsDataURL(file);
  });
}

export async function saveProductPhoto(slug: string, file: File): Promise<StoredPhotoRecord> {
  const dataUrl = await readFileAsDataUrl(file);
  const record: StoredPhotoRecord = {
    slug,
    fileName: file.name,
    mimeType: file.type || 'image/jpeg',
    dataUrl,
    updatedAt: new Date().toISOString(),
  };
  const db = await openPhotoDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).put(record);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
  db.close();
  window.dispatchEvent(new CustomEvent(PHOTO_UPDATED_EVENT, {detail: {slug}}));
  return record;
}

export async function getStoredProductPhoto(slug: string): Promise<StoredPhotoRecord | null> {
  try {
    const db = await openPhotoDb();
    const record = await new Promise<StoredPhotoRecord | null>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).get(slug);
      req.onsuccess = () => resolve((req.result as StoredPhotoRecord) || null);
      req.onerror = () => reject(req.error);
    });
    db.close();
    return record;
  } catch {
    return null;
  }
}

export async function deleteStoredProductPhoto(slug: string): Promise<void> {
  try {
    const db = await openPhotoDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).delete(slug);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
    window.dispatchEvent(new CustomEvent(PHOTO_UPDATED_EVENT, {detail: {slug}}));
  } catch {
    // Ignore cleanup errors
  }
}

async function checkRepoStaticPhoto(slug: string): Promise<string | null> {
  if (staticCheckCache.has(slug)) {
    return staticCheckCache.get(slug) ?? null;
  }
  const url = `./kilavuzlar/assets/images/${slug}.jpg`;
  try {
    const res = await fetch(url, {method: 'HEAD'});
    const contentType = res.headers.get('content-type') || '';
    if (res.ok && contentType.startsWith('image/')) {
      staticCheckCache.set(slug, url);
      return url;
    }
  } catch {
    // Ignore fetch error
  }
  staticCheckCache.set(slug, null);
  return null;
}

export async function resolveProductPhoto(
  slug: string,
  studioReferenceImage?: string
): Promise<ResolvedProductPhoto | null> {
  const uploaded = await getStoredProductPhoto(slug);
  if (uploaded?.dataUrl) {
    return {
      source: 'uploaded',
      url: uploaded.dataUrl,
      labelTr: 'Orijinal Fotoğraf',
    };
  }

  if (studioReferenceImage) {
    const safeUrl = studioReferenceImage.startsWith('/')
      ? `.${studioReferenceImage}`
      : studioReferenceImage;
    return {
      source: 'studio-ref',
      url: safeUrl,
      labelTr: 'Stüdyo Referans',
    };
  }

  const repoUrl = await checkRepoStaticPhoto(slug);
  if (repoUrl) {
    return {
      source: 'repo',
      url: repoUrl,
      labelTr: 'Orijinal Fotoğraf',
    };
  }

  return null;
}
