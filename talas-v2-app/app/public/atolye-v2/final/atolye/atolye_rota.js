window.TALAS = window.TALAS || {};
window.TALAS.final = window.TALAS.final || {};

// TALAŞ Final · Paket 06 · Atölyem, Ekipman ve Kişisel Üretim Yolu
// İzole "talas.final.atolye.1" anahtarında isteğe bağlı kişisel atölye profili tutar,
// mevcut window.TALAS.ekipman modülünü bozmadan salt-okunur okur, "Atölyemi kuruyorum"
// tezgâh yaşam döngüsünü uygular ve her işlem için güvenli üretim rotası çıkarır.
window.TALAS.final.atolye = (function(){
 'use strict';

 const SCHEMA_VERSION = '1.0.0';
 const STORE_KEY = 'talas.final.atolye.1';
 const CONFIRMATION_PHRASE = 'Tezgâh gerçek hayatta tamamlandı';
 const EXPERIENCE_LEVELS = ['baslangic', 'orta', 'ileri'];
 const ROUTE_STATUSES = ['yapilabilir', 'disarida_hazirlat', 'ek_bilgi_gerekli', 'uzman_destegi'];

 // ---------------------------------------------------------------------------
 // 1. EKİPMAN KATALOĞU VE ESKİ TALAS.ekipman EŞLEŞTİRMESİ
 // ---------------------------------------------------------------------------
 const TOOL_CATALOG = [
  // El aletleri ve temel atölye gereçleri
  { id: 'el_testere', name: 'El testeresi / gönye kutusu', kind: 'hand' },
  { id: 'matkap', name: 'Akülü matkap / el matkabı', kind: 'hand' },
  { id: 'tornavida', name: 'Tornavida / akülü vidalama', kind: 'hand' },
  { id: 'gonye', name: 'Marangoz gönyesi', kind: 'hand' },
  { id: 'metre', name: 'Şerit metre / çelik cetvel', kind: 'hand' },
  { id: 'mengene', name: 'Mengene / işkence seti', kind: 'hand' },
  { id: 'zimpara', name: 'Zımpara takozu ve zımpara seti', kind: 'hand' },
  { id: 'delme_kilavuzu', name: 'Dik delme kılavuzu ve derinlik stoperi', kind: 'hand' },
  { id: 'el_planyasi', name: 'El planyası', kind: 'hand' },
  { id: 'iskarpela', name: 'İskarpela / markalama bıçağı', kind: 'hand' },
  { id: 'calisma_tezgahi', name: 'Çalışma tezgâhı (onaylı sabit yüzey)', kind: 'hand' },

  // Makineler
  { id: 'daire_testere', name: 'El dairesel testere', kind: 'machine' },
  { id: 'gonye_testere', name: 'Gönye kesme testeresi', kind: 'machine' },
  { id: 'tezgah_testere', name: 'Tezgâh testere (yarma kamalı ve dayamalı)', kind: 'machine' },
  { id: 'dik_freze', name: 'Dik freze (kanal ve profil)', kind: 'machine' },
  { id: 'kalinlik_planya', name: 'Yüzey / kalınlık planyası', kind: 'machine' },
  { id: 'toz_emisi', name: 'Atölye toz emiş sistemi', kind: 'machine' },
  { id: 'panel_ebatlama', name: 'Panel ebatlama / yatar daire', kind: 'machine' },
  { id: 'cnc_router', name: 'CNC router', kind: 'machine' },
  { id: 'kenar_bantlama', name: 'Kenar bantlama makinesi', kind: 'machine' },
  { id: 'serit_testere', name: 'Şerit testere', kind: 'machine' },
  { id: 'sutun_matkap', name: 'Sütunlu matkap', kind: 'machine' }
 ];

 const TOOL_BY_ID = {};
 TOOL_CATALOG.forEach(t => { TOOL_BY_ID[t.id] = t; });

 // Eski cekirdek/ekipman.js ve ornekler.js kimliklerini ortak kanonik kimliklere dönüştürür
 const TOOL_ALIASES = {
  el_testeresi: ['el_testere'],
  el_matkabi: ['matkap'],
  akulu_matkap: ['matkap'],
  metre_gonye: ['metre', 'gonye'],
  cnc: ['cnc_router'],
  yatar_daire: ['panel_ebatlama'],
  freze: ['dik_freze'],
  planya: ['kalinlik_planya'],
  iskence: ['mengene']
 };

 // Güvenli eşdeğer ekipman eşleştirmesi (ASLA uydurma/tehlikeli ikame içermez!)
 const SAFE_TOOL_EQUIVALENCES = {
  panel_ebatlama: ['panel_ebatlama', 'tezgah_testere'],
  tezgah_testere: ['tezgah_testere', 'panel_ebatlama'],
  gonye_testere: ['gonye_testere'],
  matkap: ['matkap', 'sutun_matkap'],
  el_testere: ['el_testere', 'gonye_testere', 'tezgah_testere', 'daire_testere']
 };

 // Dışarıda hazırlatmaya (ebatlama / CNC / keresteci / bantlama) uygun makineler
 const OUTSOURCEABLE_TOOLS = new Set([
  'panel_ebatlama',
  'tezgah_testere',
  'gonye_testere',
  'cnc_router',
  'kenar_bantlama',
  'dik_freze',
  'kalinlik_planya',
  'serit_testere'
 ]);

 // ---------------------------------------------------------------------------
 // 2. HAZIR ATÖLYE PROFİLLERİ (PRESETS)
 // ---------------------------------------------------------------------------
 const PRESET_DEFS = {
  bos_atolye: {
   profileId: 'bos_atolye',
   name: 'Boş Atölye · Atölyemi Kuruyorum',
   desc: 'Sıfırdan başlayan boş atölye profili: hazır tezgâh, el aleti ve makine başlangıçta yok.',
   spaceMm: { width: null, depth: null, ceiling: null },
   materialsOnHand: [],
   handTools: [],
   machines: [],
   experienceLevel: 'baslangic',
   builtWorkbenches: []
  },
  ev_cnc_yok: {
   profileId: 'ev_cnc_yok',
   name: 'Ev Atölyesi · CNC ve Tezgâh Testere Yok',
   desc: 'Temel el aletleri, akülü matkap ve el dairesel testere mevcut; CNC, tezgâh testere ve hazır çalışma tezgâhı başlangıçta yok.',
   spaceMm: { width: 2600, depth: 2100, ceiling: 2600 },
   materialsOnHand: [],
   handTools: ['el_testere', 'matkap', 'tornavida', 'gonye', 'metre', 'mengene', 'zimpara'],
   machines: ['daire_testere'],
   experienceLevel: 'baslangic',
   builtWorkbenches: []
  },
  tam_atolye: {
   profileId: 'tam_atolye',
   name: 'Tam Donanımlı Marangoz Atölyesi',
   desc: 'Tezgâh testere, gönye kesme, dik freze, kalınlık planyası, onaylı çalışma tezgâhı ve toz emiş sistemi mevcut.',
   spaceMm: { width: 5500, depth: 4200, ceiling: 3000 },
   materialsOnHand: [],
   handTools: [
    'el_testere', 'matkap', 'tornavida', 'gonye', 'metre',
    'mengene', 'zimpara', 'delme_kilavuzu', 'el_planyasi', 'calisma_tezgahi'
   ],
   machines: [
    'tezgah_testere', 'gonye_testere', 'daire_testere',
    'dik_freze', 'kalinlik_planya', 'toz_emisi'
   ],
   experienceLevel: 'ileri',
   builtWorkbenches: [
    {
     id: 'wb-preset-tam',
     projectId: null,
     title: 'Standart Marangoz Çalışma Tezgâhı',
     dims: { length: 2000, width: 800, height: 860 },
     confirmedAt: '2026-01-01T00:00:00.000Z',
     userConfirmed: true,
     builtConfirmed: true,
     confirmationLabel: CONFIRMATION_PHRASE,
     preset: true
    }
   ]
  }
 };

 // ---------------------------------------------------------------------------
 // 3. SIKI GÜVENLİK KALKANI (TEHLİKELİ UYDURMA ÇÖZÜMLER KESİNLİKLE ENGELLENİR)
 // ---------------------------------------------------------------------------
 const FORBIDDEN_UNSAFE_WORKAROUNDS = [
  {
   id: 'upside_down_circular_saw',
   pattern: /ters\s*(çevir|cevir|bağla|bagla).*(daire|dairesel|testere)|uydurma\s*tezg[aâ]h\s*testere|el\s*testere.*alt[ıi]na\s*vidala/i,
   blockedLabel: 'El dairesel testereyi ters çevirip uydurma tezgâh testere yapma',
   message: 'Güvenlik kuralı: El dairesel testeresi asla ters çevrilip tezgâh testere gibi kullanılmaz. Büyük levhalar ebatlama merkezinde kestirilmelidir.'
  },
  {
   id: 'freehand_router_unclamped',
   pattern: /(mengenesiz|k[ıi]lavuzsuz|dayamas[ıi]z|sabitlemeden|serbest\s*elde).*(freze|kanal\s*a[çc])/i,
   blockedLabel: 'Mengenesiz / kılavuzsuz serbest elde dik freze kullanımı',
   message: 'Güvenlik kuralı: Dik freze işlemi mengene, kılavuz ve dayama olmadan serbest elde yapılmaz.'
  },
  {
   id: 'unclamped_saw_cutting',
   pattern: /(kucakta|dizde|sandalye\s*[üu]st[üu]nde|havada|sabitlemeden|tezg[aâ]hs[ıi]z).*(motorlu\s*testere|daire\s*testere|kesim\s*yap)/i,
   blockedLabel: 'Sabit tezgâh veya işkence olmadan dengesiz yüzeyde motorlu kesim',
   message: 'Güvenlik kuralı: Sabit çalışma yüzeyi ve işkence olmadan kucakta/sandalye üzerinde motorlu kesim yapılmaz.'
  },
  {
   id: 'angle_grinder_wood_blade',
   pattern: /(avu[çc]\s*ta[şs]lama|spiral).*(ah[şs]ap|testere\s*b[ıi][çc]a[ğg][ıi]|zincir\s*disk)/i,
   blockedLabel: 'Avuç taşlama (spiral) makinesine ahşap kesme diski takma',
   message: 'Güvenlik kuralı: Avuç taşlama makinesine ahşap testere diski kesinlikle takılmaz.'
  },
  {
   id: 'upside_down_planer',
   pattern: /(el\s*planya).*(ters\s*(çevir|cevir|bağla|bagla)|sabit\s*planya\s*gibi)/i,
   blockedLabel: 'El planyasını ters bağlayarak sabit yüzey planyası gibi kullanma',
   message: 'Güvenlik kuralı: El planyası ters bağlanmaz; 4 yüzü rendelenmiş (S4S) hazır kereste veya marangoz planya hizmeti tercih edilmelidir.'
  },
  {
   id: 'unguarded_table_saw',
   pattern: /(yarma\s*kamas[ıi]n[ıi]\s*s[öo]k|koruyucusuz\s*tezg[aâ]h\s*testere|b[ıi][çc]ak\s*koruyucusu\s*olmadan)/i,
   blockedLabel: 'Yarma kaması veya koruyucu olmadan tezgâh testere kullanımı',
   message: 'Güvenlik kuralı: Tezgâh testere yarma kaması ve koruyucu kapak olmadan çalıştırılmaz.'
  }
 ];

 const SAFE_MISSING_TOOL_GUIDANCE = {
  panel_ebatlama: {
   status: 'disarida_hazirlat',
   safeAlternative: 'Büyük levha kesimlerini keresteci veya yapı market panel ebatlama merkezinde net ölçülerle dışarıda kestirin.',
   blockedHackId: 'upside_down_circular_saw',
   defaultCostTry: 300
  },
  tezgah_testere: {
   status: 'disarida_hazirlat',
   safeAlternative: 'Uzun ve seri panel kesimlerini yapı market / keresteci ebatlama hizmetinde hazırlatın; küçük düzeltmelerde kılavuz çıtalı el testeresi kullanın.',
   blockedHackId: 'upside_down_circular_saw',
   defaultCostTry: 280
  },
  gonye_testere: {
   status: 'disarida_hazirlat',
   safeAlternative: '90°/45° tekrarlı boy kesimlerini kerestecide hazırlatın ya da parçayı sağlam işkenceyle sabitleyerek gönye kesim kutusu ve el testeresi kullanın.',
   blockedHackId: 'unclamped_saw_cutting',
   defaultCostTry: 150
  },
  cnc_router: {
   status: 'disarida_hazirlat',
   safeAlternative: 'CNC oyma/delik işlemlerini net ölçü veya çizim dosyasıyla yerel CNC atölyesinde dışarıda hazırlatın.',
   blockedHackId: 'freehand_router_unclamped',
   defaultCostTry: 650
  },
  kenar_bantlama: {
   status: 'disarida_hazirlat',
   safeAlternative: 'PVC kenar bantlama işlemini ebatlama merkezinde yaptırın veya ütülü melamin bant + güvenli kenar düzeltici kullanın.',
   blockedHackId: null,
   defaultCostTry: 200
  },
  dik_freze: {
   status: 'disarida_hazirlat',
   safeAlternative: 'Kanal ve profil açma işlemini marangoz/CNC atölyesinde yaptırın ya da tasarımı kanalsız kavela/çıtayla güvenli biçimde birleştirin.',
   blockedHackId: 'freehand_router_unclamped',
   defaultCostTry: 250
  },
  kalinlik_planya: {
   status: 'disarida_hazirlat',
   safeAlternative: '4 yüzü rendelenmiş (S4S) hazır kereste/lamine panel seçin veya kaba keresteyi marangoz atölyesinde planyalatın.',
   blockedHackId: 'upside_down_planer',
   defaultCostTry: 300
  },
  serit_testere: {
   status: 'disarida_hazirlat',
   safeAlternative: 'Kalın dilimleme ve kavisli kesimleri keresteci/marangoz atölyesinde dışarıda hazırlatın.',
   blockedHackId: 'angle_grinder_wood_blade',
   defaultCostTry: 260
  },
  calisma_tezgahi: {
   status: 'uzman_destegi',
   safeAlternative: 'Önce ilk çalışma tezgâhını tamamlayıp onaylayın ya da kesim/işleme adımlarını atölye/ebatlama desteğiyle güvenli ortamda yaptırın.',
   blockedHackId: 'unclamped_saw_cutting',
   defaultCostTry: 200
  },
  mengene: {
   status: 'uzman_destegi',
   safeAlternative: 'Yapıştırma ve sıkma için uygun boyda işkence/mengene seti edinin veya marangoz atölyesi desteğiyle sıkma yapın.',
   blockedHackId: 'unclamped_saw_cutting',
   defaultCostTry: 0
  },
  matkap: {
   status: 'disarida_hazirlat',
   safeAlternative: 'Delik ve kavela hazırlığını marangoz atölyesinde yaptırın veya dik delme kılavuzlu matkap temin edip ilerleyin.',
   blockedHackId: null,
   defaultCostTry: 180
  }
 };

 // ---------------------------------------------------------------------------
 // 4. DOĞRULANMIŞ vs ÖRNEK DONANIM KARTLARI (KESİN AYIRIM!)
 // ---------------------------------------------------------------------------
 const HARDWARE_CARDS = [
  // verified: true — açık standart / üretici referans metaverili kartlar
  {
   id: 'hw-ver-din68150-kavela',
   name: 'Ahşap Yivli Kavela (Ø8×40 mm / Ø10×50 mm)',
   category: 'baglanti',
   verified: true,
   cardKind: 'dogrulanmis',
   isFactoryCatalog: false,
   badgeText: 'Doğrulanmış Standart Kartı',
   sourceMeta: {
    type: 'standart',
    standardOrBrand: 'DIN 68150',
    documentRef: 'DIN 68150 Ahşap Kavela Boyut ve Tolerans Standardı',
    verifiedScope: 'Standart çap (Ø8 / Ø10 mm), pahlı uç ve tutkal kanallı gövde toleransları',
    verifiedAt: '2026-01-01'
   },
   specs: {
    diametersMm: [6, 8, 10, 12],
    standardLengthsMm: [30, 40, 50],
    holeClearanceDepthMm: 2,
    woodSpecies: 'Kayın (Fagus sylvatica)'
   },
   catalogDisclaimer: null
  },
  {
   id: 'hw-ver-iso898-din933-m8',
   name: 'M8 Altıköşe Başlı Gövde Cıvatası ve Pul (Tezgâh İskeleti)',
   category: 'baglanti',
   verified: true,
   cardKind: 'dogrulanmis',
   isFactoryCatalog: false,
   badgeText: 'Doğrulanmış Standart Kartı',
   sourceMeta: {
    type: 'standart',
    standardOrBrand: 'ISO 4017 / DIN 933 & ISO 898-1',
    documentRef: 'DIN 933 Tam Diş Metrik Cıvata ve DIN 125 Pul Standardı',
    verifiedScope: 'Metrik M8 diş adımı (1,25 mm), 13 mm anahtar ağzı, 8,4–9,0 mm geçiş deliği',
    verifiedAt: '2026-01-01'
   },
   specs: {
    thread: 'M8 × 1,25',
    wrenchSizeMm: 13,
    clearanceHoleMm: 9,
    recommendedWasher: 'DIN 125 / DIN 9021 geniş pul'
   },
   catalogDisclaimer: null
  },
  {
   id: 'hw-ver-system32',
   name: 'System 32 Delik ve Raf Pimi Eksen Standardı',
   category: 'sabitleme',
   verified: true,
   cardKind: 'dogrulanmis',
   isFactoryCatalog: false,
   badgeText: 'Doğrulanmış Standart Kartı',
   sourceMeta: {
    type: 'standart',
    standardOrBrand: 'System 32 (Endüstri Standardı)',
    documentRef: '32 mm Mobilya Delik Eksen Sistemi Teknik Referansı',
    verifiedScope: '32 mm dikey eksen adımı, 37 mm ön kenar mesafesi, Ø5 mm raf pimi deliği',
    verifiedAt: '2026-01-01'
   },
   specs: {
    pitchMm: 32,
    frontSetbackMm: 37,
    shelfPinHoleDiameterMm: 5,
    typicalPinHoleDepthMm: 10
   },
   catalogDisclaimer: null
  },

  // verified: false, cardKind: 'ornek' — eğitim amaçlı örnek kartlar (ASLA fabrika kataloğu diye sunulmaz!)
  {
   id: 'hw-orn-teleskopik-ray',
   name: 'Örnek Teleskopik Çekmece Rayı (12,5 mm Boşluk Temsili)',
   category: 'ray',
   verified: false,
   cardKind: 'ornek',
   isFactoryCatalog: false,
   badgeText: 'Eğitim Örneği — Doğrulanmamış',
   sourceMeta: {
    type: 'egitim_ornegi',
    standardOrBrand: 'Eğitim Örneği (Üretici Kataloğu Değildir)',
    documentRef: null,
    verifiedScope: null,
    verifiedAt: null
   },
   specs: {
    exampleSideClearanceMm: 12.5,
    note: 'Gerçek ray kalınlığı markaya ve modele göre 12,5 / 12,7 / 13 mm veya gizli rayda farklı olabilir.'
   },
   catalogDisclaimer: 'Bu kart yalnızca eğitim amaçlı örnektir; doğrulanmış fabrika kataloğu yerine geçmez. Kesim öncesi satın alınan rayın üretici teknik föyü ölçülmelidir.'
  },
  {
   id: 'hw-orn-tas-mentese-35',
   name: 'Örnek 35 mm Tas Menteşe (Eğitim Temsili)',
   category: 'mentese',
   verified: false,
   cardKind: 'ornek',
   isFactoryCatalog: false,
   badgeText: 'Eğitim Örneği — Doğrulanmamış',
   sourceMeta: {
    type: 'egitim_ornegi',
    standardOrBrand: 'Eğitim Örneği (Üretici Kataloğu Değildir)',
    documentRef: null,
    verifiedScope: null,
    verifiedAt: null
   },
   specs: {
    exampleCupDiameterMm: 35,
    exampleCupDepthMm: 12,
    note: 'K mesafesi, binme payı ve taban yüksekliği üretici serisine göre değişir.'
   },
   catalogDisclaimer: 'Eğitim amaçlı örnektir; doğrulanmış fabrika kataloğu değildir. Menteşe deliği açmadan önce marka/seri teknik tablosu doğrulanmalıdır.'
  },
  {
   id: 'hw-orn-duvar-konsol',
   name: 'Örnek Duvar L-Konsol ve Dübel Seti (Eğitim Temsili)',
   category: 'sabitleme',
   verified: false,
   cardKind: 'ornek',
   isFactoryCatalog: false,
   badgeText: 'Eğitim Örneği — Doğrulanmamış',
   sourceMeta: {
    type: 'egitim_ornegi',
    standardOrBrand: 'Eğitim Örneği (Üretici Kataloğu Değildir)',
    documentRef: null,
    verifiedScope: null,
    verifiedAt: null
   },
   specs: {
    exampleScrewDiameterMm: 6,
    note: 'Taşıma kapasitesi duvar tipine (beton, delikli tuğla, alçıpan) ve dübel üretici onayına bağlıdır.'
   },
   catalogDisclaimer: 'Eğitim örneğidir; yük taşıma garantisi veya üretici kataloğu yerine geçmez. Duvar yapısına uygun sertifikalı dübel seçilmelidir.'
  },
  {
   id: 'hw-orn-minifiks',
   name: 'Örnek Eksantrik / Minifiks Bağlantı (Eğitim Temsili)',
   category: 'baglanti',
   verified: false,
   cardKind: 'ornek',
   isFactoryCatalog: false,
   badgeText: 'Eğitim Örneği — Doğrulanmamış',
   sourceMeta: {
    type: 'egitim_ornegi',
    standardOrBrand: 'Eğitim Örneği (Üretici Kataloğu Değildir)',
    documentRef: null,
    verifiedScope: null,
    verifiedAt: null
   },
   specs: {
    exampleCamDiameterMm: 15,
    exampleBoltLengthMm: 34,
    note: 'Gövde kalınlığına göre mil boyu ve eksen derinliği üreticiye göre farklılık gösterir.'
   },
   catalogDisclaimer: 'Eğitim amaçlı örnektir; fabrika kataloğu yerine geçmez. Delme şablonu üretici teknik çizimine göre doğrulanmalıdır.'
  }
 ];

 // ---------------------------------------------------------------------------
 // 5. YARDIMCI FONKSİYONLAR
 // ---------------------------------------------------------------------------
 function deepClone(obj){
  return JSON.parse(JSON.stringify(obj));
 }

 function nowIso(){
  return new Date().toISOString();
 }

 function parseOptionalMm(val){
  if(val === null || val === undefined || val === '') return null;
  const n = Number(String(val).trim().replace(',', '.'));
  return Number.isFinite(n) && n > 0 ? Math.round(n) : null;
 }

 function escapeHtml(raw){
  return String(raw === null || raw === undefined ? '' : raw)
   .replace(/&/g, '&amp;')
   .replace(/</g, '&lt;')
   .replace(/>/g, '&gt;')
   .replace(/"/g, '&quot;')
   .replace(/'/g, '&#39;');
 }

 function normalizeToolList(list){
  const out = [];
  const seen = new Set();
  (Array.isArray(list) ? list : []).forEach(raw => {
   if(!raw) return;
   const key = String(raw).trim();
   const expanded = TOOL_ALIASES[key] || [key];
   expanded.forEach(id => {
    if(id && !seen.has(id)){
     seen.add(id);
     out.push(id);
    }
   });
  });
  return out;
 }

 function normalizeSpace(spaceMm){
  const s = spaceMm && typeof spaceMm === 'object' ? spaceMm : {};
  return {
   width: parseOptionalMm(s.width),
   depth: parseOptionalMm(s.depth),
   ceiling: parseOptionalMm(s.ceiling)
  };
 }

 function normalizeMaterial(item, idx){
  if(typeof item === 'string'){
   return {
    id: 'mat-' + (idx + 1),
    name: item.trim(),
    material: item.trim(),
    thicknessMm: null,
    lengthMm: null,
    widthMm: null,
    quantity: 1,
    note: ''
   };
  }
  const m = item && typeof item === 'object' ? item : {};
  return {
   id: m.id || ('mat-' + (idx + 1)),
   name: String(m.name || m.material || 'Malzeme'),
   material: String(m.material || m.name || 'belirsiz'),
   thicknessMm: parseOptionalMm(m.thicknessMm),
   lengthMm: parseOptionalMm(m.lengthMm),
   widthMm: parseOptionalMm(m.widthMm),
   quantity: Math.max(1, Math.round(Number(m.quantity) || 1)),
   note: String(m.note || '')
  };
 }

 function normalizeWorkbenchEntry(wb){
  if(!wb || typeof wb !== 'object') return null;
  const confirmed = wb.builtConfirmed === true && wb.userConfirmed === true && Boolean(wb.confirmedAt);
  const d = wb.dims && typeof wb.dims === 'object' ? wb.dims : {};
  return {
   id: String(wb.id || 'wb-1'),
   projectId: wb.projectId || null,
   title: String(wb.title || 'Çalışma Tezgâhı'),
   dims: {
    length: parseOptionalMm(d.length),
    width: parseOptionalMm(d.width),
    height: parseOptionalMm(d.height)
   },
   confirmedAt: wb.confirmedAt || null,
   userConfirmed: wb.userConfirmed === true,
   builtConfirmed: confirmed,
   confirmationLabel: confirmed ? (wb.confirmationLabel || CONFIRMATION_PHRASE) : null,
   preset: !!wb.preset
  };
 }

 // ---------------------------------------------------------------------------
 // 6. İSTEĞE BAĞLI KİŞİSEL ATÖLYE PROFİLİ & ESKİ EKİPMAN SALT-OKUNUR OKUYUCU
 // ---------------------------------------------------------------------------
 function readLegacyEkipman(){
  const eq = window.TALAS && window.TALAS.ekipman;
  if(!eq || typeof eq.getOwnedList !== 'function'){
   return {
    available: false,
    preset: null,
    ownedLegacy: [],
    mappedHandTools: [],
    mappedMachines: [],
    summary: null
   };
  }
  const ownedLegacy = eq.getOwnedList().slice();
  const normalized = normalizeToolList(ownedLegacy);
  const mappedHandTools = [];
  const mappedMachines = [];
  normalized.forEach(id => {
   const meta = TOOL_BY_ID[id];
   if(meta && meta.kind === 'machine') mappedMachines.push(id);
   else mappedHandTools.push(id);
  });
  return {
   available: true,
   preset: typeof eq.getPreset === 'function' ? eq.getPreset() : null,
   ownedLegacy,
   mappedHandTools,
   mappedMachines,
   summary: typeof eq.getProfileSummary === 'function' ? eq.getProfileSummary() : null
  };
 }

 function createWorkshopProfile(presetOrCfg){
  let base;
  let overrides = {};
  if(typeof presetOrCfg === 'string'){
   base = PRESET_DEFS[presetOrCfg] || PRESET_DEFS.ev_cnc_yok;
  }else if(presetOrCfg && typeof presetOrCfg === 'object'){
   const pid = presetOrCfg.profileId && PRESET_DEFS[presetOrCfg.profileId]
    ? presetOrCfg.profileId
    : null;
   base = pid ? PRESET_DEFS[pid] : PRESET_DEFS.bos_atolye;
   overrides = presetOrCfg;
  }else{
   base = PRESET_DEFS.ev_cnc_yok;
  }

  const merged = deepClone(base);
  if(overrides.profileId) merged.profileId = String(overrides.profileId);
  if(overrides.name) merged.name = String(overrides.name);
  if(overrides.desc !== undefined) merged.desc = String(overrides.desc);
  if(overrides.spaceMm) merged.spaceMm = normalizeSpace(overrides.spaceMm);
  if(Array.isArray(overrides.materialsOnHand)) merged.materialsOnHand = overrides.materialsOnHand.map(normalizeMaterial);
  if(Array.isArray(overrides.handTools)) merged.handTools = normalizeToolList(overrides.handTools);
  if(Array.isArray(overrides.machines)) merged.machines = normalizeToolList(overrides.machines);
  if(EXPERIENCE_LEVELS.includes(overrides.experienceLevel)) merged.experienceLevel = overrides.experienceLevel;
  if(Array.isArray(overrides.builtWorkbenches)){
   merged.builtWorkbenches = overrides.builtWorkbenches.map(normalizeWorkbenchEntry).filter(Boolean);
  }

  return {
   schemaVersion: SCHEMA_VERSION,
   optional: true,
   profileId: merged.profileId,
   name: merged.name,
   desc: merged.desc || '',
   spaceMm: normalizeSpace(merged.spaceMm),
   materialsOnHand: Array.isArray(merged.materialsOnHand) ? merged.materialsOnHand.map(normalizeMaterial) : [],
   handTools: normalizeToolList(merged.handTools),
   machines: normalizeToolList(merged.machines),
   experienceLevel: EXPERIENCE_LEVELS.includes(merged.experienceLevel) ? merged.experienceLevel : 'baslangic',
   builtWorkbenches: Array.isArray(merged.builtWorkbenches) ? merged.builtWorkbenches.map(normalizeWorkbenchEntry).filter(Boolean) : [],
   legacyEkipmanReadOnly: readLegacyEkipman(),
   updatedAt: overrides.updatedAt || nowIso()
  };
 }

 function getPreset(presetId){
  if(!PRESET_DEFS[presetId]) return null;
  return createWorkshopProfile(presetId);
 }

 function listPresets(){
  return Object.keys(PRESET_DEFS).map(id => {
   const p = PRESET_DEFS[id];
   return {
    profileId: p.profileId,
    name: p.name,
    desc: p.desc,
    experienceLevel: p.experienceLevel,
    handToolsCount: p.handTools.length,
    machinesCount: p.machines.length,
    hasWorkbench: p.builtWorkbenches.length > 0
   };
  });
 }

 // Mevcut window.TALAS.ekipman durumunu degistirmeden yeni atolye profili olusturur
 function createProfileFromLegacyEkipman(opts){
  const legacy = readLegacyEkipman();
  const o = opts || {};
  if(!legacy.available){
   return createWorkshopProfile(o.fallbackPreset || 'ev_cnc_yok');
  }
  const hasFull = legacy.mappedMachines.includes('tezgah_testere') && legacy.mappedMachines.includes('kalinlik_planya');
  return createWorkshopProfile({
   profileId: o.profileId || ('legacy_' + (legacy.preset || 'ozel')),
   name: 'Mevcut Ekipmandan Aktarılan Profil (' + (legacy.summary || legacy.preset || 'özel') + ')',
   desc: 'window.TALAS.ekipman verisi bozulmadan salt-okunur okundu.',
   spaceMm: o.spaceMm || { width: null, depth: null, ceiling: null },
   materialsOnHand: o.materialsOnHand || [],
   handTools: legacy.mappedHandTools,
   machines: legacy.mappedMachines,
   experienceLevel: o.experienceLevel || (hasFull ? 'ileri' : (legacy.mappedMachines.length > 0 ? 'orta' : 'baslangic')),
   builtWorkbenches: [] // Eski ekipman kaydında onaylı tezgâh kaydı yoktur; uydurulmaz!
  });
 }

 // İzole localStorage deposu ("talas.final.atolye.1")
 let activeProfile = null;

 function loadProfile(){
  try{
   const raw = localStorage.getItem(STORE_KEY);
   if(raw){
    const parsed = JSON.parse(raw);
    if(parsed && typeof parsed === 'object'){
     activeProfile = createWorkshopProfile(parsed);
     return deepClone(activeProfile);
    }
   }
  }catch(_){}
  activeProfile = createWorkshopProfile('ev_cnc_yok');
  return deepClone(activeProfile);
 }

 function saveProfile(profileState){
  const normalized = createWorkshopProfile(profileState || activeProfile || 'ev_cnc_yok');
  normalized.updatedAt = nowIso();
  activeProfile = normalized;
  try{
   localStorage.setItem(STORE_KEY, JSON.stringify(normalized));
   return { ok: true, profile: deepClone(normalized) };
  }catch(err){
   return { ok: false, error: err && err.message ? err.message : 'Depolama hatası', profile: deepClone(normalized) };
  }
 }

 function getProfile(){
  if(!activeProfile) return loadProfile();
  return deepClone(activeProfile);
 }

 function setPreset(presetId){
  const preset = getPreset(presetId);
  if(!preset) return { ok: false, error: 'Bilinmeyen atölye profili: ' + presetId };
  return saveProfile(preset);
 }

 function resetProfile(){
  activeProfile = null;
  try{ localStorage.removeItem(STORE_KEY); }catch(_){}
  return createWorkshopProfile('bos_atolye');
 }

 // ---------------------------------------------------------------------------
 // 7. KRİTİK "ATÖLYEMİ KURUYORUM" TEZGÂH YAŞAM DÖNGÜSÜ KURALI
 // ---------------------------------------------------------------------------
 function getConfirmedWorkbenches(workshopState){
  if(!workshopState || !Array.isArray(workshopState.builtWorkbenches)) return [];
  return workshopState.builtWorkbenches.filter(wb =>
   wb &&
   typeof wb === 'object' &&
   wb.builtConfirmed === true &&
   wb.userConfirmed === true &&
   Boolean(wb.confirmedAt)
  );
 }

 // KURAL:
 // 1) Henüz gerçek hayatta tamamlandığı onaylanmamış (builtConfirmed !== true) hiçbir tezgâh
 //    ASLA mevcut atölye kaynağı sayılmaz!
 // 2) İlk çalışma tezgâhının kendi yapım aşamasında (project.meta.role === 'ilk_tezgah'),
 //    o tezgâh KENDİ YAPIMI için ASLA hazır kaynak sayılmaz!
 function isWorkbenchAvailableForProject(workshopState, project){
  const confirmed = getConfirmedWorkbenches(workshopState);
  if(confirmed.length === 0) return false;

  const meta = (project && project.meta) || {};
  const projWbId = meta.workbenchId || null;
  const projId = (project && project.id) || null;

  // Projenin kendisinin ürettiği tezgâh kendi yapımında ASLA hazır kaynak sayılamaz
  const eligible = confirmed.filter(wb => {
   if(projWbId && wb.id === projWbId) return false;
   if(projId && wb.projectId && wb.projectId === projId) return false;
   return true;
  });

  if(meta.role === 'ilk_tezgah'){
   // İlk tezgâh projesinde yalnızca bu projeden bağımsız, önceden onaylı başka bir tezgâh varsa true olabilir
   return eligible.length > 0;
  }

  return eligible.length > 0;
 }

 // YALNIZCA kullanıcı açıkça "Tezgâh gerçek hayatta tamamlandı" (userConfirmed === true)
 // onayı verdiğinde tezgâhı builtWorkbenches[] envanterine ve 'calisma_tezgahi' kaynağına ekler!
 function confirmWorkbenchBuilt(workshopState, workbenchProject, opts){
  const o = opts && typeof opts === 'object' ? opts : {};
  if(!workshopState || typeof workshopState !== 'object'){
   return { ok: false, confirmed: false, error: 'Geçersiz atölye durumu.' };
  }
  if(!workbenchProject || typeof workbenchProject !== 'object'){
   return { ok: false, confirmed: false, error: 'Geçersiz tezgâh projesi.' };
  }
  if(o.userConfirmed !== true){
   return {
    ok: false,
    confirmed: false,
    error: 'Kullanıcı açıkça "' + CONFIRMATION_PHRASE + '" (userConfirmed: true) onayı vermeden tezgâh atölye envanterine eklenmez.',
    workshopState
   };
  }

  const meta = workbenchProject.meta || {};
  const wbId = meta.workbenchId || workbenchProject.id || ('wb-' + Date.now().toString(36));
  const m = workbenchProject.measurements || {};
  const dims = {
   length: m.dis_en ? parseOptionalMm(m.dis_en.valueMm) : null,
   width: m.derinlik ? parseOptionalMm(m.derinlik.valueMm) : null,
   height: m.dis_boy ? parseOptionalMm(m.dis_boy.valueMm) : null
  };
  const confirmedAt = o.confirmedAt || nowIso();

  const entry = {
   id: String(wbId),
   projectId: workbenchProject.id || null,
   title: workbenchProject.title || 'İlk Çalışma Tezgâhım',
   dims,
   confirmedAt,
   userConfirmed: true,
   builtConfirmed: true,
   confirmationLabel: CONFIRMATION_PHRASE
  };

  workshopState.builtWorkbenches = Array.isArray(workshopState.builtWorkbenches) ? workshopState.builtWorkbenches : [];
  const existingIdx = workshopState.builtWorkbenches.findIndex(w => w && w.id === entry.id);
  if(existingIdx >= 0) workshopState.builtWorkbenches[existingIdx] = entry;
  else workshopState.builtWorkbenches.push(entry);

  workshopState.handTools = normalizeToolList(workshopState.handTools || []);
  if(!workshopState.handTools.includes('calisma_tezgahi')){
   workshopState.handTools.push('calisma_tezgahi');
  }
  workshopState.updatedAt = confirmedAt;

  workbenchProject.meta = Object.assign({}, meta, {
   workbenchId: entry.id,
   builtConfirmed: true,
   confirmedAt
  });

  if(o.persist === true){
   saveProfile(workshopState);
  }

  return {
   ok: true,
   confirmed: true,
   workbench: deepClone(entry),
   workshopState
  };
 }

 // ---------------------------------------------------------------------------
 // 8. GÜVENLİK KALKANI VE ALTERNATİF YARDIMCILARI
 // ---------------------------------------------------------------------------
 function checkSafetyGuard(text){
  const s = String(text === null || text === undefined ? '' : text);
  const violations = [];
  FORBIDDEN_UNSAFE_WORKAROUNDS.forEach(rule => {
   if(rule.pattern.test(s)){
    violations.push({ id: rule.id, blockedLabel: rule.blockedLabel, message: rule.message });
   }
  });
  return { safe: violations.length === 0, violations };
 }

 function getSafeAlternativeForMissingTool(toolId){
  const key = (TOOL_ALIASES[toolId] && TOOL_ALIASES[toolId][0]) || toolId;
  const g = SAFE_MISSING_TOOL_GUIDANCE[key];
  if(g){
   const blocked = g.blockedHackId
    ? FORBIDDEN_UNSAFE_WORKAROUNDS.find(r => r.id === g.blockedHackId)
    : null;
   return {
    toolId: key,
    recommendedStatus: g.status,
    safeAlternative: g.safeAlternative,
    defaultCostTry: g.defaultCostTry,
    blockedUnsafePractice: blocked ? { id: blocked.id, label: blocked.blockedLabel, message: blocked.message } : null
   };
  }
  return {
   toolId: key,
   recommendedStatus: 'uzman_destegi',
   safeAlternative: 'Eksik ekipman için güvenli el aleti temin edin veya marangoz atölyesi desteği alın.',
   defaultCostTry: 0,
   blockedUnsafePractice: null
  };
 }

 // ---------------------------------------------------------------------------
 // 9. İŞLEM BAZLI ÜRETİM ROTASI DEĞERLENDİRİCİSİ (evaluateProductionRoute)
 // ---------------------------------------------------------------------------
 function resolveAvailableResources(workshopState, workbenchReady){
  const raw = []
   .concat(Array.isArray(workshopState && workshopState.handTools) ? workshopState.handTools : [])
   .concat(Array.isArray(workshopState && workshopState.machines) ? workshopState.machines : []);
  const set = new Set(normalizeToolList(raw));

  // KRİTİK: Onaylı tezgâh bu proje için hazır değilse 'calisma_tezgahi' ASLA aktif olamaz!
  if(workbenchReady){
   set.add('calisma_tezgahi');
  }else{
   set.delete('calisma_tezgahi');
  }
  return set;
 }

 function isToolSatisfied(reqTool, availSet, workbenchReady){
  if(reqTool === 'calisma_tezgahi') return workbenchReady === true && availSet.has('calisma_tezgahi');
  if(availSet.has(reqTool)) return true;
  const eqList = SAFE_TOOL_EQUIVALENCES[reqTool];
  if(Array.isArray(eqList)){
   return eqList.some(alt => availSet.has(alt));
  }
  return false;
 }

 function computeTimeFactor(workshopState, availSet, workbenchReady){
  let base;
  if(availSet.has('tezgah_testere') && availSet.has('kalinlik_planya') && availSet.has('gonye_testere')){
   base = 1.0;
  }else if(availSet.has('tezgah_testere') || availSet.has('panel_ebatlama') || availSet.has('daire_testere')){
   base = 1.2;
  }else if(availSet.has('el_testere')){
   base = 1.4;
  }else{
   base = 1.55;
  }

  const wbPenalty = workbenchReady ? 0 : 0.15;
  const exp = (workshopState && workshopState.experienceLevel) || 'baslangic';
  const expAdj = exp === 'ileri' ? 0 : (exp === 'orta' ? 0.05 : 0.10);

  return Number((base + wbPenalty + expAdj).toFixed(2));
 }

 function checkWorkshopSpace(workshopState, project){
  const sp = workshopState && workshopState.spaceMm ? normalizeSpace(workshopState.spaceMm) : { width: null, depth: null, ceiling: null };
  const m = (project && project.measurements) || {};
  const projW = m.dis_en && Number.isFinite(m.dis_en.valueMm) ? m.dis_en.valueMm : null;
  const projD = m.derinlik && Number.isFinite(m.derinlik.valueMm) ? m.derinlik.valueMm : null;
  const projH = m.dis_boy && Number.isFinite(m.dis_boy.valueMm) ? m.dis_boy.valueMm : null;

  if(sp.width === null || sp.depth === null || projW === null || projD === null){
   return { checked: false, fits: null, clearanceWidthMm: null, clearanceDepthMm: null, warning: null };
  }
  const cw = sp.width - projW;
  const cd = sp.depth - projD;
  const ch = sp.ceiling !== null && projH !== null ? (sp.ceiling - projH) : null;
  const fits = cw >= 300 && cd >= 300 && (ch === null || ch >= 200);
  let warning = null;
  if(cw < 0 || cd < 0){
   warning = 'Ürün ölçüleri tanımlı atölye alanına (' + sp.width + '×' + sp.depth + ' mm) sığmıyor.';
  }else if(cw < 300 || cd < 300){
   warning = 'Atölye içi güvenli çalışma ve yürüme payı dar (' + Math.min(cw, cd) + ' mm < 300 mm).';
  }else if(ch !== null && ch < 200){
   warning = 'Atölye tavan yüksekliği (' + sp.ceiling + ' mm) ürün yüksekliği için dar.';
  }
  return { checked: true, fits, clearanceWidthMm: cw, clearanceDepthMm: cd, clearanceCeilingMm: ch, warning };
 }

 function estimateOutsourcedCost(op, missingTools, project){
  if(op && typeof op.outsourcedCostTry === 'number' && Number.isFinite(op.outsourcedCostTry) && op.outsourcedCostTry > 0){
   return Math.round(op.outsourcedCostTry);
  }
  let cost = 0;
  missingTools.forEach(t => {
   const g = getSafeAlternativeForMissingTool(t);
   if(g.defaultCostTry > cost) cost = g.defaultCostTry;
  });
  if(cost === 0 && op && op.category === 'kesim'){
   const partPieces = (project && Array.isArray(project.parts))
    ? project.parts.reduce((acc, p) => acc + (Number(p.quantity) || 1), 0)
    : 4;
   cost = 150 + Math.min(250, partPieces * 15);
  }
  return cost > 0 ? Math.round(cost) : 180;
 }

 function collectMissingInfo(op, project){
  const missing = [];
  const meta = (project && project.meta) || {};
  const meas = (project && project.measurements) || {};
  const parts = (project && Array.isArray(project.parts)) ? project.parts : [];
  const cat = (op && op.category) || 'genel';

  if(op && (op.missingInfo === true || op.specsVerified === false)){
   missing.push('İşlem için gerekli teknik ölçü veya donanım föyü doğrulanmadı.');
  }

  if(meta.unscaledPhoto === true && ['kesim', 'delme', 'kanal', 'cnc', 'montaj', 'ebatlama'].includes(cat)){
   missing.push('Ölçeksiz fotoğraf: mutlak mm ölçüleri doğrulanmadan kesin işlem planlanamaz.');
  }

  if(['kesim', 'cnc', 'kanal', 'ebatlama'].includes(cat) && parts.length > 0){
   const badParts = parts.filter(p => {
    const s = p && p.netSizeMm ? p.netSizeMm : {};
    return s.length === null || s.length === undefined || s.width === null || s.width === undefined || s.thickness === null || s.thickness === undefined;
   });
   if(badParts.length > 0){
    missing.push('Eksik net parça ölçüleri mevcut (' + badParts.map(p => p.id || p.name).join(', ') + ').');
   }
  }

  if(cat === 'delme' && meas.delik_derinligi && (meas.delik_derinligi.valueMm === null || meas.delik_derinligi.source === 'bilinmiyor')){
   missing.push('Kör delik derinliği bilinmiyor; delme öncesi doğrulanmalıdır.');
  }

  if(cat === 'kanal' && meas.kanal_derinligi && (meas.kanal_derinligi.valueMm === null || meas.kanal_derinligi.source === 'bilinmiyor')){
   missing.push('Kanal derinliği bilinmiyor; frezeleme öncesi doğrulanmalıdır.');
  }

  if(op && Array.isArray(op.requiredMeasurements)){
   op.requiredMeasurements.forEach(mId => {
    const mObj = meas[mId];
    if(!mObj || mObj.valueMm === null || mObj.valueMm === undefined || mObj.source === 'bilinmiyor'){
     missing.push('Gerekli ölçü eksik/bilinmiyor: ' + mId);
    }
   });
  }

  if(op && Array.isArray(op.requiredHardwareIds)){
   op.requiredHardwareIds.forEach(hwId => {
    const card = HARDWARE_CARDS.find(c => c.id === hwId);
    if(!card || (card.verified !== true && op.hardwareVerified !== true)){
     missing.push('Donanım teknik kataloğu doğrulanmadı: ' + (card ? card.name : hwId));
    }
   });
  }

  return missing;
 }

 function evaluateProductionRoute(project, workshopState){
  const ws = workshopState ? createWorkshopProfile(workshopState) : getProfile();
  const proj = project || { id: 'serbest', title: 'Proje', operations: [], parts: [], measurements: {}, meta: {} };
  const workbenchReady = isWorkbenchAvailableForProject(ws, proj);
  const availSet = resolveAvailableResources(ws, workbenchReady);
  const estimatedTimeFactor = computeTimeFactor(ws, availSet, workbenchReady);
  const spaceCheck = checkWorkshopSpace(ws, proj);

  const safetyWarnings = [];
  const seenWarningCodes = new Set();

  function addSafetyWarning(code, severity, operationId, text, blockedUnsafePracticeId){
   const key = code + '::' + (operationId || 'global');
   if(seenWarningCodes.has(key)) return;
   seenWarningCodes.add(key);
   safetyWarnings.push({
    code,
    severity: severity || 'uyari',
    operationId: operationId || null,
    text,
    blockedUnsafePracticeId: blockedUnsafePracticeId || null
   });
  }

  if(spaceCheck.checked && !spaceCheck.fits && spaceCheck.warning){
   addSafetyWarning('atolye_alan_uyarisi', 'uyari', null, spaceCheck.warning, null);
  }

  if(proj.meta && proj.meta.role === 'ilk_tezgah' && !workbenchReady){
   addSafetyWarning(
    'ilk_tezgah_kendi_kaynagi_degil',
    'bilgi',
    null,
    'İlk çalışma tezgâhı gerçek hayatta tamamlanıp onaylanmadan kendi yapımında hazır kaynak sayılmaz.',
    null
   );
  }

  if(proj.meta && proj.meta.unscaledPhoto === true){
   addSafetyWarning(
    'olceksiz_fotograf_kilidi',
    'kritik',
    null,
    'Ölçeksiz fotoğraftan kesin üretim rotası ve kesim listesi üretilmez; önce gerçek mm ölçüleri doğrulanmalıdır.',
    null
   );
  }

  const hasMdfMaterial = Array.isArray(proj.parts) && proj.parts.some(p => /mdf/i.test(String(p.material || '')));

  const rawOps = Array.isArray(proj.operations) ? proj.operations : [];
  let doableCount = 0;
  let outsourcedCount = 0;
  let infoNeededCount = 0;
  let specialistCount = 0;
  let totalOutsourcedCostTry = 0;

  const evaluatedOps = rawOps.map(op => {
   const opId = op.id || 'op';
   const title = op.title || 'İşlem';
   const category = op.category || 'genel';
   const required = normalizeToolList([]
    .concat(Array.isArray(op.requiredTools) ? op.requiredTools : [])
    .concat(Array.isArray(op.machineIds) ? op.machineIds : []));

   const satisfiedTools = [];
   const missingTools = [];
   required.forEach(t => {
    if(isToolSatisfied(t, availSet, workbenchReady)) satisfiedTools.push(t);
    else missingTools.push(t);
   });

   const baseShopMin = (Number(op.setupMin) || 0) + (Number(op.activeMin) || 0);
   const safetyNotes = [];

   // 1) Eksik doğrulanmış bilgi kontrolü -> ek_bilgi_gerekli
   const missingInfo = collectMissingInfo(op, proj);
   if(missingInfo.length > 0){
    infoNeededCount++;
    return {
     operationId: opId,
     title,
     category,
     status: 'ek_bilgi_gerekli',
     reason: missingInfo.join(' '),
     safeAlternative: 'Eksik ölçü veya donanım teknik föyünü doğrulayıp onayladıktan sonra bu işlemi yeniden değerlendirin.',
     missingTools,
     satisfiedTools,
     missingInfo,
     outsourcedCostTry: 0,
     timeImpactMin: 0,
     estimatedShopMin: 0,
     safetyNotes
    };
   }

   // 2) Doğrudan uzman desteği gerektiren yapısal/yüksek riskli işler -> uzman_destegi
   if(op.requiresSpecialist === true || op.structuralLoad === true || ['yapisal_yuk', 'statik', 'elektrik'].includes(category)){
    specialistCount++;
    const msg = 'Yapısal yük, elektrik veya yüksek riskli montaj işlemi için yetkili uzman/usta desteği gereklidir.';
    addSafetyWarning('uzman_destegi_gerekli', 'kritik', opId, msg, null);
    safetyNotes.push(msg);
    return {
     operationId: opId,
     title,
     category,
     status: 'uzman_destegi',
     reason: msg,
     safeAlternative: 'Yerinde yük ve güvenlik kontrolü için yetkili marangoz/teknik uzman desteği alın.',
     missingTools,
     satisfiedTools,
     missingInfo: [],
     outsourcedCostTry: 0,
     timeImpactMin: 0,
     estimatedShopMin: 0,
     safetyNotes
    };
   }

   // 3) Tüm gerekli ekipmanlar mevcut -> yapilabilir
   if(missingTools.length === 0){
    doableCount++;
    if(category === 'kesim' && hasMdfMaterial && !availSet.has('toz_emisi')){
     const mdfWarn = 'MDF kesiminde atölye toz emişi yok: FFP2/FFP3 toz maskesi ve açık/iyi havalandırılan çalışma alanı zorunludur.';
     safetyNotes.push(mdfWarn);
     addSafetyWarning('mdf_toz_emisi_eksik', 'uyari', opId, mdfWarn, null);
    }
    if(category === 'delme' && !availSet.has('delme_kilavuzu')){
     safetyNotes.push('Dik delme kılavuzu yok: matkap ucuna derinlik bandı sarıp marangoz gönyesiyle ekseni kontrol edin.');
    }
    if(category === 'kesim' && availSet.has('tezgah_testere')){
     safetyNotes.push('Tezgâh testerede yarma kaması, bıçak koruyucusu ve itme çubuğu ile çalışın.');
    }
    const estShop = Math.round(baseShopMin * estimatedTimeFactor);
    return {
     operationId: opId,
     title,
     category,
     status: 'yapilabilir',
     reason: 'Gerekli ekipmanlar atölyenizde mevcut (' + (satisfiedTools.length ? satisfiedTools.join(', ') : 'temel kurulum') + ').',
     safeAlternative: null,
     missingTools: [],
     satisfiedTools,
     missingInfo: [],
     outsourcedCostTry: 0,
     timeImpactMin: Math.round(estShop - baseShopMin),
     estimatedShopMin: estShop,
     safetyNotes
    };
   }

   // 4) Eksik ekipman var -> disarida_hazirlat vs uzman_destegi (SIKI GÜVENLİK KALKANI İLE)
   const missingWorkbench = missingTools.includes('calisma_tezgahi');
   const hasOutsourceableMissing = missingTools.some(t => OUTSOURCEABLE_TOOLS.has(t));
   const isCuttingOp = ['kesim', 'cnc', 'kanal', 'ebatlama', 'bantlama'].includes(category);
   const explicitlyOutsourceable = (op.outsourcedCostTry && op.outsourcedCostTry > 0) || (hasOutsourceableMissing && op.outsourceable !== false);

   // Güvenlik uyarısı kaydı (engellenen tehlikeli uydurma çözümler)
   missingTools.forEach(mt => {
    const g = getSafeAlternativeForMissingTool(mt);
    if(g.blockedUnsafePractice){
     addSafetyWarning(
      'guvenlik_engeli_' + g.blockedUnsafePractice.id,
      'kritik',
      opId,
      g.blockedUnsafePractice.message,
      g.blockedUnsafePractice.id
     );
     safetyNotes.push(g.blockedUnsafePractice.message);
    }
   });

   if(missingWorkbench){
    addSafetyWarning(
     'calisma_tezgahi_hazir_degil',
     'uyari',
     opId,
     'Onaylı çalışma tezgâhı hazır değil: sabitlenmemiş veya dengesiz yüzeyde kesim/delme/montaj yapılmaz.',
     'unclamped_saw_cutting'
    );
   }

   // Karar: Dışarıda hazırlatılabilir mi?
   const shouldOutsource = op.outsourceable !== false && (
    explicitlyOutsourceable ||
    isCuttingOp ||
    (category === 'delme' && missingTools.includes('matkap') && !missingWorkbench)
   );

   if(shouldOutsource){
    outsourcedCount++;
    const estCost = estimateOutsourcedCost(op, missingTools, proj);
    totalOutsourcedCostTry += estCost;
    const primaryMissing = missingTools.find(t => OUTSOURCEABLE_TOOLS.has(t)) || missingTools[0];
    const guidance = getSafeAlternativeForMissingTool(primaryMissing);
    const savedMin = -Math.round(baseShopMin);
    return {
     operationId: opId,
     title,
     category,
     status: 'disarida_hazirlat',
     reason: 'Eksik ekipman (' + missingTools.join(', ') + ') nedeniyle bu adımın keresteci / ebatlama / marangoz merkezinde dışarıda hazırlatılması önerilir.',
     safeAlternative: guidance.safeAlternative,
     missingTools,
     satisfiedTools,
     missingInfo: [],
     outsourcedCostTry: estCost,
     timeImpactMin: savedMin,
     estimatedShopMin: 0,
     safetyNotes
    };
   }

   // Aksi halde güvenli/hassas yürütüm için uzman / atölye desteği gerekir
   specialistCount++;
   const primaryMiss = missingWorkbench ? 'calisma_tezgahi' : missingTools[0];
   const specGuidance = getSafeAlternativeForMissingTool(primaryMiss);
   return {
    operationId: opId,
    title,
    category,
    status: 'uzman_destegi',
    reason: missingWorkbench
     ? 'Bu işlem için onaylı ve sabit çalışma tezgâhı gereklidir; eksik ekipman: ' + missingTools.join(', ') + '.'
     : 'Eksik kritik ekipman (' + missingTools.join(', ') + ') nedeniyle güvenli uygulama için atölye/usta desteği önerilir.',
    safeAlternative: specGuidance.safeAlternative,
    missingTools,
    satisfiedTools,
    missingInfo: [],
    outsourcedCostTry: 0,
    timeImpactMin: 0,
    estimatedShopMin: 0,
    safetyNotes
   };
  });

  return {
   profileId: ws.profileId,
   profileName: ws.name,
   workbenchReady,
   operations: evaluatedOps,
   outsourcedCount,
   doableCount,
   infoNeededCount,
   specialistCount,
   totalOperations: evaluatedOps.length,
   estimatedTimeFactor,
   outsourcedCostTry: totalOutsourcedCostTry,
   safetyWarnings,
   availableResources: Array.from(availSet),
   spaceCheck
  };
 }

 // ---------------------------------------------------------------------------
 // 10. DOĞRULANMIŞ vs ÖRNEK DONANIM KARTLARI ERİŞİCİSİ
 // ---------------------------------------------------------------------------
 function getHardwareCards(opts){
  const o = opts && typeof opts === 'object' ? opts : {};
  const verified = HARDWARE_CARDS.filter(c => c.verified === true).map(deepClone);
  const examples = HARDWARE_CARDS.filter(c => c.verified === false && c.cardKind === 'ornek').map(deepClone);
  if(o.filter === 'verified') return verified;
  if(o.filter === 'ornek' || o.filter === 'examples') return examples;
  if(o.flat === true) return verified.concat(examples);
  return {
   verified,
   examples,
   all: verified.concat(examples)
  };
 }

 // ---------------------------------------------------------------------------
 // 11. İSTEĞE BAĞLI XSS-GÜVENLİ ÖZET HTML RENDERER (UI ENTEGRASYONUNA HAZIR)
 // ---------------------------------------------------------------------------
 function renderRouteSummaryHtml(route){
  if(!route) return '';
  const statusLabels = {
   yapilabilir: 'Atölyemde Yapılabilir',
   disarida_hazirlat: 'Dışarıda Hazırlat',
   ek_bilgi_gerekli: 'Ek Bilgi Gerekli',
   uzman_destegi: 'Uzman Desteği'
  };
  const opsHtml = (route.operations || []).map(op =>
   '<li class="tfa-op tfa-' + escapeHtml(op.status) + '">' +
    '<strong>' + escapeHtml(op.title) + '</strong> ' +
    '<span class="tfa-badge">' + escapeHtml(statusLabels[op.status] || op.status) + '</span>' +
    (op.outsourcedCostTry > 0 ? ' <em>(~' + escapeHtml(op.outsourcedCostTry) + ' TL)</em>' : '') +
    '<p>' + escapeHtml(op.reason) + '</p>' +
    (op.safeAlternative ? '<p class="tfa-safe">' + escapeHtml(op.safeAlternative) + '</p>' : '') +
   '</li>'
  ).join('');
  return '<section class="tfa-route-card" aria-label="Kişisel üretim yolu">' +
   '<h3>Üretim Rotası · ' + escapeHtml(route.profileName || route.profileId) + '</h3>' +
   '<p>Çalışma Tezgâhı: <strong>' + (route.workbenchReady ? 'Hazır (Onaylı)' : 'Hazır Değil') + '</strong> · ' +
   'Yapılabilir: ' + escapeHtml(route.doableCount) + ' · Dışarıda: ' + escapeHtml(route.outsourcedCount) +
   ' · Süre Katsayısı: ' + escapeHtml(route.estimatedTimeFactor) + '× · Dış Maliyet: ' + escapeHtml(route.outsourcedCostTry) + ' TL</p>' +
   '<ul>' + opsHtml + '</ul>' +
  '</section>';
 }

 return {
  SCHEMA_VERSION,
  STORE_KEY,
  CONFIRMATION_PHRASE,
  EXPERIENCE_LEVELS,
  ROUTE_STATUSES,
  TOOL_CATALOG,
  FORBIDDEN_UNSAFE_WORKAROUNDS,
  listPresets,
  getPreset,
  createWorkshopProfile,
  createProfileFromLegacyEkipman,
  readLegacyEkipman,
  loadProfile,
  saveProfile,
  getProfile,
  setPreset,
  resetProfile,
  isWorkbenchAvailableForProject,
  confirmWorkbenchBuilt,
  evaluateProductionRoute,
  getHardwareCards,
  checkSafetyGuard,
  getSafeAlternativeForMissingTool,
  renderRouteSummaryHtml
 };
})();
