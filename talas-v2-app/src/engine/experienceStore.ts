import {getProductBySlug, type ProductEntry} from '../data/catalog';

export type ExperienceMode = 'ev' | 'hobi' | 'atolye';

export type WorkshopOperation =
  | 'ahsap_lif'
  | 'olcum'
  | 'kesim'
  | 'acili_kesim'
  | 'delme'
  | 'birlestirme'
  | 'zimpara'
  | 'montaj'
  | 'yuzey';

export interface ExperienceModeMeta {
  id: ExperienceMode;
  title: string;
  shortTitle: string;
  subtitle: string;
  heroTitle: string;
  heroDesc: string;
  badge: string;
}

export interface DeviceRecommendation {
  product: ProductEntry;
  reasonTr: string;
  tipTr: string;
}

const STORAGE_KEY = 'talas.exp_mode.v2';
export const EXPERIENCE_UPDATED_EVENT = 'talas:experience-updated';

export const EXPERIENCE_MODES: ExperienceModeMeta[] = [
  {
    id: 'ev',
    title: 'Evde Temel Araçlar',
    shortTitle: 'Evde Temel',
    subtitle: 'El testeresi, metre, gönye, akülü matkap ve kavela şablonu',
    heroTitle: 'Basit el aletleriyle ilk mobilyanı güvenle üret.',
    heroDesc:
      'Büyük atölye makinelerine ihtiyaç duymadan Japon testeresi, akülü matkap ve işkenceyle adım adım ahşap öğren.',
    badge: 'EVDE TEMEL ARAÇLAR',
  },
  {
    id: 'hobi',
    title: 'Hobi Tezgâhı',
    shortTitle: 'Hobi Tezgâhı',
    subtitle: 'Daire/gönye testere, dik freze, eksantrik zımpara ve kavela',
    heroTitle: 'Kendi hızında öğren, hobi tezgâhında hassas üret.',
    heroDesc:
      'Daire testere, gönye testere ve dik frezeyi 3B sahnede güvenle tanı; kesim payı ve birleşimleri prova et.',
    badge: 'HOBİ TEZGÂHI',
  },
  {
    id: 'atolye',
    title: 'Tam Marangozhane',
    shortTitle: 'Marangozhane',
    subtitle: 'Tezgâh testere, planya-kalınlık, sütunlu matkap ve toz emiş',
    heroTitle: 'Tezgâh testere, planya ve 3 mm kerf paftasıyla ustalaş.',
    heroDesc:
      'Sabit atölye makineleri, 3 mm testere izi optimizasyonu ve profesyonel 3B makine kılavuzlarıyla tam üretim kontrolü.',
    badge: 'TAM MARANGOZHANE',
  },
];

export function loadExperienceMode(): ExperienceMode {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw === 'ev' || raw === 'hobi' || raw === 'atolye') return raw;
  } catch {
    // ignore
  }
  return 'hobi';
}

export function saveExperienceMode(mode: ExperienceMode): void {
  try {
    localStorage.setItem(STORAGE_KEY, mode);
    window.dispatchEvent(new CustomEvent(EXPERIENCE_UPDATED_EVENT, {detail: {mode}}));
  } catch {
    // ignore
  }
}

export function getExperienceMeta(mode: ExperienceMode): ExperienceModeMeta {
  return EXPERIENCE_MODES.find((m) => m.id === mode) ?? EXPERIENCE_MODES[1];
}

const OP_MATRIX: Record<
  WorkshopOperation,
  Record<ExperienceMode, Array<{slug: string; reasonTr: string; tipTr: string}>>
> = {
  ahsap_lif: {
    ev: [
      {slug: 'bosch-universalhumid', reasonTr: 'Ahşap nemini ölçüp çatlama/eğilme riskini önceden görürsün.', tipTr: 'İç mekân mobilyasında %8–12 nem idealdir.'},
      {slug: 'stanley-bailey-no-4-1-12-004', reasonTr: 'Lif yönünde pürüzsüz yüzey açarak ahşap dokusunu tanırsın.', tipTr: 'Her zaman lifin yükseldiği yöne doğru rendele.'},
    ],
    hobi: [
      {slug: 'bosch-universalhumid', reasonTr: 'Kesim öncesi masif tahtanın kuruluk dengesini doğrularsın.', tipTr: 'Lif boyunca ve uçtan ölçüm al.'},
      {slug: 'bosch-pho-2000', reasonTr: 'Ham yüzeydeki pürüzleri kontrollü talaş derinliğiyle düzlersin.', tipTr: '0.5 mm ince paso ile başla.'},
    ],
    atolye: [
      {slug: 'bosch-universalhumid', reasonTr: 'Atölye ortam nemiyle kereste dengesini kontrol edersin.', tipTr: 'Kalınlık öncesi tahtayı 48 saat dinlendir.'},
      {slug: 'einhell-tc-sp-204-2', reasonTr: 'Planya ve kalınlık ile iki yüzü tam paralel ve gönyede düzlersin.', tipTr: 'Referans yüzünü önce planyada al.'},
    ],
  },
  olcum: {
    ev: [
      {slug: 'dasqua-2000-2005', reasonTr: 'Panel kalınlığını ve kavela çapını 0.1 mm hassasiyetle ölçersin.', tipTr: '18 mm panel gerçekte 17.8 mm olabilir; ölç.'},
      {slug: 'bosch-zamo', reasonTr: 'Duvar ve oda ölçülerini tek tuşla milimetre cinsinden alırsın.', tipTr: 'Ölçüyü iki kez kontrol et.'},
    ],
    hobi: [
      {slug: 'dasqua-2000-2005', reasonTr: 'Testere izi (kerf) ve kanal genişliğini milimetrik doğrularsın.', tipTr: 'Kerf kaybını her kesimde ekle.'},
      {slug: 'bosch-gll-2-15-g', reasonTr: 'Duvar rafı ve montaj hatlarını tam terazide hizalarsın.', tipTr: 'Referans çizgisini net işaretle.'},
    ],
    atolye: [
      {slug: 'dasqua-2000-2005', reasonTr: 'Tezgâh testere bıçak yüksekliği ve dayama ayarını doğrularsın.', tipTr: 'Bıçak dişinin dışından ölç.'},
      {slug: 'bosch-zamo', reasonTr: 'Uzun plaka ve atölye yerleşim ölçülerini hızla kontrol edersin.', tipTr: 'Referans kenarını sıfır noktası al.'},
    ],
  },
  kesim: {
    ev: [
      {slug: 'gyokucho-610', reasonTr: 'Çekerek kesen Japon Ryoba testeresiyle sessiz ve çok temiz kesim yaparsın.', tipTr: 'Bıçağa bastırma; kendi ağırlığıyla çek.'},
      {slug: 'bosch-gst-8000-e', reasonTr: 'Kısa kesimler ve kavisli şekillerde pratik kontrol sağlar.', tipTr: 'Kılavuz çıta kullanarak düz kes.'},
    ],
    hobi: [
      {slug: 'bosch-gks-190', reasonTr: 'Uzun tahta ve plakaları düz kılavuzla hızlıca boyutlandırırsın.', tipTr: 'Kesim çizgisinin artık tarafına 3 mm kerf bırak.'},
      {slug: 'scheppach-pl55', reasonTr: 'Raylı dalma testere ile sıfır kıymıklı, fabrika kalitesinde düz kesim yaparsın.', tipTr: 'Rayı işkenceyle sabitle.'},
    ],
    atolye: [
      {slug: 'bosch-gts-254', reasonTr: 'Paralel dayama ile seri, tam gönyede ve 3 mm kerfli kesim yaparsın.', tipTr: 'Yarma kamasını ve itme çubuğunu mutlaka kullan.'},
      {slug: 'scheppach-hbs261', reasonTr: 'Kalın kereste dilimleme ve kavisli ayak kesimlerinde güvenle çalışırsın.', tipTr: 'Bıçak kılavuzunu parçadan 5 mm yukarı ayarla.'},
    ],
  },
  acili_kesim: {
    ev: [
      {slug: 'gyokucho-610', reasonTr: 'Gönye kutusuyla birlikte 45° çerçeve köşelerini hassas kesersin.', tipTr: 'İki karşılıklı köşeyi birlikte kontrol et.'},
      {slug: 'narex-863010', reasonTr: 'Birleşim köşelerindeki 0.5 mm boşlukları iskarpelayla ince düzeltirsin.', tipTr: 'İki elini daima kesici ucun arkasında tut.'},
    ],
    hobi: [
      {slug: 'bosch-gcm-8-sjl', reasonTr: 'Kızaklı gönye testereyle 45° ve 15° verev kesimleri tekrarlanabilir yaparsın.', tipTr: 'Açıyı kilitledikten sonra hurda parçada dene.'},
      {slug: 'bosch-gks-190', reasonTr: 'Taban açısını 45° eğerek uzun kenar pahı ve verev kesim alırsın.', tipTr: 'Parçayı çift işkenceyle sabitle.'},
    ],
    atolye: [
      {slug: 'bosch-gcm-8-sjl', reasonTr: 'Çerçeve ve açılı sandalye ayaklarını milimetrik gönyede kesersin.', tipTr: 'Lazer hattını kontrol edip bıçağın durmasını bekle.'},
      {slug: 'bosch-gts-254', reasonTr: 'Gönye kızağı ve eğimli bıçakla uzun verev birleşimleri kesersin.', tipTr: 'Paralel dayama ile gönye kızağını aynı anda kullanma.'},
    ],
  },
  delme: {
    ev: [
      {slug: 'bosch-gsb-183-li', reasonTr: 'Akülü matkapla kavela ve vida deliklerini derinlik stoperiyle açarsın.', tipTr: 'Matkap ucuna bantla derinlik işareti koy.'},
      {slug: 'milescraft-jointmate-1319', reasonTr: 'Kavela aparatıyla delikleri tam 90° dik ve merkezde hizalarsın.', tipTr: 'Ø8 mm uçla kavela boyunun yarısı + 2 mm del.'},
    ],
    hobi: [
      {slug: 'bosch-gsb-183-li', reasonTr: 'Tork ayarıyla ahşabı çatlatmadan hassas delme ve vidalama yaparsın.', tipTr: 'Sert ağaçta mutlaka kılavuz delik aç.'},
      {slug: 'kreg-kphj320', reasonTr: 'Gizli cep vidası (pocket hole) ile dıştan görünmeyen sağlam birleşim kurarsın.', tipTr: 'Malzeme kalınlığına göre stoperi ayarla.'},
    ],
    atolye: [
      {slug: 'bosch-pbd-40', reasonTr: 'Sütunlu matkapla sıfır sapmalı dikey delikler ve dijital derinlik kontrolü sağlarsın.', tipTr: 'Parçayı mengene veya işkenceyle sabitle.'},
      {slug: 'bosch-pof-1200-ae', reasonTr: 'Dik freze ile kanal, lamba ve hassas zıvana yuvaları açarsın.', tipTr: 'Derin kanalları tek seferde değil kademeli al.'},
    ],
  },
  birlestirme: {
    ev: [
      {slug: 'milescraft-jointmate-1319', reasonTr: 'Kavela birleşimlerini ev ortamında hatasız karşılıklı hizalarsın.', tipTr: 'Tutkal öncesi kuru prova yap.'},
      {slug: 'bessey-k-body-revo', reasonTr: 'Paralel işkenceyle parçaları tam 90° gönyede sıkıştırıp kurutursun.', tipTr: 'Çapraz iki köşeyi ölçerek gönyeyi doğrula.'},
    ],
    hobi: [
      {slug: 'einhell-te-bj-900', reasonTr: 'Bisküvi frezesiyle raf ve panel eklerini hızlı ve görünmez birleştirirsin.', tipTr: 'No. 20 bisküvi için 18 mm panel uygundur.'},
      {slug: 'bessey-k-body-revo', reasonTr: 'Yüksek ve eşit sıkma basıncıyla tutkal hattını sıfır boşluklu kapatırsın.', tipTr: 'Ahşap yüzeyde iz bırakmamak için koruma takozu koy.'},
    ],
    atolye: [
      {slug: 'bosch-pof-1200-ae', reasonTr: 'Zıvana, kırlangıç kuyruğu ve kanal geçmelerini profesyonel hassasiyetle açarsın.', tipTr: 'Freze dönüş yönüne karşı besleme yap.'},
      {slug: 'bessey-k-body-revo', reasonTr: 'Büyük masa tablaları ve çerçeve montajlarında tam düzlemde sıkma sağlar.', tipTr: 'İşkenceleri alt-üst dönüşümlü yerleştir.'},
    ],
  },
  zimpara: {
    ev: [
      {slug: 'bosch-psm-200-aes', reasonTr: 'Üçgen delta tabanıyla dar köşeleri ve raf kenarlarını kolayca zımparalarsın.', tipTr: '120 → 180 → 240 kum sırasını izle.'},
      {slug: 'bosch-gas-12-25-pl', reasonTr: 'İnce zımpara tozunu ev içinde dağılmadan vakumla toplarsın.', tipTr: 'FFP2 toz maskesi tak.'},
    ],
    hobi: [
      {slug: 'bosch-gex-125-1-ae', reasonTr: 'Eksantrik zımparayla dairesel iz bırakmadan kadife gibi yüzey alırsın.', tipTr: 'Makineye bastırma; kendi ağırlığı yeterli.'},
      {slug: 'bosch-gas-12-25-pl', reasonTr: 'Zımparaya doğrudan bağlanarak temiz hava ve daha uzun zımpara ömrü sağlar.', tipTr: 'Her kum değişiminde yüzeyi sil.'},
    ],
    atolye: [
      {slug: 'bosch-gex-125-1-ae', reasonTr: 'Geniş masa ve dolap yüzeylerinde homojen son kat hazırlığı yaparsın.', tipTr: 'Yağ öncesi 220–240 kumda bitir.'},
      {slug: 'scheppach-bts800', reasonTr: 'Bant ve disk zımpara ile küçük parçaların köşelerini tam gönyede düzeltirsin.', tipTr: 'Diskin aşağı dönen sol yarısını kullan.'},
    ],
  },
  montaj: {
    ev: [
      {slug: 'bessey-k-body-revo', reasonTr: 'Tutkal kururken parçaları eksenden kaçırmadan sabitler.', tipTr: 'Taşan tutkalı nemli bezle hemen sil.'},
      {slug: 'bosch-gsb-183-li', reasonTr: 'Düşük tork kademesinde menteşe, ray ve köşe bağlantılarını takarsın.', tipTr: 'Vida başını zorlamadan dur.'},
    ],
    hobi: [
      {slug: 'bessey-k-body-revo', reasonTr: 'Gövde montajında paralel basınçla gönyeyi kilitler.', tipTr: 'Kuru provadan sonra tutkala geç.'},
      {slug: 'einhell-fixetto-18-50-n', reasonTr: 'Arkalık ve çıta sabitlemelerini iz bırakmadan hızla tamamlarsın.', tipTr: 'Elini atış hattından en az 15 cm uzak tut.'},
    ],
    atolye: [
      {slug: 'bessey-k-body-revo', reasonTr: 'Büyük iskelet ve tezgâh montajlarında endüstriyel sıkma gücü verir.', tipTr: 'Tutkal kür süresi bitmeden işkenceyi açma.'},
      {slug: 'makita-af506', reasonTr: 'Pnömatik çivi tabancasıyla seri ve temiz yardımcı sabitleme yaparsın.', tipTr: 'Basıncı ahşap sertliğine göre ayarla.'},
    ],
  },
  yuzey: {
    ev: [
      {slug: 'bosch-psm-200-aes', reasonTr: 'Katlar arası hafif 240–320 kum zımpara ile pürüzsüz yüzey hazırlarsın.', tipTr: 'Tozu tamamen temizlemeden yağ sürme.'},
      {slug: 'bosch-universalhumid', reasonTr: 'Yüzey işlemi öncesi ahşabın kuru ve hazır olduğunu doğrularsın.', tipTr: 'İyi havalandırılan ortamda çalış.'},
    ],
    hobi: [
      {slug: 'bosch-pfs-3000-2', reasonTr: 'Boya ve su bazlı verniği fırça izi bırakmadan eşit püskürtürsün.', tipTr: 'Önce karton üzerinde püskürtme desenini dene.'},
      {slug: 'bosch-gex-125-1-ae', reasonTr: 'İlk kat sonrası kalkan lifleri nazikçe alır.', tipTr: 'İnce katlar kalın tek kattan daima iyidir.'},
    ],
    atolye: [
      {slug: 'bosch-pfs-3000-2', reasonTr: 'Geniş mobilya yüzeylerinde profesyonel, akmasız son kat uygularsın.', tipTr: '20–25 cm mesafeden paralel geçiş yap.'},
      {slug: 'scheppach-dc500', reasonTr: 'Atölyeyi boya öncesi tozdan arındırarak kusursuz vernik yüzeyi elde edersin.', tipTr: 'Toz emiş sonrası 15 dk tozun çökmesini bekle.'},
    ],
  },
};

export function getRecommendedDevices(
  operation: WorkshopOperation,
  mode: ExperienceMode
): DeviceRecommendation[] {
  const list = OP_MATRIX[operation]?.[mode] ?? [];
  const out: DeviceRecommendation[] = [];
  for (const item of list) {
    const product = getProductBySlug(item.slug);
    if (product) {
      out.push({product, reasonTr: item.reasonTr, tipTr: item.tipTr});
    }
  }
  return out;
}
