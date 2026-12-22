import {getApps, initializeApp, type FirebaseApp} from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  type User,
} from 'firebase/auth';
import firebaseConfig from '../../firebase-applet-config.json';

export const DRIVE_SCOPES = ['https://www.googleapis.com/auth/drive'];

const app: FirebaseApp = getApps().length > 0 ? getApps()[0] : initializeApp(firebaseConfig);
const auth = getAuth(app);

const provider = new GoogleAuthProvider();
for (const scope of DRIVE_SCOPES) {
  provider.addScope(scope);
}

let isSigningIn = false;
// Keep OAuth access token strictly in memory (never localStorage/sessionStorage).
let cachedAccessToken: string | null = null;

export function initDriveAuth(
  onAuthSuccess?: (user: User, token: string) => void,
  onAuthFailure?: () => void
) {
  return onAuthStateChanged(auth, (user: User | null) => {
    if (user) {
      if (cachedAccessToken) {
        onAuthSuccess?.(user, cachedAccessToken);
      } else if (!isSigningIn) {
        cachedAccessToken = null;
        onAuthFailure?.();
      }
    } else {
      cachedAccessToken = null;
      onAuthFailure?.();
    }
  });
}

export async function signInWithGoogleForDrive(): Promise<{
  user: User;
  accessToken: string;
}> {
  try {
    isSigningIn = true;
    const result = await signInWithPopup(auth, provider);
    const credential = GoogleAuthProvider.credentialFromResult(result);
    if (!credential?.accessToken) {
      throw new Error('Google Drive erişim anahtarı alınamadı. Lütfen tekrar giriş yapın.');
    }
    cachedAccessToken = credential.accessToken;
    return {user: result.user, accessToken: cachedAccessToken};
  } finally {
    isSigningIn = false;
  }
}

export function getCachedDriveToken(): string | null {
  return cachedAccessToken;
}

export async function signOutFromGoogle(): Promise<void> {
  cachedAccessToken = null;
  await auth.signOut();
}

export interface DriveFolderResult {
  folderId: string;
  folderName: string;
  parentFolderName: string | null;
  webViewLink: string;
}

function escapeDriveQuery(val: string): string {
  return val.replace(/\\/g, '\\\\').replace(/'/g, "\\'");
}

async function driveJsonFetch<T>(url: string, accessToken: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    ...init,
    headers: {
      Authorization: `Bearer ${accessToken}`,
      ...(init?.headers ?? {}),
    },
  });
  if (res.status === 401) {
    cachedAccessToken = null;
    const err = new Error('Oturum süresi doldu (401). Lütfen Google ile yeniden giriş yapın.');
    (err as Error & {status?: number}).status = 401;
    throw err;
  }
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(`Google Drive hatası (${res.status}): ${text.slice(0, 180) || res.statusText}`);
  }
  return (await res.json()) as T;
}

async function findFolderByNames(
  accessToken: string,
  candidateNames: string[],
  parentId?: string
): Promise<{id: string; name: string} | null> {
  const nameClause = candidateNames
    .map((n) => `name = '${escapeDriveQuery(n)}'`)
    .join(' or ');
  const parentClause = parentId ? ` and '${escapeDriveQuery(parentId)}' in parents` : '';
  const q = `mimeType = 'application/vnd.google-apps.folder' and trashed = false and (${nameClause})${parentClause}`;
  const url = `https://www.googleapis.com/drive/v3/files?q=${encodeURIComponent(q)}&fields=files(id,name)&pageSize=5`;
  const data = await driveJsonFetch<{files?: Array<{id: string; name: string}>}>(url, accessToken);
  return data.files?.[0] ?? null;
}

async function createDriveFolder(
  accessToken: string,
  name: string,
  parentId?: string
): Promise<{id: string; name: string; webViewLink?: string}> {
  const metadata: Record<string, unknown> = {
    name,
    mimeType: 'application/vnd.google-apps.folder',
  };
  if (parentId) {
    metadata.parents = [parentId];
  }
  return driveJsonFetch<{id: string; name: string; webViewLink?: string}>(
    'https://www.googleapis.com/drive/v3/files?fields=id,name,webViewLink',
    accessToken,
    {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify(metadata),
    }
  );
}

/**
 * Finds an existing TALAŞ parent folder if requested, then creates a fresh target folder
 * (default: "TALAŞ v2") so existing folders/files are never overwritten.
 */
export async function prepareTalasV2DriveFolder(
  accessToken: string,
  targetFolderName: string,
  placeInsideTalasParent: boolean
): Promise<DriveFolderResult> {
  const cleanName = targetFolderName.trim() || 'TALAŞ v2';
  let parentFolder: {id: string; name: string} | null = null;

  if (placeInsideTalasParent) {
    parentFolder = await findFolderByNames(accessToken, [
      'TALAŞ',
      'TALAS',
      'Talas',
      'Talaş',
      'talaş',
      'talas',
    ]);
  }

  // Reuse an existing target folder with the exact name if already inside that parent, otherwise create it
  const existingTarget = await findFolderByNames(accessToken, [cleanName], parentFolder?.id);
  const created =
    existingTarget ?? (await createDriveFolder(accessToken, cleanName, parentFolder?.id));

  return {
    folderId: created.id,
    folderName: created.name,
    parentFolderName: parentFolder?.name ?? null,
    webViewLink: `https://drive.google.com/drive/folders/${created.id}`,
  };
}

/**
 * Uploads any Blob (including multi-MB ZIP archives) using Google Drive Resumable Upload API.
 */
export async function uploadBlobToDriveFolder(
  accessToken: string,
  folderId: string,
  fileName: string,
  mimeType: string,
  blob: Blob,
  onProgress?: (percent: number) => void
): Promise<{id: string; name: string; webViewLink?: string}> {
  onProgress?.(5);

  const initRes = await fetch(
    'https://www.googleapis.com/upload/drive/v3/files?uploadType=resumable&fields=id,name,webViewLink',
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json; charset=UTF-8',
        'X-Upload-Content-Type': mimeType,
        'X-Upload-Content-Length': String(blob.size),
      },
      body: JSON.stringify({
        name: fileName,
        parents: [folderId],
      }),
    }
  );

  if (initRes.status === 401) {
    cachedAccessToken = null;
    const err = new Error('Oturum süresi doldu (401). Lütfen yeniden giriş yapın.');
    (err as Error & {status?: number}).status = 401;
    throw err;
  }
  if (!initRes.ok) {
    const txt = await initRes.text().catch(() => '');
    throw new Error(`Yükleme oturumu başlatılamadı (${initRes.status}): ${txt.slice(0, 160)}`);
  }

  const uploadUrl = initRes.headers.get('Location');
  if (!uploadUrl) {
    throw new Error('Google Drive yükleme adresi döndürmedi.');
  }

  onProgress?.(18);

  // Use XMLHttpRequest so we get real byte-level upload progress in the UI.
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('PUT', uploadUrl, true);
    xhr.setRequestHeader('Content-Type', mimeType);

    xhr.upload.onprogress = (ev) => {
      if (ev.lengthComputable && ev.total > 0) {
        const pct = Math.min(98, Math.round(18 + (ev.loaded / ev.total) * 80));
        onProgress?.(pct);
      }
    };

    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        onProgress?.(100);
        try {
          resolve(JSON.parse(xhr.responseText));
        } catch {
          resolve({id: 'uploaded', name: fileName});
        }
      } else {
        reject(new Error(`Drive dosya yükleme hatası (${xhr.status})`));
      }
    };

    xhr.onerror = () => reject(new Error('Ağ hatası nedeniyle Drive yüklemesi tamamlanamadı.'));
    xhr.send(blob);
  });
}
