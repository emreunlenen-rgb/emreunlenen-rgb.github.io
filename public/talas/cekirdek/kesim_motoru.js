window.TALAS = window.TALAS || {};

// TALAŞ · Ortak Kesim Simülasyon Motoru
// Tüm ürünler (raf, kutu, çerçeve, çekmece, masa ve kütüphane) tek kesim hesabını ve
// temas-tabanlı kesim akışını bu ortak motor üzerinden kullanır.
window.TALAS.kesimMotoru = (function(){
 'use strict';

 const EPS = 1e-6;

 function isReducedMotion(){
  try{
   if(document.documentElement && document.documentElement.classList.contains('a11y-rm')) return true;
   if(typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return true;
  }catch(_){}
  return false;
 }

 // Ortak matematiksel kesim ayrıştırması: 1000 mm − 400 mm net − 3 mm kerf = 597 mm
 function computeSplit(cfg){
  const c = cfg || {};
  const stockMm = Number(c.stockMm);
  const netMm = Number(c.netMm);
  const kerfMm = Number.isFinite(Number(c.kerfMm)) ? Math.max(0, Number(c.kerfMm)) : 3;
  if(!Number.isFinite(stockMm) || stockMm <= 0) return { ok: false, error: 'Geçersiz stok boyu.' };
  if(!Number.isFinite(netMm) || netMm <= 0) return { ok: false, error: 'Net parça boyu sıfırdan büyük olmalıdır.' };
  const remMm = Number((stockMm - netMm - kerfMm).toFixed(4));
  if(remMm < -EPS){
   return { ok: false, error: 'Yetersiz stok: ' + stockMm + ' mm levhadan ' + netMm + ' mm + ' + kerfMm + ' mm kerf ayrılamaz.' };
  }
  const cleanRem = Math.abs(remMm) < EPS ? 0 : remMm;
  return {
   ok: true,
   stockMm,
   netMm,
   kerfMm,
   remMm: cleanRem,
   pieces: cleanRem > 0 ? [{ role: 'net', lengthMm: netMm }, { role: 'remainder', lengthMm: cleanRem }] : [{ role: 'net', lengthMm: netMm }],
   balanceOk: Math.abs(stockMm - (netMm + kerfMm + cleanRem)) < 1e-4
  };
 }

 // Ortak kesim akışı: temas-tabanlı bıçak geçişi (azaltılmış harekette statik önizleme)
 function runCut(opts){
  const o = opts || {};
  const split = computeSplit({ stockMm: o.stockMm, netMm: o.netMm, kerfMm: o.kerfMm });
  if(!split.ok){
   if(typeof o.onError === 'function') o.onError(split.error);
   return split;
  }
  const reduced = o.reducedMotion === true || isReducedMotion();
  if(window.TALAS && window.TALAS.ses) window.TALAS.ses.play('cut');

  if(reduced || !o.fx || typeof o.fx.sawPass !== 'function'){
   if(typeof o.onComplete === 'function') o.onComplete(split);
   return Object.assign({ animated: false, staticPreview: reduced }, split);
  }

  const cutX = Number(o.cutX) || 0;
  const cutY = Number(o.cutY) || 81;
  const z1 = Number(o.z1) || 4;
  const z2 = Number(o.z2) || 28;
  const angle = Number(o.angle) || 90;
  const woodZMin = Number.isFinite(Number(o.woodZMin)) ? Number(o.woodZMin) : 5;
  const woodZMax = Number.isFinite(Number(o.woodZMax)) ? Number(o.woodZMax) : 27;

  o.fx.sawPass(cutX, cutY, z1, z2, angle, woodZMin, woodZMax);
  setTimeout(() => {
   if(typeof o.onComplete === 'function') o.onComplete(split);
  }, Number(o.durationMs) || 560);

  return Object.assign({ animated: true, staticPreview: false }, split);
 }

 return {
  computeSplit,
  runCut,
  isReducedMotion
 };
})();
