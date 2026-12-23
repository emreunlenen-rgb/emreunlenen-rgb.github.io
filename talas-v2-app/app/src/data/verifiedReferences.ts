import type {ProductEntry} from './catalog';

export interface VerifiedSpecRow {
  label: string;
  value: string;
}

export interface DeviceReferenceInfo {
  verifiedFromWeb: boolean;
  studioReferenceImage?: string;
  specs: VerifiedSpecRow[];
  realControlsSummary: string[];
  flowPrompt: string;
  manufacturerSearchUrl: string;
  repoGlbPath: string;
}

const VERIFIED_DEVICES: Record<string, Omit<DeviceReferenceInfo, 'manufacturerSearchUrl' | 'repoGlbPath'>> = {
  'bosch-gts-254': {
    verifiedFromWeb: true,
    studioReferenceImage: './kilavuzlar/assets/images/bosch-gts-254.jpg',
    specs: [
      {label: 'Motor Gücü', value: '1.800 W'},
      {label: 'Boşta Devir', value: '4.300 dev/dak'},
      {label: 'Testere Bıçağı', value: '254 × 30 mm'},
      {label: 'Kesme Yüksekliği (90° / 45°)', value: '80 mm / 55 mm'},
      {label: 'Maks. Paralel Kesim (Sağ)', value: '545 mm (+265 mm uzatma)'},
      {label: 'Tabla / Gövde Ölçüsü', value: '555 × 555 mm / 690 × 620 × 1.000 mm'},
      {label: 'Ağırlık', value: '24,4 kg'},
    ],
    realControlsSummary: [
      'Ön yeşil/kırmızı güvenlik şalteri ve yeniden başlatma koruması',
      'Ön bıçak yüksekliği krank kolu ve 0°–45° sol eğim kilidi',
      '545 mm ölçekli paralel dayama ve sağ teleskopik tabla uzatması',
      'Çelik ayırma kaması ve şeffaf üst bıçak koruyucu',
    ],
    flowPrompt:
      'Studio industrial product photograph of Bosch GTS 254 Professional Table Saw, neutral light gray background, soft diffused studio lighting, authentic Bosch cobalt blue steel housing, 555x555mm aluminum tabletop with right extension, rip fence, transparent blade guard, 254mm blade, front green/red switch and handwheel, black tubular stand, photorealistic, ready for Image-to-3D GLB reconstruction.',
  },
  'einhell-te-ts-10-t': {
    verifiedFromWeb: true,
    studioReferenceImage: './kilavuzlar/assets/images/einhell-te-ts-10-t.jpg',
    specs: [
      {label: 'Motor Gücü (S1 / S6)', value: '2.000 W'},
      {label: 'Boşta Devir', value: '4.700 dev/dak'},
      {label: 'Testere Bıçağı', value: '254 × 30 mm (48 diş HM)'},
      {label: 'Kesme Yüksekliği (90°)', value: '89 mm'},
      {label: 'Eğim Aralığı', value: '0° – 45° sola'},
      {label: 'Maks. Paralel Kesim (Sağ)', value: '660 mm (sağ sürgülü uzatma)'},
      {label: 'Ağırlık', value: '18,23 kg'},
    ],
    realControlsSummary: [
      'Yumuşak başlangıç ve aşırı yük korumalı ön manyetik güvenlik şalteri',
      'Ön yükseklik/eğim el çarkı ve açı skalası',
      'Sağ tarafta 660 mm kapasiteli teleskopik tabla uzatması ve paralel dayama',
      'İki parçalı şeffaf koruyucu, ayırma kaması ve yan klipsli kırmızı itme çubuğu',
    ],
    flowPrompt:
      'Studio industrial product photograph of Einhell TE-TS 10 T Table Saw, neutral light gray seamless background, authentic Einhell crimson red and matte charcoal housing, aluminum tabletop with right sliding extension, 254mm 48T blade with clear two-piece guard, front safety switch and handwheel, side-mounted red push stick, black tubular benchtop frame, ready for Image-to-3D GLB.',
  },
  'scheppach-hbs261': {
    verifiedFromWeb: true,
    studioReferenceImage: './kilavuzlar/assets/images/scheppach-hbs261.jpg',
    specs: [
      {label: 'Motor Gücü', value: '550 W (sessiz endüksiyon)'},
      {label: 'Kesme Hızları (2 Kademe)', value: '660 / 960 m/dak'},
      {label: 'Maks. Kesme Yüksekliği / Boğaz', value: '120–130 mm / 245 mm'},
      {label: 'Şerit Bıçak Ölçüsü', value: '1.790 × 6–13 mm'},
      {label: 'Tabla Ölçüsü ve Eğim', value: '300 × 380 mm (0° – 45°)'},
      {label: 'Toz Emiş Çıkışı', value: 'Ø 98–100 mm'},
      {label: 'Ölçüler / Ağırlık', value: '59 × 44 × 85 cm / 22 kg'},
    ],
    realControlsSummary: [
      'Üst gövde tepesinde şerit gerginlik topuzu ve arka kasnak hizalama vidası',
      'Üst bıçak kılavuz yüksekliği yan el çarkı ve kilit topuzu',
      'Hızlı mandallı alüminyum paralel dayama ve gönye kızaklı 0°–45° eğilebilir tabla',
      'Ön manyetik açma/kapama güvenlik anahtarı ve üst/alt kapak mandalları',
    ],
    flowPrompt:
      'Studio industrial product photograph of Scheppach HBS261 Benchtop Band Saw, neutral light gray background, authentic Scheppach steel-blue vertical sheet-metal wheel doors with black latches, 300x380mm tilting cast table with rip fence and mitre gauge, upper blade guide assembly with side knob, top blade tension knob, front safety switch, ready for Image-to-3D GLB.',
  },
  'bosch-pof-1200-ae': {
    verifiedFromWeb: true,
    studioReferenceImage: './kilavuzlar/assets/images/bosch-pof-1200-ae.jpg',
    specs: [
      {label: 'Giriş / Çıkış Gücü', value: '1.200 W / 650 W'},
      {label: 'Boşta Devir', value: '11.000 – 28.000 dev/dak (elektronik)'},
      {label: 'Pens Kapasitesi', value: '6 mm / 8 mm / 1/4"'},
      {label: 'Maks. Dalma Stroku', value: '55 mm'},
      {label: 'Toz Emiş Bağlantısı', value: 'Ø 35 mm adaptör'},
      {label: 'Ağırlık', value: '3,4 kg'},
    ],
    realControlsSummary: [
      'Sağ tutma kolunda kilitsiz emniyet tetiği ve elektronik hız ön seçim çarkı',
      'Çift krom dalma sütunu, derinlik kilit kolu ve kademeli taret stoperi',
      'Bıçak değişimi için entegre mil kilidi (spindle lock)',
      'Şeffaf talaş siperi ve Ø 35 mm vakum adaptörlü döküm taban',
    ],
    flowPrompt:
      'Studio industrial product photograph of Bosch POF 1200 AE Plunge Router, neutral light gray background, authentic Bosch DIY forest green molded motor housing, dual charcoal rubberized handles with red trigger, electronic speed thumbwheel, twin chrome plunge columns with depth stop rod and turret stop, cast aluminum base plate with clear chip shield and dust port, ready for Image-to-3D GLB.',
  },
};

// Yalnızca birebir kendi benzersiz ürününe (slug) ait özgün fotoğraflar (asla 2 üründe aynı fotoğraf paylaşılmaz!)
const SLUG_STUDIO_PHOTOS: Record<string, string> = {
  'bosch-gcm-8-sjl': './varliklar/cihazlar/gonye-testeresi.jpg',
  'einhell-tc-sp-204-2': './varliklar/cihazlar/planya-kalinlik.jpg',
  'bosch-pbd-40': './varliklar/cihazlar/sutunlu-matkap.jpg',
  'einhell-tc-ww-1000-1': './varliklar/cihazlar/ahsap-tornasi.jpg',
  'scheppach-tiger-2000s': './varliklar/cihazlar/sulu-bileme.jpg',
  'bosch-gks-190': './varliklar/cihazlar/daire-testere.jpg',
  'bosch-gsb-183-li': './varliklar/cihazlar/akulu-matkap.jpg',
  'bosch-gex-125-1-ae': './varliklar/cihazlar/eksantrik-zimpara.jpg',
  'gyokucho-610': './varliklar/cihazlar/japon-ryoba.jpg',
  'bosch-universalhumid': './varliklar/cihazlar/bosch-universalhumid.png',
  'bosch-pho-2000': './varliklar/cihazlar/bosch-pho-2000.png',
  'scheppach-pl55': './varliklar/cihazlar/scheppach-pl55.jpg',
  'bosch-gll-2-15-g': './varliklar/cihazlar/bosch-gll-2-15-g.png',
  'kreg-kphj320': './varliklar/cihazlar/kreg-kphj320.jpg',
  'bosch-pfs-3000-2': './varliklar/cihazlar/bosch-pfs-3000-2.jpg',
  'dasqua-2000-2005': './varliklar/cihazlar/dasqua-2000-2005.jpg',
  'bosch-gst-8000-e': './varliklar/cihazlar/bosch-gst-8000-e.png',
  'bosch-zamo': './varliklar/cihazlar/bosch-zamo.png',
  'bosch-psm-200-aes': './varliklar/cihazlar/bosch-psm-200-aes.jpg',
  'milescraft-jointmate-1319': './varliklar/cihazlar/milescraft-jointmate.jpg',
  'scheppach-dc500': './varliklar/cihazlar/scheppach-dc500.jpg',
  'scheppach-hf50': './varliklar/cihazlar/scheppach-hf50.jpg',
  'scheppach-hf60': './varliklar/cihazlar/scheppach-hf60.jpg',
  'stanley-bailey-no-4-1-12-004': './varliklar/cihazlar/stanley-bailey-no-4.jpg',
};

export function getDeviceReferenceInfo(product: ProductEntry): DeviceReferenceInfo {
  const repoGlbPath = `kilavuzlar/assets/models/${product.slug}.glb`;
  const manufacturerSearchUrl = `https://www.google.com/search?q=${encodeURIComponent(
    `"${product.fullName}" official specifications manual`
  )}`;

  const verified = VERIFIED_DEVICES[product.slug];
  if (verified) {
    return {
      ...verified,
      manufacturerSearchUrl,
      repoGlbPath,
    };
  }

  return {
    verifiedFromWeb: Boolean(SLUG_STUDIO_PHOTOS[product.slug]),
    studioReferenceImage: SLUG_STUDIO_PHOTOS[product.slug],
    specs: [
      {label: 'Marka / Seri', value: `${product.brand} (${product.brandLine})`},
      {label: 'Model Adı', value: product.model},
      {label: 'Cihaz Türü', value: product.typeName},
      {label: 'Özet', value: product.summary},
      {label: 'Hedef 3B Dosya Yolu', value: repoGlbPath},
    ],
    realControlsSummary: [
      'Bu cihaz için henüz gerçek üretici fotoğrafından üretilmiş .GLB 3B model yüklenmedi.',
      'Aşağıdaki Google Flow / Image-to-3D promptunu kullanarak orijinal .GLB dosyasını oluşturup buraya sürükleyebilirsiniz.',
    ],
    flowPrompt: `Studio industrial product photograph of ${product.fullName} (${product.typeName}), front three-quarter view on clean neutral light gray seamless background, soft diffused studio softbox lighting, authentic ${product.brand} ${product.brandLine} industrial housing colors (${product.palette.primary} / ${product.palette.secondary}), physically accurate proportions, molded polymer and brushed metal details, crisp controls and safety guards, no text overlay, no watermark, ready for Image-to-3D GLB reconstruction.`,
    manufacturerSearchUrl,
    repoGlbPath,
  };
}
