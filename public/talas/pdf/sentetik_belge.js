window.TALAS = window.TALAS || {};
window.TALAS.pdf = window.TALAS.pdf || {};

// Gercek PDF yuklenmediginde tum akisi uctan uca sinamak icin 4 ozgun sentetik test kilavuzu:
// 1) Metin katmanli iki yan panelli raf
// 2) Taranmis (goruntu agirlikli / OCR) iki yan panelli raf (1. ile birebir ayni urunu uretir!)
// 3) Olcusuz perspektif / patlatilmis cizim (kesin uretim olcusu URETMEZ!)
// 4) Celiskili olcu ve birim iceren kilavuz (onay kuyrugu testi)
window.TALAS.pdf.sentetik = (function(){

 function drawShelfDiagram(ctx, W, H, opts){
  ctx.fillStyle = '#fffdf7';
  ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = '#c5bfb0';
  ctx.lineWidth = 2;
  ctx.strokeRect(12, 12, W - 24, H - 24);

  // Ust baslik seridi
  ctx.fillStyle = '#193830';
  ctx.fillRect(12, 12, W - 24, 48);
  ctx.fillStyle = '#fffdf7';
  ctx.font = 'bold 18px Georgia, serif';
  ctx.fillText(opts.header || 'TALAŞ · Özgün Sentetik Test Kılavuzu', 26, 42);

  // Sentetik ornek etiketi
  ctx.fillStyle = '#f5d48c';
  ctx.fillRect(W - 230, 20, 204, 30);
  ctx.fillStyle = '#193830';
  ctx.font = 'bold 11px monospace';
  ctx.fillText('SENTETİK ÖRNEK KILAVUZ', W - 220, 39);

  // Sayfa cizimi
  if(opts.pageType === 'bom'){
   // Iki yan panelli raf teknik cizimi (olcekli degildir)
   ctx.strokeStyle = '#193830';
   ctx.lineWidth = 2.5;
   // Sol yan panel
   ctx.fillStyle = '#efe2c6';
   ctx.fillRect(70, 120, 24, 240); ctx.strokeRect(70, 120, 24, 240);
   // Sag yan panel
   ctx.fillRect(286, 120, 24, 240); ctx.strokeRect(286, 120, 24, 240);
   // 3 raf yanlarin arasinda
   [140, 230, 320].forEach(y => {
    ctx.fillStyle = '#dfeccf';
    ctx.fillRect(98, y, 184, 18); ctx.strokeRect(98, y, 184, 18);
   });
   // Olcu oklari (korunan olcu cizgileri!)
   if(!opts.dimensionless){
    ctx.strokeStyle = '#2d7a5e'; ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.moveTo(70, 96); ctx.lineTo(310, 96); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(70, 88); ctx.lineTo(70, 104); ctx.moveTo(310, 88); ctx.lineTo(310, 104); ctx.stroke();
    ctx.fillStyle = '#193830'; ctx.font = 'bold 14px monospace';
    ctx.fillText(opts.outerWidthText || '800 mm', 162, 88);
    ctx.fillStyle = '#9b371b';
    ctx.fillText(opts.thicknessText || '18 mm', 62, 384);
   }else{
    // Perspektif / olcusuz cizim uyarisi
    ctx.strokeStyle = '#9b371b'; ctx.setLineDash([6, 4]);
    ctx.beginPath(); ctx.moveTo(60, 100); ctx.lineTo(320, 100); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#9b371b'; ctx.font = 'bold 13px monospace';
    ctx.fillText('ÖLÇÜSÜZ PERSPEKTİF (ÖLÇEK YOK)', 82, 92);
   }
  }else if(opts.pageType === 'step1'){
   // Patlatilmis gorunus + kavela oklari
   ctx.strokeStyle = '#193830'; ctx.lineWidth = 2.2;
   ctx.fillStyle = '#efe2c6';
   ctx.fillRect(60, 130, 26, 220); ctx.strokeRect(60, 130, 26, 220);
   ctx.fillRect(300, 130, 26, 220); ctx.strokeRect(300, 130, 26, 220);
   [150, 230, 310].forEach(y => {
    ctx.fillStyle = '#dfeccf';
    ctx.fillRect(118, y, 150, 18); ctx.strokeRect(118, y, 150, 18);
    // Kavela oklari
    ctx.strokeStyle = '#c94a27'; ctx.setLineDash([4, 3]);
    ctx.beginPath(); ctx.moveTo(88, y + 9); ctx.lineTo(116, y + 9); ctx.moveTo(270, y + 9); ctx.lineTo(298, y + 9); ctx.stroke();
    ctx.setLineDash([]);
    ctx.strokeStyle = '#193830';
   });
   ctx.fillStyle = '#193830'; ctx.font = 'bold 13px monospace';
   ctx.fillText('PATLATILMIŞ GÖRÜNÜŞ · ADIM 1–2', 80, 106);
  }else{
   // Adim 3 + Duvara sabitleme guvenlik simgesi
   ctx.strokeStyle = '#193830'; ctx.lineWidth = 2.5;
   ctx.fillStyle = '#efe2c6';
   ctx.fillRect(90, 120, 200, 210); ctx.strokeRect(90, 120, 200, 210);
   // Guvenlik uyari kutusu
   ctx.fillStyle = '#fde6de'; ctx.strokeStyle = '#a32c19'; ctx.lineWidth = 3;
   ctx.fillRect(44, 370, W - 88, 110); ctx.strokeRect(44, 370, W - 88, 110);
   ctx.fillStyle = '#a32c19'; ctx.font = 'bold 22px system-ui';
   ctx.fillText('⚠ GÜVENLİK: DUVARA SABİTLE', 64, 412);
   ctx.font = '14px system-ui';
   ctx.fillText('Devrilme riskine karşı L-braket (100789) ile duvara sabitle.', 64, 446);
  }

  // Metin satirlarini ciz (taranmis sayfada raster piksellere donusur!)
  if(Array.isArray(opts.lines)){
   ctx.fillStyle = '#193830';
   ctx.font = opts.scanned ? '15px monospace' : '14px system-ui';
   opts.lines.forEach(ln => {
    const x = Math.round((ln.bbox ? ln.bbox[0] : 0.5) * W);
    const y = Math.round((ln.bbox ? ln.bbox[1] : 0.2) * H) + 16;
    ctx.fillText(ln.text, x, y);
   });
  }

  // Taranmis belge hissi icin hafif kagit dokusu (metin okunurlugunu bozmadan)
  if(opts.scanned){
   ctx.fillStyle = 'rgba(130, 110, 80, 0.04)';
   for(let i = 0; i < 40; i++){
    ctx.fillRect((i * 73) % W, (i * 41) % H, 2, 2);
   }
  }
 }

 function makeCanvasPage(opts){
  const W = 720, H = 520;
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  drawShelfDiagram(c.getContext('2d'), W, H, opts);
  return { canvas: c, width: W, height: H };
 }

 function catalog(){
  return [
   {
    id: 'iki_yanli_raf_metin',
    title: 'İki Yan Panelli Raf · Metin Katmanlı Örnek (Sentetik)',
    badge: 'METİN KATMANLI PDF',
    desc: '800 mm dış en, 18 mm iki yan panel, arada 3 raf (2 mm boşluk → 762 mm), 12× Ø8×40 kavela ve duvar sabitleme.'
   },
   {
    id: 'iki_yanli_raf_taranmis',
    title: 'İki Yan Panelli Raf · Taranmış Örnek (Sentetik OCR)',
    badge: 'TARANMIŞ / OCR',
    desc: 'Aynı rafın metin katmansız yüksek çözünürlüklü taranmış sayfaları; yerel OCR adaptörüyle aynı 762 mm ürünü oluşturur.'
   },
   {
    id: 'olcusuz_cizim',
    title: 'Ölçüsüz Perspektif Çizim · Belirsizlik Örneği (Sentetik)',
    badge: 'ÖLÇÜSÜZ ÇİZİM',
    desc: 'Ölçek ve kesin mm ölçüsü içermeyen patlatılmış çizim; sistem ölçü uydurmaz, eksik bilgileri topluca ister.'
   },
   {
    id: 'celiskili_belge',
    title: 'Çelişkili Ölçü ve Birim Kılavuzu (Sentetik)',
    badge: 'ÇELİŞKİ / ONAY KUYRUĞU',
    desc: 'Sayfa 1 (800 mm / 12×) ile Sayfa 2 (82 cm / 10×) arasında çelişkiler içerir; onay kuyruğunu test eder.'
   }
  ];
 }

 function createSyntheticDoc(id){
  const p1Lines = [
   { text: 'Dış en: 800 mm', bbox: [0.50, 0.17, 0.42, 0.06] },
   { text: 'Dış yükseklik: 900 mm', bbox: [0.50, 0.24, 0.42, 0.06] },
   { text: 'Derinlik: 280 mm', bbox: [0.50, 0.31, 0.42, 0.06] },
   { text: '2× Yan panel (P01) · Panel kalınlığı: 18 mm', bbox: [0.50, 0.40, 0.46, 0.06] },
   { text: '3× Raf tablası (P02) · yanların arasında · Toplam boşluk: 2 mm', bbox: [0.50, 0.47, 0.46, 0.06] },
   { text: '12× Ø8×40 kavela (100123)', bbox: [0.50, 0.56, 0.42, 0.06] },
   { text: '8× M6×35 vida (100456)', bbox: [0.50, 0.63, 0.42, 0.06] },
   { text: '2× Duvar sabitleme braketi (100789)', bbox: [0.50, 0.70, 0.44, 0.06] }
  ];
  const p2Lines = [
   { text: 'Adım 1: 2× Yan panel (P01) kavela deliklerine 12× Ø8×40 kavela (100123) yerleştir →', bbox: [0.05, 0.74, 0.88, 0.07] },
   { text: 'Adım 2: 3× Raf tablası (P02) yanların arasında kavelalara oturt ↔', bbox: [0.05, 0.83, 0.88, 0.07] }
  ];
  const p3Lines = [
   { text: 'Adım 3: 8× M6×35 vida (100456) ile yan panelleri sık ve gönyeyi kontrol et', bbox: [0.05, 0.65, 0.88, 0.06] },
   { text: 'Adım 4: Güvenlik — 2× Duvar sabitleme braketi (100789) ile duvara sabitle (devrilme önleme)', bbox: [0.05, 0.75, 0.88, 0.12] }
  ];

  if(id === 'iki_yanli_raf_metin'){
   const c1 = makeCanvasPage({ header: 'İki Yan Panelli Raf · Sayfa 1 (Parça Listesi)', pageType: 'bom', lines: p1Lines });
   const c2 = makeCanvasPage({ header: 'İki Yan Panelli Raf · Sayfa 2 (Montaj Adım 1–2)', pageType: 'step1', lines: p2Lines });
   const c3 = makeCanvasPage({ header: 'İki Yan Panelli Raf · Sayfa 3 (Adım 3–4 & Güvenlik)', pageType: 'step2', lines: p3Lines });
   return {
    id: 'sentetik-metin-' + Date.now(),
    sourceKind: 'sentetik_metin',
    syntheticLabel: 'Özgün sentetik test kılavuzu (metin katmanlı)',
    title: 'İki Yan Panelli Raf (Metin Katmanlı)',
    verifiedScale: false,
    pages: [
     { pageNumber: 1, kind: 'bom', title: 'Parça listesi ve ölçüler', mode: 'metin', canvas: c1.canvas, width: c1.width, height: c1.height, textBlocks: p1Lines, ocrBlocks: [], visualElements: [
      { type: 'panel', label: 'P01 Yan panel', bbox: [0.09, 0.23, 0.04, 0.46] },
      { type: 'panel', label: 'P02 Raf (arada)', bbox: [0.13, 0.27, 0.26, 0.40] }
     ]},
     { pageNumber: 2, kind: 'adim', title: 'Adım 1–2 · Patlatılmış görünüş', mode: 'metin', canvas: c2.canvas, width: c2.width, height: c2.height, textBlocks: p2Lines, ocrBlocks: [], visualElements: [
      { type: 'patlatilmis', label: 'Kavela birleşimi', bbox: [0.12, 0.28, 0.30, 0.36] },
      { type: 'ok', label: 'Montaj yön oku', bbox: [0.12, 0.30, 0.05, 0.05] }
     ]},
     { pageNumber: 3, kind: 'adim', title: 'Adım 3–4 · Güvenlik ve sabitleme', mode: 'metin', canvas: c3.canvas, width: c3.width, height: c3.height, textBlocks: p3Lines, ocrBlocks: [], visualElements: [
      { type: 'guvenlik', label: 'Duvara sabitleme uyarısı', bbox: [0.06, 0.71, 0.88, 0.21] }
     ]}
    ]
   };
  }

  if(id === 'iki_yanli_raf_taranmis'){
   const c1 = makeCanvasPage({ header: 'İki Yan Panelli Raf · Taranmış Sayfa 1', pageType: 'bom', scanned: true, lines: p1Lines });
   const c2 = makeCanvasPage({ header: 'İki Yan Panelli Raf · Taranmış Sayfa 2', pageType: 'step1', scanned: true, lines: p2Lines });
   const c3 = makeCanvasPage({ header: 'İki Yan Panelli Raf · Taranmış Sayfa 3', pageType: 'step2', scanned: true, lines: p3Lines });
   return {
    id: 'sentetik-taranmis-' + Date.now(),
    sourceKind: 'sentetik_taranmis',
    syntheticLabel: 'Özgün sentetik test kılavuzu (taranmış / OCR)',
    title: 'İki Yan Panelli Raf (Taranmış PDF)',
    verifiedScale: false,
    pages: [
     { pageNumber: 1, kind: 'bom', title: 'Taranmış parça listesi', mode: 'taranmis', needsOcr: true, canvas: c1.canvas, width: c1.width, height: c1.height, textBlocks: [], ocrBlocks: [], syntheticOcrBlocks: p1Lines, visualElements: [
      { type: 'panel', label: 'P01 Yan panel', bbox: [0.09, 0.23, 0.04, 0.46] },
      { type: 'panel', label: 'P02 Raf (arada)', bbox: [0.13, 0.27, 0.26, 0.40] }
     ]},
     { pageNumber: 2, kind: 'adim', title: 'Taranmış Adım 1–2', mode: 'taranmis', needsOcr: true, canvas: c2.canvas, width: c2.width, height: c2.height, textBlocks: [], ocrBlocks: [], syntheticOcrBlocks: p2Lines, visualElements: [
      { type: 'patlatilmis', label: 'Kavela birleşimi', bbox: [0.12, 0.28, 0.30, 0.36] }
     ]},
     { pageNumber: 3, kind: 'adim', title: 'Taranmış Adım 3–4 & Güvenlik', mode: 'taranmis', needsOcr: true, canvas: c3.canvas, width: c3.width, height: c3.height, textBlocks: [], ocrBlocks: [], syntheticOcrBlocks: p3Lines, visualElements: [
      { type: 'guvenlik', label: 'Duvara sabitleme uyarısı', bbox: [0.06, 0.71, 0.88, 0.21] }
     ]}
    ]
   };
  }

  if(id === 'olcusuz_cizim'){
   const dimlessLines = [
    { text: '2× Yan panel (P01) — ölçü belirtilmemiş', bbox: [0.48, 0.20, 0.46, 0.06] },
    { text: '3× Raf tablası (P02) · yanların arasında', bbox: [0.48, 0.30, 0.46, 0.06] },
    { text: 'Adım 1: Parçaları kavela ile birleştir (ölçek belirtilmedi)', bbox: [0.48, 0.42, 0.46, 0.06] },
    { text: 'Adım 2: Güvenlik — Duvara sabitleme braketi ile sabitle', bbox: [0.48, 0.54, 0.46, 0.06] }
   ];
   const c1 = makeCanvasPage({ header: 'Ölçüsüz Perspektif Çizim (Ölçek Yok)', pageType: 'bom', dimensionless: true, lines: dimlessLines });
   return {
    id: 'sentetik-olcusuz-' + Date.now(),
    sourceKind: 'sentetik_olcusuz',
    syntheticLabel: 'Özgün sentetik test kılavuzu (ölçüsüz perspektif)',
    title: 'Ölçüsüz Raf Çizimi',
    verifiedScale: false,
    pages: [
     {
      pageNumber: 1,
      kind: 'bom',
      title: 'Ölçüsüz patlatılmış perspektif',
      mode: 'metin',
      canvas: c1.canvas,
      width: c1.width,
      height: c1.height,
      textBlocks: dimlessLines,
      ocrBlocks: [],
      unreadableRegions: [{ bbox: [0.1, 0.16, 0.35, 0.55], reason: 'Perspektif çizimde ölçek ve sayısal ölçü yok — piksel oranından ölçü türetilmez.' }],
      visualElements: [{ type: 'patlatilmis', label: 'Ölçüsüz perspektif', bbox: [0.09, 0.20, 0.36, 0.50] }]
     }
    ]
   };
  }

  // celiskili_belge
  const confP1 = [
   { text: 'Dış en: 800 mm', bbox: [0.50, 0.18, 0.42, 0.06] },
   { text: 'Dış yükseklik: 900 mm', bbox: [0.50, 0.25, 0.42, 0.06] },
   { text: 'Derinlik: 280 mm', bbox: [0.50, 0.32, 0.42, 0.06] },
   { text: '2× Yan panel (P01) · Panel kalınlığı: 18 mm', bbox: [0.50, 0.41, 0.46, 0.06] },
   { text: '3× Raf tablası (P02) · yanların arasında · Toplam boşluk: 2 mm', bbox: [0.50, 0.48, 0.46, 0.06] },
   { text: '12× Ø8×40 kavela (100123)', bbox: [0.50, 0.57, 0.42, 0.06] }
  ];
  const confP2 = [
   { text: 'Not: Dış en: 82 cm (revizyon farkı)', bbox: [0.06, 0.72, 0.86, 0.06] },
   { text: '10× Ø8×40 kavela (100123) — parça listesi ile çelişkili adet', bbox: [0.06, 0.80, 0.86, 0.06] },
   { text: 'Adım 1: Güvenlik — Duvara sabitleme braketi (100789) tak', bbox: [0.06, 0.88, 0.86, 0.06] }
  ];
  const cc1 = makeCanvasPage({ header: 'Çelişkili Kılavuz · Sayfa 1 (800 mm / 12×)', pageType: 'bom', outerWidthText: '800 mm', lines: confP1 });
  const cc2 = makeCanvasPage({ header: 'Çelişkili Kılavuz · Sayfa 2 (82 cm / 10×)', pageType: 'step1', lines: confP2 });
  return {
   id: 'sentetik-celiskili-' + Date.now(),
   sourceKind: 'sentetik_celiskili',
   syntheticLabel: 'Özgün sentetik test kılavuzu (çelişkili sayfalar)',
   title: 'Çelişkili Raf Kılavuzu',
   verifiedScale: false,
   pages: [
    { pageNumber: 1, kind: 'bom', title: 'Sayfa 1 · 800 mm / 12× kavela', mode: 'metin', canvas: cc1.canvas, width: cc1.width, height: cc1.height, textBlocks: confP1, ocrBlocks: [], visualElements: [] },
    { pageNumber: 2, kind: 'bom', title: 'Sayfa 2 · 82 cm / 10× kavela', mode: 'metin', canvas: cc2.canvas, width: cc2.width, height: cc2.height, textBlocks: confP2, ocrBlocks: [], visualElements: [] }
   ]
  };
 }

 return { catalog, createSyntheticDoc };
})();
