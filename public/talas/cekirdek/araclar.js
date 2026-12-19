window.TALAS = window.TALAS || {};

// Efektli alet gorselleri (gonye, tezgah testere, freze, planya, dik matkap, kumpas),
// ilgili marangozluk teknikleri ve zorunlu guvenlik onlemleri kutuphanesi.
window.TALAS.araclar = (function(){

 const TOOLS = {
  tezgah_testere: {
   id: 'tezgah_testere',
   name: 'Tezgâh Testere',
   category: 'Hassas Kesim',
   sound: 'cut',
   ppe: ['🥽 Gözlük', '🎧 Kulaklık', '💨 Toz Emişi', '🚫 Bol Giysi / Eldiven Yok'],
   technique: 'Düz referans kenarını paralel dayamaya yasla. Bıçak yüksekliğini parça kalınlığından 3–5 mm yukarı ayarla. Testere izini (kerf) daima fire tarafında bırak ve dar kesimlerde itme çubuğu kullan.',
   tip: 'Çizgiyi ortalamak parça boyundan bıçak kalınlığının yarısını (1,5–2 mm) eksiltir. İlk denemeyi artık parçada yap.',
   safety: [
    'Yarma kamasını (riving knife) ve üst bıçak koruyucusunu asla sökme.',
    'Geri tepme (kickback) hattında, yani bıçağın tam arkasında durma.',
    'Dönen bıçak yakınında eldiven, sarkan kol veya takı kullanma; bıçak tam durmadan artık parçaya uzanma.'
   ],
   svg: () =>
    '<svg class="tool-svg tool-saw" viewBox="0 0 240 132" role="img" aria-label="Tezgâh testere simülasyonu">' +
     // Tezgah ust tabani
     '<rect x="14" y="84" width="212" height="14" rx="2" fill="#2c3a40" stroke="#193830" stroke-width="2"/>' +
     '<rect x="30" y="98" width="12" height="26" fill="#1e282c"/>' +
     '<rect x="198" y="98" width="12" height="26" fill="#1e282c"/>' +
     // Yarma kamasi (riving knife)
     '<path d="M138 84 Q146 54 134 40 L127 44 Q136 58 130 84 Z" fill="#c94a27" stroke="#193830" stroke-width="1.4"/>' +
     // Donen testere diski
     '<g class="anim-spin" style="transform-origin:114px 82px">' +
      '<circle cx="114" cy="82" r="24" fill="#c7d1d6" stroke="#193830" stroke-width="2"/>' +
      '<path d="M114 55 L117 60 M133 63 L130 68 M141 82 L136 85 M133 101 L128 98 M114 109 L111 104 M95 101 L98 96 M87 82 L92 79 M95 63 L100 66" stroke="#193830" stroke-width="2.2"/>' +
      '<circle cx="114" cy="82" r="5" fill="#193830"/>' +
     '</g>' +
     // Ust koruyucu kapak (seffaf sari)
     '<path d="M88 64 Q114 42 142 58 L142 74 L88 74 Z" fill="#f5bc55" fill-opacity="0.32" stroke="#c78a1e" stroke-width="1.6"/>' +
     // Surulen ahsap parca + kirmizi kesim izi + itme cubugu
     '<g class="anim-feed">' +
      '<rect x="26" y="70" width="94" height="14" fill="#ecc07b" stroke="#193830" stroke-width="1.8"/>' +
      '<line x1="114" y1="68" x2="114" y2="85" stroke="#e04826" stroke-width="2.2" stroke-dasharray="3 2"/>' +
      '<path d="M32 70 L50 52 L62 52 L44 70 Z" fill="#d97a2b" stroke="#193830" stroke-width="1.5"/>' +
     '</g>' +
     // Talas kivilcimlari
     '<g class="anim-chips">' +
      '<circle cx="104" cy="60" r="2.2" fill="#f0c684"/><circle cx="96" cy="52" r="1.8" fill="#d99b52"/><circle cx="122" cy="54" r="2" fill="#f0c684"/>' +
     '</g>' +
     '<text x="120" y="19" text-anchor="middle" fill="#193830" font-size="10.5" font-family="monospace" font-weight="700">90° / 45° · YARMA KAMASI + İTME ÇUBUĞU</text>' +
    '</svg>'
  },

  gonye: {
   id: 'gonye',
   name: 'Marangoz Gönyesi (90° / 45°)',
   category: 'Ölçüm ve Hizalama',
   sound: 'snap',
   ppe: ['🥽 Gözlük (markalama/kesim sırasında)', '📏 Temiz Referans Yüzeyi'],
   technique: 'Gönyenin kalın topuğunu düz referans kenarına tam yasla. Köşe kontrolünde ışığa karşı boşluk ara; çerçeve ve masa montajında hem iki çaprazı (AC = BD) hem de dört köşeyi ayrı ayrı gönyeyle doğrula.',
   tip: 'Eşit çaprazlar tek başına düzlemselliği kanıtlamaz; çerçeve burkulmuş (yamulmuş) olabilir. Gönye ve düz yüzey kontrolünü birlikte yap.',
   safety: [
    'Gönyeyi düşürme veya kaldıraç gibi kullanma; eğilen gönye tüm imalatı hatalı çıkarır.',
    'İşaretleme bıçağı veya kalemle çizerken parmaklarını keskin metal cetvel kenarından geride tut.',
    'Ölçüm yapmadan önce tezgâh ve referans yüzündeki talaş kırıntılarını temizle.'
   ],
   svg: () =>
    '<svg class="tool-svg tool-square" viewBox="0 0 240 132" role="img" aria-label="Marangoz gönyesi simülasyonu">' +
     // Ahsap kose birlesimi
     '<rect x="34" y="28" width="166" height="24" fill="#ecc07b" stroke="#193830" stroke-width="2"/>' +
     '<rect x="34" y="52" width="26" height="66" fill="#d99b52" stroke="#193830" stroke-width="2"/>' +
     // Kose 90 derece vurgu yayi
     '<path class="anim-pulse" d="M60 72 L80 72 L80 52" fill="none" stroke="#2d9e6b" stroke-width="2.5"/>' +
     '<text x="90" y="74" fill="#1f6f4f" font-size="11" font-family="monospace" font-weight="700">90°</text>' +
     // Kayan celik gonye
     '<g class="anim-square">' +
      '<rect x="60" y="52" width="128" height="14" fill="#c7d1d6" stroke="#193830" stroke-width="1.8"/>' +
      '<rect x="60" y="52" width="16" height="62" fill="#2c3a40" stroke="#193830" stroke-width="1.8"/>' +
      '<path d="M84 52v6 M96 52v9 M108 52v6 M120 52v9 M132 52v6 M144 52v9 M156 52v6 M168 52v9" stroke="#193830" stroke-width="1.4"/>' +
     '</g>' +
     // 45 derece kesikli referans
     '<line x1="34" y1="28" x2="60" y2="52" stroke="#c94a27" stroke-width="2" stroke-dasharray="4 2"/>' +
     '<text x="120" y="18" text-anchor="middle" fill="#193830" font-size="10.5" font-family="monospace" font-weight="700">90° KÖŞE · 45° GÖNYE · DÜZLEM KONTROLÜ</text>' +
    '</svg>'
  },

  planya: {
   id: 'planya',
   name: 'Planya (Yüzey ve Kenar Düzleme)',
   category: 'Yüzey Hazırlama',
   sound: 'plane',
   ppe: ['🥽 Gözlük', '🎧 Kulaklık (elektrikli)', '💨 Toz Emişi', '🔒 İş Parçası Mengenede'],
   technique: 'Önce en düz yüzü lif yönünde ince talaş (0,2–0,5 mm) alarak referans yüzü yap. Ardından gönye ile 90° komşu kenarı düzleyip "referans kenarı" işareti koy; tüm kesimler bu iki yüzden ölçülür.',
   tip: 'Ters lifte planyalamak ahşabı yolar. Talaş pürüzsüz şerit hâlinde çıkıyorsa lif yönün ve bıçak ayarın doğrudur.',
   safety: [
    'Parçayı daima tezgâh mengenesine veya dayamaya sabitle; elinde tutarak planyalama.',
    'Planya bıçağı jilet keskinliğindedir; ayarlarken bıçak ağzına elinle dokunma, tezgâha bırakırken yan yatır.',
    'Elektrikli/kalınlık planyasında parça içinde çivi, zımba veya kum olmadığını önceden kontrol et.'
   ],
   svg: () =>
    '<svg class="tool-svg tool-plane" viewBox="0 0 240 132" role="img" aria-label="Planya simülasyonu">' +
     // Ahsap kalas
     '<rect x="20" y="88" width="200" height="28" fill="#ecc07b" stroke="#193830" stroke-width="2"/>' +
     '<line x1="20" y1="92" x2="220" y2="92" stroke="#2d9e6b" stroke-width="2" stroke-dasharray="6 3"/>' +
     // Kayan planya govdesi + kivrilarak cikan talas seridi
     '<g class="anim-glide">' +
      '<path d="M58 88 L154 88 L150 74 L66 74 Z" fill="#2c3a40" stroke="#193830" stroke-width="2"/>' +
      // On topuz ve arka tutamak
      '<circle cx="142" cy="64" r="8" fill="#8c4f2b" stroke="#193830" stroke-width="1.8"/>' +
      '<path d="M72 74 Q64 52 80 48 Q88 48 86 74 Z" fill="#8c4f2b" stroke="#193830" stroke-width="1.8"/>' +
      // Egik celik bicak
      '<line x1="108" y1="88" x2="90" y2="54" stroke="#d5dfe3" stroke-width="5"/>' +
      '<line x1="108" y1="88" x2="90" y2="54" stroke="#193830" stroke-width="1.5"/>' +
      // Kivrilarak cikan talas!
      '<path class="anim-curl" d="M106 86 Q114 62 126 52 Q136 46 130 38 Q122 34 118 44" fill="none" stroke="#f0c684" stroke-width="4" stroke-linecap="round"/>' +
     '</g>' +
     '<text x="120" y="18" text-anchor="middle" fill="#193830" font-size="10.5" font-family="monospace" font-weight="700">LİF YÖNÜNDE İNCE TALAŞ · DÜZ REFERANS YÜZÜ</text>' +
    '</svg>'
  },

  freze: {
   id: 'freze',
   name: 'Dik Freze (Kanal ve Kenar Profili)',
   category: 'Kanal ve Birleştirme',
   sound: 'router',
   ppe: ['🥽 Gözlük', '🎧 Kulaklık', '💨 Toz Emişi', '🔒 Parça Mengeneli'],
   technique: 'Derin geçme veya çekmece taban kanalını tek seferde değil, 2–3 sığ pasoda (her pasoda 3–4 mm) aç. Paralel kılavuzu sabitle ve frezeyi daima bıçak dönüşüne karşı yönde (soldan sağa dış kenar / geri besleme) ilerlet.',
   tip: 'Kanal derinliğini mutlaka aynı kalınlıktaki artık parçada test et; geçmeli rafta net raf boyunu kanal derinliğine göre yeniden hesapla.',
   safety: [
    'Uç değiştirirken veya derinlik ayarlarken makinenin fişini çek / kilidini kapat.',
    'Uç sapını pens (collet) içine minimum çizgisine kadar tam oturt ve iyice sık.',
    'Tırmanarak kesim (climb cut) makineyi elinden fırlatabilir; doğru ilerleme yönünü kontrol et ve iki elle tut.'
   ],
   svg: () =>
    '<svg class="tool-svg tool-router" viewBox="0 0 240 132" role="img" aria-label="Dik freze simülasyonu">' +
     // Ahsap panel + acilan kanal
     '<rect x="20" y="88" width="200" height="28" fill="#d99b52" stroke="#193830" stroke-width="2"/>' +
     '<rect x="40" y="88" width="90" height="11" fill="#5e361c"/>' +
     // Dik freze govdesi + derinlik stoperi
     '<g class="anim-router">' +
      '<rect x="92" y="78" width="60" height="10" rx="2" fill="#2c3a40" stroke="#193830" stroke-width="1.8"/>' +
      '<rect x="102" y="34" width="40" height="36" rx="4" fill="#32735e" stroke="#193830" stroke-width="2"/>' +
      // Iki yan tutamak
      '<rect x="82" y="54" width="20" height="12" rx="4" fill="#1e282c"/>' +
      '<rect x="142" y="54" width="20" height="12" rx="4" fill="#1e282c"/>' +
      // Kılavuz sutunlari
      '<line x1="106" y1="70" x2="106" y2="78" stroke="#c7d1d6" stroke-width="3"/>' +
      '<line x1="138" y1="70" x2="138" y2="78" stroke="#c7d1d6" stroke-width="3"/>' +
      // Freze ucu (kanalin icinde)
      '<rect class="anim-vibe" x="118" y="70" width="8" height="29" fill="#d5dfe3" stroke="#193830" stroke-width="1.6"/>' +
      '<circle cx="112" cy="86" r="2.2" fill="#f5bc55"/><circle cx="132" cy="84" r="1.9" fill="#f0c684"/>' +
     '</g>' +
     '<text x="120" y="18" text-anchor="middle" fill="#193830" font-size="10.5" font-family="monospace" font-weight="700">SIĞ PASOLAR · DERİNLİK STOPERİ · KANAL AÇMA</text>' +
    '</svg>'
  },

  matkap: {
   id: 'matkap',
   name: 'Dik Delme Kılavuzu & Stoperli Matkap',
   category: 'Kavela ve Kör Delik',
   sound: 'drill',
   ppe: ['🥽 Gözlük', '🔒 Parça Sabit', '🚫 Eldiven Yok'],
   technique: 'Merkezi yüz eninin yarısından (t/2) işaretle ve bız ile ön nokta aç. Ahşap merkez uçlu (brad-point) matkabı kavela çapıyla (Ø8) eşleştir; derinlik stoperini ikinci delikte +2 mm tutkal payıyla kilitle.',
   tip: 'İki karşı yüzde aynı referans kenardan ölçmezsen kavela eksenleri kaçık çıkar ve omuz kapanmaz.',
   safety: [
    'Küçük parçayı asla elinde tutup delme; matkap ucu yakalarsa parça hızla döner — mutlaka mengeneye sabitle.',
    'Derinlik stoperinin gevşemediğini kontrol et; aşırı derinlik parçayı arkadan delip çıkar (taşan delik).',
    'Matkabı delikten çıkarırken devri kesmeden dik eksende geri çek.'
   ],
   svg: () =>
    '<svg class="tool-svg tool-drill" viewBox="0 0 240 132" role="img" aria-label="Stoperli dik matkap simülasyonu">' +
     // Ahsap parca + kor delik
     '<rect x="34" y="86" width="172" height="32" fill="#ecc07b" stroke="#193830" stroke-width="2"/>' +
     '<rect x="114" y="86" width="12" height="20" fill="#232c28"/>' +
     '<line x1="120" y1="80" x2="120" y2="122" stroke="#2d9e6b" stroke-width="1.5" stroke-dasharray="3 2"/>' +
     // Inip cikan matkap + kirmizi derinlik stoperi
     '<g class="anim-plunge">' +
      '<rect x="104" y="24" width="32" height="24" rx="3" fill="#2c3a40" stroke="#193830" stroke-width="1.8"/>' +
      '<polygon points="111,48 129,48 125,60 115,60" fill="#9fb0b8" stroke="#193830" stroke-width="1.6"/>' +
      '<rect x="116" y="60" width="8" height="36" fill="#d5dfe3" stroke="#193830" stroke-width="1.5"/>' +
      // Kirmizi stoper bilezigi
      '<rect x="110" y="70" width="20" height="8" rx="2" fill="#d94826" stroke="#193830" stroke-width="1.5"/>' +
     '</g>' +
     '<text x="120" y="16" text-anchor="middle" fill="#193830" font-size="10.5" font-family="monospace" font-weight="700">90° DİK EKSEN · Ø8 UÇ · DERİNLİK STOPERİ</text>' +
    '</svg>'
  },

  kumpas: {
   id: 'kumpas',
   name: 'Kumpas ve Şerit Metre',
   category: 'Hassas Ölçüm',
   sound: 'tick',
   ppe: ['📐 Göz Hizasından Okuma', '📏 Tek Referans (0 mm)'],
   technique: 'Tüm ölçüleri tek referans ucundan (0 mm) ve aynı metre ile al. Paralaks hatasını önlemek için ölçeğe tam dik bak; kesim sonrasında hem net boyu hem de kalan stoğu kumpas/metre ile doğrula.',
   tip: 'Şerit metrenin ucundaki kancanın 1 mm civarı hareket payı bilerek yapılır (iç ve dış ölçüm telafisi için).',
   safety: [
    'Çelik şerit metreyi hızla geri sararken parmaklarını keskin metal şeritten koru.',
    'Kumpas çenelerini döner makine veya çalışan parça üzerinde asla kullanma.',
    'Ölçüm öncesi kumpasın 0 sıfırlamasını kontrol et.'
   ],
   svg: () =>
    '<svg class="tool-svg tool-caliper" viewBox="0 0 240 132" role="img" aria-label="Ölçüm kumpası simülasyonu">' +
     // Olculen ahsap parca
     '<rect x="46" y="76" width="86" height="28" fill="#ecc07b" stroke="#193830" stroke-width="2"/>' +
     // Sabit cetvel govdesi
     '<rect x="34" y="46" width="176" height="16" fill="#c7d1d6" stroke="#193830" stroke-width="1.8"/>' +
     '<path d="M34 46 L46 46 L46 106 L34 94 Z" fill="#9fb0b8" stroke="#193830" stroke-width="1.8"/>' +
     '<path d="M56 46v7 M68 46v10 M80 46v7 M92 46v10 M104 46v7 M116 46v10 M128 46v7 M140 46v10 M152 46v7 M164 46v10 M176 46v7 M188 46v10" stroke="#193830" stroke-width="1.3"/>' +
     // Kayan cene
     '<g class="anim-caliper">' +
      '<path d="M132 42 L152 42 L152 66 L142 66 L142 106 L132 94 Z" fill="#2c3a40" stroke="#193830" stroke-width="1.8"/>' +
      '<rect x="136" y="48" width="12" height="10" fill="#f5d48c"/>' +
     '</g>' +
     '<text x="120" y="18" text-anchor="middle" fill="#193830" font-size="10.5" font-family="monospace" font-weight="700">0 mm REFERANS · MİLİMETRİK DOĞRULAMA</text>' +
    '</svg>'
  }
 };

 const TRACK_TOOLS = {
  raf: ['tezgah_testere', 'planya', 'kumpas'],
  kutu: ['matkap', 'gonye', 'kumpas'],
  cerceve: ['gonye', 'tezgah_testere', 'kumpas'],
  cekmece: ['freze', 'tezgah_testere', 'kumpas'],
  masa: ['planya', 'tezgah_testere', 'matkap', 'gonye', 'freze']
 };

 function getForTrack(trackId){
  const ids = TRACK_TOOLS[trackId] || ['tezgah_testere', 'gonye', 'kumpas'];
  return ids.map(id => TOOLS[id]).filter(Boolean);
 }

 function getAll(){
  return Object.values(TOOLS);
 }

 function renderToolCard(tool, compact){
  return '<div class="tool-card" data-tool-id="'+tool.id+'">' +
   '<div class="tool-head">' +
    '<div><small>'+tool.category.toUpperCase()+'</small><h3>'+tool.name+'</h3></div>' +
    '<button type="button" class="btn-sm tool-demo-btn" data-demo-tool="'+tool.id+'">▶ Sına</button>' +
   '</div>' +
   '<div class="tool-stage">'+tool.svg()+'</div>' +
   '<div class="tool-ppe">'+tool.ppe.map(p => '<span>'+p+'</span>').join('')+'</div>' +
   (compact
    ? '<details class="bom-details"><summary>Teknik &amp; ⚠ Güvenlik ('+tool.safety.length+')</summary><p style="margin:6px 0;font-size:13px">'+tool.technique+'</p><div class="tool-safety"><ul>'+tool.safety.map(s => '<li>'+s+'</li>').join('')+'</ul></div></details>'
    : '<p style="margin:4px 0;font-size:13.5px"><strong>Teknik:</strong> '+tool.technique+'</p><div class="tool-safety"><strong>⚠ Güvenlik:</strong><ul>'+tool.safety.map(s => '<li>'+s+'</li>').join('')+'</ul></div>') +
  '</div>';
 }

 function renderManualSection(trackId, extraToolIds){
  const list = getForTrack(trackId).slice();
  (extraToolIds || []).forEach(id => {
   if(TOOLS[id] && !list.some(t => t.id === id)) list.push(TOOLS[id]);
  });
  return '<section class="tool-manual-block" aria-label="Aletler ve güvenlik">' +
   '<div class="line" style="justify-content:space-between">' +
    '<h2 style="margin:0;font-size:20px">Aletler &amp; Güvenlik</h2>' +
    '<button type="button" class="btn-sm" onclick="TALAS.uygulama.openToolGuide()">Tüm 6 Alet →</button>' +
   '</div>' +
   '<div class="tool-grid">' +
    list.map(t => renderToolCard(t, true)).join('') +
   '</div>' +
  '</section>';
 }

 function bindEffects(rootEl){
  if(!rootEl) return;
  rootEl.querySelectorAll('[data-demo-tool]').forEach(btn => {
   btn.addEventListener('click', () => {
    const id = btn.dataset.demoTool;
    const tool = TOOLS[id];
    const card = btn.closest('.tool-card');
    if(!tool || !card) return;
    card.classList.remove('is-active');
    void card.offsetWidth; // CSS animasyonunu bastan tetikle
    card.classList.add('is-active');
    if(window.TALAS.ses) window.TALAS.ses.play(tool.sound || 'tick');
    setTimeout(() => card.classList.remove('is-active'), 1400);
   });
  });
 }

 return {
  TOOLS,
  TRACK_TOOLS,
  getForTrack,
  getAll,
  renderToolCard,
  renderManualSection,
  bindEffects
 };
})();
