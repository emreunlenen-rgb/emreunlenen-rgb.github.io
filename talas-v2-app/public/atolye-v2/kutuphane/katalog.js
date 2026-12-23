window.TALAS = window.TALAS || {};

// TALAŞ Özgün Mimari Mobilya Kütüphanesi (12 model · Masa / Sandalye / Tabure)
// Her model özgün mimari kesit, tam strüktürel ayak-kayıt bağlantıları ve verev/gönye kesim açıları içerir.
window.TALAS.kutuphane = (function(){

 const ITEMS = [
  // ===================== MASALAR (4) =====================
  {
   id: 'kuzey_masa',
   category: 'masa',
   categoryLabel: 'Masa',
   code: 'TM-01',
   name: 'Kuzey Çalışma Masası',
   subtitle: '45° köşe takozlu dik kayıtlı masif çam masa',
   wood: 'Masif çam',
   woodMat: 'pine',
   dims: { w: 1200, d: 700, h: 740, topT: 28, legB: 55, overhang: 45, splayDeg: 0 },
   keyAngle: 'Köşe takozu 45° / 45° · Kayıt 90°',
   joinery: 'Ø8×40 kavela + 45° köşe takviye takozu',
   difficulty: 'Başlangıç',
   manualFile: 'kutuphane/kilavuzlar/masalar/tm01_kuzey_masa.md',
   parts: [
    { kod: 'P01', ad: 'Masa tablası', adet: 1, boy: 1200, en: 700, kalinlik: 28, aciSol: '90°', aciSag: '90°', egim: '0° yatay', baglanti: 'Sekiz tabla bağlantısı' },
    { kod: 'A01', ad: 'Kare masa ayağı', adet: 4, boy: 712, en: 55, kalinlik: 55, aciSol: '90°', aciSag: '90°', egim: '0° dik', baglanti: 'Kayıta 2× Ø8×40 kavela' },
    { kod: 'K01', ad: 'Uzun kayıt (ön/arka)', adet: 2, boy: 1000, en: 75, kalinlik: 20, aciSol: '90°', aciSag: '90°', egim: '0° dik', baglanti: 'Ayağa kavela + tutkal' },
    { kod: 'K02', ad: 'Kısa kayıt (sol/sağ)', adet: 2, boy: 500, en: 75, kalinlik: 20, aciSol: '90°', aciSag: '90°', egim: '0° dik', baglanti: 'Ayağa kavela + tutkal' },
    { kod: 'K03', ad: 'Köşe takviye takozu', adet: 4, boy: 120, en: 55, kalinlik: 24, aciSol: '45° gönye', aciSag: '45° gönye', egim: '45° iç köşe', baglanti: 'Kayıtlara çapraz vida' }
   ],
   hardware: ['16× Ø8×40 yivli kavela', '8× 4,5×50 köşe takozu vidası', '8× sekiz biçimli tabla bağlantısı'],
   steps: [
    'Ayakları (A01) ve kayıtları (K01, K02) 90° tam gönyede, köşe takozlarını (K03) her iki uçtan 45° gönyede kes.',
    'Önce iki kısa yan çerçeveyi (2 ayak + K02) kavelalarla tutkalsız kuru prova et.',
    'Uzun kayıtları (K01) takıp alt çerçeve çaprazlarını (AC = BD) milimetrik eşitle.',
    '45° köşe takviye takozlarını (K03) dört iç köşeye yerleştirip kayıtlara vidala; çerçevenin yanal rijitliğini doğrula.',
    'Masif tablayı (P01) dört yanda 45 mm taşmayla hareket paylı bağlantılarla sabitle.'
   ],
   safety: 'Masif tablayı kayıtlara boydan boya tutkalla yapıştırma; mevsimsel çalışma için sekiz bağlantısı kullan.'
  },
  {
   id: 'acili_masa',
   category: 'masa',
   categoryLabel: 'Masa',
   code: 'TM-02',
   name: 'Açılı İskandinav Masa',
   subtitle: '8° dışa açılı konik ayaklı tam kayıtlı masa',
   wood: 'Masif huş / dişbudak',
   woodMat: 'birch',
   dims: { w: 1400, d: 780, h: 740, topT: 26, legB: 48, overhang: 55, splayDeg: 8 },
   keyAngle: 'Ayak taban/baş 8° paralel verev · Kayıt 8° verev',
   joinery: '8° açılı omuz + Ø8×40 kavela + 45° köşe bloku',
   difficulty: 'Orta',
   manualFile: 'kutuphane/kilavuzlar/masalar/tm02_acili_masa.md',
   parts: [
    { kod: 'P01', ad: 'Masa tablası (pahlı)', adet: 1, boy: 1400, en: 780, kalinlik: 26, aciSol: '90° (15° alt pah)', aciSag: '90° (15° alt pah)', egim: '0° yatay', baglanti: 'Hareket paylı tabla bağı' },
    { kod: 'A01', ad: 'Açılı konik ayak', adet: 4, boy: 721, en: 48, kalinlik: 48, aciSol: '8° paralel verev', aciSag: '8° paralel verev', egim: '8° dışa', baglanti: 'Üst kayıt + 8° köşe bloku' },
    { kod: 'K01', ad: 'Uzun alt kayıt', adet: 2, boy: 1120, en: 68, kalinlik: 20, aciSol: '8° verev', aciSag: '8° verev', egim: '0° dik', baglanti: '2× Ø8×40 kavela' },
    { kod: 'K02', ad: 'Kısa alt kayıt', adet: 2, boy: 500, en: 68, kalinlik: 20, aciSol: '8° verev', aciSag: '8° verev', egim: '0° dik', baglanti: '2× Ø8×40 kavela' },
    { kod: 'K03', ad: 'Köşe kilit takozu', adet: 4, boy: 115, en: 50, kalinlik: 24, aciSol: '45° gönye', aciSag: '45° gönye', egim: '45° iç köşe', baglanti: 'M8 gömme cıvata + vida' }
   ],
   hardware: ['16× Ø8×40 kavela', '4× M8×70 köşe kilit cıvatası', '8× tabla hareket payı klipsi'],
   steps: [
    'Ayakların (A01) alt ve üst uçlarını birbirine paralel olacak şekilde 8° verev kes (714 / cos 8° ≈ 721 mm).',
    'Uzun ve kısa kayıtların (K01, K02) uçlarını 8° verev keserek eğimli ayak yüzüne boşluksuz oturmasını sağla.',
    'Köşe kilit takozlarını (K03) 45° kesip alt kayıt çerçevesini kapat ve dört açılı ayağı takozlara kilitle.',
    'Düz zeminde 4 ayağın taban verevlerinin zemine tam bastığını doğrula; ardından tablayı (P01) bağla.'
   ],
   safety: 'Paralel verev kesimde iki ucu aynı yöne eğik kes; ters yöne kesilirse ayak yere tam basmaz ve sallanır.'
  },
  {
   id: 'atolye_masa',
   category: 'masa',
   categoryLabel: 'Masa',
   code: 'TM-03',
   name: 'Atölye Yemek Masası',
   subtitle: 'H-kiriş alt gergili yüksek rijitlikli masif masa',
   wood: 'Masif meşe',
   woodMat: 'oak',
   dims: { w: 1300, d: 760, h: 740, topT: 30, legB: 60, overhang: 45, splayDeg: 0 },
   keyAngle: 'Kayıt/Gergi 90° · Köşe takozu 45° / 45°',
   joinery: 'Üst kayıt çerçevesi + alt H-kiriş gergisi + kavela',
   difficulty: 'Orta',
   manualFile: 'kutuphane/kilavuzlar/masalar/tm03_atolye_masa.md',
   parts: [
    { kod: 'P01', ad: 'Masif meşe tabla', adet: 1, boy: 1300, en: 760, kalinlik: 30, aciSol: '90°', aciSag: '90°', egim: '0° yatay', baglanti: '10× tabla bağlantısı' },
    { kod: 'A01', ad: 'Kalın kare ayak', adet: 4, boy: 710, en: 60, kalinlik: 60, aciSol: '90°', aciSag: '90°', egim: '0° dik', baglanti: 'Üst + alt kavela' },
    { kod: 'K01', ad: 'Üst uzun kayıt', adet: 2, boy: 1090, en: 80, kalinlik: 22, aciSol: '90°', aciSag: '90°', egim: '0° dik', baglanti: '2× Ø10×50 kavela' },
    { kod: 'K02', ad: 'Üst kısa kayıt', adet: 2, boy: 550, en: 80, kalinlik: 22, aciSol: '90°', aciSag: '90°', egim: '0° dik', baglanti: '2× Ø10×50 kavela' },
    { kod: 'K03', ad: 'Alt yan gergi (H-kanat)', adet: 2, boy: 550, en: 55, kalinlik: 26, aciSol: '90°', aciSag: '90°', egim: '0° alt (180 mm)', baglanti: 'Ayak iç yüzüne kavela' },
    { kod: 'K04', ad: 'Orta alt kiriş (H-gövde)', adet: 1, boy: 1120, en: 60, kalinlik: 26, aciSol: '90°', aciSag: '90°', egim: '0° merkez alt', baglanti: 'K03 ortasına kavela' }
   ],
   hardware: ['28× Ø10×50 kayın kavela', '10× hareket paylı tabla klipsi', '4× 45° köşe takviye takozu'],
   steps: [
    'Sol ve sağ yan ayak çiftlerini üst kısa kayıt (K02) ve alt yan gergiyle (K03, yerden 180 mm) H-yan çerçeve yap.',
    'Orta alt kirişi (K04) iki yan gerginin tam merkezine kavela ile oturt.',
    'Üst uzun kayıtları (K01) bağlayıp tüm gövdeyi işkenceyle sık; AC = BD çaprazlarını ölç.',
    'Masif meşe tablayı (P01) hareket paylı klipslerle iskelete bağla.'
   ],
   safety: 'Alt H-kiriş gergisi diz mesafesini koruyacak biçimde merkezde ve yerden 180 mm yüksekte konumlandırılmalıdır.'
  },
  {
   id: 'banket_masa',
   category: 'masa',
   categoryLabel: 'Masa',
   code: 'TM-04',
   name: 'A-Kirişli Banket Masası',
   subtitle: '12° eğimli A-çerçeve ayaklı çift kirişli ağır masa',
   wood: 'Masif ceviz / akasya',
   woodMat: 'dark',
   dims: { w: 2000, d: 900, h: 750, topT: 36, legB: 75, overhang: 90, splayDeg: 12 },
   keyAngle: 'A-ayak 12° paralel verev · Üst/alt travers 12° verev',
   joinery: '12° A-çerçeve + çift boyuna alt kiriş + M8 saplama',
   difficulty: 'İleri',
   manualFile: 'kutuphane/kilavuzlar/masalar/tm04_banket_masa.md',
   parts: [
    { kod: 'P01', ad: 'Kalın masif tabla', adet: 1, boy: 2000, en: 900, kalinlik: 36, aciSol: '90°', aciSag: '90°', egim: '0° yatay', baglanti: 'Oval delikli cıvata' },
    { kod: 'A01', ad: 'A-çerçeve eğimli ayak', adet: 4, boy: 730, en: 75, kalinlik: 65, aciSol: '12° paralel verev', aciSag: '12° paralel verev', egim: '12° A-açı', baglanti: 'Üst/alt travers + M8' },
    { kod: 'K01', ad: 'Üst yan travers', adet: 2, boy: 680, en: 85, kalinlik: 32, aciSol: '12° verev', aciSag: '12° verev', egim: '0° yatay', baglanti: 'Ayak üst omzuna kavela' },
    { kod: 'K02', ad: 'Alt yan travers', adet: 2, boy: 820, en: 75, kalinlik: 32, aciSol: '12° verev', aciSag: '12° verev', egim: '0° alt (170 mm)', baglanti: 'Ayak iç yüzüne 12° geçme' },
    { kod: 'K03', ad: 'Boyuna üst/alt kiriş', adet: 2, boy: 1620, en: 85, kalinlik: 34, aciSol: '90°', aciSag: '90°', egim: '0° merkez boyuna', baglanti: 'Traverslere M8 saplama' }
   ],
   hardware: ['16× M8×90 bağlantı cıvatası + pul', '16× Ø10×50 kavela', '12× oval yuvalı tabla sabitleme vidası'],
   steps: [
    'Dört A-çerçeve ayağını (A01) 12° paralel verevle kes (714 / cos 12° ≈ 730 mm); kesim yönlerini çiftler hâlinde işaretle.',
    'Üst (K01) ve alt (K02) yan traverslerin uçlarını 12° verev keserek iki simetrik A-çerçeveyi oluştur.',
    'İki boyuna kirişi (K03) üst ve alt traverslerin merkezine M8 cıvata + kavela ile bağlayarak rijit köprü kur.',
    'Kalın masif tablayı (P01) iki kişiyle üst traverslere yerleştirip oval yuvalardan sabitle.'
   ],
   safety: 'Ağır masif tablayı tek başına kaldırma; 12° verev kesimlerde parçayı mutlaka gönye kızağına kelepçeyle sabitle.'
  },

  // ===================== SANDALYELER (4) =====================
  {
   id: 'citali_sandalye',
   category: 'sandalye',
   categoryLabel: 'Sandalye',
   code: 'TS-01',
   name: 'Çıtalı Sırtlı Sandalye',
   subtitle: '6° sırt eğimli, 4 alt gergili ergonomik sandalye',
   wood: 'Masif kayın',
   woodMat: 'birch',
   dims: { w: 430, d: 490, h: 890, seatH: 450, seatD: 390, backTiltDeg: 6 },
   keyAngle: 'Arka sırt 6° eğim · Yan kayıt arka ucu 6° verev',
   joinery: 'Ø8×40 kavela + 4 taraf alt gergi + sırt çıtaları',
   difficulty: 'Başlangıç',
   manualFile: 'kutuphane/kilavuzlar/sandalyeler/ts01_citali_sandalye.md',
   parts: [
    { kod: 'A01', ad: 'Eğimli arka ayak + sırt dikmesi', adet: 2, boy: 895, en: 40, kalinlik: 32, aciSol: '6° alt taban', aciSag: '6° üst baş', egim: '6° geriye', baglanti: 'Kayıt + gergi kavelalı' },
    { kod: 'A02', ad: 'Ön dik ayak', adet: 2, boy: 432, en: 36, kalinlik: 36, aciSol: '90°', aciSag: '90°', egim: '0° dik', baglanti: 'Kayıt + alt gergi' },
    { kod: 'P01', ad: 'Oturma tablası', adet: 1, boy: 430, en: 390, kalinlik: 20, aciSol: '90°', aciSag: '90°', egim: '0° yatay', baglanti: '4× köşe vidası' },
    { kod: 'K01', ad: 'Ön / arka oturak kaydı', adet: 2, boy: 358, en: 58, kalinlik: 20, aciSol: '90°', aciSag: '90°', egim: '0° yatay', baglanti: '2× Ø8×40 kavela' },
    { kod: 'K02', ad: 'Yan oturak kaydı', adet: 2, boy: 342, en: 58, kalinlik: 20, aciSol: '90° (ön)', aciSag: '6° verev (arka)', egim: '0° yatay', baglanti: 'Ön 90°, arka 6° omuz' },
    { kod: 'K03', ad: 'Alt yan ve ön/arka gergi', adet: 4, boy: 350, en: 32, kalinlik: 18, aciSol: '90°', aciSag: '6° verev (yan)', egim: '0° alt (150 mm)', baglanti: 'Tüm 4 ayağı kilitler' },
    { kod: 'K04', ad: 'Yatay sırt çıtası', adet: 2, boy: 358, en: 64, kalinlik: 18, aciSol: '90°', aciSag: '90°', egim: '6° sırt düzlemi', baglanti: 'Arka dikmelere kavela' }
   ],
   hardware: ['24× Ø8×40 yivli kavela', '4× köşe takviye takozu (45°)', '4× 4×40 oturak vidası'],
   steps: [
    'Arka dikmelerin (A01) üst ve altını 6° paralel verev kes; yan oturak kaydı (K02) ve yan alt gerginin arka uçlarını 6° verevle.',
    'Sol ve sağ yan çerçeveleri (A02 + A01 + K02 + yan K03) kavelalarla tutkalsız prova et.',
    'Ön/arka kayıtları (K01), ön/arka alt gergileri (K03) ve iki sırt çıtasını (K04) araya yerleştir.',
    'Düz zeminde 4 ayağın sallanmadığını kontrol edip tutkallı sık; oturma tablasını (P01) alttan vidala.'
   ],
   safety: 'Dört ayak düz referans yüzeyine basmadan işkenceleri sonuna kadar sıkma; çarpık kuruyan iskelet sonradan düzelmez.'
  },
  {
   id: 'capraz_sandalye',
   category: 'sandalye',
   categoryLabel: 'Sandalye',
   code: 'TS-02',
   name: 'Çapraz Sırtlı Sandalye',
   subtitle: '32° verevli X-sırt kafesli ve 4 alt gergili sandalye',
   wood: 'Masif çam',
   woodMat: 'pine',
   dims: { w: 440, d: 500, h: 900, seatH: 450, seatD: 390, backTiltDeg: 5, crossDeg: 32 },
   keyAngle: 'X-sırt çıtası 32° / 32° verev · Arka dikme 5° eğim',
   joinery: '32° yarı-geçme X-çapraz + Ø8 kavela + 4 alt gergi',
   difficulty: 'İleri',
   manualFile: 'kutuphane/kilavuzlar/sandalyeler/ts02_capraz_sandalye.md',
   parts: [
    { kod: 'A01', ad: 'Arka sırt dikmesi', adet: 2, boy: 904, en: 38, kalinlik: 32, aciSol: '5° taban', aciSag: '5° üst', egim: '5° geriye', baglanti: 'Kayıt + alt gergi' },
    { kod: 'A02', ad: 'Ön ayak', adet: 2, boy: 432, en: 36, kalinlik: 36, aciSol: '90°', aciSag: '90°', egim: '0° dik', baglanti: 'Kayıt + alt gergi' },
    { kod: 'P01', ad: 'Oturma tablası', adet: 1, boy: 440, en: 390, kalinlik: 20, aciSol: '90°', aciSag: '90°', egim: '0° yatay', baglanti: '4× oturak vidası' },
    { kod: 'K01', ad: 'Oturak kayıtları (4 kenar)', adet: 4, boy: 364, en: 58, kalinlik: 20, aciSol: '90°', aciSag: '5° (yan arka)', egim: '0° yatay', baglanti: 'Ø8×40 kavela' },
    { kod: 'K02', ad: 'Alt çepeçevre gergi', adet: 4, boy: 356, en: 30, kalinlik: 18, aciSol: '90°', aciSag: '5° (yan arka)', egim: '0° alt (145 mm)', baglanti: '4 ayağı bağlar' },
    { kod: 'K03', ad: 'Üst & alt sırt başlığı', adet: 2, boy: 364, en: 48, kalinlik: 20, aciSol: '90°', aciSag: '90°', egim: '5° sırt düzlemi', baglanti: 'Arka dikmelere kavela' },
    { kod: 'K04', ad: 'X-çapraz sırt çıtası', adet: 2, boy: 445, en: 34, kalinlik: 16, aciSol: '32° verev', aciSag: '32° verev', egim: '±32° çapraz', baglanti: 'Ortada yarı-bindirme geçme' }
   ],
   hardware: ['24× Ø8×40 kavela', '4× 45° köşe takozu', '4× 4×40 oturak vidası'],
   steps: [
    'İki X-çapraz çıtasının (K04) tam ortasına 8 mm derinliğinde 32° açılı yarı-bindirme (half-lap) geçme aç ve uçlarını 32° verev kes.',
    'X-çaprazı üst ve alt sırt başlıkları (K03) ile arka dikmeler (A01) arasına kuru prova ederek oturt.',
    'Ön ayakları (A02), oturak kayıtlarını (K01) ve 4 alt gergiyi (K02) bağlayıp düz zeminde denge kontrolü yap.',
    'İskeleti tutkallayıp sık; oturma tablasını (P01) eşit taşmayla alttan sabitle.'
   ],
   safety: 'X-çapraz yarı-geçme kesiminde küçük parçayı elinle tutma; gönye kızağı ve itme çubuğu kullan.'
  },
  {
   id: 'hafif_sandalye',
   category: 'sandalye',
   categoryLabel: 'Sandalye',
   code: 'TS-03',
   name: 'Hafif Atölye Sandalyesi',
   subtitle: '5° eğimli, 3 yatay sırt çıtalı ve H-gergili çam sandalye',
   wood: 'Masif çam',
   woodMat: 'pine',
   dims: { w: 420, d: 470, h: 860, seatH: 445, seatD: 375, backTiltDeg: 5 },
   keyAngle: 'Arka ayak 5° eğim · Yan kayıt/gergi arka ucu 5° verev',
   joinery: 'Ø8 kavela + alt H-gergi + 3 sırt çıtası',
   difficulty: 'Başlangıç',
   manualFile: 'kutuphane/kilavuzlar/sandalyeler/ts03_hafif_sandalye.md',
   parts: [
    { kod: 'A01', ad: 'Arka sırt ayağı', adet: 2, boy: 864, en: 38, kalinlik: 30, aciSol: '5° taban', aciSag: '5° üst', egim: '5° geriye', baglanti: 'Kavelalı gövde' },
    { kod: 'A02', ad: 'Ön ayak', adet: 2, boy: 428, en: 34, kalinlik: 34, aciSol: '90°', aciSag: '90°', egim: '0° dik', baglanti: 'Kavelalı gövde' },
    { kod: 'P01', ad: 'Oturma tablası', adet: 1, boy: 420, en: 375, kalinlik: 18, aciSol: '90°', aciSag: '90°', egim: '0° yatay', baglanti: '4× oturak vidası' },
    { kod: 'K01', ad: 'Oturak kayıtları (4 adet)', adet: 4, boy: 348, en: 52, kalinlik: 18, aciSol: '90°', aciSag: '5° (yan arka)', egim: '0° yatay', baglanti: 'Ø8×40 kavela' },
    { kod: 'K02', ad: 'Alt H-gergi (2 yan + 1 orta)', adet: 3, boy: 340, en: 30, kalinlik: 18, aciSol: '90°', aciSag: '5° (yan arka)', egim: '0° alt (155 mm)', baglanti: 'Ön-arka ve yan kilit' },
    { kod: 'K03', ad: 'Yatay sırt çıtası', adet: 3, boy: 352, en: 48, kalinlik: 16, aciSol: '90°', aciSag: '90°', egim: '5° sırt düzlemi', baglanti: 'Arka dikmelere kavela' }
   ],
   hardware: ['22× Ø8×40 kavela', '4× oturak vidası', 'D3 ahşap tutkalı'],
   steps: [
    'Arka ayakların (A01) uçlarını 5° paralel verev kes; yan kayıt ve yan gergi arka uçlarını 5° verevle.',
    'İki yan çerçeveyi (A02 + A01 + yan K01 + yan K02) birleştir.',
    'Orta alt H-gergiyi, ön/arka kayıtları ve 3 yatay sırt çıtasını (K03) araya oturtup sık.',
    'Oturma tablasını (P01) alttan sabitle ve 180 kum zımparayla kenarları yumuşat.'
   ],
   safety: 'İki arka ayağın 5° eğim açısı şablonla birebir aynı kesilmezse sırt çıtaları kasıntı yapar.'
  },
  {
   id: 'yuksek_sandalye',
   category: 'sandalye',
   categoryLabel: 'Sandalye',
   code: 'TS-04',
   name: 'Yüksek Sırtlı Yemek Sandalyesi',
   subtitle: '7° sırt eğimli, dikey çıtalı ve tam alt gergili sandalye',
   wood: 'Masif meşe',
   woodMat: 'oak',
   dims: { w: 430, d: 495, h: 930, seatH: 450, seatD: 390, backTiltDeg: 7 },
   keyAngle: 'Arka sırt 7° eğim · Yan kayıt/gergi arka ucu 7° verev',
   joinery: 'Ø8 kavela + dikey sırt çıtaları + 4 alt gergi',
   difficulty: 'Orta',
   manualFile: 'kutuphane/kilavuzlar/sandalyeler/ts04_yuksek_sandalye.md',
   parts: [
    { kod: 'A01', ad: 'Yüksek arka dikme', adet: 2, boy: 937, en: 40, kalinlik: 32, aciSol: '7° taban', aciSag: '7° üst', egim: '7° geriye', baglanti: 'Kayıt + gergi' },
    { kod: 'A02', ad: 'Ön dik ayak', adet: 2, boy: 430, en: 38, kalinlik: 38, aciSol: '90°', aciSag: '90°', egim: '0° dik', baglanti: 'Kayıt + gergi' },
    { kod: 'P01', ad: 'Masif meşe oturak', adet: 1, boy: 430, en: 390, kalinlik: 22, aciSol: '90°', aciSag: '90°', egim: '0° yatay', baglanti: '4× oturak vidası' },
    { kod: 'K01', ad: 'Oturak çerçeve kayıtları', adet: 4, boy: 354, en: 60, kalinlik: 20, aciSol: '90°', aciSag: '7° (yan arka)', egim: '0° yatay', baglanti: '2× Ø8×40 kavela' },
    { kod: 'K02', ad: 'Alt çepeçevre gergiler', adet: 4, boy: 348, en: 32, kalinlik: 18, aciSol: '90°', aciSag: '7° (yan arka)', egim: '0° alt (150 mm)', baglanti: '4 ayağı bağlar' },
    { kod: 'K03', ad: 'Üst/alt sırt başlığı + 3 dikey çıta', adet: 5, boy: 360, en: 38, kalinlik: 18, aciSol: '90°', aciSag: '90°', egim: '7° sırt düzlemi', baglanti: 'Kavelalı sırt kafesi' }
   ],
   hardware: ['26× Ø8×40 kavela', '4× 45° köşe takozu', '4× 4×40 oturak vidası'],
   steps: [
    'Yüksek arka dikmeleri (A01) 7° paralel verevle kes; yan kayıt ve yan gergi arka uçlarını 7° verevle.',
    'Üst/alt sırt başlıkları ile 3 dikey sırt çıtasını (K03) önce kendi içinde sırt paneli olarak birleştir.',
    'Yan çerçeveleri, oturak kayıtlarını (K01) ve 4 alt gergiyi (K02) düz zeminde gönyeli sık.',
    'Oturma tablasını (P01) alttan 4 köşeden vidala.'
   ],
   safety: 'Yüksek sırtlı sandalyelerde arka ağırlık merkezi geridedir; 7° eğimi aşma, devrilme dengesini düz zeminde kontrol et.'
  },

  // ===================== TABURELER (4) =====================
  {
   id: 'basamakli_tabure',
   category: 'tabure',
   categoryLabel: 'Tabure',
   code: 'TT-01',
   name: 'İki Basamaklı Mutfak Taburesi',
   subtitle: '7° açılı A-ayak, tam yan/arka kayıt bağlantılı 2 basamaklı tabure',
   wood: 'Masif kayın',
   woodMat: 'birch',
   dims: { w: 430, d: 390, h: 500, topT: 22, legB: 32, splayDeg: 7 },
   keyAngle: 'Ayaklar 7° paralel verev · Yan taşıyıcı kayıtlar 7° / 7° verev',
   joinery: '2 yan A-çerçeve + üst/alt basamak kayıtları + arka/alt yatay kirişler',
   difficulty: 'Orta',
   manualFile: 'kutuphane/kilavuzlar/tabureler/tt01_basamakli_tabure.md',
   parts: [
    { kod: 'P01', ad: 'Üst basamak (taşıma yarıklı)', adet: 1, boy: 430, en: 225, kalinlik: 22, aciSol: '90°', aciSag: '90°', egim: '0° yatay (500 mm)', baglanti: 'Üst kayıtlara 4× vida' },
    { kod: 'P02', ad: 'Alt basamak tablası', adet: 1, boy: 395, en: 175, kalinlik: 22, aciSol: '90°', aciSag: '90°', egim: '0° yatay (245 mm)', baglanti: 'Orta yan kayıtlara 4× vida' },
    { kod: 'A01', ad: 'Ön eğimli ayak (7°)', adet: 2, boy: 482, en: 46, kalinlik: 24, aciSol: '7° paralel verev', aciSag: '7° paralel verev', egim: '7° öne', baglanti: 'Yan + yatay kayıtlarla bağlı' },
    { kod: 'A02', ad: 'Arka eğimli ayak (7°)', adet: 2, boy: 482, en: 46, kalinlik: 24, aciSol: '7° paralel verev', aciSag: '7° paralel verev', egim: '7° arkaya', baglanti: 'Yan + arka kirişle bağlı' },
    { kod: 'K01', ad: 'Üst yan bağlantı kaydı (sol/sağ)', adet: 2, boy: 225, en: 48, kalinlik: 22, aciSol: '7° verev', aciSag: '7° verev', egim: '0° üst yan', baglanti: 'Ön ve arka ayağı üstten bağlar' },
    { kod: 'K02', ad: 'Alt basamak yan taşıyıcı kaydı', adet: 2, boy: 335, en: 48, kalinlik: 22, aciSol: '7° verev', aciSag: '7° verev', egim: '0° orta yan (220 mm)', baglanti: 'Ön ve arka ayağı ortadan kilitler' },
    { kod: 'K03', ad: 'Üst ön/arka yatay bağlantı kaydı', adet: 2, boy: 356, en: 48, kalinlik: 22, aciSol: '90°', aciSag: '90°', egim: '0° üst enine', baglanti: 'İki yan çerçeveyi üstten birleştirir' },
    { kod: 'K04', ad: 'Alt arka & orta yatay gergi kirişi', adet: 2, boy: 368, en: 52, kalinlik: 22, aciSol: '90°', aciSag: '90°', egim: '0° alt (115 / 220 mm)', baglanti: 'Sol-sağ ayakları alttan kilitler' }
   ],
   hardware: ['24× Ø8×40 yivli kavela', '12× M6×50 mobilya cıvatası + silindirik somun', '8× 4,5×45 basamak sabitleme vidası'],
   steps: [
    'Ön (A01) ve arka (A02) ayakları 7° paralel verevle 482 mm boyda kes; yere ve üst basamağa tam düz basmasını kontrol et.',
    'Üst yan kayıtları (K01) ve alt basamak taşıyıcı yan kayıtlarını (K02) her iki uçtan 7° verev keserek sol ve sağ A-çerçeveleri kapat.',
    'Üst ön/arka kayıtları (K03) ve alt arka/orta gergi kirişlerini (K04) takarak iki yan çerçeveyi rijit kutuya dönüştür.',
    'Alt basamağı (P02) orta yan taşıyıcıların (K02), üst basamağı (P01) üst kayıtların (K01/K03) üzerine oturtup alttan vidala.',
    'Düz zeminde dört ayağın sallanmadığını test et; kaygan cila yerine mat yağ veya kaymaz şerit uygula.'
   ],
   safety: 'Üst ve alt yan kayıtlar (K01, K02) ile alt yatay kirişler (K04) olmadan tabure yanal yükte açılır — tüm bağlantıları eksiksiz tak ve kaygan cila kullanma.'
  },
  {
   id: 'ucgen_tabure',
   category: 'tabure',
   categoryLabel: 'Tabure',
   code: 'TT-02',
   name: 'Üç Ayaklı Üçgen Tabure',
   subtitle: '120° simetrik, 8° eğimli ve 60° üçgen kilit kayıtlı tabure',
   wood: 'Masif huş',
   woodMat: 'birch',
   dims: { w: 380, d: 380, h: 450, topT: 24, seatDia: 340, splayDeg: 8 },
   keyAngle: 'Ayaklar 8° paralel verev · Üçgen kayıtlar 60° / 60° gönye',
   joinery: '120° 3 ayak + üst 60° üçgen çerçeve + alt 60° üçgen gergi',
   difficulty: 'İleri',
   manualFile: 'kutuphane/kilavuzlar/tabureler/tt02_ucgen_tabure.md',
   parts: [
    { kod: 'P01', ad: 'Yuvarlak oturma tablası (Ø340)', adet: 1, boy: 340, en: 340, kalinlik: 24, aciSol: 'Ø340 daire', aciSag: 'R3 kenar pah', egim: '0° yatay', baglanti: 'Üst üçgen çerçeveye 6× vida' },
    { kod: 'A01', ad: 'Eğimli masif ayak (120°)', adet: 3, boy: 431, en: 42, kalinlik: 28, aciSol: '8° paralel verev', aciSag: '8° paralel verev', egim: '8° radyal dışa', baglanti: 'Üst + alt üçgen kayıtlı' },
    { kod: 'K01', ad: 'Üst üçgen kilit kaydı', adet: 3, boy: 205, en: 46, kalinlik: 20, aciSol: '30° (60° köşe)', aciSag: '30° (60° köşe)', egim: '120° üçgen halka', baglanti: '3 ayağı üstten kilitler' },
    { kod: 'K02', ad: 'Alt üçgen ayak dayama gergisi', adet: 3, boy: 258, en: 34, kalinlik: 20, aciSol: '30° (60° köşe)', aciSag: '30° (60° köşe)', egim: '120° alt (150 mm)', baglanti: '3 ayağı alttan kilitler' }
   ],
   hardware: ['18× Ø8×40 kavela', '6× 4×40 tabla vidası', 'D3 tutkal + kayış işkence'],
   steps: [
    'Üç ayağı (A01) 8° paralel verevle 431 mm boyda kes (426 / cos 8° ≈ 431 mm).',
    'Üst (K01) ve alt (K02) üçgen kayıtların uçlarını 30° verevle (köşede 60° eşkenar üçgen) kes.',
    'Üç ayağı üst ve alt üçgen kayıtlarla kavelalayıp kayış işkenceyle 120° eşit aralıkta sık.',
    'Üç ayağın pürüzsüz yere bastığını (3 nokta doğal dengededir) kontrol edip oturma tablasını (P01) alttan vidala.'
   ],
   safety: 'Üç ayaklı taburede alt üçgen gergiler (K02) bacakların dışa açılmasını önler; atlamadan tam kavelalı bağla.'
  },
  {
   id: 'atolye_tabure',
   category: 'tabure',
   categoryLabel: 'Tabure',
   code: 'TT-03',
   name: 'Dört Ayaklı Atölye Taburesi',
   subtitle: '4° dışa açılı, 4 üst kayıt ve 4 alt ayak dayamalı klasik tabure',
   wood: 'Masif çam',
   woodMat: 'pine',
   dims: { w: 340, d: 340, h: 450, topT: 24, legB: 34, splayDeg: 4 },
   keyAngle: 'Ayaklar 4° paralel verev · Kayıt ve gergiler 4° / 4° verev',
   joinery: '4 üst kayıt + 4 alt çepeçevre ayak dayama + Ø8 kavela',
   difficulty: 'Başlangıç',
   manualFile: 'kutuphane/kilavuzlar/tabureler/tt03_atolye_tabure.md',
   parts: [
    { kod: 'P01', ad: 'Kare oturak tablası', adet: 1, boy: 340, en: 340, kalinlik: 24, aciSol: '90°', aciSag: '90°', egim: '0° yatay', baglanti: '4× oturak vidası' },
    { kod: 'A01', ad: '4° açılı tabure ayağı', adet: 4, boy: 428, en: 34, kalinlik: 34, aciSol: '4° paralel verev', aciSag: '4° paralel verev', egim: '4° dışa', baglanti: 'Üst kayıt + alt gergi' },
    { kod: 'K01', ad: 'Üst oturak kaydı (4 kenar)', adet: 4, boy: 215, en: 50, kalinlik: 20, aciSol: '4° verev', aciSag: '4° verev', egim: '0° üst çerçeve', baglanti: '2× Ø8×40 kavela' },
    { kod: 'K02', ad: 'Alt ayak dayama gergisi (4 kenar)', adet: 4, boy: 248, en: 32, kalinlik: 20, aciSol: '4° verev', aciSag: '4° verev', egim: '0° alt (140 mm)', baglanti: '2× Ø8×40 kavela' }
   ],
   hardware: ['32× Ø8×40 yivli kavela', '4× 4×45 oturak vidası', 'D3 ahşap tutkalı'],
   steps: [
    'Dört ayağı (A01) 4° paralel verevle kes; üst kayıtları (K01) ve alt ayak dayamalarını (K02) uçlarından 4° verevle.',
    'Önce iki karşılıklı yan çerçeveyi (2 ayak + 1 üst K01 + 1 alt K02) kavelalarla birleştir.',
    'Kalan iki üst kayıt ve iki alt gergiyi takarak dört kenarı eksiksiz kapat; düz zeminde sallanma testi yap.',
    'Oturak tablasını (P01) dört kenarda eşit taşmayla alttan sabitle.'
   ],
   safety: 'Dört alt gerginin tamamını aynı yükseklikte (140 mm) değil, istersen yanları 135 mm / ön-arkayı 165 mm kademeli bağlayarak kavela çakışmasını önle.'
  },
  {
   id: 'bar_tabure',
   category: 'tabure',
   categoryLabel: 'Tabure',
   code: 'TT-04',
   name: 'Yüksek Bar Taburesi',
   subtitle: '5° sırt eğimli, 4 alt ayak dayamalı yüksek tezgâh taburesi',
   wood: 'Masif meşe',
   woodMat: 'oak',
   dims: { w: 410, d: 440, h: 910, seatH: 630, seatD: 360, backTiltDeg: 5 },
   keyAngle: 'Arka sırt 5° eğim · Yan kayıt/ayak dayama arka ucu 5° verev',
   joinery: '4 üst kayıt + 4 kademeli ayak dayama + sırt çıtaları',
   difficulty: 'Orta',
   manualFile: 'kutuphane/kilavuzlar/tabureler/tt04_bar_tabure.md',
   parts: [
    { kod: 'A01', ad: 'Yüksek arka dikme (5°)', adet: 2, boy: 914, en: 40, kalinlik: 34, aciSol: '5° taban', aciSag: '5° üst', egim: '5° geriye', baglanti: 'Kayıt + gergi + sırt' },
    { kod: 'A02', ad: 'Uzun ön ayak', adet: 2, boy: 610, en: 38, kalinlik: 38, aciSol: '90°', aciSag: '90°', egim: '0° dik', baglanti: 'Üst kayıt + 2 kademeli gergi' },
    { kod: 'P01', ad: 'Oturma tablası', adet: 1, boy: 410, en: 360, kalinlik: 22, aciSol: '90°', aciSag: '90°', egim: '0° yatay (630 mm)', baglanti: '4× oturak vidası' },
    { kod: 'K01', ad: 'Üst oturak kayıtları (4 kenar)', adet: 4, boy: 334, en: 62, kalinlik: 20, aciSol: '90°', aciSag: '5° (yan arka)', egim: '0° üst (590 mm)', baglanti: '2× Ø8×40 kavela' },
    { kod: 'K02', ad: 'Alt ayak dayama gergileri (4 kenar)', adet: 4, boy: 334, en: 38, kalinlik: 22, aciSol: '90°', aciSag: '5° (yan arka)', egim: '0° alt (210/245 mm)', baglanti: 'Ön ayak dayama dahil 4 taraf' },
    { kod: 'K03', ad: 'Yatay sırt çıtası', adet: 2, boy: 334, en: 58, kalinlik: 18, aciSol: '90°', aciSag: '90°', egim: '5° sırt düzlemi', baglanti: 'Arka dikmelere kavela' }
   ],
   hardware: ['28× Ø8×40 yivli kavela', '4× 45° köşe takozu', '4× 4,5×45 oturak vidası', '1× ön ayak dayama aşınma profili'],
   steps: [
    'Arka dikmeleri (A01) 5° paralel verevle kes; yan kayıt ve yan ayak dayama arka uçlarını 5° verevle.',
    'Kavelaların dikmede çakışmaması için ön/arka gergileri yerden 210 mm, yan gergileri 245 mm hizasına işaretle.',
    'İki yan çerçeveyi birleştir; ardından ön/arka kayıtları, alt ayak dayamalarını (K02) ve 2 sırt çıtasını (K03) tak.',
    'Düz zeminde 4 ayağı eşitleyip tutkallı sık; oturma tablasını (P01) alttan vidala.'
   ],
   safety: 'Yüksek bar taburesinde dört taraf alt ayak dayaması (K02) güvenlik için zorunludur; ön gergi basamağa uygun kalınlıkta (min. 22 mm) seçilmelidir.'
  },

  // ===================== KANEPELER (1 · GÖRSEL ANALİZ ÖRNEĞİ) =====================
  {
   id: 'ceviz_kanepe',
   category: 'kanepe',
   categoryLabel: 'Kanepe',
   code: 'TK-01',
   name: 'Ceviz İskeletli Modern Kanepe',
   subtitle: 'Fotoğraftan kurgulanan 5 ayaklı, çıkıntılı kolçaklı ve sırt panelli masif ceviz kanepe',
   wood: 'Masif ceviz + keten minder (görsel)',
   woodMat: 'dark',
   photoUrl: 'kutuphane/fotograflar/TK-01.jpg',
   dims: { w: 2240, d: 880, h: 760, seatH: 420, legH: 620, splayDeg: 5 },
   keyAngle: 'Ayak alt konikliği 5° · Çıkıntılı kolçak ucu 15° pah · Gövde 90°',
   joinery: 'Ø10×50 kavela + 5. orta destek ayağı + çift arka ceviz panel',
   difficulty: 'İleri',
   manualFile: 'kutuphane/kilavuzlar/kanepeler/tk01_ceviz_kanepe.md',
   parts: [
    { kod: 'A01', ad: 'Köşe dikme ayağı (5° konik)', adet: 4, boy: 620, en: 68, kalinlik: 45, aciSol: '5° alt konik', aciSag: '90° üst', egim: '0° dik', baglanti: 'Alt kiriş + kolçak kavelalı' },
    { kod: 'A02', ad: 'Arka orta destek dikmesi & ayağı', adet: 1, boy: 620, en: 64, kalinlik: 45, aciSol: '90°', aciSag: '90°', egim: '0° merkez arka', baglanti: 'İki sırt panelini ayırır + yere basar' },
    { kod: 'K01', ad: 'Uzun alt baza kirişi (ön / arka)', adet: 2, boy: 2150, en: 75, kalinlik: 38, aciSol: '90°', aciSag: '90°', egim: '0° yatay', baglanti: '2× Ø10×50 kavela + M8 cıvata' },
    { kod: 'K02', ad: 'Yan alt baza kirişi (sol / sağ)', adet: 2, boy: 790, en: 75, kalinlik: 38, aciSol: '90°', aciSag: '90°', egim: '0° yatay', baglanti: 'Köşe dikmelere kavela' },
    { kod: 'K03', ad: 'Çıkıntılı yan kolçak çıtası (+45 mm)', adet: 2, boy: 890, en: 46, kalinlik: 32, aciSol: '15° uç pah', aciSag: '15° uç pah', egim: '0° yan üst', baglanti: 'Köşe dikmelere yarı-geçme + kavela' },
    { kod: 'K04', ad: 'Arka üst çerçeve kaydı', adet: 2, boy: 1045, en: 42, kalinlik: 32, aciSol: '90°', aciSag: '90°', egim: '0° arka üst', baglanti: 'Köşe ve orta dikmeye kavela' },
    { kod: 'K05', ad: 'İç oturak taşıyıcı ızgara çıtası', adet: 5, boy: 790, en: 55, kalinlik: 28, aciSol: '90°', aciSag: '90°', egim: '0° iç taban', baglanti: 'Ön/arka baza kirişlerine gizli geçme' },
    { kod: 'P01', ad: 'Arka masif ceviz sırt paneli', adet: 2, boy: 1045, en: 340, kalinlik: 22, aciSol: '90°', aciSag: '90°', egim: '0° arka dikey', baglanti: 'Köşe ve orta dikme arasına kanal/kavela' }
   ],
   hardware: ['36× Ø10×50 yivli kayın kavela', '12× M8×80 köşe bağlantı cıvatası', '20× 5×50 iç ızgara vidası', '4× 45° çelik/ahşap köşe takviye takozu'],
   steps: [
    'Ham ceviz plakadan tüm 20 ahşap parçayı 3 mm bıçak iziyle ayır ve iki düzlemli cetvelde net ölçülerini doğrula.',
    'Yatay freze / dik matkap ile baza kirişlerine (K01, K02), dikmelere (A01, A02) ve sırt panellerine (P01) Ø10 kavela deliklerini aç.',
    'Köşe ayakların alt uçlarına 5° konik form, yan kolçak çıtalarının (K03) taşan uçlarına 15° pah kes.',
    'Önce sol ve sağ yan çerçeveleri (2× A01 + K02 + çıkıntılı K03) kavelalarla birleştir.',
    'Ön/arka uzun baza kirişlerini (K01), 5. orta arka ayağı (A02) ve 5 iç taşıyıcı ızgarayı (K05) kilitle.',
    'İki arka masif ceviz sırt panelini (P01) ve üst arka kayıtları (K04) oturt; zımpara + doğal yağ sonrası bej keten minderleri yerleştir.'
   ],
   safety: '2,24 m açıklıkta orta arka destek ayağı (A02) ve 5 iç ızgara çıtası (K05) sarkmayı önlemek için zorunludur. Fotoğraftan alınan ölçüler eğitim amaçlı ön tasarımdır; minder boyutuna göre net iç açıklığı üretmeden önce doğrula.'
  }
 ];

 if(window.TALAS.tezgahlar && window.TALAS.tezgahlar.modeller && Array.isArray(window.TALAS.tezgahlar.modeller.MATRIX_MODELS)){
  window.TALAS.tezgahlar.modeller.MATRIX_MODELS.forEach(m => {
   if(!ITEMS.some(x => x.id === m.id)) ITEMS.push(m);
  });
 }

 if(window.TALAS.rigRegistry && typeof window.TALAS.rigRegistry.getItems === 'function'){
  window.TALAS.rigRegistry.getItems().forEach(r => {
   if(!ITEMS.some(x => x.id === r.id)) ITEMS.push(r);
  });
 }

 function mapWoodMat(woodId){
  if(woodId === 'walnut' || woodId === 'ceviz') return 'dark';
  if(woodId === 'birch' || woodId === 'hus' || woodId === 'plywood') return 'birch';
  if(woodId === 'pine' || woodId === 'cam') return 'pine';
  return 'oak';
 }

 function loadCustomItems(){
  try{
   const raw = localStorage.getItem('talas.custom_designs.v1');
   if(!raw) return [];
   const list = JSON.parse(raw);
   if(!Array.isArray(list)) return [];
   return list.map((d, idx) => {
    const p = d.plan || {};
    const dims = p.dims || { w: 1200, d: 340, h: 1800 };
    const rawParts = Array.isArray(p.parts) ? p.parts : [];
    return {
     id: String(d.id || ('ozel_' + idx)),
     category: 'ozel',
     categoryLabel: d.publishStatus === 'yayinda' ? 'Topluluk Tasarımı' : 'Kendi Tasarımım',
     code: 'OZ-' + String(idx + 1).padStart(2, '0'),
     name: String(p.title || 'Özel Tasarım'),
     subtitle: String(p.summary || 'Fotoğraftan Tasarla ile oluşturulan özel mobilya planı'),
     wood: String(p.woodId || 'Masif meşe'),
     woodMat: mapWoodMat(p.woodId),
     photoUrl: d.thumbnailDataUrl || null,
     furnitureType: String(d.furnitureType || 'Kitaplık'),
     dims: { w: Number(dims.w) || 1200, d: Number(dims.d) || 340, h: Number(dims.h) || 1800 },
     keyAngle: 'Gövde 90° · 3 mm kerf',
     joinery: 'Ø8×40 kavela + PVA D3 tutkal',
     difficulty: 'Özel',
     parts: rawParts.map((pt, pi) => ({
      kod: String(pt.kod || ('P' + (pi + 1))),
      ad: String(pt.ad || 'Parça'),
      adet: Math.max(1, Number(pt.adet) || 1),
      boy: Math.max(40, Number(pt.boy) || 400),
      en: Math.max(20, Number(pt.en) || 200),
      kalinlik: Math.max(6, Number(pt.kalinlik) || 18),
      aciSol: '90°',
      aciSag: '90°',
      egim: '0° düz',
      baglanti: 'Ø8 kavela + tutkal'
     })),
     hardware: Array.isArray(p.hardware) ? p.hardware : ['Ø8×40 ahşap kavela', 'PVA D3 tutkal'],
     steps: Array.isArray(p.steps) ? p.steps : ['Parçaları 3 mm kerf ile kes ve zımparala.'],
     safety: String(p.safety || 'Kesim ve delmede gözlük, kulaklık ve toz maskesi tak.')
    };
   });
  }catch(_){
   return [];
  }
 }

 function getAllWithCustom(){
  return loadCustomItems().concat(ITEMS);
 }

 return {
  ITEMS,
  getAll: () => getAllWithCustom(),
  getByCategory: cat => {
   const all = getAllWithCustom();
   return (!cat || cat === 'tumu') ? all : all.filter(x => x.category === cat);
  },
  getById: id => getAllWithCustom().find(x => x.id === id) || null
 };
})();
