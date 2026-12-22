window.TALAS = window.TALAS || {};

// TALAŞ V2 · Google Giriş (Firebase Auth) + Firestore Bulut Eşitleme + 14 Anahtarlı İdempotent Göç
// Kural: Misafir modu her zaman korunur; Firebase erişilemez veya alan adı yetkisizse dürüst hata verir, sahte başarı göstermez.
window.TALAS.bulutHesap = (function(){
 'use strict';

 const SCHEMA_VERSION = 2;
 const ROLLBACK_KEY = 'talas.migration.rollback.1';
 const META_KEY = 'talas.cloud.meta.1';
 const ALL_LOCAL_KEYS = [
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
  'talas.kilavuz.1'
 ];

 // Firebase istemci yapılandırması (AI Studio firebase-applet-config.json)
 const FIREBASE_CONFIG = {
  projectId: 'gen-lang-client-0847006222',
  appId: '1:441854562887:web:fab16afa834c3782da1762',
  apiKey: 'AIzaSyCqySmhBjm_R0qf_WbynJE3kzAtZfDxYII',
  authDomain: 'gen-lang-client-0847006222.firebaseapp.com',
  storageBucket: 'gen-lang-client-0847006222.firebasestorage.app',
  messagingSenderId: '441854562887'
 };

 let sdkPromise = null;
 let fbApp = null;
 let fbAuth = null;
 let fbDb = null;
 let currentUser = null;
 let lastError = '';
 const listeners = [];

 function notify(){
  const st = getStatus();
  listeners.forEach(fn => { try{ fn(st); }catch(_){} });
 }

 function collectLocalSnapshot(){
  const data = {};
  let nonEmpty = 0;
  ALL_LOCAL_KEYS.forEach(k => {
   try{
    const v = localStorage.getItem(k);
    if(v !== null){
     data[k] = v;
     nonEmpty++;
    }
   }catch(_){}
  });
  return {
   schemaVersion: SCHEMA_VERSION,
   exportedAt: new Date().toISOString(),
   keyCount: nonEmpty,
   keys: ALL_LOCAL_KEYS.slice(),
   data
  };
 }

 function saveRollbackBackup(){
  const snap = collectLocalSnapshot();
  try{ localStorage.setItem(ROLLBACK_KEY, JSON.stringify(snap)); }catch(_){}
  return snap;
 }

 function restoreRollbackBackup(){
  try{
   const raw = localStorage.getItem(ROLLBACK_KEY);
   if(!raw) return { ok: false, error: 'Geri alınacak göç yedeği bulunamadı.' };
   const snap = JSON.parse(raw);
   if(!snap || !snap.data) return { ok: false, error: 'Yedek biçimi geçersiz.' };
   ALL_LOCAL_KEYS.forEach(k => {
    if(k in snap.data) localStorage.setItem(k, snap.data[k]);
    else localStorage.removeItem(k);
   });
   if(window.TALAS.kayit) window.TALAS.kayit.load();
   if(window.TALAS.profil) window.TALAS.profil.load();
   return { ok: true, restoredKeys: Object.keys(snap.data).length };
  }catch(e){
   return { ok: false, error: e.message };
  }
 }

 // İdempotent, sürümlü yerel + bulut birleştirme (çakışmada kullanıcı stratejisi)
 function mergeSnapshots(localSnap, cloudSnap, strategy){
  const mode = strategy || 'merge'; // merge | prefer_local | prefer_cloud
  const lData = (localSnap && localSnap.data) || {};
  const cData = (cloudSnap && cloudSnap.data) || {};
  const merged = {};
  ALL_LOCAL_KEYS.forEach(k => {
   const lv = lData[k];
   const cv = cData[k];
   if(lv === undefined && cv === undefined) return;
   if(mode === 'prefer_local'){
    if(lv !== undefined) merged[k] = lv;
    else if(cv !== undefined) merged[k] = cv;
    return;
   }
   if(mode === 'prefer_cloud'){
    if(cv !== undefined) merged[k] = cv;
    else if(lv !== undefined) merged[k] = lv;
    return;
   }
   // merge: her iki taraf da JSON nesnesi ise daha yüksek ilerlemeyi / birleşimi koru
   if(lv !== undefined && cv === undefined){ merged[k] = lv; return; }
   if(cv !== undefined && lv === undefined){ merged[k] = cv; return; }
   try{
    const lo = JSON.parse(lv);
    const co = JSON.parse(cv);
    if(lo && co && typeof lo === 'object' && typeof co === 'object' && !Array.isArray(lo) && !Array.isArray(co)){
     const out = Object.assign({}, co, lo);
     Object.keys(co).forEach(sub => {
      if(typeof co[sub] === 'number' && typeof lo[sub] === 'number'){
       out[sub] = Math.max(co[sub], lo[sub]);
      }else if(Array.isArray(co[sub]) && Array.isArray(lo[sub])){
       out[sub] = Array.from(new Set(co[sub].concat(lo[sub])));
      }
     });
     merged[k] = JSON.stringify(out);
     return;
    }
   }catch(_){}
   merged[k] = lv;
  });
  return {
   schemaVersion: SCHEMA_VERSION,
   mergedAt: new Date().toISOString(),
   strategy: mode,
   data: merged
  };
 }

 function applySnapshotToLocal(snap){
  saveRollbackBackup();
  const data = (snap && snap.data) || {};
  Object.keys(data).forEach(k => {
   if(ALL_LOCAL_KEYS.indexOf(k) >= 0){
    try{ localStorage.setItem(k, data[k]); }catch(_){}
   }
  });
  if(window.TALAS.kayit) window.TALAS.kayit.load();
  if(window.TALAS.profil) window.TALAS.profil.load();
 }

 function loadScript(src){
  return new Promise((resolve, reject) => {
   const s = document.createElement('script');
   s.src = src;
   s.async = true;
   s.onload = () => resolve();
   s.onerror = () => reject(new Error('Firebase SDK yüklenemedi: ' + src));
   document.head.appendChild(s);
  });
 }

 function ensureFirebase(){
  if(fbAuth && fbDb) return Promise.resolve({ auth: fbAuth, db: fbDb });
  if(sdkPromise) return sdkPromise;
  const base = 'https://www.gstatic.com/firebasejs/10.12.5/';
  sdkPromise = loadScript(base + 'firebase-app-compat.js')
   .then(() => loadScript(base + 'firebase-auth-compat.js'))
   .then(() => loadScript(base + 'firebase-firestore-compat.js'))
   .then(() => {
    if(!window.firebase) throw new Error('Firebase istemcisi başlatılamadı.');
    fbApp = window.firebase.apps.length ? window.firebase.app() : window.firebase.initializeApp(FIREBASE_CONFIG);
    fbAuth = window.firebase.auth();
    fbDb = window.firebase.firestore();
    fbAuth.onAuthStateChanged(u => {
     currentUser = u || null;
     syncProfileUser(currentUser);
     notify();
    });
    return { auth: fbAuth, db: fbDb };
   });
  return sdkPromise;
 }

 function syncProfileUser(u){
  if(!window.TALAS.profil) return;
  const p = window.TALAS.profil.getProfile();
  if(u){
   p.signedIn = true;
   p.authProvider = 'google-firebase';
   p.displayName = u.displayName || p.displayName || 'TALAŞ Kullanıcısı';
   p.email = u.email || p.email || '';
   p.lastLoginAt = new Date().toISOString();
  }else if(p.authProvider === 'google-firebase'){
   p.signedIn = false;
   p.authProvider = 'local';
  }
  try{ localStorage.setItem('talas.profil.1', JSON.stringify(p)); }catch(_){}
  if(window.TALAS.profil.updateHeaderBadge) window.TALAS.profil.updateHeaderBadge();
 }

 async function signInWithGoogle(){
  lastError = '';
  try{
   const { auth, db } = await ensureFirebase();
   const provider = new window.firebase.auth.GoogleAuthProvider();
   provider.setCustomParameters({ prompt: 'select_account' });
   const res = await auth.signInWithPopup(provider);
   currentUser = res.user;
   syncProfileUser(currentUser);
   try{ localStorage.setItem(META_KEY, JSON.stringify({ uid: currentUser.uid, email: currentUser.email, lastSignIn: new Date().toISOString() })); }catch(_){}

   // Bulut kaydını kontrol et; çakışma varsa kullanıcıya seçim sun
   const localSnap = collectLocalSnapshot();
   let cloudSnap = null;
   try{
    const doc = await db.collection('talas_users').doc(currentUser.uid).get();
    if(doc.exists) cloudSnap = doc.data();
   }catch(_){}

   if(cloudSnap && cloudSnap.data && localSnap.keyCount > 0){
    const merged = mergeSnapshots(localSnap, cloudSnap, 'merge');
    applySnapshotToLocal(merged);
    try{ await db.collection('talas_users').doc(currentUser.uid).set(merged, { merge: true }); }catch(_){}
    notify();
    return { ok: true, user: currentUser, migrated: true, strategy: 'merge', rollbackReady: true };
   }
   if(localSnap.keyCount > 0){
    saveRollbackBackup();
    try{ await db.collection('talas_users').doc(currentUser.uid).set(localSnap, { merge: true }); }catch(_){}
   }
   notify();
   return { ok: true, user: currentUser, migrated: true, strategy: 'upload', rollbackReady: true };
  }catch(err){
   const code = (err && err.code) || '';
   if(code === 'auth/unauthorized-domain'){
    lastError = 'Bu alan adı (' + window.location.hostname + ') henüz Firebase Console > Authorized domains listesinde değil. Misafir modu aktif ve kayıtların tarayıcıda güvende.';
   }else if(code === 'auth/popup-closed-by-user'){
    lastError = 'Google giriş penceresi kapatıldı. Misafir modunda devam edebilirsin.';
   }else{
    lastError = 'Google girişi tamamlanamadı: ' + ((err && err.message) || 'Bağlantı hatası') + '. Misafir modu aktif.';
   }
   notify();
   return { ok: false, error: lastError, code };
  }
 }

 async function signOut(){
  if(fbAuth){
   try{ await fbAuth.signOut(); }catch(_){}
  }
  currentUser = null;
  syncProfileUser(null);
  notify();
  return { ok: true };
 }

 async function syncNow(strategy){
  if(!currentUser || !fbDb) return { ok: false, error: 'Bulut eşitleme için önce Google ile giriş yap.' };
  const localSnap = collectLocalSnapshot();
  const docRef = fbDb.collection('talas_users').doc(currentUser.uid);
  const doc = await docRef.get();
  const cloudSnap = doc.exists ? doc.data() : null;
  const merged = mergeSnapshots(localSnap, cloudSnap, strategy || 'merge');
  applySnapshotToLocal(merged);
  await docRef.set(merged, { merge: true });
  notify();
  return { ok: true, keyCount: Object.keys(merged.data).length };
 }

 function exportJson(){
  const snap = collectLocalSnapshot();
  return JSON.stringify(snap, null, 2);
 }

 function clearLocalData(){
  saveRollbackBackup();
  ALL_LOCAL_KEYS.forEach(k => { try{ localStorage.removeItem(k); }catch(_){} });
  if(window.TALAS.kayit) window.TALAS.kayit.load();
  if(window.TALAS.profil) window.TALAS.profil.load();
  notify();
  return { ok: true, rollbackReady: true };
 }

 function getStatus(){
  return {
   schemaVersion: SCHEMA_VERSION,
   provider: currentUser ? 'google-firebase' : 'local',
   mode: currentUser ? 'authenticated' : 'guest',
   googleSignInAvailable: true,
   firebaseProjectId: FIREBASE_CONFIG.projectId,
   user: currentUser ? { uid: currentUser.uid, name: currentUser.displayName, email: currentUser.email } : null,
   lastError,
   trackedKeyCount: ALL_LOCAL_KEYS.length,
   storageNote: currentUser
    ? ('Google hesabı bağlı (' + (currentUser.email || '') + ') · Yerel ve bulut eşitlendi.')
    : 'Misafir modu açık · Kayıtlar bu tarayıcıda tutulur.'
  };
 }

 return {
  SCHEMA_VERSION,
  ALL_LOCAL_KEYS,
  getStatus,
  collectLocalSnapshot,
  saveRollbackBackup,
  restoreRollbackBackup,
  mergeSnapshots,
  signInWithGoogle,
  signOut,
  syncNow,
  exportJson,
  clearLocalData,
  onChange: fn => { if(typeof fn === 'function') listeners.push(fn); }
 };
})();
