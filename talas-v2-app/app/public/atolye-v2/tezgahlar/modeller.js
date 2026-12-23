window.TALAS = window.TALAS || {};
window.TALAS.tezgahlar = window.TALAS.tezgahlar || {};

// TALAŞ · MATRIX STUDIO Tezgâhlar ve İstasyonlar Model Kataloğu (TZ-01..TZ-08)
// 8 parametrik istasyon modeli, özel SVG küçük görseller ve 3B Three.js istasyon çizicisi
// (TZ-08 üzerinde birebir ölçekte TT-02 Üç Ayaklı Üçgen Tabure montaj provası dahil).
window.TALAS.tezgahlar.modeller = (function(){
 'use strict';

 function clampNum(val, min, max, fallback){
  const n = Number(val);
  if(!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, Math.round(n)));
 }

 // Deterministik parametrik raf net genişlik hesabı (AI'ya atfedilmez):
 // Örnek: dış en 800, toplam pay 2, yanlar 18 -> 762; yanlar 16 -> 766.
 function computeInnerShelfNetWidth(outerW, sideT, totalClearance){
  const ow = Number(outerW) || 0;
  const st = Number(sideT) || 0;
  const cl = (totalClearance === undefined || totalClearance === null) ? 2 : Number(totalClearance);
  return Math.max(50, Math.round(ow - 2 * st - cl));
 }

 // ===================== 8 MATRIX STUDIO İSTASYON MODELİ =====================
 const MATRIX_MODELS = [
  // ---------- TZ-01: Gönye Kesim İstasyonu ----------
  {
   id: 'tz01_gonye_istasyonu',
   category: 'tezgah',
   categoryLabel: 'Tezgâh ve İstasyon',
   code: 'TZ-01',
   name: 'Gönye Kesim İstasyonu',
   subtitle: 'Düşük orta makine tablası, sağ-sol destek kanatları ve sürekli arka dayamalı gönye istasyonu',
   wood: '18 mm huş kontrplak + 60×60 çam karkas',
   woodMat: 'birch',
   stationType: 'kesim',
   resourceRole: 'kesim',
   requiresOwnExistence: false,
   dims: { w: 2400, d: 700, h: 900, topT: 18, legB: 60, sawDeckDrop: 95, centerBayW: 680, overhang: 25 },
   defaultPlacement: { x: 0, y: 0, rot: 0, clearance: { front: 900, back: 120, left: 300, right: 300 } },
   keyAngle: 'Karkas 90° · Gönye dayama hizası 90° · Köşe takozu 45° / 45°',
   joinery: '60×60 karkas + gömme makine tablası + sürekli T-kanal dayama',
   difficulty: 'Orta',
   manualFile: 'kutuphane/kilavuzlar/tezgahlar/tz01_gonye_istasyonu.md',
   specSources: [
    'Taban alanı 2400 × 700 × 900 mm: MATRIX STUDIO yerleşim taslağı',
    'Makine tablası düşürme kotu (95 mm): Geçici varsayım — gönye testere modeli doğrulanınca güncellenir'
   ],
   compatibleEquipment: [
    'Gönye kesim testeresi (model henüz bilinmiyor)',
    'Scheppach DC500 toz emiş hattı (arka emiş boşluğu)',
    'Ayarlı boy stoperi ve alüminyum T-kanal'
   ],
   missingSpecs: [
    'Gönye testere marka/modeli henüz bilinmiyor',
    'Testere tabanından kesim tablası üstüne olan net yükseklik (sawDeckDrop, mm) ölçülmeli',
    'Kızaklı gönye testere seçilirse arka sürgü kolu için duvar boşluğu doğrulanmalı'
   ],
   editableParams: [
    { key: 'w', label: 'Toplam Genişlik (mm)', min: 1600, max: 3200, step: 50, value: 2400, unit: 'mm', source: 'MATRIX taslak' },
    { key: 'd', label: 'Derinlik (mm)', min: 550, max: 900, step: 25, value: 700, unit: 'mm', source: 'MATRIX taslak' },
    { key: 'h', label: 'Kanat Çalışma Kotu (mm)', min: 800, max: 1000, step: 10, value: 900, unit: 'mm', source: 'MATRIX hedef' },
    { key: 'centerBayW', label: 'Orta Makine Boşluğu (mm)', min: 550, max: 950, step: 10, value: 680, unit: 'mm', source: 'Tahmini — makine bekleniyor' },
    { key: 'sawDeckDrop', label: 'Makine Tabla Kot Farkı (mm)', min: 65, max: 145, step: 5, value: 95, unit: 'mm', source: 'Bilinmiyor — ölçüm gerekli' }
   ],
   parts: [
    { kod: 'P01', ad: 'Sol ve sağ destek kanat tablası', adet: 2, boy: 860, en: 700, kalinlik: 18, aciSol: '90°', aciSag: '90°', egim: '0° yatay', baglanti: 'Üst karkasa alttan vida' },
    { kod: 'P02', ad: 'Orta gönye makine tablası (düşük kot)', adet: 1, boy: 680, en: 700, kalinlik: 18, aciSol: '90°', aciSag: '90°', egim: '0° (-95 mm kot)', baglanti: 'Kademeli ara kayıtlara cıvata' },
    { kod: 'P03', ad: 'Alt boydan boya malzeme rafı', adet: 2, boy: 800, en: 580, kalinlik: 18, aciSol: '90°', aciSag: '90°', egim: '0° alt raf', baglanti: 'Alt kayıtlara oturtma' },
    { kod: 'A01', ad: 'Ana köşe ve orta bölme ayağı (60×60)', adet: 8, boy: 882, en: 60, kalinlik: 60, aciSol: '90°', aciSag: '90°', egim: '0° dik', baglanti: 'Kayıtlara M8 + kavela' },
    { kod: 'K01', ad: 'Kanat üst ve alt uzun kaydı', adet: 8, boy: 740, en: 80, kalinlik: 40, aciSol: '90°', aciSag: '90°', egim: '0° yatay', baglanti: 'Ayaklara kavela + vida' },
    { kod: 'K02', ad: 'Kısa derinlik kaydı', adet: 8, boy: 580, en: 80, kalinlik: 40, aciSol: '90°', aciSag: '90°', egim: '0° yatay', baglanti: 'Yan çerçeve bağlantısı' },
    { kod: 'K03', ad: 'Sürekli arka dayama çıtası (fence)', adet: 2, boy: 860, en: 90, kalinlik: 18, aciSol: '90°', aciSag: '90°', egim: '90° dik dayama', baglanti: 'Kanat arkasına gönyeli vida' },
    { kod: 'D01', ad: 'Ayarlı seviye ayağı (M10)', adet: 8, boy: 60, en: 40, kalinlik: 40, aciSol: '90°', aciSag: '90°', egim: '0° taban', baglanti: 'Ayak altlarına çakma somun' }
   ],
   hardware: ['8× M10 ayarlı seviye ayağı', '32× Ø10×50 kavela', '48× 5×60 karkas vidası', '2× 860 mm alüminyum T-kanal', '4× makine sabitleme cıvatası (makine gelince doğrulanacak)'],
   steps: [
    'Sol ve sağ kanat karkaslarını (A01, K01, K02) 90° gönyede birleştirip çapraz ölçülerini eşitle.',
    'Orta gönye makine yuvasını makinenin gerçek taban yüksekliğine (sawDeckDrop) göre kademeli kayıtlarla bağla.',
    'Alt rafları (P03) ve üst destek kanatlarını (P01) oturt; orta makine tablasını (P02) sabitle.',
    'Gönye testere yerine konduğunda testere tablası ile sağ-sol kanatların mastarla birebir aynı kotta olduğunu doğrula.',
    'Arka dayama çıtalarını (K03) makine dayamasıyla tam doğrusal hizalayıp T-kanal ve stoperi monte et.'
   ],
   safety: 'Gönye testere marka/modeli doğrulanmadan orta makine tablası kotunu (P02) nihai olarak vidalama; kızaklı modellerde arka duvar boşluğunu mutlaka test et.'
  },

  // ---------- TZ-02: Modüler Arka Raf ----------
  {
   id: 'tz02_moduler_raf',
   category: 'tezgah',
   categoryLabel: 'Tezgâh ve İstasyon',
   code: 'TZ-02',
   name: 'Modüler Arka Raf',
   subtitle: 'Kutu ölçülerine göre ayarlanabilir açıklıklı, duvar ankrajlı yüksek atölye depolama rafı',
   wood: '18 mm huş kontrplak + 45×70 çam dikme',
   woodMat: 'pine',
   stationType: 'depolama',
   resourceRole: 'depolama',
   requiresOwnExistence: false,
   dims: { w: 2000, d: 500, h: 2000, topT: 18, legB: 45, shelfCount: 5, sideT: 18, bayCount: 2 },
   defaultPlacement: { x: 2500, y: 0, rot: 0, clearance: { front: 750, back: 40, left: 100, right: 100 } },
   keyAngle: 'Dikme ve raflar 90° · Arka çapraz gergi 45°',
   joinery: '32 mm sistem raf pimi + dikme-kayıt çerçevesi + duvar L-ankraj',
   difficulty: 'Başlangıç',
   manualFile: 'kutuphane/kilavuzlar/tezgahlar/tz02_moduler_raf.md',
   specSources: [
    'Taban alanı 2000 × 500 × 2000 mm: MATRIX STUDIO yerleşim taslağı',
    'İki yan arası raf net eni = Dış En − 2×Yan Kalınlığı − 2 mm pay (deterministik hesap)'
   ],
   compatibleEquipment: [
    'Modüler plastik/ahşap depolama kutuları',
    'Japon Ryoba testere, Dasqua dijital kumpas, Hands minifix aparatı kutusu',
    'İşkence ve sarf malzeme gözleri'
   ],
   missingSpecs: [
    'Mevcut saklama kutularının net dış ölçüleri (en × derinlik × yükseklik) girilmedi',
    'Arka duvar malzemesi (beton / tuğla / alçıpan) ve ankraj dübeli doğrulanmalı'
   ],
   editableParams: [
    { key: 'w', label: 'Toplam Genişlik (mm)', min: 1000, max: 2600, step: 50, value: 2000, unit: 'mm', source: 'MATRIX taslak' },
    { key: 'd', label: 'Raf Derinliği (mm)', min: 350, max: 650, step: 25, value: 500, unit: 'mm', source: 'MATRIX taslak' },
    { key: 'h', label: 'Toplam Yükseklik (mm)', min: 1400, max: 2400, step: 50, value: 2000, unit: 'mm', source: 'MATRIX taslak' },
    { key: 'shelfCount', label: 'Raf Kat Sayısı', min: 3, max: 7, step: 1, value: 5, unit: 'kat', source: 'Kullanıcı ayarı' },
    { key: 'sideT', label: 'Yan Panel / Dikme Kalınlığı (mm)', min: 16, max: 24, step: 2, value: 18, unit: 'mm', source: 'Malzeme seçimi' }
   ],
   parts: [
    { kod: 'A01', ad: 'Dikey taşıyıcı dikme (ön/arka)', adet: 6, boy: 2000, en: 70, kalinlik: 45, aciSol: '90°', aciSag: '90°', egim: '0° dik', baglanti: '32 mm raf pimi delikleri' },
    { kod: 'P01', ad: 'Modüler raf tablası (sol/sağ bölme)', adet: 10, boy: 962, en: 460, kalinlik: 18, aciSol: '90°', aciSag: '90°', egim: '0° yatay', baglanti: '4× Ø5 raf pimi + destek çıtası' },
    { kod: 'K01', ad: 'Raf altı taşıyıcı kayıt çıtası', adet: 10, boy: 962, en: 45, kalinlik: 20, aciSol: '90°', aciSag: '90°', egim: '0° yatay', baglanti: 'Raf sarkmasını önler' },
    { kod: 'K02', ad: 'Yan derinlik bağlama kaydı', adet: 9, boy: 410, en: 50, kalinlik: 24, aciSol: '90°', aciSag: '90°', egim: '0° yan', baglanti: 'Ön ve arka dikmeleri bağlar' },
    { kod: 'K03', ad: 'Arka çapraz rüzgâr gergisi', adet: 2, boy: 1650, en: 45, kalinlik: 18, aciSol: '45°', aciSag: '45°', egim: '45° arka X', baglanti: 'Yanal sallanmayı kilitler' },
    { kod: 'G01', ad: 'Duvar devrilme önleyici L-ankraj', adet: 3, boy: 80, en: 40, kalinlik: 4, aciSol: '90°', aciSag: '90°', egim: 'Üst arka duvar', baglanti: '3× M8 duvar dübeli' }
   ],
   hardware: ['40× Ø5 çelik raf pimi', '36× 5×60 karkas vidası', '3× ağır yük duvar L-ankrajı + M8 dübel', '6× taban ayar pabuç'],
   steps: [
    'Altı dikmeyi (A01) 32 mm aralıklı delik şablonuyla aynı hizada del ve yan çerçeveleri (K02) oluştur.',
    'Üç yan çerçeveyi üst/alt taşıyıcı kayıtlarla (K01) birbirine bağlayıp gönyeyi doğrula.',
    'Arka çapraz gergileri (K03) takarak raf gövdesinin yanal rijitliğini sabitle.',
    'Rafı yerine alıp üstten duvar ankrajlarıyla (G01) mutlaka duvara sabitle.',
    'Modüler raf tablalarını (P01) kutu yüksekliklerine göre raf pimlerine oturt.'
   ],
   safety: '2000 mm yüksekliğindeki modüler raf devrilme riski taşır; üstten en az 3 noktadan (G01) taşıyıcı duvara sabitlenmeden yükleme yapma.'
  },

  // ---------- TZ-03: İ03 Elektronik Tezgâhı ----------
  {
   id: 'tz03_elektronik_tezgahi',
   category: 'tezgah',
   categoryLabel: 'Tezgâh ve İstasyon',
   code: 'TZ-03',
   name: 'İ03 Elektronik Tezgâhı',
   subtitle: '18 mm çam + 18 mm huş lamine üst tabla, 80×80 ayak, 50×100 kayıt, 18 mm çam alt tabla ve kablo geçişi',
   wood: '18 mm çam + 18 mm huş üst tabla · 80×80 ayak · 50×100 kayıt · 18 mm çam alt tabla',
   woodMat: 'birch',
   stationType: 'elektronik',
   resourceRole: 'elektronik',
   requiresOwnExistence: false,
   dims: { w: 1400, d: 700, h: 900, topT: 36, legB: 80, railW: 50, railH: 100, shelfH: 220, cableSlotW: 120, overhang: 35 },
   defaultPlacement: { x: 4600, y: 0, rot: 0, clearance: { front: 850, back: 80, left: 120, right: 120 } },
   keyAngle: 'Tüm birleşimler 90° · Kablo kapağı 45° parmak pahlı',
   joinery: '80×80 ayak + 50×100 kayıt çerçevesi + çift kat 18+18 üst tabla + kablo kanalı',
   difficulty: 'Başlangıç',
   manualFile: 'kutuphane/kilavuzlar/tezgahlar/tz03_elektronik_tezgahi.md',
   specSources: [
    'Ölçüler (1400 × 700 × 900 mm), 18 mm çam + 18 mm huş üst tabla, 80×80 ayak, 50×100 kayıt, 18 mm çam alt tabla: MATRIX STUDIO İ03 teknik tanımı'
   ],
   compatibleEquipment: [
    'Elektronik ölçüm cihazları, havya ve güç kaynağı',
    'Dasqua dijital kumpas ve hassas el aletleri',
    'Tezgâh altı priz şeridi ve kablo geçiş kapağı'
   ],
   missingSpecs: [
    'Kablo geçiş kapağı (P04) konumu (arka orta / arka sol / arka sağ) kullanıcı tercihine göre doğrulanmalı',
    'ESD antistatik mat ve topraklama bağlantısı gereksinimi doğrulanmalı'
   ],
   editableParams: [
    { key: 'w', label: 'Genişlik (mm)', min: 1000, max: 1800, step: 50, value: 1400, unit: 'mm', source: 'MATRIX İ03' },
    { key: 'd', label: 'Derinlik (mm)', min: 600, max: 850, step: 25, value: 700, unit: 'mm', source: 'MATRIX İ03' },
    { key: 'h', label: 'Hedef Yükseklik (mm)', min: 760, max: 960, step: 10, value: 900, unit: 'mm', source: 'MATRIX İ03 hedefi' },
    { key: 'shelfH', label: 'Alt Tabla Kotu (mm)', min: 140, max: 340, step: 20, value: 220, unit: 'mm', source: 'Kullanıcı ayarı' },
    { key: 'cableSlotW', label: 'Kablo Kanalı Eni (mm)', min: 80, max: 200, step: 10, value: 120, unit: 'mm', source: 'İ03 seçeneği' }
   ],
   parts: [
    { kod: 'P01', ad: 'Üst çalışma yüzeyi (18 mm huş kontrplak)', adet: 1, boy: 1400, en: 700, kalinlik: 18, aciSol: '90°', aciSag: '90°', egim: '0° üst kat', baglanti: 'P02 üzerine tutkal + alttan vida' },
    { kod: 'P02', ad: 'Alt destek tablası (18 mm çam)', adet: 1, boy: 1400, en: 700, kalinlik: 18, aciSol: '90°', aciSag: '90°', egim: '0° alt kat', baglanti: 'Kayıt çerçevesine hareket paylı bağ' },
    { kod: 'P03', ad: 'Alt depolama tablası (18 mm çam)', adet: 1, boy: 1210, en: 510, kalinlik: 18, aciSol: '90°', aciSag: '90°', egim: '0° alt (220 mm)', baglanti: 'Alt kayıtlara oturtma + köşe çentik' },
    { kod: 'P04', ad: 'Kablo geçiş kapağı (sökülebilir huş)', adet: 1, boy: 420, en: 120, kalinlik: 18, aciSol: '90°', aciSag: '90°', egim: '0° arka gömme', baglanti: 'Mıknatıslı lamba yuvası + kablo fırçası' },
    { kod: 'A01', ad: 'Taşıyıcı köşe ayağı (80×80)', adet: 4, boy: 864, en: 80, kalinlik: 80, aciSol: '90°', aciSag: '90°', egim: '0° dik', baglanti: '50×100 kayıtlara M10 / kavela' },
    { kod: 'K01', ad: 'Üst uzun kayıt (50×100)', adet: 2, boy: 1170, en: 100, kalinlik: 50, aciSol: '90°', aciSag: '90°', egim: '0° üst', baglanti: 'Ayaklara 2× Ø10 kavela + çektirme' },
    { kod: 'K02', ad: 'Üst kısa kayıt (50×100)', adet: 2, boy: 470, en: 100, kalinlik: 50, aciSol: '90°', aciSag: '90°', egim: '0° üst yan', baglanti: 'Ayaklara 2× Ø10 kavela' },
    { kod: 'K03', ad: 'Alt raf destek kaydı (50×70)', adet: 4, boy: 1170, en: 70, kalinlik: 50, aciSol: '90°', aciSag: '90°', egim: '0° alt (220 mm)', baglanti: 'Alt tabla P03 taşıyıcısı' },
    { kod: 'D01', ad: 'Kablo geçiş fırça profili ve kanalı', adet: 1, boy: 420, en: 80, kalinlik: 60, aciSol: '90°', aciSag: '90°', egim: 'Üst tabla arkası', baglanti: 'P02 altına vidalı' }
   ],
   hardware: ['16× Ø10×50 kavela', '8× M10×110 köşe cıvatası', '24× 4,5×30 laminasyon vidası (alttan)', '1× 420 mm kablo kanalı + priz şeridi yuvası', '4× ayarlı taban ayağı'],
   steps: [
    'Dört 80×80 ayağı (A01) 864 mm boyda tam 90° kes; 50×100 üst kayıtları (K01, K02) ve alt kayıtları (K03) hazırla.',
    'Önce iki kısa yan çerçeveyi, ardından uzun kayıtları bağlayarak alt iskeleti gönyesinde sık.',
    '18 mm çam alt tablayı (P03) köşelerinden 80×80 ayaklara göre çentikleyip alt kayıtlara oturt.',
    '18 mm çam (P02) ve 18 mm huş (P01) üst tablaları birbirine lamine et; arka bölgede kablo geçiş yuvasını ve kapağını (P04) aç.',
    '36 mm kalınlıktaki çift kat üst tablayı 35 mm kenar taşmasıyla sabitle; altına kablo kanalını (D01) monte et.'
   ],
   safety: 'Elektronik çalışmalarda güç şeridini tezgâh altına, talaş birikmeyecek kapalı kablo kanalına (D01) yerleştir; havya için yanmaz altlık kullan.'
  },

  // ---------- TZ-04: Mobil Tezgâh Testere Sehpası ----------
  {
   id: 'tz04_testere_sehpasi',
   category: 'tezgah',
   categoryLabel: 'Tezgâh ve İstasyon',
   code: 'TZ-04',
   name: 'Mobil Tezgâh Testere Sehpası',
   subtitle: 'Bosch GTS 254 için kilitli tekerlekli mobil taban, makine yuvası ve katlanır çıkış destekli sehpa',
   wood: '18 mm huş kontrplak + 60×60 çam iskelet',
   woodMat: 'oak',
   stationType: 'kesim',
   resourceRole: 'kesim',
   requiresOwnExistence: false,
   dims: { w: 800, d: 1200, h: 860, topT: 18, legB: 60, outfeedLen: 450, casterH: 100, sawH: 330 },
   defaultPlacement: { x: 0, y: 1350, rot: 0, clearance: { front: 1200, back: 1200, left: 450, right: 450 } },
   keyAngle: 'Karkas 90° · Katlanır çıkış desteği menteşe ekseni 90°',
   joinery: 'Kilitli tekerlekli mobil şase + M8 makine sabitleme + açılır çıkış tablası',
   difficulty: 'Orta',
   manualFile: 'kutuphane/kilavuzlar/tezgahlar/tz04_testere_sehpasi.md',
   specSources: [
    'Taban alanı 800 × 1200 mm: MATRIX STUDIO yerleşim taslağı',
    'Makine eşleştirmesi: Bosch GTS 254 (taban delik eksenleri kılavuzdan doğrulanmalı)'
   ],
   compatibleEquipment: [
    'Bosch GTS 254 Tezgâh Testere',
    'Scheppach DC500 toz emiş hortumu (arka emiş çıkışı)',
    'TZ-08 Merkez Montaj Adası (uzun parça çıkışında hizalama seçeneği)'
   ],
   missingSpecs: [
    'Bosch GTS 254 gerçek gövde yüksekliği ve taban cıvata eksenleri makine kılavuzundan doğrulanmalı',
    'Kilitli tekerlek yüksekliği (casterH) dahil nihai testere tabla kotu TZ-08 (880 mm) ile karşılaştırılmalı',
    'Giriş ve çıkış yönlerinde uzun levha kesimi için oda içi boşluk doğrulanmalı'
   ],
   editableParams: [
    { key: 'w', label: 'Sehpa Eni (mm)', min: 650, max: 1050, step: 25, value: 800, unit: 'mm', source: 'MATRIX taslak' },
    { key: 'd', label: 'Toplam Boy / Çıkış Dahil (mm)', min: 900, max: 1500, step: 50, value: 1200, unit: 'mm', source: 'MATRIX taslak' },
    { key: 'h', label: 'Testere Tabla Hedef Kotu (mm)', min: 820, max: 920, step: 10, value: 860, unit: 'mm', source: 'Ergonomi taslağı' },
    { key: 'outfeedLen', label: 'Çıkış Desteği Boyu (mm)', min: 300, max: 650, step: 25, value: 450, unit: 'mm', source: 'Çıkış desteği' },
    { key: 'casterH', label: 'Kilitli Tekerlek Yüksekliği (mm)', min: 75, max: 130, step: 5, value: 100, unit: 'mm', source: 'Donanım seçimi' }
   ],
   parts: [
    { kod: 'P01', ad: 'Bosch GTS 254 makine taşıyıcı tabla', adet: 1, boy: 750, en: 740, kalinlik: 18, aciSol: '90°', aciSag: '90°', egim: '0° yatay', baglanti: '4× M8 cıvata + rondela' },
    { kod: 'P02', ad: 'Arka çıkış destek tablası (katlanır)', adet: 1, boy: 780, en: 450, kalinlik: 18, aciSol: '90°', aciSag: '90°', egim: '0° testere kotu', baglanti: '2× ağır katlanır konsol' },
    { kod: 'P03', ad: 'Alt mobil şase taban plakası', adet: 1, boy: 740, en: 740, kalinlik: 18, aciSol: '90°', aciSag: '90°', egim: '0° alt şase', baglanti: '4× kilitli ağır teker' },
    { kod: 'A01', ad: 'Taşıyıcı köşe ayağı (60×60)', adet: 4, boy: 412, en: 60, kalinlik: 60, aciSol: '90°', aciSag: '90°', egim: '0° dik', baglanti: 'Şase ve üst çerçeveye cıvata' },
    { kod: 'K01', ad: 'Üst ve alt çerçeve kaydı', adet: 8, boy: 620, en: 75, kalinlik: 40, aciSol: '90°', aciSag: '90°', egim: '0° yatay', baglanti: 'Ø10 kavela + vida' },
    { kod: 'D01', ad: 'Çift frenli ağır hizmet tekerleği', adet: 4, boy: 100, en: 80, kalinlik: 100, aciSol: '90°', aciSag: '90°', egim: 'Taban', baglanti: '16× M8 cıvata' },
    { kod: 'G01', ad: 'Testere taban kilitleme cıvata seti', adet: 4, boy: 60, en: 8, kalinlik: 8, aciSol: '90°', aciSag: '90°', egim: 'Makine tabanı', baglanti: 'Kılavuza göre doğrulanır' }
   ],
   hardware: ['4× çift frenli ağır teker (min. 100 kg/adet)', '2× ağır hizmet katlanır çıkış konsolu', '4× M8 makine sabitleme cıvatası + fiber somun', '24× 5×60 karkas vidası'],
   steps: [
    'Mobil alt şaseyi (P03, A01, K01) Bosch GTS 254 taban ölçüsüne göre 90° gönyede kur.',
    'Çift frenli tekerlekleri (D01) dört köşeye bağla ve zeminde fren tutuşunu test et.',
    'Makine taşıyıcı tablayı (P01) monte et; Bosch GTS 254 sabitleme deliklerini kılavuzdan doğrulayıp makineyi cıvatala (G01).',
    'Katlanır arka çıkış desteğini (P02) testere tablasından 1–2 mm aşağıda olacak şekilde ayarla ki itilen parça takılmasın.',
    'Toz emiş hortumu çıkışının arka konsolla çakışmadığını doğrula.'
   ],
   safety: 'Kesim öncesi 4 tekerleğin tamamı kilitli olmalıdır. Çıkış desteği (P02) bıçak koruyucu ve ayırıcı kama (riving knife) hareketini asla engellememelidir.'
  },

  // ---------- TZ-05: Planya Sehpası ----------
  {
   id: 'tz05_planya_sehpasi',
   category: 'tezgah',
   categoryLabel: 'Tezgâh ve İstasyon',
   code: 'TZ-05',
   name: 'Planya Sehpası',
   subtitle: 'Einhell TC-SP 204/2 için giriş-çıkış doğrultulu, talaş emiş çıkışlı rijit planya sehpası',
   wood: '18 mm huş kontrplak + 60×60 masif çam iskelet',
   woodMat: 'pine',
   stationType: 'planya',
   resourceRole: 'planya',
   requiresOwnExistence: false,
   dims: { w: 800, d: 1050, h: 850, topT: 18, legB: 60, dustPortDia: 100, maxBoardLen: 1500, machineH: 410 },
   defaultPlacement: { x: 5200, y: 1250, rot: 0, clearance: { front: 1100, back: 1100, left: 400, right: 150 } },
   keyAngle: 'Gövde 90° · Giriş/çıkış ekseni tam doğrusal 0°',
   joinery: '60×60 ağır çerçeve + titreşim sönümleyici tabla + Ø100 mm emiş geçişi',
   difficulty: 'Orta',
   manualFile: 'kutuphane/kilavuzlar/tezgahlar/tz05_planya_sehpasi.md',
   specSources: [
    'Taban alanı 800 × 1050 mm: MATRIX STUDIO yerleşim taslağı',
    'Makine eşleştirmesi: Einhell TC-SP 204/2 (taban delikleri ve toplam yükseklik kılavuzdan doğrulanmalı)'
   ],
   compatibleEquipment: [
    'Einhell TC-SP 204/2 Planya ve Kalınlık Makinesi',
    'Scheppach DC500 toz emiş hortumu (Ø100 mm)'
   ],
   missingSpecs: [
    'Einhell TC-SP 204/2 taban montaj delik eksenleri kılavuzdan doğrulanmalı',
    'Giriş ve çıkış yönünde işlenecek en uzun parça boyu (maxBoardLen) oda duvarlarına göre denetlenmeli',
    'Talaş emiş davlumbazının (Ø100 mm) üstten/alttan geçiş yönü ve hortum dönüş yarıçapı doğrulanmalı'
   ],
   editableParams: [
    { key: 'w', label: 'Sehpa Eni (mm)', min: 650, max: 950, step: 25, value: 800, unit: 'mm', source: 'MATRIX taslak' },
    { key: 'd', label: 'Sehpa Boyu (mm)', min: 850, max: 1300, step: 25, value: 1050, unit: 'mm', source: 'MATRIX taslak' },
    { key: 'h', label: 'Planya Tabla Hedef Kotu (mm)', min: 800, max: 920, step: 10, value: 850, unit: 'mm', source: 'Ergonomi taslağı' },
    { key: 'dustPortDia', label: 'Emiş Çıkışı Çapı (mm)', min: 63, max: 120, step: 5, value: 100, unit: 'mm', source: 'TC-SP 204/2 davlumbazı' },
    { key: 'maxBoardLen', label: 'Hedef Parça Boyu (mm)', min: 800, max: 2400, step: 100, value: 1500, unit: 'mm', source: 'Oda akış kontrolü' }
   ],
   parts: [
    { kod: 'P01', ad: 'Planya makine montaj tablası', adet: 1, boy: 1050, en: 800, kalinlik: 18, aciSol: '90°', aciSag: '90°', egim: '0° yatay', baglanti: '4× M8 cıvata + titreşim takozu' },
    { kod: 'P02', ad: 'Alt ağırlık ve aksesuar rafı', adet: 1, boy: 910, en: 660, kalinlik: 18, aciSol: '90°', aciSag: '90°', egim: '0° alt raf', baglanti: 'Alt kayıtlara vidalı' },
    { kod: 'A01', ad: 'Rijit köşe ayağı (60×60)', adet: 4, boy: 422, en: 60, kalinlik: 60, aciSol: '90°', aciSag: '90°', egim: '0° dik', baglanti: 'Çift kayıt + kavela' },
    { kod: 'K01', ad: 'Uzun yan kayıt (giriş-çıkış ekseni)', adet: 4, boy: 930, en: 80, kalinlik: 40, aciSol: '90°', aciSag: '90°', egim: '0° boylamasına', baglanti: 'Ø10 kavela + vida' },
    { kod: 'K02', ad: 'Kısa enine kayıt', adet: 4, boy: 680, en: 80, kalinlik: 40, aciSol: '90°', aciSag: '90°', egim: '0° enine', baglanti: 'Ø10 kavela + vida' },
    { kod: 'D01', ad: 'Ø100 mm talaş emiş hortum kelepçesi ve desteği', adet: 2, boy: 140, en: 140, kalinlik: 18, aciSol: 'Ø100', aciSag: '90°', egim: 'Yan/arka çıkış', baglanti: 'Hortum sarkmasını önler' },
    { kod: 'G01', ad: 'Makine titreşim sönümleyici cıvata seti', adet: 4, boy: 70, en: 8, kalinlik: 8, aciSol: '90°', aciSag: '90°', egim: 'Makine tabanı', baglanti: 'Kılavuza göre doğrulanır' }
   ],
   hardware: ['4× M8 makine cıvatası + kauçuk titreşim pulu', '4× kilitli ağır teker veya kauçuk seviye ayağı', '2× Ø100 mm hortum destek kelepçesi', '24× 5×60 karkas vidası'],
   steps: [
    '60×60 ayakları (A01) ve uzun/kısa kayıtları (K01, K02) gönyede toplayıp alt rafı (P02) sabitle.',
    'Üst makine tablasını (P01) monte et; Einhell TC-SP 204/2 taban deliklerini kılavuzdan doğrulayarak işaretle.',
    'Makineyi titreşim takozlarıyla (G01) sıkıca bağla; giriş ve çıkış ekseninin oda içinde parça boyu kadar boş kaldığını kontrol et.',
    'Ø100 mm emiş hortumu desteğini (D01) Scheppach DC500 (TZ-06) yönüne göre yerleştir.'
   ],
   safety: 'Planya makinesi talaş emiş bağlantısı (TZ-06) takılmadan çalıştırılmamalıdır; uzun kerestede giriş ve çıkış uçlarının duvar veya komşu tezgâha çarpmadığını önce kuru provayla doğrula.'
  },

  // ---------- TZ-06: Toz Emiş İstasyonu ----------
  {
   id: 'tz06_toz_emis',
   category: 'tezgah',
   categoryLabel: 'Tezgâh ve İstasyon',
   code: 'TZ-06',
   name: 'Toz Emiş İstasyonu',
   subtitle: 'Scheppach DC500 için park alanı, hortum askı direği ve dağıtım bağlantı noktası',
   wood: '18 mm huş kontrplak + 45×60 çam dikme',
   woodMat: 'oak',
   stationType: 'toz_emis',
   resourceRole: 'destek',
   requiresOwnExistence: false,
   dims: { w: 650, d: 650, h: 900, topT: 18, legB: 45, hoseMastH: 1450 },
   defaultPlacement: { x: 5350, y: 2550, rot: 0, clearance: { front: 600, back: 100, left: 450, right: 100 } },
   keyAngle: 'Taban 90° · Hortum askı konsolu 90°',
   joinery: 'Korumalı park platformu + arka hortum direği + hızlı bağlantı manifoldu',
   difficulty: 'Başlangıç',
   manualFile: 'kutuphane/kilavuzlar/tezgahlar/tz06_toz_emis.md',
   specSources: [
    'Taban alanı 650 × 650 mm: MATRIX STUDIO yerleşim taslağı',
    'Ekipman: Scheppach DC500 (destek kaynağı)'
   ],
   compatibleEquipment: [
    'Scheppach DC500 Toz Emiş Ünitesi',
    'Ø100 mm spiral emiş hortumu + sürgülü klape (blast gate)',
    'TZ-01, TZ-04 ve TZ-05 makineleri için merkezi emiş bağlantısı'
   ],
   missingSpecs: [
    'Scheppach DC500 gerçek taban ölçüleri ve filtre/torba değişim yüksekliği kılavuzdan doğrulanmalı',
    'TZ-05 (komşu) ve TZ-04 / TZ-01 istasyonlarına ulaşan toplam hortum güzergâhı doğrulanmalı'
   ],
   editableParams: [
    { key: 'w', label: 'Park Alanı Eni (mm)', min: 550, max: 850, step: 25, value: 650, unit: 'mm', source: 'MATRIX taslak' },
    { key: 'd', label: 'Park Alanı Derinliği (mm)', min: 550, max: 850, step: 25, value: 650, unit: 'mm', source: 'MATRIX taslak' },
    { key: 'h', label: 'Kabin / Çerçeve Kotu (mm)', min: 700, max: 1100, step: 50, value: 900, unit: 'mm', source: 'Destek istasyonu' },
    { key: 'hoseMastH', label: 'Hortum Askı Direği Boyu (mm)', min: 1100, max: 1800, step: 50, value: 1450, unit: 'mm', source: 'Hortum güzergâhı' }
   ],
   parts: [
    { kod: 'P01', ad: 'DC500 taban park platformu (kaydırmaz)', adet: 1, boy: 650, en: 650, kalinlik: 18, aciSol: '90°', aciSag: '90°', egim: '0° taban', baglanti: 'Kenar stoper çıtalı' },
    { kod: 'P02', ad: 'Arka hortum ve adaptör dağıtım paneli', adet: 1, boy: 900, en: 614, kalinlik: 18, aciSol: '90°', aciSag: '90°', egim: '90° arka dikey', baglanti: 'Dikmelere vidalı' },
    { kod: 'A01', ad: 'Arka taşıyıcı dikme ve hortum direği', adet: 2, boy: 1450, en: 60, kalinlik: 45, aciSol: '90°', aciSag: '90°', egim: '0° dik', baglanti: 'Tabana + duvara sabitleme' },
    { kod: 'K01', ad: 'Taban koruma ve makine stoper çıtası', adet: 4, boy: 614, en: 45, kalinlik: 24, aciSol: '90°', aciSag: '90°', egim: '0° çevre', baglanti: 'Ünitenin kaymasını önler' },
    { kod: 'K02', ad: 'Üst hortum askı kolu', adet: 2, boy: 320, en: 50, kalinlik: 24, aciSol: '90°', aciSag: '45° pah', egim: '0° üst konsol', baglanti: 'Direklere cıvata' },
    { kod: 'D01', ad: 'Ø100 mm hızlı bağlantı ve klape bloğu', adet: 2, boy: 140, en: 140, kalinlik: 18, aciSol: 'Ø100', aciSag: '90°', egim: 'Panel önü', baglanti: 'Hortum geçişi' }
   ],
   hardware: ['2× Ø100 mm sürgülü klape (blast gate)', '4× ağır hortum askı kancası', '16× 5×50 ahşap vidası', '2× duvar sabitleme L-braketi'],
   steps: [
    'Taban park platformunu (P01) ve çevre stoper çıtalarını (K01) Scheppach DC500 tabanına göre birleştir.',
    'Arka taşıyıcı dikmeleri (A01) ve dağıtım panelini (P02) 90° gönyede sabitle.',
    'Üst hortum askı kollarını (K02) ve Ø100 mm klape bloklarını (D01) hortumun kırılmadan döneceği yükseklikte monte et.',
    'Torba ve filtre değişimi için ön tarafta en az 600 mm serbest erişim kaldığını doğrula.'
   ],
   safety: 'Emiş hortumu yürüyüş koridorunda takılma riski oluşturmamalıdır; kullanılmayan hortumu üst askı kollarına (K02) topla ve filtre değişiminde fişi çek.'
  },

  // ---------- TZ-07: Freze ve El Aletleri Tezgâhı ----------
  {
   id: 'tz07_freze_el_aletleri',
   category: 'tezgah',
   categoryLabel: 'Tezgâh ve İstasyon',
   code: 'TZ-07',
   name: 'Freze ve El Aletleri Tezgâhı',
   subtitle: 'Bosch POF 1200 AE üst çalışma yüzeyi ile Einhell akülü yassı freze ve el planyası modülleri',
   wood: '24 mm huş kontrplak üst tabla + 60×60 çam karkas',
   woodMat: 'birch',
   stationType: 'freze',
   resourceRole: 'freze',
   requiresOwnExistence: false,
   routerMountVerified: false,
   dims: { w: 1450, d: 650, h: 900, topT: 24, legB: 60, moduleBayW: 420, overhang: 35 },
   defaultPlacement: { x: 0, y: 3350, rot: 0, clearance: { front: 850, back: 60, left: 200, right: 200 } },
   keyAngle: 'Karkas 90° · El aleti modül kızakları 90°',
   joinery: '24 mm düz çalışma tablası + sökülebilir akülü alet modülleri + arka alet askısı',
   difficulty: 'Orta',
   manualFile: 'kutuphane/kilavuzlar/tezgahlar/tz07_freze_el_aletleri.md',
   specSources: [
    'Taban alanı 1450 × 650 × 900 mm: MATRIX STUDIO yerleşim taslağı',
    'GÜVENLİK KURALI: Bosch POF 1200 AE için üretici uyumu doğrulanmadan ters (tabla altı) montaj VARSAYILMAZ'
   ],
   compatibleEquipment: [
    'Bosch POF 1200 AE Dik Freze (yalnızca üstten standart çalışma yüzeyi)',
    'Einhell Akülü Yassı Freze (ayrı sökülebilir yuva/modül)',
    'Einhell Akülü El Planyası (ayrı güvenli park modülü)',
    'Japon Ryoba Testere, Hands Minifix Aparatı, Dasqua Dijital Kumpas'
   ],
   missingSpecs: [
    'Bosch POF 1200 AE için üretici uyumu doğrulanmadan ters (tabla altı) montaj VARSAYILAMAZ — yalnızca üstten çalışma ve işkence sabitleme yüzeyi tanımlıdır',
    'Einhell akülü aletlerin şarj istasyonu ve pil rafı ölçüleri doğrulanmalı',
    'El frezesi talaş emiş adaptörü çapı doğrulanmalı'
   ],
   editableParams: [
    { key: 'w', label: 'Tezgâh Genişliği (mm)', min: 1100, max: 1850, step: 50, value: 1450, unit: 'mm', source: 'MATRIX taslak' },
    { key: 'd', label: 'Tezgâh Derinliği (mm)', min: 550, max: 800, step: 25, value: 650, unit: 'mm', source: 'MATRIX taslak' },
    { key: 'h', label: 'Çalışma Kotu (mm)', min: 820, max: 960, step: 10, value: 900, unit: 'mm', source: 'MATRIX hedef' },
    { key: 'moduleBayW', label: 'Akülü Alet Modül Gözü Eni (mm)', min: 320, max: 550, step: 10, value: 420, unit: 'mm', source: 'Einhell modülleri' }
   ],
   parts: [
    { kod: 'P01', ad: 'Ana düz freze ve el aletleri tablası (24 mm huş)', adet: 1, boy: 1450, en: 650, kalinlik: 24, aciSol: '90°', aciSag: '90°', egim: '0° üst çalışma', baglanti: 'Üstten standart frezeleme; ters delik AÇILMAZ' },
    { kod: 'P02', ad: 'Einhell yassı freze ve el planyası modül tepsisi', adet: 2, boy: 420, en: 520, kalinlik: 18, aciSol: '90°', aciSag: '90°', egim: '0° kızaklı çekmece', baglanti: 'Teleskopik raylı ayrı modül' },
    { kod: 'P03', ad: 'Alt malzeme ve el aleti rafı', adet: 1, boy: 1310, en: 510, kalinlik: 18, aciSol: '90°', aciSag: '90°', egim: '0° alt raf', baglanti: 'Alt kayıtlara oturtma' },
    { kod: 'P04', ad: 'Arka el aletleri askı panosu (Ryoba/kumpas/minifix)', adet: 1, boy: 1450, en: 320, kalinlik: 18, aciSol: '90°', aciSag: '90°', egim: '90° arka dikey', baglanti: 'Tezgâh arkasına destekli' },
    { kod: 'A01', ad: 'Köşe ve orta bölme ayağı (60×60)', adet: 6, boy: 876, en: 60, kalinlik: 60, aciSol: '90°', aciSag: '90°', egim: '0° dik', baglanti: 'Kayıtlara kavela + vida' },
    { kod: 'K01', ad: 'Üst ve alt uzun kayıt', adet: 4, boy: 1260, en: 80, kalinlik: 40, aciSol: '90°', aciSag: '90°', egim: '0° yatay', baglanti: 'Ø10 kavela + vida' },
    { kod: 'K02', ad: 'Yan ve orta bölme derinlik kaydı', adet: 6, boy: 460, en: 80, kalinlik: 40, aciSol: '90°', aciSag: '90°', egim: '0° yan', baglanti: 'Modül yuvalarını ayırır' },
    { kod: 'D01', ad: 'Modül tepsisi teleskopik ray takımı (450 mm)', adet: 2, boy: 450, en: 45, kalinlik: 12, aciSol: '90°', aciSag: '90°', egim: 'Yan kayıt iç yüzü', baglanti: 'Yassı freze ve el planyası modülleri' }
   ],
   hardware: ['2× 450 mm teleskopik ray takımı', '24× Ø10×50 kavela', '36× 5×60 karkas vidası', '4× ayarlı taban ayağı', '1× el aletleri askı pim seti'],
   steps: [
    'Altı 60×60 ayağı (A01) ve kayıtları (K01, K02) 90° gönyede birleştir; sol ve sağda iki ayrı modül bölmesi oluştur.',
    'Alt rafı (P03) ve teleskopik raylı iki ayrı modül tepsisini (P02 — Einhell akülü yassı freze ve el planyası için) yerleştir.',
    '24 mm huş üst çalışma tablasını (P01) 35 mm işkence taşmasıyla monte et; kesinlikle doğrulanmamış ters freze deliği açma.',
    'Arka el aletleri panosunu (P04) Japon Ryoba testere, Dasqua dijital kumpas ve Hands minifix aparatı için erişilebilir askılarla tamamla.'
   ],
   safety: 'KRİTİK UYARI: Bosch POF 1200 AE için üretici uyumu ve harici acil durdurma şalteri doğrulanmadan ters (tabla altı) freze montajı YAPMA. Frezeyi yalnızca üstten çift elle ve iş parçasını işkenceyle sabitleyerek kullan.'
  },

  // ---------- TZ-08: Merkez Montaj Adası ----------
  {
   id: 'tz08_merkez_ada',
   category: 'tezgah',
   categoryLabel: 'Tezgâh ve İstasyon',
   code: 'TZ-08',
   name: 'Merkez Montaj Adası',
   subtitle: 'Serbest montaj yüzeyi, değişken yükseklik, alt raf, 55 mm işkence payı ve sökülebilir modüller',
   wood: '36 mm (2×18) huş kontrplak üst tabla + 80×80 çam ayak + 50×100 kayıt',
   woodMat: 'birch',
   stationType: 'montaj',
   resourceRole: 'montaj',
   requiresOwnExistence: false,
   dims: { w: 1800, d: 850, h: 880, topT: 36, legB: 80, railW: 50, railH: 100, overhang: 55, shelfH: 210 },
   defaultPlacement: { x: 2100, y: 1700, rot: 0, clearance: { front: 800, back: 800, left: 800, right: 800 } },
   keyAngle: 'Tüm birleşimler 90° · 4 kenarda 55 mm işkence taşma payı',
   joinery: '80×80 ağır ayak + 50×100 kayıt + 36 mm çift kat üst tabla + Ø20 bench-dog delikleri',
   difficulty: 'Orta',
   manualFile: 'kutuphane/kilavuzlar/tezgahlar/tz08_merkez_ada.md',
   specSources: [
    'Taban alanı 1800 × 850 mm: MATRIX STUDIO yerleşim taslağı (mobilya montajının ana kaynağı)',
    'Değişken yükseklik (880 mm varsayılan): Ayarlı seviye ayağı / kilitli ağır teker ile ±40 mm ayarlanabilir'
   ],
   compatibleEquipment: [
    'F-tipi / boru işkenceler (dört kenarda 55 mm taşma payı)',
    'Hands minifix aparatı, akülü matkap, Japon Ryoba testere, Dasqua kumpas',
    'Sökülebilir montaj şablonları ve Ø20 mm tezgâh pimi (bench dog)',
    'İlk tezgâh kurulumu kendi varlığına bağlı değildir (geçici sehpa / zemin montajı desteklenir)'
   ],
   missingSpecs: [
    'Değişken yükseklik mekanizmasının (ağır seviye ayağı veya kilitli teker) net ayar aralığı doğrulanmalı',
    'Ada çevresinde dört yönde en az 800 mm dolaşım ve uzun parça dönüş boşluğu oda planında doğrulanmalı'
   ],
   editableParams: [
    { key: 'w', label: 'Ada Uzunluğu (mm)', min: 1200, max: 2400, step: 50, value: 1800, unit: 'mm', source: 'MATRIX taslak' },
    { key: 'd', label: 'Ada Derinliği (mm)', min: 650, max: 1100, step: 25, value: 850, unit: 'mm', source: 'MATRIX taslak' },
    { key: 'h', label: 'Çalışma Yüksekliği (mm)', min: 780, max: 960, step: 10, value: 880, unit: 'mm', source: 'Değişken yükseklik' },
    { key: 'overhang', label: 'İşkence Taşma Payı (mm)', min: 35, max: 90, step: 5, value: 55, unit: 'mm', source: 'İşkence çenesi' },
    { key: 'shelfH', label: 'Alt Raf Kotu (mm)', min: 150, max: 320, step: 10, value: 210, unit: 'mm', source: 'Depolama kotu' }
   ],
   parts: [
    { kod: 'P01', ad: 'Üst montaj yüzeyi (18 mm huş — sökülebilir/değişebilir üst kat)', adet: 1, boy: 1800, en: 850, kalinlik: 18, aciSol: '90°', aciSag: '90°', egim: '0° üst serbest yüzey', baglanti: 'P02 üzerine alttan vida' },
    { kod: 'P02', ad: 'Üst taşıyıcı alt katman (18 mm huş kontrplak)', adet: 1, boy: 1800, en: 850, kalinlik: 18, aciSol: '90°', aciSag: '90°', egim: '0° alt katman', baglanti: '50×100 kayıtlara 12× tabla bağı' },
    { kod: 'P03', ad: 'Alt malzeme ve işkence rafı (18 mm huş)', adet: 1, boy: 1530, en: 580, kalinlik: 18, aciSol: '90°', aciSag: '90°', egim: '0° alt (210 mm)', baglanti: 'Alt kayıtlara oturtma' },
    { kod: 'A01', ad: 'Ağır köşe ayağı (80×80)', adet: 4, boy: 814, en: 80, kalinlik: 80, aciSol: '90°', aciSag: '90°', egim: '0° dik', baglanti: 'Değişken yükseklik tabanlı' },
    { kod: 'K01', ad: 'Üst uzun kayıt (50×100)', adet: 2, boy: 1530, en: 100, kalinlik: 50, aciSol: '90°', aciSag: '90°', egim: '0° üst', baglanti: '2× Ø10 kavela + M10 cıvata' },
    { kod: 'K02', ad: 'Üst kısa kayıt (50×100)', adet: 2, boy: 580, en: 100, kalinlik: 50, aciSol: '90°', aciSag: '90°', egim: '0° üst yan', baglanti: '2× Ø10 kavela + M10 cıvata' },
    { kod: 'K03', ad: 'Üst tabla orta çapraz takviye kirişi', adet: 2, boy: 580, en: 80, kalinlik: 40, aciSol: '90°', aciSag: '90°', egim: '0° orta destek', baglanti: 'K01 arasına çökme önleyici' },
    { kod: 'K04', ad: 'Alt raf uzun ve kısa kayıtları', adet: 4, boy: 1530, en: 70, kalinlik: 45, aciSol: '90°', aciSag: '90°', egim: '0° alt (210 mm)', baglanti: 'Alt raf taşıyıcı' },
    { kod: 'D01', ad: 'Değişken yükseklik ağır seviye ayağı / kilitli teker', adet: 4, boy: 80, en: 80, kalinlik: 30, aciSol: '90°', aciSag: '90°', egim: 'Taban (±30 mm)', baglanti: 'Ayak altı M12 somun' }
   ],
   hardware: ['16× Ø10×50 kavela', '8× M10×120 gövde cıvatası', '4× M12 değişken yükseklik ağır ayak (veya kilitli teker)', '32× 4,5×30 laminasyon vidası (alttan)', '12× tabla bağlantı köşebendi'],
   steps: [
    'İlk kurulum için mevcut geçici sehpa veya düz zemin üzerinde 80×80 ayakları (A01) ve 50×100 kayıtları (K01, K02) 90° gönyede birleştir.',
    'Üst orta takviye kirişlerini (K03) ve alt raf kayıtlarını (K04) takıp alt rafı (P03) yerleştir.',
    'Alt tabanlara değişken yükseklik ayaklarını (D01) takıp su terazisiyle dört köşeyi eşitle.',
    '18+18 mm huş üst tablaları (P02 + P01) birleştir; dört kenarda 55 mm işkence taşma payını eşitleyip alttan sabitle.',
    'Gerçek kurulum tamamlandığında atölye hafızasında "Gerçekte Kurdum" onayı vererek sonraki mobilya projelerine montaj kaynağı olarak aç.'
   ],
   safety: 'Üst katman (P01) alttan vidalanmalıdır ki yıprandığında kolayca yenilenebilsin ve vidalar planya/testere bıçaklarına temas etmesin. Değişken yükseklik ayakları montaj yükü öncesi kilitlenmelidir.'
  }
 ];

 // ===================== PARAMETRİK PARÇA / MALİYET / SÜRE HESAPLAYICI =====================
 function computeStationVariant(modelOrId, overrides){
  const base = typeof modelOrId === 'string'
   ? MATRIX_MODELS.find(m => m.id === modelOrId || m.code === modelOrId)
   : modelOrId;
  if(!base) return null;

  const ov = overrides || {};
  const dims = Object.assign({}, base.dims);
  (base.editableParams || []).forEach(p => {
   if(ov[p.key] !== undefined && ov[p.key] !== null && ov[p.key] !== ''){
    dims[p.key] = clampNum(ov[p.key], p.min, p.max, p.value);
   }
  });

  // Parça listesini kopyala ve temel ölçülere göre deterministik güncelle
  const parts = base.parts.map(p => Object.assign({}, p));
  const W = dims.w, D = dims.d, H = dims.h;
  const legB = dims.legB || 60;
  const over = dims.overhang || 35;

  if(base.id === 'tz01_gonye_istasyonu'){
   const bayW = Math.min(W - 600, dims.centerBayW || 680);
   const wingW = Math.max(300, Math.round((W - bayW) / 2));
   const drop = dims.sawDeckDrop || 95;
   parts[0].boy = wingW; parts[0].en = D;
   parts[1].boy = bayW; parts[1].en = D; parts[1].egim = '0° (-' + drop + ' mm kot)';
   parts[2].boy = Math.max(240, wingW - 60); parts[2].en = Math.max(300, D - 120);
   parts[3].boy = Math.max(500, H - 18);
   parts[4].boy = Math.max(200, wingW - 2 * legB);
   parts[5].boy = Math.max(250, D - 2 * legB);
   parts[6].boy = wingW;
  }else if(base.id === 'tz02_moduler_raf'){
   const shelfCount = dims.shelfCount || 5;
   const sideT = dims.sideT || 18;
   const bayOuter = Math.round(W / 2);
   const netShelfW = computeInnerShelfNetWidth(bayOuter, sideT, 2);
   parts[0].boy = H;
   parts[1].adet = shelfCount * 2;
   parts[1].boy = netShelfW;
   parts[1].en = Math.max(260, D - 40);
   parts[2].adet = shelfCount * 2;
   parts[2].boy = netShelfW;
   parts[3].boy = Math.max(200, D - 90);
   dims.netShelfW = netShelfW;
  }else if(base.id === 'tz03_elektronik_tezgahi'){
   const innerW = Math.max(400, W - 2 * over - 2 * legB);
   const innerD = Math.max(250, D - 2 * over - 2 * legB);
   parts[0].boy = W; parts[0].en = D;
   parts[1].boy = W; parts[1].en = D;
   parts[2].boy = innerW + 40; parts[2].en = innerD + 40;
   parts[2].egim = '0° alt (' + (dims.shelfH || 220) + ' mm)';
   parts[3].en = dims.cableSlotW || 120;
   parts[4].boy = Math.max(500, H - 36);
   parts[5].boy = innerW;
   parts[6].boy = innerD;
   parts[7].boy = innerW;
  }else if(base.id === 'tz04_testere_sehpasi'){
   const outLen = Math.min(D - 450, dims.outfeedLen || 450);
   const deckD = Math.max(450, D - outLen);
   const legH = Math.max(220, H - (dims.sawH || 330) - (dims.casterH || 100) - 18);
   parts[0].boy = Math.max(450, W - 50); parts[0].en = deckD;
   parts[1].boy = Math.max(450, W - 20); parts[1].en = outLen;
   parts[2].boy = Math.max(450, W - 60); parts[2].en = deckD;
   parts[3].boy = legH;
   parts[4].boy = Math.max(300, W - 2 * legB - 60);
   parts[5].kalinlik = dims.casterH || 100;
  }else if(base.id === 'tz05_planya_sehpasi'){
   const legH = Math.max(240, H - (dims.machineH || 410) - 18);
   parts[0].boy = D; parts[0].en = W;
   parts[1].boy = Math.max(400, D - 140); parts[1].en = Math.max(350, W - 140);
   parts[2].boy = legH;
   parts[3].boy = Math.max(400, D - 2 * legB);
   parts[4].boy = Math.max(350, W - 2 * legB);
   parts[5].aciSol = 'Ø' + (dims.dustPortDia || 100);
  }else if(base.id === 'tz06_toz_emis'){
   parts[0].boy = W; parts[0].en = D;
   parts[1].boy = H; parts[1].en = Math.max(350, W - 36);
   parts[2].boy = dims.hoseMastH || 1450;
   parts[3].boy = Math.max(350, W - 36);
  }else if(base.id === 'tz07_freze_el_aletleri'){
   const bayW = Math.min(Math.round((W - 220) / 2), dims.moduleBayW || 420);
   parts[0].boy = W; parts[0].en = D;
   parts[1].boy = bayW; parts[1].en = Math.max(350, D - 130);
   parts[2].boy = Math.max(600, W - 140); parts[2].en = Math.max(350, D - 140);
   parts[3].boy = W;
   parts[4].boy = Math.max(500, H - 24);
   parts[5].boy = Math.max(600, W - 2 * over - 2 * legB);
   parts[6].boy = Math.max(300, D - 2 * over - 2 * legB);
  }else if(base.id === 'tz08_merkez_ada'){
   const innerW = Math.max(600, W - 2 * over - 2 * legB);
   const innerD = Math.max(350, D - 2 * over - 2 * legB);
   parts[0].boy = W; parts[0].en = D;
   parts[1].boy = W; parts[1].en = D;
   parts[2].boy = innerW; parts[2].en = innerD;
   parts[2].egim = '0° alt (' + (dims.shelfH || 210) + ' mm)';
   parts[3].boy = Math.max(500, H - 36 - 30);
   parts[4].boy = innerW;
   parts[5].boy = innerD;
   parts[6].boy = innerD;
   parts[7].boy = innerW;
  }

  // Hacim & alan bazlı deterministik tahmini maliyet (TL) ve süre (dk)
  let panelAreaM2 = 0;
  let timberVolM3 = 0;
  let totalPcs = 0;
  parts.forEach(p => {
   totalPcs += p.adet;
   if(/^P/i.test(p.kod)){
    panelAreaM2 += (p.boy * p.en * p.adet) / 1e6;
   }else if(/^[AK]/i.test(p.kod)){
    timberVolM3 += (p.boy * p.en * p.kalinlik * p.adet) / 1e9;
   }
  });
  const hardwareCost = (base.hardware ? base.hardware.length : 4) * 185;
  const costTl = Math.round((panelAreaM2 * 980 + timberVolM3 * 28500 + hardwareCost) / 10) * 10;
  const timeMin = Math.round(65 + totalPcs * 8 + panelAreaM2 * 18);

  return Object.assign({}, base, {
   dims,
   parts,
   totalPcs,
   panelAreaM2: Number(panelAreaM2.toFixed(2)),
   costTl,
   timeMin
  });
 }

 // ===================== BESPOKE SHADED ARCHITECTURAL SVG THUMBNAILS =====================
 function woodPalette(woodMat){
  if(woodMat === 'birch') return { top: '#f0d8af', front: '#d7b47c', side: '#b28b52', dark: '#7c5d32' };
  if(woodMat === 'oak')   return { top: '#d6a05e', front: '#b77d3e', side: '#8d5926', dark: '#5e3916' };
  if(woodMat === 'dark')  return { top: '#945f3e', front: '#714328', side: '#522e19', dark: '#361c0e' };
  return { top: '#ecc481', front: '#d29e54', side: '#ac7835', dark: '#754d1e' };
 }

 function renderStationThumbnailSvg(item){
  const p = woodPalette(item && item.woodMat);
  const id = item && item.id;
  const st = 'stroke="#23160b" stroke-width="1.35" stroke-linejoin="round"';
  let body = '';

  if(id === 'tz01_gonye_istasyonu'){
   // Genis gonye kesim istasyonu: sol/sag kanat + dusuk orta makine tablasi + gonye testere silueti
   body =
    '<ellipse cx="110" cy="120" rx="92" ry="10" fill="rgba(0,0,0,.35)"/>' +
    // Arka bacaklar
    '<rect x="28" y="58" width="7" height="52" fill="'+p.dark+'" '+st+'/>' +
    '<rect x="78" y="58" width="7" height="52" fill="'+p.dark+'" '+st+'/>' +
    '<rect x="135" y="58" width="7" height="52" fill="'+p.dark+'" '+st+'/>' +
    '<rect x="185" y="58" width="7" height="52" fill="'+p.dark+'" '+st+'/>' +
    // Alt raflar
    '<polygon points="22,98 84,98 84,104 22,104" fill="'+p.side+'" '+st+'/>' +
    '<polygon points="136,98 198,98 198,104 136,104" fill="'+p.side+'" '+st+'/>' +
    // On bacaklar
    '<rect x="20" y="60" width="8" height="58" fill="'+p.front+'" '+st+'/>' +
    '<rect x="78" y="64" width="8" height="54" fill="'+p.front+'" '+st+'/>' +
    '<rect x="134" y="64" width="8" height="54" fill="'+p.front+'" '+st+'/>' +
    '<rect x="192" y="60" width="8" height="58" fill="'+p.front+'" '+st+'/>' +
    // Sol ve sag kanat tablalari
    '<polygon points="14,56 28,44 86,44 86,56" fill="'+p.top+'" '+st+'/>' +
    '<rect x="14" y="56" width="72" height="7" fill="'+p.front+'" '+st+'/>' +
    '<polygon points="134,44 192,44 206,56 134,56" fill="'+p.top+'" '+st+'/>' +
    '<rect x="134" y="56" width="72" height="7" fill="'+p.front+'" '+st+'/>' +
    // Dusuk orta makine tablasi
    '<polygon points="86,66 134,66 134,74 86,74" fill="'+p.side+'" '+st+'/>' +
    // Arka dayama (fence)
    '<rect x="26" y="37" width="60" height="7" fill="#c9d6dc" '+st+'/>' +
    '<rect x="134" y="37" width="60" height="7" fill="#c9d6dc" '+st+'/>' +
    // Gonye testere silueti (model bilinmiyor -> gri/amber soru rozeti)
    '<polygon points="94,66 126,66 122,55 98,55" fill="#4f5f68" '+st+'/>' +
    '<polygon points="104,55 118,32 126,36 113,55" fill="#d98b32" '+st+'/>' +
    '<circle cx="110" cy="48" r="8" fill="#2b3840" '+st+'/>';

  }else if(id === 'tz02_moduler_raf'){
   // Yuksek 5 katli moduler arka raf + saklama kutulari
   body =
    '<ellipse cx="110" cy="124" rx="72" ry="8" fill="rgba(0,0,0,.35)"/>' +
    // Arka capraz gergi
    '<line x1="48" y1="22" x2="172" y2="112" stroke="'+p.dark+'" stroke-width="3"/>' +
    '<line x1="172" y1="22" x2="48" y2="112" stroke="'+p.dark+'" stroke-width="3"/>' +
    // 3 dikme
    '<rect x="42" y="16" width="7" height="106" fill="'+p.front+'" '+st+'/>' +
    '<rect x="106" y="16" width="7" height="106" fill="'+p.front+'" '+st+'/>' +
    '<rect x="171" y="16" width="7" height="106" fill="'+p.front+'" '+st+'/>' +
    // 5 raf kati
    '<rect x="42" y="20" width="136" height="5" fill="'+p.top+'" '+st+'/>' +
    '<rect x="42" y="42" width="136" height="5" fill="'+p.top+'" '+st+'/>' +
    '<rect x="42" y="64" width="136" height="5" fill="'+p.top+'" '+st+'/>' +
    '<rect x="42" y="86" width="136" height="5" fill="'+p.top+'" '+st+'/>' +
    '<rect x="42" y="108" width="136" height="5" fill="'+p.top+'" '+st+'/>' +
    // Moduler saklama kutulari
    '<rect x="54" y="28" width="22" height="14" rx="2" fill="#4f7c8c" '+st+'/>' +
    '<rect x="80" y="28" width="22" height="14" rx="2" fill="#d99a4e" '+st+'/>' +
    '<rect x="118" y="50" width="24" height="14" rx="2" fill="#5e876a" '+st+'/>' +
    '<rect x="145" y="50" width="22" height="14" rx="2" fill="#4f7c8c" '+st+'/>' +
    '<rect x="54" y="72" width="46" height="14" rx="2" fill="#8a6c52" '+st+'/>' +
    '<rect x="118" y="94" width="48" height="14" rx="2" fill="#6b7e8a" '+st+'/>';

  }else if(id === 'tz03_elektronik_tezgahi'){
   // I03 elektronik tezgahi: 18 cam + 18 hus cift kat ust tabla, 80x80 ayak, 50x100 kayit, alt tabla, kablo kapagi
   body =
    '<ellipse cx="110" cy="119" rx="76" ry="11" fill="rgba(0,0,0,.35)"/>' +
    // Arka 80x80 ayaklar
    '<rect x="48" y="56" width="10" height="52" fill="'+p.dark+'" '+st+'/>' +
    '<rect x="162" y="56" width="10" height="52" fill="'+p.dark+'" '+st+'/>' +
    // Alt 18 mm cam tabla
    '<polygon points="40,97 56,88 164,88 180,97" fill="#e4b774" '+st+'/>' +
    '<rect x="40" y="97" width="140" height="5" fill="#c7954f" '+st+'/>' +
    // 50x100 ust kayitlar
    '<rect x="44" y="64" width="132" height="13" fill="'+p.side+'" '+st+'/>' +
    // On 80x80 ayaklar
    '<rect x="36" y="60" width="11" height="58" fill="'+p.front+'" '+st+'/>' +
    '<rect x="173" y="60" width="11" height="58" fill="'+p.front+'" '+st+'/>' +
    // Cift kat ust tabla (alt 18 cam + ust 18 hus)
    '<polygon points="22,52 46,36 174,36 198,52" fill="'+p.top+'" '+st+'/>' +
    '<rect x="22" y="52" width="176" height="5" fill="'+p.top+'" '+st+'/>' +
    '<rect x="22" y="57" width="176" height="5" fill="#d29e54" '+st+'/>' +
    // Kablo gecis kapagi
    '<polygon points="84,40 136,40 140,46 80,46" fill="#32434c" '+st+'/>';

  }else if(id === 'tz04_testere_sehpasi'){
   // Mobil tezgah testere sehpasi: Bosch GTS 254 (mavi) + kilitli teker + katlanir cikis destegi
   body =
    '<ellipse cx="110" cy="121" rx="74" ry="10" fill="rgba(0,0,0,.35)"/>' +
    // Tekerlekler
    '<circle cx="48" cy="115" r="6" fill="#2c353b" '+st+'/>' +
    '<circle cx="118" cy="115" r="6" fill="#2c353b" '+st+'/>' +
    '<circle cx="144" cy="108" r="5" fill="#1e2529" '+st+'/>' +
    // Karkas
    '<rect x="42" y="68" width="84" height="42" fill="'+p.front+'" '+st+'/>' +
    '<polygon points="126,68 152,56 152,98 126,110" fill="'+p.side+'" '+st+'/>' +
    // Katlanir arka cikis destegi
    '<polygon points="126,56 178,44 196,54 144,66" fill="'+p.top+'" '+st+'/>' +
    '<line x1="150" y1="90" x2="180" y2="56" stroke="#8fa3ad" stroke-width="2.5"/>' +
    // Bosch GTS 254 mavi govde + ust alu tabla + bicak
    '<rect x="46" y="48" width="76" height="22" fill="#1f5d99" '+st+'/>' +
    '<polygon points="38,48 64,35 144,35 126,48" fill="#c7d3da" '+st+'/>' +
    '<line x1="88" y1="38" x2="98" y2="45" stroke="#222" stroke-width="2"/>' +
    '<path d="M88,41 A9,9 0 0,1 102,41" fill="none" stroke="#e0583e" stroke-width="2.2"/>';

  }else if(id === 'tz05_planya_sehpasi'){
   // Planya sehpasi: Einhell TC-SP 204/2 (kirmizi) + giris/cikis ok + toz emis portu
   body =
    '<ellipse cx="110" cy="120" rx="70" ry="10" fill="rgba(0,0,0,.35)"/>' +
    // Karkas ayaklar ve alt raf
    '<rect x="52" y="68" width="8" height="48" fill="'+p.front+'" '+st+'/>' +
    '<rect x="158" y="68" width="8" height="48" fill="'+p.front+'" '+st+'/>' +
    '<rect x="56" y="96" width="104" height="6" fill="'+p.side+'" '+st+'/>' +
    '<polygon points="44,64 64,52 156,52 176,64" fill="'+p.top+'" '+st+'/>' +
    '<rect x="44" y="64" width="132" height="7" fill="'+p.front+'" '+st+'/>' +
    // Einhell kirmizi govde
    '<rect x="70" y="38" width="78" height="22" rx="2" fill="#c63131" '+st+'/>' +
    // Planya alu ust tablasi
    '<polygon points="56,38 74,29 148,29 164,38" fill="#cfd8de" '+st+'/>' +
    // Toz emis portu
    '<circle cx="152" cy="48" r="6" fill="#2c353b" '+st+'/>' +
    // Giris-cikis akis oku
    '<line x1="22" y1="34" x2="48" y2="34" stroke="#6ee7b7" stroke-width="2"/>' +
    '<line x1="172" y1="34" x2="198" y2="34" stroke="#6ee7b7" stroke-width="2"/>';

  }else if(id === 'tz06_toz_emis'){
   // Toz emis istasyonu: Scheppach DC500 tambur + filtre + hortum aski diregi
   body =
    '<ellipse cx="110" cy="121" rx="54" ry="9" fill="rgba(0,0,0,.35)"/>' +
    // Park platformu
    '<polygon points="62,108 80,98 156,98 142,108" fill="'+p.top+'" '+st+'/>' +
    '<rect x="62" y="108" width="80" height="7" fill="'+p.front+'" '+st+'/>' +
    // Arka hortum diregi ve aski
    '<rect x="136" y="18" width="8" height="90" fill="'+p.side+'" '+st+'/>' +
    '<rect x="116" y="22" width="28" height="6" fill="'+p.top+'" '+st+'/>' +
    // DC500 mavi-gri tambur + torba
    '<rect x="78" y="56" width="44" height="46" rx="4" fill="#2d6796" '+st+'/>' +
    '<ellipse cx="100" cy="56" rx="22" ry="6" fill="#5189b5" '+st+'/>' +
    '<rect x="84" y="34" width="32" height="22" rx="3" fill="#dde4e8" '+st+'/>' +
    // Spiral hortum
    '<path d="M122,74 C154,74 156,32 122,28" fill="none" stroke="#9eb3be" stroke-width="5" stroke-linecap="round"/>';

  }else if(id === 'tz07_freze_el_aletleri'){
   // Freze ve el aletleri tezgahi: duz calisma yuzeyi + 2 cekmece modulu + arka alet panosu
   body =
    '<ellipse cx="110" cy="120" rx="78" ry="10" fill="rgba(0,0,0,.35)"/>' +
    // Arka el aleti panosu
    '<rect x="34" y="22" width="152" height="26" fill="'+p.side+'" '+st+'/>' +
    // Pano uzerinde Ryoba & kumpas silueti
    '<rect x="46" y="29" width="34" height="5" fill="#cfd8de" '+st+'/>' +
    '<rect x="92" y="28" width="26" height="4" fill="#e8c868" '+st+'/>' +
    '<rect x="136" y="27" width="34" height="14" rx="2" fill="#4c6b78" '+st+'/>' +
    // Govde ve moduller
    '<rect x="34" y="60" width="8" height="58" fill="'+p.front+'" '+st+'/>' +
    '<rect x="178" y="60" width="8" height="58" fill="'+p.front+'" '+st+'/>' +
    '<rect x="42" y="66" width="64" height="18" fill="#c63131" opacity="0.88" '+st+'/>' +
    '<rect x="114" y="66" width="64" height="18" fill="#c63131" opacity="0.88" '+st+'/>' +
    '<rect x="42" y="96" width="136" height="6" fill="'+p.side+'" '+st+'/>' +
    // 24 mm hus duz calisma tablasi
    '<polygon points="24,56 38,46 182,46 196,56" fill="'+p.top+'" '+st+'/>' +
    '<rect x="24" y="56" width="172" height="7" fill="'+p.front+'" '+st+'/>' +
    // Ustten calisan Bosch POF 1200 AE silueti (yesil)
    '<rect x="96" y="38" width="24" height="12" rx="3" fill="#2c7a4b" '+st+'/>';

  }else{
   // TZ-08: Merkez Montaj Adasi — kalin 36 mm tabla, 55 mm iskence tasmasi, 80x80 ayaklar, alt raf + bench-dog grid
   body =
    '<ellipse cx="110" cy="119" rx="84" ry="12" fill="rgba(0,0,0,.35)"/>' +
    // Arka 80x80 ayaklar
    '<rect x="48" y="54" width="10" height="54" fill="'+p.dark+'" '+st+'/>' +
    '<rect x="162" y="54" width="10" height="54" fill="'+p.dark+'" '+st+'/>' +
    // Alt raf
    '<polygon points="40,97 56,87 164,87 180,97" fill="'+p.side+'" '+st+'/>' +
    '<rect x="40" y="97" width="140" height="5" fill="'+p.dark+'" '+st+'/>' +
    // 50x100 kayitlar
    '<rect x="42" y="62" width="136" height="13" fill="'+p.side+'" '+st+'/>' +
    // On 80x80 ayaklar
    '<rect x="34" y="58" width="11" height="60" fill="'+p.front+'" '+st+'/>' +
    '<rect x="175" y="58" width="11" height="60" fill="'+p.front+'" '+st+'/>' +
    // 36 mm kalin hus ust tabla (55 mm iskence tasmasi belirgin)
    '<polygon points="16,52 44,34 176,34 204,52" fill="'+p.top+'" '+st+'/>' +
    '<rect x="16" y="52" width="188" height="9" fill="'+p.front+'" '+st+'/>' +
    // Bench-dog delik dizisi
    '<circle cx="66" cy="43" r="1.8" fill="#5e4628"/>' +
    '<circle cx="95" cy="43" r="1.8" fill="#5e4628"/>' +
    '<circle cx="125" cy="43" r="1.8" fill="#5e4628"/>' +
    '<circle cx="154" cy="43" r="1.8" fill="#5e4628"/>';
  }

  return '<svg class="icon-svg" aria-hidden="true" viewBox="0 0 220 136" style="background:linear-gradient(180deg,#243137 0%,#192226 100%);border-radius:8px;margin:6px 0">' +
   '<g stroke="rgba(160,205,205,.12)" stroke-width="1"><line x1="0" y1="108" x2="220" y2="108"/><line x1="0" y1="122" x2="220" y2="122"/></g>' +
   body +
  '</svg>';
 }

 // ===================== 3B THREE.JS İSTASYON ÇİZİCİSİ =====================
 function addBeamBetween(sceneApi, p1, p2, w, h, mat, parent){
  const T = window.THREE;
  if(!T){
   const mx = (p1[0] + p2[0]) / 2, my = (p1[1] + p2[1]) / 2, mz = (p1[2] + p2[2]) / 2;
   return sceneApi.box(mx, my, mz, Math.max(w, Math.abs(p2[0] - p1[0])), Math.max(h, Math.abs(p2[1] - p1[1])), Math.max(w, Math.abs(p2[2] - p1[2])), mat, parent);
  }
  const v1 = new T.Vector3(p1[0], p1[1], p1[2]);
  const v2 = new T.Vector3(p2[0], p2[1], p2[2]);
  const dir = new T.Vector3().subVectors(v2, v1);
  const len = Math.max(0.1, dir.length());
  const mid = new T.Vector3().addVectors(v1, v2).multiplyScalar(0.5);
  const mesh = sceneApi.box(mid.x, mid.y, mid.z, w, len, h, mat, parent);
  if(mesh && mesh.quaternion){
   mesh.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), dir.normalize());
  }
  return mesh;
 }

 // TT-02 Üç Ayaklı Üçgen Tabure'yi birebir ölçekte (S) istenen yBase üzerine çizer
 // stoolStep: 0 (tam) | 1 (yalnız 3 eğimli ayak) | 2 (ayak + üst/alt üçgen kayıtlar) | 3 (tümü + yuvarlak huş oturak)
 function drawTt02AtExactScale(sceneApi, stage, yBase, S, mats, stoolOpts){
  const so = stoolOpts || {};
  const step = so.stoolStep !== undefined ? so.stoolStep : 0;
  const showLegs = step === 0 || step >= 1 || so.showFrame !== false;
  const showRails = step === 0 || step >= 2 ? (so.showBrace !== false) : false;
  const showSeat = step === 0 || step >= 3 ? (so.showTop !== false) : false;
  const lift = so.topLift || 0;
  const exp = so.frameExp || 0;

  const H = 450 * S;
  const seatR = (340 * 0.5) * S; // TT-02 yuvarlak huş oturak Ø340 mm (dış ayak izi 380×380)
  const topT = 24 * S;
  const legW = 42 * S;
  const legD = 28 * S;

  const rTop = seatR * 0.62 + exp * 0.35;
  const rBot = rTop + Math.tan(8 * Math.PI / 180) * (H - topT);
  const lowFrac = 0.34;
  const topRailY = yBase + H - topT - 34 * S;
  const lowRailY = yBase + (H - topT) * lowFrac;
  const rLow = rBot + (rTop - rBot) * lowFrac;

  const legMat = so.legMat || mats.birch || mats.pine;
  const railMat = so.railMat || mats.oak || legMat;
  const seatMat = so.seatMat || mats.birch || legMat;

  // 1) İşkence payı & taban izi rehberi (380x380 + 120 mm işkence halkası)
  const clampR = (380 * 0.5 + 120) * S;
  sceneApi.cyl(0, yBase + 0.15, 0, clampR, clampR, 0.25, mats.ok || 0x34d399, stage, 36);

  // 2) 3 adet 120° simetrik 8° eğimli masif huş ayak
  const topPts = [];
  const lowPts = [];
  for(let i = 0; i < 3; i++){
   const a = (i * 120 - 90) * Math.PI / 180;
   const tx = Math.cos(a) * rTop, tz = Math.sin(a) * rTop;
   const bx = Math.cos(a) * rBot, bz = Math.sin(a) * rBot;
   if(showLegs){
    addBeamBetween(sceneApi, [bx, yBase, bz], [tx, yBase + H - topT, tz], legW, legD, legMat, stage);
   }
   topPts.push([tx, topRailY, tz]);
   lowPts.push([Math.cos(a) * rLow, lowRailY, Math.sin(a) * rLow]);
  }

  // 3) Üst ve alt 60° üçgen kilit kayıtları
  if(showRails){
   for(let i = 0; i < 3; i++){
    const j = (i + 1) % 3;
    addBeamBetween(sceneApi, topPts[i], topPts[j], 20 * S, 46 * S, railMat, stage);
    addBeamBetween(sceneApi, lowPts[i], lowPts[j], 20 * S, 34 * S, railMat, stage);
   }
  }

  // 4) Ø340×24 mm yuvarlak masif huş oturak tablası
  if(showSeat){
   sceneApi.cyl(0, yBase + H - topT / 2 + lift * 0.5, 0, seatR, seatR, topT, seatMat, stage, 32);
  }
 }

 function renderStation3D(sceneApi, item, opts){
  if(!sceneApi || !item) return false;
  const stage = sceneApi.stage;
  const mats = sceneApi.mats || {};
  const o = opts || {};

  const showFrame = o.showFrame !== undefined ? !!o.showFrame : true;
  const showBrace = o.showBrace !== undefined ? !!o.showBrace : true;
  const showTop   = o.showTop   !== undefined ? !!o.showTop   : true;
  const fMat      = o.fMat || mats[item.woodMat] || mats.birch || mats.pine;
  const bMat      = o.bMat || mats.oak || fMat;
  const tMat      = o.tMat || mats[item.woodMat] || mats.birch || mats.pine;
  const topLift   = Number(o.topLift) || 0;
  const frameExp  = Number(o.frameExp) || 0;
  const benchY    = o.benchY !== undefined ? Number(o.benchY) : 80;

  // Eğer TT-02 doğrudan TZ-08 üzerinde prova ediliyorsa TZ-08 baz alınır
  const isTt02OnTz08 = (item.id === 'ucgen_tabure' && !!o.mountOnTz08);
  const tz08Model = MATRIX_MODELS.find(m => m.id === 'tz08_merkez_ada');
  const targetItem = isTt02OnTz08 ? tz08Model : item;
  const d = (isTt02OnTz08 && o.tz08Dims) ? o.tz08Dims : (targetItem.dims || { w: 1800, d: 850, h: 880 });

  // Tüm 8 istasyonun 3D sahneye ferah sığması için ortak ölçek
  const maxSpan = Math.max(d.w || 1000, d.d || 700, d.h || 900);
  const S = o.scale || (maxSpan > 2100 ? 0.072 : (maxSpan > 1600 ? 0.082 : 0.095));
  const W = d.w * S, D = d.d * S, H = d.h * S;
  const callouts = [];

  if(targetItem.id === 'tz01_gonye_istasyonu'){
   const topT = (d.topT || 18) * S;
   const legB = (d.legB || 60) * S;
   const bayW = (d.centerBayW || 680) * S;
   const wingW = (W - bayW) / 2;
   const drop = (d.sawDeckDrop || 95) * S;
   const legH = H - topT;
   const lz = D / 2 - legB * 0.7;

   if(showFrame){
    const xs = [-W / 2 + legB / 2, -bayW / 2 - legB / 2, bayW / 2 + legB / 2, W / 2 - legB / 2];
    xs.forEach(x => {
     for(const sz of [-1, 1]){
      sceneApi.box(x, benchY + legH / 2, sz * (lz + frameExp * 0.25), legB, legH, legB, fMat, stage);
     }
    });
   }
   if(showBrace){
    // Kanat üst ve alt kayıtları + alt raflar
    for(const side of [-1, 1]){
     const cx = side * (bayW / 2 + wingW / 2);
     for(const sz of [-1, 1]){
      sceneApi.box(cx, benchY + legH - 40 * S, sz * lz, wingW - legB, 80 * S, 40 * S, bMat, stage);
      sceneApi.box(cx, benchY + 210 * S, sz * lz, wingW - legB, 60 * S, 40 * S, bMat, stage);
     }
     sceneApi.box(cx, benchY + 230 * S, 0, wingW - legB, topT, D - legB * 1.6, bMat, stage);
    }
    // Orta düşürülmüş makine kayıtları
    for(const sz of [-1, 1]){
     sceneApi.box(0, benchY + legH - drop - 35 * S, sz * lz, bayW, 70 * S, 40 * S, bMat, stage);
    }
   }
   if(showTop){
    // Sol ve sağ destek kanatları
    for(const side of [-1, 1]){
     const cx = side * (bayW / 2 + wingW / 2);
     sceneApi.box(cx, benchY + H - topT / 2 + topLift * 0.8, 0, wingW, topT, D, tMat, stage);
     // Sürekli arka dayama (fence)
     sceneApi.box(cx, benchY + H + 45 * S + topLift * 0.9, -D / 2 + 24 * S, wingW, 90 * S, 18 * S, mats.metal || 0xcfd8de, stage);
    }
    // Orta gönye makine tablası (düşük kot) + belirsiz gönye testere gövdesi
    sceneApi.box(0, benchY + H - drop - topT / 2 + topLift * 0.6, 0, bayW, topT, D, tMat, stage);
    sceneApi.box(0, benchY + H - drop + 40 * S + topLift * 0.6, -20 * S, bayW * 0.55, 80 * S, D * 0.52, mats.darkMetal || 0x45535c, stage);
    sceneApi.cyl(0, benchY + H + 55 * S + topLift * 0.6, -30 * S, 70 * S, 70 * S, 24 * S, mats.warn || 0xe39b38, stage, 20);
   }
   callouts.push(
    { pos: [0, benchY + H + 18, 0], title: 'TZ-01 · Orta Gönye Yuvası', sub: 'Testere modeli bilinmiyor · -' + (d.sawDeckDrop || 95) + ' mm kot', tone: 'warn' },
    { pos: [-W * 0.36, benchY + H + 10, 0], title: 'Sol Destek Kanadı', sub: d.w + ' × ' + d.d + ' × ' + d.h + ' mm', tone: 'ok' }
   );

  }else if(targetItem.id === 'tz02_moduler_raf'){
   const shelfCount = d.shelfCount || 5;
   const topT = (d.topT || 18) * S;
   const legW = 45 * S, legD = 70 * S;
   const lx = W / 2 - legW / 2;
   const lz = D / 2 - legD / 2;

   if(showFrame){
    [-lx, 0, lx].forEach(x => {
     for(const sz of [-1, 1]){
      sceneApi.box(x, benchY + H / 2, sz * (lz + frameExp * 0.2), legW, H, legD, fMat, stage);
     }
    });
   }
   if(showBrace){
    // Yan kayıtlar ve arka X gergisi
    [-lx, 0, lx].forEach(x => {
     [0.12, 0.5, 0.92].forEach(f => {
      sceneApi.box(x, benchY + H * f, 0, 24 * S, 50 * S, D - legD * 2, bMat, stage);
     });
    });
    addBeamBetween(sceneApi, [-lx, benchY + H * 0.1, -lz], [lx, benchY + H * 0.9, -lz], 20 * S, 42 * S, bMat, stage);
    addBeamBetween(sceneApi, [lx, benchY + H * 0.1, -lz], [-lx, benchY + H * 0.9, -lz], 20 * S, 42 * S, bMat, stage);
   }
   if(showTop){
    for(let i = 0; i < shelfCount; i++){
     const frac = shelfCount === 1 ? 0.5 : (0.1 + (0.86 * i) / (shelfCount - 1));
     const sy = benchY + H * frac + topLift * (0.2 + i * 0.1);
     sceneApi.box(-W / 4, sy, 0, W / 2 - legW * 1.1, topT, D - 24 * S, tMat, stage);
     sceneApi.box(W / 4, sy, 0, W / 2 - legW * 1.1, topT, D - 24 * S, tMat, stage);
    }
    // Örnek modüler saklama kutuları
    sceneApi.box(-W * 0.28, benchY + H * 0.38, 0, 320 * S, 180 * S, 360 * S, 0x4f7c8c, stage);
    sceneApi.box(W * 0.24, benchY + H * 0.58, 0, 360 * S, 180 * S, 360 * S, 0x5e876a, stage);
   }
   callouts.push(
    { pos: [0, benchY + H + 12, 0], title: 'TZ-02 · Modüler Arka Raf', sub: shelfCount + ' kat · Duvar ankrajı zorunlu (G01)', tone: 'warn' }
   );

  }else if(targetItem.id === 'tz03_elektronik_tezgahi'){
   // 18 mm çam + 18 mm huş üst tabla, 80×80 ayak, 50×100 kayıt, 18 mm çam alt tabla, kablo kapağı
   const topLayerT = 18 * S;
   const topT = 36 * S;
   const legB = 80 * S;
   const over = (d.overhang || 35) * S;
   const lx = W / 2 - over - legB / 2 + frameExp * 0.25;
   const lz = D / 2 - over - legB / 2 + frameExp * 0.25;
   const legH = H - topT;
   const shelfY = benchY + (d.shelfH || 220) * S;

   if(showFrame){
    for(const sx of [-1, 1]) for(const sz of [-1, 1]){
     sceneApi.box(sx * lx, benchY + legH / 2, sz * lz, legB, legH, legB, fMat, stage);
    }
   }
   if(showBrace){
    // 50x100 üst kayıtlar + alt kayıtlar
    for(const sz of [-1, 1]){
     sceneApi.box(0, benchY + legH - 50 * S, sz * lz, lx * 2 - legB, 100 * S, 50 * S, bMat, stage);
     sceneApi.box(0, shelfY - 35 * S, sz * lz, lx * 2 - legB, 70 * S, 50 * S, bMat, stage);
    }
    for(const sx of [-1, 1]){
     sceneApi.box(sx * lx, benchY + legH - 50 * S, 0, 50 * S, 100 * S, lz * 2 - legB, bMat, stage);
     sceneApi.box(sx * lx, shelfY - 35 * S, 0, 50 * S, 70 * S, lz * 2 - legB, bMat, stage);
    }
   }
   if(showTop){
    // Alt 18 mm çam tabla
    sceneApi.box(0, shelfY + topLayerT / 2 + topLift * 0.3, 0, lx * 2 + 20 * S, topLayerT, lz * 2 + 20 * S, mats.pine || bMat, stage);
    // Üst çift kat tabla: alt 18 mm çam + üst 18 mm huş
    sceneApi.box(0, benchY + H - topT + topLayerT / 2 + topLift * 0.75, 0, W, topLayerT, D, mats.pine || bMat, stage);
    sceneApi.box(0, benchY + H - topLayerT / 2 + topLift * 0.9, 0, W, topLayerT, D, mats.birch || tMat, stage);
    // Kablo geçiş kapağı ve altı kanalı
    const slotW = (d.cableSlotW || 120) * S;
    sceneApi.box(0, benchY + H + 0.6 + topLift * 0.9, -D / 2 + slotW * 0.85, 420 * S, 1.4, slotW, mats.darkMetal || 0x32434c, stage);
    sceneApi.box(0, benchY + H - topT - 32 * S, -D / 2 + slotW * 0.85, 440 * S, 56 * S, 70 * S, mats.darkMetal || 0x26333b, stage);
   }
   callouts.push(
    { pos: [0, benchY + H + 14, -D * 0.3], title: 'TZ-03 · İ03 Elektronik Tezgâhı', sub: '18 çam + 18 huş · 80×80 ayak · Kablo kanalı', tone: 'ok' }
   );

  }else if(targetItem.id === 'tz04_testere_sehpasi'){
   const casterH = (d.casterH || 100) * S;
   const outLen = (d.outfeedLen || 450) * S;
   const sawH = (d.sawH || 330) * S;
   const deckD = D - outLen;
   const topT = 18 * S;
   const deckY = benchY + H - sawH;
   const legH = Math.max(120 * S, deckY - benchY - casterH - topT);
   const legB = 60 * S;
   const lx = W / 2 - legB * 0.8;
   const zCenter = outLen / 2;
   const lz = deckD / 2 - legB * 0.8;

   if(showFrame){
    for(const sx of [-1, 1]) for(const sz of [-1, 1]){
     const x = sx * lx, z = zCenter + sz * lz;
     sceneApi.cyl(x, benchY + casterH / 2, z, 36 * S, 36 * S, casterH, mats.darkMetal || 0x2a3338, stage, 16);
     sceneApi.box(x, benchY + casterH + topT + legH / 2, z, legB, legH, legB, fMat, stage);
    }
    sceneApi.box(0, benchY + casterH + topT / 2, zCenter, W - 30 * S, topT, deckD - 20 * S, fMat, stage);
   }
   if(showBrace){
    for(const sz of [-1, 1]){
     sceneApi.box(0, deckY - topT - 40 * S, zCenter + sz * lz, lx * 2, 75 * S, 40 * S, bMat, stage);
    }
    for(const sx of [-1, 1]){
     sceneApi.box(sx * lx, deckY - topT - 40 * S, zCenter, 40 * S, 75 * S, lz * 2, bMat, stage);
    }
   }
   if(showTop){
    // Makine tablası + Bosch GTS 254 (mavi gövde + alüminyum tabla + bıçak)
    sceneApi.box(0, deckY - topT / 2 + topLift * 0.5, zCenter, W, topT, deckD, tMat, stage);
    sceneApi.box(0, deckY + sawH * 0.46 + topLift * 0.6, zCenter, W * 0.84, sawH * 0.88, deckD * 0.78, 0x1f5d99, stage);
    sceneApi.box(0, benchY + H - 14 * S + topLift * 0.7, zCenter, W * 0.94, 24 * S, deckD * 0.88, mats.metal || 0xc7d3da, stage);
    // Katlanır arka çıkış desteği
    sceneApi.box(0, benchY + H - 18 * S + topLift * 0.8, -D / 2 + outLen / 2, W * 0.96, topT, outLen - 14 * S, tMat, stage);
    for(const sx of [-1, 1]){
     addBeamBetween(sceneApi, [sx * lx, deckY - 120 * S, zCenter - lz], [sx * lx, benchY + H - 24 * S, -D / 2 + 60 * S], 18 * S, 24 * S, mats.darkMetal || 0x566873, stage);
    }
   }
   callouts.push(
    { pos: [0, benchY + H + 16, zCenter], title: 'TZ-04 · Bosch GTS 254', sub: 'Kilitli teker + katlanır çıkış desteği', tone: 'ok' }
   );

  }else if(targetItem.id === 'tz05_planya_sehpasi'){
   const topT = 18 * S;
   const machineH = (d.machineH || 410) * S;
   const deckY = benchY + H - machineH;
   const legH = Math.max(150 * S, deckY - benchY - topT);
   const legB = 60 * S;
   const lx = W / 2 - legB;
   const lz = D / 2 - legB;

   if(showFrame){
    for(const sx of [-1, 1]) for(const sz of [-1, 1]){
     sceneApi.box(sx * lx, benchY + legH / 2, sz * lz, legB, legH, legB, fMat, stage);
    }
   }
   if(showBrace){
    for(const sz of [-1, 1]){
     sceneApi.box(0, deckY - topT - 45 * S, sz * lz, lx * 2, 80 * S, 40 * S, bMat, stage);
     sceneApi.box(0, benchY + 140 * S, sz * lz, lx * 2, 65 * S, 40 * S, bMat, stage);
    }
    for(const sx of [-1, 1]){
     sceneApi.box(sx * lx, deckY - topT - 45 * S, 0, 40 * S, 80 * S, lz * 2, bMat, stage);
     sceneApi.box(sx * lx, benchY + 140 * S, 0, 40 * S, 65 * S, lz * 2, bMat, stage);
    }
    sceneApi.box(0, benchY + 175 * S, 0, W - 120 * S, topT, D - 120 * S, bMat, stage);
   }
   if(showTop){
    sceneApi.box(0, deckY - topT / 2 + topLift * 0.5, 0, W, topT, D, tMat, stage);
    // Einhell TC-SP 204/2 kırmızı gövde + alüminyum planya tablası + Ø100 mm emiş portu
    sceneApi.box(0, deckY + machineH * 0.45 + topLift * 0.65, 0, W * 0.62, machineH * 0.85, D * 0.52, 0xc63131, stage);
    sceneApi.box(0, benchY + H - 14 * S + topLift * 0.75, 0, W * 0.42, 24 * S, D * 0.84, mats.metal || 0xd0d9df, stage);
    const portR = ((d.dustPortDia || 100) * 0.5) * S;
    const port = sceneApi.cyl(W * 0.36, deckY + machineH * 0.52 + topLift * 0.65, 0, portR, portR, 95 * S, mats.darkMetal || 0x2c353b, stage, 18);
    if(port && port.rotation) port.rotation.z = Math.PI / 2;
   }
   callouts.push(
    { pos: [0, benchY + H + 14, 0], title: 'TZ-05 · Einhell TC-SP 204/2', sub: 'Giriş-çıkış ekseni + Ø' + (d.dustPortDia || 100) + ' mm emiş', tone: 'warn' }
   );

  }else if(targetItem.id === 'tz06_toz_emis'){
   const topT = 18 * S;
   const mastH = (d.hoseMastH || 1450) * S;

   if(showFrame){
    // Park platformu ve arka direkler
    sceneApi.box(0, benchY + topT / 2, 0, W, topT, D, fMat, stage);
    for(const sx of [-1, 1]){
     sceneApi.box(sx * (W * 0.42), benchY + mastH / 2, -D / 2 + 28 * S, 45 * S, mastH, 60 * S, fMat, stage);
    }
   }
   if(showBrace){
    // Çevre stoper çıtaları ve arka dağıtım paneli
    sceneApi.box(0, benchY + topT + 22 * S, D / 2 - 14 * S, W, 44 * S, 24 * S, bMat, stage);
    sceneApi.box(0, benchY + H * 0.5, -D / 2 + 12 * S, W - 36 * S, H, topT, bMat, stage);
    for(const sx of [-1, 1]){
     sceneApi.box(sx * (W * 0.32), benchY + mastH - 40 * S, -D / 2 + 170 * S, 24 * S, 50 * S, 320 * S, bMat, stage);
    }
   }
   if(showTop){
    // Scheppach DC500 tambur + üst filtre torbası + hortum
    sceneApi.cyl(0, benchY + topT + 260 * S + topLift * 0.5, 30 * S, 200 * S, 200 * S, 520 * S, 0x2d6796, stage, 24);
    sceneApi.cyl(0, benchY + topT + 660 * S + topLift * 0.6, 30 * S, 165 * S, 180 * S, 280 * S, 0xdde4e8, stage, 22);
    sceneApi.cyl(W * 0.25, benchY + mastH - 120 * S, -D * 0.22, 50 * S, 50 * S, 120 * S, mats.darkMetal || 0x3b4850, stage, 16);
   }
   callouts.push(
    { pos: [0, benchY + mastH + 10, 0], title: 'TZ-06 · Scheppach DC500', sub: 'Park alanı + hortum askı direği (destek)', tone: 'ok' }
   );

  }else if(targetItem.id === 'tz07_freze_el_aletleri'){
   const topT = (d.topT || 24) * S;
   const legB = 60 * S;
   const over = (d.overhang || 35) * S;
   const lx = W / 2 - over - legB / 2;
   const lz = D / 2 - over - legB / 2;
   const legH = H - topT;
   const bayW = (d.moduleBayW || 420) * S;

   if(showFrame){
    [-lx, 0, lx].forEach(x => {
     for(const sz of [-1, 1]){
      sceneApi.box(x, benchY + legH / 2, sz * lz, legB, legH, legB, fMat, stage);
     }
    });
   }
   if(showBrace){
    for(const sz of [-1, 1]){
     sceneApi.box(0, benchY + legH - 40 * S, sz * lz, lx * 2, 80 * S, 40 * S, bMat, stage);
     sceneApi.box(0, benchY + 200 * S, sz * lz, lx * 2, 65 * S, 40 * S, bMat, stage);
    }
    sceneApi.box(0, benchY + 225 * S, 0, lx * 2, 18 * S, lz * 2, bMat, stage);
    // Einhell akülü yassı freze & el planyası için 2 ayrı modül tepsisi
    sceneApi.box(-W * 0.24, benchY + legH - 180 * S, 15 * S, bayW, 140 * S, D - 140 * S, 0xc63131, stage);
    sceneApi.box(W * 0.24, benchY + legH - 180 * S, 15 * S, bayW, 140 * S, D - 140 * S, 0xc63131, stage);
   }
   if(showTop){
    // 24 mm düz çalışma tablası (ters montaj deliği yok!)
    sceneApi.box(0, benchY + H - topT / 2 + topLift * 0.85, 0, W, topT, D, tMat, stage);
    // Arka el aleti panosu
    sceneApi.box(0, benchY + H + 160 * S + topLift * 0.9, -D / 2 + 12 * S, W, 320 * S, 18 * S, bMat, stage);
    // Üstte duran Bosch POF 1200 AE (yeşil) — üstten standart çalışma vurgusu
    sceneApi.cyl(0, benchY + H + 90 * S + topLift * 0.85, 20 * S, 70 * S, 75 * S, 180 * S, 0x2c7a4b, stage, 20);
   }
   callouts.push(
    { pos: [0, benchY + H + 26, 0], title: 'TZ-07 · Bosch POF 1200 AE', sub: 'Üstten çalışma · Ters montaj doğrulanmadı!', tone: 'warn' }
   );

  }else{
   // ---------- TZ-08: Merkez Montaj Adası (+ Opsiyonel TT-02 Birebir Ölçek Provası!) ----------
   const topLayerT = 18 * S;
   const topT = (d.topT || 36) * S;
   const legB = (d.legB || 80) * S;
   const over = (d.overhang || 55) * S;
   const footH = 30 * S;
   const lx = W / 2 - over - legB / 2 + frameExp * 0.25;
   const lz = D / 2 - over - legB / 2 + frameExp * 0.25;
   const legH = H - topT - footH;
   const shelfY = benchY + (d.shelfH || 210) * S;

   // Eğer TT-02'yi TZ-08 üzerinde prova ediyorsak adayı her zaman katı göster
   const islandSolid = isTt02OnTz08;
   const iFMat = islandSolid ? (mats.birch || mats.pine) : fMat;
   const iBMat = islandSolid ? (mats.oak || iFMat) : bMat;
   const iTMat = islandSolid ? (mats.birch || iFMat) : tMat;

   if(islandSolid || showFrame){
    for(const sx of [-1, 1]) for(const sz of [-1, 1]){
     sceneApi.cyl(sx * lx, benchY + footH / 2, sz * lz, 32 * S, 36 * S, footH, mats.darkMetal || 0x2d373d, stage, 14);
     sceneApi.box(sx * lx, benchY + footH + legH / 2, sz * lz, legB, legH, legB, iFMat, stage);
    }
   }
   if(islandSolid || showBrace){
    for(const sz of [-1, 1]){
     sceneApi.box(0, benchY + H - topT - 50 * S, sz * lz, lx * 2 - legB, 100 * S, 50 * S, iBMat, stage);
     sceneApi.box(0, shelfY - 35 * S, sz * lz, lx * 2 - legB, 70 * S, 45 * S, iBMat, stage);
    }
    for(const sx of [-1, 1]){
     sceneApi.box(sx * lx, benchY + H - topT - 50 * S, 0, 50 * S, 100 * S, lz * 2 - legB, iBMat, stage);
     sceneApi.box(sx * lx, shelfY - 35 * S, 0, 45 * S, 70 * S, lz * 2 - legB, iBMat, stage);
    }
    // Orta takviye kirişleri
    for(const mx of [-W * 0.16, W * 0.16]){
     sceneApi.box(mx, benchY + H - topT - 45 * S, 0, 40 * S, 80 * S, lz * 2 - legB, iBMat, stage);
    }
   }
   if(islandSolid || showTop){
    const liftUse = islandSolid ? 0 : topLift;
    // Alt raf
    sceneApi.box(0, shelfY + topLayerT / 2 + liftUse * 0.25, 0, lx * 2, topLayerT, lz * 2, iBMat, stage);
    // 36 mm (2×18) huş üst tabla (4 kenarda 55 mm işkence taşması)
    sceneApi.box(0, benchY + H - topT + topLayerT / 2 + liftUse * 0.7, 0, W, topLayerT, D, iBMat, stage);
    sceneApi.box(0, benchY + H - topLayerT / 2 + liftUse * 0.85, 0, W, topLayerT, D, iTMat, stage);
    // Bench-dog delik göstergeleri
    for(let gx = -2; gx <= 2; gx++){
     for(const gz of [-0.28, 0.28]){
      sceneApi.cyl(gx * (W * 0.18), benchY + H + 0.15 + liftUse * 0.85, gz * D, 10 * S, 10 * S, 0.4, mats.darkMetal || 0x453520, stage, 12);
     }
    }
   }

   // ===== TZ-08 ÜZERİNDE BİREBİR ÖLÇEKTE TT-02 ÜÇ AYAKLI ÜÇGEN TABURE PROVASI =====
   if(o.trialStoolOnIsland === true || isTt02OnTz08){
    const tableTopY = benchY + H;
    drawTt02AtExactScale(sceneApi, stage, tableTopY, S, mats, {
     stoolStep: o.stoolStep !== undefined ? o.stoolStep : 0,
     showFrame: isTt02OnTz08 ? showFrame : true,
     showBrace: isTt02OnTz08 ? showBrace : true,
     showTop: isTt02OnTz08 ? showTop : true,
     topLift: isTt02OnTz08 ? topLift : (o.stoolTopLift || 0),
     frameExp: isTt02OnTz08 ? frameExp : 0,
     legMat: isTt02OnTz08 ? fMat : (mats.birch || mats.pine),
     railMat: isTt02OnTz08 ? bMat : (mats.oak || mats.pine),
     seatMat: isTt02OnTz08 ? tMat : (mats.birch || mats.pine)
    });
    callouts.push(
     { pos: [0, tableTopY + 450 * S + 14, 0], title: 'TT-02 · 380×380×450 mm (1:1 Ölçek)', sub: 'TZ-08 (' + d.w + '×' + d.d + ' mm) + işkence payı sığıyor ✓', tone: 'ok' },
     { pos: [-W * 0.38, tableTopY + 10, D * 0.34], title: 'TZ-08 · Merkez Montaj Adası', sub: (d.overhang || 55) + ' mm kenar işkence taşması', tone: 'ok' }
    );
   }else{
    callouts.push(
     { pos: [0, benchY + H + 14, 0], title: 'TZ-08 · Merkez Montaj Adası', sub: d.w + ' × ' + d.d + ' × ' + d.h + ' mm · 55 mm işkence payı', tone: 'ok' }
    );
   }
  }

  if(o.updateCallouts !== false && typeof sceneApi.setCallouts === 'function'){
   sceneApi.setCallouts(callouts);
  }
  if(o.autoRender !== false && typeof sceneApi.render === 'function'){
   sceneApi.render();
  }
  return true;
 }

 return {
  MATRIX_MODELS,
  getAll: () => MATRIX_MODELS.slice(),
  getById: id => MATRIX_MODELS.find(m => m.id === id || m.code === id) || null,
  computeInnerShelfNetWidth,
  computeStationVariant,
  renderStationThumbnailSvg,
  renderStation3D
 };
})();
