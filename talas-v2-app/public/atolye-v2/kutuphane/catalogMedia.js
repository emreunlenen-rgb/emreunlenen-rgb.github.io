window.TALAS = window.TALAS || {};

/**
 * Kütüphane "Gerçek Görünüm" fotoğraf çözümleyici.
 * Dosyalar: kutuphane/fotograflar/{KOD}.jpg + manifest.json (2048×1536 paket)
 */
window.TALAS.catalogMedia = (function(){
 const BASE = 'kutuphane/fotograflar/';
 const EXT_ORDER = ['.jpg', '.jpeg', '.webp', '.png'];
 const MANIFEST_URL = BASE + 'manifest.json';
 const RIG_PHOTO_MAP_URL = BASE + 'rigRegistry_photo_map.json';

 function resolveMediaUrl(rel){
  if(!rel) return rel;
  if(/^https?:\/\//i.test(rel) || rel.startsWith('data:') || rel.startsWith('blob:')) return rel;
  try{
   return new URL(rel, document.baseURI || window.location.href).href;
  }catch(_){
   return rel;
  }
 }

 /** @type {{ byCode: Record<string,string>, byId: Record<string,string> }|null} */
 let manifestMaps = null;
 /** @type {Record<string,{ sourceFile?: string }>|null} */
 let rigPhotoMap = null;
 let manifestPromise = null;

 /** Rig katalog kodu RG-001 iken foto paketi RG-K01 formatında */
 const RIG_SEG_PREFIX = {
  kesim: 'K',
  olcum: 'K',
  delme: 'D',
  freze: 'F',
  zimpara: 'F',
  montaj: 'M',
  guvenlik: 'G',
  sabitleme: 'M'
 };
 /** Paketteki JPG sayısı (segment başına) — fazlası mod ile döner */
 const RIG_SEG_PHOTO_MAX = {
  kesim: 7,
  olcum: 7,
  delme: 2,
  freze: 3,
  zimpara: 3,
  montaj: 4,
  guvenlik: 3,
  sabitleme: 4
 };

 function rigPhotoAliasCode(item){
  if(!item || item.category !== 'rig') return null;
  const seg = item.rigSegment || 'kesim';
  const prefix = RIG_SEG_PREFIX[seg] || 'K';
  let nameIdx = (item.rigParams && typeof item.rigParams.variant === 'number')
   ? item.rigParams.variant
   : parseInt(String(item.id || '').split('_').pop(), 10) - 1;
  if(isNaN(nameIdx)) nameIdx = 0;
  const max = RIG_SEG_PHOTO_MAX[seg] || 7;
  const slot = (nameIdx % max) + 1;
  return 'RG-' + prefix + String(slot).padStart(2, '0');
 }

 function pathsFromRigRegistryMap(item){
  if(!item || !item.code || !rigPhotoMap) return [];
  const entry = rigPhotoMap[item.code];
  if(!entry || !entry.sourceFile) return [];
  return [BASE + entry.sourceFile];
 }

 function pathsFromMaps(item){
  if(!item) return [];
  const out = [];
  out.push(...pathsFromRigRegistryMap(item));
  if(manifestMaps){
   if(item.code && manifestMaps.byCode[item.code]) out.push(manifestMaps.byCode[item.code]);
   if(item.id && manifestMaps.byId[item.id]) out.push(manifestMaps.byId[item.id]);
   const alias = rigPhotoAliasCode(item);
   if(alias && manifestMaps.byCode[alias]) out.push(manifestMaps.byCode[alias]);
  }
  return out;
 }

 function candidatePaths(item){
  if(!item) return [];
  const out = [];
  if(item.category === 'rig' && item.code){
   EXT_ORDER.forEach(ext => out.push(BASE + item.code + ext));
  }
  out.push(...pathsFromMaps(item));
  if(item.photoUrl) out.push(item.photoUrl);
  if(item.catalogPhoto) out.push(BASE + item.catalogPhoto);
  const alias = rigPhotoAliasCode(item);
  if(alias){
   EXT_ORDER.forEach(ext => out.push(BASE + alias + ext));
  }
  if(item.code && item.category !== 'rig'){
   EXT_ORDER.forEach(ext => out.push(BASE + item.code + ext));
  }
  if(item.id){
   EXT_ORDER.forEach(ext => out.push(BASE + item.id + ext));
  }
  return out.filter((p, i, a) => a.indexOf(p) === i).map(resolveMediaUrl);
 }

 function loadManifest(){
  if(manifestMaps && rigPhotoMap) return Promise.resolve(manifestMaps);
  if(manifestPromise) return manifestPromise;
  const fetchJson = url =>
   fetch(resolveMediaUrl(url), { cache: 'no-cache' })
    .then(r => (r.ok ? r.json() : null))
    .catch(() => null);
  manifestPromise = Promise.all([
   fetchJson(MANIFEST_URL),
   fetchJson(RIG_PHOTO_MAP_URL)
  ]).then(([data, rigMap]) => {
    const byCode = {};
    const byId = {};
    if(data && Array.isArray(data.items)){
     data.items.forEach(it => {
      if(!it || !it.code) return;
      const rel = BASE + it.code + '.jpg';
      byCode[it.code] = rel;
      if(it.id) byId[it.id] = rel;
     });
    }
    rigPhotoMap = (rigMap && typeof rigMap === 'object') ? rigMap : {};
    Object.keys(rigPhotoMap).forEach(code => {
     const sf = rigPhotoMap[code] && rigPhotoMap[code].sourceFile;
     if(sf) byCode[code] = BASE + sf;
    });
    manifestMaps = { byCode, byId };
    return manifestMaps;
   });
  return manifestPromise;
 }

 function primaryPhotoPath(item){
  return candidatePaths(item)[0] || null;
 }

 function renderStudioThumb(item, opts){
  const paths = candidatePaths(item);
  const primary = paths[0];
  const esc = s => String(s == null ? '' : s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/"/g,'&quot;');
  const studioStyle = 'height:152px;border-radius:10px;margin:6px 0;background:linear-gradient(180deg,#f4f2ee 0%,#e6e3dc 58%,#d8d4cc 100%);display:flex;align-items:center;justify-content:center;padding:8px 10px 16px;position:relative;overflow:hidden;box-shadow:inset 0 1px 0 rgba(255,255,255,.6)';
  const dataPaths = esc(JSON.stringify(paths));
  if(!primary){
   return '<div class="lib-thumb-studio lib-thumb-missing" style="'+studioStyle+'" data-photo-candidates="[]" data-item-code="'+esc(item.code || item.id)+'">' +
    '<span style="font-size:11px;color:#6a655c;text-align:center;padding:8px">Fotoğraf bekleniyor<br><strong>'+esc(item.code || item.id)+'</strong></span></div>';
  }
  return '<div class="lib-thumb-studio" style="'+studioStyle+'" data-photo-candidates="'+dataPaths+'" data-item-code="'+esc(item.code || item.id)+'">' +
   '<img class="lib-thumb-photo" src="'+esc(resolveMediaUrl(primary))+'" alt="'+esc(item.name)+'" decoding="async" loading="eager" fetchpriority="high" ' +
    'style="max-height:100%;max-width:100%;width:auto;height:auto;object-fit:contain;object-position:center bottom;filter:contrast(1.04) saturate(.94)" ' +
    'data-try-idx="0" onerror="window.TALAS.catalogMedia._imgFallback(this)">' +
   '<div aria-hidden="true" style="position:absolute;left:10%;right:10%;bottom:8px;height:12px;background:radial-gradient(ellipse,rgba(0,0,0,.14),transparent 70%);pointer-events:none"></div>' +
  '</div>';
 }

 function _imgFallback(img){
  let list = [];
  try{ list = JSON.parse(img.closest('[data-photo-candidates]')?.dataset?.photoCandidates || '[]'); }catch(_){}
  const idx = (Number(img.dataset.tryIdx) || 0) + 1;
  if(idx < list.length){
   img.dataset.tryIdx = String(idx);
   img.src = list[idx];
   return;
  }
  img.style.display = 'none';
  const box = img.parentElement;
  if(box && !box.querySelector('.lib-thumb-fallback-label')){
   const lab = document.createElement('span');
   lab.className = 'lib-thumb-fallback-label';
   lab.style.cssText = 'font-size:11px;color:#6a655c;text-align:center;padding:8px;line-height:1.35';
   const code = box.dataset.itemCode || '';
   lab.innerHTML = '<strong>'+code+'</strong><br><span style="font-size:10px">Görsel bulunamadı</span>';
   box.appendChild(lab);
  }
 }

 function refreshCatalogAfterManifest(){
  if(window.TALAS && window.TALAS.kutuphaneUI && typeof window.TALAS.kutuphaneUI.refresh === 'function'){
   window.TALAS.kutuphaneUI.refresh();
  }
 }

 loadManifest().then(() => refreshCatalogAfterManifest());

 function rigHasPhoto(item){
  return !!(item && item.category === 'rig' && candidatePaths(item).length);
 }

 return {
  BASE,
  MANIFEST_URL,
  RIG_PHOTO_MAP_URL,
  loadManifest,
  candidatePaths,
  primaryPhotoPath,
  rigPhotoAliasCode,
  rigHasPhoto,
  renderStudioThumb,
  _imgFallback
 };
})();