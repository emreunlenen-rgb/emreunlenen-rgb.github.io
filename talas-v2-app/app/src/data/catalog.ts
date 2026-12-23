export type BuildStatus =
  | 'NOT_STARTED'
  | 'CATALOG_READY'
  | 'RESEARCHING'
  | 'REFERENCES_READY'
  | 'MODELING'
  | 'INTERACTIVE'
  | 'GAMIFIED'
  | 'TESTING'
  | 'REVIEW_REQUIRED'
  | 'VERIFIED'
  | 'COMPLETE';

export type LearningLevel = 'Başlangıç' | 'Orta' | 'İleri';

export interface BrandPalette {
  brand: string;
  line: string;
  primary: string;
  secondary: string;
  accent: string;
}

export interface ProductEntry {
  id: string;
  slug: string;
  brand: string;
  brandLine: string;
  model: string;
  fullName: string;
  categoryId: string;
  categorySlug: string;
  categoryName: string;
  typeNumber: string;
  typeSlug: string;
  typeName: string;
  operations: string[];
  learningLevel: LearningLevel;
  status: BuildStatus;
  hasInteractive3D: boolean;
  relativeHtmlPath: string;
  palette: BrandPalette;
  summary: string;
}

export interface DeviceTypeEntry {
  number: string;
  slug: string;
  name: string;
  categoryId: string;
  categorySlug: string;
  operations: string[];
  learningLevel: LearningLevel;
  description: string;
  products: ProductEntry[];
}

export interface CategoryEntry {
  id: string;
  number: string;
  slug: string;
  name: string;
  shortName: string;
  description: string;
  coverImage?: string;
  blueprintVariant?: 'dust' | 'assembly' | 'auxiliary';
  types: DeviceTypeEntry[];
}

export const HERO_WORKSHOP_IMAGE = '/src/assets/images/hero_talas_workshop_1797838946262.jpg';

const BRAND_PALETTES: Record<string, BrandPalette> = {
  'Bosch Professional': {
    brand: 'Bosch',
    line: 'Professional',
    primary: '#005691',
    secondary: '#1F2428',
    accent: '#C8232C',
  },
  'Bosch DIY': {
    brand: 'Bosch',
    line: 'DIY',
    primary: '#006B4F',
    secondary: '#262A28',
    accent: '#C8232C',
  },
  Einhell: {
    brand: 'Einhell',
    line: 'Classic / Expert',
    primary: '#C41E28',
    secondary: '#222325',
    accent: '#D8DADF',
  },
  Scheppach: {
    brand: 'Scheppach',
    line: 'Workshop',
    primary: '#1E5B88',
    secondary: '#232527',
    accent: '#8E949A',
  },
  Makita: {
    brand: 'Makita',
    line: 'Industrial',
    primary: '#007B82',
    secondary: '#232629',
    accent: '#E2E6E8',
  },
  Dremel: {
    brand: 'Dremel',
    line: 'Precision',
    primary: '#3B3F44',
    secondary: '#1F2225',
    accent: '#2B6CA3',
  },
  Kreg: {
    brand: 'Kreg',
    line: 'Joinery',
    primary: '#00599C',
    secondary: '#32363A',
    accent: '#D5D8DC',
  },
  Wolfcraft: {
    brand: 'Wolfcraft',
    line: 'Craft',
    primary: '#2B2E30',
    secondary: '#1E7A46',
    accent: '#C4C8CC',
  },
  Milescraft: {
    brand: 'Milescraft',
    line: 'Joinery',
    primary: '#B82628',
    secondary: '#262729',
    accent: '#D2D6DA',
  },
  'Record Power': {
    brand: 'Record Power',
    line: 'Air Care',
    primary: '#E6E0D2',
    secondary: '#24583D',
    accent: '#2B2C2A',
  },
  Ryobi: {
    brand: 'Ryobi',
    line: 'ONE+',
    primary: '#A6C421',
    secondary: '#27292B',
    accent: '#595C60',
  },
  Dasqua: {
    brand: 'Dasqua',
    line: 'Metrology',
    primary: '#2E3A48',
    secondary: '#B8BEC4',
    accent: '#C9962B',
  },
  Mitutoyo: {
    brand: 'Mitutoyo',
    line: 'Absolute',
    primary: '#244A72',
    secondary: '#C2C7CC',
    accent: '#D69A4A',
  },
  Brennenstuhl: {
    brand: 'Brennenstuhl',
    line: 'Diagnostic',
    primary: '#323538',
    secondary: '#E2B422',
    accent: '#C42828',
  },
  Gyokucho: {
    brand: 'Gyokucho',
    line: 'Razorsaw',
    primary: '#C9A875',
    secondary: '#8C9298',
    accent: '#4A3628',
  },
  Suizan: {
    brand: 'Suizan',
    line: 'Japanese Craft',
    primary: '#D4B483',
    secondary: '#8A9197',
    accent: '#232321',
  },
  Stanley: {
    brand: 'Stanley',
    line: 'Bailey / Hand',
    primary: '#1E1F21',
    secondary: '#6B3424',
    accent: '#C99B3B',
  },
  Narex: {
    brand: 'Narex',
    line: 'Bystřice',
    primary: '#7D4E32',
    secondary: '#9CA3A8',
    accent: '#C8A35F',
  },
  Bessey: {
    brand: 'Bessey',
    line: 'Clamping',
    primary: '#B82628',
    secondary: '#262729',
    accent: '#BFC4C8',
  },
  Irwin: {
    brand: 'Irwin',
    line: 'Quick-Grip',
    primary: '#1E5490',
    secondary: '#D9A826',
    accent: '#232527',
  },
  Kärcher: {
    brand: 'Kärcher',
    line: 'Home & Workshop',
    primary: '#252628',
    secondary: '#E6C200',
    accent: '#6E7276',
  },
};

function slugify(input: string): string {
  return input
    .toLowerCase()
    .replace(/ğ/g, 'g')
    .replace(/ü/g, 'u')
    .replace(/ş/g, 's')
    .replace(/ı/g, 'i')
    .replace(/ö/g, 'o')
    .replace(/ç/g, 'c')
    .replace(/ä/g, 'a')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function resolvePalette(brand: string, model: string): BrandPalette {
  if (brand === 'Bosch') {
    const isProfessional = /^(GTS|GCM|GKS|GKT|GST|GSA|GOP|GKF|GSB|GDR|GEX|GSS|GWS|GAS|GHG|GLM|GLL|GMS)\b/i.test(
      model
    );
    return isProfessional ? BRAND_PALETTES['Bosch Professional'] : BRAND_PALETTES['Bosch DIY'];
  }
  // Model-specific authentic finish overrides matching official manufacturer photos
  if (brand === 'Makita' && /2012NB/i.test(model)) {
    return {brand: 'Makita', line: 'Industrial', primary: '#E8ECEE', secondary: '#007B82', accent: '#B8C0C6'};
  }
  if (brand === 'Einhell' && /TC-VC 1930 S/i.test(model)) {
    return {brand: 'Einhell', line: 'Classic Inox', primary: '#C8CDD2', secondary: '#C41E28', accent: '#222325'};
  }
  if (brand === 'Einhell' && /TC-AV 1718 D/i.test(model)) {
    return {brand: 'Einhell', line: 'Classic Metal', primary: '#242628', secondary: '#C41E28', accent: '#8E949A'};
  }
  if (brand === 'Scheppach' && /HDA-14/i.test(model)) {
    return {brand: 'Scheppach', line: 'Air Care', primary: '#262D35', secondary: '#1E5B88', accent: '#C8CED4'};
  }
  if (brand === 'Stanley' && /0-16-130/i.test(model)) {
    return {brand: 'Stanley', line: 'Dynagrip', primary: '#222426', secondary: '#D9A726', accent: '#B8BEC4'};
  }
  return BRAND_PALETTES[brand] || BRAND_PALETTES['Bosch Professional'];
}

interface RawTypeDef {
  number: string;
  slug: string;
  name: string;
  operations: string[];
  learningLevel: LearningLevel;
  description: string;
  products: Array<{
    brand: string;
    model: string;
    summary: string;
    status?: BuildStatus;
    hasInteractive3D?: boolean;
  }>;
}

interface RawCategoryDef {
  id: string;
  number: string;
  slug: string;
  name: string;
  shortName: string;
  description: string;
  coverImage?: string;
  blueprintVariant?: 'dust' | 'assembly' | 'auxiliary';
  types: RawTypeDef[];
}

const RAW_CATEGORIES: RawCategoryDef[] = [
  {
    id: 'cat-01',
    number: '01',
    slug: 'sabit-makineler',
    name: 'Sabit Atölye Makineleri',
    shortName: 'Sabit Makineler',
    description: 'Hassas boyuna kesim, eğrisel biçimlendirme, kalınlık eşitleme ve sabit tezgâh operasyonları.',
    coverImage: '/src/assets/images/cat_stationary_machines_1797838946888.jpg',
    types: [
      {
        number: '01',
        slug: 'tezgah-testeresi',
        name: 'Tezgâh Testeresi',
        operations: ['Boyuna kesim', 'Enine kesim', 'Açılı kesim', 'Plaka boyutlandırma'],
        learningLevel: 'İleri',
        description: 'Paralel dayama ve sabit bıçak ekseni ile tekrarlanabilir düz ve eğimli ahşap kesimleri.',
        products: [
          {
            brand: 'Bosch',
            model: 'GTS 254',
            summary: '1.800 W motorlu, 545 mm paralel kesim kapasiteli ve teleskopik uzatmalı profesyonel tezgâh testeresi.',
            status: 'COMPLETE',
            hasInteractive3D: true,
          },
          {
            brand: 'Einhell',
            model: 'TE-TS 10 T',
            summary: 'Kompakt gövdeli, alüminyum tablalı ve 250 mm bıçaklı atölye tipi tezgâh testeresi.',
          },
        ],
      },
      {
        number: '02',
        slug: 'kizakli-gonye-testeresi',
        name: 'Kızaklı Gönye Testeresi',
        operations: ['Gönye kesim', 'Açılı kesim', 'Enine kesim', 'Çerçeve birleştirme'],
        learningLevel: 'Orta',
        description: 'Kızaklı çekme mekanizmasıyla geniş profillerde yüksek açılı enine ve şevli kesimler.',
        products: [
          {
            brand: 'Bosch',
            model: 'GCM 8 SJL',
            summary: '216 mm bıçaklı, yatay kızak sistemli ve entegre lazer hizalamalı profesyonel gönye testeresi.',
          },
          {
            brand: 'Einhell',
            model: 'TC-SM 2534/1 Dual',
            summary: 'Çift yöne yatabilen başlıklı ve geniş kesim kapasiteli kızaklı gönye testeresi.',
          },
        ],
      },
      {
        number: '03',
        slug: 'serit-testere',
        name: 'Şerit Testere',
        operations: ['Eğrisel kesim', 'Kütük dilimleme', 'Zıvana açma', 'İnce kesim'],
        learningLevel: 'Orta',
        description: 'Sürekli dönen dar şerit bıçak ile kavisli formlar ve kalın kereste dilimleme.',
        products: [
          {
            brand: 'Scheppach',
            model: 'HBS261',
            summary: 'İki kademeli hız ayarına ve döküm tablaya sahip kompakt atölye şerit testeresi.',
          },
          {
            brand: 'Einhell',
            model: 'TC-SB 200/1',
            summary: 'Başlangıç ve hobi atölyeleri için eğilebilir tablalı şerit testere.',
          },
        ],
      },
      {
        number: '04',
        slug: 'tezgah-tipi-kil-testere',
        name: 'Tezgâh Tipi Kıl Testere',
        operations: ['İnce oyma', 'Kavisli kesim', 'Kakma ve maket', 'İç boşaltma'],
        learningLevel: 'Başlangıç',
        description: 'İnce ahşap levhalarda dar dönüş yarıçaplı hassas desen ve iç boşaltma kesimleri.',
        products: [
          {
            brand: 'Scheppach',
            model: 'SD1600V',
            summary: 'Değişken hız kontrollü, üfleme nozullu ve LED çalışma ışıklı kıl testeresi.',
          },
          {
            brand: 'Einhell',
            model: 'TC-SS 405 E',
            summary: 'Döküm tabanlı, elektronik strok ayarlı tezgâh tipi kıl testeresi.',
          },
        ],
      },
      {
        number: '05',
        slug: 'kombine-planya-ve-kalinlik',
        name: 'Kombine Planya ve Kalınlık Makinesi',
        operations: ['Yüzey düzeltme', 'Gönyeye alma', 'Kalınlık eşitleme', 'Kereste hazırlama'],
        learningLevel: 'İleri',
        description: 'Ham kerestenin iki komşu yüzünü 90° düzleştirip tüm parçalarda eşit kalınlık elde etme.',
        products: [
          {
            brand: 'Einhell',
            model: 'TC-SP 204/2',
            summary: '204 mm planya genişliğine sahip alüminyum tablalı kombine planya ve kalınlık makinesi.',
          },
          {
            brand: 'Scheppach',
            model: 'HMS850',
            summary: 'Çift bıçaklı tambur ve entegre talaş emiş davlumbazlı kombine planya makinesi.',
          },
        ],
      },
      {
        number: '06',
        slug: 'bagimsiz-kalinlik-makinesi',
        name: 'Bağımsız Kalınlık Makinesi',
        operations: ['Kalınlık eşitleme', 'Yüzey inceltme', 'Seri kereste hazırlama'],
        learningLevel: 'Orta',
        description: 'Otomatik besleme silindirleriyle geniş panelleri hassas ve homojen kalınlığa getirme.',
        products: [
          {
            brand: 'Makita',
            model: '2012NB',
            summary: '304 mm geçiş genişliği ve sessiz çalışma karakteriyle taşınabilir endüstriyel kalınlık makinesi.',
          },
          {
            brand: 'Scheppach',
            model: 'PLM1800',
            summary: '330 mm genişlik kapasiteli, 1.500 W motorlu tezgâh üstü kalınlık makinesi.',
          },
        ],
      },
      {
        number: '07',
        slug: 'sutunlu-matkap',
        name: 'Sütunlu Matkap',
        operations: ['Dik delme', 'Derinlik kontrollü delme', 'Dübel deliği', 'Menteşe yuvası'],
        learningLevel: 'Başlangıç',
        description: 'Sabit dikey eksen boyunca tam 90° ve tekrarlanabilir derinlikte hassas delik açma.',
        products: [
          {
            brand: 'Bosch',
            model: 'PBD 40',
            summary: 'Dijital devir/derinlik ekranlı, 2 vitesli ve hızlı sıkma mengeneli tezgâh matkabı.',
          },
          {
            brand: 'Einhell',
            model: 'TC-BD 450',
            summary: '5 kademeli kayış-kasnak hız ayarına sahip klasik sütunlu matkap.',
          },
        ],
      },
      {
        number: '08',
        slug: 'tezgah-tipi-freze',
        name: 'Tezgâh Tipi Freze',
        operations: ['Kenar profilleme', 'Kanal açma', 'Lamba açma', 'Seri frezeleme'],
        learningLevel: 'İleri',
        description: 'Sabit tabladan yükselen bıçak ve ayarlı siperlikle hassas kenar profilleri ve kanallar.',
        products: [
          {
            brand: 'Scheppach',
            model: 'HF50',
            summary: 'Kompakt tezgâh tipi freze; 6, 8 ve 12 mm pens adaptörlü çok yönlü profil makinesi.',
          },
          {
            brand: 'Scheppach',
            model: 'HF60',
            summary: 'Döküm tezgâh yüzeyi ve mikro ayarlı paralel siperliğe sahip masa tipi freze.',
          },
        ],
      },
      {
        number: '09',
        slug: 'ahsap-tornasi',
        name: 'Ahşap Tornası',
        operations: ['Silindirik tornalama', 'Ayak biçimlendirme', 'Kase oyma'],
        learningLevel: 'İleri',
        description: 'Dönen iş parçası üzerinde iskarpelalarla simetrik mobilya ayakları ve dairesel formlar üretme.',
        products: [
          {
            brand: 'Einhell',
            model: 'TC-WW 1000/1',
            summary: '1.000 mm punta mesafeli ve 4 kademeli kayış hızlı klasik atölye ahşap tornası.',
          },
          {
            brand: 'Scheppach',
            model: 'DM600 Vario',
            summary: 'Kademesiz elektronik devir ayarlı, kompakt tezgâh üstü ahşap tornası.',
          },
        ],
      },
      {
        number: '10',
        slug: 'bant-ve-disk-zimpara',
        name: 'Bant ve Disk Zımpara',
        operations: ['Kenar düzeltme', 'Açılı taşlama', 'Yüzey tesviye', 'Kaba talaş alma'],
        learningLevel: 'Başlangıç',
        description: 'Yatay/dikey zımpara bandı ve gönyeli disk tablasıyla hızlı kenar tesviyesi.',
        products: [
          {
            brand: 'Scheppach',
            model: 'BTS800',
            summary: '90° yatırılabilir zımpara bantlı ve 150 mm diskli döküm gövdeli zımpara makinesi.',
          },
          {
            brand: 'Einhell',
            model: 'TC-US 380',
            summary: '380 W motorlu, eğilebilir alüminyum tablalı kombine bant ve disk zımpara.',
          },
        ],
      },
      {
        number: '11',
        slug: 'salinimli-silindir-zimpara',
        name: 'Salınımlı Silindir Zımpara',
        operations: ['İç kavis zımparalama', 'Eğrisel kenar bitirme', 'İz bırakmayan yüzey'],
        learningLevel: 'Başlangıç',
        description: 'Dönerken dikey salınım yapan zımpara silindirleriyle kavisli iç ve dış kenarlarda izsiz bitiş.',
        products: [
          {
            brand: 'Scheppach',
            model: 'OSM100',
            summary: '6 farklı silindir çapına uyumlu, döküm tablalı salınımlı silindir zımpara.',
          },
          {
            brand: 'Scheppach',
            model: 'OSM600',
            summary: 'Hem salınımlı silindir hem de bant zımpara modülü sunan ikisi bir arada tezgâh zımparası.',
          },
        ],
      },
      {
        number: '12',
        slug: 'sulu-bileme-makinesi',
        name: 'Sulu Bileme Makinesi',
        operations: ['İskarpela bileme', 'Rende bıçağı bileme', 'Soğuk taşlama', 'Kılağı alma'],
        learningLevel: 'Orta',
        description: 'Düşük devirli su banyolu bileme taşı ve deri honlama diskiyle çelik ısınmadan keskin ağız elde etme.',
        products: [
          {
            brand: 'Scheppach',
            model: 'TIGER 2000S',
            summary: '200 mm korindon taşlı, açı mastarlı ve deri honlama tekerlekli sulu bileme sistemi.',
          },
          {
            brand: 'Einhell',
            model: 'TC-WD 200/150',
            summary: 'Hem kuru kaba taşlama hem de düşük devirli sulu ince bileme diski sunan ikili makine.',
          },
        ],
      },
    ],
  },
  {
    id: 'cat-02',
    number: '02',
    slug: 'tasinabilir-kesim',
    name: 'Taşınabilir Kesim Makineleri',
    shortName: 'Taşınabilir Kesim',
    description: 'Büyük plakaları doğrudan tezgâhta boyutlandırma, raylı dalma kesimler ve serbest form kesimleri.',
    coverImage: '/src/assets/images/cat_portable_cutting_1797838948057.jpg',
    types: [
      {
        number: '13',
        slug: 'el-tipi-daire-testere',
        name: 'El Tipi Daire Testere',
        operations: ['Boyuna kesim', 'Plaka kesim', 'Açılı kesim', 'Kaba boyutlandırma'],
        learningLevel: 'Orta',
        description: 'Yüksek torklu el tipi motorla masif ahşap ve panel levhalarda hızlı doğrusal kesim.',
        products: [
          {
            brand: 'Bosch',
            model: 'GKS 190',
            summary: '1.400 W motorlu, 70 mm kesme derinliğine sahip profesyonel el tipi daire testere.',
          },
          {
            brand: 'Makita',
            model: 'HS7601',
            summary: '1.200 W gücünde, 190 mm bıçaklı ve alüminyum tabanlı kompakt daire testere.',
          },
        ],
      },
      {
        number: '14',
        slug: 'rayli-dalma-testere',
        name: 'Raylı Dalma Testere',
        operations: ['Hassas plaka kesim', 'Dalma kesim', 'Kıymıksız kesim', 'Mobilya gövde kesimi'],
        learningLevel: 'Orta',
        description: 'Kılavuz ray üzerinde kayarak yüzeyin ortasından dahi kıymıksız ve gönyeli dalma kesimler.',
        products: [
          {
            brand: 'Scheppach',
            model: 'PL55',
            summary: '55 mm kesme derinliği ve ray uyumluluğuyla atölye panel kesimlerine yönelik dalma testere.',
          },
          {
            brand: 'Bosch',
            model: 'GKT 55 GCE',
            summary: 'Sabit elektronik devir kontrollü, yüksek hassasiyetli profesyonel raylı dalma testere.',
          },
        ],
      },
      {
        number: '15',
        slug: 'dekupaj-testere',
        name: 'Dekupaj Testere',
        operations: ['Eğrisel kesim', 'İç boşaltma', 'Kavisli kesim', 'Serbest form'],
        learningLevel: 'Başlangıç',
        description: 'Pandül hareketli dikey bıçak ile kavisli hatlar, lavabo boşlukları ve organik kesimler.',
        products: [
          {
            brand: 'Bosch',
            model: 'GST 8000 E',
            summary: '710 W motorlu, 4 kademeli pandül hareketli ve SDS bıçak tutuculu dekupaj testere.',
          },
          {
            brand: 'Einhell',
            model: 'TC-JS 80/1',
            summary: '550 W motorlu, eğilebilir tabanlı giriş seviyesi dekupaj testeresi.',
          },
        ],
      },
      {
        number: '16',
        slug: 'tilki-kuyrugu-testere',
        name: 'Tilki Kuyruğu Testere',
        operations: ['Kaba kesim', 'Söküm ve budama', 'Sıfır kesim', 'Çok malzemeli kesim'],
        learningLevel: 'Başlangıç',
        description: 'İleri-geri strok yapan uzun bıçakla kaba kereste kısaltma, söküm ve dar alan kesimleri.',
        products: [
          {
            brand: 'Bosch',
            model: 'GSA 1100 E',
            summary: '1.100 W güçlü motoru ve entegre LED aydınlatmasıyla profesyonel tilki kuyruğu testere.',
          },
          {
            brand: 'Einhell',
            model: 'TE-AP 18/22 Li',
            summary: 'Power X-Change 18V akülü, kompakt ve aletsiz bıçak değişimli tilki kuyruğu testere.',
          },
        ],
      },
      {
        number: '17',
        slug: 'salinimli-cok-amacli-kesici',
        name: 'Salınımlı Çok Amaçlı Kesici',
        operations: ['Dalma kesim', 'Köşe zımparalama', 'Yüzeye sıfır kesim', 'Derz kazıma'],
        learningLevel: 'Başlangıç',
        description: 'Yüksek frekanslı mikro salınım hareketiyle dar köşelerde kesim, kazıma ve zımparalama.',
        products: [
          {
            brand: 'Bosch',
            model: 'GOP 30-28',
            summary: 'StarlockPlus uç bağlantılı, 300 W profesyonel salınımlı çok amaçlı makine.',
          },
          {
            brand: 'Einhell',
            model: 'TC-MG 250 CE',
            summary: '250 W devir ayarlı, manyetik uç tutuculu çok amaçlı salınımlı kesici.',
          },
        ],
      },
    ],
  },
  {
    id: 'cat-03',
    number: '03',
    slug: 'frezeleme-delme-birlestirme',
    name: 'Frezeleme, Delme ve Birleştirme',
    shortName: 'Freze ve Birleştirme',
    description: 'Kanal açma, kenar pahı, gizli ahşap birleştirme sistemleri ve hassas delme-vidalama.',
    coverImage: '/src/assets/images/cat_routing_drilling_1797838947108.jpg',
    types: [
      {
        number: '18',
        slug: 'dik-freze',
        name: 'Dik Freze',
        operations: ['Kanal açma', 'Dalma frezeleme', 'Şablon kopyalama', 'Kenar profilleme'],
        learningLevel: 'Orta',
        description: 'Çift sütunlu dalma mekanizması ve taret derinlik stoperiyle kontrollü frezeleme.',
        products: [
          {
            brand: 'Bosch',
            model: 'POF 1200 AE',
            summary: '1.200 W elektronik hız ayarlı, ince derinlik kademeli çok yönlü dik freze.',
          },
          {
            brand: 'Einhell',
            model: 'TC-RO 1155 E',
            summary: '1.100 W motorlu, çok kademeli derinlik durduruculu ve paralel dayamalı dik freze.',
          },
        ],
      },
      {
        number: '19',
        slug: 'kenar-frezesi',
        name: 'Kenar Frezesi',
        operations: ['Kenar pahı', 'Laminat tıraşlama', 'Tek elle profilleme', 'İnce kanal açma'],
        learningLevel: 'Başlangıç',
        description: 'Tek elle hakimiyet sağlayan kompakt gövdeyle kenar yuvarlama ve kaplama düzeltme.',
        products: [
          {
            brand: 'Bosch',
            model: 'GKF 550',
            summary: '550 W motorlu, şeffaf tabanlı ve yüksek devirli profesyonel kenar frezesi.',
          },
          {
            brand: 'Makita',
            model: 'RT0702C',
            summary: '710 W sabit devirli, değiştirilebilir taban sistemli alüminyum gövdeli kenar frezesi.',
          },
        ],
      },
      {
        number: '20',
        slug: 'biskuvi-frezesi',
        name: 'Bisküvi Frezesi',
        operations: ['Bisküvi birleştirme', 'Panel ekleme', 'Gönye birleştirme', 'Hizalı montaj'],
        learningLevel: 'Orta',
        description: 'Kayın bisküviler için yarım ay kanallar açarak sağlam ve hizalı panel birleştirmeleri.',
        products: [
          {
            brand: 'Einhell',
            model: 'TE-BJ 900',
            summary: '860 W kablolu, 3 kademeli hızlı derinlik ayarlı ve açılı siperlikli bisküvi frezesi.',
          },
          {
            brand: 'Einhell',
            model: 'TE-BJ 18 Li',
            summary: '18V akülü, kademesiz açı ve yükseklik ayarlı kablosuz bisküvi frezesi.',
          },
        ],
      },
      {
        number: '21',
        slug: 'elektrikli-el-planyasi',
        name: 'Elektrikli El Planyası',
        operations: ['Yüzey inceltme', 'Kapı kenarı alma', 'Pah kırma', 'Lamba açma'],
        learningLevel: 'Orta',
        description: 'Yüksek devirli bıçak tamburuyla hızlı talaş kaldırma, kenar düzeltme ve V-oluk pah kırma.',
        products: [
          {
            brand: 'Bosch',
            model: 'PHO 2000',
            summary: '680 W motorlu, 2 mm talaş derinliğine ve Woodrazor bıçak sistemine sahip el planyası.',
          },
          {
            brand: 'Einhell',
            model: 'TE-PL 18/82 Li',
            summary: '82 mm planya genişliğine sahip, otomatik park pabuçlu 18V akülü el planyası.',
          },
        ],
      },
      {
        number: '22',
        slug: 'akulu-matkap-ve-vidalama',
        name: 'Akülü Matkap ve Vidalama',
        operations: ['Delme', 'Vidalama', 'Havşa açma', 'Mobilya montajı'],
        learningLevel: 'Başlangıç',
        description: 'Tork kademeli mandren ve iki vitesli şanzımanla kontrollü delme ve vidalama.',
        products: [
          {
            brand: 'Bosch',
            model: 'GSB 183-LI',
            summary: '18V darbeli fonksiyonlu, 20 tork kademeli profesyonel akülü matkap/vidalama.',
          },
          {
            brand: 'Einhell',
            model: 'TC-CD 18/35 Li',
            summary: '35 Nm torklu, elektronik hız kontrollü ve LED ışıklı akülü delme/vidalama.',
          },
        ],
      },
      {
        number: '23',
        slug: 'darbeli-vidalama',
        name: 'Darbeli Vidalama',
        operations: ['Uzun vida sıkma', 'Yüksek torklu montaj', 'Karkas kurulumu'],
        learningLevel: 'Başlangıç',
        description: 'Dönel darbe mekanizmasıyla bileğe geri tepme vermeden uzun ve kalın vidaları sürme.',
        products: [
          {
            brand: 'Bosch',
            model: 'GDR 18V-160',
            summary: '160 Nm torklu, 1/4" altıgen uç tutuculu kompakt profesyonel darbeli vidalama.',
          },
          {
            brand: 'Einhell',
            model: 'TE-CI 18/1 Li',
            summary: '140 Nm tork kapasiteli, üçlü LED aydınlatmalı 18V akülü darbeli vidalama.',
          },
        ],
      },
      {
        number: '24',
        slug: 'kablolu-darbeli-matkap',
        name: 'Kablolu Darbeli Matkap',
        operations: ['Ahşap ve metal delme', 'Duvar delme', 'Sürekli delme işi'],
        learningLevel: 'Başlangıç',
        description: 'Kesintisiz şebeke gücüyle ahşap, metal ve kâgir yüzeylerde sabit performanslı delme.',
        products: [
          {
            brand: 'Bosch',
            model: 'GSB 13 RE',
            summary: '600 W kompakt gövdeli, metal anahtarsız mandrenli klasik profesyonel darbeli matkap.',
          },
          {
            brand: 'Einhell',
            model: 'TC-ID 650 E',
            summary: '650 W motorlu, metal derinlik çubuklu ve ön devir ayarlı kablolu darbeli matkap.',
          },
        ],
      },
      {
        number: '25',
        slug: 'hassas-gravur-ve-oyma',
        name: 'Hassas Gravür ve Oyma Motoru',
        operations: ['Detay oyma', 'Gravür', 'İnce zımparalama', 'Parlatma'],
        learningLevel: 'Başlangıç',
        description: 'Yüksek devirli döner uçlarla mikro ölçekte ahşap oyma, detay temizliği ve parlatma.',
        products: [
          {
            brand: 'Dremel',
            model: '3000',
            summary: '130 W motorlu, EZ Twist entegre anahtarlı çok amaçlı hassas el motoru.',
          },
          {
            brand: 'Dremel',
            model: '4250',
            summary: '175 W yüksek torklu, elektronik geri beslemeli profesyonel gravür ve oyma motoru.',
          },
        ],
      },
      {
        number: '26',
        slug: 'gizli-vida-deligi-aparati',
        name: 'Gizli Vida Deliği Açma Aparatı',
        operations: ['Gizli vida birleştirme', 'Çerçeve montajı', 'Karkas birleştirme'],
        learningLevel: 'Başlangıç',
        description: '15° kılavuz açılı kademeli matkap burçlarıyla görünmeyen hızlı ahşap bağlantılar.',
        products: [
          {
            brand: 'Kreg',
            model: 'KPHJ320',
            summary: '13–38 mm malzeme kalınlıklarına uyarlanabilir modüler cep deliği kılavuz aparatı.',
          },
          {
            brand: 'Wolfcraft',
            model: 'Undercover Jig 4642000',
            summary: 'Dahili kalınlık ölçerli, kademeli matkap ve kılavuz setli gizli vida aparatı.',
          },
        ],
      },
      {
        number: '27',
        slug: 'ahsap-dubel-baglanti-aparati',
        name: 'Ahşap Dübel Bağlantı Aparatı',
        operations: ['Dübel birleştirme', 'Merkezleme', 'Kenar ekleme', 'T-birleştirme'],
        learningLevel: 'Başlangıç',
        description: 'Kendinden merkezlemeli çelik burçlarla 6, 8 ve 10 mm ahşap dübeller için tam eksenli delikler.',
        products: [
          {
            brand: 'Milescraft',
            model: 'JointMate 1319',
            summary: 'Kendinden merkezlemeli blok yapısıyla kenar, köşe ve yüzey dübel delme aparatı.',
          },
          {
            brand: 'Wolfcraft',
            model: '3750000',
            summary: '6, 8 ve 10 mm çelik kılavuzlu evrensel ahşap dübel bağlantı aparatı.',
          },
        ],
      },
    ],
  },
  {
    id: 'cat-04',
    number: '04',
    slug: 'zimparalama-ve-yuzey',
    name: 'Zımparalama ve Yüzey Hazırlama',
    shortName: 'Zımparalama',
    description: 'Boya ve yağ öncesi kusursuz yüzey hazırlığı, hızlı talaş alma ve dar köşe bitirme.',
    coverImage: '/src/assets/images/cat_sanding_surface_1797838949004.jpg',
    types: [
      {
        number: '28',
        slug: 'eksantrik-zimpara',
        name: 'Eksantrik Zımpara',
        operations: ['İnce yüzey bitirme', 'Dairesel izsiz zımpara', 'Cila öncesi hazırlık'],
        learningLevel: 'Başlangıç',
        description: 'Dönme ve yörünge hareketini birleştirerek lif yönünden bağımsız pürüzsüz yüzey elde etme.',
        products: [
          {
            brand: 'Bosch',
            model: 'GEX 125-1 AE',
            summary: '125 mm tabanlı, 250 W hız ayarlı ve mikro filtre kutulu profesyonel eksantrik zımpara.',
          },
          {
            brand: 'Einhell',
            model: 'TE-RS 40 E',
            summary: '400 W güçlü motoru ve ek ön tutamağıyla geniş yüzeylere uygun eksantrik zımpara.',
          },
        ],
      },
      {
        number: '29',
        slug: 'titresimli-zimpara',
        name: 'Titreşimli Zımpara',
        operations: ['Düz panel zımpara', 'Köşeye yakın zımpara', 'Ara kat zımparası'],
        learningLevel: 'Başlangıç',
        description: 'Dikdörtgen zımpara tabanıyla geniş düz panellerde ve iç köşelere yakın hatlarda dengeli zımpara.',
        products: [
          {
            brand: 'Bosch',
            model: 'GSS 23 AE',
            summary: 'Easy-Fit kağıt gergi sistemli ve düşük titreşimli profesyonel titreşimli zımpara.',
          },
          {
            brand: 'Einhell',
            model: 'TE-OS 2520 E',
            summary: '250 W alüminyum tabanlı, cırt ve mandallı kağıt tutuculu titreşimli zımpara.',
          },
        ],
      },
      {
        number: '30',
        slug: 'bant-zimpara',
        name: 'Bant Zımpara',
        operations: ['Hızlı talaş alma', 'Eski boya sökme', 'Masa tablası düzeltme'],
        learningLevel: 'Orta',
        description: 'Sürekli dönen aşındırıcı bantla geniş masif yüzeylerde yüksek verimli düzleştirme.',
        products: [
          {
            brand: 'Bosch',
            model: 'PBS 75 A',
            summary: '710 W motorlu, otomatik bant merkezleme sistemli güçlü el tipi bant zımpara.',
          },
          {
            brand: 'Einhell',
            model: 'TE-BS 8540 E',
            summary: '850 W hız kontrollü, yukarı kaldırılabilir ön kapaklı bant zımpara.',
          },
        ],
      },
      {
        number: '31',
        slug: 'delta-zimpara',
        name: 'Delta Zımpara',
        operations: ['Köşe zımparalama', 'Pencere çerçevesi', 'Dar kenar bitirme'],
        learningLevel: 'Başlangıç',
        description: 'Üçgen uçlu taban geometrisiyle dar açılar, panjurlar ve profil köşelerinde hassas temizlik.',
        products: [
          {
            brand: 'Bosch',
            model: 'PSM 200 AES',
            summary: '200 W motorlu, değiştirilebilir üçgen ve dikdörtgen zımpara tabanlı çoklu zımpara.',
          },
          {
            brand: 'Einhell',
            model: 'TE-OS 1320',
            summary: 'Avuç içi ergonomisine sahip, 130 W kompakt delta çoklu zımpara.',
          },
        ],
      },
      {
        number: '32',
        slug: 'avuc-taslama',
        name: 'Avuç Taşlama',
        operations: ['Metal kesim', 'Kaynak temizleme', 'Bıçak şekillendirme', 'Ahşap oyma diski'],
        learningLevel: 'İleri',
        description: 'Yüksek devirli disk ekseniyle atölye metal aksamları, menteşe ve bağlantı elemanlarını kesme/taşlama.',
        products: [
          {
            brand: 'Bosch',
            model: 'GWS 750',
            summary: '750 W ince kavrama gövdeli, 115/125 mm disk uyumlu profesyonel avuç taşlama.',
          },
          {
            brand: 'Einhell',
            model: 'TC-AG 125',
            summary: '850 W motorlu, 125 mm disk muhafazalı ve mil kilitli avuç taşlama.',
          },
        ],
      },
    ],
  },
  {
    id: 'cat-05',
    number: '05',
    slug: 'atolye-altyapisi',
    name: 'Talaş Emişi ve Atölye Altyapısı',
    shortName: 'Atölye Altyapısı',
    description: 'Sağlıklı solunum havası, makine talaş tahliyesi ve pnömatik basınçlı hava altyapısı.',
    coverImage: '/src/assets/images/cat_dust_air_systems_1797858353864.jpg',
    blueprintVariant: 'dust',
    types: [
      {
        number: '33',
        slug: 'merkezi-talas-emis',
        name: 'Merkezi Talaş Emiş Sistemi',
        operations: ['Yüksek hacimli talaş emişi', 'Planya talaşı toplama', 'Sabit makine bağlantısı'],
        learningLevel: 'Başlangıç',
        description: 'Geniş çaplı hortumla sabit makinelerden çıkan iri talaşı yüksek hava debisiyle toplama.',
        products: [
          {
            brand: 'Scheppach',
            model: 'DC500',
            summary: '1.150 m³/saat hava debisi ve 75 litrelik toplama torbalı mobil talaş emiş ünitesi.',
          },
          {
            brand: 'Einhell',
            model: 'TE-VE 550/2 A',
            summary: 'Otomatik başlangıç prizli, 550 W endüksiyon motorlu atölye talaş emiş sistemi.',
          },
        ],
      },
      {
        number: '34',
        slug: 'islak-kuru-supurge',
        name: 'Islak Kuru Atölye Süpürgesi',
        operations: ['İnce toz emişi', 'El aleti senkron emiş', 'Zemin temizliği'],
        learningLevel: 'Başlangıç',
        description: 'Yüksek vakum basıncıyla zımpara ve el aletlerinin ince tozunu kaynağında yakalama.',
        products: [
          {
            brand: 'Bosch',
            model: 'GAS 12-25 PL',
            summary: 'L sınıfı filtreli, yarı otomatik filtre temizlemeli ve prizli profesyonel süpürge.',
          },
          {
            brand: 'Einhell',
            model: 'TC-VC 1930 S',
            summary: '30 litrelik paslanmaz çelik tanklı, üfleme fonksiyonlu ıslak-kuru atölye süpürgesi.',
          },
        ],
      },
      {
        number: '35',
        slug: 'ortam-hava-filtreleme',
        name: 'Ortam Hava Filtreleme Sistemi',
        operations: ['Asılı ince toz tutma', 'Atölye havası temizleme', 'Zamanlı filtrasyon'],
        learningLevel: 'Başlangıç',
        description: 'Tavana asılarak saatlerce havada asılı kalan mikron boyutlu ahşap tozlarını sirküle edip tutma.',
        products: [
          {
            brand: 'Scheppach',
            model: 'HDA-14',
            summary: 'Uzaktan kumandalı, 3 kademeli ve 1 mikrona kadar filtrasyonlu ortam hava temizleyici.',
          },
          {
            brand: 'Record Power',
            model: 'AC400',
            summary: 'İki aşamalı filtre ve zamanlayıcı sunan tavan tipi atölye hava filtreleme ünitesi.',
          },
        ],
      },
      {
        number: '36',
        slug: 'hava-kompresoru',
        name: 'Hava Kompresörü',
        operations: ['Pnömatik alet besleme', 'Toz üfleme', 'Boya püskürtme'],
        learningLevel: 'Orta',
        description: 'Basınçlı hava depolayarak çivi tabancaları, boya tabancaları ve temizlik uçlarını besleme.',
        products: [
          {
            brand: 'Einhell',
            model: 'TC-AC 190/24/8',
            summary: '24 litre kazanlı, 8 bar regülatörlü ve çift manometreli yağlı atölye kompresörü.',
          },
          {
            brand: 'Einhell',
            model: 'TC-AC 270/50/10',
            summary: '50 litre büyük tank hacmi ve 10 bar maksimum basınçlı ağır hizmet kompresörü.',
          },
        ],
      },
    ],
  },
  {
    id: 'cat-06',
    number: '06',
    slug: 'montaj-ve-yuzey-bitirme',
    name: 'Montaj ve Yüzey Bitirme',
    shortName: 'Montaj ve Bitirme',
    description: 'Hızlı çivileme, zımbalama, boya-vernik püskürtme ve termal yüzey uygulamaları.',
    coverImage: '/src/assets/images/cat_fastening_finishing_1797858353039.jpg',
    blueprintVariant: 'assembly',
    types: [
      {
        number: '37',
        slug: 'havali-civi-tabancasi',
        name: 'Havalı Çivi Tabancası',
        operations: ['Çıta çakma', 'Arkalık montajı', 'Kalıp sabitleme'],
        learningLevel: 'Orta',
        description: 'Kompresör havasıyla seri, iz bırakmayan ince başlıklı çivi çakma.',
        products: [
          {
            brand: 'Makita',
            model: 'AF506',
            summary: '15–50 mm 18Ga çivilere uyumlu, ince burunlu ve derinlik ayarlı pnömatik çivi tabancası.',
          },
          {
            brand: 'Einhell',
            model: 'TC-PN 50',
            summary: 'Hem çivi hem zımba atabilen, emniyet burunlu pnömatik sabitleme tabancası.',
          },
        ],
      },
      {
        number: '38',
        slug: 'akulu-civi-tabancasi',
        name: 'Akülü Çivi Tabancası',
        operations: ['Hortumsuz montaj', 'Süpürgelik çakma', 'Çerçeve sabitleme'],
        learningLevel: 'Orta',
        description: 'Kompresör ve hortum gerektirmeden basınçlı hava yayıyla kablosuz ince çivi çakma.',
        products: [
          {
            brand: 'Einhell',
            model: 'FIXETTO 18/50 N',
            summary: 'PressAir teknolojili, 50 mm çivi kapasiteli ve aletsiz derinlik ayarlı 18V çivi tabancası.',
          },
          {
            brand: 'Ryobi',
            model: 'R18N18G-0',
            summary: 'AirStrike 18V teknolojili, kuru atış engelleme mekanizmalı 18Ga akülü çivi tabancası.',
          },
        ],
      },
      {
        number: '39',
        slug: 'elektrikli-zimba-tabancasi',
        name: 'Elektrikli Zımba Tabancası',
        operations: ['Döşeme sabitleme', 'İnce kontrplak tutturma', 'Kumaş ve arkalık germe'],
        learningLevel: 'Başlangıç',
        description: 'Darbe gücü ayarlı elektrikli zımba ile kumaş, deri ve ince ahşap levha sabitleme.',
        products: [
          {
            brand: 'Bosch',
            model: 'PTK 14 EDT',
            summary: 'DuoTac çift zımba fonksiyonlu ve elektronik darbe ayarlı elektrikli zımba tabancası.',
          },
          {
            brand: 'Einhell',
            model: 'TC-EN 20 E',
            summary: 'Güvenlik burun anahtarlı, 14 mm zımba ve çivi uyumlu elektronik zımba tabancası.',
          },
        ],
      },
      {
        number: '40',
        slug: 'boya-ve-vernik-puskurtme',
        name: 'Boya ve Vernik Püskürtme',
        operations: ['Vernik uygulama', 'Lake boya', 'Ahşap koruyucu püskürtme'],
        learningLevel: 'Orta',
        description: 'HVLP düşük basınçlı hava türbiniyle fırça izi bırakmadan homojen son kat kaplama.',
        products: [
          {
            brand: 'Bosch',
            model: 'PFS 3000-2',
            summary: 'ALLPaint nozul sistemli, 650 W motorlu ahşap ve duvar boyası püskürtme ünitesi.',
          },
          {
            brand: 'Einhell',
            model: 'TC-SY 500 P',
            summary: '500 W el tipi, dikey-yatay-dairesel püskürtme ayarlı boya ve vernik tabancası.',
          },
        ],
      },
      {
        number: '41',
        slug: 'sicak-hava-tabancasi',
        name: 'Sıcak Hava Tabancası',
        operations: ['Boya sökme', 'Kenar bandı yapıştırma', 'Tutkal yumuşatma', 'Makaron daraltma'],
        learningLevel: 'Başlangıç',
        description: 'Kontrollü yüksek sıcaklıkta hava akışıyla eski kaplamaları kazıma ve termoplastik şekillendirme.',
        products: [
          {
            brand: 'Bosch',
            model: 'GHG 180',
            summary: '1.800 W, üç kademeli sıcaklık ve hava akışı sunan termal korumalı sıcak hava tabancası.',
          },
          {
            brand: 'Einhell',
            model: 'TC-HA 2000/1',
            summary: '2.000 W gücünde, 2 sıcaklık kademeli ve dik durma tabanlı sıcak hava tabancası.',
          },
        ],
      },
      {
        number: '42',
        slug: 'sicak-tutkal-tabancasi',
        name: 'Sıcak Tutkal Tabancası',
        operations: ['Geçici sabitleme', 'Şablon tutturma', 'Hızlı model montajı'],
        learningLevel: 'Başlangıç',
        description: 'Erimiş termoplastik tutkal ile saniyeler içinde geçici jig sabitleme ve dekoratif montaj.',
        products: [
          {
            brand: 'Bosch',
            model: 'GluePen',
            summary: '15 saniyede ısınan, damlatmaz uçlu ve şarjlı kalem tipi sıcak tutkal tabancası.',
          },
          {
            brand: 'Einhell',
            model: 'TE-CG 18 Li',
            summary: '18V akülü, 120 saniyede çalışma sıcaklığına ulaşan ve LED göstergeli tutkal tabancası.',
          },
        ],
      },
    ],
  },
  {
    id: 'cat-07',
    number: '07',
    slug: 'dijital-olcum-ve-kontrol',
    name: 'Dijital Ölçüm ve Kontrol',
    shortName: 'Ölçüm ve Kontrol',
    description: 'Yüzde bir milimetre hassasiyet, kereste nem analizi, lazer hizalama ve güvenli duvar tarama.',
    coverImage: '/src/assets/images/cat_measuring_lasers_1797858353225.jpg',
    types: [
      {
        number: '43',
        slug: 'dijital-kumpas',
        name: 'Dijital Kumpas',
        operations: ['Dış çap ölçümü', 'İç çap ölçümü', 'Derinlik ölçümü', 'Zıvana tolerans kontrolü'],
        learningLevel: 'Başlangıç',
        description: '0,01 mm çözünürlükte dış, iç, kademe ve derinlik ölçümü yapan paslanmaz çelik kumpas.',
        products: [
          {
            brand: 'Dasqua',
            model: '2000-2005',
            summary: '0–150 mm ölçüm aralıklı, sertleştirilmiş paslanmaz çelik gövdeli dijital kumpas.',
          },
          {
            brand: 'Mitutoyo',
            model: '500-196-30',
            summary: 'ABSOLUTE elektromanyetik indüksiyon sensörlü referans sınıfı 150 mm dijital kumpas.',
          },
        ],
      },
      {
        number: '44',
        slug: 'ahsap-nem-olcer',
        name: 'Ahşap Nem Ölçer',
        operations: ['Kereste nem kontrolü', 'Çalışma öncesi kuruluk testi', 'Ağaç türü kalibrasyonu'],
        learningLevel: 'Başlangıç',
        description: 'İletken problarla ağaç türlerine göre kerestenin iç nem oranını belirleyip çarpılmayı önleme.',
        products: [
          {
            brand: 'Bosch',
            model: 'UniversalHumid',
            summary: 'İki ağaç grubu profili ve trafik ışığı LED göstergesiyle pratik ahşap nem ölçer.',
          },
          {
            brand: 'Brennenstuhl',
            model: 'MD',
            summary: 'Ahşap ve yapı malzemeleri için %5–%50 aralığında ölçüm yapan dijital nem ölçer.',
          },
        ],
      },
      {
        number: '45',
        slug: 'lazer-metre',
        name: 'Lazer Metre',
        operations: ['Mesafe ölçümü', 'Alan hesaplama', 'Hacim hesaplama', 'Mekân rölövesi'],
        learningLevel: 'Başlangıç',
        description: 'Lazer ışınıyla tek tuşta uzun mesafe, alan ve hacim ölçümleri alma.',
        products: [
          {
            brand: 'Bosch',
            model: 'Zamo',
            summary: '20 m menzilli, şerit ve tekerlek adaptörleriyle genişletilebilen minimalist lazer metre.',
          },
          {
            brand: 'Bosch',
            model: 'GLM 40',
            summary: '40 m menzilli, IP54 korumalı, Pisagor ve hafıza fonksiyonlu profesyonel lazer metre.',
          },
        ],
      },
      {
        number: '46',
        slug: 'capraz-cizgi-lazer',
        name: 'Çapraz Çizgi Lazer',
        operations: ['Yatay hizalama', 'Dikey terazi', 'Dolap asma', 'Raf yerleşimi'],
        learningLevel: 'Başlangıç',
        description: 'Otomatik pandül teraziyle yatay ve dikey yeşil lazer referans çizgileri yansıtma.',
        products: [
          {
            brand: 'Bosch',
            model: 'GLL 2-15 G',
            summary: 'Yüksek görünürlüklü yeşil lazer diyotlu, sarkaç kilitli profesyonel çapraz çizgi lazeri.',
          },
          {
            brand: 'Einhell',
            model: 'TC-LL 2 G',
            summary: 'Kendinden terazili, eğimli projeksiyon modlu yeşil çapraz çizgi lazeri.',
          },
        ],
      },
      {
        number: '47',
        slug: 'duvar-ve-profil-dedektoru',
        name: 'Duvar ve Profil Dedektörü',
        operations: ['Kablo tespiti', 'Metal boru tarama', 'Ahşap karkas bulma', 'Güvenli delme'],
        learningLevel: 'Başlangıç',
        description: 'Duvar delmeden önce gerilimli elektrik kablolarını, metal boruları ve ahşap dikmeleri saptama.',
        products: [
          {
            brand: 'Bosch',
            model: 'Truvo',
            summary: 'Tek tuşlu otomatik kalibrasyonla demir, demir dışı metal ve canlı kablo algılayan dedektör.',
          },
          {
            brand: 'Bosch',
            model: 'GMS 120-27',
            summary: 'Ahşap karkas, manyetik/manyetik olmayan metal ve canlı hatları ayırt eden profesyonel dedektör.',
          },
        ],
      },
    ],
  },
  {
    id: 'cat-08',
    number: '08',
    slug: 'geleneksel-el-aletleri',
    name: 'Geleneksel El Aletleri',
    shortName: 'Geleneksel El Aletleri',
    description: 'Elektriksiz, sessiz ve doğrudan el hissiyatına dayanan zamansız marangozluk araçları.',
    coverImage: '/src/assets/images/cat_hand_tools_measure_1797838950212.jpg',
    types: [
      {
        number: '48',
        slug: 'japon-ryoba-testeresi',
        name: 'Japon Ryoba Testeresi',
        operations: ['Çekerek kesim', 'Boyuna ve enine kesim', 'Zıvana kesimi', 'Hassas el kesimi'],
        learningLevel: 'Başlangıç',
        description: 'Çift kenarlı (lif yönü ve enine dişli) ince çelik bıçakla çekme hareketinde dar kerfli kesim.',
        products: [
          {
            brand: 'Gyokucho',
            model: '610',
            summary: '240 mm değiştirilebilir impuls sertleştirilmiş bıçaklı, rattan sargılı Japon Ryoba testeresi.',
          },
          {
            brand: 'Suizan',
            model: 'SR-001 Ryoba',
            summary: '240 mm (SR-001) ultra ince Japon çeliği bıçaklı, geleneksel hasır sargılı ahşap saplı çift taraflı Ryoba testeresi.',
          },
        ],
      },
      {
        number: '49',
        slug: 'manuel-rende',
        name: 'Manuel Rende',
        operations: ['Yüzey perdahlama', 'Kenar gönyeleme', 'Alın ahşabı düzeltme', 'Pah kırma'],
        learningLevel: 'Orta',
        description: 'Döküm taban ve ince ayarlı çelik tığ ile zımparaya gerek bırakmayan ipeksi ahşap yüzey.',
        products: [
          {
            brand: 'Stanley',
            model: 'Bailey No. 4 1-12-004',
            summary: '50 mm tığ genişlikli, döküm gövdeli ve pirinç derinlik ayarlı klasik perdah rendesi.',
          },
          {
            brand: 'Stanley',
            model: '220 1-12-220',
            summary: 'Tek elle alın ahşabı ve pah işlemek için tasarlanmış kompakt blok rende.',
          },
        ],
      },
      {
        number: '50',
        slug: 'iskarpela-seti',
        name: 'İskarpela Seti',
        operations: ['Zıvana temizleme', 'Kırlangıç kuyruğu', 'Menteşe yuvası açma', 'Ahşap yontma'],
        learningLevel: 'Orta',
        description: 'Pahlı Cr-Mn çelik ağızlarıyla ek yerlerini hassas biçimde kesme ve oturtma.',
        products: [
          {
            brand: 'Narex',
            model: '863010',
            summary: '4 parçalı, gürgen saplı ve 59 HRc Cr-Mn çelikten üretilmiş Çek yapımı pahlı iskarpela seti.',
          },
          {
            brand: 'Stanley',
            model: '0-16-130',
            summary: 'Dynagrip ergonomik saplı ve çelik vurma başlıklı 5 parçalı atölye iskarpela seti.',
          },
        ],
      },
      {
        number: '51',
        slug: 'iskence-ve-sikistirma',
        name: 'İşkence ve Sıkıştırma',
        operations: ['Tutkallama', 'Panel birleştirme', 'İş parçası sabitleme', 'Karkas gönyeleme'],
        learningLevel: 'Başlangıç',
        description: 'Yüksek ve paralel sıkıştırma kuvvetiyle parçaları tutkal kururken tam gönyede sabit tutma.',
        products: [
          {
            brand: 'Bessey',
            model: 'K Body REVO',
            summary: 'Geniş 90° paralel çeneli, 8.000 N sıkıştırma kuvvetli profesyonel gövde işkencesi.',
          },
          {
            brand: 'Irwin',
            model: 'Quick-Grip',
            summary: 'Tek elle hızlı tetik sıkıştırmalı ve ayırıcıya dönüşebilen evrensel çubuk işkence.',
          },
        ],
      },
    ],
  },
  {
    id: 'cat-09',
    number: '09',
    slug: 'yardimci-atolye-makineleri',
    name: 'Yardımcı Atölye Makineleri',
    shortName: 'Yardımcı Makineler',
    description: 'Kütük hazırlama, dış mekân atölye bakımı ve soba/ocak kül temizliği sistemleri.',
    coverImage: '/src/assets/images/cat_auxiliary_equipment_1797858354068.jpg',
    blueprintVariant: 'auxiliary',
    types: [
      {
        number: '52',
        slug: 'elektrikli-zincir-testere',
        name: 'Elektrikli Zincir Testere',
        operations: ['Kütük kısaltma', 'Kalın kalas kesimi', 'Ham ağaç hazırlama'],
        learningLevel: 'İleri',
        description: 'Geri tepme frenli ve otomatik zincir yağlamalı elektrikli kütük ve kalas kesim testeresi.',
        products: [
          {
            brand: 'Bosch',
            model: 'UniversalChain 35',
            summary: '1.800 W motorlu, 35 cm palalı ve aletsiz SDS zincir gergili elektrikli zincir testere.',
          },
          {
            brand: 'Einhell',
            model: 'GC-EC 2040',
            summary: '2.000 W gücünde, 40 cm Oregon pala ve zincirli geri tepme korumalı zincir testere.',
          },
        ],
      },
      {
        number: '53',
        slug: 'basincli-yikama-makinesi',
        name: 'Basınçlı Yıkama Makinesi',
        operations: ['Dış yüzey temizliği', 'Ahşap deck yıkama', 'Atölye zemin bakımı'],
        learningLevel: 'Başlangıç',
        description: 'Yüksek basınçlı su jeti ve 3’ü 1 arada nozul ile atölye dışı ve ahşap teras temizliği.',
        products: [
          {
            brand: 'Bosch',
            model: 'UniversalAquatak 135',
            summary: '135 bar basınçlı, 1.900 W motorlu ve 3’ü 1 arada nozullu kompakt basınçlı yıkama.',
          },
          {
            brand: 'Einhell',
            model: 'TC-HP 130',
            summary: '130 bar maksimum basınçlı, hızlı bağlantı sistemli taşınabilir basınçlı yıkama makinesi.',
          },
        ],
      },
      {
        number: '54',
        slug: 'kul-supurgesi',
        name: 'Kül Süpürgesi',
        operations: ['Soğuk kül emişi', 'Atölye sobası temizliği', 'İnce partikül vakumlama'],
        learningLevel: 'Başlangıç',
        description: 'Aleve dayanıklı metal hazne ve özel yassı pileli filtreyle atölye sobasındaki soğuk külü güvenle emme.',
        products: [
          {
            brand: 'Kärcher',
            model: 'AD 4 Premium',
            summary: '17 litre metal hazneli, ReBoost filtre temizleme tuşlu sertifikalı kül ve kuru süpürge.',
          },
          {
            brand: 'Einhell',
            model: 'TC-AV 1718 D',
            summary: '18 litre metal toplama tanklı, 1.200 W motorlu ve pileli filtreli kül süpürgesi.',
          },
        ],
      },
    ],
  },
];

export const CATALOG_CATEGORIES: CategoryEntry[] = RAW_CATEGORIES.map((cat) => ({
  id: cat.id,
  number: cat.number,
  slug: cat.slug,
  name: cat.name,
  shortName: cat.shortName,
  description: cat.description,
  coverImage: cat.coverImage,
  blueprintVariant: cat.blueprintVariant,
  types: cat.types.map((t) => ({
    number: t.number,
    slug: t.slug,
    name: t.name,
    categoryId: cat.id,
    categorySlug: cat.slug,
    operations: t.operations,
    learningLevel: t.learningLevel,
    description: t.description,
    products: t.products.map((p) => {
      const fullName = `${p.brand} ${p.model}`;
      const productSlug = slugify(fullName);
      const palette = resolvePalette(p.brand, p.model);
      return {
        id: productSlug,
        slug: productSlug,
        brand: p.brand,
        brandLine: palette.line,
        model: p.model,
        fullName,
        categoryId: cat.id,
        categorySlug: cat.slug,
        categoryName: cat.name,
        typeNumber: t.number,
        typeSlug: t.slug,
        typeName: t.name,
        operations: t.operations,
        learningLevel: t.learningLevel,
        status: p.status ?? 'GAMIFIED',
        hasInteractive3D: true,
        relativeHtmlPath: `kilavuzlar/${cat.slug}/${t.slug}/${productSlug}.html`,
        palette,
        summary: p.summary,
      };
    }),
  })),
}));

export const ALL_TYPES: DeviceTypeEntry[] = CATALOG_CATEGORIES.flatMap((c) => c.types);
export const ALL_PRODUCTS: ProductEntry[] = ALL_TYPES.flatMap((t) => t.products);
export const ALL_BRANDS: string[] = Array.from(new Set(ALL_PRODUCTS.map((p) => p.brand))).sort();
export const ALL_OPERATIONS: string[] = Array.from(
  new Set(ALL_TYPES.flatMap((t) => t.operations))
).sort((a, b) => a.localeCompare(b, 'tr'));

export function getProductBySlug(slug: string): ProductEntry | undefined {
  return ALL_PRODUCTS.find((p) => p.slug === slug);
}

export function getCategoryBySlug(slug: string): CategoryEntry | undefined {
  return CATALOG_CATEGORIES.find((c) => c.slug === slug);
}

export function getTypeBySlug(slug: string): DeviceTypeEntry | undefined {
  return ALL_TYPES.find((t) => t.slug === slug);
}

export const STATUS_LABELS_TR: Record<BuildStatus, string> = {
  NOT_STARTED: 'Başlanmadı',
  CATALOG_READY: 'Katalog Hazır · 3B Sırada',
  RESEARCHING: 'Teknik Araştırma',
  REFERENCES_READY: 'Referanslar Hazır',
  MODELING: '3B Modelleme',
  INTERACTIVE: 'Etkileşimli',
  GAMIFIED: 'Özgün 3B Model · .GLB Destekli',
  TESTING: 'Test Aşamasında',
  REVIEW_REQUIRED: 'Teknik Doğrulama Bekleniyor',
  VERIFIED: 'Doğrulandı',
  COMPLETE: 'Referans 3B · .GLB Destekli',
};
