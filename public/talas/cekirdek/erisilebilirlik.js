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
     '<h2>Sesli Usta Okuma Hızı</h2>' +
     '<p class="muted">Atölyede parça ölçüleri ve açıları okunurken konuşma hızını ayarla.</p>' +
     '<div class="d2-seg-bar" role="radiogroup" aria-label="Sesli Usta hızı">' +
      [[0.85, 'Yavaş (0,85×)'], [0.98, 'Normal (1×)'], [1.15, 'Hızlı (1,15×)']].map(([v, l]) =>
       '<button type="button" role="radio" aria-checked="' + (Math.abs(prefs.voiceRate - v) < 0.03) + '" class="d2-seg-btn' + (Math.abs(prefs.voiceRate - v) < 0.03 ? ' is-active' : '') + '" data-a11y-rate="' + v + '">' + l + '</button>'
      ).join('') +
     '</div>' +
     '<button type="button" class="d2-hero-subbtn" id="a11y-test-voice" style="margin-top:8px">🔊 Örnek Sesli Okumayı Dinle</button>' +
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

  const tv = container.querySelector('#a11y-test-voice');
  if(tv) tv.addEventListener('click', () => {
   if(window.TALAS.sesliUsta) window.TALAS.sesliUsta.speak('Sesli Usta hazır. Örnek parça P01, boyu 500 milimetre, 90 derece dik kesim.');
   notify('Sesli okuma denendi.');
  });
  const rst = container.querySelector('#a11y-reset-btn');
  if(rst) rst.addEventListener('click', () => {
   reset();
   if(onRerender) onRerender();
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
