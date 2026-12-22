window.TALAS = window.TALAS || {};

// TALAŞ · Resmi Sabit Marka Logosu (varliklar/TALAS_Logo.png — yeniden çizilmez)
// 96 / 160 / 320 px okunabilirlik desteği ve SVG yedek metodu
window.TALAS.logo = (function(){
 'use strict';

 const PNG_PATH = 'varliklar/TALAS_Logo.png';

 function brandImg(opts){
  const o = opts || {};
  const w = Number(o.width) || 112;
  const h = Math.round(w * (887 / 1774));
  const alt = o.alt || 'TALAŞ';
  const cls = o.className ? ' class="' + o.className + '"' : '';
  return '<span class="talas-logo-badge" style="display:inline-flex;align-items:center;justify-content:center;background:#161616;border-radius:8px;padding:3px 10px;line-height:0;border:1px solid rgba(213,161,95,.32)">' +
   '<img' + cls + ' src="' + PNG_PATH + '" alt="' + alt + '" width="' + w + '" height="' + h + '" style="display:block;width:' + w + 'px;height:auto;max-height:' + Math.max(26, h) + 'px;object-fit:contain" />' +
  '</span>';
 }

 // Geriye dönük uyumluluk ve birim testleri için vektör fallback
 function svg(opts){
  const o = opts || {};
  const w = Number(o.width) || 140;
  const h = Math.round(w * 0.34);
  const ink = o.tone === 'dark' ? '#F5F2EC' : '#292824';
  const curl = '#D5A15F';
  const title = o.title || 'TALAŞ';
  const cls = o.className ? ' class="' + o.className + '"' : '';
  return '<svg' + cls + ' xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 108" width="' + w + '" height="' + h + '" role="img" aria-label="' + title + '">' +
   '<title>' + title + '</title>' +
   '<path d="M18 36 H54 C69 36 78 29 78 19 C78 11 71 6 63 7 C56 8 52 13 53 19" fill="none" stroke="' + curl + '" stroke-width="4.2" stroke-linecap="round"/>' +
   '<path d="M16 36 H52" stroke="' + ink + '" stroke-width="4.2" stroke-linecap="round"/>' +
   '<path d="M38 36 V92" stroke="' + ink + '" stroke-width="4.4" stroke-linecap="round"/>' +
   '<path d="M84 92 L110 34 L136 92 M93 74 H127" fill="none" stroke="' + ink + '" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/>' +
   '<path d="M154 34 V92 H190" fill="none" stroke="' + ink + '" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/>' +
   '<path d="M202 92 L228 34 L254 92 M211 74 H245" fill="none" stroke="' + ink + '" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/>' +
   '<path d="M303 44 C298 36 289 33 279 34 C267 35 260 42 260 50 C260 59 268 62 282 65 C296 68 304 72 304 81 C304 90 295 95 282 95 C271 95 262 91 257 84" fill="none" stroke="' + ink + '" stroke-width="3.6" stroke-linecap="round"/>' +
   '<path d="M281 95 C284 100 282 105 276 105" fill="none" stroke="' + ink + '" stroke-width="3.4" stroke-linecap="round"/>' +
  '</svg>';
 }

 return {
  PNG_PATH,
  brandImg,
  svg
 };
})();
