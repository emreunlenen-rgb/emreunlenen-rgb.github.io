window.TALAS = window.TALAS || {};

// TALAŞ · Erişilebilirlik Seçenekleri Sayfası & Canlı Tercih Motoru
// Tercihler talas.a11y.1 anahtarında saklanır; depolama kapalıysa bellek içi çalışır.
window.TALAS.erisilebilirlik = (function(){
 'use strict';

 const KEY = 'talas.a11y.1';
 const DEFAULTS = {
  fontScale: 100, // 100 | 115 | 130
  highContrast: false,
  reducedMotion: false,
  readableSpacing: false,
  strongFocus: false,
  singleKeyShortcuts: true,
  voiceRate: 0.98 // 0.85 | 0.98 | 1.15
 };

 let prefs = Object.assign({}, DEFAULTS);

 function load(){
  try{
   const raw = JSON.parse(localStorage.getItem(KEY) || 'null');
   if(raw && typeof raw === 'object'){
    prefs = Object.assign({}, DEFAULTS, raw);
   }
   const sc = localStorage.getItem('talas.shortcuts.1');
   if(sc === '0') prefs.singleKeyShortcuts = false;
  }catch(_){}
  apply();
  return Object.assign({}, prefs);
 }

 function save(){
  try{
   localStorage.setItem(KEY, JSON.stringify(prefs));
   localStorage.setItem('talas.shortcuts.1', prefs.singleKeyShortcuts ? '1' : '0');
  }catch(_){}
  apply();
 }

 function apply(){
  const root = document.documentElement;
  if(!root) return;
  const scale = Number(prefs.fontScale) || 100;
  root.style.fontSize = scale + '%';
  root.classList.toggle('a11y-hc', !!prefs.highContrast);
  root.classList.toggle('a11y-rm', !!prefs.reducedMotion);
  root.classList.toggle('a11y-read', !!prefs.readableSpacing);
  root.classList.toggle('a11y-focus', !!prefs.strongFocus);
  const chk = document.getElementById('chk-single-shortcuts');
  if(chk) chk.checked = !!prefs.singleKeyShortcuts;
 }

 function update(patch){
  prefs = Object.assign({}, prefs, patch || {});
  save();
  return Object.assign({}, prefs);
 }

 function reset(){
  prefs = Object.assign({}, DEFAULTS);
  save();
  return Object.assign({}, prefs);
 }

 function renderPage(){
  return '<div class="paper" style="max-width:960px">' +
   '<div class="line" style="justify-content:space-between;align-items:center;margin-bottom:14px">' +
    '<div>' +
     '<span class="d2-eyebrow" style="margin-bottom:6px">WCAG 2.2 AA · KİŞİSEL ERİŞİLEBİLİRLİK</span>' +
     '<h1 tabindex="-1" style="margin:0;font-size:clamp(24px,3.2vw,34px)">Erişilebilirlik Seçenekleri</h1>' +
    '</div>' +
    '<button type="button" class="d2-hero-subbtn" onclick="TALAS.uygulama.home()">← Öğren’e Dön</button>' +
   '</div>' +
   '<p class="muted" style="margin:0 0 18px;font-size:15px">Tüm ayarlar anında uygulanır ve bu tarayıcıda saklanır. İstediğin zaman tek tıkla sıfırlayabilirsin.</p>' +

   '<div class="a11y-grid">' +
    '<section class="card a11y-card">' +
     '<h2>Yazı Boyutu</h2>' +
     '<p class="muted">Okuma konforuna göre arayüz metin ölçeğini seç.</p>' +
     '<div class="d2-seg-bar" role="radiogroup" aria-label="Yazı boyutu">' +
      [[100, '%100 Normal'], [115, '%115 Büyük'], [130, '%130 Çok Büyük']].map(([v, l]) =>
       '<button type="button" role="radio" aria-checked="' + (prefs.fontScale === v) + '" class="d2-seg-btn' + (prefs.fontScale === v ? ' is-active' : '') + '" data-a11y-font="' + v + '">' + l + '</button>'
      ).join('') +
     '</div>' +
    '</section>' +

    '<section class="card a11y-card">' +
     '<h2>Görsel Netlik ve Kontrast</h2>' +
     '<label class="chk a11y-toggle"><input type="checkbox" id="a11y-hc"' + (prefs.highContrast ? ' checked' : '') + '> <span><strong>Yüksek Kontrast Modu</strong><br><small class="muted">Metin, kenarlık ve düğme karşıtlığını en üst düzeye çıkarır.</small></span></label>' +
     '<label class="chk a11y-toggle"><input type="checkbox" id="a11y-read"' + (prefs.readableSpacing ? ' checked' : '') + '> <span><strong>Geniş Okuma Aralığı</strong><br><small class="muted">Satır yüksekliği ve harf aralığını artırarak disleksi dostu okuma sağlar.</small></span></label>' +
    '</section>' +

    '<section class="card a11y-card">' +
     '<h2>Hareket ve Klavye Odağı</h2>' +
     '<label class="chk a11y-toggle"><input type="checkbox" id="a11y-rm"' + (prefs.reducedMotion ? ' checked' : '') + '> <span><strong>Hareketleri Azalt</strong><br><small class="muted">Geçiş ve animasyonları kapatır.</small></span></label>' +
     '<label class="chk a11y-toggle"><input type="checkbox" id="a11y-focus"' + (prefs.strongFocus ? ' checked' : '') + '> <span><strong>Güçlü Klavye Odak Çerçevesi</strong><br><small class="muted">Tab ile gezinirken odak halkasını belirginleştirir.</small></span></label>' +
     '<label class="chk a11y-toggle"><input type="checkbox" id="a11y-keys"' + (prefs.singleKeyShortcuts ? ' checked' : '') + '> <span><strong>Tek Tuşlu Kısayollar (R, L, M, X)</strong><br><small class="muted">Yanlışlıkla tetiklenmeyi önlemek için kapatılabilir.</small></span></label>' +
    '</section>' +

    '<section class="card a11y-card">' +
     '<h2>Ses Kanalları ve Marka Motifi</h2>' +
     (function(){
      const ch = (window.TALAS.ses && window.TALAS.ses.getChannels) ? window.TALAS.ses.getChannels() : { physical: true, notification: true, guide: true };
      return '<label class="chk a11y-toggle"><input type="checkbox" id="a11y-ch-phys"' + (ch.physical ? ' checked' : '') + '> <span><strong>Fiziksel Takım Sesleri</strong><br><small class="muted">Testere, matkap, planya ve ahşap dokunuşları.</small></span></label>' +
       '<label class="chk a11y-toggle"><input type="checkbox" id="a11y-ch-notif"' + (ch.notification ? ' checked' : '') + '> <span><strong>Marimba Bildirim Sesleri</strong><br><small class="muted">Doğru işlem, birleşim ve tamamlama motifi.</small></span></label>' +
       '<label class="chk a11y-toggle"><input type="checkbox" id="a11y-ch-guide"' + (ch.guide ? ' checked' : '') + '> <span><strong>Güvenlik / Rehber Uyarıları</strong><br><small class="muted">Woodblock güvenlik uyarıları (sessiz modda metin kalıcıdır).</small></span></label>';
     })() +
     '<div class="line" style="margin-top:6px">' +
      '<button type="button" class="d2-hero-subbtn" id="a11y-test-motif">🎵 Marka Motifini Dinle (Re4–La4–Fa♯4–Re5)</button>' +
     '</div>' +
    '</section>' +
   '</div>' +

   '<div class="line" style="justify-content:space-between;margin-top:18px">' +
    '<span id="a11y-status" role="status" aria-live="polite" class="muted" style="font-weight:600"></span>' +
    '<button type="button" id="a11y-reset-btn">Varsayılanlara Sıfırla</button>' +
   '</div>' +
  '</div>';
 }

 function bindPage(container, onRerender){
  const statusEl = container.querySelector('#a11y-status');
  const notify = txt => { if(statusEl) statusEl.textContent = '✓ ' + txt; };

  container.querySelectorAll('[data-a11y-font]').forEach(btn => {
   btn.addEventListener('click', () => {
    update({ fontScale: Number(btn.dataset.a11yFont) });
    if(onRerender) onRerender();
   });
  });
  container.querySelectorAll('[data-a11y-rate]').forEach(btn => {
   btn.addEventListener('click', () => {
    update({ voiceRate: Number(btn.dataset.a11yRate) });
    if(onRerender) onRerender();
   });
  });
  const bindChk = (sel, key, label) => {
   const el = container.querySelector(sel);
   if(el) el.addEventListener('change', () => {
    update({ [key]: !!el.checked });
    notify(label + (el.checked ? ' açıldı.' : ' kapatıldı.'));
   });
  };
  bindChk('#a11y-hc', 'highContrast', 'Yüksek kontrast');
  bindChk('#a11y-read', 'readableSpacing', 'Geniş okuma aralığı');
  bindChk('#a11y-rm', 'reducedMotion', 'Hareketleri azaltma');
  bindChk('#a11y-focus', 'strongFocus', 'Güçlü odak çerçevesi');
  bindChk('#a11y-keys', 'singleKeyShortcuts', 'Tek tuşlu kısayollar');

  const bindCh = (sel, ch, lbl) => {
   const el = container.querySelector(sel);
   if(el && window.TALAS.ses && window.TALAS.ses.setChannel){
    el.addEventListener('change', () => {
     window.TALAS.ses.setChannel(ch, !!el.checked);
     notify(lbl + (el.checked ? ' açıldı.' : ' kapatıldı.'));
    });
   }
  };
  bindCh('#a11y-ch-phys', 'physical', 'Fiziksel takım sesleri');
  bindCh('#a11y-ch-notif', 'notification', 'Marimba bildirim sesleri');
  bindCh('#a11y-ch-guide', 'guide', 'Güvenlik uyarı sesleri');

  const tm = container.querySelector('#a11y-test-motif');
  if(tm) tm.addEventListener('click', () => {
   if(window.TALAS.ses) window.TALAS.ses.play('fanfare');
   notify('TALAŞ marka motifi (Re4–La4–Fa♯4–Re5) çalındı.');
  });
  const rst = container.querySelector('#a11y-reset-btn');
  if(rst) rst.addEventListener('click', () => {
   reset();
   if(onRerender) onRerender();
  });
 }

 // Ana React uygulamasından gelen erişilebilirlik ayarlarını canlı senkronize et
 if(typeof window !== 'undefined'){
  window.addEventListener('message', (e) => {
   if(!e.data || e.data.type !== 'talas-a11y-sync' || !e.data.settings) return;
   const s = e.data.settings;
   const fontScale = s.fontScale === 'xlarge' ? 125 : s.fontScale === 'large' ? 115 : 100;
   update({
    fontScale,
    highContrast: !!s.highContrast,
    readableSpacing: !!s.dyslexiaMode,
    reducedMotion: !!s.reducedMotion,
    strongFocus: !!s.highlightLinks
   });
  });
 }

 return {
  KEY,
  load,
  get: () => Object.assign({}, prefs),
  update,
  reset,
  apply,
  renderPage,
  bindPage
 };
})();
