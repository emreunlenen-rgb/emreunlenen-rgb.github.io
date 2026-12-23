/**
 * TALAŞ — Ustalık Defteri 5 Temel Marangozluk Parkuru (25 Kademeli Görev)
 * Preserves 100% of TALAŞ v1's authentic woodworking math, kerf, dowel, squareness,
 * drawer slide clearance, and table apron-leg engineering exercises.
 */

export interface MasteryTierRule {
  level: number;
  name: string;
  tp: number;
  help: string;
  proof: string;
}

export const MASTERY_TIERS: MasteryTierRule[] = [
  {
    level: 0,
    name: 'Başlangıç',
    tp: 40,
    help: 'Referans kılavuz, yön okları ve adım adım ipuçları açık.',
    proof: 'Tek işlemi doğru referanstan tamamla ve ölçümle doğrula.',
  },
  {
    level: 1,
    name: 'Orta',
    tp: 60,
    help: 'Çoklu parça hesabında kerf ve simetri payını birlikte değerlendir.',
    proof: 'Aynı sonucu ikinci parçada veya yüz çiftinde tekrarla.',
  },
  {
    level: 2,
    name: 'İleri',
    tp: 90,
    help: 'Yalnız teknik resim ve ölçü verilerinden net imalat hesabı yap.',
    proof: 'Birden fazla parçayı veya iki yüzü ölçerek eşleştir.',
  },
  {
    level: 3,
    name: 'Zor',
    tp: 120,
    help: 'Dar fire ve hassas tolerans sınırları içinde hatasız hesapla.',
    proof: 'Tolerans sapmasını tespit et ve üretimi doğrula.',
  },
  {
    level: 4,
    name: 'Profesyonel',
    tp: 160,
    help: 'Sipariş föyü ve seri üretim planı seviyesinde bağımsız hesaplama.',
    proof: 'Üret, ölç, kuru prova ve hareket payını raporla.',
  },
];

export interface MasteryQuestionField {
  label: string;
  answer: number;
  unit: string;
  hint: string;
}

export interface MasteryTaskInstance {
  rowTitle: string;
  note: string;
  specLine: string;
  fields: MasteryQuestionField[];
}

export interface MasteryTrack {
  id: 'raf' | 'kutu' | 'cerceve' | 'cekmece' | 'masa' | 'lif' | 'boyama';
  number: string;
  name: string;
  skill: string;
  summary: string;
  svgPath: string;
  steps: string[];
  relatedToolSlugs: string[];
  tasks: MasteryTaskInstance[];
}

export const MASTERY_TRACKS: MasteryTrack[] = [
  {
    id: 'raf',
    number: '01',
    name: 'Duvar Rafı',
    skill: 'Ölçü ve Kesim (Kerf Hesabı)',
    summary: 'Stok boyundan net parça boylarını ve testere bıçağı kesim izini (kerf) doğru düşerek firesiz kesim planı çıkar.',
    svgPath:
      'M18 83l116-33 49 22-116 35z M18 83v10l49 25 116-35V72 M67 107v11 M54 110v32l27-27 M139 97v25l22-31',
    steps: [
      'Stok boyunu sol referans baştan oku.',
      'Testere bıçağı izini (kerf) daima fire tarafına yerleştir.',
      'Toplam net boyu, kesim kaybını ve kalan artığı doğrula.',
    ],
    relatedToolSlugs: ['bosch-gts-254', 'bosch-gcm-8-sjl', 'bosch-gks-190'],
    tasks: (
      [
        ['Tek raf', 800, 500, 3, 1],
        ['İkiz raf', 1250, 550, 3, 2],
        ['Üçlü seri', 1810, 575, 4, 3],
        ['Dar fire', 2030, 502, 3, 4],
        ['Beşli seri', 2635, 523, 3, 5],
      ] as Array<[string, number, number, number, number]>
    ).map(([title, s, l, k, n]) => ({
      rowTitle: title,
      note: 'Her parça için ayrı bir kesim yapılır. Tüm kesimler soldan ilerler.',
      specLine: `Stok ${s} mm · ${n} adet × ${l} mm · testere izi ${k} mm`,
      fields: [
        {label: 'Toplam net boy', answer: n * l, unit: 'mm', hint: 'Parça sayısı × tek parça boyu'},
        {label: 'Kesim kaybı (kerf)', answer: n * k, unit: 'mm', hint: 'Her kesim bir testere izi bırakır.'},
        {
          label: 'Kalan stok',
          answer: s - n * (l + k),
          unit: 'mm',
          hint: 'Stoktan toplam net boyu ve tüm kesim izlerini çıkar.',
        },
      ],
    })),
  },
  {
    id: 'kutu',
    number: '02',
    name: 'Kalem Kutusu',
    skill: 'Kavela ve Kör Delik Derinliği',
    summary: 'Uç yüz merkez eksenini bul, kavelanın iki parçaya giriş derinliğini ayır ve tutkal/stoper boşluğunu ikinci deliğe ekle.',
    svgPath:
      'M28 58l87-22 58 27-89 25z M28 58v54l56 30 89-26V63 M84 88v54 M39 64l76-19 47 22 M43 78h2 M43 98h2 M98 97h2 M98 119h2',
    steps: [
      'Uç yüzün kalınlığını ikiye bölerek orta çizgiyi bul.',
      'Kavela boyundan ilk parça girişini çıkar.',
      'Tutkal stoper payını yalnızca ikinci deliğe ekle.',
    ],
    relatedToolSlugs: ['wolfcraft-doweling-jig-4640000', 'bosch-gsr-18v-50', 'bosch-pbd-40'],
    tasks: (
      [
        ['İlk merkez', 18, 40, 20, 2, 2],
        ['İkinci yüz', 18, 40, 16, 2, 4],
        ['Asimetrik giriş', 20, 40, 18, 2, 6],
        ['Seri delik', 22, 50, 22, 2, 8],
        ['Kutu takımı', 24, 50, 24, 2, 12],
      ] as Array<[string, number, number, number, number, number]>
    ).map(([title, t, l, a, p, n]) => ({
      rowTitle: title,
      note: 'Her kavela iki ayrı kör deliğe girer. Stoper payı yalnızca ikinci deliğe eklenir.',
      specLine: `Uç kalınlık ${t} mm · kavela boyu ${l} mm · ilk giriş ${a} mm · pay ${p} mm · ${n} kavela`,
      fields: [
        {label: 'Yandan merkez ekseni', answer: t / 2, unit: 'mm', hint: 'Uç yüz kalınlığını ikiye böl.'},
        {label: 'İkinci delik derinliği', answer: l - a + p, unit: 'mm', hint: 'Kavela boyundan ilk girişi çıkar, payı ekle.'},
        {label: 'Toplam delik sayısı', answer: n * 2, unit: 'adet', hint: 'Her kavela iki parçada iki delik gerektirir.'},
      ],
    })),
  },
  {
    id: 'cerceve',
    number: '03',
    name: 'Resim Çerçevesi',
    skill: '45° Gönye ve Çapraz Kontrolü',
    summary: 'Dış ölçüden iki çıta kalınlığını düşerek iç açıklığı hesapla ve iki köşegen ölçüsünü kıyaslayarak tam 90° gönyeyi doğrula.',
    svgPath:
      'M28 30h144v112H28z M48 50h104v72H48z M28 30l20 20 M172 30l-20 20 M28 142l20-20 M172 142l-20-20 M48 50l104 72 M48 122l104-72',
    steps: [
      'Dış genişlik ve dış yüksekliği oku.',
      'İç açıklık için her eksenden iki çıta enini düş.',
      'İki köşegen (AC ve BD) farkını sıfıra yaklaştır.',
    ],
    relatedToolSlugs: ['bosch-gcm-8-sjl', 'bessey-krv100-revo', 'mitutoyo-500-196-30'],
    tasks: (
      [
        ['Kare', 200, 200, 20, 283, 283],
        ['Dikdörtgen', 400, 300, 25, 501, 499],
        ['Geniş profil', 480, 360, 38, 597, 603],
        ['İnce ayar', 640, 480, 42, 801, 799],
        ['Galeri', 960, 720, 57, 1198, 1202],
      ] as Array<[string, number, number, number, number, number]>
    ).map(([title, w, h, t, a, b]) => ({
      rowTitle: title,
      note: 'Çıtalar eşit genişliktedir. Çapraz farkı için büyük köşegenden küçüğünü çıkar.',
      specLine: `Dış ${w} × ${h} mm · çıta eni ${t} mm · çaprazlar ${a} ve ${b} mm`,
      fields: [
        {label: 'İç genişlik', answer: w - 2 * t, unit: 'mm', hint: 'Sağ ve sol çıta enlerini düş.'},
        {label: 'İç yükseklik', answer: h - 2 * t, unit: 'mm', hint: 'Üst ve alt çıta enlerini düş.'},
        {
          label: 'Çapraz farkı (|AC − BD|)',
          answer: Math.abs(a - b),
          unit: 'mm',
          hint: 'Fark 0 mm ise çerçeve gönyededir.',
        },
      ],
    })),
  },
  {
    id: 'cekmece',
    number: '04',
    name: 'Çekmece Modülü',
    skill: 'Ray Payı ve Gövde Boşlukları',
    summary: 'Dolap iç açıklığından çift teleskopik ray boşluğunu ve iki yan panel kalınlığını düşerek milimetrik çekmece kutusu kes.',
    svgPath:
      'M25 54l90-23 61 27-93 25z M25 54v47l58 34 93-29V58 M83 83v52 M25 77l58 32 M104 101l48-14 M114 106l29-9 M36 59l79-19 50 22',
    steps: [
      'Gövdenin net iç açıklığını ölç.',
      'Sol ve sağ için iki ray payını çıkararak kutu dış enini bul.',
      'Araya giren ön/arka parça için iki yan panel kalınlığını düş.',
    ],
    relatedToolSlugs: ['bosch-gts-254', 'kreg-kphj720pro', 'bosch-pof-1200-ae'],
    tasks: (
      [
        ['Tek göz', 400, 12, 15, 1],
        ['Çift göz', 500, 13, 16, 2],
        ['Üçlü modül', 615, 12.5, 18, 3],
        ['Dar gövde', 453, 12.5, 15, 4],
        ['Seri dolap', 782, 13.5, 19, 6],
      ] as Array<[string, number, number, number, number]>
    ).map(([title, w, r, t, n]) => ({
      rowTitle: title,
      note: 'Ön parça iki yan panelin arasına oturur. Her iki tarafta birer ray boşluğu bırakılır.',
      specLine: `İç açıklık ${w} mm · tek ray ${r} mm · tek yan ${t} mm · ${n} çekmece`,
      fields: [
        {label: 'Bir kutunun dış eni', answer: w - 2 * r, unit: 'mm', hint: 'İç açıklıktan iki ray boşluğunu düş.'},
        {
          label: 'Ön parça boyu',
          answer: w - 2 * r - 2 * t,
          unit: 'mm',
          hint: 'Kutu dış eninden iki yan kalınlığını düş.',
        },
        {
          label: 'Tüm önlerin toplam boyu',
          answer: (w - 2 * r - 2 * t) * n,
          unit: 'mm',
          hint: 'Bir ön parça boyunu çekmece sayısıyla çarp.',
        },
      ],
    })),
  },
  {
    id: 'masa',
    number: '05',
    name: 'Çalışma Masası',
    skill: 'Kayıt, Taşma ve Ayak Montajı',
    summary: 'Toplam yükseklikten tabla kalınlığını düşerek ayak boyunu bul; dört yandaki taşma ve ayak kesitleriyle uzun/kısa kayıtları eşitle.',
    svgPath:
      'M16 58l108-28 63 29-111 34z M16 58v9l60 35 111-34v-9 M76 93v9 M29 75v49h9V80 M76 102v51h10V99 M168 74v48h9V71 M38 91l38 22 M86 111l82-25',
    steps: [
      'Toplam masa yüksekliğinden tabla kalınlığını düşerek ayak boyunu belirle.',
      'Uzun kenardan iki taşma ve iki ayak enini çıkararak uzun kaydı bul.',
      'Aynı işlemi kısa kenara uygulayarak gövdeyi simetrik kilitle.',
    ],
    relatedToolSlugs: ['scheppach-hms850', 'makita-2012nb', 'bessey-krv100-revo'],
    tasks: (
      [
        ['Temel masa', 1200, 650, 750, 40, 80, 50],
        ['Sehpa', 950, 550, 450, 40, 80, 50],
        ['Yemek masası', 1650, 850, 780, 40, 80, 50],
        ['Yazı masası', 1420, 735, 762, 32, 65, 45],
        ['Özel üretim', 1835, 925, 775, 38, 75, 55],
      ] as Array<[string, number, number, number, number, number, number]>
    ).map(([title, w, d, h, t, b, e]) => ({
      rowTitle: title,
      note: 'Kayıtlar ayakların arasına oturur. Tabla taşması dört kenarda eşittir.',
      specLine: `Tabla ${w} × ${d} mm · toplam yükseklik ${h} mm · tabla ${t} mm · ayak ${b} mm · taşma ${e} mm`,
      fields: [
        {label: 'Ayak boyu', answer: h - t, unit: 'mm', hint: 'Toplam yükseklikten tabla kalınlığını düş.'},
        {
          label: 'Uzun kayıt boyu',
          answer: w - 2 * (e + b),
          unit: 'mm',
          hint: 'Uzun kenardan iki taşma ve iki ayak enini çıkar.',
        },
        {
          label: 'Kısa kayıt boyu',
          answer: d - 2 * (e + b),
          unit: 'mm',
          hint: 'Kısa kenardan iki taşma ve iki ayak enini çıkar.',
        },
      ],
    })),
  },
  {
    id: 'lif',
    number: '06',
    name: 'Ahşap ve Lif Yönü',
    skill: 'Nem Dengesi ve Enine Genleşme Payı',
    summary: 'Masif ahşap neme göre lif yönüne dik genişler. Panel enine göre genleşme payını ve toplam kasa açıklığını hesapla.',
    svgPath: 'M24 52h152v68H24z M32 68h136 M32 86h136 M32 104h136',
    steps: [
      'Lif yönünü okuyup genleşmenin enine gerçekleşeceğini belirle.',
      'Net panel genişliğine her iki kenar için genleşme payı ekle.',
      'Kasa veya çerçeve içi net yuva açıklığını doğrula.',
    ],
    relatedToolSlugs: ['bosch-universalhumid', 'bosch-pho-2000', 'einhell-tc-sp-204-2'],
    tasks: (
      [
        ['Tek kapak', 300, 2, 1],
        ['Çift panel', 420, 3, 2],
        ['Masa tablası', 680, 4, 2],
        ['Geniş dolap', 850, 5, 3],
        ['Masif tezgâh', 960, 6, 4],
      ] as Array<[string, number, number, number]>
    ).map(([title, w, g, n]) => ({
      rowTitle: title,
      note: 'Ahşap lif yönüne dik çalışır. Her panelin iki kenarına yarımşar genleşme payı bırakılır.',
      specLine: `Net panel eni ${w} mm · toplam çalışma payı ${g} mm · ${n} panel`,
      fields: [
        {label: 'Net panel eni', answer: w, unit: 'mm', hint: 'Verilen tek panel net genişliği.'},
        {label: 'Tek panel çalışma payı', answer: g, unit: 'mm', hint: 'Lif yönüne dik bırakılan toplam boşluk.'},
        {label: 'Yuva toplam açıklığı', answer: (w + g) * n, unit: 'mm', hint: '(Net en + çalışma payı) × panel sayısı.'},
      ],
    })),
  },
  {
    id: 'boyama',
    number: '07',
    name: 'Boyama ve Son Kat',
    skill: 'Alan, Kat Sayısı ve Vernik Sarfiyatı',
    summary: 'Boyanacak yüzey alanından kat sayısına göre gereken boya/yağ miktarını (ml) ve katlar arası toplam kuruma süresini hesapla.',
    svgPath: 'M30 40h110v86H30z M154 44h24v78h-24z',
    steps: [
      'Boyanacak toplam yüzey alanını (m²) ve kat sayısını belirle.',
      'Metrekare başı sarfiyat (ml/m²) ile kat sayısını çarp.',
      'Katlar arası bekleme süresiyle toplam kuruma süresini hesapla.',
    ],
    relatedToolSlugs: ['bosch-pfs-3000-2', 'bosch-gex-125-1-ae', 'scheppach-dc500'],
    tasks: (
      [
        ['Tek raf yağlama', 1, 2, 100, 30],
        ['Tabure vernik', 2, 2, 110, 45],
        ['Çalışma masası', 3, 3, 120, 60],
        ['Kitaplık serisi', 5, 3, 110, 60],
        ['Atölye komple set', 8, 3, 125, 90],
      ] as Array<[string, number, number, number, number]>
    ).map(([title, area, coats, mlPerM2, dryMin]) => ({
      rowTitle: title,
      note: 'İnce katlar kalın tek kattan daima daha pürüzsüz sonuç verir. Her kat arası kuruma beklenir.',
      specLine: `Yüzey ${area} m² · ${coats} kat · sarfiyat ${mlPerM2} ml/m² · kat arası ${dryMin} dk`,
      fields: [
        {label: 'Toplam boyanacak alan', answer: area * coats, unit: 'm²', hint: 'Yüzey alanı × kat sayısı.'},
        {label: 'Gereken boya / vernik', answer: area * coats * mlPerM2, unit: 'ml', hint: 'Toplam alan × ml/m² sarfiyat.'},
        {label: 'Toplam kuruma süresi', answer: coats * dryMin, unit: 'dk', hint: 'Kat sayısı × tek kat kuruma süresi.'},
      ],
    })),
  },
];
