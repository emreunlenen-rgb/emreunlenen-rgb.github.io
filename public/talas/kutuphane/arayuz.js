window.TALAS = window.TALAS || {};

// TALAŞ Özgün Mimari Mobilya Kütüphanesi — LEGO / Görsel Kılavuz Tarzı Etkileşimli 3D Yapım Akışı
// Her ürün önce Tam Gösterim (0) açılır; ardından gerçek marangozluk sırasıyla adım adım yaptırılır:
// 1·Boy Kesimi → 2·Yatay Freze & Delikler → 3·Kavela Takma → 4·Açı & Verev Kesimi → 5·Yan Çerçeve → 6·Gergiler → 7·Tabla/Son Montaj
window.TALAS.kutuphaneUI = (function(){
 let hostEl = null;
 let sheetEl = null;
 let activeScene = null;
 let activeCat = 'tumu';
 let searchQuery = '';
 let selectedId = null;
 let activeStep = 0; // 0..7
 let stepDone = {};  // stepIdx -> true (kullanici bu adimi 3D'de uyguladi)
 let exploded = 0.0;

 function esc(s){
  return String(s === null || s === undefined ? '' : s)
   .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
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
    instruction: 'Önce bitmiş ürünü 360° incele. Hazır olduğunda alttaki düğmeyle adım adım yapıma başla.',
    actionLabel: '▶ Yapıma Başla (1 · Boy Kesimi)',
    doneLabel: '▶ 1. Adıma Geç →',
    sound: 'tick',
    chips: item.parts.map(p => ({ qty: p.adet + '×', name: p.ad, size: p.boy + ' mm' }))
   },
   {
    id: 1, short: '1·Boy', icon: '🪚',
    title: 'Ahşapları Boylara Kes',
    instruction: 'Ham ahşap parçaları 3 mm testere izini fire tarafında bırakarak net boylarına kes.',
    actionLabel: '🪚 Tüm Parçaları Boylarına Kes (' + totalPcs + ' parça)',
    doneLabel: '✓ Parçalar Boya Kesildi · Sonraki Adım →',
    sound: 'cut',
    chips: item.parts.map(p => ({ qty: p.adet + '×', name: p.ad, size: p.boy + '×' + p.en + ' mm' }))
   },
   {
    id: 2, short: '2·Delik', icon: '🔩',
    title: 'Yatay Freze / Kavela Deliklerini Aç',
    instruction: 'Her birleşim ucuna Ø8 mm uç ve derinlik stoperiyle karşılıklı kavela deliklerini aç.',
    actionLabel: '🔩 Yatay Freze ile Delikleri Aç',
    doneLabel: '✓ Tüm Delikler Açıldı · Sonraki Adım →',
    sound: 'router',
    chips: [
     { qty: 'Ø8', name: 'Freze / Matkap Ucu', size: '20–22 mm derinlik' },
     ...frameParts.slice(0, 3).map(p => ({ qty: p.adet + '×', name: p.ad, size: 'Uç & yan delik' }))
    ]
   },
   {
    id: 3, short: '3·Kavela', icon: '🪵',
    title: 'Kavelaları Yerine Tak',
    instruction: 'Açılan deliklere az tutkal damlatıp yivli Ø8×40 ahşap kavelaları hafifçe oturt.',
    actionLabel: '🪵 Kavelaları Yuvalara Tak',
    doneLabel: '✓ Kavelalar Takıldı · Sonraki Adım →',
    sound: 'snap',
    chips: [
     { qty: 'Ø8×40', name: 'Yivli Ahşap Kavela', size: '+2 mm tutkal payı' },
     { qty: 'D3', name: 'Ahşap Tutkalı', size: 'İnce tabaka' }
    ]
   },
   {
    id: 4, short: '4·Açı', icon: '📐',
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
    id: 5, short: '5·Çerçeve', icon: '🧩',
    title: 'Ayak ve Yan Çerçeveleri Birleştir',
    instruction: 'Kavelalı ayakları ve ana yan kayıtları birbirine geçirip gönyeyi kontrol et.',
    actionLabel: '🧩 Yan Çerçeveleri Birleştir',
    doneLabel: '✓ Ana Çerçeve Kuruldu · Sonraki Adım →',
    sound: 'snap',
    chips: frameParts.map(p => ({ qty: p.adet + '×', name: p.ad, size: p.boy + ' mm' }))
   },
   {
    id: 6, short: '6·Gergi', icon: '🔗',
    title: 'Alt Gergi, Kiriş ve Köşeleri Kilitle',
    instruction: 'İki yan çerçeveyi alt yatay kirişler, gergiler ve köşe destekleriyle bağlayıp iskeleti sağlamlaştır.',
    actionLabel: '🔗 Gergi & Kirişleri Kilitle',
    doneLabel: '✓ İskelet Kilitlendi · Son Adım →',
    sound: 'snap',
    chips: (braceParts.length ? braceParts : item.parts.slice(-2)).map(p => ({ qty: p.adet + '×', name: p.ad, size: p.boy + ' mm' }))
   },
   {
    id: 7, short: '7·Tabla', icon: '✨',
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
  return { top: '#ecc481', front: '#d29e54', side: '#ac7835', dark: '#754d1e' }; // pine
 }

 function modelThumbnailSvg(item){
  const p = woodPalette(item.woodMat);
  const id = item.id;
  const st = 'stroke="#23160b" stroke-width="1.35" stroke-linejoin="round"';
  let body = '';

  if(id === 'kuzey_masa'){
   // TM-01: Dik ayakli masif cam calisma masasi + kayitlar
   body =
    '<ellipse cx="110" cy="118" rx="74" ry="12" fill="rgba(0,0,0,.35)"/>' +
    // Arka ayaklar & arka kayit
    '<polygon points="48,54 55,54 55,104 48,104" fill="'+p.dark+'" '+st+'/>' +
    '<polygon points="164,54 171,54 171,104 164,104" fill="'+p.dark+'" '+st+'/>' +
    '<polygon points="55,56 164,56 164,66 55,66" fill="'+p.side+'" '+st+'/>' +
    // Yan kayitlar
    '<polygon points="36,66 52,54 52,64 36,76" fill="'+p.side+'" '+st+'/>' +
    '<polygon points="184,66 168,54 168,64 184,76" fill="'+p.side+'" '+st+'/>' +
    // On kayit + on ayaklar
    '<polygon points="42,66 178,66 178,77 42,77" fill="'+p.front+'" '+st+'/>' +
    '<polygon points="36,64 45,64 45,118 36,118" fill="'+p.front+'" '+st+'/>' +
    '<polygon points="175,64 184,64 184,118 175,118" fill="'+p.front+'" '+st+'/>' +
    // Tabla
    '<polygon points="22,56 48,38 176,38 198,56" fill="'+p.top+'" '+st+'/>' +
    '<polygon points="22,56 198,56 198,64 22,64" fill="'+p.front+'" '+st+'/>';

  }else if(id === 'acili_masa'){
   // TM-02: 8° disa acili konik hus ayaklar + pahli tabla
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
   // TM-03: Kalin mese masa + alt H-kiris gergisi
   body =
    '<ellipse cx="110" cy="119" rx="78" ry="12" fill="rgba(0,0,0,.35)"/>' +
    '<polygon points="50,55 59,55 59,106 50,106" fill="'+p.dark+'" '+st+'/>' +
    '<polygon points="161,55 170,55 170,106 161,106" fill="'+p.dark+'" '+st+'/>' +
    // Alt H-kiris yan & orta
    '<polygon points="40,94 55,84 55,92 40,102" fill="'+p.side+'" '+st+'/>' +
    '<polygon points="180,94 165,84 165,92 180,102" fill="'+p.side+'" '+st+'/>' +
    '<polygon points="47,89 173,89 173,97 47,97" fill="'+p.front+'" '+st+'/>' +
    '<polygon points="42,64 178,64 178,76 42,76" fill="'+p.side+'" '+st+'/>' +
    '<polygon points="35,62 46,62 46,119 35,119" fill="'+p.front+'" '+st+'/>' +
    '<polygon points="174,62 185,62 185,119 174,119" fill="'+p.front+'" '+st+'/>' +
    '<polygon points="20,54 48,36 174,36 200,54" fill="'+p.top+'" '+st+'/>' +
    '<polygon points="20,54 200,54 200,63 20,63" fill="'+p.front+'" '+st+'/>';

  }else if(id === 'banket_masa'){
   // TM-04: Uzun ceviz banket masasi + 12° A-cerceve ayaklar + boyuna kiris
   body =
    '<ellipse cx="110" cy="119" rx="86" ry="12" fill="rgba(0,0,0,.35)"/>' +
    // Sol ve sag A-cerceve arka bacaklar
    '<polygon points="48,58 56,58 64,106 56,106" fill="'+p.dark+'" '+st+'/>' +
    '<polygon points="164,58 172,58 164,106 156,106" fill="'+p.dark+'" '+st+'/>' +
    // Boyuna alt orta kiris
    '<polygon points="46,91 174,91 174,100 46,100" fill="'+p.side+'" '+st+'/>' +
    // Sol ve sag A-cerceve on bacaklar + yan traversler
    '<polygon points="40,58 49,58 32,118 23,118" fill="'+p.front+'" '+st+'/>' +
    '<polygon points="171,58 180,58 197,118 188,118" fill="'+p.front+'" '+st+'/>' +
    '<polygon points="34,92 61,92 61,99 34,99" fill="'+p.front+'" '+st+'/>' +
    '<polygon points="159,92 186,92 186,99 159,99" fill="'+p.front+'" '+st+'/>' +
    // Kalin ceviz tabla
    '<polygon points="14,50 40,34 180,34 206,50" fill="'+p.top+'" '+st+'/>' +
    '<polygon points="14,50 206,50 206,60 14,60" fill="'+p.front+'" '+st+'/>';

  }else if(id === 'citali_sandalye'){
   // TS-01: 2 genis yatay sirt citali + 6° egimli kayin sandalye + 4 alt gergi
   body =
    '<ellipse cx="110" cy="122" rx="46" ry="9" fill="rgba(0,0,0,.35)"/>' +
    // Arka dikmeler (6° geriye)
    '<polygon points="78,16 86,16 92,114 84,114" fill="'+p.side+'" '+st+'/>' +
    '<polygon points="128,16 136,16 142,114 134,114" fill="'+p.side+'" '+st+'/>' +
    // 2 yatay sirt citasi
    '<polygon points="84,22 130,22 131,34 85,34" fill="'+p.top+'" '+st+'/>' +
    '<polygon points="86,42 132,42 133,54 87,54" fill="'+p.top+'" '+st+'/>' +
    // Alt gergiler
    '<polygon points="75,98 88,92 88,98 75,104" fill="'+p.dark+'" '+st+'/>' +
    '<polygon points="135,98 148,92 148,98 135,104" fill="'+p.dark+'" '+st+'/>' +
    '<polygon points="76,100 138,100 138,106 76,106" fill="'+p.side+'" '+st+'/>' +
    // On ayaklar & oturak kaydi
    '<polygon points="70,76 78,76 78,122 70,122" fill="'+p.front+'" '+st+'/>' +
    '<polygon points="136,76 144,76 144,122 136,122" fill="'+p.front+'" '+st+'/>' +
    '<polygon points="76,75 138,75 138,84 76,84" fill="'+p.side+'" '+st+'/>' +
    // Oturma tablasi
    '<polygon points="65,70 84,59 138,59 149,70" fill="'+p.top+'" '+st+'/>' +
    '<polygon points="65,70 149,70 149,76 65,76" fill="'+p.front+'" '+st+'/>';

  }else if(id === 'capraz_sandalye'){
   // TS-02: 32° X-capraz sirtli sandalye + alt gergiler
   body =
    '<ellipse cx="110" cy="122" rx="46" ry="9" fill="rgba(0,0,0,.35)"/>' +
    '<polygon points="78,16 86,16 92,114 84,114" fill="'+p.side+'" '+st+'/>' +
    '<polygon points="128,16 136,16 142,114 134,114" fill="'+p.side+'" '+st+'/>' +
    '<polygon points="84,18 130,18 130,25 84,25" fill="'+p.top+'" '+st+'/>' +
    '<polygon points="86,52 132,52 132,58 86,58" fill="'+p.front+'" '+st+'/>' +
    // X-capraz sirt (32°)
    '<polygon points="85,24 92,24 131,53 124,53" fill="'+p.front+'" '+st+'/>' +
    '<polygon points="123,24 130,24 91,53 84,53" fill="'+p.top+'" '+st+'/>' +
    // Alt gergiler + on ayaklar
    '<polygon points="76,100 138,100 138,106 76,106" fill="'+p.side+'" '+st+'/>' +
    '<polygon points="70,76 78,76 78,122 70,122" fill="'+p.front+'" '+st+'/>' +
    '<polygon points="136,76 144,76 144,122 136,122" fill="'+p.front+'" '+st+'/>' +
    '<polygon points="76,75 138,75 138,84 76,84" fill="'+p.side+'" '+st+'/>' +
    '<polygon points="65,70 84,59 138,59 149,70" fill="'+p.top+'" '+st+'/>' +
    '<polygon points="65,70 149,70 149,76 65,76" fill="'+p.front+'" '+st+'/>';

  }else if(id === 'hafif_sandalye'){
   // TS-03: 3 ince yatay sirt citali hafif atolye sandalyesi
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
   // TS-04: Yuksek sirtli 3 dikey citali mese yemek sandalyesi
   body =
    '<ellipse cx="110" cy="122" rx="46" ry="9" fill="rgba(0,0,0,.35)"/>' +
    '<polygon points="77,11 85,11 92,114 84,114" fill="'+p.side+'" '+st+'/>' +
    '<polygon points="129,11 137,11 144,114 136,114" fill="'+p.side+'" '+st+'/>' +
    '<polygon points="83,14 131,14 131,22 83,22" fill="'+p.top+'" '+st+'/>' +
    '<polygon points="86,52 132,52 132,58 86,58" fill="'+p.front+'" '+st+'/>' +
    // 3 dikey sirt citasi
    '<polygon points="93,22 99,22 101,53 95,53" fill="'+p.front+'" '+st+'/>' +
    '<polygon points="105,22 111,22 113,53 107,53" fill="'+p.front+'" '+st+'/>' +
    '<polygon points="117,22 123,22 125,53 119,53" fill="'+p.front+'" '+st+'/>' +
    '<polygon points="76,100 138,100 138,106 76,106" fill="'+p.side+'" '+st+'/>' +
    '<polygon points="70,76 78,76 78,122 70,122" fill="'+p.front+'" '+st+'/>' +
    '<polygon points="136,76 144,76 144,122 136,122" fill="'+p.front+'" '+st+'/>' +
    '<polygon points="65,70 84,59 138,59 149,70" fill="'+p.top+'" '+st+'/>' +
    '<polygon points="65,70 149,70 149,76 65,76" fill="'+p.front+'" '+st+'/>';

  }else if(id === 'basamakli_tabure'){
   // TT-01: Iki basamakli 7° A-ayakli mutfak taburesi (tam yan ve arka kayitli!)
   body =
    '<ellipse cx="110" cy="121" rx="58" ry="10" fill="rgba(0,0,0,.35)"/>' +
    // Arka 7° ayaklar + arka alt kiris
    '<polygon points="78,42 86,42 74,112 66,112" fill="'+p.dark+'" '+st+'/>' +
    '<polygon points="146,42 154,42 162,112 154,112" fill="'+p.dark+'" '+st+'/>' +
    '<polygon points="72,96 156,96 156,104 72,104" fill="'+p.side+'" '+st+'/>' +
    // Ust yan kayitlar (K01) + orta yan basamak tasiyicilari (K02)
    '<polygon points="64,46 84,38 84,47 64,55" fill="'+p.side+'" '+st+'/>' +
    '<polygon points="134,46 152,38 152,47 134,55" fill="'+p.side+'" '+st+'/>' +
    '<polygon points="50,82 78,72 78,81 50,91" fill="'+p.side+'" '+st+'/>' +
    '<polygon points="130,82 158,72 158,81 130,91" fill="'+p.side+'" '+st+'/>' +
    // On 7° ayaklar
    '<polygon points="64,46 73,46 58,121 49,121" fill="'+p.front+'" '+st+'/>' +
    '<polygon points="132,46 141,46 152,121 143,121" fill="'+p.front+'" '+st+'/>' +
    // Alt basamak (P02)
    '<polygon points="44,80 68,71 148,71 132,82" fill="'+p.top+'" '+st+'/>' +
    '<polygon points="44,80 132,82 132,89 44,87" fill="'+p.front+'" '+st+'/>' +
    // Ust basamak (P01) + el tutma yarigi
    '<polygon points="58,40 82,28 160,28 140,42" fill="'+p.top+'" '+st+'/>' +
    '<ellipse cx="109" cy="34" rx="10" ry="2.6" fill="#202a2e" stroke="#452d14" stroke-width="1"/>' +
    '<polygon points="58,40 140,42 140,49 58,47" fill="'+p.front+'" '+st+'/>';

  }else if(id === 'ucgen_tabure'){
   // TT-02: Yuvarlak oturakli 3 ayakli (120°) 8° egimli ucgen kilitli tabure
   body =
    '<ellipse cx="110" cy="120" rx="50" ry="10" fill="rgba(0,0,0,.35)"/>' +
    // Arka 3. ayak
    '<polygon points="106,48 114,48 114,108 106,108" fill="'+p.dark+'" '+st+'/>' +
    // Alt ucgen kilit gergisi (60°)
    '<polygon points="74,94 110,84 146,94 146,100 110,91 74,100" fill="'+p.side+'" '+st+'/>' +
    '<polygon points="74,94 146,94 146,101 74,101" fill="'+p.front+'" '+st+'/>' +
    // On sol & sag 8° egimli ayaklar
    '<polygon points="82,52 90,52 72,120 64,120" fill="'+p.front+'" '+st+'/>' +
    '<polygon points="130,52 138,52 156,120 148,120" fill="'+p.front+'" '+st+'/>' +
    // Yuvarlak oturak tablasi
    '<path d="M62,46 A48,14 0 0,0 158,46 L158,54 A48,14 0 0,1 62,54 Z" fill="'+p.front+'" '+st+'/>' +
    '<ellipse cx="110" cy="46" rx="48" ry="14" fill="'+p.top+'" '+st+'/>';

  }else if(id === 'bar_tabure'){
   // TT-04: Yuksek bar taburesi (kisa sirt + 4 kademeli ayak dayamasi)
   body =
    '<ellipse cx="110" cy="123" rx="42" ry="8" fill="rgba(0,0,0,.35)"/>' +
    '<polygon points="82,14 89,14 94,116 87,116" fill="'+p.side+'" '+st+'/>' +
    '<polygon points="126,14 133,14 138,116 131,116" fill="'+p.side+'" '+st+'/>' +
    '<polygon points="87,18 128,18 128,27 87,27" fill="'+p.top+'" '+st+'/>' +
    '<polygon points="88,32 129,32 129,40 88,40" fill="'+p.top+'" '+st+'/>' +
    // Alt ayak dayama gergileri (kademeli)
    '<polygon points="77,94 90,88 90,94 77,100" fill="'+p.dark+'" '+st+'/>' +
    '<polygon points="132,94 144,88 144,94 132,100" fill="'+p.dark+'" '+st+'/>' +
    '<polygon points="76,102 140,102 140,109 76,109" fill="'+p.front+'" '+st+'/>' +
    // Uzun on ayaklar + yuksek oturak
    '<polygon points="74,56 81,56 81,123 74,123" fill="'+p.front+'" '+st+'/>' +
    '<polygon points="135,56 142,56 142,123 135,123" fill="'+p.front+'" '+st+'/>' +
    '<polygon points="79,56 137,56 137,65 79,65" fill="'+p.side+'" '+st+'/>' +
    '<polygon points="68,50 86,41 134,41 148,50" fill="'+p.top+'" '+st+'/>' +
    '<polygon points="68,50 148,50 148,57 68,57" fill="'+p.front+'" '+st+'/>';

  }else{
   // TT-03: Kare 4 ayakli atolye taburesi (4° disa acili + 4 ust kayit + 4 alt gergi)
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

 // Adim 1 (Boy Kesimi), Adim 2 (Yatay Freze / Delikler), Adim 3 (Kavela Takma), Adim 4 (Aci / Verev Kesimi)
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

   if(activeStep === 1){
    // Adim 1: Boy kesimi — kesilmemisse kirmizi 3 mm bicak hatti + bitisik fire; kesildiyse fire ayrilmis!
    const kerfX = xCenter + bw / 2 + (isDone ? 2.5 : 0.4);
    if(!isDone){
     activeScene.box(kerfX, y + (stackN * bh) / 2, curZ, 0.7, bh * stackN + 2.6, bd + 4, activeScene.mats.cutLine, stage);
    }
    activeScene.box(kerfX + (isDone ? 14 : 6.5), y, curZ, 11, bh, bd, activeScene.mats.darkMetal, stage);
    if(idx < 2){
     callouts.push({
      pos: [xCenter, y + stackN * bh + 4, curZ],
      title: p.kod + ' · ' + p.boy + ' mm' + (isDone ? ' ✓' : ''),
      sub: p.adet + ' adet · 3 mm iz',
      tone: isDone ? 'ok' : 'warn'
     });
    }
   }else if(activeStep === 2){
    // Adim 2: Yatay freze / kavela delikleri — koyu delik yuvalari + freze ucu isareti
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
   }else if(activeStep === 3){
    // Adim 3: Kavelalari tak — yapilmadan once yuvanin disinda hazir bekler, yapilinca icine oturur!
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
   }else if(activeStep === 4){
    // Adim 4: Aci & verev kesimi — egimli kesim cizgisi + aci etiketi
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
  const exp = (activeStep === 0 || activeStep >= 5) ? exploded * 14 : 0;

  if(!activeScene.webgl){
   activeScene.setFallbackInfo(item.code + ' · ' + item.name + '\nAdım ' + activeStep + ' / 7');
   return;
  }

  const ov = activeScene.getWoodOverride && activeScene.getWoodOverride();
  const wood = (ov && activeScene.mats[ov]) || activeScene.mats[item.woodMat] || activeScene.mats.pine;
  const braceWood = activeScene.mats.oak === wood ? activeScene.mats.dark : activeScene.mats.oak;
  const ghostMat = activeScene.mats.ghostTarget;

  // Adim 1..4: Tezgahta hazirlama (Boy Kesimi -> Yatay Freze Delik -> Kavela -> Aci Kesimi)
  if(activeStep >= 1 && activeStep <= 4){
   renderBenchPrep3D(item, wood, braceWood);
   return;
  }

  // Adim 0 (Tam), 5 (Yan Cerceve), 6 (Gergiler), 7 (Tabla/Basamaklar)
  // LEGO hissi: Mevcut adimin parcalari henuz tiklanmadiysa "hayalet hedef" olarak yukarida/acikta belirir; tiklaninca gercek PBR ahsap olarak yerine oturur!
  const frameSolid = activeStep === 0 || activeStep > 5 || (activeStep === 5 && !!stepDone[5]);
  const showFrame = true;
  const braceSolid = activeStep === 0 || activeStep > 6 || (activeStep === 6 && !!stepDone[6]);
  const showBrace = activeStep === 0 || activeStep >= 6;
  const topSolid = activeStep === 0 || (activeStep === 7 && !!stepDone[7]);
  const showTop = activeStep === 0 || activeStep >= 7;

  const fMat = frameSolid ? wood : ghostMat;
  const fBraceMat = frameSolid ? braceWood : ghostMat;
  const bMat = braceSolid ? braceWood : ghostMat;
  const bWoodMat = braceSolid ? wood : ghostMat;
  const tMat = topSolid ? wood : ghostMat;
  const topLift = (activeStep === 7 && !topSolid) ? 16 : exp;
  const frameExp = (activeStep === 5 && !frameSolid) ? 10 : exp;

  const S = item.category === 'masa' ? (d.w > 1800 ? 0.082 : 0.098) : 0.138;
  const W = d.w * S, D = d.d * S, H = d.h * S;
  const callouts = [];

  if(item.category === 'masa'){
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
   '<h3>Parça Listesi</h3><table><tr><th>Kod</th><th>Parça</th><th>Adet</th><th>Boy×En×Kal (mm)</th><th>Açı</th></tr>' +
   item.parts.map(p => '<tr><td>'+esc(p.kod)+'</td><td>'+esc(p.ad)+'</td><td>'+p.adet+'</td><td>'+p.boy+'×'+p.en+'×'+p.kalinlik+'</td><td>'+esc(p.aciSol)+'</td></tr>').join('') +
   '</table><h3>Sıralı Yapım Adımları</h3><ol>' + pSteps.slice(1).map(s => '<li><strong>' + esc(s.title) + ':</strong> ' + esc(s.instruction) + '</li>').join('') + '</ol>' +
   '<p><strong>Güvenlik:</strong> ' + esc(item.safety) + '</p>';
 }

 function updateLegoCardDom(item){
  const pSteps = getBuildSteps(item);
  const cur = pSteps[activeStep] || pSteps[0];
  const isDone = !!stepDone[activeStep];

  const hud = document.getElementById('lib-hud');
  if(hud) hud.textContent = item.code + ' · ' + (activeStep === 0 ? 'Tam Gösterim' : 'Adım ' + activeStep + '/7 · ' + cur.title);

  const cardHost = document.getElementById('lego-card-host');
  if(cardHost){
   cardHost.innerHTML =
    '<div class="line" style="justify-content:space-between;align-items:center">' +
     '<div class="line" style="gap:8px">' +
      '<span class="lego-step-num">' + (activeStep === 0 ? '★' : activeStep) + '</span>' +
      '<div><small>' + (activeStep === 0 ? 'ÖN İNCELEME' : 'ADIM ' + activeStep + ' / 7') + '</small><h3 style="margin:0;color:#fff">' + esc(cur.title) + '</h3></div>' +
     '</div>' +
    '</div>' +
    '<p style="margin:0;font-size:13.5px;color:#e3ece6;line-height:1.45">' + esc(cur.instruction) + '</p>' +
    '<div class="lego-parts">' +
     cur.chips.map(c => '<span class="lego-chip"><b>' + esc(c.qty) + '</b> ' + esc(c.name) + ' <small style="color:#9fc4b2">(' + esc(c.size) + ')</small></span>').join('') +
    '</div>' +
    '<button type="button" class="lego-action' + (isDone ? ' is-done' : '') + '" id="lego-do-btn">' + esc(isDone ? cur.doneLabel : cur.actionLabel) + '</button>' +
    '<div class="line" style="justify-content:space-between">' +
     '<button type="button" class="btn-sm" id="stp-prev"' + (activeStep <= 0 ? ' disabled' : '') + '>◀ Önceki</button>' +
     '<button type="button" class="btn-sm" id="stp-next">' + (activeStep < 7 ? 'Atla / İleri ▶' : '↺ Başa Dön') + '</button>' +
    '</div>';

   const doBtn = document.getElementById('lego-do-btn');
   if(doBtn){
    doBtn.addEventListener('click', () => {
     if(activeStep === 0){
      goStep(1);
      return;
     }
     if(!stepDone[activeStep]){
      stepDone[activeStep] = true;
      if(window.TALAS.ses) window.TALAS.ses.play(cur.sound || 'snap');
      if(activeScene){
       if(activeStep === 1 || activeStep === 4) activeScene.burstSawdust([0, 86, 0], 22);
       else if(activeStep >= 3) activeScene.pulseSnap([0, 86, 0], 0x45d48a);
      }
      updateLegoCardDom(item);
      renderFurniture3D(item);
     }else{
      goStep(activeStep < 7 ? activeStep + 1 : 0);
     }
    });
   }
   document.getElementById('stp-prev').addEventListener('click', () => goStep(activeStep - 1));
   document.getElementById('stp-next').addEventListener('click', () => goStep(activeStep < 7 ? activeStep + 1 : 0));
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
  activeStep = Math.max(0, Math.min(7, idx));
  if(window.TALAS.ses) window.TALAS.ses.play('tick');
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
      '<div class="ws-tip">3D modeli 360° döndür · Sağdaki sarı düğmeyle adım adım kes, del, kavela tak ve birleştir</div>' +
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
     '</aside>' +
    '</div>' +
   '</div>';

  destroyScene();
  const viewEl = document.getElementById('lib-3d-view');
  activeScene = window.TALAS.sahne3d.create(viewEl);
  activeScene.focus({ x: 0, y: item.category === 'masa' ? 112 : 110, z: 0, dist: item.category === 'masa' ? 235 : 175, angle: 0.56, elev: 0.36 });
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

  document.getElementById('lib-back').addEventListener('click', () => { selectedId = null; activeStep = 0; stepDone = {}; render(); });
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
   ['masa', 'Masalar (' + K.getByCategory('masa').length + ')'],
   ['sandalye', 'Sandalyeler (' + K.getByCategory('sandalye').length + ')'],
   ['tabure', 'Tabureler (' + K.getByCategory('tabure').length + ')']
  ];

  hostEl.innerHTML =
   '<div class="paper" style="max-width:1120px">' +
    '<h1>Mobilya Kütüphanesi</h1>' +
    '<p class="lead" style="margin:4px 0 12px">12 özgün ahşap planı · Önce tam gösterim, ardından adım adım boy kesimi, delik, kavela, açı kesimi ve 3D montaj.</p>' +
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
   b.addEventListener('click', () => { selectedId = b.dataset.libOpen; activeStep = 0; stepDone = {}; exploded = 0; render(); });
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
  openItem: id => { selectedId = id; activeStep = 0; stepDone = {}; exploded = 0; render(); },
  setStep: idx => goStep(idx),
  getStep: () => activeStep,
  isStepDone: idx => !!stepDone[idx],
  backToCatalog: () => { selectedId = null; activeStep = 0; stepDone = {}; render(); },
  getSelectedId: () => selectedId
 };
})();
