window.TALAS = window.TALAS || {};

// TALAŞ V2 · Güvenli AI Tasarım Yardımcısı & Dijital Usta Retrieval Köprüsü
// KURAL: İstemcide kesinlikle API anahtarı tutulmaz. Sunucu/proxy yoksa deterministik doğrulama + onaylı kılavuz retrieval çalışır.
window.TALAS.aiKopru = (function(){
 'use strict';

 const ENDPOINT_KEY = 'talas.ai.proxy.1';
 const INJECTION_RE = /<\s*script\b|javascript\s*:|ignore\s+previous\s+instructions|system\s*prompt|reveal\s+api\s+key/i;

 function sanitizeText(s){
  const raw = String(s || '');
  const flagged = INJECTION_RE.test(raw);
  const clean = raw.replace(/<[^>]*>/g, '').replace(INJECTION_RE, '[engellendi]').trim();
  return { clean, flagged };
 }

 function getProxyUrl(){
  try{ return localStorage.getItem(ENDPOINT_KEY) || ''; }catch(_){ return ''; }
 }

 function setProxyUrl(url){
  try{
   const u = String(url || '').trim();
   if(!u) localStorage.removeItem(ENDPOINT_KEY);
   else localStorage.setItem(ENDPOINT_KEY, u);
  }catch(_){}
 }

 // Deterministik geometri & maliyet doğrulamalı Tasarım Yardımcısı
 function designAssist(input){
  const inp = input || {};
  const noteCheck = sanitizeText(inp.notes || '');
  const widthMm = Number(inp.widthMm);
  const depthMm = Number(inp.depthMm);
  const heightMm = Number(inp.heightMm);
  const thicknessMm = Number(inp.thicknessMm) || 18;
  const stockMm = Number(inp.stockMm) || 1000;
  const kerfMm = Number.isFinite(Number(inp.kerfMm)) ? Math.max(0, Number(inp.kerfMm)) : 3;
  const confirmed = inp.measurementsConfirmed === true;

  const missing = [];
  if(!Number.isFinite(widthMm) || widthMm <= 0) missing.push('Dış genişlik (mm)');
  if(!Number.isFinite(depthMm) || depthMm <= 0) missing.push('Derinlik (mm)');
  if(!Number.isFinite(heightMm) || heightMm <= 0) missing.push('Yükseklik (mm)');

  const innerSpanMm = (Number.isFinite(widthMm) && widthMm > thicknessMm * 2) ? (widthMm - 2 * thicknessMm) : 0;
  const splitCheck = (window.TALAS.kesimMotoru && innerSpanMm > 0)
   ? window.TALAS.kesimMotoru.computeSplit({ stockMm: Math.max(stockMm, innerSpanMm + kerfMm), netMm: innerSpanMm, kerfMm })
   : { ok: false, error: 'Ölçüler eksik veya negatif stok.' };

  const volumeM3 = (Number.isFinite(widthMm) && Number.isFinite(depthMm) && Number.isFinite(heightMm))
   ? Number((((widthMm * depthMm * thicknessMm * 2) + (heightMm * depthMm * thicknessMm * 2)) / 1e9).toFixed(4))
   : 0;
  const m3Price = Number(inp.m3PriceTry) || 28000;
  const estMaterialTry = Math.round(volumeM3 * m3Price);

  return {
   projeId: 'AI-TASLAK-' + Date.now().toString(36).toUpperCase(),
   olcuBirimi: 'mm',
   productionReady: confirmed && missing.length === 0 && splitCheck.ok && !noteCheck.flagged,
   statusLabel: (confirmed && missing.length === 0 && splitCheck.ok)
    ? 'Ölçü Onaylı — 3B Provaya Hazır'
    : 'Doğrulanmamış Taslak — Gerçek Ölçü Onayı Gerekli',
   promptInjectionBlocked: noteCheck.flagged,
   missingInputs: missing,
   dogrulanmisGirdiler: { widthMm, depthMm, heightMm, thicknessMm, kerfMm, confirmed },
   varsayimlar: [
    'Panel kalınlığı: ' + thicknessMm + ' mm',
    'Testere kesim payı (kerf): ' + kerfMm + ' mm',
    'Birim m³ referans fiyatı: ' + m3Price.toLocaleString('tr-TR') + ' TL (yaklaşık, tarih: ' + new Date().toISOString().slice(0, 10) + ')'
   ],
   parcalar: missing.length === 0 ? [
    { kod: 'P01', ad: 'Yan Panel', adet: 2, boyMm: heightMm, enMm: depthMm, kalinlikMm: thicknessMm },
    { kod: 'P02', ad: 'İç Raf / Üst-Alt Tabla', adet: 2, boyMm: innerSpanMm, enMm: depthMm, kalinlikMm: thicknessMm }
   ] : [],
   kesimDogrulama: splitCheck,
   birlesimler: ['Ø8×40 ahşap kavela (+2 mm tutkal boşluğu)', '90° gönye kontrolü'],
   riskler: [
    'Fotoğraf tek başına santimetre hassasiyeti vermez; gerçek mezura ölçüsü zorunludur.',
    'Yük taşıyan raflarda duvar dübeli ve yapısal güvenlik ayrıca kontrol edilmelidir.'
   ],
   maliyet: {
    hacimM3: volumeM3,
    malzemeTahminiTry: estMaterialTry,
    belirsizlikNotu: 'Yaklaşık malzeme bedelidir; işçilik, sarf, nakliye ve fire hariçtir.'
   },
   proxyConfigured: !!getProxyUrl()
  };
 }

 // Bağlamlı Dijital Usta Retrieval (aktif proje + onaylı kılavuz + güvenlik sınırı)
 function askTutor(question, context){
  const qCheck = sanitizeText(question);
  if(qCheck.flagged){
   return {
    ok: false,
    answer: 'Güvenlik filtresi: Yalnızca ahşap işçiliği, ölçü, açı ve atölye güvenliği sorularını yanıtlayabilirim.',
    source: 'TALAŞ Güvenlik Politikası'
   };
  }
  const q = qCheck.clean.toLowerCase();
  const ctx = context || {};

  if(ctx.machineRunning){
   return {
    ok: true,
    safetyWarning: true,
    answer: '⚠ Makine çalışırken dikkat dağıtıcı sohbet önerilmez. Önce makineyi güvenle durdur, sonra ölçüyü veya adımı birlikte kontrol edelim.',
    source: 'TALAŞ Marka 2.0 · Güvenlik Sınırı'
   };
  }

  if(/yanlış\s*kestim|kısa\s*kestim|hata\s*yaptım/.test(q)){
   return {
    ok: true,
    safetyWarning: true,
    answer: 'Önce makineyi durdur ve kestiğin parçayı şerit metreyle gerçek milimetre olarak ölç. Hata 2–3 mm aralığındaysa simetrik eş parçasını aynı ölçüye çekmek güvenli bir alternatif olabilir; yapısal veya birleşim toleransını bozuyorsa yeniden kesim yapmalısın. Bilinmeyen bir boşluğu zorlayarak kapatma.',
    source: 'TALAŞ Hata Kurtarma Rehberi'
   };
  }

  if(/açı|derece|verev|gönye/.test(q) && ctx.part){
   const p = ctx.part;
   return {
    ok: true,
    answer: (p.code || 'Aktif parça') + ' (' + (p.name || 'Parça') + ') için kayıtlı sol açı: ' + (p.angleL || '90°') + ', sağ açı: ' + (p.angleR || '90°') + '. Kesim öncesi gönye kilidini elle doğrula.',
    source: 'Doğrulanmış Proje Verisi (' + (ctx.title || 'Aktif Model') + ')'
   };
  }

  if(/ölçü|boy|en|kaç\s*mm|milimetre/.test(q) && ctx.part){
   const p = ctx.part;
   return {
    ok: true,
    answer: (p.code || 'Aktif parça') + ' (' + (p.name || 'Parça') + '): ' + (p.length || '?') + ' × ' + (p.width || '?') + ' × ' + (p.thickness || 18) + ' mm, adet: ' + (p.qty || 1) + '. Kesimde 3 mm testere izini (kerf) hesaba katmayı unutma.',
    source: 'Doğrulanmış Proje Verisi (' + (ctx.title || 'Aktif Model') + ')'
   };
  }

  if(/güvenlik|koruyucu|kkd|maske|gözlük/.test(q)){
   return {
    ok: true,
    answer: 'Her kesim ve zımpara öncesi koruyucu gözlük, kulak koruyucu ve FFP2 toz maskesi tak; parçayı işkenceyle sabitle ve bıçak koruyucusunu asla sökme.',
    source: 'TALAŞ Üretici Güvenlik Kılavuzu Özeti'
   };
  }

  if(ctx.part){
   const p = ctx.part;
   return {
    ok: true,
    answer: 'Şu an ' + (ctx.title || 'aktif model') + ' üzerinde ' + (p.code || '') + ' ' + (p.name || '') + ' adımındasın (' + (p.length || '?') + ' mm). Parça ölçüsü, açısı, güvenlik veya hata kurtarma hakkında sorabilirsin.',
    source: 'Aktif Proje Bağlamı'
   };
  }

  return {
   ok: true,
   answer: 'Aktif bir proje veya 3B cihaz açtığında parça numarası, onaylı ölçü/açı ve güvenlik adımlarını doğrudan kayıtlı veriden yanıtlayabilirim. Bilinmeyen bir değeri asla uydurmam.',
   source: 'TALAŞ Dijital Usta (Onaylı Kılavuz Retrieval)'
  };
 }

 return {
  sanitizeText,
  getProxyUrl,
  setProxyUrl,
  designAssist,
  askTutor
 };
})();
