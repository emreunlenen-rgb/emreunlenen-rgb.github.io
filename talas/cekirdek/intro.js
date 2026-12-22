window.TALAS = window.TALAS || {};

// TALAŞ · İlk Talaş · Atlanabilir 3 Adımlı Tanıtım (Ürün seç · İncele · Dene)
// - "Atölyene hoş geldin" karşılama + aktif misafir modu + pasif "Google ile devam et (Yakında)"
// - Otomatik zaman aşımı yoktur; deneyimli kullanıcıya zorunlu gösterilmez.
// - Yardım (?) menüsünden her zaman tekrar açılabilir.
window.TALAS.intro = (function(){
 'use strict';

 const KEY = 'talas.intro.v2';
 let dlg = null;
 let step = 0;
 let jointPos = 25;
 let lastFocus = null;

 function safeRead(){
  try{ return JSON.parse(localStorage.getItem(KEY) || 'null'); }catch(_){ return null; }
 }

 function safeWrite(status){
  try{ localStorage.setItem(KEY, JSON.stringify({ status, at: new Date().toISOString(), v: 2 })); }catch(_){}
 }

 function hasExistingProgress(){
  try{
   const a1 = JSON.parse(localStorage.getItem('talas.akademi.1') || '{}');
   if(Object.values(a1).some(v => Number(v) > 0)) return true;
   const a2 = JSON.parse(localStorage.getItem('talas.akademi.2') || '{}');
   if(a2 && a2.proof && Object.values(a2.proof).some(v => Number(v) > 0)) return true;
  }catch(_){}
  return false;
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
  return '<svg viewBox="0 0 340 132" style="width:100%;height:auto;display:block;border-radius:10px;background:#1A2E26" role="img" aria-label="Kavela birleşim örneği">' +
   '<rect x="' + (116 + Math.round(gap * 0.45)) + '" y="58" width="48" height="14" rx="5" fill="#8C623D" stroke="#593B20" stroke-width="1.2"/>' +
   '<rect x="26" y="42" width="110" height="46" rx="4" fill="#C99B62" stroke="#F5D48C" stroke-width="1.5"/>' +
   '<rect x="114" y="57" width="22" height="16" rx="3" fill="rgba(26,46,38,0.18)" stroke="rgba(41,30,18,0.45)" stroke-width="1" stroke-dasharray="3 2"/>' +
   '<text x="74" y="70" fill="#1C1914" font-size="11.5" font-family="monospace" font-weight="bold" text-anchor="middle">YAN PANEL</text>' +
   '<rect x="' + rightX + '" y="42" width="136" height="46" rx="4" fill="#DFBA86" stroke="' + (locked ? '#6BF0A8' : '#F5D48C') + '" stroke-width="2"/>' +
   '<rect x="' + rightX + '" y="57" width="26" height="16" rx="3" fill="rgba(26,46,38,0.18)" stroke="rgba(41,30,18,0.45)" stroke-width="1" stroke-dasharray="3 2"/>' +
   '<text x="' + (rightX + 74) + '" y="70" fill="#1C1914" font-size="11.5" font-family="monospace" font-weight="bold" text-anchor="middle">RAF PARÇASI</text>' +
   '<text x="170" y="116" fill="' + (locked ? '#6BF0A8' : '#FFE099') + '" font-size="12" font-family="monospace" font-weight="bold" text-anchor="middle">' +
    (locked ? '✓ Kavela yuvasına oturdu — 2 mm tutkal boşluğu korundu' : ('Kalan boşluk: ' + Math.round((100 - pct) * 0.4) + ' mm · Birleştirmek için kaydır')) +
   '</text>' +
  '</svg>';
 }

 const STEPS = [
  {
   kicker: 'ADIM 1 / 3 · ÜRÜN SEÇ',
   title: 'Atölyene hoş geldin.',
   body: 'Meraktan ustalığa — kendi hızında, hayal ettiğin ahşap ürünü üret. Ekipmanını seçerek sana özel deneyimi başlat; kayıtların bu tarayıcıda güvenle tutulur.',
   renderStage: () => {
    const rawP = (window.TALAS && window.TALAS.ekipman && window.TALAS.ekipman.getPreset) ? window.TALAS.ekipman.getPreset() : 'hobi';
    const cur = typeof rawP === 'string' ? rawP : ((rawP && rawP.id) || 'hobi');
    const logoHtml = (window.TALAS && window.TALAS.logo)
     ? '<div style="margin-bottom:6px">' + (window.TALAS.logo.brandImg ? window.TALAS.logo.brandImg({ width: 148, alt: 'TALAŞ' }) : window.TALAS.logo.svg({ width: 136, ink: '#292824' })) + '</div>'
     : '';
    const opts = [
     ['ev', '🪚', 'Evde Temel Aletler', 'El testeresi, metre, gönye, matkap'],
     ['hobi', '⚡', 'Hobi Tezgâhı', 'Daire testere, işkence, kavela kılavuzu'],
     ['atolye', '🏭', 'Tam Marangozhane', 'Tezgâh testere, planya, 6000×4000 oda planı']
    ];
    return logoHtml +
     '<div class="d2-exp-grid" role="group" aria-label="Ekipman deneyimi seçimi">' +
      opts.map(([id, ico, nm, ds]) =>
       '<button type="button" class="d2-exp-btn' + (cur === id ? ' is-selected' : '') + '" data-intro-preset="' + id + '">' +
        '<span class="d2-exp-ico">' + ico + '</span>' +
        '<strong>' + nm + '</strong>' +
        '<small>' + ds + '</small>' +
       '</button>'
      ).join('') +
     '</div>' +
     '<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;justify-content:space-between;margin-top:4px">' +
      '<button type="button" class="d2-google-btn" id="d2-google-login">🔐 Google ile devam et</button>' +
      '<small id="d2-google-msg" style="color:var(--ink-muted)">Misafir modu açık · Kayıtlar bu tarayıcıda tutulur.</small>' +
     '</div>';
   },
   nextLabel: 'Birleşimi incele →'
  },
  {
   kicker: 'ADIM 2 / 3 · İNCELE',
   title: 'Raflar nasıl birleşiyor? Birleşimi incele.',
   body: 'Kavela pimi iki parçanın içine gömülür, 3 mm testere izi (kerf) ise kesim öncesi hesaplanır. Aşağıdaki kavela birleşimini sürgüyle veya tek tıkla dene.',
   renderStage: () =>
    '<div class="d2-intro-stage">' +
     '<div id="d2-intro-svg">' + renderJointSvg(jointPos) + '</div>' +
     '<label for="d2-intro-joint" style="margin:0;font-weight:700;font-size:13.5px">Birleşimi kaydır (%<span id="d2-intro-pct">' + jointPos + '</span>)</label>' +
     '<input type="range" id="d2-intro-joint" min="0" max="100" step="5" value="' + jointPos + '">' +
     '<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">' +
      '<button type="button" class="d2-hero-subbtn" id="d2-intro-snap" style="min-height:40px;padding:6px 12px">⚡ Tek Tıkla Birleştir</button>' +
      '<span id="d2-intro-live" aria-live="polite" style="font-size:13px;color:var(--ok);font-weight:600">' + (jointPos >= 95 ? '✓ Birleşim tamamlandı!' : '') + '</span>' +
     '</div>' +
    '</div>',
   nextLabel: 'Güvenli denemeye geç →'
  },
  {
   kicker: 'ADIM 3 / 3 · DENE',
   title: 'Kendi ellerinle dene.',
   body: 'Her işlemden önce güvenlik uyarısı ve net ölçüler görünür. TALAŞ eğitim amaçlı bir simülasyondur; gerçek elektrikli alet yeterlilik belgesi yerine geçmez.',
   renderStage: () =>
    '<div class="d2-intro-stage" style="border-left:4px solid var(--danger);background:#FBF0EC">' +
     '<strong>⚠ İlk Kesimden Önce Güvenlik</strong>' +
     '<p style="margin:0;font-size:14px">Gözlük, kulaklık, parça sabitleme ve bıçak koruması her ilgili adımda erişilebilir kalır. Hazırsan ilk duvar rafını 3B tezgâhta deneyebilir veya atölyeyi keşfedebilirsin.</p>' +
    '</div>',
   nextLabel: 'Atölyeyi keşfet →'
  }
 ];

 function render(){
  const d = ensureDialog();
  const s = STEPS[step];
  const hasProg = hasExistingProgress();
  const nextText = (step === STEPS.length - 1 && hasProg) ? 'Kaldığın yerden devam et →' : s.nextLabel;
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
    '<button type="button" class="go" id="d2-intro-next" style="min-height:44px;padding:10px 20px">' + nextText + '</button>' +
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

  const gLoginBtn = d.querySelector('#d2-google-login');
  const gLoginMsg = d.querySelector('#d2-google-msg');
  if(gLoginBtn && window.TALAS && window.TALAS.bulutHesap){
   gLoginBtn.onclick = async () => {
    gLoginBtn.setAttribute('aria-busy', 'true');
    if(gLoginMsg) gLoginMsg.textContent = 'Google oturumu açılıyor…';
    const r = await window.TALAS.bulutHesap.signInWithGoogle();
    gLoginBtn.removeAttribute('aria-busy');
    if(r.ok){
     if(gLoginMsg) gLoginMsg.textContent = '✓ Google hesabı bağlandı ve yerel kayıtların eşitlendi.';
    }else if(gLoginMsg){
     gLoginMsg.textContent = '⚠ ' + (r.error || 'Misafir modunda devam edebilirsin.');
    }
   };
  }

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
   if(jointPos >= 95 && window.TALAS && window.TALAS.ses) window.TALAS.ses.play('snap');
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
  if(document.getElementById('test-report')) return false;
  if(isCompletedOrSkipped() || hasExistingProgress()) return false;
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
