window.TALAS = window.TALAS || {};
window.TALAS.final = window.TALAS.final || {};

// TALAŞ Final · Ortak Ürün Örnekleri
// 1) Ana örnek proje: "Atölyemi kuruyorum" (boş atölyeden ilk çalışma tezgâhı → onay sonrası aynı tezgâhla raf/takım dolabı)
// 2) Örnek A: Dış en 800, yan 18, boşluk 2 → 762 mm; 18 → 16 değişiminde 766 mm (teknik regresyon)
// 3) Örnek B: Ölçeksiz kitaplık fotoğrafı, belirsiz gizli bağlantılar (ölçü sorulmadan kesin kesim listesi çıkmaz!)
window.TALAS.final.ornekler = (function(){
 const S = window.TALAS.final.sozlesme;

 // ANA ÖRNEK PROJE: Atölyemi Kuruyorum — Adım 1: İlk Çalışma Tezgâhım
 function createAtolyemiKuruyorumTezgah(opts){
  const isTrial = !!(opts && opts.isTrial);
  const ev1 = S.createEvidence({
   id: 'ev-tz-alan',
   kind: 'kullanici_bolgesi',
   page: 1,
   bbox: [0.08, 0.12, 0.84, 0.35],
   rawText: 'Boş atölye alanı: 2600 × 2100 mm. İlk tezgâh eğitim örneği: 1500 × 700 × 850 mm.',
   provider: 'yerel',
   confidence: 1.0,
   demo: false
  });
  const measurements = {
   alan_en: S.createMeasurement({ id: 'alan_en', label: 'Atölye boş alan genişliği', valueMm: 2600, source: 'kullanici', evidenceIds: [ev1.id], minMm: 1600, maxMm: 8000 }),
   alan_derinlik: S.createMeasurement({ id: 'alan_derinlik', label: 'Atölye boş alan derinliği', valueMm: 2100, source: 'kullanici', evidenceIds: [ev1.id], minMm: 1400, maxMm: 8000 }),
   dis_en: S.createMeasurement({ id: 'dis_en', label: 'Tezgâh tabla boyu', valueMm: 1500, source: 'varsayim', minMm: 1000, maxMm: 2400 }),
   derinlik: S.createMeasurement({ id: 'derinlik', label: 'Tezgâh tabla eni', valueMm: 700, source: 'varsayim', minMm: 500, maxMm: 950 }),
   dis_boy: S.createMeasurement({ id: 'dis_boy', label: 'Tezgâh yüksekliği', valueMm: 850, source: 'varsayim', minMm: 750, maxMm: 980 }),
   tabla_kalinlik: S.createMeasurement({ id: 'tabla_kalinlik', label: 'Tabla kalınlığı (2×18 mm lamine varsayım)', valueMm: 36, source: 'varsayim', minMm: 24, maxMm: 60 }),
   ayak_kesit: S.createMeasurement({ id: 'ayak_kesit', label: 'Ayak kesiti (kare dikme)', valueMm: 70, source: 'varsayim', minMm: 50, maxMm: 100 }),
   tasma: S.createMeasurement({ id: 'tasma', label: 'Tabla kenar taşması', valueMm: 50, source: 'varsayim', minMm: 20, maxMm: 90 }),
   ayak_boyu: S.createMeasurement({ id: 'ayak_boyu', label: 'Ayak net boyu', valueMm: 814, source: 'hesap', formula: 'dis_boy - tabla_kalinlik', dependsOn: ['dis_boy', 'tabla_kalinlik'] }),
   uzun_kayit: S.createMeasurement({ id: 'uzun_kayit', label: 'Uzun kayıt boyu', valueMm: 1260, source: 'hesap', formula: 'dis_en - 2*(tasma + ayak_kesit)', dependsOn: ['dis_en', 'tasma', 'ayak_kesit'] }),
   kisa_kayit: S.createMeasurement({ id: 'kisa_kayit', label: 'Kısa kayıt boyu', valueMm: 460, source: 'hesap', formula: 'derinlik - 2*(tasma + ayak_kesit)', dependsOn: ['derinlik', 'tasma', 'ayak_kesit'] }),
   alt_raf_en: S.createMeasurement({ id: 'alt_raf_en', label: 'Alt takım rafı boyu', valueMm: 1260, source: 'hesap', formula: 'uzun_kayit', dependsOn: ['uzun_kayit'] })
  };

  const parts = [
   S.createPart({ id: 'P01', name: 'Tezgâh Üst Tablası (2 kat 18 mm Huş/MDF)', quantity: 2, material: 'hus_kontrplak', netSizeMm: { length: 1500, width: 700, thickness: 18 }, grain: 'boyuna', edges: ['on', 'arka', 'sol', 'sag'] }),
   S.createPart({ id: 'A01', name: 'Tezgâh Taşıyıcı Ayak (70×70)', quantity: 4, material: 'cam_masif', netSizeMm: { length: 814, width: 70, thickness: 70 }, grain: 'boyuna' }),
   S.createPart({ id: 'K01', name: 'Uzun Alt/Üst Kayıt', quantity: 4, material: 'cam_masif', netSizeMm: { length: 1260, width: 90, thickness: 35 }, grain: 'boyuna' }),
   S.createPart({ id: 'K02', name: 'Kısa Yan Kayıt', quantity: 4, material: 'cam_masif', netSizeMm: { length: 460, width: 90, thickness: 35 }, grain: 'boyuna' }),
   S.createPart({ id: 'P02', name: 'Alt Alet Rafı', quantity: 1, material: 'hus_kontrplak', netSizeMm: { length: 1260, width: 460, thickness: 18 }, grain: 'boyuna', edges: ['on'] })
  ];

  const operations = [
   S.createOperation({ id: 'op-tz-1', title: 'Büyük levha kaba kesimi (dışarıda ebatlama seçeneği)', category: 'kesim', predecessors: [], setupMin: 10, activeMin: 20, passiveMin: 0, machineMin: 15, machineIds: ['panel_ebatlama'], requiredTools: ['tezgah_testere'], outsourcedCostTry: 350, origin: 'simulasyon_onerisi' }),
   S.createOperation({ id: 'op-tz-2', title: 'Ayak ve kayıt boy kesimi (90° gönye)', category: 'kesim', predecessors: ['op-tz-1'], setupMin: 8, activeMin: 25, passiveMin: 0, machineMin: 10, requiredTools: ['gonye_testere'], origin: 'simulasyon_onerisi' }),
   S.createOperation({ id: 'op-tz-3', title: 'Geçme / kavela işaretleme ve delme', category: 'delme', predecessors: ['op-tz-2'], setupMin: 10, activeMin: 35, passiveMin: 0, requiredTools: ['matkap', 'gonye'], origin: 'simulasyon_onerisi' }),
   S.createOperation({ id: 'op-tz-4', title: 'Kuru prova ve gönye kontrolü (AC = BD)', category: 'prova', predecessors: ['op-tz-3'], setupMin: 5, activeMin: 15, passiveMin: 0, requiredTools: ['gonye', 'metre'], origin: 'simulasyon_onerisi' }),
   S.createOperation({ id: 'op-tz-5', title: 'İskelet yapıştırma ve sıkma', category: 'montaj', predecessors: ['op-tz-4'], setupMin: 5, activeMin: 25, passiveMin: 120, requiredTools: ['mengene'], origin: 'simulasyon_onerisi' }),
   S.createOperation({ id: 'op-tz-6', title: 'Çift kat tabla montajı, zımpara ve yağlama', category: 'yuzey', predecessors: ['op-tz-5'], setupMin: 5, activeMin: 30, passiveMin: 60, requiredTools: ['zimpara', 'matkap'], origin: 'simulasyon_onerisi' })
  ];

  return S.createProject({
   id: isTrial ? 'deneme-atolyemi-tezgah' : 'atolyemi-kuruyorum-tezgah',
   title: 'Atölyemi Kuruyorum · 1. İlk Çalışma Tezgâhım',
   templateId: 'tezgah',
   mode: 'sifirdan_uretim',
   isTrial,
   sourceRef: { kind: 'senaryo', fileName: 'Atölyemi kuruyorum (eğitim örneği)', demo: true, note: 'Gerçek atölye fotoğrafı gerektirmez; ölçüler eğitim örneğidir.' },
   evidence: [ev1],
   measurements,
   parts,
   joints: [
    { id: 'j-tz-1', type: 'kavela_ve_civata', parts: ['A01', 'K01', 'K02'], verified: false, representative: true, note: 'Varsayım: Ø10 kavela veya M8 gövde cıvatası (eğitim temsili).' }
   ],
   operations,
   assumptions: [
    { id: 'asm-tz-1', text: 'Ölçüler eğitim örneğidir; yük/taşıma dayanımı iddiası içermez. Gerçek imalat öncesi usta kontrolü önerilir.', severity: 'uyari' },
    { id: 'asm-tz-2', text: 'Henüz tamamlanmamış tezgâh, kendi yapım aşamasında hazır atölye ekipmanı sayılmaz.', severity: 'bilgi' }
   ],
   meta: {
    scenario: 'atolyemi_kuruyorum',
    role: 'ilk_tezgah',
    workbenchId: 'wb-ilk-tezgah-1',
    builtConfirmed: false,
    requiresWorkbench: false // Kendi yapiminda hazir tezgah sayilmaz!
   }
  });
 }

 // ANA ÖRNEK PROJE: Atölyemi Kuruyorum — Adım 2: Yeni Tezgâhımda Duvar Rafı / Takım Dolabı
 function createAtolyemiKuruyorumDolap(opts){
  const isTrial = !!(opts && opts.isTrial);
  const measurements = {
   dis_en: S.createMeasurement({ id: 'dis_en', label: 'Takım rafı dış eni', valueMm: 800, source: 'kullanici', minMm: 400, maxMm: 1600 }),
   dis_boy: S.createMeasurement({ id: 'dis_boy', label: 'Takım rafı yüksekliği', valueMm: 900, source: 'kullanici', minMm: 400, maxMm: 1800 }),
   derinlik: S.createMeasurement({ id: 'derinlik', label: 'Derinlik', valueMm: 280, source: 'kullanici', minMm: 180, maxMm: 450 }),
   yan_kalinlik: S.createMeasurement({ id: 'yan_kalinlik', label: 'Yan panel kalınlığı', valueMm: 18, source: 'kullanici', minMm: 12, maxMm: 30 }),
   toplam_bosluk: S.createMeasurement({ id: 'toplam_bosluk', label: 'Toplam montaj boşluğu', valueMm: 2, source: 'varsayim', minMm: 0, maxMm: 6 }),
   raf_adet: S.createMeasurement({ id: 'raf_adet', label: 'Raf adedi', valueMm: 3, originalUnit: 'adet', source: 'kullanici', minMm: 1, maxMm: 8 }),
   raf_net_en: S.createMeasurement({ id: 'raf_net_en', label: 'Raf net boyu', valueMm: 762, source: 'hesap', formula: 'dis_en - 2*yan_kalinlik - toplam_bosluk', dependsOn: ['dis_en', 'yan_kalinlik', 'toplam_bosluk'] })
  };

  const parts = [
   S.createPart({ id: 'P01', name: 'Yan Panel', quantity: 2, material: 'hus_kontrplak', netSizeMm: { length: 900, width: 280, thickness: 18 }, edges: ['on'] }),
   S.createPart({ id: 'P02', name: 'Ara Takım Rafı', quantity: 3, material: 'hus_kontrplak', netSizeMm: { length: 762, width: 278, thickness: 18 }, edges: ['on'] })
  ];

  const operations = [
   S.createOperation({ id: 'op-dl-1', title: 'Panel kesimi (tezgâh üzerinde kılavuzlu)', category: 'kesim', predecessors: [], setupMin: 8, activeMin: 18, passiveMin: 0, requiredTools: ['calisma_tezgahi', 'el_testere'], origin: 'simulasyon_onerisi' }),
   S.createOperation({ id: 'op-dl-2', title: 'Kavela delikleri ve işaretleme', category: 'delme', predecessors: ['op-dl-1'], setupMin: 6, activeMin: 20, passiveMin: 0, requiredTools: ['calisma_tezgahi', 'matkap'], origin: 'simulasyon_onerisi' }),
   S.createOperation({ id: 'op-dl-3', title: 'Montaj, gönye ve duvara sabitleme', category: 'montaj', predecessors: ['op-dl-2'], setupMin: 5, activeMin: 22, passiveMin: 45, requiredTools: ['calisma_tezgahi', 'mengene', 'gonye'], origin: 'belge' })
  ];

  return S.createProject({
   id: isTrial ? 'deneme-atolyemi-dolap' : 'atolyemi-kuruyorum-dolap',
   title: 'Atölyemi Kuruyorum · 2. Duvar Takım Rafı',
   templateId: 'raf',
   mode: 'sifirdan_uretim',
   isTrial,
   sourceRef: { kind: 'senaryo', fileName: 'Atölyemi kuruyorum — 2. ürün', demo: true, note: 'İlk çalışma tezgâhı onaylandıktan sonra mevcut kaynak olarak kullanılır.' },
   measurements,
   parts,
   operations,
   assumptions: [
    { id: 'asm-dl-1', text: 'Ölçüler eğitim örneğidir; duvar tipi ve dübel seçimi yerinde doğrulanmalıdır.', severity: 'uyari' }
   ],
   meta: {
    scenario: 'atolyemi_kuruyorum',
    role: 'sonraki_urun',
    shelfMount: 'arada',
    requiresWorkbench: true
   }
  });
 }

 // ÖRNEK A (Teknik Regresyon): Dış en 800, yan 18, boşluk 2 → 762 mm; 18 → 16 → 766 mm
 function createOrnekARaf(opts){
  const isTrial = !!(opts && opts.isTrial);
  const ev1 = S.createEvidence({
   id: 'ev-a-1',
   kind: 'belge_metni',
   page: 1,
   bbox: [0.10, 0.14, 0.78, 0.14],
   rawText: 'İki yanlı raf · Dış en 800 mm · Dış boy 900 mm · Derinlik 280 mm · Yan panel 18 mm (2× P01, 3× P02)',
   provider: 'pdf_metin',
   confidence: 0.99,
   demo: true
  });
  const measurements = {
   dis_en: S.createMeasurement({ id: 'dis_en', label: 'Dış genişlik', valueMm: 800, source: 'belge', evidenceIds: [ev1.id], minMm: 300, maxMm: 2400 }),
   dis_boy: S.createMeasurement({ id: 'dis_boy', label: 'Dış yükseklik', valueMm: 900, source: 'belge', evidenceIds: [ev1.id], minMm: 300, maxMm: 2400 }),
   derinlik: S.createMeasurement({ id: 'derinlik', label: 'Derinlik', valueMm: 280, source: 'belge', evidenceIds: [ev1.id], minMm: 150, maxMm: 600 }),
   yan_kalinlik: S.createMeasurement({ id: 'yan_kalinlik', label: 'Yan panel kalınlığı', valueMm: 18, source: 'belge', evidenceIds: [ev1.id], minMm: 10, maxMm: 40 }),
   toplam_bosluk: S.createMeasurement({ id: 'toplam_bosluk', label: 'Toplam boşluk', valueMm: 2, source: 'varsayim', minMm: 0, maxMm: 10 }),
   raf_adet: S.createMeasurement({ id: 'raf_adet', label: 'Raf adedi', valueMm: 3, originalUnit: 'adet', source: 'belge', evidenceIds: [ev1.id], minMm: 1, maxMm: 10 }),
   raf_net_en: S.createMeasurement({ id: 'raf_net_en', label: 'Raf net boyu', valueMm: 762, source: 'hesap', formula: 'dis_en - 2*yan_kalinlik - toplam_bosluk', dependsOn: ['dis_en', 'yan_kalinlik', 'toplam_bosluk'] }),
   delik_derinligi: S.createMeasurement({ id: 'delik_derinligi', label: 'Kör delik derinliği', valueMm: null, source: 'bilinmiyor', minMm: 8, maxMm: 35 })
  };
  const parts = [
   S.createPart({ id: 'P01', name: 'Yan Panel', quantity: 2, material: 'mdf_lam', netSizeMm: { length: 900, width: 280, thickness: 18 }, edges: ['on'], evidenceIds: [ev1.id] }),
   S.createPart({ id: 'P02', name: 'Ara Raf', quantity: 3, material: 'mdf_lam', netSizeMm: { length: 762, width: 278, thickness: 18 }, edges: ['on'], evidenceIds: [ev1.id] })
  ];
  return S.createProject({
   id: isTrial ? 'deneme-ornek-a-raf' : 'ornek-a-raf',
   title: 'Örnek A · İki Yanlı Raf (800 mm · 18→16 Regresyon)',
   templateId: 'raf',
   mode: 'sifirdan_uretim',
   isTrial,
   sourceRef: { kind: 'ornek_belge', fileName: 'ornek_a_iki_yanli_raf.pdf', demo: true },
   evidence: [ev1],
   measurements,
   parts,
   joints: [{ id: 'j-a-1', type: 'kavela', parts: ['P01', 'P02'], verified: false, representative: true, note: 'Delik derinliği doğrulanmadı (bilinmiyor).' }],
   assumptions: [
    { id: 'asm-a-1', text: 'Toplam 2 mm montaj boşluğu varsayımdır; geçmeli rafta otomatik uygulanmaz.', severity: 'bilgi' }
   ],
   meta: { shelfMount: 'arada', exampleCode: 'A' }
  });
 }

 // ÖRNEK B: Ölçeksiz Kitaplık Fotoğrafı — Belirsiz Gizli Bağlantılar (kesin kesim listesi ÜRETMEZ!)
 function createOrnekBKitaplikFoto(opts){
  const isTrial = !!(opts && opts.isTrial);
  const evPhoto = S.createEvidence({
   id: 'ev-b-foto',
   kind: 'gorsel_ai',
   page: 1,
   bbox: [0.12, 0.08, 0.76, 0.84],
   rawText: 'Perspektif kitaplık fotoğrafı — cetvel veya bilinen referans ölçü yok. Gizli bağlantılar görünmüyor.',
   provider: 'kayitli_ornek',
   modelVersion: 'ornek-b-v1',
   confidence: 0.62,
   demo: true
  });
  const measurements = {
   dis_en: S.createMeasurement({ id: 'dis_en', label: 'Dış genişlik', valueMm: null, source: 'bilinmiyor', evidenceIds: [evPhoto.id], minMm: 300, maxMm: 2600 }),
   dis_boy: S.createMeasurement({ id: 'dis_boy', label: 'Dış yükseklik', valueMm: null, source: 'bilinmiyor', evidenceIds: [evPhoto.id], minMm: 400, maxMm: 2600 }),
   derinlik: S.createMeasurement({ id: 'derinlik', label: 'Derinlik', valueMm: null, source: 'bilinmiyor', evidenceIds: [evPhoto.id], minMm: 180, maxMm: 600 }),
   yan_kalinlik: S.createMeasurement({ id: 'yan_kalinlik', label: 'Panel kalınlığı', valueMm: null, source: 'bilinmiyor', minMm: 12, maxMm: 40 }),
   toplam_bosluk: S.createMeasurement({ id: 'toplam_bosluk', label: 'Toplam boşluk', valueMm: null, source: 'bilinmiyor', minMm: 0, maxMm: 10 }),
   raf_adet: S.createMeasurement({ id: 'raf_adet', label: 'Görünen raf sayısı', valueMm: 4, originalUnit: 'adet', source: 'varsayim', evidenceIds: [evPhoto.id], minMm: 1, maxMm: 10 }),
   raf_net_en: S.createMeasurement({ id: 'raf_net_en', label: 'Raf net boyu', valueMm: null, source: 'bilinmiyor', formula: 'dis_en - 2*yan_kalinlik - toplam_bosluk', dependsOn: ['dis_en', 'yan_kalinlik', 'toplam_bosluk'] })
  };
  const parts = [
   S.createPart({ id: 'P01', name: 'Sol/Sağ Yan Dikme (ölçü belirsiz)', quantity: 2, material: 'belirsiz', netSizeMm: { length: null, width: null, thickness: null }, evidenceIds: [evPhoto.id], representative: true }),
   S.createPart({ id: 'P02', name: 'Yatay Raf Adayı (ölçü belirsiz)', quantity: 4, material: 'belirsiz', netSizeMm: { length: null, width: null, thickness: null }, evidenceIds: [evPhoto.id], representative: true })
  ];
  return S.createProject({
   id: isTrial ? 'deneme-ornek-b-kitaplik' : 'ornek-b-kitaplik-foto',
   title: 'Örnek B · Ölçeksiz Kitaplık Fotoğrafı (Belirsiz Bağlantılar)',
   templateId: 'raf',
   mode: 'sifirdan_uretim',
   isTrial,
   sourceRef: { kind: 'fotograf', fileName: 'ornek_b_kitaplik.jpg', demo: true, note: 'Ölçek yok; piksel oranından mutlak mm uydurulmaz.' },
   evidence: [evPhoto],
   measurements,
   parts,
   joints: [
    { id: 'j-b-1', type: 'bilinmiyor', parts: ['P01', 'P02'], verified: false, representative: true, note: 'Arka/iç bağlantılar fotoğrafta görünmüyor (kavela / geçme / minifiks belirsiz).' }
   ],
   issues: [
    { id: 'iss-b-1', severity: 'kritik', field: 'dis_en', text: 'Fotoğrafta bilinen referans ölçü yok. Ölçek girilmeden kesin kesim listesi üretilemez.' },
    { id: 'iss-b-2', severity: 'kritik', field: 'yan_kalinlik', text: 'Panel kalınlığı doğrulanmadı.' },
    { id: 'iss-b-3', severity: 'uyari', field: 'joints', text: 'Gizli raf bağlantıları görünmüyor; kullanıcı onayı gerekiyor.' }
   ],
   assumptions: [
    { id: 'asm-b-1', text: 'Eğitim senaryosu — doğrulanmamış. Kesin kesim listesi kilitli.', severity: 'uyari' }
   ],
   meta: { shelfMount: 'arada', exampleCode: 'B', unscaledPhoto: true }
  });
 }

 return {
  createAtolyemiKuruyorumTezgah,
  createAtolyemiKuruyorumDolap,
  createOrnekARaf,
  createOrnekBKitaplikFoto
 };
})();
