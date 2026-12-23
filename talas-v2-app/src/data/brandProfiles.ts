export type BrandProfileId =
  | 'genel'
  | 'bosch-pro'
  | 'einhell-pxc'
  | 'yapi-market'
  | 'iskandinav-masif';

export type BrandPillar = 'genel' | 'ekipman' | 'market' | 'stil';

export interface BrandProfile {
  id: BrandProfileId;
  pillar: BrandPillar;
  pillarLabel: string;
  name: string;
  shortName: string;
  subtitle: string;
  standardThicknessMm: number;
  sheetW: number;
  sheetH: number;
  kerfMm: number;
  joineryStandard: string;
  finishStandard: string;
  approvedToolSlugs: string[];
  approvedToolNames: string[];
  verifiedManualFacts: string[];
  toneRule: string;
  compatibilityTag: string;
}

const BRAND_STORAGE_KEY = 'talas.brand_profile.v1';
export const BRAND_UPDATED_EVENT = 'talas:brand-updated';

export const BRAND_PROFILES: BrandProfile[] = [
  {
    id: 'genel',
    pillar: 'genel',
    pillarLabel: 'Bağımsız',
    name: 'Standart Atölye',
    shortName: 'Standart',
    subtitle: 'Marka bağımsız genel marangozluk standartları',
    standardThicknessMm: 18,
    sheetW: 2440,
    sheetH: 1220,
    kerfMm: 3,
    joineryStandard: 'Ø8×40 mm ahşap kavela ve PVA D3 tutkal (+2 mm tutkal payı)',
    finishStandard: '120 → 180 → 240 kum zımpara ve 2 kat su bazlı mat vernik',
    approvedToolSlugs: ['bosch-gts-254', 'bosch-gsb-183-li', 'bosch-gex-125-1-ae'],
    approvedToolNames: ['Tezgah Testeresi', 'Akülü Matkap', 'Eksantrik Zımpara', 'Paralel İşkence'],
    verifiedManualFacts: [
      'Standart testere izi (kerf) 3 mm alınır ve kesim çizgisinin artık tarafına bırakılır.',
      'Ø8×40 mm kavela deliğinde 2 mm tutkal boşluğu bırakılır.',
      'Çerçeve gönyesi iki çapraz köşegen ölçülerek (|AC - BD| = 0 mm) doğrulanır.',
    ],
    toneRule: 'Net, pratik ve doğrudan uygulanabilir marangozluk dili kullan.',
    compatibilityTag: 'Bağımsız Atölye Standardı',
  },
  {
    id: 'bosch-pro',
    pillar: 'ekipman',
    pillarLabel: 'Ekipman Markası',
    name: 'Bosch Profesyonel Ekosistemi',
    shortName: 'Bosch Pro',
    subtitle: 'GTS 254, GCM 8 SJL, POF 1200 AE ve Click & Clean uyumlu üretim',
    standardThicknessMm: 18,
    sheetW: 2440,
    sheetH: 1220,
    kerfMm: 3,
    joineryStandard: 'Hassas Ø8×40 mm kavela veya POF 1200 AE kanal/lamba birleşimi',
    finishStandard: 'GEX 125-1 AE ile 120 → 180 → 240 kum zımpara ve PFS 3000-2 ince püskürtme',
    approvedToolSlugs: ['bosch-gts-254', 'bosch-gcm-8-sjl', 'bosch-pof-1200-ae', 'bosch-gsb-183-li', 'bosch-gex-125-1-ae'],
    approvedToolNames: ['Bosch GTS 254 Tezgah Testeresi', 'Bosch GCM 8 SJL Gönye Testere', 'Bosch POF 1200 AE Dik Freze', 'Bosch GSB 183-LI Matkap', 'Bosch GEX 125-1 AE Zımpara'],
    verifiedManualFacts: [
      'Bosch GTS 254 maksimum 80 mm (90°) ve 55 mm (45°) kesim derinliğine, 545 mm paralel kesim kapasitesine ve 254 mm bıçağa sahiptir.',
      'GTS 254 kesimlerinde yarma kaması ve üst bıçak koruyucusu daima takılı kalır; 120 mm altındaki dar parçalarda itme çubuğu zorunludur.',
      'Bosch Click & Clean toz emiş bağlantısı 35 mm çıkışla doğrudan GAS 12-25 PL süpürgeye takılır.',
      'Bosch GCM 8 SJL kızaklı gönye testerede açılı kesim öncesi lazer hattı kontrol edilir ve bıçak tam durmadan başlık kaldırılmaz.',
    ],
    toneRule: 'Bosch Profesyonel teknik kılavuz standardında konuş; önerdiğin işlemleri GTS 254, GCM 8 SJL, POF 1200 AE, GSB 183-LI veya GEX 125-1 AE ile eşleştir.',
    compatibilityTag: 'Bosch Pro Ekipman Uyumu',
  },
  {
    id: 'einhell-pxc',
    pillar: 'ekipman',
    pillarLabel: 'Ekipman Markası',
    name: 'Einhell Power X-Change',
    shortName: 'Einhell PXC',
    subtitle: 'Tek 18V akü platformu ve hobi atölye makineleri uyumu',
    standardThicknessMm: 18,
    sheetW: 2440,
    sheetH: 1220,
    kerfMm: 3,
    joineryStandard: 'Einhell TE-BJ 900 bisküvi birleşimi (No. 20) veya kavela + Fixetto yardımcı çivi',
    finishStandard: 'TC-SP 204/2 yüzey düzleme, 180–240 kum zımpara ve su bazlı vernik',
    approvedToolSlugs: ['einhell-tc-sp-204-2', 'einhell-te-bj-900', 'einhell-fixetto-18-50-n'],
    approvedToolNames: ['Einhell TC-SP 204/2 Planya-Kalınlık', 'Einhell TE-BJ 900 Bisküvi Freze', 'Einhell Fixetto 18/50 N Çivi Tabancası', 'Power X-Change 18V Akülü Matkap'],
    verifiedManualFacts: [
      'Einhell TC-SP 204/2 kombine planya 204 mm genişlikte çalışır; her geçişte en fazla 1–2 mm talaş alınması önerilir.',
      'Einhell TE-BJ 900 bisküvi frezesi 18 mm panellerde No. 20 bisküvi ile hızlı ve görünmez birleşim sağlar.',
      'Einhell Fixetto 18/50 N akülü çivi tabancası tutkal kururken arkalık ve çıtaları iz bırakmadan sabitler; el atış hattından en az 15 cm uzak tutulur.',
    ],
    toneRule: 'Einhell Power X-Change hobi-atölye standardında konuş; pratik akülü çözümler, bisküvi freze (TE-BJ 900) ve planya (TC-SP 204/2) adımlarını öne çıkar.',
    compatibilityTag: 'Einhell PXC Ekosistem Uyumu',
  },
  {
    id: 'yapi-market',
    pillar: 'market',
    pillarLabel: 'Yapı Market',
    name: 'Yapı Market Standart Sepet',
    shortName: 'Yapı Market',
    subtitle: 'Koçtaş / Bauhaus standart 2440×1220×18 mm plaka ve hazır hırdavat sepeti',
    standardThicknessMm: 18,
    sheetW: 2440,
    sheetH: 1220,
    kerfMm: 3,
    joineryStandard: 'Hazır paket Ø8×40 kavela, 3,5×35 mm sunta vidası ve L-köşe sabitleme braketi',
    finishStandard: 'Hazır 120/180/240 zımpara paketi ve 0,75 L su bazlı mat mobilya verniği',
    approvedToolSlugs: ['bosch-gsb-183-li', 'milescraft-jointmate-1319', 'bosch-psm-200-aes'],
    approvedToolNames: ['Yapı Market Plaka Kesim Hizmeti', 'Akülü Matkap-Vidalama', 'Kavela Delme Şablonu', 'Delta/Eksantrik Zımpara'],
    verifiedManualFacts: [
      'Yapı marketlerde standart MDF, suntalam ve huş kontrplak plakaları 2440×1220 mm veya 2100×2800 mm boyutunda satılır; 18 mm en yaygın kalınlıktır.',
      'Mağaza içi ebatlama (kesim) hizmetinde her kesim için 3–4 mm bıçak payı (kerf) düşülür; kenar bandı (PVC 0,8 mm veya 2 mm) sipariş sırasında belirtilir.',
      'Standart hırdavat sepetinde 50 adetlik Ø8×40 kavela paketi, 500 g PVA D3 tutkal ve duvar devrilme önleyici L-braket seti bulunur.',
    ],
    toneRule: 'Yapı market alışverişi ve mağaza içi kesim hizmetine uygun konuş; standart 18 mm plaka, kenar bandı ve raftan kolayca bulunacak paketli hırdavat öner.',
    compatibilityTag: 'Yapı Market Sepet Uyumu',
  },
  {
    id: 'iskandinav-masif',
    pillar: 'stil',
    pillarLabel: 'Tasarım Stili',
    name: 'İskandinav Masif Atölye',
    shortName: 'İskandinav Masif',
    subtitle: '24 mm masif meşe/huş/ceviz, görünmez birleşim ve doğal yağ',
    standardThicknessMm: 24,
    sheetW: 2440,
    sheetH: 1220,
    kerfMm: 3,
    joineryStandard: 'Sıfır dış vida; gizli Ø8–Ø10 mm ahşap kavela, zıvana veya kırlangıç geçme',
    finishStandard: '240 kum ipeksi zımpara, 2 mm kenar pahı ve 2 kat doğal sert balmumu yağı (Hardwax Oil)',
    approvedToolSlugs: ['gyokucho-610', 'stanley-bailey-no-4-1-12-004', 'bessey-k-body-revo', 'bosch-gex-125-1-ae'],
    approvedToolNames: ['Japon Ryoba Testere', 'El Planyası No. 4', 'Paralel Gövde İşkencesi', 'Eksantrik Zımpara'],
    verifiedManualFacts: [
      'İskandinav masif tasarımlarda dış yüzeyde vida başı gösterilmez; gizli kavela veya zıvana birleşimi tercih edilir.',
      'Masif ahşap panellerde lif yönü uzun kenara paralel yürütülür ve tüm görünen kenarlara 2 mm yumuşak pah kırılır.',
      'Son kat olarak nefes alan doğal sert balmumu yağı (Hardwax Oil) 2 ince kat uygulanır; yağlı bezler açık havada düz kurutulur.',
    ],
    toneRule: 'Zarif, mimari İskandinav masif marangozluğu diliyle konuş; lif yönü uyumu, gizli birleşim, 2 mm pah ve doğal yağ bitişini vurgula.',
    compatibilityTag: 'İskandinav Masif Tasarım Uyumu',
  },
];

export function getBrandProfile(id?: string | null): BrandProfile {
  return BRAND_PROFILES.find((b) => b.id === id) ?? BRAND_PROFILES[0];
}

export function loadBrandProfileId(): BrandProfileId {
  try {
    const raw = localStorage.getItem(BRAND_STORAGE_KEY);
    if (BRAND_PROFILES.some((b) => b.id === raw)) return raw as BrandProfileId;
  } catch {
    // ignore
  }
  return 'genel';
}

export function saveBrandProfileId(id: BrandProfileId): void {
  try {
    localStorage.setItem(BRAND_STORAGE_KEY, id);
    window.dispatchEvent(new CustomEvent(BRAND_UPDATED_EVENT, {detail: {id}}));
  } catch {
    // ignore
  }
}
