window.TALAS = window.TALAS || {};

// TALAŞ Özgün Mimari Mobilya Kütüphanesi — Gerçek Atölye Sırası (9 Aşama: 0..8)
// 0·Tam → 1·Büyük Plakadan Kesim (atlanabilir) → 2·İki Düzlemli cm/mm Cetvelde Ölçüm →
// 3·Yatay Freze/Delik → 4·Kavela Takma → 5·Açı/Verev Kesimi → 6·Yan Çerçeve → 7·Gergi Kilidi → 8·Tabla/Basamak Montajı
window.TALAS.kutuphaneUI = (function(){
 let hostEl = null;
 let sheetEl = null;
 let activeScene = null;
 let activeCat = 'tumu';
 let searchQuery = '';
 let selectedId = null;
 let activeStep = 0; // 0..8
 let measuredPartIdx = 0; // Adim 2'de cetvel uzerine yatirilan aktif parca indeksi
 let stepDone = {};  // stepIdx -> true
 let exploded = 0.0;

 function esc(s){
  return String(s === null || s === undefined ? '' : s)
   .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
 }

 function fmtCmMm(mm){
  const cm = (mm / 10).toFixed(mm % 10 === 0 ? 0 : 1).replace('.', ',');
  return cm + ' cm (' + mm + ' mm)';
 }

 function destroyScene(){
  if(activeScene){
   activeScene.dispose();
   activeScene = null;
  }
 }

 function getBuildSteps(item){
  const totalPcs = item.parts.reduce((s, p) => s + p.adet, 0);
  const angledParts = item.parts.filter(p => p.aciSol && p.aciSol !== '90°');
  const frameParts = item.parts.filter(p => /^A/i.test(p.kod) || p.kod === 'K01' || p.kod === 'K02');
  const braceParts = item.parts.filter(p => /^K/i.test(p.kod) && p.kod !== 'K01');
  const topParts = item.parts.filter(p => /^P/i.test(p.kod));

  return [
   {
    id: 0, short: 'Tam', icon: '👁️',
    title: 'Bitmiş Ürün (Tam Gösterim)',
    instruction: 'Önce bitmiş ürünü 360° incele. İstersen büyük plakadan keserek başla, istersen kesik parçaları doğrudan cetvele yatır.',
    actionLabel: '▶ Başla (1 · Büyük Plakadan Kesim)',
    doneLabel: '▶ 1. Adıma Geç →',
    sound: 'tick',
    chips: item.parts.map(p => ({ qty: p.adet + '×', name: p.ad, size: fmtCmMm(p.boy) }))
   },
   {
    id: 1, short: '1·Plaka', icon: '🪚',
    title: 'Büyük Plakadan Parçaları Kes',
    instruction: 'Ham ahşap plakadan tüm parçaları 3 mm tezgâh testere iziyle ayır. Hazır kesik malzemen varsa bu adımı atlayıp doğrudan cetvele geçebilirsin.',
    actionLabel: '🪚 Büyük Plakadan Parçaları Kes (' + totalPcs + ' parça)',
    doneLabel: '✓ Parçalar Plakadan Kesildi · Cetvele Geç →',
    sound: 'cut',
    chips: item.parts.map(p => ({ qty: p.adet + '×', name: p.ad, size: p.boy + '×' + p.en + ' mm' }))
   },
   {
    id: 2, short: '2·Cetvel', icon: '📏',
    title: 'Tezgâh Cetvelinde Parçaları Yatır & Ölç',
    instruction: 'İki düzlemli cm / mm cetvelinde görmek istediğin parçaya tıkla (veya 3D sahnede seç); her parçanın boyunu ve enini santimetre/milimetre olarak doğrula.',
    actionLabel: '✓ Tüm Ölçüleri Doğruladım · Deliklere Geç →',
    doneLabel: '✓ Ölçüler Doğrulandı · 3 · Deliklere Geç →',
    sound: 'ok',
    chips: item.parts.map((p, i) => ({ qty: p.kod, name: p.ad, size: fmtCmMm(p.boy) + ' × ' + fmtCmMm(p.en), partIdx: i }))
   },
   {
    id: 3, short: '3·Delik', icon: '🔩',
    title: 'Yatay Freze / Kavela Deliklerini Aç',
    instruction: 'Ölçülen parçaların birleşim uçlarına Ø8 mm uç ve derinlik stoperiyle karşılıklı kavela deliklerini aç.',
    actionLabel: '🔩 Yatay Freze ile Delikleri Aç',
    doneLabel: '✓ Tüm Delikler Açıldı · Sonraki Adım →',
    sound: 'router',
    chips: [
     { qty: 'Ø8', name: 'Yatay Freze / Matkap Ucu', size: '20–22 mm derinlik' },
     ...frameParts.slice(0, 3).map(p => ({ qty: p.adet + '×', name: p.ad, size: 'Karşılıklı yuva' }))
    ]
   },
   {
    id: 4, short: '4·Kavela', icon: '🪵',
    title: 'Kavelaları Yerine Tak',
    instruction: 'Açılan deliklere az tutkal damlatıp yivli Ø8×40 ahşap kavelaları yuvalarına oturt.',
    actionLabel: '🪵 Kavelaları Yuvalara Tak',
    doneLabel: '✓ Kavelalar Takıldı · Sonraki Adım →',
    sound: 'snap',
    chips: [
     { qty: 'Ø8×40', name: 'Yivli Ahşap Kavela', size: '+2 mm tutkal payı' },
     { qty: 'D3', name: 'Ahşap Tutkalı', size: 'İnce tabaka' }
    ]
   },
   {
    id: 5, short: '5·Açı', icon: '📐',
    title: 'Uçları Düzgün Açıla & Tek Tek Kes',
    instruction: angledParts.length
     ? 'Eğimli ayak ve kayıt uçlarını paralel verev açısında (' + item.keyAngle + ') tek tek keserek zemine tam basmasını sağla.'
     : 'Tüm birleşim uçlarını ve köşe takozlarını tam 90° / 45° gönyesinde tek tek doğrula ve kes.',
    actionLabel: angledParts.length ? '📐 Verev Açılarını Tek Tek Kes' : '📐 90° / 45° Köşeleri Kes',
    doneLabel: '✓ Açılar Kesildi · Montaja Geç →',
    sound: 'cut',
    chips: (angledParts.length ? angledParts : item.parts.slice(0, 3)).map(p => ({ qty: p.adet + '×', name: p.ad, size: p.aciSol }))
   },
   {
    id: 6, short: '6·Çerçeve', icon: '🧩',
    title: 'Ayak ve Yan Çerçeveleri Birleştir',
    instruction: 'Kavelalı ayakları ve ana yan kayıtları birbirine geçirip gönyeyi kontrol et.',
    actionLabel: '🧩 Yan Çerçeveleri Birleştir',
    doneLabel: '✓ Ana Çerçeve Kuruldu · Sonraki Adım →',
    sound: 'snap',
    chips: frameParts.map(p => ({ qty: p.adet + '×', name: p.ad, size: fmtCmMm(p.boy) }))
   },
   {
    id: 7, short: '7·Gergi', icon: '🔗',
    title: 'Alt Gergi, Kiriş ve Köşeleri Kilitle',
    instruction: 'İki yan çerçeveyi alt yatay kirişler, gergiler ve köşe destekleriyle bağlayıp iskeleti sağlamlaştır.',
    actionLabel: '🔗 Gergi & Kirişleri Kilitle',
    doneLabel: '✓ İskelet Kilitlendi · Son Adım →',
    sound: 'snap',
    chips: (braceParts.length ? braceParts : item.parts.slice(-2)).map(p => ({ qty: p.adet + '×', name: p.ad, size: fmtCmMm(p.boy) }))
   },
   {
    id: 8, short: '8·Tabla', icon: '✨',
    title: 'Tabla / Basamakları Oturt & Bitir',
    instruction: 'Üst tabla, oturak veya basamakları iskeletin üstüne hizalayıp alttan sabitle; düz zeminde dengeyi kontrol et.',
    actionLabel: '✨ Tablayı / Basamakları Yerleştir',
    doneLabel: '✓ Ürün Tamamlandı · 360° İncele',
    sound: 'fanfare',
    chips: topParts.map(p => ({ qty: p.adet + '×', name: p.ad, size: p.boy + '×' + p.en + ' mm' }))
   }
  ];
 }

 // Her 12 model icin gercek 3D geometrisine ve ahsap turune birebir benzeyen izometrik thumbnail
 function woodPalette(woodMat){
  if(woodMat === 'birch') return { top: '#f0d8af', front: '#d7b47c', side: '#b28b52', dark: '#7c5d32' };
  if(woodMat === 'oak')   return { top: '#d6a05e', front: '#b77d3e', side: '#8d5926', dark: '#5e3916' };
  if(woodMat === 'dark')  return { top: '#945f3e', front: '#714328', side: '#522e19', dark: '#361c0e' };
  return { top: '#ecc481', front: '#d29e54', side: '#ac7835', dark: '#754d1e' };
 }

 function modelThumbnailSvg(item){
  const p = woodPalette(item.woodMat);
  const id = item.id;
  const st = 'stroke="#23160b" stroke-width="1.35" stroke-linejoin="round"';
  let body = '';

  if(id === 'kuzey_masa'){
   body =
    '<ellipse cx="110" cy="118" rx="74" ry="12" fill="rgba(0,0,0,.35)"/>' +
    '<polygon points="48,54 55,54 55,104 48,104" fill="'+p.dark+'" '+st+'/>' +
    '<polygon points="164,54 171,54 171,104 164,104" fill="'+p.dark+'" '+st+'/>' +
    '<polygon points="55,56 164,56 164,66 55,66" fill="'+p.side+'" '+st+'/>' +
    '<polygon points="36,66 52,54 52,64 36,76" fill="'+p.side+'" '+st+'/>' +
    '<polygon points="184,66 168,54 168,64 184,76" fill="'+p.side+'" '+st+'/>' +
    '<polygon points="42,66 178,66 178,77 42,77" fill="'+p.front+'" '+st+'/>' +
    '<polygon points="36,64 45,64 45,118 36,118" fill="'+p.front+'" '+st+'/>' +
    '<polygon points="175,64 184,64 184,118 175,118" fill="'+p.front+'" '+st+'/>' +
    '<polygon points="22,56 48,38 176,38 198,56" fill="'+p.top+'" '+st+'/>' +
    '<polygon points="22,56 198,56 198,64 22,64" fill="'+p.front+'" '+st+'/>';
  }else if(id === 'acili_masa'){
   body =
    '<ellipse cx="110" cy="119" rx="78" ry="12" fill="rgba(0,0,0,.35)"/>' +
    '<polygon points="56,56 62,56 46,105 40,105" fill="'+p.dark+'" '+st+'/>' +
    '<polygon points="158,56 164,56 180,105 174,105" fill="'+p.dark+'" '+st+'/>' +
    '<polygon points="48,63 172,63 172,72 48,72" fill="'+p.side+'" '+st+'/>' +
    '<polygon points="44,62 52,62 34,119 26,119" fill="'+p.front+'" '+st+'/>' +
    '<polygon points="168,62 176,62 194,119 186,119" fill="'+p.front+'" '+st+'/>' +
    '<polygon points="20,54 48,36 174,36 200,54" fill="'+p.top+'" '+st+'/>' +
    '<polygon points="20,54 200,54 196,62 24,62" fill="'+p.front+'" '+st+'/>';
  }else if(id === 'atolye_masa'){
   body =
    '<ellipse cx="110" cy="119" rx="78" ry="12" fill="rgba(0,0,0,.35)"/>' +
    '<polygon points="50,55 59,55 59,106 50,106" fill="'+p.dark+'" '+st+'/>' +
    '<polygon points="161,55 170,55 170,106 161,106" fill="'+p.dark+'" '+st+'/>' +
    '<polygon points="40,94 55,84 55,92 40,102" fill="'+p.side+'" '+st+'/>' +
    '<polygon points="180,94 165,84 165,92 180,102" fill="'+p.side+'" '+st+'/>' +
    '<polygon points="47,89 173,89 173,97 47,97" fill="'+p.front+'" '+st+'/>' +
    '<polygon points="42,64 178,64 178,76 42,76" fill="'+p.side+'" '+st+'/>' +
    '<polygon points="35,62 46,62 46,119 35,119" fill="'+p.front+'" '+st+'/>' +
    '<polygon points="174,62 185,62 185,119 174,119" fill="'+p.front+'" '+st+'/>' +
    '<polygon points="20,54 48,36 174,36 200,54" fill="'+p.top+'" '+st+'/>' +
    '<polygon points="20,54 200,54 200,63 20,63" fill="'+p.front+'" '+st+'/>';
  }else if(id === 'banket_masa'){
   body =
    '<ellipse cx="110" cy="119" rx="86" ry="12" fill="rgba(0,0,0,.35)"/>' +
    '<polygon points="48,58 56,58 64,106 56,106" fill="'+p.dark+'" '+st+'/>' +
    '<polygon points="164,58 172,58 164,106 156,106" fill="'+p.dark+'" '+st+'/>' +
    '<polygon points="46,91 174,91 174,100 46,100" fill="'+p.side+'" '+st+'/>' +
    '<polygon points="40,58 49,58 32,118 23,118" fill="'+p.front+'" '+st+'/>' +
    '<polygon points="171,58 180,58 197,118 188,118" fill="'+p.front+'" '+st+'/>' +
    '<polygon points="34,92 61,92 61,99 34,99" fill="'+p.front+'" '+st+'/>' +
    '<polygon points="159,92 186,92 186,99 159,99" fill="'+p.front+'" '+st+'/>' +
    '<polygon points="14,50 40,34 180,34 206,50" fill="'+p.top+'" '+st+'/>' +
    '<polygon points="14,50 206,50 206,60 14,60" fill="'+p.front+'" '+st+'/>';
  }else if(id === 'citali_sandalye'){
   body =
    '<ellipse cx="110" cy="122" rx="46" ry="9" fill="rgba(0,0,0,.35)"/>' +
    '<polygon points="78,16 86,16 92,114 84,114" fill="'+p.side+'" '+st+'/>' +
    '<polygon points="128,16 136,16 142,114 134,114" fill="'+p.side+'" '+st+'/>' +
    '<polygon points="84,22 130,22 131,34 85,34" fill="'+p.top+'" '+st+'/>' +
    '<polygon points="86,42 132,42 133,54 87,54" fill="'+p.top+'" '+st+'/>' +
    '<polygon points="75,98 88,92 88,98 75,104" fill="'+p.dark+'" '+st+'/>' +
    '<polygon points="135,98 148,92 148,98 135,104" fill="'+p.dark+'" '+st+'/>' +
    '<polygon points="76,100 138,100 138,106 76,106" fill="'+p.side+'" '+st+'/>' +
    '<polygon points="70,76 78,76 78,122 70,122" fill="'+p.front+'" '+st+'/>' +
    '<polygon points="136,76 144,76 144,122 136,122" fill="'+p.front+'" '+st+'/>' +
    '<polygon points="76,75 138,75 138,84 76,84" fill="'+p.side+'" '+st+'/>' +
    '<polygon points="65,70 84,59 138,59 149,70" fill="'+p.top+'" '+st+'/>' +
    '<polygon points="65,70 149,70 149,76 65,76" fill="'+p.front+'" '+st+'/>';
  }else if(id === 'capraz_sandalye'){
   body =
    '<ellipse cx="110" cy="122" rx="46" ry="9" fill="rgba(0,0,0,.35)"/>' +
    '<polygon points="78,16 86,16 92,114 84,114" fill="'+p.side+'" '+st+'/>' +
    '<polygon points="128,16 136,16 142,114 134,114" fill="'+p.side+'" '+st+'/>' +
    '<polygon points="84,18 130,18 130,25 84,25" fill="'+p.top+'" '+st+'/>' +
    '<polygon points="86,52 132,52 132,58 86,58" fill="'+p.front+'" '+st+'/>' +
    '<polygon points="85,24 92,24 131,53 124,53" fill="'+p.front+'" '+st+'/>' +
    '<polygon points="123,24 130,24 91,53 84,53" fill="'+p.top+'" '+st+'/>' +
    '<polygon points="76,100 138,100 138,106 76,106" fill="'+p.side+'" '+st+'/>' +
    '<polygon points="70,76 78,76 78,122 70,122" fill="'+p.front+'" '+st+'/>' +
    '<polygon points="136,76 144,76 144,122 136,122" fill="'+p.front+'" '+st+'/>' +
    '<polygon points="76,75 138,75 138,84 76,84" fill="'+p.side+'" '+st+'/>' +
    '<polygon points="65,70 84,59 138,59 149,70" fill="'+p.top+'" '+st+'/>' +
    '<polygon points="65,70 149,70 149,76 65,76" fill="'+p.front+'" '+st+'/>';
  }else if(id === 'hafif_sandalye'){
   body =
    '<ellipse cx="110" cy="122" rx="44" ry="9" fill="rgba(0,0,0,.35)"/>' +
    '<polygon points="80,20 87,20 92,114 85,114" fill="'+p.side+'" '+st+'/>' +
    '<polygon points="127,20 134,20 139,114 132,114" fill="'+p.side+'" '+st+'/>' +
    '<polygon points="85,24 129,24 129,31 85,31" fill="'+p.top+'" '+st+'/>' +
    '<polygon points="86,36 130,36 130,43 86,43" fill="'+p.top+'" '+st+'/>' +
    '<polygon points="87,48 131,48 131,55 87,55" fill="'+p.top+'" '+st+'/>' +
    '<polygon points="78,99 136,99 136,105 78,105" fill="'+p.side+'" '+st+'/>' +
    '<polygon points="72,76 79,76 79,122 72,122" fill="'+p.front+'" '+st+'/>' +
    '<polygon points="135,76 142,76 142,122 135,122" fill="'+p.front+'" '+st+'/>' +
    '<polygon points="67,70 85,60 136,60 147,70" fill="'+p.top+'" '+st+'/>' +
    '<polygon points="67,70 147,70 147,76 67,76" fill="'+p.front+'" '+st+'/>';
  }else if(id === 'yuksek_sandalye'){
   body =
    '<ellipse cx="110" cy="122" rx="46" ry="9" fill="rgba(0,0,0,.35)"/>' +
    '<polygon points="77,11 85,11 92,114 84,114" fill="'+p.side+'" '+st+'/>' +
    '<polygon points="129,11 137,11 144,114 136,114" fill="'+p.side+'" '+st+'/>' +
    '<polygon points="83,14 131,14 131,22 83,22" fill="'+p.top+'" '+st+'/>' +
    '<polygon points="86,52 132,52 132,58 86,58" fill="'+p.front+'" '+st+'/>' +
    '<polygon points="93,22 99,22 101,53 95,53" fill="'+p.front+'" '+st+'/>' +
    '<polygon points="105,22 111,22 113,53 107,53" fill="'+p.front+'" '+st+'/>' +
    '<polygon points="117,22 123,22 125,53 119,53" fill="'+p.front+'" '+st+'/>' +
    '<polygon points="76,100 138,100 138,106 76,106" fill="'+p.side+'" '+st+'/>' +
    '<polygon points="70,76 78,76 78,122 70,122" fill="'+p.front+'" '+st+'/>' +
    '<polygon points="136,76 144,76 144,122 136,122" fill="'+p.front+'" '+st+'/>' +
    '<polygon points="65,70 84,59 138,59 149,70" fill="'+p.top+'" '+st+'/>' +
    '<polygon points="65,70 149,70 149,76 65,76" fill="'+p.front+'" '+st+'/>';
  }else if(id === 'basamakli_tabure'){
   body =
    '<ellipse cx="110" cy="121" rx="58" ry="10" fill="rgba(0,0,0,.35)"/>' +
    '<polygon points="78,42 86,42 74,112 66,112" fill="'+p.dark+'" '+st+'/>' +
    '<polygon points="146,42 154,42 162,112 154,112" fill="'+p.dark+'" '+st+'/>' +
    '<polygon points="72,96 156,96 156,104 72,104" fill="'+p.side+'" '+st+'/>' +
    '<polygon points="64,46 84,38 84,47 64,55" fill="'+p.side+'" '+st+'/>' +
    '<polygon points="134,46 152,38 152,47 134,55" fill="'+p.side+'" '+st+'/>' +
    '<polygon points="50,82 78,72 78,81 50,91" fill="'+p.side+'" '+st+'/>' +
    '<polygon points="130,82 158,72 158,81 130,91" fill="'+p.side+'" '+st+'/>' +
    '<polygon points="64,46 73,46 58,121 49,121" fill="'+p.front+'" '+st+'/>' +
    '<polygon points="132,46 141,46 152,121 143,121" fill="'+p.front+'" '+st+'/>' +
    '<polygon points="44,80 68,71 148,71 132,82" fill="'+p.top+'" '+st+'/>' +
    '<polygon points="44,80 132,82 132,89 44,87" fill="'+p.front+'" '+st+'/>' +
    '<polygon points="58,40 82,28 160,28 140,42" fill="'+p.top+'" '+st+'/>' +
    '<ellipse cx="109" cy="34" rx="10" ry="2.6" fill="#202a2e" stroke="#452d14" stroke-width="1"/>' +
    '<polygon points="58,40 140,42 140,49 58,47" fill="'+p.front+'" '+st+'/>';
  }else if(id === 'ucgen_tabure'){
   body =
    '<ellipse cx="110" cy="120" rx="50" ry="10" fill="rgba(0,0,0,.35)"/>' +
    '<polygon points="106,48 114,48 114,108 106,108" fill="'+p.dark+'" '+st+'/>' +
    '<polygon points="74,94 110,84 146,94 146,100 110,91 74,100" fill="'+p.side+'" '+st+'/>' +
    '<polygon points="74,94 146,94 146,101 74,101" fill="'+p.front+'" '+st+'/>' +
    '<polygon points="82,52 90,52 72,120 64,120" fill="'+p.front+'" '+st+'/>' +
    '<polygon points="130,52 138,52 156,120 148,120" fill="'+p.front+'" '+st+'/>' +
    '<path d="M62,46 A48,14 0 0,0 158,46 L158,54 A48,14 0 0,1 62,54 Z" fill="'+p.front+'" '+st+'/>' +
    '<ellipse cx="110" cy="46" rx="48" ry="14" fill="'+p.top+'" '+st+'/>';
  }else if(id === 'bar_tabure'){
   body =
    '<ellipse cx="110" cy="123" rx="42" ry="8" fill="rgba(0,0,0,.35)"/>' +
    '<polygon points="82,14 89,14 94,116 87,116" fill="'+p.side+'" '+st+'/>' +
    '<polygon points="126,14 133,14 138,116 131,116" fill="'+p.side+'" '+st+'/>' +
    '<polygon points="87,18 128,18 128,27 87,27" fill="'+p.top+'" '+st+'/>' +
    '<polygon points="88,32 129,32 129,40 88,40" fill="'+p.top+'" '+st+'/>' +
    '<polygon points="77,94 90,88 90,94 77,100" fill="'+p.dark+'" '+st+'/>' +
    '<polygon points="132,94 144,88 144,94 132,100" fill="'+p.dark+'" '+st+'/>' +
    '<polygon points="76,102 140,102 140,109 76,109" fill="'+p.front+'" '+st+'/>' +
    '<polygon points="74,56 81,56 81,123 74,123" fill="'+p.front+'" '+st+'/>' +
    '<polygon points="135,56 142,56 142,123 135,123" fill="'+p.front+'" '+st+'/>' +
    '<polygon points="79,56 137,56 137,65 79,65" fill="'+p.side+'" '+st+'/>' +
    '<polygon points="68,50 86,41 134,41 148,50" fill="'+p.top+'" '+st+'/>' +
    '<polygon points="68,50 148,50 148,57 68,57" fill="'+p.front+'" '+st+'/>';
  }else if(id === 'ceviz_kanepe'){
   // TK-01 · Ceviz Iskeletli Modern Kanepe (on-capraz ceviz cerceve + bej keten minderler + cikintili kolcak barlari)
   const cw = '#6b4226', cwTop = '#8d5b37', cwDark = '#4a2b16';
   const cushTop = '#e5ddd0', cushFront = '#d4cab9', cushSide = '#c3b6a2';
   const pilA = '#8c6b4d', pilB = '#cbbba5';
   body =
    '<ellipse cx="110" cy="119" rx="88" ry="11" fill="rgba(0,0,0,.35)"/>' +
    '<polygon points="108,95 114,95 113,111 109,111" fill="'+cwDark+'" '+st+'/>' +
    '<polygon points="182,82 189,82 187,114 182,114" fill="'+cwDark+'" '+st+'/>' +
    '<polygon points="36,46 184,46 186,74 34,74" fill="'+cushSide+'" '+st+'/>' +
    '<polygon points="34,46 110,46 110,74 34,74" fill="'+cushTop+'" '+st+'/>' +
    '<polygon points="112,46 186,46 186,74 112,74" fill="'+cushTop+'" '+st+'/>' +
    '<polygon points="40,36 62,38 66,68 42,68" fill="'+pilB+'" '+st+'/>' +
    '<polygon points="62,40 84,42 86,69 62,69" fill="'+pilA+'" '+st+'/>' +
    '<polygon points="146,42 168,40 166,69 144,69" fill="'+pilA+'" '+st+'/>' +
    '<polygon points="128,44 150,43 152,69 128,69" fill="'+pilB+'" '+st+'/>' +
    '<polygon points="34,70 110,70 110,92 34,92" fill="'+cushFront+'" '+st+'/>' +
    '<polygon points="111,70 186,70 186,92 111,92" fill="'+cushFront+'" '+st+'/>' +
    '<polygon points="34,70 46,62 174,62 186,70" fill="'+cushTop+'" '+st+'/>' +
    '<polygon points="22,56 38,56 38,92 22,92" fill="'+cushSide+'" '+st+'/>' +
    '<polygon points="182,56 198,56 198,92 182,92" fill="'+cushSide+'" '+st+'/>' +
    '<polygon points="22,91 198,91 198,99 22,99" fill="'+cw+'" '+st+'/>' +
    '<polygon points="19,58 26,58 25,118 20,118" fill="'+cwTop+'" '+st+'/>' +
    '<polygon points="194,58 201,58 200,118 195,118" fill="'+cwTop+'" '+st+'/>' +
    '<polygon points="14,70 30,70 30,76 14,76" fill="'+cwTop+'" '+st+'/>' +
    '<polygon points="190,70 206,70 206,76 190,76" fill="'+cwTop+'" '+st+'/>';
  }else{
   body =
    '<ellipse cx="110" cy="121" rx="50" ry="9" fill="rgba(0,0,0,.35)"/>' +
    '<polygon points="80,48 88,48 78,112 70,112" fill="'+p.dark+'" '+st+'/>' +
    '<polygon points="132,48 140,48 150,112 142,112" fill="'+p.dark+'" '+st+'/>' +
    '<polygon points="74,94 146,94 146,100 74,100" fill="'+p.dark+'" '+st+'/>' +
    '<polygon points="68,98 80,90 80,96 68,104" fill="'+p.side+'" '+st+'/>' +
    '<polygon points="140,90 152,98 152,104 140,96" fill="'+p.side+'" '+st+'/>' +
    '<polygon points="70,100 150,100 150,107 70,107" fill="'+p.front+'" '+st+'/>' +
    '<polygon points="72,54 148,54 148,63 72,63" fill="'+p.side+'" '+st+'/>' +
    '<polygon points="70,50 79,50 66,121 57,121" fill="'+p.front+'" '+st+'/>' +
    '<polygon points="141,50 150,50 163,121 154,121" fill="'+p.front+'" '+st+'/>' +
    '<polygon points="62,46 84,33 136,33 158,46" fill="'+p.top+'" '+st+'/>' +
    '<polygon points="62,46 158,46 158,54 62,54" fill="'+p.front+'" '+st+'/>';
  }

  return '<svg class="icon-svg" aria-hidden="true" viewBox="0 0 220 136" style="background:linear-gradient(180deg,#243137 0%,#192226 100%);border-radius:8px;margin:6px 0">' +
   '<g stroke="rgba(160,205,205,.12)" stroke-width="1"><line x1="0" y1="108" x2="220" y2="108"/><line x1="0" y1="122" x2="220" y2="122"/></g>' +
   body +
  '</svg>';
 }

 // Gercek cm ve mm taksimatli 3D tezgah cetveli dokusu (pirinc/celik marangoz cetveli)
 function makeRulerMat(maxMm, isZAxis){
  const T = window.THREE;
  const W = 1024, H = 128;
  const cv = document.createElement('canvas');
  cv.width = W; cv.height = H;
  const g = cv.getContext('2d');
  // Mat pirinc-celik cetvel yuzeyi
  g.fillStyle = '#e7c96b';
  g.fillRect(0, 0, W, H);
  g.fillStyle = '#c9a644';
  g.fillRect(0, 0, W, 8);
  g.fillRect(0, H - 8, W, 8);

  const cmCount = Math.floor(maxMm / 10);
  const pxPerMm = W / Math.max(100, maxMm);
  const mmStep = maxMm > 1200 ? 5 : (maxMm > 700 ? 2 : 1);
  g.strokeStyle = '#181e1a';
  g.fillStyle = '#141916';

  for(let mm = 0; mm <= maxMm; mm += mmStep){
   const x = isZAxis ? (W - mm * pxPerMm) : (mm * pxPerMm);
   const is10Cm = mm % 100 === 0;
   const is5Cm = mm % 50 === 0;
   const is1Cm = mm % 10 === 0;
   const tickH = is10Cm ? 54 : (is5Cm ? 42 : (is1Cm ? 32 : (mm % 5 === 0 ? 22 : 14)));
   g.lineWidth = is10Cm ? 3.2 : (is1Cm ? 2.0 : 1.1);
   g.beginPath();
   g.moveTo(x, 0);
   g.lineTo(x, tickH);
   g.stroke();
  }

  // cm rakamlari (her 5 veya 10 cm'de okunakli)
  const lblStepCm = cmCount > 120 ? 20 : (cmCount > 60 ? 10 : 5);
  g.font = 'bold 34px monospace';
  g.textAlign = 'center';
  for(let cm = 0; cm <= cmCount; cm += lblStepCm){
   const x = isZAxis ? (W - cm * 10 * pxPerMm) : (cm * 10 * pxPerMm);
   const safeX = Math.max(24, Math.min(W - 28, x));
   g.fillText(String(cm), safeX, 98);
  }
  g.font = 'bold 24px monospace';
  g.textAlign = isZAxis ? 'left' : 'right';
  g.fillText('cm · mm', isZAxis ? 14 : W - 14, 112);

  const tex = new T.CanvasTexture(cv);
  tex.colorSpace = T.SRGBColorSpace;
  return new T.MeshStandardMaterial({ map: tex, roughness: 0.42, metalness: 0.25 });
 }

 function addBeamBetween(p1, p2, w, h, mat, parent){
  const T = window.THREE;
  const a = new T.Vector3(p1[0], p1[1], p1[2]);
  const b = new T.Vector3(p2[0], p2[1], p2[2]);
  const dir = new T.Vector3().subVectors(b, a);
  const len = Math.max(0.5, dir.length());
  const mid = new T.Vector3().addVectors(a, b).multiplyScalar(0.5);
  const mesh = activeScene.box(mid.x, mid.y, mid.z, w, len, h, mat, parent);
  const q = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), dir.normalize());
  mesh.quaternion.copy(q);
  return mesh;
 }

 // ADIM 1: Buyuk ham plakadan 3 mm bicak iziyle parcalari kesme (3D plaka gorunumu)
 function renderSheetCut3D(item, wood, braceWood){
  const stage = activeScene.stage;
  const benchY = 80;
  const isDone = !!stepDone[1];
  const Pf = window.TALAS.pafta;
  const sheetW = 2440, sheetH = 1220, kerf = 3;
  const layout = Pf ? Pf.computeLayout(item.parts, { sheetW, sheetH, kerf, trim: 10, lockGrain: true }) : null;
  const sh = layout && layout.sheets[0];

  const sc = 230 / sheetW; // ~230 birim x 115 birim tam tezgaha sigan buyuk plaka
  const pw = sheetW * sc, pd = sheetH * sc, pt = 2.6;
  const x0 = -pw / 2, z0 = -pd / 2;

  // Ham plaka zemini (artik alan koyu ahsap / tezgah kontrastli)
  activeScene.box(0, benchY + pt / 2, 0, pw, pt * 0.75, pd, activeScene.mats.darkMetal, stage);

  if(sh){
   sh.strips.forEach((st, sIdx) => {
    st.items.forEach((it, iIdx) => {
     const spreadX = isDone ? (iIdx * 1.4) : 0;
     const spreadZ = isDone ? (sIdx * 2.2) : 0;
     const px = x0 + (it.x + it.w / 2) * sc + spreadX;
     const pz = z0 + (it.y + it.h / 2) * sc + spreadZ;
     const mat = /^K/i.test(it.kod) ? braceWood : wood;
     activeScene.box(px, benchY + pt / 2 + (isDone ? 0.6 : 0.2), pz, Math.max(2, it.w * sc), pt, Math.max(2, it.h * sc), mat, stage);
    });
   });
   // Kirmizi 3 mm boyuna (rip) ve enine (crosscut) tezgah testere bicak kesim hatlari
   if(!isDone){
    sh.ripCuts.forEach(c => {
     const cz = z0 + c.y * sc;
     activeScene.box(0, benchY + pt + 0.35, cz, pw - 2, 0.55, 0.7, activeScene.mats.cutLine, stage);
    });
    sh.crossCuts.forEach(c => {
     const cx = x0 + c.x * sc;
     const cz = z0 + ((c.y1 + c.y2) / 2) * sc;
     activeScene.box(cx, benchY + pt + 0.35, cz, 0.6, 0.55, Math.max(2, (c.y2 - c.y1) * sc), activeScene.mats.warn, stage);
    });
   }
  }

  activeScene.setCallouts([
   {
    pos: [0, benchY + 12, -pd * 0.32],
    title: isDone ? '✓ Parçalar Plakadan Ayrıldı' : 'Ham Plaka 2440×1220 mm · 3 mm İz',
    sub: sh ? (sh.ripCuts.length + ' boyuna · ' + sh.crossCuts.length + ' enine kesim hattı') : '3 mm tezgâh testere izi',
    tone: isDone ? 'ok' : 'err'
   }
  ]);
  activeScene.render();
 }

 // ADIM 2: Iki Duzlemli (cm / mm) Tezgah Cetveli — Her parcayi tek tek yatirip olc!
 function renderRulerMeasure3D(item, wood, braceWood){
  const stage = activeScene.stage;
  const benchY = 80;
  const activeIdx = Math.max(0, Math.min(item.parts.length - 1, measuredPartIdx));
  const curP = item.parts[activeIdx];

  const maxBoy = Math.max(...item.parts.map(p => p.boy));
  const maxEn = Math.max(...item.parts.map(p => p.en));
  const rulerXMm = Math.ceil(Math.max(500, maxBoy + 60) / 100) * 100;
  const rulerZMm = Math.ceil(Math.max(300, maxEn + 50) / 100) * 100;
  // Tek ortak olcek (1:1 orantili — boy ve en bozulmaz!)
  const sc = Math.min(182 / rulerXMm, 68 / rulerZMm);
  const lenX = rulerXMm * sc;
  const lenZ = rulerZMm * sc;
  const ox = -104; // Sifir kosesi X (0 cm)
  const oz = 34;   // Sifir kosesi Z (0 cm)

  // 1) Iki duzlemli L-cetvel (X: Boy cm/mm, Z: En cm/mm)
  const rMatX = makeRulerMat(rulerXMm, false);
  const rMatZ = makeRulerMat(rulerZMm, true);
  activeScene.box(ox + lenX / 2, benchY + 0.55, oz + 5.2, lenX, 1.1, 9.6, rMatX, stage);
  const zRuler = activeScene.box(ox - 5.2, benchY + 0.55, oz - lenZ / 2, lenZ, 1.1, 9.6, rMatZ, stage);
  zRuler.rotation.y = Math.PI / 2;
  // Sifir (0,0) pirinc kose blogu
  activeScene.box(ox - 5.2, benchY + 0.65, oz + 5.2, 9.8, 1.3, 9.8, activeScene.mats.datum, stage);

  // 2) Secili parca cetvelin (0, 0) kosesine tam yapisik yatirilir!
  const pw = Math.max(4, curP.boy * sc);
  const pd = Math.max(2.6, curP.en * sc);
  const ph = Math.max(1.8, Math.min(6.0, curP.kalinlik * sc * 1.4));
  const matCur = /^K/i.test(curP.kod) ? braceWood : wood;
  activeScene.box(ox + pw / 2, benchY + ph / 2, oz - pd / 2, pw, ph, pd, matCur, stage);

  // Boy (X) ve En (Z) olcu lazer cizgileri cetvelin tam ilgili mm cizgisine iner!
  activeScene.line([ox + pw, benchY + ph + 0.4, oz - pd], [ox + pw, benchY + 1.3, oz + 10.2], 0x57f2a8, stage);
  activeScene.line([ox + pw, benchY + ph + 0.4, oz - pd], [ox - 10.2, benchY + 1.3, oz - pd], 0xffd166, stage);
  if(activeScene.dimArrow){
   activeScene.dimArrow([ox, benchY + ph + 1.6, oz + 12], [ox + pw, benchY + ph + 1.6, oz + 12], 0x57f2a8, stage);
   activeScene.dimArrow([ox - 12, benchY + ph + 1.6, oz], [ox - 12, benchY + ph + 1.6, oz - pd], 0xffd166, stage);
  }

  // 3) Diger kesik parcalar sag/arka bekleme alaninda — 3D uzerinden tiklayarak da cetvele yatirilabilir!
  let parkZ = -48;
  item.parts.forEach((p, idx) => {
   if(idx === activeIdx) return;
   const bw = Math.max(8, Math.min(54, p.boy * sc * 0.55));
   const bd = Math.max(3.2, Math.min(12, p.en * sc * 0.55));
   const bh = 2.0;
   const px = 98;
   const m = activeScene.box(px, benchY + bh / 2, parkZ, bw, bh, bd, /^K/i.test(p.kod) ? braceWood : wood, stage);
   activeScene.makeDraggable(m, {
    cursor: 'pointer',
    onClick: () => {
     measuredPartIdx = idx;
     if(window.TALAS.ses) window.TALAS.ses.play('pick');
     updateLegoCardDom(item);
     renderFurniture3D(item);
    }
   });
   parkZ += bd + 4.5;
  });

  activeScene.setCallouts([
   {
    pos: [ox + pw / 2, benchY + ph + 6, oz + 10],
    title: 'Boy: ' + fmtCmMm(curP.boy),
    sub: curP.kod + ' · ' + curP.ad + ' (' + curP.adet + '×)',
    tone: 'ok'
   },
   {
    pos: [ox - 12, benchY + ph + 6, oz - pd / 2],
    title: 'En: ' + fmtCmMm(curP.en),
    sub: 'Kalınlık: ' + fmtCmMm(curP.kalinlik),
    tone: 'warn'
   }
  ]);
  activeScene.render();
 }

 // ADIM 3 (Yatay Freze / Delikler), ADIM 4 (Kavela Takma), ADIM 5 (Aci / Verev Kesimi)
 function renderBenchPrep3D(item, wood, braceWood){
  const stage = activeScene.stage;
  const benchY = 80;
  const callouts = [];
  const isDone = !!stepDone[activeStep];
  const maxBoy = Math.max(...item.parts.map(p => p.boy));
  const sc = Math.min(0.105, 180 / Math.max(400, maxBoy));

  let curZ = -48;
  item.parts.forEach((p, idx) => {
   const bw = Math.max(14, p.boy * sc);
   const bd = Math.max(5, Math.min(22, p.en * sc));
   const bh = Math.max(2.0, Math.min(5.2, p.kalinlik * sc));
   const y = benchY + bh / 2;
   const xCenter = -102 + bw / 2;
   const mat = /^K/i.test(p.kod) ? braceWood : wood;
   const stackN = Math.min(3, p.adet);

   for(let k = 0; k < stackN; k++){
    activeScene.box(xCenter, y + k * (bh + 0.3), curZ, bw, bh, bd, mat, stage);
   }

   if(activeStep === 3){
    // Yatay freze / kavela delikleri
    for(const sx of [-1, 1]){
     const endX = xCenter + sx * (bw / 2 + 0.15);
     for(const fz of [-0.24, 0.24]){
      const hole = activeScene.cyl(endX, y + bh * 0.1, curZ + bd * fz, 0.65, 0.65, 0.6, isDone ? activeScene.mats.darkMetal : activeScene.mats.cutLine, stage, 14);
      hole.rotation.z = Math.PI / 2;
     }
    }
    if(idx === 0){
     callouts.push({
      pos: [xCenter + bw / 2, y + stackN * bh + 5, curZ],
      title: isDone ? 'Ø8 Delikler Açıldı ✓' : 'Yatay Freze · Ø8×22 mm',
      sub: 'Karşılıklı kavela yuvaları',
      tone: isDone ? 'ok' : 'warn'
     });
    }
   }else if(activeStep === 4){
    // Kavela takma
    const offset = isDone ? 1.3 : 5.5;
    for(const sx of [-1, 1]){
     const endX = xCenter + sx * (bw / 2 + offset);
     for(const fz of [-0.24, 0.24]){
      const pin = activeScene.cyl(endX, y + bh * 0.1, curZ + bd * fz, 0.58, 0.58, 3.8, isDone ? activeScene.mats.ok : activeScene.mats.warn, stage, 14);
      pin.rotation.z = Math.PI / 2;
     }
    }
    if(idx === 0){
     callouts.push({
      pos: [xCenter + bw / 2 + 3, y + stackN * bh + 5, curZ],
      title: isDone ? 'Ø8×40 Kavelalar Oturdu ✓' : 'Kavelaları Yuvalara Tak',
      sub: 'Yivli kayın kavela + D3 tutkal',
      tone: isDone ? 'ok' : 'warn'
     });
    }
   }else if(activeStep === 5){
    // Aci & verev kesimi
    const hasAng = p.aciSol && p.aciSol !== '90°';
    const markerMat = isDone ? activeScene.mats.ok : activeScene.mats.warn;
    for(const sx of [-1, 1]){
     const guide = activeScene.box(xCenter + sx * (bw / 2 - 0.8), y + stackN * bh * 0.5 + 0.5, curZ, 0.7, bh * stackN + 2.2, bd + 3, markerMat, stage);
     if(hasAng) guide.rotation.y = 0.22 * sx;
    }
    if((hasAng && callouts.length < 3) || idx === 0){
     callouts.push({
      pos: [xCenter + bw * 0.35, y + stackN * bh + 4.5, curZ],
      title: p.kod + ' · ' + p.aciSol + (isDone ? ' ✓' : ''),
      sub: p.egim,
      tone: isDone ? 'ok' : 'warn'
     });
    }
   }
   curZ += bd + 8.5;
  });

  activeScene.setCallouts(callouts.slice(0, 4));
  activeScene.render();
 }

 function renderFurniture3D(item){
  if(!activeScene || !item) return;
  activeScene.clearStage();
  const stage = activeScene.stage;
  const benchY = 80;
  const d = item.dims;
  const exp = (activeStep === 0 || activeStep >= 6) ? exploded * 14 : 0;

  if(!activeScene.webgl){
   activeScene.setFallbackInfo(item.code + ' · ' + item.name + '\nAdım ' + activeStep + ' / 8');
   return;
  }

  const ov = activeScene.getWoodOverride && activeScene.getWoodOverride();
  const wood = (ov && activeScene.mats[ov]) || activeScene.mats[item.woodMat] || activeScene.mats.pine;
  const braceWood = activeScene.mats.oak === wood ? activeScene.mats.dark : activeScene.mats.oak;
  const ghostMat = activeScene.mats.ghostTarget;

  if(activeStep === 1){ renderSheetCut3D(item, wood, braceWood); return; }
  if(activeStep === 2){ renderRulerMeasure3D(item, wood, braceWood); return; }
  if(activeStep >= 3 && activeStep <= 5){ renderBenchPrep3D(item, wood, braceWood); return; }

  // Adim 0 (Tam), 6 (Yan Cerceve), 7 (Gergiler), 8 (Tabla/Basamaklar)
  const frameSolid = activeStep === 0 || activeStep > 6 || (activeStep === 6 && !!stepDone[6]);
  const showFrame = true;
  const braceSolid = activeStep === 0 || activeStep > 7 || (activeStep === 7 && !!stepDone[7]);
  const showBrace = activeStep === 0 || activeStep >= 7;
  const topSolid = activeStep === 0 || (activeStep === 8 && !!stepDone[8]);
  const showTop = activeStep === 0 || activeStep >= 8;

  const fMat = frameSolid ? wood : ghostMat;
  const fBraceMat = frameSolid ? braceWood : ghostMat;
  const bMat = braceSolid ? braceWood : ghostMat;
  const bWoodMat = braceSolid ? wood : ghostMat;
  const tMat = topSolid ? wood : ghostMat;
  const topLift = (activeStep === 8 && !topSolid) ? 16 : exp;
  const frameExp = (activeStep === 6 && !frameSolid) ? 10 : exp;

  const S = item.category === 'kanepe' ? 0.088 : (item.category === 'masa' ? (d.w > 1800 ? 0.082 : 0.098) : 0.138);
  const W = d.w * S, D = d.d * S, H = d.h * S;
  const callouts = [];

  if(item.id === 'ceviz_kanepe'){
   // TK-01 · Ceviz Iskeletli Modern Kanepe (on & arka gorunume sadik gercekci 3D kurgu)
   const legH = 180 * S;         // yerden taban kirisi altina yukseklik
   const railH = 56 * S;         // alt uzun/yan ceviz kiris yuksekligi
   const railY = benchY + legH + railH / 2;
   const postH = 585 * S;        // kose dikmeleri (A01) ve arka orta dikme (A02) yuksekligi
   const postT = 42 * S;
   const lx = W / 2 - postT / 2;
   const lz = D / 2 - postT / 2;
   const armBarY = benchY + 415 * S; // cikintili yan kolcak bari (K03) yuksekligi
   const backBotY = benchY + 275 * S;
   const backTopY = benchY + 565 * S;
   const backH = backTopY - backBotY;

   const linenMat = new THREE.MeshStandardMaterial({ color: 0xd8cfc2, roughness: 0.88, metalness: 0.0 });
   const linenLightMat = new THREE.MeshStandardMaterial({ color: 0xe3dbd0, roughness: 0.86, metalness: 0.0 });
   const pillowDarkMat = new THREE.MeshStandardMaterial({ color: 0x8a694c, roughness: 0.90, metalness: 0.0 });
   const pillowWarmMat = new THREE.MeshStandardMaterial({ color: 0xb79b7e, roughness: 0.88, metalness: 0.0 });

   // ADIM 6: Yan cerceve & taban iskeleti (4 kose dikmesi A01, 5. arka orta ayak A02, taban kirisleri K01/K02, cikintili kolcak bari K03)
   if(showFrame){
    for(const sx of [-1, 1]){
     const xSide = sx * (lx + frameExp * 0.45);
     for(const sz of [-1, 1]){
      const zCorner = sz * (lz + frameExp * 0.25);
      addBeamBetween([xSide, benchY, zCorner], [xSide, benchY + legH + 2, zCorner], postT * 0.68, postT * 0.72, fMat, stage);
      activeScene.box(xSide, benchY + legH + (postH - legH) / 2, zCorner, postT * 0.92, postH - legH, postT * 0.95, fMat, stage);
     }
     activeScene.box(xSide, railY, 0, postT * 0.78, railH, D - postT * 0.8, fMat, stage);
     // Imza cikintili kolcak bari (K03 — onden ve arkadan +45 mm cikintili!)
     activeScene.box(xSide + sx * (postT * 0.45), armBarY, 0, postT * 0.65, 36 * S, D + 90 * S, fBraceMat, stage);
    }
    // 5. Orta Arka Destek Ayagi & Dikmesi (A02 — arka panelleri ikiye bolen orta dikme!)
    addBeamBetween([0, benchY, -lz - frameExp * 0.25], [0, benchY + legH + 2, -lz - frameExp * 0.25], postT * 0.72, postT * 0.72, fMat, stage);
    activeScene.box(0, benchY + legH + (postH - legH) / 2, -lz - frameExp * 0.25, postT * 0.86, postH - legH, postT * 0.92, fMat, stage);
    // On ve arka uzun ceviz taban kirisleri (K01)
    activeScene.box(0, railY, lz + frameExp * 0.25, W - postT * 0.8, railH, postT * 0.78, fMat, stage);
    activeScene.box(0, railY, -lz - frameExp * 0.25, W - postT * 0.8, railH, postT * 0.78, fMat, stage);
   }

   // ADIM 7: Ic oturma destek latalari (K05) + Arka ust baglanti kirisleri (K04) + 2 Arka masif ceviz paneli (P01)
   if(showBrace){
    for(const fx of [-0.34, -0.17, 0, 0.17, 0.34]){
     activeScene.box(fx * (W - postT * 2), railY + 0.3, 0, 38 * S, 42 * S, D - postT * 2.2, bMat, stage);
    }
    const bayW = (W - postT * 3) / 2 - 0.5;
    for(const sx of [-1, 1]){
     const bx = sx * (bayW / 2 + postT * 0.52);
     activeScene.box(bx, backTopY - 1.2, -lz - frameExp * 0.15, bayW, 32 * S, 28 * S, bMat, stage);
     activeScene.box(bx, (backBotY + backTopY) / 2, -lz - frameExp * 0.15, bayW, backH - 1.0, 22 * S, bWoodMat, stage);
    }
   }

   // ADIM 8: Keten oturma, kolcak & sirt minderleri + kirlentler (tamamlanmis gorunum!)
   if(showTop){
    const cMat = topSolid ? linenMat : ghostMat;
    const cLight = topSolid ? linenLightMat : ghostMat;
    const pDark = topSolid ? pillowDarkMat : ghostMat;
    const pWarm = topSolid ? pillowWarmMat : ghostMat;
    const armCushW = 165 * S;
    const armCushH = 380 * S;
    const innerSpanW = W - postT * 2 - armCushW * 2 - 1.2;
    const seatBaseY = benchY + legH + railH + topLift * 0.55;
    const seatH = 185 * S;
    const seatD = D - postT * 2 - 16 * S;

    for(const sx of [-1, 1]){
     const ax = sx * (W / 2 - postT - armCushW / 2 - 0.4);
     activeScene.box(ax, seatBaseY + armCushH / 2 - 2.0, 1.0, armCushW, armCushH, seatD + 2.0, cMat, stage);
    }
    const halfSeatW = innerSpanW / 2 - 0.6;
    for(const sx of [-1, 1]){
     activeScene.box(sx * (halfSeatW / 2 + 0.5), seatBaseY + seatH / 2, 4.0, halfSeatW, seatH, seatD - 4.0, cLight, stage);
    }
    const backCushH = 340 * S;
    const backCushD = 175 * S;
    for(const sx of [-1, 1]){
     activeScene.box(sx * (halfSeatW / 2 + 0.5), seatBaseY + seatH * 0.72 + backCushH / 2, -lz + postT + backCushD / 2 + 0.8, halfSeatW, backCushH, backCushD, cMat, stage);
    }
    if(topSolid){
     const p1 = activeScene.box(-halfSeatW * 0.74, seatBaseY + seatH + 13.5, -lz + postT + backCushD + 5.5, 29, 27, 8.5, cLight, stage);
     p1.rotation.y = 0.28; p1.rotation.x = -0.22;
     const p2 = activeScene.box(-halfSeatW * 0.40, seatBaseY + seatH + 12.0, -lz + postT + backCushD + 8.5, 26, 24, 8.0, pDark, stage);
     p2.rotation.y = 0.16; p2.rotation.x = -0.24;
     const p3 = activeScene.box(-halfSeatW * 0.08, seatBaseY + seatH + 8.5, -lz + postT + backCushD + 11.5, 24, 15, 7.2, pWarm, stage);
     p3.rotation.y = 0.06; p3.rotation.x = -0.20;
     const p4 = activeScene.box(halfSeatW * 0.56, seatBaseY + seatH + 12.2, -lz + postT + backCushD + 7.5, 27, 25, 8.0, pDark, stage);
     p4.rotation.y = -0.18; p4.rotation.x = -0.22;
     const p5 = activeScene.box(halfSeatW * 0.34, seatBaseY + seatH + 11.5, -lz + postT + backCushD + 11.0, 25, 23, 7.6, cLight, stage);
     p5.rotation.y = -0.12; p5.rotation.x = -0.24;
    }
   }

  }else if(item.category === 'masa'){
   const T = (d.topT || 28) * S, B = (d.legB || 55) * S, E = (d.overhang || 45) * S;
   const legH = H - T, lx = W / 2 - E - B / 2, lz = D / 2 - E - B / 2;
   const splayDx = Math.sin((d.splayDeg || 0) * Math.PI / 180) * legH;

   if(showTop) activeScene.box(0, benchY + legH + T / 2 + topLift, 0, W, T, D, tMat, stage);

   if(item.id === 'banket_masa'){
    const topZ = lz * 0.62, botZ = lz + splayDx * 0.45;
    for(const sx of [-1, 1]){
     const x = sx * (lx + frameExp * 0.45);
     if(showFrame){
      addBeamBetween([x, benchY, -botZ], [x, benchY + legH, -topZ], B * 0.85, B * 0.95, fMat, stage);
      addBeamBetween([x, benchY, botZ], [x, benchY + legH, topZ], B * 0.85, B * 0.95, fMat, stage);
      addBeamBetween([x, benchY + legH - 4, -topZ - 2], [x, benchY + legH - 4, topZ + 2], 3.2, 7.2, fBraceMat, stage);
     }
     if(showBrace){
      const lowY = benchY + 170 * S, lowZ = topZ + (botZ - topZ) * (1 - 170 / (d.h - d.topT));
      addBeamBetween([x, lowY, -lowZ], [x, lowY, lowZ], 3.2, 6.2, bMat, stage);
     }
    }
    if(showBrace){
     activeScene.box(0, benchY + legH - 4, 0, lx * 2 + frameExp * 0.5, 7.0, 3.4, bWoodMat, stage);
     activeScene.box(0, benchY + 170 * S, 0, lx * 2 + frameExp * 0.5, 6.4, 3.4, bWoodMat, stage);
    }
   }else{
    const railH = Math.max(4.5, 72 * S);
    const rx = lx - splayDx * 0.35 + frameExp * 0.3, rz = lz - splayDx * 0.35 + frameExp * 0.3;
    if(showFrame){
     for(const sx of [-1, 1]) for(const sz of [-1, 1]){
      addBeamBetween([sx * (lx + splayDx * 0.5 + frameExp * 0.4), benchY, sz * (lz + splayDx * 0.5 + frameExp * 0.4)], [sx * (lx - splayDx * 0.4 + frameExp * 0.4), benchY + legH, sz * (lz - splayDx * 0.4 + frameExp * 0.4)], B, B, fMat, stage);
     }
     for(const sz of [-1, 1]) activeScene.box(0, benchY + legH - railH / 2, sz * rz, Math.max(4, rx * 2 - B * 0.6), railH, 2.2, fMat, stage);
     for(const sx of [-1, 1]) activeScene.box(sx * rx, benchY + legH - railH / 2, 0, 2.2, railH, Math.max(4, rz * 2 - B * 0.6), fMat, stage);
    }
    if(showBrace){
     const brOff = Math.min(10, rx * 0.25);
     for(const sx of [-1, 1]) for(const sz of [-1, 1]){
      addBeamBetween([sx * (rx - brOff), benchY + legH - railH / 2, sz * (rz - 1.5)], [sx * (rx - 1.5), benchY + legH - railH / 2, sz * (rz - brOff)], 2.2, railH * 0.72, bMat, stage);
     }
     if(item.id === 'atolye_masa'){
      const lowY = benchY + 180 * S;
      for(const sx of [-1, 1]) activeScene.box(sx * lx, lowY, 0, 2.6, 5.2, Math.max(4, lz * 2 - B), bMat, stage);
      activeScene.box(0, lowY, 0, Math.max(4, lx * 2 - B), 5.4, 2.6, bWoodMat, stage);
     }
    }
   }

  }else if(item.category === 'sandalye'){
   const seatH = (d.seatH || 450) * S, seatD = (d.seatD || 385) * S, legB = 36 * S;
   const lx = W / 2 - legB / 2, lz = seatD / 2 - legB / 2;
   const tiltRad = (d.backTiltDeg || 6) * Math.PI / 180;
   const backShiftTop = Math.sin(tiltRad) * (H - seatH), backShiftBot = Math.sin(tiltRad) * (seatH * 0.45);
   const lowY = benchY + 150 * S;

   if(showTop) activeScene.box(0, benchY + seatH + topLift * 0.8, 0, W, 2.6, seatD, tMat, stage);
   for(const sx of [-1, 1]){
    const x = sx * (lx + frameExp * 0.35);
    if(showFrame){
     addBeamBetween([x, benchY, lz + frameExp * 0.3], [x, benchY + seatH, lz + frameExp * 0.3], legB, legB, fMat, stage);
     addBeamBetween([x, benchY, -lz - backShiftBot - frameExp * 0.3], [x, benchY + seatH, -lz - frameExp * 0.3], legB, legB * 0.9, fMat, stage);
     addBeamBetween([x, benchY + seatH, -lz - frameExp * 0.3], [x, benchY + H, -lz - backShiftTop - frameExp * 0.3], legB, legB * 0.85, fMat, stage);
     addBeamBetween([x, benchY + seatH - 4.2, lz + frameExp * 0.3], [x, benchY + seatH - 4.2, -lz - frameExp * 0.3], 2.2, 5.4, fMat, stage);
    }
    if(showBrace){
     const backLowZ = -lz - backShiftBot * (1 - 150 / (d.seatH || 450)) - frameExp * 0.3;
     addBeamBetween([x, lowY, lz + frameExp * 0.3], [x, lowY, backLowZ], 2.0, 3.2, bMat, stage);
    }
   }
   if(showFrame){
    activeScene.box(0, benchY + seatH - 4.2, lz + frameExp * 0.3, lx * 2, 5.4, 2.2, fMat, stage);
    activeScene.box(0, benchY + seatH - 4.2, -lz - frameExp * 0.3, lx * 2, 5.4, 2.2, fMat, stage);
   }
   if(showBrace){
    if(item.id === 'hafif_sandalye') activeScene.box(0, lowY, 0, lx * 2, 3.0, 2.0, bMat, stage);
    else{
     activeScene.box(0, lowY, lz + frameExp * 0.3, lx * 2, 3.0, 2.0, bMat, stage);
     const backLowZ = -lz - backShiftBot * (1 - 150 / (d.seatH || 450)) - frameExp * 0.3;
     activeScene.box(0, lowY, backLowZ, lx * 2, 3.0, 2.0, bMat, stage);
    }
    const topZ = -lz - backShiftTop - frameExp * 0.3, lowBackZ = -lz - backShiftTop * 0.15 - frameExp * 0.3;
    if(item.id === 'capraz_sandalye'){
     activeScene.box(0, benchY + H - 4, topZ, lx * 2, 4.6, 2.0, bWoodMat, stage);
     activeScene.box(0, benchY + seatH + 9, lowBackZ, lx * 2, 4.2, 2.0, bWoodMat, stage);
     addBeamBetween([-lx + 1, benchY + seatH + 10, lowBackZ], [lx - 1, benchY + H - 5, topZ], 2.8, 1.8, bMat, stage);
     addBeamBetween([lx - 1, benchY + seatH + 10, lowBackZ], [-lx + 1, benchY + H - 5, topZ], 2.8, 1.8, bMat, stage);
    }else if(item.id === 'yuksek_sandalye'){
     activeScene.box(0, benchY + H - 5, topZ, lx * 2, 5.2, 2.0, bWoodMat, stage);
     activeScene.box(0, benchY + seatH + 10, lowBackZ, lx * 2, 4.2, 2.0, bWoodMat, stage);
     for(const fx of [-0.55, 0, 0.55]) addBeamBetween([fx * lx, benchY + seatH + 10, lowBackZ], [fx * lx, benchY + H - 5, topZ], 3.2, 1.8, bMat, stage);
    }else{
     const count = item.id === 'hafif_sandalye' ? 3 : 2;
     for(let i = 0; i < count; i++){
      const frac = count === 3 ? (0.28 + i * 0.31) : (0.42 + i * 0.44);
      activeScene.box(0, benchY + seatH + (H - seatH) * frac, -lz - backShiftTop * frac - frameExp * 0.3, lx * 2, 5.2, 2.0, bWoodMat, stage);
     }
    }
   }

  }else if(item.id === 'basamakli_tabure'){
   const topT = 3.0, legW = 3.4, legD = 5.4, lx = W * 0.42 + frameExp * 0.3;
   const topFrontZ = D * 0.14, topBackZ = -D * 0.30;
   const splayZ = Math.tan(7 * Math.PI / 180) * (H - topT);
   const botFrontZ = topFrontZ + splayZ, botBackZ = topBackZ - splayZ;
   const midFrac = 0.46, lowFrac = 0.22;
   const midY = benchY + (H - topT) * midFrac, lowY = benchY + (H - topT) * lowFrac;
   const midFrontZ = botFrontZ + (topFrontZ - botFrontZ) * midFrac;
   const midBackZ = botBackZ + (topBackZ - botBackZ) * midFrac;
   const lowBackZ = botBackZ + (topBackZ - botBackZ) * lowFrac;

   if(showTop){
    activeScene.box(0, benchY + H - topT / 2 + topLift * 0.9, (topFrontZ + topBackZ) / 2, W, topT, (topFrontZ - topBackZ) + 12, tMat, stage);
    activeScene.box(0, midY + topT * 0.95 + topLift * 0.5, midFrontZ + 5.5, W * 0.92, topT, 20, tMat, stage);
   }
   for(const sx of [-1, 1]){
    const x = sx * lx;
    if(showFrame){
     addBeamBetween([x, benchY, botFrontZ], [x, benchY + H - topT, topFrontZ], legW, legD, fMat, stage);
     addBeamBetween([x, benchY, botBackZ], [x, benchY + H - topT, topBackZ], legW, legD, fMat, stage);
     addBeamBetween([x, benchY + H - topT - 3.6, topBackZ], [x, benchY + H - topT - 3.6, topFrontZ], 2.8, 5.4, fBraceMat, stage);
     addBeamBetween([x, midY, midBackZ], [x, midY, midFrontZ + 12], 2.8, 5.4, fBraceMat, stage);
    }
   }
   if(showBrace){
    activeScene.box(0, benchY + H - topT - 3.6, topFrontZ, lx * 2, 5.2, 2.6, bMat, stage);
    activeScene.box(0, benchY + H - topT - 3.6, topBackZ, lx * 2, 5.2, 2.6, bMat, stage);
    activeScene.box(0, lowY, lowBackZ, lx * 2, 5.6, 2.6, bMat, stage);
    activeScene.box(0, midY, midBackZ, lx * 2, 5.2, 2.6, bMat, stage);
   }

  }else if(item.id === 'ucgen_tabure'){
   const r = (d.seatDia || 340) * S * 0.5, topT = 3.0;
   const rTop = r * 0.62 + frameExp * 0.35, rBot = rTop + Math.tan(8 * Math.PI / 180) * (H - topT);
   const lowFrac = 0.34, topRailY = benchY + H - topT - 3.5, lowRailY = benchY + (H - topT) * lowFrac;
   const rLow = rBot + (rTop - rBot) * lowFrac;

   if(showTop) activeScene.cyl(0, benchY + H - topT / 2 + topLift * 0.85, 0, r, r, topT, tMat, stage, 28);
   const topPts = [], lowPts = [];
   for(let i = 0; i < 3; i++){
    const a = (i * 120 - 90) * Math.PI / 180;
    const tx = Math.cos(a) * rTop, tz = Math.sin(a) * rTop;
    const bx = Math.cos(a) * rBot, bz = Math.sin(a) * rBot;
    if(showFrame) addBeamBetween([bx, benchY, bz], [tx, benchY + H - topT, tz], 3.8, 3.2, fMat, stage);
    topPts.push([tx, topRailY, tz]);
    lowPts.push([Math.cos(a) * rLow, lowRailY, Math.sin(a) * rLow]);
   }
   for(let i = 0; i < 3; i++){
    const j = (i + 1) % 3;
    if(showFrame) addBeamBetween(topPts[i], topPts[j], 2.4, 4.6, fBraceMat, stage);
    if(showBrace) addBeamBetween(lowPts[i], lowPts[j], 2.4, 3.6, bMat, stage);
   }

  }else if(item.id === 'bar_tabure'){
   const seatH = (d.seatH || 630) * S, seatD = (d.seatD || 360) * S, legB = 38 * S;
   const lx = W / 2 - legB / 2, lz = seatD / 2 - legB / 2;
   const tiltRad = 5 * Math.PI / 180;
   const shiftTop = Math.sin(tiltRad) * (H - seatH), shiftBot = Math.sin(tiltRad) * (seatH * 0.35);
   const lowFB = benchY + 210 * S, lowLR = benchY + 245 * S;

   if(showTop) activeScene.box(0, benchY + seatH + topLift * 0.7, 0, W, 2.8, seatD, tMat, stage);
   for(const sx of [-1, 1]){
    const x = sx * (lx + frameExp * 0.35);
    if(showFrame){
     addBeamBetween([x, benchY, lz + frameExp * 0.3], [x, benchY + seatH, lz + frameExp * 0.3], legB, legB, fMat, stage);
     addBeamBetween([x, benchY, -lz - shiftBot - frameExp * 0.3], [x, benchY + seatH, -lz - frameExp * 0.3], legB, legB, fMat, stage);
     addBeamBetween([x, benchY + seatH, -lz - frameExp * 0.3], [x, benchY + H, -lz - shiftTop - frameExp * 0.3], legB, legB * 0.85, fMat, stage);
     addBeamBetween([x, benchY + seatH - 4.4, lz + frameExp * 0.3], [x, benchY + seatH - 4.4, -lz - frameExp * 0.3], 2.4, 5.6, fMat, stage);
    }
    if(showBrace){
     const bZ = -lz - shiftBot * (1 - 245 / 630) - frameExp * 0.3;
     addBeamBetween([x, lowLR, lz + frameExp * 0.3], [x, lowLR, bZ], 2.4, 3.8, bMat, stage);
    }
   }
   if(showFrame){
    activeScene.box(0, benchY + seatH - 4.4, lz + frameExp * 0.3, lx * 2, 5.6, 2.4, fMat, stage);
    activeScene.box(0, benchY + seatH - 4.4, -lz - frameExp * 0.3, lx * 2, 5.6, 2.4, fMat, stage);
   }
   if(showBrace){
    activeScene.box(0, lowFB, lz + frameExp * 0.3, lx * 2, 4.0, 2.6, bMat, stage);
    activeScene.box(0, lowFB, -lz - shiftBot * (1 - 210 / 630) - frameExp * 0.3, lx * 2, 3.8, 2.4, bMat, stage);
    for(const f of [0.42, 0.84]) activeScene.box(0, benchY + seatH + (H - seatH) * f, -lz - shiftTop * f - frameExp * 0.3, lx * 2, 5.4, 2.0, bWoodMat, stage);
   }

  }else{
   const T = (d.topT || 24) * S, B = (d.legB || 34) * S;
   const lxTop = W * 0.36 + frameExp * 0.3, lzTop = D * 0.36 + frameExp * 0.3;
   const sp = Math.tan((d.splayDeg || 4) * Math.PI / 180) * (H - T);
   const lxBot = lxTop + sp, lzBot = lzTop + sp;
   const lowFrac = 0.32, lowY = benchY + (H - T) * lowFrac;
   const lxLow = lxBot + (lxTop - lxBot) * lowFrac, lzLow = lzBot + (lzTop - lzBot) * lowFrac;

   if(showTop) activeScene.box(0, benchY + H - T / 2 + topLift * 0.85, 0, W, T, D, tMat, stage);
   if(showFrame){
    for(const sx of [-1, 1]) for(const sz of [-1, 1]) addBeamBetween([sx * lxBot, benchY, sz * lzBot], [sx * lxTop, benchY + H - T, sz * lzTop], B, B, fMat, stage);
    for(const s of [-1, 1]){
     activeScene.box(0, benchY + H - T - 4.0, s * lzTop, lxTop * 2, 4.8, 2.2, fMat, stage);
     activeScene.box(s * lxTop, benchY + H - T - 4.0, 0, 2.2, 4.8, lzTop * 2, fMat, stage);
    }
   }
   if(showBrace){
    for(const s of [-1, 1]){
     activeScene.box(0, lowY, s * lzLow, lxLow * 2, 3.4, 2.2, bMat, stage);
     activeScene.box(s * lxLow, lowY + 2.4, 0, 2.2, 3.4, lzLow * 2, bMat, stage);
    }
   }
  }

  const curStepObj = getBuildSteps(item)[activeStep];
  callouts.push({
   pos: [0, benchY + H + topLift + 6, 0],
   title: item.code + ' · ' + (activeStep === 0 ? (d.w + '×' + d.d + '×' + d.h + ' mm') : curStepObj.title),
   sub: activeStep === 0 ? item.keyAngle : (stepDone[activeStep] ? '✓ Uygulandı' : 'Sarı hayalet parçaları yerleştirmek için düğmeye bas'),
   tone: (activeStep === 0 || stepDone[activeStep]) ? 'ok' : 'warn'
  });

  if(activeScene.dimArrow){
   activeScene.dimArrow([-W / 2, benchY + 1.2, D / 2 + 12], [W / 2, benchY + 1.2, D / 2 + 12], 0xf6ce52, stage);
  }
  activeScene.setCallouts(callouts);
  activeScene.render();
 }

 function renderPrintableManual(item){
  const cost = window.TALAS.maliyet ? window.TALAS.maliyet.calculate(item.parts, { woodMat: item.woodMat, hardware: item.hardware }) : null;
  const pSteps = getBuildSteps(item);
  return '<h1>TALAŞ Adım Adım Yapım Kılavuzu · ' + esc(item.code) + ' ' + esc(item.name) + '</h1>' +
   '<p><strong>Ölçüler:</strong> ' + item.dims.w + ' × ' + item.dims.d + ' × ' + item.dims.h + ' mm · <strong>Ahşap:</strong> ' + esc(cost ? cost.woodName : item.wood) + '</p>' +
   (cost ? '<p><strong>Hacim &amp; Maliyet:</strong> Net ' + window.TALAS.maliyet.fmtM3(cost.netM3) + ' · %' + cost.wastePct + ' fireli ' + window.TALAS.maliyet.fmtM3(cost.grossM3) + ' · <strong>Tahmini Toplam: ' + window.TALAS.maliyet.fmtTL(cost.totalCost) + '</strong></p>' : '') +
   '<h3>Parça Listesi</h3><table><tr><th>Kod</th><th>Parça</th><th>Adet</th><th>Boy × En × Kalınlık</th><th>Açı</th></tr>' +
   item.parts.map(p => '<tr><td>'+esc(p.kod)+'</td><td>'+esc(p.ad)+'</td><td>'+p.adet+'</td><td>'+fmtCmMm(p.boy)+' × '+fmtCmMm(p.en)+' × '+p.kalinlik+' mm</td><td>'+esc(p.aciSol)+'</td></tr>').join('') +
   '</table><h3>Sıralı Yapım Adımları</h3><ol>' + pSteps.slice(1).map(s => '<li><strong>' + esc(s.title) + ':</strong> ' + esc(s.instruction) + '</li>').join('') + '</ol>' +
   '<p><strong>Güvenlik:</strong> ' + esc(item.safety) + '</p>';
 }

 function updateLegoCardDom(item){
  const pSteps = getBuildSteps(item);
  const cur = pSteps[activeStep] || pSteps[0];
  const isDone = !!stepDone[activeStep];

  const hud = document.getElementById('lib-hud');
  if(hud) hud.textContent = item.code + ' · ' + (activeStep === 0 ? 'Tam Gösterim' : 'Adım ' + activeStep + '/8 · ' + cur.title);

  const cardHost = document.getElementById('lego-card-host');
  if(cardHost){
   const isRulerStep = activeStep === 2;
   const curP = isRulerStep ? item.parts[Math.max(0, Math.min(item.parts.length - 1, measuredPartIdx))] : null;

   cardHost.innerHTML =
    '<div class="line" style="justify-content:space-between;align-items:center">' +
     '<div class="line" style="gap:8px">' +
      '<span class="lego-step-num">' + (activeStep === 0 ? '★' : activeStep) + '</span>' +
      '<div><small>' + (activeStep === 0 ? 'ÖN İNCELEME' : 'ADIM ' + activeStep + ' / 8') + '</small><h3 style="margin:0;color:#fff">' + esc(cur.title) + '</h3></div>' +
     '</div>' +
    '</div>' +
    '<p style="margin:0;font-size:13.5px;color:#e3ece6;line-height:1.45">' + esc(cur.instruction) + '</p>' +

    (isRulerStep && curP
     ? '<div class="live-readout" style="margin:2px 0">' +
        '📏 Cetvelde: <strong>' + esc(curP.kod + ' · ' + curP.ad) + '</strong> (' + curP.adet + ' adet)<br>' +
        'Boy: <strong style="color:#6bf0a8">' + fmtCmMm(curP.boy) + '</strong> · En: <strong style="color:#ffd27d">' + fmtCmMm(curP.en) + '</strong> · Kal: ' + fmtCmMm(curP.kalinlik) +
       '</div>' +
       '<div class="lego-parts">' +
        item.parts.map((p, idx) =>
         '<button type="button" class="step-pill-btn' + (idx === measuredPartIdx ? ' active' : '') + '" data-measure-part="' + idx + '">' + esc(p.kod + ' · ' + p.ad) + '</button>'
        ).join('') +
       '</div>'
     : '<div class="lego-parts">' +
        cur.chips.map(c => '<span class="lego-chip"><b>' + esc(c.qty) + '</b> ' + esc(c.name) + ' <small style="color:#9fc4b2">(' + esc(c.size) + ')</small></span>').join('') +
       '</div>') +

    '<button type="button" class="lego-action' + (isDone ? ' is-done' : '') + '" id="lego-do-btn">' + esc(isDone ? cur.doneLabel : cur.actionLabel) + '</button>' +

    ((activeStep === 0 || activeStep === 1)
     ? '<button type="button" class="btn-sm" id="skip-to-ruler" style="width:100%">⏭ Plaka Kesimini Geç · Kesik Parçaları Cetvele Yatır →</button>'
     : '') +

    '<div class="line" style="justify-content:space-between">' +
     '<button type="button" class="btn-sm" id="stp-prev"' + (activeStep <= 0 ? ' disabled' : '') + '>◀ Önceki</button>' +
     '<button type="button" class="btn-sm" id="stp-next">' + (activeStep < 8 ? 'İleri ▶' : '↺ Başa Dön') + '</button>' +
    '</div>';

   cardHost.querySelectorAll('[data-measure-part]').forEach(btn => {
    btn.addEventListener('click', () => {
     measuredPartIdx = Number(btn.dataset.measurePart);
     if(window.TALAS.ses) window.TALAS.ses.play('pick');
     updateLegoCardDom(item);
     renderFurniture3D(item);
    });
   });

   const skipBtn = document.getElementById('skip-to-ruler');
   if(skipBtn) skipBtn.addEventListener('click', () => goStep(2));

   const doBtn = document.getElementById('lego-do-btn');
   if(doBtn){
    doBtn.addEventListener('click', () => {
     if(activeStep === 0){ goStep(1); return; }
     if(activeStep === 2){
      stepDone[2] = true;
      if(window.TALAS.ses) window.TALAS.ses.play('ok');
      goStep(3);
      return;
     }
     if(!stepDone[activeStep]){
      stepDone[activeStep] = true;
      if(window.TALAS.ses) window.TALAS.ses.play(cur.sound || 'snap');
      if(activeScene){
       if(activeStep === 1 || activeStep === 5) activeScene.burstSawdust([0, 86, 0], 24);
       else if(activeStep >= 4) activeScene.pulseSnap([0, 86, 0], 0x45d48a);
      }
      updateLegoCardDom(item);
      renderFurniture3D(item);
     }else{
      goStep(activeStep < 8 ? activeStep + 1 : 0);
     }
    });
   }
   document.getElementById('stp-prev').addEventListener('click', () => goStep(activeStep - 1));
   document.getElementById('stp-next').addEventListener('click', () => goStep(activeStep < 8 ? activeStep + 1 : 0));
  }

  hostEl.querySelectorAll('[data-step-idx]').forEach(b => {
   const i = Number(b.dataset.stepIdx);
   b.classList.toggle('active', i === activeStep);
   b.classList.toggle('is-done', !!stepDone[i] && i !== activeStep);
  });
 }

 function goStep(idx){
  const item = selectedId ? window.TALAS.kutuphane.getById(selectedId) : null;
  if(!item) return;
  activeStep = Math.max(0, Math.min(8, idx));
  if(window.TALAS.ses) window.TALAS.ses.play('tick');
  if(activeScene){
   if(activeStep === 1 || activeStep === 2){
    // Plaka kesimi ve iki duzlemli cetvel olcumunde ust-egimli net tezgah acisina gec!
    activeScene.focus({ x: 0, y: 84, z: 0, dist: 235, angle: 0.08, elev: 1.02 });
   }else{
    const camDist = item.category === 'kanepe' ? 255 : (item.category === 'masa' ? 235 : 175);
    const camY = item.category === 'kanepe' ? 106 : (item.category === 'masa' ? 112 : 110);
    activeScene.focus({ x: 0, y: camY, z: 0, dist: camDist, angle: 0.52, elev: 0.32 });
   }
  }
  updateLegoCardDom(item);
  renderFurniture3D(item);
 }

 function renderDetail(item){
  const pSteps = getBuildSteps(item);
  const cost = window.TALAS.maliyet ? window.TALAS.maliyet.calculate(item.parts, { woodMat: item.woodMat, hardware: item.hardware }) : null;

  hostEl.innerHTML =
   '<div class="workshop-shell">' +
    '<div class="ws-topbar">' +
     '<div class="ws-title">' +
      '<button type="button" class="btn-dark" id="lib-back">← Kütüphane</button>' +
      '<span><strong>' + esc(item.code) + ' · ' + esc(item.name) + '</strong> <small>(' + item.dims.w + '×' + item.dims.d + '×' + item.dims.h + ' mm)</small></span>' +
     '</div>' +
     '<div class="ws-cams">' +
      '<button type="button" class="cam-btn active" id="lib-labels">Etiketler</button>' +
      '<button type="button" class="cam-btn" id="lib-measure">📏 Metre</button>' +
      '<button type="button" class="cam-btn" id="lib-xray">🔍 Röntgen</button>' +
      '<button type="button" class="cam-btn" id="lib-reset" title="Sıfırla (R)">↺</button>' +
      '<button type="button" class="cam-btn" id="lib-zin">+</button>' +
      '<button type="button" class="cam-btn" id="lib-zout">−</button>' +
     '</div>' +
    '</div>' +
    '<div class="ws-main">' +
     '<div class="ws-view" id="lib-3d-view">' +
      '<div class="ws-hud" id="lib-hud">' + esc(item.code) + ' · Tam Gösterim</div>' +
      '<div class="ws-tip">3D modeli 360° döndür · Adım 2’de herhangi bir parçaya tıklayıp iki düzlemli cm/mm cetvelinde ölç</div>' +
     '</div>' +
     '<aside class="ws-aside">' +
      '<div class="step-pills" aria-label="Yapım adımları">' +
       pSteps.map(s => '<button type="button" class="step-pill-btn' + (s.id === activeStep ? ' active' : '') + '" data-step-idx="' + s.id + '">' + esc(s.short) + '</button>').join('') +
      '</div>' +

      '<div class="lego-card" id="lego-card-host"></div>' +

      '<div class="line">' +
       '<button type="button" class="btn-sm" id="lib-send-pafta" style="flex:1">📐 2D Levha Paftası (3 mm İz) →</button>' +
       '<button type="button" class="btn-sm" id="lib-print">🖨 Yazdır</button>' +
      '</div>' +

      '<details class="lego-details">' +
       '<summary>💰 Ahşap Türü &amp; m³ Maliyet Hesabı' + (cost ? ' (' + window.TALAS.maliyet.fmtTL(cost.totalCost) + ')' : '') + '</summary>' +
       '<div style="margin-top:10px">' +
        (window.TALAS.maliyet ? window.TALAS.maliyet.renderCostCard(item.parts, { woodMat: item.woodMat, hardware: item.hardware, dark: true, uid: 'lib-cost' }) : '') +
       '</div>' +
      '</details>' +

      '<details class="lego-details">' +
       '<summary>🔎 Patlatılmış Görünüm &amp; Güvenlik Notu</summary>' +
       '<div style="margin-top:8px">' +
        '<label>Patlatılmış 3D: <b>%' + Math.round(exploded * 100) + '</b><input type="range" id="lib-explode" min="0" max="1" step="0.05" value="' + exploded + '"></label>' +
        '<p class="box-alert" style="margin-top:8px"><strong>⚠ Güvenlik:</strong> ' + esc(item.safety) + '</p>' +
       '</div>' +
      '</details>' +
      (item.photoUrl
       ? '<details class="lego-details">' +
          '<summary>📷 Referans Fotoğrafı Gör</summary>' +
          '<div style="margin-top:8px">' +
           '<img src="' + esc(item.photoUrl) + '" alt="' + esc(item.name) + '" style="width:100%;border-radius:8px;display:block;border:1px solid #3c544a">' +
          '</div>' +
         '</details>'
       : '') +
     '</aside>' +
    '</div>' +
   '</div>';

  destroyScene();
  const viewEl = document.getElementById('lib-3d-view');
  activeScene = window.TALAS.sahne3d.create(viewEl);
  const initDist = item.category === 'kanepe' ? 255 : (item.category === 'masa' ? 235 : 175);
  const initY = item.category === 'kanepe' ? 106 : (item.category === 'masa' ? 112 : 110);
  activeScene.focus({ x: 0, y: initY, z: 0, dist: initDist, angle: 0.52, elev: 0.32 });
  updateLegoCardDom(item);
  renderFurniture3D(item);

  hostEl.querySelectorAll('[data-step-idx]').forEach(btn => {
   btn.addEventListener('click', () => goStep(Number(btn.dataset.stepIdx)));
  });

  document.getElementById('lib-send-pafta').addEventListener('click', () => {
   if(window.TALAS.pafta) window.TALAS.pafta.loadFromLibraryModel(item.id);
   if(window.TALAS.ses) window.TALAS.ses.play('ok');
   window.TALAS.uygulama.openHub('pafta');
  });

  if(window.TALAS.maliyet){
   window.TALAS.maliyet.bindCostCard(hostEl, item.parts, { woodMat: item.woodMat, hardware: item.hardware, uid: 'lib-cost' }, woodId => {
    activeScene.setWoodOverride(woodId);
    renderFurniture3D(item);
   });
  }

  document.getElementById('lib-back').addEventListener('click', () => { selectedId = null; activeStep = 0; measuredPartIdx = 0; stepDone = {}; render(); });
  document.getElementById('lib-print').addEventListener('click', () => {
   if(sheetEl) sheetEl.innerHTML = renderPrintableManual(item);
   window.print();
  });

  const expEl = document.getElementById('lib-explode');
  if(expEl){
   expEl.addEventListener('input', () => {
    exploded = Number(expEl.value);
    expEl.previousElementSibling.textContent = '%' + Math.round(exploded * 100);
    renderFurniture3D(item);
   });
  }

  let lblOn = true;
  document.getElementById('lib-labels').addEventListener('click', e => {
   lblOn = !lblOn;
   activeScene.setCalloutsVisible(lblOn);
   e.target.classList.toggle('active', lblOn);
  });
  document.getElementById('lib-measure').addEventListener('click', e => {
   const n = !activeScene.isMeasureMode();
   activeScene.setMeasureMode(n);
   e.target.classList.toggle('active', n);
  });
  document.getElementById('lib-xray').addEventListener('click', e => {
   const n = !activeScene.isXRay();
   activeScene.setXRay(n);
   e.target.classList.toggle('active', n);
  });
  document.getElementById('lib-reset').addEventListener('click', () => activeScene.resetCamera());
  document.getElementById('lib-zin').addEventListener('click', () => activeScene.zoomBy(-24));
  document.getElementById('lib-zout').addEventListener('click', () => activeScene.zoomBy(24));
 }

 function renderCatalog(){
  const K = window.TALAS.kutuphane;
  const all = K.getAll();
  const q = searchQuery.trim().toLowerCase();
  const filtered = K.getByCategory(activeCat).filter(it =>
   !q || (it.code + ' ' + it.name + ' ' + it.subtitle + ' ' + it.wood).toLowerCase().includes(q)
  );

  const cats = [
   ['tumu', 'Tümü (' + all.length + ')'],
   ['kanepe', 'Kanepeler (' + K.getByCategory('kanepe').length + ')'],
   ['masa', 'Masalar (' + K.getByCategory('masa').length + ')'],
   ['sandalye', 'Sandalyeler (' + K.getByCategory('sandalye').length + ')'],
   ['tabure', 'Tabureler (' + K.getByCategory('tabure').length + ')']
  ];

  hostEl.innerHTML =
   '<div class="paper" style="max-width:1120px">' +
    '<h1>Mobilya Kütüphanesi</h1>' +
    '<p class="lead" style="margin:4px 0 12px">' + all.length + ' özgün ahşap planı · Büyük plakadan kesim, iki düzlemli cm/mm tezgâh cetvelinde ölçüm ve adım adım 3D montaj.</p>' +
    '<div class="line" style="justify-content:space-between;margin:10px 0">' +
     '<div class="line">' +
      cats.map(([cid, lbl]) => '<button type="button" class="'+(activeCat===cid?'go':'')+'" data-lib-cat="'+cid+'">'+lbl+'</button>').join('') +
     '</div>' +
     '<input id="lib-search" placeholder="Model veya ahşap ara…" value="'+esc(searchQuery)+'" style="max-width:300px;margin:0">' +
    '</div>' +
    '<section class="grid" style="grid-template-columns:repeat(auto-fit,minmax(250px,1fr))">' +
     filtered.map(it =>
      '<div class="lib-card">' +
       '<div class="line" style="justify-content:space-between"><span class="tag tag-doc">'+esc(it.categoryLabel)+'</span><small>'+esc(it.code)+'</small></div>' +
       modelThumbnailSvg(it) +
       '<h2>'+esc(it.name)+'</h2>' +
       '<p style="margin:0;font:bold 12.5px monospace">'+it.dims.w+' × '+it.dims.d+' × '+it.dims.h+' mm</p>' +
       '<p class="muted" style="margin:4px 0 10px">🪵 '+esc(it.wood)+' · '+it.parts.reduce((s,p)=>s+p.adet,0)+' parça</p>' +
       '<button type="button" class="go btn-sm" style="margin-top:auto" data-lib-open="'+esc(it.id)+'">Adım Adım Yapıma Başla →</button>' +
      '</div>'
     ).join('') +
    '</section>' +
   '</div>';

  hostEl.querySelectorAll('[data-lib-cat]').forEach(b => {
   b.addEventListener('click', () => { activeCat = b.dataset.libCat; render(); });
  });
  const sEl = hostEl.querySelector('#lib-search');
  if(sEl){
   sEl.addEventListener('input', () => { searchQuery = sEl.value; render(); });
  }
  hostEl.querySelectorAll('[data-lib-open]').forEach(b => {
   b.addEventListener('click', () => { selectedId = b.dataset.libOpen; activeStep = 0; measuredPartIdx = 0; stepDone = {}; exploded = 0; render(); });
  });
 }

 function render(){
  if(!hostEl) return;
  const item = selectedId ? window.TALAS.kutuphane.getById(selectedId) : null;
  document.body.classList.toggle('is-workshop', !!item);
  if(item) renderDetail(item);
  else{
   destroyScene();
   renderCatalog();
  }
 }

 function mount(appElement, sheetElement){
  hostEl = appElement;
  sheetEl = sheetElement;
  render();
 }

 function unmount(){
  destroyScene();
  hostEl = null;
 }

 return {
  mount,
  unmount,
  openItem: id => { selectedId = id; activeStep = 0; measuredPartIdx = 0; stepDone = {}; exploded = 0; render(); },
  setStep: idx => goStep(idx),
  getStep: () => activeStep,
  selectMeasurePart: idx => {
   const item = selectedId ? window.TALAS.kutuphane.getById(selectedId) : null;
   if(!item) return;
   measuredPartIdx = Math.max(0, Math.min(item.parts.length - 1, idx));
   if(activeStep === 2){ updateLegoCardDom(item); renderFurniture3D(item); }
  },
  isStepDone: idx => !!stepDone[idx],
  backToCatalog: () => { selectedId = null; activeStep = 0; measuredPartIdx = 0; stepDone = {}; render(); },
  getSelectedId: () => selectedId
 };
})();
