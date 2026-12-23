window.TALAS = window.TALAS || {};

/**
 * Mobilya atölyesi rig / fikstür kütüphanesi.
 * Her kayıt: katalog öğesi + rigArchetype (rigRender.js ile 3B/SVG) + segment + ilgili cihaz slugs.
 */
window.TALAS.rigRegistry = (function(){
 const TARGET_COUNT = 100;

 const SEGMENTS = [
  { id: 'kesim', label: 'Kesim rigleri', archetypes: ['crosscut_fence', 'rip_sled', 't_track_stop', 'miter_jig', 'featherboard'] },
  { id: 'olcum', label: 'Ölçüm & hizalama', archetypes: ['assembly_square', 'spacing_blocks', 't_track_stop', 'drill_guide'] },
  { id: 'delme', label: 'Delme & kavela', archetypes: ['dowel_jig', 'drill_guide', 'shelf_pin_jig', 'hinge_jig'] },
  { id: 'freze', label: 'Freze & şablon', archetypes: ['router_trammel', 'router_template', 'drill_guide', 'miter_jig'] },
  { id: 'zimpara', label: 'Zımpara & rötuş', archetypes: ['sanding_block', 'featherboard', 'clamp_caul', 'spacing_blocks'] },
  { id: 'montaj', label: 'Montaj & diklik', archetypes: ['assembly_square', 'corner_clamp_frame', 'panel_press', 'clamp_caul'] },
  { id: 'guvenlik', label: 'Güvenlik yardımcıları', archetypes: ['push_block', 'featherboard', 'panel_carrier', 'rip_sled'] },
  { id: 'sabitleme', label: 'Sabitleme & baskı', archetypes: ['clamp_caul', 'panel_press', 'corner_clamp_frame', 't_track_stop'] }
 ];

 /** @type {Record<string, {w:number,d:number,h:number,wood:string,woodMat:string,difficulty:string}>} */
 const ARCH_DEFAULTS = {
  crosscut_fence: { w: 720, d: 95, h: 92, wood: 'MDF 18 mm + sert köşebent', woodMat: 'birch', difficulty: 'Başlangıç' },
  rip_sled: { w: 520, d: 380, h: 55, wood: 'Kontrplak 15 mm + kayın runner', woodMat: 'pine', difficulty: 'Orta' },
  miter_jig: { w: 360, d: 220, h: 115, wood: 'MDF 18 mm', woodMat: 'birch', difficulty: 'Orta' },
  t_track_stop: { w: 140, d: 85, h: 48, wood: 'Alüminyum T-track stop + MDF', woodMat: 'birch', difficulty: 'Başlangıç' },
  drill_guide: { w: 290, d: 190, h: 38, wood: 'MDF 12 mm + delik kılavuzu', woodMat: 'birch', difficulty: 'Başlangıç' },
  dowel_jig: { w: 210, d: 130, h: 85, wood: 'Sert ahsap + Ø8 burç', woodMat: 'oak', difficulty: 'Orta' },
  shelf_pin_jig: { w: 420, d: 55, h: 22, wood: 'MDF 12 mm', woodMat: 'birch', difficulty: 'Başlangıç' },
  hinge_jig: { w: 310, d: 160, h: 24, wood: 'MDF 12 mm + mesafe pimleri', woodMat: 'birch', difficulty: 'Başlangıç' },
  featherboard: { w: 260, d: 58, h: 105, wood: 'Esnek huş şerit + gövde', woodMat: 'birch', difficulty: 'Başlangıç' },
  push_block: { w: 220, d: 130, h: 75, wood: 'Kontrplak + kavrama yüzeyi', woodMat: 'pine', difficulty: 'Başlangıç' },
  assembly_square: { w: 620, d: 620, h: 18, wood: 'MDF 18 mm L-yönerge', woodMat: 'birch', difficulty: 'Orta' },
  corner_clamp_frame: { w: 480, d: 480, h: 45, wood: 'MDF 18 mm + köşe takoz', woodMat: 'birch', difficulty: 'Orta' },
  router_trammel: { w: 410, d: 410, h: 22, wood: 'MDF 12 mm + pim merkezi', woodMat: 'birch', difficulty: 'İleri' },
  router_template: { w: 380, d: 240, h: 16, wood: 'MDF 16 mm şablon', woodMat: 'birch', difficulty: 'Orta' },
  sanding_block: { w: 180, d: 95, h: 42, wood: 'Cırt bant blok', woodMat: 'pine', difficulty: 'Başlangıç' },
  clamp_caul: { w: 320, d: 75, h: 58, wood: 'Esnek huş dilim', woodMat: 'birch', difficulty: 'Başlangıç' },
  spacing_blocks: { w: 105, d: 105, h: 48, wood: 'Sert ahsap set', woodMat: 'oak', difficulty: 'Başlangıç' },
  panel_press: { w: 900, d: 120, h: 55, wood: 'MDF + mil / somun', woodMat: 'birch', difficulty: 'İleri' },
  panel_carrier: { w: 780, d: 110, h: 35, wood: 'Kontrplak skate', woodMat: 'pine', difficulty: 'Başlangıç' }
 };

 const DEVICE_BY_SEGMENT = {
  kesim: ['bosch-gts-254', 'bosch-gks-190', 'bosch-gcm-8-sjl'],
  olcum: ['stanley-0-16-130', 'bosch-gts-254'],
  delme: ['bosch-pbd-40', 'bosch-gsb-183-li'],
  freze: ['bosch-pof-1200-ae', 'bosch-gts-254'],
  zimpara: ['bosch-gex-125-1-ae', 'einhell-tc-sp-204-2'],
  montaj: ['gyokucho-610', 'bosch-gsb-183-li'],
  guvenlik: ['bosch-gts-254', 'bosch-gks-190'],
  sabitleme: ['bosch-gcm-8-sjl', 'gyokucho-610']
 };

 const NAMES = {
  kesim: [
   'Tezgâh paralel dayama uzatması','Çapraz kesim kayar stop','T-track tekrarlı durdurucu','Gönye sıkıştırma kutu jig','Köşe korumalı kesim kılavuzu',
   'Tek runner rip kızağı','İnce şerit kesim kızağı','45° sabit miter sled','Panel boy destek skate','Kesim hizası referans cetveli',
   'Geniş plaka skate tablası','Verev stop açılı kama','Fence wedge sonlandırıcı'
  ],
  olcum: [
   '90° büyük montaj gönyesi','Hikaye çubuğu kesim şablonu','T-track ölçü stop kiti','Delik merkezleme şablonu','Çekmece rayı hizalama jig',
   'Kapı menteşe yükseklik jig','Raf yüksekliği story stick','Panel köşegen kontrol L','Çoklu stop tekrar cetveli','Kerf payı denge bloğu',
   'Mobilya modül genişlik şeridi','Dikey diklik kontrol cetveli','Tezgâh köşe kareleme çerçevesi'
  ],
  delme: [
   'Ø8 yatay kavela jig','Ø10 panel kavela jig','Raf pimi delik şeridi','Menteşe kapak delik jig','Çekmece rayı delik kılavuzu',
   'Dik delme derinlik stoperi','Çift katmanlı dowel master','Kenar bant delik hizalayıcı','Minifix delik şablonu','Köşe bağlantı delik seti',
   'Sıra delik tekrarlayıcı','Üst tabla bağlantı jig','Ayak montaj delik kılavuzu'
  ],
  freze: [
   'Daire freze trammel kolu','Kenar kopya şablonu','Kanal derinlik turret jig','Flush trim ölçülü şablon','Yuvarlak köşe yönlendirici',
   'Kabartma sınır fence','Dekoratif oluk şablonu','Kapı panel oval şablon','Raf oyma şablonu','Merdiven çıta profil jig',
   'Pah kırma mikro fence','Köşe yuvarlama trammel','Freze tabanı offset kopya'
  ],
  zimpara: [
   'Düz yüzey zımpara bloğu','Konturlu cauls zımpara','Titreşimsiz köşe blok','Radius rötuş bloku','Bant zımpara tutucu',
   'Dikey kenar zımpara kılavuzu','Tünel takoz zımpara','Çekmece içi rötuş bloğu','Menteşe yuva rötuş ucu jig','İnce lamel sıkıştırma cauls',
   'Tezgâh üstü dust block','Panel yüz parlatma sled','El zımpara sıcaklık bloğu'
  ],
  montaj: [
   'Büyük diklik montaj karesi','Köşe sıkıştırma L-çerçeve','Çekmece kutu montaj jig','Kapak gönyeleme çerçevesi','Dikey panel ayakta jig',
   'Tabla-altı montaj platformu','İskelet köşe kilitleme karesi','Modül istifleme hizalayıcı','Kapı-kasa montaj jig','Raf diklik sabitleyici',
   'Kanepe çerçeve diklik L','Sandalye oturak hizalayıcı','Ayak splay kontrol şablonu'
  ],
  guvenlik: [
   'Ters omuz itme bloğu','Standart push stick','GTS featherboard çifti','İnce parça push shoe','Rip kızak güvenlik pencesi',
   'Çapraz kesim destek hockey stick','Panel taşıma skate','Testeresi koruma üst fence','El testere kılavuz taban','Dönen bıçak alanı bariyer wedge',
   'Parmak koruyucu miter sled','Tezgâh kenarı stop klipsi','Toz yönlendirici mini hood'
  ],
  sabitleme: [
   'Eğimli sıkıştırma cauls','Panel pres üst alt çerçeve','Köşe screw clamp jig','Çoklu işkence yüzeyi','Radyal baskı cauls',
   'Çekmece pres düzlemi','Kapak düzeltme presi','Kenar bant pres bloku','Vakum yedek manuel pres','Laminat düzleme beam',
   'İnce lamel lam pres','Tabla yapıştırma sıkıştırıcı','Montaj geçici destek köşesi'
  ]
 };

 function defaultParts(arch, dims){
  const t = Math.max(12, Math.round(dims.h * 0.35));
  return [
   { kod: 'G01', ad: 'Rig gövde / taban', adet: 1, boy: dims.w, en: dims.d, kalinlik: t, aciSol: '90°', aciSag: '90°', egim: '0°', baglanti: 'Tutkal + vida' },
   { kod: 'G02', ad: 'Kılavuz / fence / yardımcı', adet: arch === 'spacing_blocks' ? 6 : (arch === 'featherboard' ? 4 : 1),
    boy: Math.round(dims.w * 0.55), en: Math.max(40, Math.round(dims.d * 0.45)), kalinlik: Math.max(10, t - 4),
    aciSol: arch === 'miter_jig' ? '45° gönye' : '90°', aciSag: '90°', egim: '0°', baglanti: 'Vidalar' }
  ];
 }

 function buildRigItem(seg, nameIdx, globalIdx){
  const segDef = SEGMENTS.find(s => s.id === seg);
  const names = NAMES[seg] || [];
  const name = names[nameIdx % names.length];
  const archetype = segDef.archetypes[nameIdx % segDef.archetypes.length];
  const def = ARCH_DEFAULTS[archetype] || ARCH_DEFAULTS.drill_guide;
  const scale = 0.88 + (nameIdx % 5) * 0.04;
  const dims = {
   w: Math.round(def.w * scale),
   d: Math.round(def.d * scale),
   h: Math.round(def.h * scale)
  };
  const code = 'RG-' + String(globalIdx + 1).padStart(3, '0');
  const id = 'rig_' + seg + '_' + String(nameIdx + 1).padStart(2, '0');
  const parts = defaultParts(archetype, dims);
  const relatedSlugs = DEVICE_BY_SEGMENT[seg] || DEVICE_BY_SEGMENT.kesim;

  return {
   id,
   category: 'rig',
   categoryLabel: 'Rig / Fikstür',
   rigSegment: seg,
   rigSegmentLabel: segDef.label,
   rigArchetype: archetype,
   rigParams: { variant: nameIdx, angle: archetype === 'miter_jig' ? 45 : 0 },
   relatedSlugs,
   code,
   name,
   subtitle: segDef.label + ' · ' + def.wood.split('+')[0].trim(),
   wood: def.wood,
   woodMat: def.woodMat,
   dims,
   keyAngle: archetype.indexOf('miter') >= 0 ? '45° gönye' : '90° referans',
   joinery: 'MDF/huş + tornavida veya T-track cıvata',
   difficulty: def.difficulty,
   manualFile: null,
   parts,
   hardware: [
    '4× 4×40 ahşap vida', '2× T-track cıvata (varsa)', '1× derinlik stoperi', 'PVA D3 tutkal (gövde)'
   ],
   steps: [
    'Gövde parçalarını ölçülü kes; rig ' + name.toLowerCase() + ' için net ölçüleri çizimden doğrula.',
    'Kılavuz yüzeyleri düzlemle; gerekli T-track/olukları freze veya router tablosunda aç.',
    'Yardımcı parçaları birleştir; ilgili cihazda kuru prova yap.',
    'Stop/feather/şablon ayarlarını kilitle; tekrarlanabilirlik testi yap.',
    'Üretimde rig\'i her kullanımdan önce hizayı kontrol et.'
   ],
   safety: 'Rig kullanırken bıçak/freze dönüş yönüne göre itme yönünü değiştir; gevşek stop kullanma.',
   rigUse: name + ' ile kesim/delme/freze işlemini tekrarlanabilir ve güvenli hale getirir.'
  };
 }

 function buildCatalog(){
  const items = [];
  let globalIdx = 0;
  SEGMENTS.forEach(seg => {
   const count = Math.ceil(TARGET_COUNT / SEGMENTS.length);
   for(let i = 0; i < count && items.length < TARGET_COUNT; i++){
    items.push(buildRigItem(seg.id, i, globalIdx));
    globalIdx++;
   }
  });
  return items;
 }

 const RIG_ITEMS = buildCatalog();

 function getBuildSteps(item){
  const totalPcs = item.parts.reduce((s, p) => s + p.adet, 0);
  const devices = (item.relatedSlugs || []).join(', ');
  return [
   {
    id: 0, short: 'Tam', icon: '👁️',
    title: 'Rig · Tam Gösterim',
    instruction: item.rigUse || (item.name + ' bitmiş halini incele. Hangi cihazla kullanılacağını not et.'),
    actionLabel: '▶ Rig üretimine başla',
    doneLabel: '▶ 1 · Malzemeden kes',
    sound: 'tick',
    chips: [{ qty: '→', name: 'İlgili cihaz', size: devices || 'Atölye setine göre' }]
   },
   {
    id: 1, short: '1·Kes', icon: '🪚',
    title: 'Gövdeyi plakadan kes',
    instruction: 'MDF/kontrplak üzerinde rig parçalarını 3 mm kerf ile kes. Küçük rig olduğu için fireyi minimize et.',
    actionLabel: '🪚 ' + totalPcs + ' parçayı kes',
    doneLabel: '✓ Kesildi · Ölçüle',
    sound: 'cut',
    chips: item.parts.map(p => ({ qty: p.adet + '×', name: p.ad, size: p.boy + '×' + p.en }))
   },
   {
    id: 2, short: '2·Ölç', icon: '📏',
    title: 'Kılavuz yüzeyleri doğrula',
    instruction: 'Fence, stop veya şablon kenarlarının düzlüğünü cetvel ve gönye ile kontrol et.',
    actionLabel: '✓ Ölçüler tamam',
    doneLabel: '✓ · Oluk/delik',
    sound: 'ok',
    chips: item.parts.map((p, i) => ({ qty: p.kod, name: p.ad, size: p.boy + ' mm', partIdx: i }))
   },
   {
    id: 3, short: '3·Oluk', icon: '🔩',
    title: 'Oluk, delik veya T-track hazırlığı',
    instruction: 'Freze veya matkap ile rig\'in cihaza oturacağı olukları ve stop deliklerini aç.',
    actionLabel: '🔩 Oluk / delikleri aç',
    doneLabel: '✓ · Birleştir',
    sound: 'router',
    chips: [{ qty: 'T', name: 'T-track / stop', size: 'Opsiyonel' }]
   },
   {
    id: 4, short: '4·Birleş', icon: '🧩',
    title: 'Rig gövdesini birleştir',
    instruction: 'Gövde ile kılavuz parçayı 90°/45° gönyede sıkılaştır; vidaları ön delikten çak.',
    actionLabel: '🧩 Birleştir ve sık',
    doneLabel: '✓ · Ayarla',
    sound: 'snap',
    chips: item.parts.map(p => ({ qty: p.adet + '×', name: p.ad, size: p.aciSol }))
   },
   {
    id: 5, short: '5·Ayar', icon: '⚙️',
    title: 'Cihazda kuru prova ve ayar',
    instruction: 'Rig\'i ilgili tezgâha/cihaza tak; örnek parça ile tekrarlanabilirliği test et.',
    actionLabel: '⚙️ Ayarı kilitle',
    doneLabel: '✓ · Kullanıma hazır',
    sound: 'ok',
    chips: [{ qty: '✓', name: 'Test kesimi / delme', size: '±0.5 mm hedef' }]
   },
   {
    id: 6, short: '6·Sakla', icon: '📦',
    title: 'Etiketle ve atölyede sakla',
    instruction: 'Rig kodunu (ör. ' + item.code + ') yaz; ilgili cihazın yanına as veya askıya al.',
    actionLabel: '📦 Etiketle',
    doneLabel: '→ Sonraki adım',
    sound: 'tick',
    chips: [{ qty: item.code, name: item.name, size: item.rigSegmentLabel }]
   },
   {
    id: 7, short: '7·Bakım', icon: '🔧',
    title: 'Periyodik kontrol',
    instruction: 'T-track cıvataları ve fence yüzeyini her 2–3 kullanımda sıkılaştır / temizle.',
    actionLabel: '🔧 Kontrol et',
    doneLabel: '→',
    sound: 'tick',
    chips: []
   },
   {
    id: 8, short: '8·Bitir', icon: '✨',
    title: 'Rig üretimi tamamlandı',
    instruction: 'Artık mobilya üretiminde bu rig\'i adımlar boyunca kullanabilirsin.',
    actionLabel: '🎉 Tamamlandı',
    doneLabel: '🎉 360° incele',
    sound: 'fanfare',
    chips: item.hardware.slice(0, 3).map((h, i) => ({ qty: String(i + 1), name: h, size: '' }))
   }
  ];
 }

 return {
  SEGMENTS,
  ARCH_DEFAULTS,
  RIG_ITEMS,
  TARGET_COUNT,
  getItems: () => RIG_ITEMS.slice(),
  getBySegment: seg => (!seg || seg === 'tumu') ? RIG_ITEMS.slice() : RIG_ITEMS.filter(r => r.rigSegment === seg),
  getBuildSteps
 };
})();