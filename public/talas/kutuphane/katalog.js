window.TALAS = window.TALAS || {};

// IKEA ahşap masa, sandalye ve tabure referans kütüphanesi (12 model).
// Not: Telif hakları nedeniyle resmi IKEA PDF dosyaları kopyalanıp dağıtılmaz; her kayıt
// resmi ikea.com.tr arama/ürün bağlantısını ve TALAŞ için özgün eğitim/marangozluk analizini içerir.
window.TALAS.kutuphane = (function(){

 const ITEMS = [
  // ===================== MASALAR (4) =====================
  {
   id: 'ingo_masa',
   category: 'masa',
   categoryLabel: 'Masa',
   name: 'INGO',
   subtitle: 'Masif çam mutfak masası',
   articleCode: '146.300.09',
   wood: 'Masif çam (işlenmemiş)',
   woodMat: 'pine',
   dims: { w: 1200, d: 750, h: 730, topT: 28, legB: 55, overhang: 45 },
   joinery: 'Kayıt çerçevesi + köşe metal braket + cıvata/somun',
   difficulty: 'Başlangıç',
   officialUrl: 'https://www.ikea.com.tr/arama?k=14630009',
   manualFile: 'kutuphane/kilavuzlar/masalar/ingo.md',
   maxLoadKg: null,
   parts: [
    { kod: 'P01', ad: 'Masif çam masa tablası', adet: 1, olcu: '1200 × 750 × 28 mm (tahmini kesit)' },
    { kod: 'A01', ad: 'Kare masa ayağı', adet: 4, olcu: '702 × 55 × 55 mm' },
    { kod: 'K01', ad: 'Uzun kayıt (ön / arka)', adet: 2, olcu: '1000 × 70 × 20 mm' },
    { kod: 'K02', ad: 'Kısa kayıt (sol / sağ)', adet: 2, olcu: '550 × 70 × 20 mm' }
   ],
   hardware: ['4× köşe metal braketi', '8× M6 cıvata + pul + somun', '12× tabla sabitleme vidası (hareket paylı)'],
   steps: [
    'Tablayı koruyucu mat üzerine ters çevirerek yatır; referans kenarlarını belirle.',
    'Uzun ve kısa kayıtları 90° gönye ile çerçeve hâline getirip köşe braketlerini tuttur.',
    'Dört masif çam ayağı köşe braketlerine yerleştirip cıvataları önce elle tuttur.',
    'Alt çerçeve dış çaprazlarını (AC = BD) eşitle, tüm cıvataları sık ve masayı düz zeminde kontrol et.',
    'İşlenmemiş çam yüzeyi 180–240 kum zımpara sonrası yağ, cila veya ahşap verniğiyle koru.'
   ],
   safety: 'Masayı kaldırırken iki kişi çalış; işlenmemiş çamı yağ/cila ile korurken ortamı havalandır ve yağlı bezleri kapalı metal kapta sakla.'
  },
  {
   id: 'jokkmokk_masa',
   category: 'masa',
   categoryLabel: 'Masa',
   name: 'JOKKMOKK (Masa)',
   subtitle: 'Masif çam antika vernikli mutfak masası',
   articleCode: '502.111.04',
   wood: 'Masif çam (antika vernik)',
   woodMat: 'oak',
   dims: { w: 1180, d: 740, h: 740, topT: 26, legB: 52, overhang: 40 },
   joinery: 'Kavela + köşe cıvata + alt kayıt çerçevesi',
   difficulty: 'Başlangıç',
   officialUrl: 'https://www.ikea.com.tr/arama?k=50211104',
   manualFile: 'kutuphane/kilavuzlar/masalar/jokkmokk_masa.md',
   maxLoadKg: null,
   parts: [
    { kod: 'P01', ad: 'Masa tablası', adet: 1, olcu: '1180 × 740 × 26 mm' },
    { kod: 'A01', ad: 'Masa ayağı', adet: 4, olcu: '714 × 52 × 52 mm' },
    { kod: 'K01', ad: 'Uzun kayıt', adet: 2, olcu: '996 × 65 × 18 mm' },
    { kod: 'K02', ad: 'Kısa kayıt', adet: 2, olcu: '556 × 65 × 18 mm' }
   ],
   hardware: ['8× ahşap kavela', '8× alyan bağlantı vidası', '4× köşe takviye plakası'],
   steps: [
    'Tabla alt yüzünü temiz yumuşak zemin üzerine koy.',
    'Kayıt çerçevesini kavelalarla ayaklara kuru prova ederek hizala.',
    'Köşe cıvatalarını alyan anahtarla çapraz sırayla sık.',
    'Çaprazları (AC = BD) ve dört ayağın düz zeminde sallanmadığını doğrula.'
   ],
   safety: 'Montajdan 2 hafta sonra tüm alyan vidalarını tekrar kontrol edip sık; ahşap mevsimsel nemle çalışabilir.'
  },
  {
   id: 'lisabo_masa',
   category: 'masa',
   categoryLabel: 'Masa',
   name: 'LISABO',
   subtitle: 'Dişbudak kaplama tabla ve masif huş ayaklı masa',
   articleCode: '702.943.39',
   wood: 'Dişbudak kaplama + masif huş ayaklar',
   woodMat: 'birch',
   dims: { w: 1400, d: 780, h: 740, topT: 24, legB: 48, overhang: 60 },
   joinery: 'Kama kavelalı (wedge dowel) tek bağlantı mekanizması',
   difficulty: 'Orta',
   officialUrl: 'https://www.ikea.com.tr/arama?k=70294339',
   manualFile: 'kutuphane/kilavuzlar/masalar/lisabo.md',
   maxLoadKg: null,
   parts: [
    { kod: 'P01', ad: 'Dişbudak kaplama masa tablası', adet: 1, olcu: '1400 × 780 × 24 mm' },
    { kod: 'A01', ad: 'Konik masif huş ayak (kama bağlantılı)', adet: 4, olcu: '716 × Ø48 mm (eğimli)' }
   ],
   hardware: ['4× kama kavela bağlantı yuvası', '4× tekli kilitleme vidası / anahtar'],
   steps: [
    'Tablayı çizilmeye karşı yumuşak koruyucu örtü üzerine ters yerleştir.',
    'Her masif huş ayağı kendi açılı kama yuvasına yön işaretine göre oturt.',
    'Tekli bağlantı elemanını aşırı zorlamadan kilitle.',
    'Masayı iki kişiyle çevirip dört ayağın zemine eşit bastığını kontrol et.'
   ],
   safety: 'Kaplama yüzeyi sert zımparalama; konik ayakları yana doğru kanırtarak çevirme, iki kişiyle dik kaldır.'
  },
  {
   id: 'skogsta_masa',
   category: 'masa',
   categoryLabel: 'Masa',
   name: 'SKOGSTA',
   subtitle: 'Masif akasya 8 kişilik yemek masası',
   articleCode: '704.192.64',
   wood: 'Masif akasya (ağır sert ağaç)',
   woodMat: 'dark',
   dims: { w: 2350, d: 1000, h: 730, topT: 36, legB: 85, overhang: 90 },
   joinery: 'Ağır masif alt karkas + travers kayıt + pul/somunlu cıvata',
   difficulty: 'İleri',
   officialUrl: 'https://www.ikea.com.tr/arama?k=70419264',
   manualFile: 'kutuphane/kilavuzlar/masalar/skogsta.md',
   maxLoadKg: null,
   parts: [
    { kod: 'P01', ad: 'Masif akasya tabla (kalın)', adet: 1, olcu: '2350 × 1000 × 36 mm' },
    { kod: 'A01', ad: 'Masif akasya kalın ayak', adet: 4, olcu: '694 × 85 × 85 mm' },
    { kod: 'K01', ad: 'Alt uzun travers kayıt', adet: 2, olcu: '1980 × 90 × 32 mm' },
    { kod: 'K02', ad: 'Yan ayak bağlantı traversi', adet: 2, olcu: '720 × 85 × 32 mm' }
   ],
   hardware: ['16× M8 bağlantı cıvatası + rondela', '8× ahşap kavela', '12× tabla hareket paylı bağlantı vidası'],
   steps: [
    'Ağır masif akasya tablayı en az iki kişiyle koruyucu yüzey üzerine yerleştir.',
    'İki yan ayak çiftini yan traverslerle birleştirip 90° gönye kontrolü yap.',
    'Uzun alt travers kayıtlarını bağlayarak rijit alt iskeleti oluştur.',
    'Tablayı mevsimsel çalışmaya izin veren oval delikli bağlantılarla iskelete sabitle.',
    'Çaprazları ölç ve tüm cıvataları torklu biçimde sırayla sık.'
   ],
   safety: 'Masif akasya tabla çok ağırdır — tek başına kaldırma! Parmak sıkışmasına karşı montajda destek takozları kullan.'
  },

  // ===================== SANDALYELER (4) =====================
  {
   id: 'stefan_sandalye',
   category: 'sandalye',
   categoryLabel: 'Sandalye',
   name: 'STEFAN',
   subtitle: 'Masif çam klasik yemek sandalyesi',
   articleCode: '903.392.33',
   wood: 'Masif çam / sert ağaç',
   woodMat: 'pine',
   dims: { w: 420, d: 490, h: 900, seatH: 450, seatD: 370 },
   joinery: 'Ø8 kavela (101350) + alyan başlık vida (104322)',
   difficulty: 'Başlangıç',
   officialUrl: 'https://www.ikea.com.tr/arama?k=90339233',
   manualFile: 'kutuphane/kilavuzlar/sandalyeler/stefan.md',
   maxLoadKg: 110,
   parts: [
    { kod: 'A01', ad: 'Arka ayak + sırt dikmesi (sol/sağ)', adet: 2, olcu: '900 × 38 × 32 mm' },
    { kod: 'A02', ad: 'Ön ayak (sol/sağ)', adet: 2, olcu: '440 × 35 × 35 mm' },
    { kod: 'P01', ad: 'Masif oturma tablası', adet: 1, olcu: '420 × 370 × 20 mm' },
    { kod: 'K01', ad: 'Ön/arka ve yan oturma kayıtları', adet: 4, olcu: '340–360 × 55 × 20 mm' },
    { kod: 'K02', ad: 'Sırt yatay çıtaları', adet: 2, olcu: '350 × 60 × 18 mm' }
   ],
   hardware: ['8× ahşap kavela (ref. 101350)', '10× alyan vida (ref. 104322)', '4× oturma sabitleme vidası'],
   steps: [
    'Önce iki yan çerçeveyi (ön ayak + arka dikme + yan kayıt) kavelalarla birleştir.',
    'Sırt çıtalarını ve ön/arka kayıtları iki yan çerçevenin arasına yerleştir.',
    'Sandalyeyi düz zemine koyup ağırlıkla dört ayağın sallanmadan bastığını gör, sonra alyan vidaları sık.',
    'Oturma tablasını alttan dört köşe vidasıyla sabitle.'
   ],
   safety: 'Dört ayak tam düz zemine oturmadan vidaları sonuna kadar sıkma; aksi hâlde sandalye çapraz sallanır.'
  },
  {
   id: 'ivar_sandalye',
   category: 'sandalye',
   categoryLabel: 'Sandalye',
   name: 'IVAR (Sandalye)',
   subtitle: 'Masif çam doğal ahşap sandalye',
   articleCode: '902.639.02',
   wood: 'Masif çam (işlenmemiş)',
   woodMat: 'pine',
   dims: { w: 410, d: 500, h: 950, seatH: 450, seatD: 390 },
   joinery: 'Kavela + gizli silindirik somun + alyan cıvata',
   difficulty: 'Başlangıç',
   officialUrl: 'https://www.ikea.com.tr/arama?k=90263902',
   manualFile: 'kutuphane/kilavuzlar/sandalyeler/ivar_sandalye.md',
   maxLoadKg: 110,
   parts: [
    { kod: 'A01', ad: 'Yüksek sırt dikmesi (sol/sağ)', adet: 2, olcu: '950 × 40 × 30 mm' },
    { kod: 'A02', ad: 'Ön ayak', adet: 2, olcu: '440 × 36 × 36 mm' },
    { kod: 'P01', ad: 'Masif çam oturak', adet: 1, olcu: '410 × 390 × 20 mm' },
    { kod: 'K01', ad: 'Sırt dikey/yatay çıtalar ve kayıtlar', adet: 6, olcu: '330–370 × 45 × 18 mm' }
   ],
   hardware: ['10× ahşap kavela', '8× silindirik somun + M6 cıvata', '4× oturak vidası'],
   steps: [
    'Arka sırt dikmeleri ile yatay sırt çıtalarını kavela kullanarak birleştir.',
    'Ön ayakları ve yan alt kayıtları silindirik somunların yuva yönüne dikkat ederek tak.',
    'Düz zeminde gönye ve denge kontrolü yaptıktan sonra tüm cıvataları sık.',
    'Oturak tablasını hizalayıp alttan vidala; ham çamı istenirse yağla/vernikle.'
   ],
   safety: 'Silindirik somunların vida eksenine tam dik baktığından emin ol; zorlayarak vida dişini sıyırma.'
  },
  {
   id: 'ingolf_sandalye',
   category: 'sandalye',
   categoryLabel: 'Sandalye',
   name: 'INGOLF (Sandalye)',
   subtitle: 'Geleneksel çerçeveli masif ahşap sandalye',
   articleCode: '701.032.50',
   wood: 'Masif çam / kauçuk ağacı / huş',
   woodMat: 'oak',
   dims: { w: 430, d: 520, h: 910, seatH: 440, seatD: 390 },
   joinery: 'Kavela + köşe destek takozu + bağlantı cıvatası',
   difficulty: 'Orta',
   officialUrl: 'https://www.ikea.com.tr/arama?k=INGOLF+sandalye',
   manualFile: 'kutuphane/kilavuzlar/sandalyeler/ingolf_sandalye.md',
   maxLoadKg: 110,
   parts: [
    { kod: 'A01', ad: 'Arka çerçeve ve sırt paneli', adet: 1, olcu: '430 × 910 mm (ön montajlı sırt)' },
    { kod: 'A02', ad: 'Ön ayak (sol/sağ)', adet: 2, olcu: '425 × 38 × 38 mm' },
    { kod: 'K01', ad: 'Oturma çerçeve kayıtları (4 kenar)', adet: 4, olcu: '350–400 × 58 × 20 mm' },
    { kod: 'P01', ad: 'Şekilli oturma tablası', adet: 1, olcu: '430 × 390 × 22 mm' }
   ],
   hardware: ['8× ahşap kavela', '8× bağlantı cıvatası + pul', '4× köşe takviye bloğu', '4× oturak vidası'],
   steps: [
    'Arka sırt çerçevesine yan oturma kayıtlarını kavela ile oturt.',
    'Ön ayakları ve ön kaydı birleştirip arka gruba bağla.',
    'Dört köşe destek takozunu sabitleyip düz zeminde denge kontrolü yap.',
    'Oturma tablasını eşit ön/yan taşmayla alttan vidala.'
   ],
   safety: 'Sandalye üzerinde ayakta durma; köşe destek takozları yanal yük direnci için eksiksiz takılmalıdır.'
  },
  {
   id: 'jokkmokk_sandalye',
   category: 'sandalye',
   categoryLabel: 'Sandalye',
   name: 'JOKKMOKK (Sandalye)',
   subtitle: 'Masif çam antika vernikli yemek sandalyesi',
   articleCode: '502.111.04',
   wood: 'Masif çam (antika vernik)',
   woodMat: 'oak',
   dims: { w: 410, d: 470, h: 900, seatH: 440, seatD: 370 },
   joinery: 'Kavela + açılı sırt bağlantısı + alt kayıt çerçevesi',
   difficulty: 'Başlangıç',
   officialUrl: 'https://www.ikea.com.tr/arama?k=50211104',
   manualFile: 'kutuphane/kilavuzlar/sandalyeler/jokkmokk_sandalye.md',
   maxLoadKg: 110,
   parts: [
    { kod: 'A01', ad: 'Arka sırt ayakları', adet: 2, olcu: '900 × 36 × 30 mm' },
    { kod: 'A02', ad: 'Ön ayaklar', adet: 2, olcu: '425 × 34 × 34 mm' },
    { kod: 'P01', ad: 'Oturma tablası', adet: 1, olcu: '410 × 370 × 20 mm' },
    { kod: 'K01', ad: 'Kayıt ve alt gergi çıtaları', adet: 6, olcu: '330–360 × 45 × 18 mm' }
   ],
   hardware: ['8× kavela', '10× alyan vida', '4× oturak sabitleme vidası'],
   steps: [
    'Sol ve sağ yan ayak/kayıt çiftlerini kavelalarla oluştur.',
    'Sırt çıtası ve ön/arka kayıtları araya yerleştirip vidaları yarım sık.',
    'Düz zeminde dört ayağı oturtup çapraz sırayla son sıkmayı yap.',
    'Oturma tablasını alttan sabitle.'
   ],
   safety: 'Sıfırdan üretimde arka ayak eğim açısını (yaklaşık 5–8°) şablonla iki ayakta birebir eşitle.'
  },

  // ===================== TABURELER (4) =====================
  {
   id: 'bekvam_tabure',
   category: 'tabure',
   categoryLabel: 'Tabure',
   name: 'BEKVÄM',
   subtitle: 'Masif kayın 2 basamaklı ahşap tabure',
   articleCode: '601.788.87',
   wood: 'Masif kayın (işlenmemiş)',
   woodMat: 'birch',
   dims: { w: 430, d: 390, h: 500, topT: 22, legB: 32 },
   joinery: 'Açılı ayak + 2 basamaklı kavela ve çapraz kayıt bağlantısı',
   difficulty: 'Orta',
   officialUrl: 'https://www.ikea.com.tr/arama?k=60178887',
   manualFile: 'kutuphane/kilavuzlar/tabureler/bekvam.md',
   maxLoadKg: 100,
   parts: [
    { kod: 'P01', ad: 'Üst basamak (taşıma yarıklı)', adet: 1, olcu: '430 × 215 × 22 mm' },
    { kod: 'P02', ad: 'Alt basamak', adet: 1, olcu: '380 × 175 × 22 mm' },
    { kod: 'A01', ad: 'Eğimli masif kayın yan ayaklar', adet: 4, olcu: '515 × 48 × 24 mm (açılı kesim)' },
    { kod: 'K01', ad: 'Yatay gergi ve basamak destek kayıtları', adet: 4, olcu: '340–370 × 45 × 20 mm' }
   ],
   hardware: ['8× ahşap kavela', '12× alyan bağlantı vidası', '8× basamak sabitleme vidası'],
   steps: [
    'Sol ve sağ yan A-çerçevelerini eğimli ayaklar ve yan desteklerle kur.',
    'Arka gergi çıtalarını takarak iki yan çerçeveyi birleştir.',
    'Alt ve üst masif kayın basamakları kavela ve vidalarla sabitle.',
    'Düz zeminde 4 ayağın tam oturduğunu doğrula; kaymaz yüzey için sert vernik değil mat yağ/kaymaz şerit düşün.'
   ],
   safety: 'Maksimum yük 100 kg. Kaygan parlak cila uygulama; en üst basamakta dengesiz uzanma ve düzenli vida kontrolünü ihmal etme.'
  },
  {
   id: 'oddvar_tabure',
   category: 'tabure',
   categoryLabel: 'Tabure',
   name: 'ODDVAR',
   subtitle: 'Masif çam 4 ayaklı klasik tabure',
   articleCode: '202.493.30',
   wood: 'Masif çam (işlenmemiş)',
   woodMat: 'pine',
   dims: { w: 320, d: 320, h: 450, topT: 22, legB: 32, seatW: 280 },
   joinery: 'Kare oturak + 4 ayak + 8 alt/üst kayıt (kavela & vida)',
   difficulty: 'Başlangıç',
   officialUrl: 'https://www.ikea.com.tr/arama?k=20249330',
   manualFile: 'kutuphane/kilavuzlar/tabureler/oddvar.md',
   maxLoadKg: 100,
   parts: [
    { kod: 'P01', ad: 'Kare masif çam oturma tablası', adet: 1, olcu: '280 × 280 × 22 mm' },
    { kod: 'A01', ad: 'Hafif dışa açılı çam ayak', adet: 4, olcu: '435 × 32 × 32 mm' },
    { kod: 'K01', ad: 'Üst kayıt çıtaları', adet: 4, olcu: '220 × 40 × 18 mm' },
    { kod: 'K02', ad: 'Alt ayak basma gergi çıtaları', adet: 4, olcu: '250 × 28 × 18 mm' }
   ],
   hardware: ['8× ahşap kavela', '12× bağlantı vidası', '4× oturak alt vidası'],
   steps: [
    'İki karşılıklı yan çerçeveyi (2 ayak + 1 üst kayıt + 1 alt gergi) kur.',
    'Kalan üst ve alt kayıtlarla iki çerçeveyi kare iskelete birleştir.',
    'Oturma tablasını eşit taşmayla üst kayıtlara alttan vidala.',
    'Düz zeminde 4 ayağı kontrol edip tüm vidaları son kez sık.'
   ],
   safety: 'Maksimum yük 100 kg. Sıfırdan üretimde 4 ayağın boyunu tek dayamada (stop block) birebir aynı kes.'
  },
  {
   id: 'ingolf_tabure',
   category: 'tabure',
   categoryLabel: 'Tabure',
   name: 'INGOLF (Tabure)',
   subtitle: 'Dikdörtgen masif ahşap tabure',
   articleCode: '402.485.27',
   wood: 'Masif çam / venge boyalı ahşap',
   woodMat: 'dark',
   dims: { w: 400, d: 300, h: 450, topT: 24, legB: 36 },
   joinery: 'Kayıt çerçevesi + alt gergi + kavela & alyan vida',
   difficulty: 'Başlangıç',
   officialUrl: 'https://www.ikea.com.tr/arama?k=40248527',
   manualFile: 'kutuphane/kilavuzlar/tabureler/ingolf_tabure.md',
   maxLoadKg: 100,
   parts: [
    { kod: 'P01', ad: 'Dikdörtgen oturma tablası', adet: 1, olcu: '400 × 300 × 24 mm' },
    { kod: 'A01', ad: 'Kare ahşap ayak', adet: 4, olcu: '426 × 36 × 36 mm' },
    { kod: 'K01', ad: 'Uzun üst/alt kayıtlar', adet: 4, olcu: '300 × 45 × 18 mm' },
    { kod: 'K02', ad: 'Kısa üst/alt kayıtlar', adet: 4, olcu: '200 × 45 × 18 mm' }
   ],
   hardware: ['8× kavela', '8× alyan bağlantı vidası', '4× oturak sabitleme vidası'],
   steps: [
    'Kısa yan ayak çiftlerini kavela ve kayıtlarla birleştir.',
    'Uzun kayıtları ve alt ayak gergilerini takarak dikdörtgen gövdeyi oluştur.',
    'Gönye ve çapraz (AC = BD) kontrolü yapıp vidaları sık.',
    'Dikdörtgen oturma tablasını alttan dört köşeden sabitle.'
   ],
   safety: 'Tabureyi merdiven yerine kullanma; tüm gergi çıtalarının sıkı olduğundan emin ol.'
  },
  {
   id: 'kyrre_tabure',
   category: 'tabure',
   categoryLabel: 'Tabure',
   name: 'KYRRE',
   subtitle: 'Huş 3 ayaklı istiflenebilir ahşap tabure',
   articleCode: '604.169.25',
   wood: 'Bükülmüş huş kontrplak / huş kaplama',
   woodMat: 'birch',
   dims: { w: 420, d: 380, h: 450, topT: 18, legB: 30, seatDia: 340 },
   joinery: 'Üçgen simetrik (120°) bükülmüş ahşap ayak + alt plaka vidası',
   difficulty: 'Orta',
   officialUrl: 'https://www.ikea.com.tr/arama?k=60416925',
   manualFile: 'kutuphane/kilavuzlar/tabureler/kyrre.md',
   maxLoadKg: 100,
   parts: [
    { kod: 'P01', ad: 'Üçgen yuvarlatılmış huş oturma tablası', adet: 1, olcu: 'Ø340 × 18 mm' },
    { kod: 'A01', ad: 'L-bükümlü huş lamine ayak (120°)', adet: 3, olcu: '440 × 38 × 22 mm (bükümlü)' }
   ],
   hardware: ['9× M6 vida + pul (ayak başı 3 bağlantı)', '3× zemin koruyucu keçe'],
   steps: [
    'Oturma tablasını çizilmemesi için yumuşak yüzey üzerine ters koy.',
    '3 adet L-bükümlü huş ayağı 120° simetri eksenindeki deliklere oturt.',
    'Her ayağın 3 vidasını önce elle tuttur, ardından dengeli biçimde sık.',
    'Tabureyi çevirip üç ayağın zemin temasını doğrula (3 ayaklı yapı düzensiz zeminde sallanmaz!).'
   ],
   safety: 'Bükülmüş lamine ayakları sıfırdan üretmek için buhar veya kalıplı soğuk laminasyon gerekir; keskin köşe zımparası şarttır.'
  }
 ];

 function getAll(){ return ITEMS.slice(); }
 function getById(id){ return ITEMS.find(x => x.id === id) || null; }
 function getByCategory(cat){
  if(!cat || cat === 'tumu') return ITEMS.slice();
  return ITEMS.filter(x => x.category === cat);
 }

 return { ITEMS, getAll, getById, getByCategory };
})();
