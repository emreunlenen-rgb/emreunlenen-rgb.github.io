window.TALAS = window.TALAS || {};

// TALAŞ Kariyer Puanı, Rütbe Merdiveni ve Yerel/İleriye Dönük Giriş Altyapısı
// Mevcut tarayıcıdaki tüm kayıtları (Ustalık Defteri, Mobilya Kütüphanesi, Elektrikli Alet Eğitimi, Stüdyo)
// otomatik birleştirir; yerel profil + tek tıkla JSON yedek/geri yükleme + takılabilir bulut auth adaptörü sunar.
window.TALAS.profil = (function(){
 const KEY = 'talas.profil.1';
 const BACKUP_KEYS = [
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

 const TIER_POINTS = [40, 60, 90, 120, 160]; // Baslangic -> Profesyonel
 const LIB_MODEL_POINTS = 150;
 const PERFECT_BONUS = 25;
 const MILESTONE_POINTS = {
  photoScan: 60,
  paftaUsed: 60,
  costUsed: 30
 };

 const RANKS = [
  { id: 'cirak',         name: 'Çırak',                 min: 0,    icon: '🪵', desc: 'Temel ölçü, gönye ve güvenli kesime ilk adım' },
  { id: 'kalfa',         name: 'Kalfa',                 min: 250,  icon: '🪚', desc: 'Kesim izi, kavela delikleri ve gönye kontrolünde yetkin' },
  { id: 'usta',          name: 'Usta',                  min: 750,  icon: '📐', desc: 'Çok parçalı ahşap mobilya üretiminde bağımsız usta' },
  { id: 'basmarangoz',   name: 'Başmarangoz',           min: 1500, icon: '🏆', desc: 'Açılı kesim, makine güvenliği ve atölye planlama lideri' },
  { id: 'pro_tasarimci', name: 'Profesyonel Tasarımcı', min: 2400, icon: '👑', desc: 'Tasarım, levha paftası, maliyet ve uçtan uca imalat ustası' }
 ];

 let cloudAuthProvider = null; // Ileriye donuk Supabase/Firebase/OAuth adaptoru kancasi
 let cache = null;

 function esc(s){
  return String(s === null || s === undefined ? '' : s)
   .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
 }

 function genUserId(){
  return 'TLS-' + Math.random().toString(36).slice(2, 6).toUpperCase() + '-' + Date.now().toString(36).slice(-4).toUpperCase();
 }

 function defaultProfile(){
  return {
   schemaVersion: 1,
   userId: genUserId(),
   signedIn: false,
   displayName: '',
   email: '',
   workshopName: '',
   authProvider: 'local',
   createdAt: new Date().toISOString(),
   lastLoginAt: null,
   completedLibraryIds: [],
   perfectKeys: [],
   milestones: {},
   recentLog: []
  };
 }

 function load(){
  try{
   const raw = localStorage.getItem(KEY);
   if(raw){
    const parsed = JSON.parse(raw);
    if(parsed && typeof parsed === 'object'){
     cache = Object.assign(defaultProfile(), parsed);
     if(!Array.isArray(cache.completedLibraryIds)) cache.completedLibraryIds = [];
     if(!Array.isArray(cache.perfectKeys)) cache.perfectKeys = [];
     if(!Array.isArray(cache.recentLog)) cache.recentLog = [];
     if(!cache.milestones || typeof cache.milestones !== 'object') cache.milestones = {};
     return cache;
    }
   }
  }catch(_){}
  cache = defaultProfile();
  return cache;
 }

 function save(){
  if(!cache) cache = defaultProfile();
  try{
   localStorage.setItem(KEY, JSON.stringify(cache));
  }catch(_){}
  updateHeaderBadge();
  return cache;
 }

 function getProfile(){
  return cache || load();
 }

 function pushLog(label, pts){
  const p = getProfile();
  p.recentLog.unshift({
   label,
   pts,
   at: new Date().toISOString()
  });
  if(p.recentLog.length > 20) p.recentLog.length = 20;
 }

 function computeScore(){
  const p = getProfile();
  const K = window.TALAS.kayit;
  let academyPoints = 0;
  let completedLevels = 0;
  if(K && typeof tracks !== 'undefined' && Array.isArray(tracks)){
   tracks.forEach(tr => {
    const doneCount = Math.max(0, Math.min(5, K.getProof(tr)));
    completedLevels += doneCount;
    for(let i = 0; i < doneCount; i++) academyPoints += TIER_POINTS[i] || 50;
   });
  }
  const perfectPoints = (p.perfectKeys ? p.perfectKeys.length : 0) * PERFECT_BONUS;
  academyPoints += perfectPoints;

  const completedModels = p.completedLibraryIds ? p.completedLibraryIds.length : 0;
  const libraryPoints = completedModels * LIB_MODEL_POINTS;

  let trainingPoints = 0;
  let completedQuizzes = 0;
  if(K && typeof K.getAllToolScores === 'function'){
   K.getAllToolScores().forEach(ts => {
    if(ts.okundu) trainingPoints += 20;
    if(ts.quiz){ trainingPoints += 60; completedQuizzes++; }
   });
  }

  let studioPoints = 0;
  Object.keys(MILESTONE_POINTS).forEach(k => {
   if(p.milestones && p.milestones[k]) studioPoints += MILESTONE_POINTS[k];
  });

  const total = academyPoints + libraryPoints + trainingPoints + studioPoints;
  let rankIdx = 0;
  for(let i = 0; i < RANKS.length; i++){
   if(total >= RANKS[i].min) rankIdx = i;
  }
  const rank = RANKS[rankIdx];
  const nextRank = RANKS[rankIdx + 1] || null;
  const span = nextRank ? Math.max(1, nextRank.min - rank.min) : 1;
  const progressPct = nextRank ? Math.min(100, Math.round(((total - rank.min) / span) * 100)) : 100;
  const toNext = nextRank ? Math.max(0, nextRank.min - total) : 0;

  return {
   total,
   academyPoints,
   libraryPoints,
   trainingPoints,
   studioPoints,
   perfectPoints,
   completedLevels,
   completedModels,
   completedQuizzes,
   rank,
   rankIdx,
   nextRank,
   progressPct,
   toNext
  };
 }

 function signInLocal(opts){
  const p = getProfile();
  const name = String((opts && opts.displayName) || '').trim();
  const email = String((opts && opts.email) || '').trim();
  const ws = String((opts && opts.workshopName) || '').trim();
  if(!name) return { ok: false, error: 'Lütfen adını veya atölye takma adını yaz.' };
  const wasSignedIn = p.signedIn;
  p.displayName = name;
  p.email = email;
  p.workshopName = ws;
  p.signedIn = true;
  p.authProvider = cloudAuthProvider ? (cloudAuthProvider.name || 'cloud') : 'local';
  p.lastLoginAt = new Date().toISOString();
  if(!wasSignedIn) pushLog('Yerel profil oluşturuldu (' + name + ')', 0);
  save();
  if(window.TALAS.ses) window.TALAS.ses.play('ok');
  return { ok: true, profile: p };
 }

 function signOutLocal(){
  const p = getProfile();
  p.signedIn = false;
  save();
  return { ok: true };
 }

 function recordWorkshopComplete(trackId, trackName, levelIdx, zeroMistake){
  const p = getProfile();
  const pts = TIER_POINTS[levelIdx] || 50;
  const key = trackId + ':' + levelIdx;
  let bonus = 0;
  if(zeroMistake && !p.perfectKeys.includes(key)){
   p.perfectKeys.push(key);
   bonus = PERFECT_BONUS;
  }
  const lvlName = (typeof levels !== 'undefined' && levels[levelIdx]) ? levels[levelIdx] : ('Kademe ' + (levelIdx + 1));
  pushLog(trackName + ' · ' + lvlName + (bonus ? ' (Hatasız +' + bonus + ')' : ''), pts + bonus);
  save();
  return { earned: pts + bonus, score: computeScore() };
 }

 function recordLibraryComplete(itemId, itemName){
  const p = getProfile();
  if(!itemId) return { earned: 0, alreadyDone: false, score: computeScore() };
  if(p.completedLibraryIds.includes(itemId)){
   updateHeaderBadge();
   return { earned: 0, alreadyDone: true, score: computeScore() };
  }
  p.completedLibraryIds.push(itemId);
  pushLog('Mobilya Kütüphanesi · ' + (itemName || itemId), LIB_MODEL_POINTS);
  save();
  return { earned: LIB_MODEL_POINTS, alreadyDone: false, score: computeScore() };
 }

 function isLibraryCompleted(itemId){
  const p = getProfile();
  return p.completedLibraryIds.includes(itemId);
 }

 function recordMilestone(key, label){
  const p = getProfile();
  if(!MILESTONE_POINTS[key] || p.milestones[key]) return { earned: 0, score: computeScore() };
  p.milestones[key] = new Date().toISOString();
  const pts = MILESTONE_POINTS[key];
  pushLog(label || key, pts);
  save();
  return { earned: pts, score: computeScore() };
 }

 function recordTrainingUpdate(toolName, passedQuiz){
  pushLog('Alet Eğitimi · ' + toolName + (passedQuiz ? ' (Test geçildi)' : ' (Okundu)'), passedQuiz ? 60 : 20);
  save();
  return computeScore();
 }

 function exportBackupJson(){
  const dump = {};
  BACKUP_KEYS.forEach(k => {
   try{
    const val = localStorage.getItem(k);
    if(val !== null) dump[k] = val;
   }catch(_){}
  });
  return JSON.stringify({
   schemaVersion: 'talas.backup.1',
   exportedAt: new Date().toISOString(),
   profileSummary: {
    displayName: getProfile().displayName || 'Misafir',
    totalPoints: computeScore().total,
    rank: computeScore().rank.name
   },
   storage: dump
  }, null, 2);
 }

 function importBackupJson(rawText){
  const parsed = JSON.parse(rawText);
  if(!parsed || parsed.schemaVersion !== 'talas.backup.1' || !parsed.storage || typeof parsed.storage !== 'object'){
   throw new Error('Geçersiz TALAŞ profil yedek dosyası.');
  }
  BACKUP_KEYS.forEach(k => {
   if(typeof parsed.storage[k] === 'string'){
    localStorage.setItem(k, parsed.storage[k]);
   }
  });
  load();
  if(window.TALAS.kayit && window.TALAS.kayit.load) window.TALAS.kayit.load();
  updateHeaderBadge();
  return { profile: getProfile(), score: computeScore() };
 }

 function registerAuthProvider(provider){
  if(provider && typeof provider.signIn === 'function'){
   cloudAuthProvider = provider;
  }
 }

 function getAuthCapabilities(){
  return {
   localPersistent: true,
   jsonBackup: true,
   cloudConnected: !!cloudAuthProvider,
   providerName: cloudAuthProvider ? (cloudAuthProvider.name || 'Bulut Hesabı') : 'Yerel Tarayıcı (Bulut Adaptörü Hazır)'
  };
 }

 function updateHeaderBadge(){
  const btn = document.getElementById('nav-profile');
  if(!btn) return;
  const p = getProfile();
  const sc = computeScore();
  const who = p.signedIn && p.displayName ? p.displayName : 'Giriş';
  btn.innerHTML = '<span>' + sc.rank.icon + ' ' + esc(sc.rank.name) + ' · <b>' + sc.total.toLocaleString('tr-TR') + ' TP</b></span><small style="opacity:.82;margin-left:6px">(' + esc(who) + ')</small>';
 }

 function renderHomeStrip(){
  const p = getProfile();
  const sc = computeScore();
  const nextText = sc.nextRank
   ? 'Sonraki rütbe: <strong>' + sc.nextRank.icon + ' ' + esc(sc.nextRank.name) + '</strong> (+' + sc.toNext.toLocaleString('tr-TR') + ' TP kaldı)'
   : '<strong>👑 En üst rütbeye ulaştın!</strong>';

  if(!p.signedIn){
   return '<section class="career-strip">' +
    '<div class="career-row">' +
     '<div>' +
      '<span class="tag tag-doc">' + sc.rank.icon + ' ' + esc(sc.rank.name) + ' · ' + sc.total.toLocaleString('tr-TR') + ' TP</span>' +
      '<h2 style="margin:6px 0 2px;font-size:18px">Atölye Profilini Oluştur &amp; Puanlarını Koru</h2>' +
      '<p class="muted" style="margin:0;font-size:13px">Ustalık Defteri, Mobilya Kütüphanesi ve Alet Eğitimlerindeki tüm çalışmaların bu tarayıcıda kalıcı puan olarak birikir. ' + nextText + '</p>' +
     '</div>' +
     '<button type="button" class="btn-sm" id="home-open-profile">Profil &amp; Yedekleme →</button>' +
    '</div>' +
    '<form id="home-quick-login" class="quick-login-form">' +
     '<label for="ql-name" style="margin:0"><small>Ad Soyad / Atölye Adı</small><input id="ql-name" placeholder="Örn: Emre" value="' + esc(p.displayName) + '" required></label>' +
     '<label for="ql-email" style="margin:0"><small>E-posta (isteğe bağlı)</small><input id="ql-email" type="email" placeholder="ornek@alan.com" value="' + esc(p.email) + '"></label>' +
     '<button type="submit" class="go">Giriş Yap &amp; Puanları Kaydet →</button>' +
    '</form>' +
   '</section>';
  }

  return '<section class="career-strip is-signed">' +
   '<div class="career-row">' +
    '<div style="flex:1;min-width:220px">' +
     '<div class="line" style="gap:8px;align-items:center">' +
      '<span class="tag tag-doc" style="font-size:12.5px">' + sc.rank.icon + ' ' + esc(sc.rank.name) + '</span>' +
      '<strong style="font-size:16px">' + esc(p.displayName) + '</strong>' +
      '<span style="font:bold 14px monospace;color:#193830">' + sc.total.toLocaleString('tr-TR') + ' TP</span>' +
     '</div>' +
     '<div class="career-bar"><span style="width:' + sc.progressPct + '%"></span></div>' +
     '<p class="muted" style="margin:4px 0 0;font-size:12.5px">' +
      'Ustalık: <b>' + sc.academyPoints + '</b> · Kütüphane: <b>' + sc.libraryPoints + '</b> · Eğitim: <b>' + sc.trainingPoints + '</b> · Stüdyo: <b>' + sc.studioPoints + '</b> TP · ' + nextText +
     '</p>' +
    '</div>' +
    '<button type="button" class="btn-sm" id="home-open-profile">Profilim &amp; Rütbeler →</button>' +
   '</div>' +
  '</section>';
 }

 function bindHomeStrip(container, onRefresh){
  const openBtn = container.querySelector('#home-open-profile');
  if(openBtn){
   openBtn.addEventListener('click', () => {
    if(window.TALAS.uygulama && window.TALAS.uygulama.openProfile) window.TALAS.uygulama.openProfile();
   });
  }
  const form = container.querySelector('#home-quick-login');
  if(form){
   form.addEventListener('submit', e => {
    e.preventDefault();
    const nm = (container.querySelector('#ql-name') || {}).value || '';
    const em = (container.querySelector('#ql-email') || {}).value || '';
    const res = signInLocal({ displayName: nm, email: em });
    if(res.ok && typeof onRefresh === 'function') onRefresh();
   });
  }
 }

 function renderProfilePage(){
  const p = getProfile();
  const sc = computeScore();
  const caps = getAuthCapabilities();

  return '<div class="paper" style="max-width:1080px">' +
   '<div class="line" style="justify-content:space-between;align-items:center">' +
    '<div>' +
     '<span class="tag tag-doc">PROFİL · GİRİŞ &amp; KARİYER PUANI</span>' +
     '<h1 style="margin:6px 0 4px">' + (p.signedIn ? (sc.rank.icon + ' ' + esc(p.displayName) + ' — ' + esc(sc.rank.name)) : 'TALAŞ Atölye Girişi &amp; Kariyer Profili') + '</h1>' +
    '</div>' +
    '<button type="button" onclick="TALAS.uygulama.home()">← Ana Sayfaya Dön</button>' +
   '</div>' +

   '<div class="pdf-panel-grid" style="margin-top:14px;align-items:start">' +
    // SOL: Giris formu + Bulut Altyapisi + JSON Yedekleme
    '<section class="card">' +
     '<h2>' + (p.signedIn ? 'Atölye Profil Bilgilerin' : 'Giriş Yap / Yerel Profil Başlat') + '</h2>' +
     '<p class="muted" style="margin-top:0">Tarayıcında kayıtlı mevcut tüm ilerlemen otomatik korunur ve kariyer puanına yansır.</p>' +
     '<form id="prof-login-form">' +
      '<label>Ad Soyad / Usta Adı<input id="prof-name" required placeholder="Örn: Emre Ünlenen" value="' + esc(p.displayName) + '"></label>' +
      '<label>E-posta (isteğe bağlı — bulut hesabı hazırlığı)<input id="prof-email" type="email" placeholder="ornek@alan.com" value="' + esc(p.email) + '"></label>' +
      '<label>Atölye Adı (isteğe bağlı)<input id="prof-ws" placeholder="Örn: Ev Atölyem" value="' + esc(p.workshopName) + '"></label>' +
      '<div class="line" style="margin-top:10px">' +
       '<button type="submit" class="go" id="prof-save-btn">' + (p.signedIn ? '✓ Bilgileri Güncelle' : '✓ Giriş Yap &amp; Devam Et →') + '</button>' +
       (p.signedIn ? '<button type="button" id="prof-signout-btn">Oturumu Kapat (Puanlar Korunur)</button>' : '') +
      '</div>' +
      '<p id="prof-msg" class="muted" style="margin:8px 0 0;font-weight:600"></p>' +
     '</form>' +
     '<hr>' +
     '<h3>💾 Puan &amp; İlerleme Yedekleme (Taşınabilir JSON)</h3>' +
     '<p class="muted" style="font-size:13px">Başka tarayıcıya veya bilgisayara geçerken tüm puanlarını, tamamlanan 3D ürünlerini ve maliyet ayarlarını tek dosyada yedekleyip geri yükleyebilirsin.</p>' +
     '<div class="line">' +
      '<button type="button" id="prof-export-btn">⬇ Profil Yedeğini İndir (.json)</button>' +
      '<label class="btn-sm" style="display:inline-flex;align-items:center;cursor:pointer;margin:0;padding:8px 12px;border:1px solid #96a49a;border-radius:6px;background:#f4f7f4">⬆ Yedek Dosyası Yükle<input type="file" id="prof-import-inp" accept=".json,application/json" style="display:none"></label>' +
     '</div>' +
     '<div class="safety-note" style="margin-top:12px;background:#eef5f0;border-left-color:#52634F;color:#1e3026">' +
      '<strong>☁ Google ile Giriş &amp; Firebase Bulut Kayıt:</strong> ' +
      '<p style="margin:4px 0 8px;font-size:13px">' + esc((window.TALAS.bulutHesap && window.TALAS.bulutHesap.getStatus().storageNote) || 'Misafir modu açık · Kayıtlar bu tarayıcıda tutulur.') + '</p>' +
      '<div class="line" style="gap:8px">' +
       '<button type="button" class="go" id="prof-google-btn">🔐 Google ile Giriş Yap / Eşitle</button>' +
       '<button type="button" id="prof-rollback-btn">↩ Son Göçü Geri Al</button>' +
      '</div>' +
      '<p id="prof-cloud-msg" style="margin:6px 0 0;font-size:12.5px;font-weight:600"></p>' +
     '</div>' +
    '</section>' +

    // SAG: Kariyer Rutbe Merdiveni & Puan Kirilimi
    '<section class="card">' +
     '<div class="line" style="justify-content:space-between;align-items:baseline">' +
      '<h2 style="margin:0">' + sc.rank.icon + ' ' + esc(sc.rank.name) + '</h2>' +
      '<strong style="font:bold 22px monospace;color:#193830">' + sc.total.toLocaleString('tr-TR') + ' TP</strong>' +
     '</div>' +
     '<p class="muted" style="margin:4px 0 8px">' + esc(sc.rank.desc) + '</p>' +
     '<div class="career-bar" style="height:12px"><span style="width:' + sc.progressPct + '%"></span></div>' +
     '<p class="muted" style="font-size:12.5px;margin:6px 0 12px">' +
      (sc.nextRank ? ('Sonraki rütbe <strong>' + sc.nextRank.icon + ' ' + esc(sc.nextRank.name) + '</strong> için <b>' + sc.toNext.toLocaleString('tr-TR') + ' TP</b> kaldı.') : '👑 Profesyonel Tasarımcı rütbesine ulaştın!') +
     '</p>' +

     '<div class="metrics-grid" style="margin-bottom:12px">' +
      '<div><small>Ustalık Defteri (' + sc.completedLevels + '/25)</small><strong>' + sc.academyPoints + ' TP</strong></div>' +
      '<div><small>Mobilya Kütüphanesi (' + sc.completedModels + '/13)</small><strong>' + sc.libraryPoints + ' TP</strong></div>' +
      '<div><small>Alet Eğitimi (' + sc.completedQuizzes + '/4 test)</small><strong>' + sc.trainingPoints + ' TP</strong></div>' +
      '<div><small>Atölye &amp; Stüdyo</small><strong>' + sc.studioPoints + ' TP</strong></div>' +
     '</div>' +

     '<h3>Kariyer Rütbe Merdiveni</h3>' +
     '<div class="rank-ladder">' +
      RANKS.map((r, idx) => {
       const unlocked = sc.total >= r.min;
       const isCur = idx === sc.rankIdx;
       return '<div class="rank-step' + (unlocked ? ' is-unlocked' : '') + (isCur ? ' is-current' : '') + '">' +
        '<div><strong>' + r.icon + ' ' + esc(r.name) + '</strong><br><small class="muted">' + esc(r.desc) + '</small></div>' +
        '<span class="tag ' + (unlocked ? 'tag-doc' : 'tag-sim') + '">' + r.min.toLocaleString('tr-TR') + '+ TP ' + (isCur ? '★' : (unlocked ? '✓' : '🔒')) + '</span>' +
       '</div>';
      }).join('') +
     '</div>' +

     '<h3 style="margin-top:14px">Puan Kazanma Tablosu</h3>' +
     '<ul style="margin:6px 0;padding-left:18px;font-size:13px;line-height:1.6">' +
      '<li><strong>Ustalık Defteri 3D Bölümleri:</strong> Başlangıç +40, Orta +60, İleri +90, Zor +120, Profesyonel +160 TP (hatasız +25 TP)</li>' +
      '<li><strong>Mobilya Kütüphanesi (13 Ürün):</strong> Her tamamlanan 3D ürün +150 TP</li>' +
      '<li><strong>Elektrikli Alet Eğitimi (4 Makine):</strong> Teori okuma +20 TP, çoktan seçmeli test +60 TP</li>' +
      '<li><strong>Stüdyo Görevleri:</strong> Fotoğraf/PDF tarama +60 TP, 2D Levha Paftası +60 TP, m³ maliyet planı +30 TP</li>' +
     '</ul>' +

     (p.recentLog.length
      ? '<h3 style="margin-top:14px">Son Hareketler</h3><ul style="margin:6px 0;padding-left:18px;font-size:12.5px">' +
         p.recentLog.slice(0, 6).map(ev => '<li>' + esc(ev.label) + (ev.pts ? ' <strong>(+' + ev.pts + ' TP)</strong>' : '') + '</li>').join('') +
        '</ul>'
      : '') +
    '</section>' +
   '</div>' +
  '</div>';
 }

 function bindProfilePage(container, onRefresh){
  const msgEl = container.querySelector('#prof-msg');
  const gBtn = container.querySelector('#prof-google-btn');
  const rbBtn = container.querySelector('#prof-rollback-btn');
  const cMsg = container.querySelector('#prof-cloud-msg');
  if(gBtn && window.TALAS.bulutHesap){
   gBtn.addEventListener('click', async () => {
    gBtn.setAttribute('aria-busy', 'true');
    if(cMsg) cMsg.textContent = 'Google oturumu açılıyor…';
    const r = await window.TALAS.bulutHesap.signInWithGoogle();
    gBtn.removeAttribute('aria-busy');
    if(r.ok){
     if(cMsg) cMsg.textContent = '✓ Google hesabı bağlandı ve 14 yerel kayıt güvenle eşitlendi.';
     if(onRefresh) setTimeout(onRefresh, 350);
    }else if(cMsg){
     cMsg.textContent = '⚠ ' + (r.error || 'Giriş tamamlanamadı.');
    }
   });
  }
  if(rbBtn && window.TALAS.bulutHesap){
   rbBtn.addEventListener('click', () => {
    const r = window.TALAS.bulutHesap.restoreRollbackBackup();
    if(cMsg) cMsg.textContent = r.ok ? ('✓ ' + r.restoredKeys + ' yerel kayıt göç öncesi haline geri alındı.') : ('⚠ ' + r.error);
    if(r.ok && onRefresh) setTimeout(onRefresh, 300);
   });
  }
  const form = container.querySelector('#prof-login-form');
  if(form){
   form.addEventListener('submit', e => {
    e.preventDefault();
    const res = signInLocal({
     displayName: (container.querySelector('#prof-name') || {}).value || '',
     email: (container.querySelector('#prof-email') || {}).value || '',
     workshopName: (container.querySelector('#prof-ws') || {}).value || ''
    });
    if(res.ok){
     if(typeof onRefresh === 'function') onRefresh();
    }else if(msgEl){
     msgEl.textContent = res.error;
    }
   });
  }

  const outBtn = container.querySelector('#prof-signout-btn');
  if(outBtn){
   outBtn.addEventListener('click', () => {
    signOutLocal();
    if(typeof onRefresh === 'function') onRefresh();
   });
  }

  const expBtn = container.querySelector('#prof-export-btn');
  if(expBtn){
   expBtn.addEventListener('click', () => {
    const json = exportBackupJson();
    const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'talas-profil-yedek.json';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    if(msgEl) msgEl.textContent = '✓ Profil ve puan yedeği indirildi (talas-profil-yedek.json).';
   });
  }

  const impInp = container.querySelector('#prof-import-inp');
  if(impInp){
   impInp.addEventListener('change', async e => {
    const f = e.target.files[0];
    if(!f) return;
    try{
     const res = importBackupJson(await f.text());
     if(msgEl) msgEl.textContent = '✓ Yedek yüklendi: ' + res.score.total + ' TP (' + res.score.rank.name + ').';
     if(typeof onRefresh === 'function') onRefresh();
    }catch(err){
     if(msgEl) msgEl.textContent = 'Hata: ' + err.message;
    }
   });
  }
 }

 return {
  RANKS,
  TIER_POINTS,
  LIB_MODEL_POINTS,
  load,
  save,
  getProfile,
  computeScore,
  signInLocal,
  signOutLocal,
  recordWorkshopComplete,
  recordLibraryComplete,
  isLibraryCompleted,
  recordMilestone,
  recordTrainingUpdate,
  exportBackupJson,
  importBackupJson,
  registerAuthProvider,
  getAuthCapabilities,
  updateHeaderBadge,
  renderHomeStrip,
  bindHomeStrip,
  renderProfilePage,
  bindProfilePage
 };
})();
