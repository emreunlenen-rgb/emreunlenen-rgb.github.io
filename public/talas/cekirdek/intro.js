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
  const gap = Math.round((100 - pct) * 0.44);
  const locked = pct >= 95;
  const rightX = 136 + gap;
  // Kavela önce (arkada) çizilir; iki ahşap panel üzerine kapanarak kavelayı içine alır!
  return '<svg viewBox="0 0 340 132" style="width:100%;height:auto;display:block;border-radius:10px;background:#1A2E26" role="img" aria-label="Kavela birleşim örneği">' +
   // 1. Kavela pimi (ahşap panellerin ARKA katmanında — birleşince içeri gömülür)
   '<rect x="' + (116 + Math.round(gap * 0.45)) + '" y="58" width="48" height="14" rx="5" fill="#8C623D" stroke="#593B20" stroke-width="1.2"/>' +
   // 2. Sol Yan Panel (ön katman — kavelanın sol yarısını örter)
   '<rect x="26" y="42" width="110" height="46" rx="4" fill="#C99B62" stroke="#F5D48C" stroke-width="1.5"/>' +
   // Sol panel içi gizli delik yuvası (ince kesikli röntgen çizgisi)
   '<rect x="114" y="57" width="22" height="16" rx="3" fill="rgba(26,46,38,0.18)" stroke="rgba(41,30,18,0.45)" stroke-width="1" stroke-dasharray="3 2"/>' +
   '<text x="74" y="70" fill="#1C1914" font-size="11.5" font-family="monospace" font-weight="bold" text-anchor="middle">YAN PANEL</text>' +
   // 3. Sağ Raf Parçası (ön katman — kaydıkça kavelanın sağ yarısını örter)
   '<rect x="' + rightX + '" y="42" width="136" height="46" rx="4" fill="#DFBA86" stroke="' + (locked ? '#6BF0A8' : '#F5D48C') + '" stroke-width="2"/>' +
   // Sağ panel içi gizli delik yuvası (2 mm dip boşluklu)
   '<rect x="' + rightX + '" y="57" width="26" height="16" rx="3" fill="rgba(26,46,38,0.18)" stroke="rgba(41,30,18,0.45)" stroke-width="1" stroke-dasharray="3 2"/>' +
   '<text x="' + (rightX + 74) + '" y="70" fill="#1C1914" font-size="11.5" font-family="monospace" font-weight="bold" text-anchor="middle">RAF PARÇASI</text>' +
   '<text x="170" y="116" fill="' + (locked ? '#6BF0A8' : '#FFE099') + '" font-size="12" font-family="monospace" font-weight="bold" text-anchor="middle">' +
    (locked ? '✓ Kavela yuvasına oturdu — 2 mm tutkal boşluğu korundu' : ('Kalan boşluk: ' + Math.round((100 - pct) * 0.4) + ' mm · Birleştirmek için kaydır')) +
   '</text>' +
  '</svg>';
 }

 const STEPS = [
  {
   kicker: 'ADIM 1 / 5 · EKİPMANINI SEÇ',
   title: 'Atölye ekipmanını seç — deneyim sana göre şekillensin.',
   body: 'Elindeki aletlere göre kesim önerileri, kütüphane rotası ve çalışma adımları otomatik uyarlanır. İstediğin zaman değiştirebilirsin.',
   renderStage: () => {
    const rawP = (window.TALAS && window.TALAS.ekipman && window.TALAS.ekipman.getPreset) ? window.TALAS.ekipman.getPreset() : 'hobi';
    const cur = typeof rawP === 'string' ? rawP : ((rawP && rawP.id) || 'hobi');
    const opts = [
     ['ev', '🪚', 'Evde Temel Aletler', 'El testeresi, metre, gönye, matkap · Yapı market kestirmeli kolay başlangıç'],
     ['hobi', '⚡', 'Hobi Tezgâhı', 'Daire/gönye testere, işkence, kavela kılavuzu · Verev açılı kendin yap deneyimi'],
     ['atolye', '🏭', 'Tam Marangozhane', 'Tezgâh testere, planya, freze · 3 mm kerf paftası ve 6000×4000 mm atölye planı']
    ];
    return '<div class="d2-exp-grid" role="group" aria-label="Ekipman deneyimi seçimi">' +
     opts.map(([id, ico, nm, ds]) =>
      '<button type="button" class="d2-exp-btn' + (cur === id ? ' is-selected' : '') + '" data-intro-preset="' + id + '">' +
       '<span class="d2-exp-ico">' + ico + '</span>' +
       '<strong>' + nm + '</strong>' +
       '<small>' + ds + '</small>' +
      '</button>'
     ).join('') +
    '</div>';
   },
   nextLabel: 'Seçimle Devam Et →'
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

  d.querySelectorAll('[data-intro-preset]').forEach(btn => {
   btn.onclick = () => {
    const id = btn.dataset.introPreset;
    if(window.TALAS && window.TALAS.ekipman) window.TALAS.ekipman.setPreset(id);
    try{ localStorage.setItem('talas.exp_chosen.1', id); }catch(_){}
    d.querySelectorAll('[data-intro-preset]').forEach(b => b.classList.toggle('is-selected', b === btn));
    if(window.TALAS && window.TALAS.uygulama && window.TALAS.uygulama.getScreen && window.TALAS.uygulama.getScreen() === 'home'){
     window.TALAS.uygulama.home();
    }
   };
  });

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
