window.TALAS = window.TALAS || {};

// TALAŞ V2 · 54 Kategori / 108 Cihaz 3B Kılavuz ve Akademi Stüdyosu
window.TALAS.cihazStudyo = (function(){
 'use strict';

 const PROG_KEY = 'talas.kilavuz.1';
 const PHOTO_SLUGS = { 'bosch-gts-254': 1, 'bosch-pof-1200-ae': 1, 'einhell-te-ts-10-t': 1, 'scheppach-hbs261': 1 };

 let hostEl = null;
 let active3D = null;
 let selectedSlug = null;
 let activeCat = 'all';
 let activeBrand = 'all';
 let activeLevel = 'all';
 let searchQuery = '';
 let savedScroll = 0;

 function esc(s){
  return String(s === null || s === undefined ? '' : s)
   .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
 }

 function flattenCatalog(){
  const raw = window.TALAS.cihazKatalog;
  if(!raw || !Array.isArray(raw.categories)) return { categories: [], products: [], brands: [] };
  const products = [];
  const brandSet = {};
  raw.categories.forEach(cat => {
   (cat.types || []).forEach(t => {
    (t.products || []).forEach(p => {
     brandSet[p.brand] = 1;
     products.push(Object.assign({}, p, {
      categoryId: cat.id,
      categorySlug: cat.slug,
      categoryName: cat.name,
      typeSlug: t.slug,
      typeName: t.name,
      learningLevel: t.learningLevel || 'Orta',
      operations: t.operations || []
     }));
    });
   });
  });
  return {
   categories: raw.categories,
   products,
   brands: Object.keys(brandSet).sort()
  };
 }

 function loadProgress(){
  try{ return JSON.parse(localStorage.getItem(PROG_KEY) || '{}') || {}; }catch(_){ return {}; }
 }

 function saveProgress(all){
  try{ localStorage.setItem(PROG_KEY, JSON.stringify(all)); }catch(_){}
 }

 function getDeviceParts(product){
  const p = product.simulationProfile || 'precision_instrument';
  const base = [
   { id: 'motor',   name: 'Ana Gövde ve Motor Bloğu', fn: 'Güç üretimi ve stabil gövde taşıyıcısı', safety: 'Havalandırma kanallarını talaşla tıkama; kablo/aküyü kontrol et.' },
   { id: 'blade',   name: 'Kesici / Çalışan Takım', fn: 'Ahşapla temas eden ana kesim veya yüzey takımı', safety: 'Değişim ve ayar öncesi fişi çek veya aküyü çıkar.' },
   { id: 'guard',   name: 'Koruyucu Siperlik / Emniyet', fn: 'Operatör elini ve gözünü fırlayan talaştan korur', safety: 'Koruyucu siperliği asla sökme; göz ve kulak koruyucu tak.' },
   { id: 'switch',  name: 'Güç ve Acil Durdurma Anahtarı', fn: 'Kontrollü başlatma ve ani durdurma noktası', safety: 'Çalıştırmadan önce anahtarın kapalı olduğundan emin ol.' },
   { id: 'table',   name: 'Çalışma Tablası / Taban Plakası', fn: 'İş parçasını düzlemde ve gönyede destekler', safety: 'Tabla üzerinde boşta anahtar veya artık parça bırakma.' },
   { id: 'fence',   name: 'Dayama / Kılavuz Sistemi', fn: 'Ölçülü ve paralel ilerleme sağlar', safety: 'Dayama kilidini kesim öncesi elle kontrol et.' },
   { id: 'dust',    name: 'Talaş Emiş / Tahliye Çıkışı', fn: 'İnce ahşap tozunu ortamdan uzaklaştırır', safety: 'Toz emici bağlantısı ve FFP2 maske kullan.' },
   { id: 'workpiece', name: 'İş Parçası ve Besleme Yönü', fn: 'Doğru damar yönü ve itme çubuğuyla güvenli ilerleme', safety: 'Ellerini kesim hattından uzak tut; itme çubuğu kullan.' }
  ];
  if(p === 'rotary_blade_feed'){
   base.splice(2, 0, { id: 'riving', name: 'Yarma Kaması (Riving Knife)', fn: 'Kesim yarığını açık tutarak geri tepmeyi (kickback) önler', safety: 'Yarma kaması bıçak kalınlığına uygun ve hizalı olmalıdır.' });
  }
  return base;
 }

 function getThumbSrc(p){
  if(PHOTO_SLUGS[p.slug]) return 'kilavuzlar/assets/images/' + p.slug + '.jpg';
  return 'kilavuzlar/assets/images/cards/' + p.slug + '.svg';
 }

 function destroy3D(){
  if(active3D){ active3D.dispose(); active3D = null; }
 }

 function renderCatalog(){
  const data = flattenCatalog();
  const prog = loadProgress();
  const q = searchQuery.trim().toLowerCase();
  const filtered = data.products.filter(p => {
   if(activeCat !== 'all' && p.categorySlug !== activeCat) return false;
   if(activeBrand !== 'all' && p.brand !== activeBrand) return false;
   if(activeLevel !== 'all' && p.learningLevel !== activeLevel) return false;
   if(!q) return true;
   return (p.fullName + ' ' + p.brand + ' ' + p.typeName + ' ' + p.categoryName + ' ' + p.operations.join(' ')).toLowerCase().includes(q);
  });

  const inspectedCount = Object.keys(prog).filter(k => (prog[k].parts || []).length > 0).length;

  hostEl.innerHTML =
   '<div class="paper" style="max-width:1160px">' +
    '<div class="d2-seg-bar" role="tablist" aria-label="Keşfet sekmeleri">' +
     '<button type="button" role="tab" aria-selected="true" class="d2-seg-btn is-active">🔧 108 Cihaz 3B Kılavuzu (' + data.products.length + ')</button>' +
     '<button type="button" role="tab" aria-selected="false" class="d2-seg-btn" id="cz-go-lib">🪵 Mobilya Kütüphanesi (21)</button>' +
     '<button type="button" role="tab" aria-selected="false" class="d2-seg-btn" id="cz-go-vitrin">🏆 Usta Vitrini</button>' +
    '</div>' +
    '<div class="line" style="justify-content:space-between;align-items:flex-end;margin-bottom:8px">' +
     '<div>' +
      '<h1 style="margin:4px 0">Atölyeyi Keşfet · 108 Cihaz 3B Akademisi</h1>' +
      '<p class="lead" style="margin:2px 0">9 kategori · 54 cihaz türü · 108 etkileşimli 3B cihaz kılavuzu ve bağımsız HTML rehberi. İncelenen cihaz: <b>' + inspectedCount + ' / ' + data.products.length + '</b></p>' +
     '</div>' +
     '<a class="d2-ghost-btn" href="kilavuzlar/index.html" target="_blank" rel="noopener" style="text-decoration:none">Bağımsız 172 Sayfalık Katalog ↗</a>' +
    '</div>' +
    '<details class="d2-filter-box" open style="margin:10px 0 14px">' +
     '<summary style="cursor:pointer;font-weight:700;font-size:13px;color:var(--d2-ink-2);margin-bottom:8px">Filtrele & Ara (' + filtered.length + ' / ' + data.products.length + ' cihaz)</summary>' +
     '<div class="line" style="gap:8px;margin-bottom:8px">' +
      '<input id="cz-search" aria-label="Cihaz, marka veya işlem ara" placeholder="Cihaz, marka veya işlem ara (örn. Bosch GTS 254, freze)…" value="' + esc(searchQuery) + '" style="flex:1;min-width:220px;margin:0">' +
      '<select id="cz-brand" aria-label="Marka filtresi" style="width:auto;margin:0"><option value="all">Tüm Markalar (' + data.brands.length + ')</option>' +
       data.brands.map(b => '<option value="' + esc(b) + '"' + (activeBrand === b ? ' selected' : '') + '>' + esc(b) + '</option>').join('') +
      '</select>' +
      '<select id="cz-level" aria-label="Seviye filtresi" style="width:auto;margin:0">' +
       [['all','Tüm Seviyeler'],['Başlangıç','Başlangıç'],['Orta','Orta'],['İleri','İleri']].map(([v,l]) => '<option value="'+v+'"'+(activeLevel===v?' selected':'')+'>'+l+'</option>').join('') +
      '</select>' +
     '</div>' +
     '<div class="line" style="gap:6px">' +
      '<button type="button" class="' + (activeCat === 'all' ? 'go' : '') + '" data-cz-cat="all">Tümü (' + data.products.length + ')</button>' +
      data.categories.map(c => '<button type="button" class="' + (activeCat === c.slug ? 'go' : '') + '" data-cz-cat="' + esc(c.slug) + '">' + esc(c.number + ' · ' + c.name) + '</button>').join('') +
     '</div>' +
    '</details>' +
    (filtered.length
     ? '<section class="grid" style="grid-template-columns:repeat(auto-fill,minmax(240px,1fr))">' +
       filtered.map(p => {
        const st = prog[p.slug] || { parts: [] };
        const pct = Math.min(100, Math.round(((st.parts || []).length / 8) * 100));
        return '<article class="lib-card" style="display:flex;flex-direction:column;gap:6px">' +
         '<div class="line" style="justify-content:space-between;font-size:12px">' +
          '<span class="tag tag-doc">' + esc(p.brand) + '</span>' +
          '<small>' + esc(p.learningLevel) + (pct > 0 ? ' · %' + pct : '') + '</small>' +
         '</div>' +
         '<div style="height:132px;display:flex;align-items:center;justify-content:center;background:#1a221d;border-radius:8px;overflow:hidden">' +
          '<img src="' + getThumbSrc(p) + '" alt="' + esc(p.fullName) + '" loading="lazy" style="max-width:100%;max-height:100%;object-fit:contain">' +
         '</div>' +
         '<h2 style="font-size:16px;margin:4px 0 0">' + esc(p.fullName) + '</h2>' +
         '<p class="muted" style="margin:0;font-size:12.5px">' + esc(p.typeName) + '</p>' +
         '<p style="margin:0 0 8px;font-size:11.5px;color:var(--d2-ink-2)">' + esc(p.operations.slice(0, 2).join(' · ')) + '</p>' +
         '<div class="line" style="margin-top:auto;gap:6px">' +
          '<button type="button" class="go btn-sm" style="flex:1" data-cz-open="' + esc(p.slug) + '">3B Kılavuzu Aç →</button>' +
          '<a class="d2-ghost-btn" href="kilavuzlar/' + esc(p.htmlPath) + '" target="_blank" rel="noopener" title="Bağımsız HTML Kılavuzu" style="text-decoration:none;padding:6px 9px">↗</a>' +
         '</div>' +
        '</article>';
       }).join('') +
       '</section>'
     : '<div class="d2-empty" id="cz-empty"><strong>Sonuç bulunamadı</strong><p class="muted" style="margin:0">Aradığın ölçütlere uyan cihaz yok.</p><button type="button" class="go" id="cz-clear">Filtreyi temizle</button></div>') +
   '</div>';

  hostEl.querySelector('#cz-go-lib').addEventListener('click', () => {
   if(window.TALAS.uygulama) window.TALAS.uygulama.openLibrary();
  });
  hostEl.querySelector('#cz-go-vitrin').addEventListener('click', () => {
   if(window.TALAS.pano) window.TALAS.pano.open('all');
  });
  hostEl.querySelectorAll('[data-cz-cat]').forEach(b => b.addEventListener('click', () => { activeCat = b.dataset.czCat; render(); }));
  hostEl.querySelector('#cz-brand').addEventListener('change', e => { activeBrand = e.target.value; render(); });
  hostEl.querySelector('#cz-level').addEventListener('change', e => { activeLevel = e.target.value; render(); });
  hostEl.querySelector('#cz-search').addEventListener('input', e => { searchQuery = e.target.value; render(); });
  const clr = hostEl.querySelector('#cz-clear');
  if(clr) clr.addEventListener('click', () => { activeCat = 'all'; activeBrand = 'all'; activeLevel = 'all'; searchQuery = ''; render(); });
  hostEl.querySelectorAll('[data-cz-open]').forEach(b => b.addEventListener('click', () => {
   savedScroll = window.scrollY || 0;
   selectedSlug = b.dataset.czOpen;
   render();
  }));
 }

 function renderStudio(product){
  destroy3D();
  const parts = getDeviceParts(product);
  const allProg = loadProgress();
  const st = allProg[product.slug] || { parts: [] };
  const prof = (window.TALAS.makine3d && window.TALAS.makine3d.PROFILES[product.simulationProfile]) || { label: '3B Simülasyon', verb: 'Çalıştır' };

  document.body.classList.add('is-workshop');
  hostEl.innerHTML =
   '<div class="workshop-shell">' +
    '<div class="ws-topbar">' +
     '<div class="ws-title">' +
      '<button type="button" class="btn-dark" id="cz-back">← 108 Cihaz Kataloğu</button>' +
      '<strong>' + esc(product.fullName) + '</strong>' +
      '<small style="color:#d5a15f">' + esc(product.categoryName + ' · ' + product.typeName) + '</small>' +
     '</div>' +
     '<div class="ws-cams">' +
      '<button type="button" class="go" id="cz-sim-btn">▶ ' + esc(prof.verb) + '</button>' +
      '<button type="button" class="cam-btn" id="cz-xray">X-Ray</button>' +
      '<button type="button" class="cam-btn" id="cz-reset">Kamera</button>' +
      '<a class="cam-btn" href="kilavuzlar/' + esc(product.htmlPath) + '" target="_blank" rel="noopener" style="text-decoration:none">HTML Kılavuz ↗</a>' +
     '</div>' +
    '</div>' +
    '<div class="ws-body" style="display:grid;grid-template-columns:1fr 360px;flex:1;min-height:0;overflow:hidden">' +
     '<div style="position:relative;min-height:0;background:#161c18">' +
      '<div id="cz-3d-stage" style="width:100%;height:100%"></div>' +
      '<div style="position:absolute;left:14px;bottom:14px;background:rgba(22,28,24,.88);border:1px solid #3c4a41;border-radius:8px;padding:8px 12px;font-size:12.5px;color:#f4f0e8">' +
       '<div><strong>' + esc(prof.label) + '</strong> · <span id="cz-sim-pct">Hazır (Güç Kapalı)</span></div>' +
       '<div style="height:5px;background:#2a352e;border-radius:99px;margin-top:5px;width:220px;overflow:hidden"><div id="cz-sim-bar" style="height:100%;width:0%;background:#d5a15f;transition:width .1s"></div></div>' +
      '</div>' +
     '</div>' +
     '<aside style="background:#1c231f;color:#f4f0e8;border-left:1px solid #344038;padding:14px;overflow-y:auto;display:flex;flex-direction:column;gap:10px">' +
      '<div style="background:#26302a;border:1px solid #3c4d43;border-radius:8px;padding:10px">' +
       '<div class="line" style="justify-content:space-between;font-size:12.5px">' +
        '<span>İnceleme İlerlemesi</span>' +
        '<strong id="cz-prog-txt" style="color:#d5a15f">' + (st.parts || []).length + ' / ' + parts.length + ' parça</strong>' +
       '</div>' +
       '<p style="margin:6px 0 0;font-size:12px;color:#c7d4cc">İşlemler: ' + esc(product.operations.join(' · ')) + '</p>' +
      '</div>' +
      '<div id="cz-part-detail" style="background:#141a17;border:1px solid #485b50;border-radius:8px;padding:10px;font-size:13px">' +
       '<strong>Bir parça seçerek 3B sahnede vurgula</strong><p style="margin:4px 0 0;color:#b8c7be;font-size:12.5px">Her parçayı incelediğinde güvenlik uyarısını görür ve Ustalık Defteri puanı kazanırsın.</p>' +
      '</div>' +
      '<div style="display:flex;flex-direction:column;gap:6px">' +
       parts.map(pt => {
        const done = (st.parts || []).indexOf(pt.id) >= 0;
        return '<button type="button" class="btn-dark" data-cz-part="' + pt.id + '" style="text-align:left;justify-content:space-between;display:flex;align-items:center">' +
         '<span>' + (done ? '✓ ' : '○ ') + esc(pt.name) + '</span>' +
        '</button>';
       }).join('') +
      '</div>' +
      '<div class="safety-note" style="margin:auto 0 0;background:#2e1c16;color:#f5d0c5;border-left-color:#d95d39">' +
       '⚠ Eğitim amaçlı 3B cihaz simülasyonudur. Gerçek makineyi çalıştırmadan önce üretici kullanım kılavuzunu oku ve KKD (gözlük, kulaklık, toz maskesi) kullan.' +
      '</div>' +
     '</aside>' +
    '</div>' +
   '</div>';

  const stage = hostEl.querySelector('#cz-3d-stage');
  active3D = window.TALAS.makine3d.create(stage, product, {
   imageSrc: getThumbSrc(product),
   onProgress: (pct, isRun) => {
    const bar = document.getElementById('cz-sim-bar');
    const lbl = document.getElementById('cz-sim-pct');
    if(bar) bar.style.width = pct + '%';
    if(lbl) lbl.textContent = isRun ? ('Çalışıyor · %' + pct) : 'Hazır (Güç Kapalı)';
   }
  });

  hostEl.querySelector('#cz-back').addEventListener('click', () => {
   selectedSlug = null;
   document.body.classList.remove('is-workshop');
   render();
   if(savedScroll > 0) setTimeout(() => window.scrollTo(0, savedScroll), 0);
  });
  const simBtn = hostEl.querySelector('#cz-sim-btn');
  simBtn.addEventListener('click', () => {
   const next = !active3D.isRunning();
   active3D.setRunning(next);
   simBtn.textContent = next ? '⏹ Durdur' : ('▶ ' + prof.verb);
  });
  hostEl.querySelector('#cz-xray').addEventListener('click', e => {
   const next = !active3D.isXRay();
   active3D.setXRay(next);
   e.target.classList.toggle('active', next);
  });
  hostEl.querySelector('#cz-reset').addEventListener('click', () => active3D.resetCamera());

  hostEl.querySelectorAll('[data-cz-part]').forEach(btn => {
   btn.addEventListener('click', () => {
    const pid = btn.dataset.czPart;
    const found = parts.find(x => x.id === pid);
    if(!found) return;
    if(active3D) active3D.highlightPart(pid);
    if(window.TALAS.ses) window.TALAS.ses.play('ok');
    const cur = loadProgress();
    const rec = cur[product.slug] || { parts: [] };
    if(rec.parts.indexOf(pid) < 0){
     rec.parts.push(pid);
     cur[product.slug] = rec;
     saveProgress(cur);
     if(window.TALAS.profil && window.TALAS.profil.recordMilestone){
      window.TALAS.profil.recordMilestone('device_' + product.slug + '_' + pid, 5);
     }
    }
    btn.innerHTML = '<span>✓ ' + esc(found.name) + '</span>';
    const ptEl = document.getElementById('cz-prog-txt');
    if(ptEl) ptEl.textContent = rec.parts.length + ' / ' + parts.length + ' parça';
    const det = document.getElementById('cz-part-detail');
    if(det){
     det.innerHTML =
      '<strong style="color:#f5d48c">' + esc(found.name) + '</strong>' +
      '<p style="margin:5px 0;color:#e6eee9">' + esc(found.fn) + '</p>' +
      '<p style="margin:4px 0 0;color:#f3b59c;font-size:12px">⚠ ' + esc(found.safety) + '</p>';
    }
   });
  });
 }

 function render(){
  if(!hostEl) return;
  const data = flattenCatalog();
  const prod = selectedSlug ? data.products.find(p => p.slug === selectedSlug) : null;
  if(prod) renderStudio(prod);
  else{
   destroy3D();
   document.body.classList.remove('is-workshop');
   renderCatalog();
  }
 }

 function mount(el, opts){
  hostEl = el;
  selectedSlug = (opts && opts.slug) ? opts.slug : null;
  render();
 }

 function unmount(){
  destroy3D();
  hostEl = null;
 }

 return {
  mount,
  unmount,
  openDevice: slug => { selectedSlug = slug; render(); },
  getAllProducts: () => flattenCatalog().products,
  getSelectedSlug: () => selectedSlug
 };
})();
