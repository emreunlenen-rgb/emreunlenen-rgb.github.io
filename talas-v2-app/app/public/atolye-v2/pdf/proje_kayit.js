window.TALAS = window.TALAS || {};
window.TALAS.pdf = window.TALAS.pdf || {};

// PDF projeleri mevcut talas.akademi.1 / talas.akademi.2 kayitlarindan tamamen AYRI anahtarda saklanir.
// Yeni belge yuklemek onceki projeleri degistirmez; her proje benzersiz kimlikle kaydedilir.
window.TALAS.pdf.projeKayit = (function(){
 const STORAGE_KEY = 'talas.pdf.projeler.1';
 const MAX_PROJECTS = 12;

 function loadAll(){
  try{
   const raw = localStorage.getItem(STORAGE_KEY);
   if(!raw) return [];
   const arr = JSON.parse(raw);
   return Array.isArray(arr) ? arr : [];
  }catch(_){
   return [];
  }
 }

 function serializeProject(project){
  // Canvas DOM elemanlari yerine yalnizca veri ve metin/kanit katmanlari saklanir
  const cleanDoc = project.doc ? {
   id: project.doc.id,
   sourceKind: project.doc.sourceKind,
   syntheticLabel: project.doc.syntheticLabel || null,
   title: project.doc.title,
   verifiedScale: !!project.doc.verifiedScale,
   pages: (project.doc.pages || []).map(pg => ({
    pageNumber: pg.pageNumber,
    kind: pg.kind,
    title: pg.title,
    mode: pg.mode,
    needsOcr: !!pg.needsOcr,
    ocrStatus: pg.ocrStatus || '',
    ocrEngine: pg.ocrEngine || '',
    width: pg.width || 720,
    height: pg.height || 520,
    textBlocks: pg.textBlocks || [],
    ocrBlocks: pg.ocrBlocks || [],
    unreadableRegions: pg.unreadableRegions || [],
    visualElements: pg.visualElements || []
   }))
  } : null;

  return {
   schemaVersion: 1,
   projectId: project.projectId,
   createdAt: project.createdAt || new Date().toISOString(),
   updatedAt: new Date().toISOString(),
   title: project.model ? project.model.title : (cleanDoc ? cleanDoc.title : 'PDF Projesi'),
   doc: cleanDoc,
   analysis: project.analysis || null,
   model: project.model || null,
   activeMode: project.activeMode || 'kutu_montaji',
   workerCount: project.workerCount || 1,
   provaState: project.provaState || { stepIdx: 0, completedSteps: [], exploded: 0.35, attempts: 0 },
   stopwatchLogs: (project.stopwatch && project.stopwatch.logs) || []
  };
 }

 function saveProject(project){
  const list = loadAll();
  const data = serializeProject(project);
  const idx = list.findIndex(p => p.projectId === data.projectId);
  if(idx >= 0) list[idx] = data;
  else list.unshift(data);
  const trimmed = list.slice(0, MAX_PROJECTS);
  try{
   localStorage.setItem(STORAGE_KEY, JSON.stringify(trimmed));
   return { ok: true, data };
  }catch(_){
   return { ok: false, data, error: 'Tarayıcı depolama alanı kullanılamadı; proje JSON olarak dışa aktarılabilir.' };
  }
 }

 function getProject(projectId){
  return loadAll().find(p => p.projectId === projectId) || null;
 }

 function deleteProject(projectId){
  const list = loadAll().filter(p => p.projectId !== projectId);
  try{ localStorage.setItem(STORAGE_KEY, JSON.stringify(list)); }catch(_){}
  return list;
 }

 function exportProjectJson(project){
  return JSON.stringify(serializeProject(project), null, 2);
 }

 function importProjectJson(jsonText){
  const parsed = JSON.parse(String(jsonText || ''));
  if(!parsed || typeof parsed !== 'object' || !parsed.model || !parsed.model.measurements){
   throw new Error('Geçersiz TALAŞ proje JSON biçimi.');
  }
  if(!parsed.projectId) parsed.projectId = 'proj-imp-' + Date.now();
  return parsed;
 }

 function csvEscape(v){
  const s = v === null || v === undefined ? '' : String(v);
  return /[",;\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
 }

 function exportPartsCsv(model){
  const header = ['Kod', 'Parça Adı', 'Adet', 'Malzeme', 'Net Boy (mm)', 'Net En (mm)', 'Kalınlık (mm)', 'Damar Yönü', 'Kenar Bantı', 'Referans Yüz', 'Delikler', 'Durum'];
  const rows = (model.parts || []).map(p => [
   p.kod, p.ad, p.adet, p.malzeme,
   p.boy === null ? 'Bilinmiyor' : p.boy,
   p.en === null ? 'Bilinmiyor' : p.en,
   p.kalinlik === null ? 'Bilinmiyor' : p.kalinlik,
   p.damarYonu, (p.bantKenarlar || []).join(' / '), p.referansYuz, p.delikler, model.scenarioLabel
  ]);
  return '\uFEFF' + [header, ...rows].map(r => r.map(csvEscape).join(';')).join('\n');
 }

 function exportMeasurementReport(project){
  const m = project.model;
  const srcLabels = window.TALAS.pdf.olcuMotoru.SOURCE_LABELS;
  const lines = [
   'TALAŞ · KAYNAKLI ÖLÇÜ VE DOĞRULAMA RAPORU',
   'Proje: ' + m.title + ' (' + project.projectId + ')',
   'Durum Etiketi: ' + m.scenarioLabel,
   'Makineye Hazır Çıktı: ' + (m.machineReady ? 'EVET' : 'HAYIR — kritik eksikler veya doğrulanmamış varsayımlar var'),
   '',
   '--- ÖLÇÜLER VE KAYNAKLAR ---'
  ];
  Object.values(m.measurements).forEach(it => {
   lines.push(
    '- ' + it.label + ': ' + (it.value === null ? 'Bilinmiyor' : it.value + ' ' + it.unit) +
    ' | Kaynak: ' + (srcLabels[it.sourceType] || it.sourceType) +
    (it.page ? ' (Sayfa ' + it.page + ')' : '') +
    (it.formula ? ' | Formül: ' + it.formula : '') +
    ' | Onay: ' + (it.approved ? 'Onaylı' : 'Bekliyor') +
    (it.ocrConfidence !== null ? ' | OCR Güveni: %' + Math.round(it.ocrConfidence * 100) : '')
   );
  });

  if(project.sureKarsilastirma){
   const km = project.sureKarsilastirma.kutu.tipik;
   const su = project.sureKarsilastirma.sifirdan.tipik;
   lines.push('', '--- ÜRETİM MODU SÜRE KARŞILAŞTIRMASI (TİPİK) ---');
   lines.push('- Kutu Montajı: İşçilik ' + Math.round(km.iscilikKisiDk) + ' kişi-dk | Geçen süre ' + Math.round(km.gecenSureDk) + ' dk | Darboğaz: ' + km.darbogaz);
   lines.push('- Sıfırdan Üretim: İşçilik ' + Math.round(su.iscilikKisiDk) + ' kişi-dk | Geçen süre ' + Math.round(su.gecenSureDk) + ' dk | Pasif bekleme: ' + Math.round(su.toplamPasifDk) + ' dk | Darboğaz: ' + su.darbogaz);
   lines.push('', '--- ADIM İŞLEME TÜRÜ AYRIMI (OTOMATİK / ELLE / EKSİK / GÖRSEL) ---');
   su.timeline.forEach(st => {
    lines.push('  [' + String(st.durum || 'otomatik').toUpperCase() + '] ' + st.ad + ' (' + (st.origin === 'simulasyon_onerisi' ? 'Simülasyon önerisi' : 'Belge') + ') — ' + (st.missing ? 'Süre eksik' : Math.round(st.toplamDk) + ' dk'));
   });
  }

  return lines.join('\n');
 }

 function renderPrintableGuide(project){
  const m = project.model;
  const srcLabels = window.TALAS.pdf.olcuMotoru.SOURCE_LABELS;
  const mRows = Object.values(m.measurements).map(it =>
   '<tr><td>'+it.label+'</td><td>'+(it.value === null ? 'Bilinmiyor' : it.value + ' ' + it.unit)+'</td><td>'+(srcLabels[it.sourceType] || it.sourceType)+(it.page ? ' (S.'+it.page+')' : '')+'</td><td>'+(it.formula || '—')+'</td></tr>'
  ).join('');
  const pRows = (m.parts || []).map(p =>
   '<tr><td>'+p.kod+'</td><td>'+p.ad+'</td><td>'+p.adet+'</td><td>'+(p.boy === null ? 'Bilinmiyor' : p.boy)+'</td><td>'+(p.en === null ? 'Bilinmiyor' : p.en)+'</td><td>'+(p.kalinlik === null ? 'Bilinmiyor' : p.kalinlik)+'</td></tr>'
  ).join('');

  return '<h1>TALAŞ · Eğitim Kılavuzu / ' + m.title + '</h1>' +
   '<p><strong>' + m.scenarioLabel + '</strong> · Proje Kimliği: ' + project.projectId + '</p>' +
   '<h3>Parça Listesi (mm)</h3>' +
   '<table><tr><th>Kod</th><th>Parça</th><th>Adet</th><th>Boy</th><th>En</th><th>Kalınlık</th></tr>' + pRows + '</table>' +
   '<h3>Kaynaklı Ölçüler</h3>' +
   '<table><tr><th>Ölçü</th><th>Değer</th><th>Kaynak</th><th>Formül</th></tr>' + mRows + '</table>' +
   '<p><strong>Güvenlik ve Sorumluluk Notu:</strong> Montaj kitapçığı fabrika kesim veya delik planı sayılmaz. Duvara sabitleme ve koruyucu ekipman adımlarını atlama. Gerçek üretim öncesi tüm kritik ölçüler ve donanım teknik çizimleri uzmanla doğrulanmalıdır.</p>'+window.Kesim3B.render(m.parts,m.title);
 }

 function downloadText(filename, content, mime){
  const blob = new Blob([content], { type: mime || 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
 }

 return {
  STORAGE_KEY,
  loadAll,
  saveProject,
  getProject,
  deleteProject,
  exportProjectJson,
  importProjectJson,
  exportPartsCsv,
  exportMeasurementReport,
  renderPrintableGuide,
  downloadText
 };
})();
