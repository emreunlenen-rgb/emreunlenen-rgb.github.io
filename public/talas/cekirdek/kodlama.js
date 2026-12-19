window.TALAS = window.TALAS || {};

// TALAŞ Ortak Parça Kodlama Standardı:
// P01.. = Panel / Tabla / Oturak / Basamak
// A01.. = Ayak / Dikme
// K01.. = Kayıt / Çıta / Gergi
// D01.. = Donanım / Kavela / Vida / Ray
// G01.. = Güvenlik / Duvar Sabitleme
window.TALAS.kodlama = (function(){
 const GROUPS = {
  P: { code: 'P', name: 'Panel / Tabla', cls: 'pk-p' },
  A: { code: 'A', name: 'Ayak / Dikme', cls: 'pk-a' },
  K: { code: 'K', name: 'Kayıt / Çıta', cls: 'pk-k' },
  D: { code: 'D', name: 'Donanım', cls: 'pk-d' },
  G: { code: 'G', name: 'Güvenlik', cls: 'pk-g' }
 };

 function prefixOf(code){
  const m = String(code || '').trim().toUpperCase().match(/^([PAKDG])\d{2}$/);
  return m ? m[1] : 'P';
 }

 function badge(code){
  const c = String(code || '').trim().toUpperCase();
  const g = GROUPS[prefixOf(c)] || GROUPS.P;
  return '<span class="pk-badge ' + g.cls + '" title="' + g.name + '">' + c + '</span>';
 }

 function legendHtml(){
  return '<div class="pk-legend" aria-label="Parça kodlama anahtarı">' +
   Object.values(GROUPS).map(g => '<span><i class="pk-badge ' + g.cls + '">' + g.code + '01</i> ' + g.name + '</span>').join('') +
  '</div>';
 }

 // Dakika ve saniye gorunumlerinde ASLA ondalik gostermez (tam sayi dk veya mm:ss)
 function fmtDk(val){
  if(val === null || val === undefined || !Number.isFinite(Number(val))) return '—';
  return Math.round(Number(val)) + ' dk';
 }

 function fmtKisiDk(val){
  if(val === null || val === undefined || !Number.isFinite(Number(val))) return '—';
  return Math.round(Number(val)) + ' kişi-dk';
 }

 function fmtClock(totalSeconds){
  const s = Math.max(0, Math.round(Number(totalSeconds) || 0));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return String(m).padStart(2, '0') + ':' + String(rem).padStart(2, '0');
 }

 return { GROUPS, prefixOf, badge, legendHtml, fmtDk, fmtKisiDk, fmtClock };
})();
