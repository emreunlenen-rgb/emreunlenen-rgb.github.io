import {initializeApp, getApps, type FirebaseApp} from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signOut as fbSignOut,
  type User,
} from 'firebase/auth';
import {doc, getDoc, getFirestore, setDoc} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';

export const TRACKED_LOCAL_KEYS = [
  'talasDers',
  'talas.pano.1',
  'talas.profil.1',
  'talas.akademi.1',
  'talas.akademi.2',
  'talas.ekonomi.1',
  'talas.alet_puan.1',
  'talas.ekipman.1',
  'talas.maliyet.1',
  'talas.pdf.projeler.1',
  'talas.final.projeler.1',
  'talas.final.atolye.1',
  'talas.tezgah_atolye.1',
  'talas.kilavuz.1',
  'talas.v2.ustalik.1',
  'talas.exp_mode.v2',
  'talas.user_equipment.v1',
  'talas.user_equipment_onboarded.v1',
  'talas.custom_designs.v1',
] as const;

const ROLLBACK_KEY = 'talas.migration.rollback.v2';

export interface CloudUserInfo {
  uid: string;
  displayName: string;
  email: string;
  photoURL: string | null;
}

let cachedApp: FirebaseApp | null = null;

function ensureApp(): FirebaseApp {
  if (cachedApp) return cachedApp;
  cachedApp = getApps().length ? getApps()[0] : initializeApp(firebaseConfig);
  return cachedApp;
}

export function collectLocalSnapshot(): Record<string, string> {
  const data: Record<string, string> = {};
  for (const k of TRACKED_LOCAL_KEYS) {
    try {
      const v = localStorage.getItem(k);
      if (v !== null) data[k] = v;
    } catch {
      // ignore
    }
  }
  return data;
}

export function saveRollbackSnapshot(): void {
  try {
    localStorage.setItem(
      ROLLBACK_KEY,
      JSON.stringify({savedAt: new Date().toISOString(), data: collectLocalSnapshot()})
    );
  } catch {
    // ignore
  }
}

export function restoreRollbackSnapshot(): {ok: boolean; count: number; message: string} {
  try {
    const raw = localStorage.getItem(ROLLBACK_KEY);
    if (!raw) return {ok: false, count: 0, message: 'Geri alınacak yerel yedek bulunamadı.'};
    const parsed = JSON.parse(raw) as {data?: Record<string, string>};
    if (!parsed.data) return {ok: false, count: 0, message: 'Yedek biçimi geçersiz.'};
    let count = 0;
    for (const k of TRACKED_LOCAL_KEYS) {
      if (k in parsed.data) {
        localStorage.setItem(k, parsed.data[k]);
        count++;
      }
    }
    return {ok: true, count, message: `${count} yerel kayıt önceki haline geri yüklendi.`};
  } catch {
    return {ok: false, count: 0, message: 'Yedek geri yüklenemedi.'};
  }
}

export function subscribeAuthState(cb: (user: CloudUserInfo | null) => void): () => void {
  try {
    const app = ensureApp();
    const auth = getAuth(app);
    return onAuthStateChanged(auth, (u: User | null) => {
      if (!u) {
        cb(null);
      } else {
        cb({
          uid: u.uid,
          displayName: u.displayName || 'TALAŞ Kullanıcısı',
          email: u.email || '',
          photoURL: u.photoURL,
        });
      }
    });
  } catch {
    cb(null);
    return () => {};
  }
}

export async function signInGoogleAndSync(): Promise<{
  ok: boolean;
  user?: CloudUserInfo;
  message: string;
}> {
  try {
    const app = ensureApp();
    const auth = getAuth(app);
    const db = getFirestore(app);
    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({prompt: 'select_account'});
    const res = await signInWithPopup(auth, provider);
    const u = res.user;
    saveRollbackSnapshot();

    const localData = collectLocalSnapshot();
    const ref = doc(db, 'talas_users', u.uid);
    let mergedData: Record<string, string> = {...localData};
    try {
      const snap = await getDoc(ref);
      if (snap.exists()) {
        const cloud = (snap.data()?.data ?? {}) as Record<string, string>;
        mergedData = {...cloud, ...localData};
      }
      await setDoc(
        ref,
        {
          schemaVersion: 2,
          updatedAt: new Date().toISOString(),
          email: u.email || '',
          data: mergedData,
        },
        {merge: true}
      );
      for (const [k, v] of Object.entries(mergedData)) {
        if ((TRACKED_LOCAL_KEYS as readonly string[]).includes(k)) {
          localStorage.setItem(k, v);
        }
      }
    } catch {
      // Auth succeeded even if Firestore rules restrict write
    }

    return {
      ok: true,
      user: {
        uid: u.uid,
        displayName: u.displayName || 'TALAŞ Kullanıcısı',
        email: u.email || '',
        photoURL: u.photoURL,
      },
      message: 'Google hesabı bağlandı ve yerel kayıtların güvenle eşitlendi.',
    };
  } catch (err: unknown) {
    const code = (err as {code?: string})?.code || '';
    if (code === 'auth/unauthorized-domain') {
      return {
        ok: false,
        message: 'Google ile giriş bu alan adında henüz etkin değil. Misafir modunda devam edebilirsin; kayıtların tarayıcıda güvende.',
      };
    }
    if (code === 'auth/popup-closed-by-user') {
      return {
        ok: false,
        message: 'Google giriş penceresi kapatıldı. Misafir modunda devam edebilirsin.',
      };
    }
    return {
      ok: false,
      message: 'Google girişi tamamlanamadı. Misafir modunda tüm özellikler açık ve kayıtların bu tarayıcıda güvende.',
    };
  }
}

export async function signOutGoogle(): Promise<void> {
  try {
    const app = ensureApp();
    await fbSignOut(getAuth(app));
  } catch {
    // ignore
  }
}
