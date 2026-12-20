window.TALAS = window.TALAS || {};

// TALAŞ · Design 2.0 · Etkileşimli İlk Kullanım (45-60 sn, Kendi Hızında, Atlanabilir)
// - Otomatik zaman aşımı yoktur; gerçek kullanıcı verisini değiştirmez.
// - Sürümlenmiş yerel saklama (talas.intro.v2) kullanır; depolama kapalıysa bozulmaz.
// - Yardım (?) menüsünden her zaman yeniden açılabilir.
window.TALAS.intro = (function(){
 'use strict';

 const KEY = 'talas.intro.v2';
 let dlg = null;
 let step = 0;
 let jointPos = 25; // Adım 3 etkileşimli güvenli kavela birleşimi (0..100%)
 let lastFocus = null;

 function safeRead(){
  try{ return JSON.parse(localStorage.getItem(KEY) || 'null'); }catch(_){ return null; }
 }

 function safeWrite(status){
  try{ localStorage.setItem(KEY, JSON.stringify({ status, at: new Date().toISOString(), v: 2 })); }catch(_){}
 }

 function isCompletedOrSkipped(){
  const d = safeRead();
  return !!(d && (d.status === 'done' || d.status === 'skipped'));
 }

 function ensureDialog(){
  if(dlg && dlg.isConnected) return dlg;
  dlg = document.createElement('dialog');
  dlg.id = 'talas-intro-dialog';
  dlg.className = 'd2-intro';
  dlg.setAttribute('aria-modal', 'true');
  dlg.setAttribute('aria-labelledby', 'd2-intro-title');
  dlg.addEventListener('cancel', e => {
   e.preventDefault();
   close('skipped');
  });
  document.body.appendChild(dlg);
  return dlg;
 }

 function renderJointSvg(pct){
  const gap = Math.round((100 - pct) * 0.42);
  const locked = pct >= 95;
  return '<svg viewBox="0 0 340 130" style="width:100%;height:auto;display:block;border-radius:8px;background:#1A2E26" role="img" aria-label="Kavela birleşim örneği">' +
   '<rect x="26" y="42" width="110" height="46" rx="4" fill="#C99B62" stroke="#F5D48C" stroke-width="1.5"/>' +
   '<text x="81" y="70" fill="#1C1914" font-size="12" font-family="monospace" font-weight="bold" text-anchor="middle">YAN PANEL</text>' +
   // Kavela pimi
   '<rect x="' + (126 + Math.round(gap * 0.4)) + '" y="58" width="44" height="14" rx="4" fill="#805B3D" stroke="#F5D48C" stroke-width="1.2"/>' +
   // Sağ raf parçası
   '<rect x="' + (136 + gap) + '" y="42" width="136" height="46" rx="4" fill="#DFBA86" stroke="' + (locked ? '#6BF0A8' : '#F5D48C') + '" stroke-width="2"/>' +
   '<text x="' + (204 + gap) + '" y="70" fill="#1C1914" font-size="12" font-family="monospace" font-weight="bold" text-anchor="middle">RAF PARÇASI</text>' +
   '<text x="170" y="116" fill="' + (locked ? '#6BF0A8' : '#FFE099') + '" font-size="12" font-family="monospace" font-weight="bold" text-anchor="middle">' +
    (locked ? '✓ Birleşim oturdu — 2 mm tutkal boşluğu korundu' : ('Kalan boşluk: ' + Math.round((100 - pct) * 0.4) + ' mm · Birleştirmek için kaydır')) +
   '</text>' +
  '</svg>';
 }

 const STEPS = [
  {
   kicker: 'ADIM 1 / 5 · HOŞ GELDİN',
   title: 'Her ürün bir fikirle başlar.',
   body: 'TALAŞ, kendi hızında ahşap işçiliğini öğrenmen, ölçüleri güvenle denemen ve ilk kesimden önce kendi mobilyanı planlaman için tasarlandı.',
   renderStage: () =>
    '<div class="d2-intro-stage">' +
     '<strong>30 saniyede keşfet:</strong>' +
     '<p style="margin:0;font-size:14px">Bu kısa tur gerçek kayıtlarını değiştirmez. İstediğin zaman <strong>Atla</strong> diyebilir veya üstteki <strong>?</strong> menüsünden tekrar açabilirsin.</p>' +
    '</div>',
   nextLabel: 'Başla →'
  },
  {
   kicker: 'ADIM 2 / 5 · ÖLÇÜ VE ARAÇLAR',
   title: 'Ahşabı ve araçları tanı.',
   body: 'Gerçek marangozlukta testere bıçağının kalınlığı (kerf) parçadan pay alır. TALAŞ bunu her adımda görsel ve milimetrik olarak gösterir.',
   renderStage: () =>
    '<div class="d2-intro-stage">' +
     '<strong>Örnek: 3 mm Testere İzi (Kerf)</strong>' +
     '<p style="margin:0;font-size:14px">500 mm raf keserken bıçağı çizginin <strong>fire (sağ)</strong> tarafına hizalamazsan parça 1,5 mm kısa çıkar. TALAŞ bunu kesimden önce güvenle prova etmeni sağlar.</p>' +
    '</div>',
   nextLabel: 'Devam →'
  },
  {
   kicker: 'ADIM 3 / 5 · ETKİLEŞİMLİ ÖRNEK',
   title: 'Birleşimleri keşfet.',
   body: 'Aşağıdaki güvenli kavela birleşimini sürgüyle veya tek tıkla birleştir. Tüm 3B sahnelerde hem fare/dokunmatik hem klavye alternatifleri bulunur.',
   renderStage: () =>
    '<div class="d2-intro-stage">' +
     '<div id="d2-intro-svg">' + renderJointSvg(jointPos) + '</div>' +
     '<label for="d2-intro-joint" style="margin:0;font-weight:700;font-size:13.5px">Birleşimi kaydır (%<span id="d2-intro-pct">' + jointPos + '</span>)</label>' +
     '<input type="range" id="d2-intro-joint" min="0" max="100" step="5" value="' + jointPos + '">' +
     '<div style="display:flex;gap:8px;flex-wrap:wrap">' +
      '<button type="button" class="d2-hero-subbtn" id="d2-intro-snap" style="min-height:38px;padding:6px 12px">⚡ Tek Tıkla Birleştir (Klavye Alternatifi)</button>' +
      '<span id="d2-intro-live" aria-live="polite" style="font-size:13px;color:var(--ok);font-weight:600;align-self:center">' + (jointPos >= 95 ? '✓ Birleşim tamamlandı!' : '') + '</span>' +
     '</div>' +
    '</div>',
   nextLabel: 'Devam →'
  },
  {
   kicker: 'ADIM 4 / 5 · GÜVENLİ SINIRLAR',
   title: 'Kendi hızında öğren.',
   body: 'Her modelde önce malzeme listesi ve güvenlik ön koşullarını görürsün; hazır olduğunda 3B tezgâhta uygulayabilir veya Sesli Usta’dan yardım alabilirsin.',
   renderStage: () =>
    '<div class="d2-intro-stage" style="border-left:4px solid var(--danger);background:#FBF0EC">' +
     '<strong>⚠ Atölye Güvenliği Hatırlatması</strong>' +
     '<p style="margin:0;font-size:14px">Gözlük, kulaklık, parça sabitleme ve bıçak koruması her ilgili adımda görünür kalır. TALAŞ eğitim amaçlı bir simülasyondur; gerçek elektrikli alet kullanımı için yeterlilik belgesi yerine geçmez.</p>' +
    '</div>',
   nextLabel: 'Devam →'
  },
  {
   kicker: 'ADIM 5 / 5 · HAZIRSIN',
   title: 'Kendi ellerinle üret.',
   body: 'Artık ilk duvar rafını 3B tezgâhta deneyebilir, 21 hazır modeli keşfedebilir veya Ustanın Defteri’nde kendi mobilyanı planlayabilirsin.',
   renderStage: () =>
    '<div class="d2-intro-stage">' +
     '<strong>Nereden başlamak istersin?</strong>' +
     '<p style="margin:0;font-size:14px">“İlk ürününü keşfet” ile doğrudan Başlangıç duvar rafı kılavuzunu açabilir veya ana sayfadan kendi hızında ilerleyebilirsin.</p>' +
    '</div>',
   nextLabel: 'İlk ürününü keşfet →'
  }
 ];

 function render(){
  const d = ensureDialog();
  const s = STEPS[step];
  d.innerHTML =
   '<div class="d2-intro-top">' +
    '<div class="d2-intro-dots" aria-label="Adım ' + (step + 1) + ' / ' + STEPS.length + '">' +
     STEPS.map((_, i) => '<span class="d2-intro-dot' + (i === step ? ' is-active' : (i < step ? ' is-done' : '')) + '"></span>').join('') +
    '</div>' +
    '<div style="display:flex;gap:8px;align-items:center">' +
     '<button type="button" id="d2-intro-skip" style="min-height:36px;padding:5px 11px;font-size:13px">Atla</button>' +
     '<button type="button" id="d2-intro-close" aria-label="Tanıtımı kapat" style="min-height:36px;min-width:36px;padding:5px 10px;font-size:14px">✕</button>' +
    '</div>' +
   '</div>' +
   '<div class="d2-intro-body">' +
    '<span class="d2-eyebrow" style="width:fit-content;margin:0">' + s.kicker + '</span>' +
    '<h2 id="d2-intro-title">' + s.title + '</h2>' +
    '<p>' + s.body + '</p>' +
    s.renderStage() +
   '</div>' +
   '<div class="d2-intro-foot">' +
    '<button type="button" id="d2-intro-prev"' + (step === 0 ? ' disabled' : '') + ' style="min-height:44px">← Geri</button>' +
    '<button type="button" class="go" id="d2-intro-next" style="min-height:44px;padding:10px 20px">' + s.nextLabel + '</button>' +
   '</div>';

  d.querySelector('#d2-intro-skip').onclick = () => close('skipped');
  d.querySelector('#d2-intro-close').onclick = () => close('skipped');
  d.querySelector('#d2-intro-prev').onclick = () => { if(step > 0){ step--; render(); } };
  d.querySelector('#d2-intro-next').onclick = () => {
   if(step < STEPS.length - 1){
    step++;
    render();
   }else{
    close('done');
    if(window.TALAS.uygulama){
     window.TALAS.uygulama.series(0);
     window.TALAS.uygulama.manual(0);
    }
   }
  };

  const rng = d.querySelector('#d2-intro-joint');
  const snap = d.querySelector('#d2-intro-snap');
  const updateJoint = val => {
   jointPos = Math.max(0, Math.min(100, Number(val) || 0));
   const svgHost = d.querySelector('#d2-intro-svg');
   const pctEl = d.querySelector('#d2-intro-pct');
   const liveEl = d.querySelector('#d2-intro-live');
   if(svgHost) svgHost.innerHTML = renderJointSvg(jointPos);
   if(pctEl) pctEl.textContent = String(jointPos);
   if(liveEl) liveEl.textContent = jointPos >= 95 ? '✓ Birleşim tamamlandı!' : ('Konum: %' + jointPos);
  };
  if(rng) rng.addEventListener('input', e => updateJoint(e.target.value));
  if(snap) snap.addEventListener('click', () => {
   if(rng) rng.value = '100';
   updateJoint(100);
  });
 }

 function open(startStep){
  lastFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
  step = Number.isInteger(startStep) ? Math.max(0, Math.min(STEPS.length - 1, startStep)) : 0;
  jointPos = 25;
  const d = ensureDialog();
  render();
  if(!d.open) d.showModal();
  const nextBtn = d.querySelector('#d2-intro-next');
  if(nextBtn) nextBtn.focus();
 }

 function close(status){
  safeWrite(status || 'skipped');
  if(dlg && dlg.open) dlg.close();
  if(lastFocus && lastFocus.isConnected){
   try{ lastFocus.focus(); }catch(_){}
  }
 }

 function maybeOpenOnFirstVisit(){
  // Test sayfasında (kontrol.html) otomatik açılmaz
  if(document.getElementById('test-report')) return false;
  if(isCompletedOrSkipped()) return false;
  open(0);
  return true;
 }

 function resetForTest(){
  try{ localStorage.removeItem(KEY); }catch(_){}
 }

 return {
  KEY,
  STEPS,
  open,
  close,
  isCompletedOrSkipped,
  maybeOpenOnFirstVisit,
  resetForTest
 };
})();
