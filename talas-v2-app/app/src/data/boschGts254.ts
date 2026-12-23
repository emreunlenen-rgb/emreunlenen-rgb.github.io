export interface ControlPointSpec {
  id: string;
  name: string;
  description: string;
  function: string;
  meshName: string;
  interactionType: 'slider' | 'toggle' | 'inspect' | 'switch' | 'lock-slider';
  defaultState: string;
  currentState: string;
  allowedStates: string[];
  motionLimits: {
    min?: number;
    max?: number;
    unit?: string;
    axis?: string;
  };
  animation: string;
  dependencies: string[];
  safetyConditions: string[];
  learningObjective: string;
  sourceURL: string;
  manualPage: string;
  verificationStatus: 'VERIFIED' | 'REVIEW_REQUIRED';
  cameraFocus: {
    position: [number, number, number];
    target: [number, number, number];
  };
  technicalNote: string;
}

export interface DiscoveryMission {
  id: string;
  targetPartId: string;
  prompt: string;
  hint: string;
  successExplanation: string;
}

export interface PredictQuestion {
  id: string;
  partId: string;
  question: string;
  options: Array<{
    id: string;
    label: string;
    isCorrect: boolean;
    feedback: string;
  }>;
  demoAction: {
    bladeHeight?: number;
    bladeTilt?: number;
    fencePosition?: number;
    fenceLocked?: boolean;
    tableExtension?: number;
    guardRaised?: number;
    miterAngle?: number;
    miterSlide?: number;
  };
}

export interface PracticeScenario {
  id: string;
  kind: 'simulation' | 'fault_detection';
  title: string;
  brief: string;
  initialMachineState: Partial<Gts254MachineState>;
  goalDescription: string;
  validate: (state: Gts254MachineState, clickedPartId?: string) => {
    passed: boolean;
    feedback: string;
  };
  targetPartId?: string;
  hint: string;
}

export interface MasteryQuestion {
  id: string;
  category: 'guvenlik' | 'parca' | 'islev' | 'senaryo';
  question: string;
  focusPartId?: string;
  options: Array<{
    id: string;
    label: string;
    isCorrect: boolean;
    feedback: string;
  }>;
}

export interface Gts254MachineState {
  powerOn: boolean; // Always starts false (de-energized)
  bladeHeightMm: number; // 0 to 80 mm
  bladeTiltDeg: number; // 0 to 45 deg
  fencePositionMm: number; // 20 to 545 mm
  fenceLocked: boolean;
  tableExtensionMm: number; // 0 to 265 mm
  guardRaisedDeg: number; // 0 to 45 deg (inspection only)
  miterAngleDeg: number; // -60 to +60 deg
  miterSlideMm: number; // -120 to +120 mm
  pushStickDocked: boolean;
  explodedFactor: number; // 0 to 1
  technicalWireframe: boolean;
}

export const INITIAL_GTS254_STATE: Gts254MachineState = {
  powerOn: false,
  bladeHeightMm: 42,
  bladeTiltDeg: 0,
  fencePositionMm: 160,
  fenceLocked: true,
  tableExtensionMm: 0,
  guardRaisedDeg: 0,
  miterAngleDeg: 0,
  miterSlideMm: 0,
  pushStickDocked: true,
  explodedFactor: 0,
  technicalWireframe: false,
};

export const BOSCH_GTS_254_SPECS = {
  modelCode: '0 601 B45 000',
  revision: 'GTS 254 Professional (230 V EU)',
  powerWatts: '1.800 W',
  noLoadRpm: '4.300 dev/dak',
  bladeDiameter: '254 mm (30 mm göbek)',
  maxCut90: '80 mm',
  maxCut45: '55 mm',
  tiltRange: '0° – 45° Sol',
  maxRipRight: '545 mm',
  tableSize: '555 × 555 mm (uzatılabilir)',
  weight: '24,4 kg (metal sehpa dahil)',
  dustPort: '35 mm arka emiş çıkışı',
  officialManualUrl:
    'https://www.bosch-professional.com/tr/tr/products/gts-254-0601B45000',
};

export const BOSCH_GTS_254_CONTROL_POINTS: ControlPointSpec[] = [
  {
    id: 'blade-guard',
    name: 'Üst Bıçak Koruyucu (Şeffaf Polikarbonat)',
    description:
      'Testere bıçağının üst kısmını örten, iş parçası ilerledikçe kendiliğinden yükselen şeffaf güvenlik kapağıdır.',
    function:
      'Ellerin dönen bıçak dişlerine temas etmesini engeller ve üstten fırlayan talaşları yönlendirir.',
    meshName: 'part_blade_guard',
    interactionType: 'slider',
    defaultState: 'Kapalı (0°)',
    currentState: 'Kapalı (0°)',
    allowedStates: ['0° (Çalışma konumunda kapalı)', '45° (Yalnızca enerjisiz inceleme/temizlik)'],
    motionLimits: {min: 0, max: 45, unit: '°', axis: 'X'},
    animation: 'pivot_guard_up',
    dependencies: ['riving-knife', 'saw-blade'],
    safetyConditions: [
      'Tüm standart geçiş kesimlerinde koruyucu takılı ve serbestçe hareket edebilir olmalıdır.',
      'Koruyucuyu kaldırmadan önce makinenin fişten çekili ve tamamen durmuş olduğundan emin olun.',
    ],
    learningObjective: 'Üst koruyucunun ayırma kamasına bağlandığını ve görüşü kapatmadan koruma sağladığını kavramak.',
    sourceURL: BOSCH_GTS_254_SPECS.officialManualUrl,
    manualPage: 's. 142–145 (Koruyucu Kapak Montajı)',
    verificationStatus: 'VERIFIED',
    cameraFocus: {position: [0.55, 1.32, 0.52], target: [0.0, 0.96, 0.0]},
    technicalNote:
      'Şeffaf polikarbonat gövde kesim hattının izlenmesine olanak tanır; menteşesi ayırma kaması üst yuvasına kilitlenir.',
  },
  {
    id: 'riving-knife',
    name: 'Ayırma Kaması (Riving Knife)',
    description:
      'Testere bıçağının hemen arkasında konumlanan, bıçak gövdesi ile diş genişliği arasında kalınlığa sahip çelik parçadır.',
    function:
      'Kesilen ahşap yarıklarının bıçağın arka dişlerine kapanarak iş parçasını kullanıcıya fırlatmasını (geri tepme / kickback) önler.',
    meshName: 'part_riving_knife',
    interactionType: 'inspect',
    defaultState: 'Bıçakla hizalı (3–5 mm boşluk)',
    currentState: 'Bıçakla hizalı',
    allowedStates: ['Standart üst konum (koruyuculu)', 'Bıçak yüksekliğiyle senkron hareket'],
    motionLimits: {min: 0, max: 80, unit: 'mm', axis: 'Y'},
    animation: 'sync_with_blade',
    dependencies: ['saw-blade', 'blade-guard'],
    safetyConditions: [
      'Ayırma kaması asla sökülmeden çalışılmamalıdır.',
      'Kama kalınlığı, bıçak gövdesinden kalın ve diş kesim genişliğinden (kerf) ince olmalıdır.',
    ],
    learningObjective: 'Geri tepme (kickback) fiziğini ve ayırma kamasının kritik koruyucu rolünü anlamak.',
    sourceURL: BOSCH_GTS_254_SPECS.officialManualUrl,
    manualPage: 's. 143 (Ayırma Kaması Ayarı)',
    verificationStatus: 'VERIFIED',
    cameraFocus: {position: [-0.45, 1.25, -0.55], target: [0.0, 0.94, -0.09]},
    technicalNote:
      'Bıçak yükseltilip indirildiğinde ve 0°–45° yatırıldığında ayırma kaması bıçakla birlikte eksenini koruyarak hareket eder.',
  },
  {
    id: 'saw-blade',
    name: '254 mm Daire Testere Bıçağı',
    description:
      '254 mm dış çaplı, 30 mm göbek delikli, karbür uçlu (HM) 24 dişli kesici disk.',
    function:
      '4.300 dev/dak hızla dönerek 90° açıda 80 mm, 45° açıda 55 mm derinliğe kadar ahşap kesimi yapar.',
    meshName: 'part_saw_blade',
    interactionType: 'slider',
    defaultState: '42 mm yükseklik · 0° dik',
    currentState: '42 mm yükseklik · 0° dik',
    allowedStates: ['0–80 mm kesim yüksekliği', '0°–45° eğim açısı'],
    motionLimits: {min: 0, max: 80, unit: 'mm', axis: 'Y'},
    animation: 'blade_height_and_tilt',
    dependencies: ['height-handwheel', 'bevel-lock', 'riving-knife', 'blade-guard', 'throat-plate'],
    safetyConditions: [
      'İdeal güvenli kesim yüksekliği, iş parçası kalınlığından yalnızca bir diş yüksekliği (yaklaşık 3–6 mm) fazla olmalıdır.',
      'Bıçak değişimi yalnızca fiş prizden çekiliyken ve koruyucu eldivenle yapılmalıdır.',
    ],
    learningObjective: 'Kesim yüksekliği ve bıçak eğiminin kesme kapasitesine ve güvenliğe etkisini gözlemlemek.',
    sourceURL: BOSCH_GTS_254_SPECS.officialManualUrl,
    manualPage: 's. 146 (Testere Bıçağı Değişimi ve Yükseklik)',
    verificationStatus: 'VERIFIED',
    cameraFocus: {position: [0.46, 1.15, 0.42], target: [0.0, 0.9, 0.0]},
    technicalNote:
      'Lazer kesimli genleşme yarıkları ısınma kaynaklı bıçak salınımını ve titreşimi azaltır.',
  },
  {
    id: 'throat-plate',
    name: 'Tabla Ara Plakası (Throat Plate)',
    description:
      'Bıçağın döküm alüminyum tabladan çıktığı boşluğu çevreleyen, kırmızı vurgulu çıkarılabilir metal kapak.',
    function:
      'İnce ahşap şeritlerinin bıçak yan boşluğundan makine içine düşmesini ve sıkışmasını engeller.',
    meshName: 'part_throat_plate',
    interactionType: 'inspect',
    defaultState: 'Tabla ile aynı hizada kilitli',
    currentState: 'Tabla ile aynı hizada kilitli',
    allowedStates: ['Kilitli çalışma konumu', 'Bıçak bakımı için sökülmüş (enerjisiz)'],
    motionLimits: {},
    animation: 'explode_lift',
    dependencies: ['saw-blade'],
    safetyConditions: [
      'Ara plaka tabla yüzeyinden yüksek kalırsa iş parçası takılabilir; tam sıfır hizada vidalanmalıdır.',
      'Aşınmış veya kırık ara plaka derhal yenilenmelidir.',
    ],
    learningObjective: 'Ara plakanın tabla düzlemiyle hizalanmasının kesim akıcılığı ve güvenliğindeki rolünü öğrenmek.',
    sourceURL: BOSCH_GTS_254_SPECS.officialManualUrl,
    manualPage: 's. 145 (Ara Plaka Yerleştirme)',
    verificationStatus: 'VERIFIED',
    cameraFocus: {position: [0.35, 1.38, 0.35], target: [0.0, 0.87, 0.0]},
    technicalNote:
      'Ön taraftaki parmak boşluğu ve sabitleme vidası, bıçak değişimi sırasında hızlı söküm sağlar.',
  },
  {
    id: 'rip-fence',
    name: 'Paralel Dayama (Rip Fence)',
    description:
      'Ön ve arka kılavuz ray boyunca kayan, eksantrik mandalla kilitlenen alüminyum paralel kesim kılavuzu.',
    function:
      'Ahşap plakaları bıçağa tam paralel şekilde 545 mm genişliğe kadar tekrarlanabilir ölçüde kesmeyi sağlar.',
    meshName: 'part_rip_fence',
    interactionType: 'lock-slider',
    defaultState: '160 mm · Kilitli',
    currentState: '160 mm · Kilitli',
    allowedStates: ['Kilitli', 'Kilitsiz (20–545 mm hareket)'],
    motionLimits: {min: 20, max: 545, unit: 'mm', axis: 'X'},
    animation: 'slide_rip_fence',
    dependencies: ['table-extension', 'saw-blade'],
    safetyConditions: [
      'Paralel dayama, gönye dayaması (miter gauge) ile enine kesimde aynı anda dayanak olarak kullanılmamalıdır; parça bıçak ile dayama arasında sıkışıp geri teper.',
      'Kesim öncesi eksantrik kilitleme kolunun tam aşağı bastırıldığından emin olun.',
    ],
    learningObjective: 'Eksantrik kilitleme mekanizmasını, büyüteçli milimetre cetvelini ve paralel kesim güvenliğini kavramak.',
    sourceURL: BOSCH_GTS_254_SPECS.officialManualUrl,
    manualPage: 's. 147–148 (Paralel Dayama Ayarı)',
    verificationStatus: 'VERIFIED',
    cameraFocus: {position: [0.68, 1.24, 0.72], target: [0.16, 0.89, 0.05]},
    technicalNote:
      'Ön cetvel üzerindeki şeffaf okuma göstergesi, tabla uzatması açıldığında ikincil ölçekle birlikte 545 mm’ye kadar okuma verir.',
  },
  {
    id: 'table-extension',
    name: 'Teleskopik Sağ Tabla Uzatması',
    description:
      'Çelik boru kızaklar üzerinde sağa doğru çekilerek çalışma yüzeyini büyüten entegre yan tabla.',
    function:
      'Geniş kontrplak ve MDF plakaları keserken parçanın devrilmesini önler ve paralel dayama kapasitesini 545 mm’ye çıkarır.',
    meshName: 'part_table_extension',
    interactionType: 'slider',
    defaultState: 'Kapalı (0 mm)',
    currentState: 'Kapalı (0 mm)',
    allowedStates: ['0–265 mm teleskopik uzama'],
    motionLimits: {min: 0, max: 265, unit: 'mm', axis: 'X'},
    animation: 'extend_right_table',
    dependencies: ['rip-fence'],
    safetyConditions: [
      'Uzatma tablası istenen ölçüye çekildikten sonra alt kilit kollarıyla sabitlenmelidir.',
      'Uzatma bölümü makineyi kaldırmak veya taşımak için tutamak olarak kullanılmamalıdır.',
    ],
    learningObjective: 'Büyük panellerde destek alanının büyütülmesinin kesim hassasiyeti ve iş güvenliğine etkisini görmek.',
    sourceURL: BOSCH_GTS_254_SPECS.officialManualUrl,
    manualPage: 's. 148 (Tezgâh Genişletme)',
    verificationStatus: 'VERIFIED',
    cameraFocus: {position: [1.05, 1.18, 0.68], target: [0.34, 0.85, 0.0]},
    technicalNote:
      'GTS 254 modelinin ayırt edici özelliklerinden biri olan çelik kızaklı sağ uzatma 265 mm ek destek sunar.',
  },
  {
    id: 'miter-gauge',
    name: 'Gönye Dayaması (Miter Gauge)',
    description:
      'Döküm alüminyum tabladaki T-kanalında ileri-geri kayan ve -60° ile +60° arasında ayarlanabilen açı kılavuzu.',
    function:
      'Kısa ve dar iş parçalarının enine (90°) veya açılı kesimlerde kontrollü biçimde bıçağa sürülmesini sağlar.',
    meshName: 'part_miter_gauge',
    interactionType: 'slider',
    defaultState: '0° (90° enine kesim)',
    currentState: '0°',
    allowedStates: ['-60° ile +60° arası açı ayarı', 'T-kanalında doğrusal ilerleme'],
    motionLimits: {min: -60, max: 60, unit: '°', axis: 'Y'},
    animation: 'rotate_and_slide_miter',
    dependencies: ['saw-blade'],
    safetyConditions: [
      'Enine kesim yaparken paralel dayamayı mutlaka uzaklaştırın veya sökün.',
      'Açı kilitleme topuzunu kesim öncesinde sıkıca sabitleyin.',
    ],
    learningObjective: 'Enine kesimlerde neden paralel dayama yerine gönye dayamasının kullanılması gerektiğini kavramak.',
    sourceURL: BOSCH_GTS_254_SPECS.officialManualUrl,
    manualPage: 's. 149 (Açı Dayaması ile Kesim)',
    verificationStatus: 'VERIFIED',
    cameraFocus: {position: [-0.55, 1.24, 0.65], target: [-0.18, 0.88, 0.06]},
    technicalNote:
      'T-kanal profili, dayamanın tabla ucundan çıkarken devrilmeden stabil kalmasına yardımcı olur.',
  },
  {
    id: 'safety-switch',
    name: 'Manyetik Güvenlik Şalteri (Acil Durdurma)',
    description:
      'Yeşil başlatma (I), kırmızı durdurma (O) tuşları ve tek vuruşta makineyi kapatan geniş kırmızı acil kapağı içerir.',
    function:
      'Makineyi güvenli biçimde çalıştırır/durdurur; elektrik kesintisi sonrası enerji geri geldiğinde kendiliğinden çalışmayı engeller.',
    meshName: 'part_safety_switch',
    interactionType: 'switch',
    defaultState: 'Kapalı (Enerjisiz)',
    currentState: 'Kapalı (Enerjisiz)',
    allowedStates: ['Kapalı (Güvenli inceleme)', 'Acil Durdurma Testi'],
    motionLimits: {},
    animation: 'toggle_switch_paddle',
    dependencies: ['saw-blade'],
    safetyConditions: [
      'Tüm sanal eğitim adımları enerjisiz başlar; gerçek atölyede ayar yapmadan önce şalter kapatılıp fiş çekilmelidir.',
      'Acil durumda elinizi bıçağa yaklaştırmadan doğrudan geniş kırmızı kapağa baskı yaparak gücü kesin.',
    ],
    learningObjective: 'Sıfır gerilim (no-volt release) korumasının çalışma mantığını ve acil durdurma refleksini öğrenmek.',
    sourceURL: BOSCH_GTS_254_SPECS.officialManualUrl,
    manualPage: 's. 149 (Açma / Kapama ve Sıfır Gerilim Koruması)',
    verificationStatus: 'VERIFIED',
    cameraFocus: {position: [-0.36, 0.82, 0.82], target: [-0.18, 0.72, 0.3]},
    technicalNote:
      'Ön sol panelde operatörün kalça/el erişimine uygun konumlandırılmış, toza karşı membran korumalı endüstriyel şalter.',
  },
  {
    id: 'height-handwheel',
    name: 'Bıçak Yükseklik Ayar Çarkı',
    description:
      'Ön gövdenin merkezinde yer alan, katlanabilir krank kollu döner ayar volanı.',
    function:
      'Saat yönünde veya tersinde çevrilerek 254 mm testere bıçağının tabla üzerindeki yüksekliğini 0 ile 80 mm arasında hassasça ayarlar.',
    meshName: 'part_height_handwheel',
    interactionType: 'slider',
    defaultState: '42 mm',
    currentState: '42 mm',
    allowedStates: ['0 mm (Tam gömülü)', '80 mm (Maksimum 90° kesim)'],
    motionLimits: {min: 0, max: 80, unit: 'mm', axis: 'Z'},
    animation: 'turn_height_wheel',
    dependencies: ['saw-blade', 'riving-knife'],
    safetyConditions: [
      'Bıçak yüksekliği daima iş parçası kalınlığından yalnızca birkaç milimetre yukarıda olacak şekilde ayarlanmalıdır.',
      'Yükseklik ayarı yalnızca bıçak tamamen durduğunda yapılmalıdır.',
    ],
    learningObjective: 'Ön volanın kremayer mekanizmasıyla bıçak yüksekliğini nasıl değiştirdiğini deneyimlemek.',
    sourceURL: BOSCH_GTS_254_SPECS.officialManualUrl,
    manualPage: 's. 148 (Kesme Yüksekliğinin Ayarlanması)',
    verificationStatus: 'VERIFIED',
    cameraFocus: {position: [0.08, 0.74, 0.88], target: [0.0, 0.67, 0.28]},
    technicalNote:
      'Çark çevrildiğinde iç motor kızağı dikey hareket eder; bıçak ve ayırma kaması birlikte yükselir.',
  },
  {
    id: 'bevel-lock',
    name: 'Eğim (Şev) Kilitleme Kolu ve Açı Skalası',
    description:
      'Yükseklik çarkının arkasında konumlanan yaylı sabitleme kolu ve 0°–45° dereceli metal yay göstergesi.',
    function:
      'Kilidi açıldığında motor ve bıçak grubunun 0° ile 45° arasında sola doğru yatırılarak gönyeli/şevli kesim yapılmasını sağlar.',
    meshName: 'part_bevel_lock',
    interactionType: 'slider',
    defaultState: '0° (Dik kesim)',
    currentState: '0°',
    allowedStates: ['0° (90° dik kesim)', '45° (Maksimum şevli kesim)'],
    motionLimits: {min: 0, max: 45, unit: '°', axis: 'Z'},
    animation: 'tilt_blade_bevel',
    dependencies: ['saw-blade', 'riving-knife', 'blade-guard'],
    safetyConditions: [
      'İstenen eğim açısı seçildikten sonra kilitleme kolu mutlaka sıkıca kilitlenmelidir.',
      '45° eğimli kesimde paralel dayamanın bıçağın eğildiği tarafa değil, güvenli sağ tarafa konumlandırıldığından emin olun.',
    ],
    learningObjective: 'Bıçak eğiminin kesme derinliğini (80 mm → 55 mm) ve paralel dayama yerleşimini nasıl etkilediğini görmek.',
    sourceURL: BOSCH_GTS_254_SPECS.officialManualUrl,
    manualPage: 's. 148 (Eğim Açısının Ayarlanması)',
    verificationStatus: 'VERIFIED',
    cameraFocus: {position: [0.22, 0.76, 0.88], target: [0.0, 0.68, 0.28]},
    technicalNote:
      '45° eğimde maksimum kesim kalınlığı geometrik olarak 80 mm’den 55 mm’ye düşer.',
  },
  {
    id: 'push-stick',
    name: 'İtme Çubuğu (Push Stick)',
    description:
      'Makinenin yan gövdesindeki entegre klipsinde saklanan, çentikli uçlu ergonomik güvenlik çubuğu.',
    function:
      'Dar parçaların (özellikle 120 mm’den dar) bıçaktan sonuna kadar geçirilmesi sırasında elleri kesme bölgesinden uzak tutar.',
    meshName: 'part_push_stick',
    interactionType: 'toggle',
    defaultState: 'Yan saklama yuvasında',
    currentState: 'Yan saklama yuvasında',
    allowedStates: ['Yan yuvada saklı', 'Tabla üzerinde kullanım demonstrasyonu'],
    motionLimits: {},
    animation: 'demo_push_stick',
    dependencies: ['rip-fence', 'saw-blade'],
    safetyConditions: [
      'Paralel dayama ile bıçak arası 120 mm’den dar ise daima itme çubuğu kullanılmalıdır.',
      'İş bittikten sonra itme çubuğu daima makine üzerindeki yuvasına takılarak el altında tutulmalıdır.',
    ],
    learningObjective: 'Dar kesimlerde el güvenliğini korumak için itme çubuğunun ne zaman zorunlu olduğunu bilmek.',
    sourceURL: BOSCH_GTS_254_SPECS.officialManualUrl,
    manualPage: 's. 150 (İtme Çubuğu Kullanımı)',
    verificationStatus: 'VERIFIED',
    cameraFocus: {position: [-0.88, 0.88, 0.45], target: [-0.31, 0.69, 0.0]},
    technicalNote:
      'Sert polimer yapı, kazaen bıçağa temas etse dahi metal bir çubuk gibi tehlikeli fırlamaya yol açmaz.',
  },
  {
    id: 'dust-port',
    name: 'Arka Toz Emiş Bağlantısı (35 mm)',
    description:
      'Motor muhafazasının arka alt bölümünde konumlanan dairesel talaş tahliye çıkışı.',
    function:
      'Atölye süpürgesi veya talaş emiş hortumu bağlanarak kesim sırasında oluşan ince ahşap tozunun makine içinde birikmesini ve havaya karışmasını azaltır.',
    meshName: 'part_dust_port',
    interactionType: 'inspect',
    defaultState: 'Açık 35 mm bağlantı ağzı',
    currentState: 'Bağlantıya hazır',
    allowedStates: ['35 mm standart hortum bağlantısı'],
    motionLimits: {},
    animation: 'highlight_airflow',
    dependencies: ['saw-blade'],
    safetyConditions: [
      'Özellikle MDF, kayın ve meşe gibi ince toz üreten malzemelerde aktif toz emişi ve toz maskesi kullanılmalıdır.',
      'Toz çıkışını temizlerken makinenin fişini çekin ve elinizi asla bıçak altına sokmayın.',
    ],
    learningObjective: 'Talaş emişinin hem solunum sağlığı hem de motor soğutma ömrü açısından önemini kavramak.',
    sourceURL: BOSCH_GTS_254_SPECS.officialManualUrl,
    manualPage: 's. 147 (Toz / Talaş Emme)',
    verificationStatus: 'VERIFIED',
    cameraFocus: {position: [0.35, 0.82, -0.92], target: [0.0, 0.65, -0.28]},
    technicalNote:
      'Bosch Click & Clean sistemli elektrikli süpürgelerle doğrudan uyumlu 35 mm çıkış geometrisine sahiptir.',
  },
];

// LEVEL 2 — KEŞFET (5 interactive 3D part-finding missions)
export const GTS254_DISCOVERY_MISSIONS: DiscoveryMission[] = [
  {
    id: 'disc-1',
    targetPartId: 'rip-fence',
    prompt: 'Boyuna düz kesimlerde genişliği sabitleyen paralel dayamayı (rip fence) 3B model üzerinde bulup tıkla.',
    hint: 'Alüminyum tablanın sağ tarafında, ön cetvel rayı üzerinde kayan uzun kılavuz profiline bak.',
    successExplanation:
      'Doğru! Paralel dayama ön ve arka raylara kilitlenerek 545 mm genişliğe kadar bıçağa tam paralel kesim yapmanı sağlar.',
  },
  {
    id: 'disc-2',
    targetPartId: 'riving-knife',
    prompt: 'Kesilen ahşabın bıçağa kapanıp geri tepmesini (kickback) engelleyen ayırma kamasını işaretle.',
    hint: 'Testere bıçağının hemen arkasında, şeffaf koruyucuyu taşıyan kavisli çelik parçaya odaklan.',
    successExplanation:
      'Harika! Ayırma kaması kesim yarığını açık tutarak iş parçasının bıçağın arka dişlerine sıkışmasını önler.',
  },
  {
    id: 'disc-3',
    targetPartId: 'safety-switch',
    prompt: 'Elektrik kesintisinden sonra makinenin kendiliğinden çalışmasını engelleyen manyetik güvenlik şalterini bul.',
    hint: 'Ön gövdenin sol tarafında, kırmızı acil durdurma kapağına sahip şalter kutusuna bak.',
    successExplanation:
      'Doğru nokta! Sıfır gerilim korumalı bu şalter, geniş kırmızı kapağa tek dokunuşla acil kapatma sağlar.',
  },
  {
    id: 'disc-4',
    targetPartId: 'push-stick',
    prompt: '120 mm’den dar kesimlerde ellerini bıçaktan uzak tutmak için makine üzerinde saklanan itme çubuğunu bul.',
    hint: 'Makinenin sol yan gövdesine dönerek klipsli yuvada asılı duran güvenlik çubuğuna bak.',
    successExplanation:
      'Buldun! İtme çubuğu her zaman makinenin yan yuvasında hazır durur ve dar kesimlerde zorunlu güvenlik aracıdır.',
  },
  {
    id: 'disc-5',
    targetPartId: 'dust-port',
    prompt: 'Atölye süpürgesinin hortumunu bağlayacağın 35 mm arka toz emiş bağlantısını bul.',
    hint: 'Cihazı 180° döndürerek arka motor muhafazasının alt çıkışına bak.',
    successExplanation:
      'Tam isabet! Arka toz emiş çıkışı ince ahşap tozunu kaynağında çekerek görüşünü ve solunum güvenliğini korur.',
  },
];

// LEVEL 3 — ANLA (5 mechanical prediction questions with live 3D visual demonstration)
export const GTS254_PREDICT_QUESTIONS: PredictQuestion[] = [
  {
    id: 'pred-1',
    partId: 'bevel-lock',
    question:
      'Eğim kilidini açıp testere bıçağını 0° konumundan 45° sola yatırdığında maksimum kesme yüksekliği nasıl değişir?',
    options: [
      {
        id: 'a',
        label: '80 mm olarak aynı kalır, sadece açı değişir.',
        isCorrect: false,
        feedback:
          'Bıçak çapı sabit (254 mm) kaldığı için bıçak eğildiğinde dikey projeksiyonu kısalır; dolayısıyla 80 mm derinliğe ulaşamaz. Tekrar dene.',
      },
      {
        id: 'b',
        label: '80 mm’den 55 mm’ye düşer; bıçak, ayırma kaması ve üst koruyucu birlikte eğilir.',
        isCorrect: true,
        feedback:
          'Kesinlikle doğru! 45° eğimde maksimum kesme yüksekliği 55 mm olur ve ayırma kaması bıçakla hizasını koruyarak birlikte yatar.',
      },
      {
        id: 'c',
        label: 'Ayırma kaması dik kalırken yalnızca bıçak 45° yatar.',
        isCorrect: false,
        feedback:
          'Ayırma kaması dik kalsaydı bıçakla aynı düzlemde olmaz ve iş parçası takılırdı. İkisi tek şasi üzerinde birlikte eğilir.',
      },
    ],
    demoAction: {bladeHeight: 80, bladeTilt: 45, guardRaised: 0},
  },
  {
    id: 'pred-2',
    partId: 'table-extension',
    question:
      'Sağ teleskopik tabla uzatmasını dışarı çektiğinde makinede ne tür bir işlevsel değişim gerçekleşir?',
    options: [
      {
        id: 'a',
        label: 'Bıçak devri artar ve daha sert ağaçlar kesilir.',
        isCorrect: false,
        feedback:
          'Tabla uzatması mekanik bir destek ve ölçü genişletme elemanıdır; motor devri sabit 4.300 dev/dak kalır.',
      },
      {
        id: 'b',
        label: 'Sağ çalışma yüzeyi genişler ve paralel dayama 545 mm genişliğe kadar kesim yapabilir.',
        isCorrect: true,
        feedback:
          'Doğru tahmin! Çelik kızaklar üzerinde açılan uzatma, geniş panelleri dengeler ve 545 mm paralel kesim kapasitesini açar.',
      },
      {
        id: 'c',
        label: 'Gönye dayaması sol kanaldan sağ kanala otomatik geçer.',
        isCorrect: false,
        feedback:
          'Gönye dayaması manuel olarak T-kanalına takılır; sağ uzatma esas olarak paralel dayama ve büyük plaka desteği içindir.',
      },
    ],
    demoAction: {tableExtension: 240, fencePosition: 460, fenceLocked: true},
  },
  {
    id: 'pred-3',
    partId: 'height-handwheel',
    question:
      '18 mm kalınlığında bir huş kontrplak keseceksin. Bıçak yüksekliğini 80 mm tam açık bırakmak yerine yaklaşık 23 mm’ye ayarlamanın mekanik sonucu nedir?',
    options: [
      {
        id: 'a',
        label: 'Açıkta kalan diş alanı en aza iner, üstten temas riski azalır ve diş giriş açısı daha kontrollü olur.',
        isCorrect: true,
        feedback:
          'Doğru! Bıçağın iş parçasından yalnızca bir diş boyu (~3–6 mm) taşması hem güvenliği hem kesim kalitesini artırır.',
      },
      {
        id: 'b',
        label: 'Motor daha fazla zorlanır ve bıçak ısınır.',
        isCorrect: false,
        feedback:
          'Aksine, doğru yükseklikte dişler malzemeyi kontrollü açıyla kavrar; gereksiz 80 mm açıklık sadece tehlikeli açık bıçak yüzeyi oluşturur.',
      },
      {
        id: 'c',
        label: 'Üst şeffaf koruyucu bu yükseklikte çalışmaz.',
        isCorrect: false,
        feedback:
          'Şeffaf polikarbonat koruyucu her yükseklikte tabla üzerinde serbestçe oturur ve iş parçasıyla yükselir.',
      },
    ],
    demoAction: {bladeHeight: 23, bladeTilt: 0, guardRaised: 0},
  },
  {
    id: 'pred-4',
    partId: 'rip-fence',
    question:
      'Paralel dayamanın ön ucundaki eksantrik kilitleme kolunu aşağı bastırdığında ne olur?',
    options: [
      {
        id: 'a',
        label: 'Yalnızca ön rayı sıkar, arka uç serbestçe esner.',
        isCorrect: false,
        feedback:
          'Arka ucu serbest kalan bir dayama bıçağa doğru eğilip tehlikeli sıkışmaya (kickback) yol açar. GTS 254 çift uçlu sağlam kilitleme sağlar.',
      },
      {
        id: 'b',
        label: 'Dayama bıçak eksenine tam paralel biçimde sabitlenir ve kesim boyunca kaymaz.',
        isCorrect: true,
        feedback:
          'Doğru! Eksantrik kilit dayamayı ray üzerinde rijit biçimde sabitleyerek paralel kesim doğruluğu ve güvenliği sağlar.',
      },
      {
        id: 'c',
        label: 'Makinenin motor kilidi açılır ve bıçak dönmeye başlar.',
        isCorrect: false,
        feedback:
          'Dayama kilidi tamamen mekaniktir; motor yalnızca ön manyetik güvenlik şalteriyle kontrol edilir.',
      },
    ],
    demoAction: {fencePosition: 180, fenceLocked: true, tableExtension: 0},
  },
  {
    id: 'pred-5',
    partId: 'miter-gauge',
    question:
      'Bir çıtanın ucunu 30° açılı enine kesmek için gönye dayamasını 30°’ye çevirdiğinde hangi mekanik prensip işler?',
    options: [
      {
        id: 'a',
        label: 'İş parçası T-kanalında doğrusal ilerlerken bıçakla 30° açı yaparak temiz enine kesim oluşur.',
        isCorrect: true,
        feedback:
          'Harika! Gönye dayaması T-kanalını kılavuz alır ve parçayı kaydırmadan sabit açıyla bıçaktan geçirir.',
      },
      {
        id: 'b',
        label: 'Testere bıçağının kendisi yatay eksende 30° döner.',
        isCorrect: false,
        feedback:
          'Tezgâh testeresinde bıçak yatay dönmez; yalnızca dikey eğim (şev) yapar. Yatay açıyı gönye dayaması verir.',
      },
      {
        id: 'c',
        label: 'İş parçasının ucunu paralel dayamaya da yaslamak gerekir.',
        isCorrect: false,
        feedback:
          'Çok kritik güvenlik kuralı: Gönye dayamasıyla enine kesimde parçayı asla paralel dayamaya yaslama; kesilen parça sıkışıp fırlayabilir.',
      },
    ],
    demoAction: {miterAngle: 30, miterSlide: 30, fencePosition: 340},
  },
];

// LEVEL 4 — SANAL UYGULAMA (3 simulation setup scenarios + 3 fault detection tasks = 6 activities)
export const GTS254_PRACTICE_SCENARIOS: PracticeScenario[] = [
  {
    id: 'prac-sim-1',
    kind: 'simulation',
    title: 'Uygulama 1 · 18 mm Huş Kontrplak Boyuna Kesim Hazırlığı',
    brief:
      '18 mm kalınlığındaki bir huş kontrplaktan 120 mm genişliğinde düz (90°) bir şerit kesmek için makineyi enerjisiz konumda hazırla.',
    initialMachineState: {
      powerOn: false,
      bladeHeightMm: 72,
      bladeTiltDeg: 25,
      fencePositionMm: 280,
      fenceLocked: false,
      guardRaisedDeg: 30,
      tableExtensionMm: 0,
    },
    goalDescription:
      'Bıçak eğimini 0° yap, yüksekliği 21–26 mm aralığına indir, üst koruyucuyu 0° kapat, paralel dayamayı 115–125 mm aralığına getir ve kilitle.',
    hint: 'Alt kontrol panelinden bıçak eğimini 0°, yüksekliği ~23 mm, koruyucuyu 0° ve paralel dayamayı 120 mm (kilitli) olarak ayarla.',
    validate: (s) => {
      if (s.bladeTiltDeg !== 0) {
        return {
          passed: false,
          feedback: `Bıçak şu an ${s.bladeTiltDeg}° eğimli. Düz (90°) kesim için eğim açısını 0° konumuna getirmelisin.`,
        };
      }
      if (s.bladeHeightMm < 20 || s.bladeHeightMm > 28) {
        return {
          passed: false,
          feedback: `18 mm levha için bıçak yüksekliği ${s.bladeHeightMm} mm. Güvenli kesim için 21–26 mm aralığına (malzemeden 3–8 mm yukarı) ayarla.`,
        };
      }
      if (s.guardRaisedDeg > 2) {
        return {
          passed: false,
          feedback: 'Üst şeffaf bıçak koruyucu hâlâ kalkık! Kesim hazırlığında koruyucu mutlaka 0° kapalı konumda olmalıdır.',
        };
      }
      if (s.fencePositionMm < 115 || s.fencePositionMm > 125) {
        return {
          passed: false,
          feedback: `Paralel dayama ${s.fencePositionMm} mm’de. Hedef kesim genişliği olan 120 mm (±5 mm) ayarına getir.`,
        };
      }
      if (!s.fenceLocked) {
        return {
          passed: false,
          feedback: 'Ölçü doğru ancak paralel dayama kilitli değil! Kesim öncesi dayama kilidini mutlaka kapat.',
        };
      }
      return {
        passed: true,
        feedback:
          'Kusursuz hazırlık! Bıçak dik, yükseklik malzemeye uygun, koruyucu kapalı ve paralel dayama 120 mm’de kilitli.',
      };
    },
  },
  {
    id: 'prac-sim-2',
    kind: 'simulation',
    title: 'Uygulama 2 · 45° Şevli Mobilya Kenarı Ayarı',
    brief:
      '30 mm kalınlığındaki ceviz panoda 45° şevli (gönye kenar) kesim yapmak için bıçak açısını ve güvenli yüksekliği ayarla.',
    initialMachineState: {
      powerOn: false,
      bladeHeightMm: 15,
      bladeTiltDeg: 0,
      fencePositionMm: 180,
      fenceLocked: true,
      guardRaisedDeg: 0,
      tableExtensionMm: 0,
    },
    goalDescription:
      'Bıçak eğimini 45° yap, 30 mm panoyu 45° eğimde tam kesebilmek için bıçak yüksekliğini 45–55 mm aralığına yükselt ve koruyucuyu kapalı tut.',
    hint: '45° eğimde kesme yüksekliği azalır; 30 mm malzeme için bıçak yüksekliğini ~50 mm’ye çıkar ve eğimi 45° yap.',
    validate: (s) => {
      if (s.bladeTiltDeg < 44) {
        return {
          passed: false,
          feedback: `Eğim açısı şu an ${s.bladeTiltDeg}°. Şevli kesim için tam 45° değerine getir.`,
        };
      }
      if (s.bladeHeightMm < 44) {
        return {
          passed: false,
          feedback: `45° eğimde ${s.bladeHeightMm} mm ayarı 30 mm kalınlıktaki parçayı tam geçmeye yetmez. Yüksekliği 45–55 mm aralığına çıkar.`,
        };
      }
      if (s.guardRaisedDeg > 2) {
        return {
          passed: false,
          feedback: 'Üst bıçak koruyucu kapalı (0°) kalmalıdır.',
        };
      }
      return {
        passed: true,
        feedback:
          'Doğru ayar! 45° eğimde ayırma kaması ve koruyucu bıçakla birlikte yattı ve kesme derinliği 30 mm panoya uygun hale geldi.',
      };
    },
  },
  {
    id: 'prac-sim-3',
    kind: 'simulation',
    title: 'Uygulama 3 · Geniş Plaka (420 mm) İçin Teleskopik Tabla Kurulumu',
    brief:
      'Geniş bir dolap yan panelinden 420 mm genişliğinde paralel kesim yapmak için sağ tabla uzatmasını aç ve paralel dayamayı kur.',
    initialMachineState: {
      powerOn: false,
      bladeHeightMm: 32,
      bladeTiltDeg: 0,
      fencePositionMm: 140,
      fenceLocked: true,
      guardRaisedDeg: 0,
      tableExtensionMm: 0,
    },
    goalDescription:
      'Sağ tabla uzatmasını en az 180 mm dışarı çek, paralel dayamayı 410–430 mm aralığına taşı ve kilitle.',
    hint: 'Önce teleskopik tabla uzatmasını ≥ 180 mm aç, ardından dayama kilidini çözüp 420 mm konumuna getir ve yeniden kilitle.',
    validate: (s) => {
      if (s.tableExtensionMm < 180) {
        return {
          passed: false,
          feedback: `Sağ tabla uzatması henüz ${s.tableExtensionMm} mm açık. 420 mm plaka desteği için uzatmayı en az 180 mm çek.`,
        };
      }
      if (s.fencePositionMm < 410 || s.fencePositionMm > 430) {
        return {
          passed: false,
          feedback: `Paralel dayama ${s.fencePositionMm} mm’de. Hedef olan 420 mm (±10 mm) konumuna kaydır.`,
        };
      }
      if (!s.fenceLocked) {
        return {
          passed: false,
          feedback: 'Paralel dayamayı 420 mm konumunda kilitlemeyi unutma.',
        };
      }
      return {
        passed: true,
        feedback:
          'Mükemmel! Teleskopik uzatma panel ağırlığını güvenle taşırken paralel dayama 420 mm’de kilitlendi.',
      };
    },
  },
  {
    id: 'prac-fault-1',
    kind: 'fault_detection',
    title: 'Hata Tespiti 1 · Kesim Öncesi Güvenlik İhlalini Bul',
    brief:
      'Makine 18 mm levha kesimine hazırlanmış görünüyor ancak ciddi bir koruma eksiği var. 3B modelde hatalı konumdaki parçaya tıkla.',
    initialMachineState: {
      powerOn: false,
      bladeHeightMm: 24,
      bladeTiltDeg: 0,
      fencePositionMm: 160,
      fenceLocked: true,
      guardRaisedDeg: 42,
      tableExtensionMm: 0,
    },
    goalDescription: 'Model üzerinde tehlikeli/hatalı konumda bırakılmış parçayı tespit edip tıkla.',
    targetPartId: 'blade-guard',
    hint: 'Testere bıçağının üst kısmına yakından bak; bıçak dişleri korumasız mı kalmış?',
    validate: (_s, clickedPartId) => {
      if (clickedPartId === 'blade-guard') {
        return {
          passed: true,
          feedback:
            'Doğru tespit! Şeffaf üst bıçak koruyucu 42° yukarıda bırakılmış. Geçiş kesimlerinde koruyucu daima bıçağı örtecek şekilde kapalı olmalıdır.',
        };
      }
      return {
        passed: false,
        feedback:
          'Bu parça normal konumda. Bıçağın üstündeki şeffaf koruma elemanının açık kalıp kalmadığını kontrol et ve doğrudan ona tıkla.',
      };
    },
  },
  {
    id: 'prac-fault-2',
    kind: 'fault_detection',
    title: 'Hata Tespiti 2 · Dar Kesimde Unutulan Güvenlik Ekipmanı',
    brief:
      'Paralel dayama bıçaktan yalnızca 65 mm uzaklığa ayarlanmış (120 mm’den dar). Bu kesimde elleri korumak için mutlaka kullanılması gereken ancak hâlâ yuvasında duran parçayı 3B modelde bul ve tıkla.',
    initialMachineState: {
      powerOn: false,
      bladeHeightMm: 25,
      bladeTiltDeg: 0,
      fencePositionMm: 65,
      fenceLocked: true,
      guardRaisedDeg: 0,
      pushStickDocked: true,
      tableExtensionMm: 0,
    },
    goalDescription: 'Dar kesimlerde kullanılmak üzere yuvasından alınması gereken güvenlik parçasını tıkla.',
    targetPartId: 'push-stick',
    hint: 'Makinenin sol yan gövdesinde asılı duran ergonomik güvenlik çubuğunu bul.',
    validate: (_s, clickedPartId) => {
      if (clickedPartId === 'push-stick') {
        return {
          passed: true,
          feedback:
            'Tam isabet! 120 mm’den dar tüm boyuna kesimlerde elleri bıçaktan uzak tutmak için itme çubuğu (push stick) kullanımı zorunludur.',
        };
      }
      return {
        passed: false,
        feedback:
          'Bu parça doğru ayarlı. Paralel dayama 65 mm gibi dar bir aralıkta olduğunda ellerin yerine parçayı iten aracı makinenin sol yanında ara.',
      };
    },
  },
  {
    id: 'prac-fault-3',
    kind: 'fault_detection',
    title: 'Hata Tespiti 3 · Çift Dayama (Geri Tepme) Tehlikesi',
    brief:
      'Operatör gönye dayaması (miter gauge) ile enine kesim yapmak üzere ancak paralel dayama bıçağın hemen yanında bırakılmış. Enine kesimde iş parçasının sıkışıp geri tepmesine neden olacak hatalı parçaya tıkla.',
    initialMachineState: {
      powerOn: false,
      bladeHeightMm: 30,
      bladeTiltDeg: 0,
      fencePositionMm: 85,
      fenceLocked: true,
      guardRaisedDeg: 0,
      miterAngleDeg: 0,
      miterSlideMm: 10,
    },
    goalDescription: 'Gönye dayamasıyla enine kesim yapılırken uzaklaştırılması gereken parçayı tıkla.',
    targetPartId: 'rip-fence',
    hint: 'Kesilen parça bıçak ile hangi kılavuz arasına sıkışarak kullanıcıya fırlayabilir?',
    validate: (_s, clickedPartId) => {
      if (clickedPartId === 'rip-fence') {
        return {
          passed: true,
          feedback:
            'Doğru! Gönye dayamasıyla enine kesim yapılırken paralel dayama asla kılavuz/dayanak olarak bıçağın yanında bırakılmamalıdır; kopan parça sıkışıp yüksek hızla geri teper.',
        };
      }
      return {
        passed: false,
        feedback:
          'Tekrar düşün: Gönye dayaması enine kesim için doğru araçtır; tehlikeyi yaratan, sağ tarafta kesilen parçayı sıkıştıracak olan diğer dayamadır.',
      };
    },
  },
];

// LEVEL 5 — USTALIK SINAVI (4 safety & mastery questions → 5 + 5 + 6 + 4 = 20 total verified activities!)
export const GTS254_MASTERY_QUESTIONS: MasteryQuestion[] = [
  {
    id: 'exam-1',
    category: 'guvenlik',
    focusPartId: 'safety-switch',
    question:
      'Kesim sırasında atölyede aniden elektrik kesildi. Bosch GTS 254 üzerindeki manyetik güvenlik şalteri enerji geri geldiğinde nasıl davranır?',
    options: [
      {
        id: 'a',
        label: 'Makine kendiliğinden yeniden çalışmaz; yeşil başlatma (I) tuşuna bilinçli olarak tekrar basılması gerekir.',
        isCorrect: true,
        feedback:
          'Doğru! Sıfır gerilim (no-volt release) koruması, elektrik geri geldiğinde beklenmedik çalışmayı önleyen temel endüstriyel güvenlik sistemidir.',
      },
      {
        id: 'b',
        label: 'Bıçak düşük devirde otomatik olarak dönmeye başlar.',
        isCorrect: false,
        feedback:
          'Hayır, elektrik geri geldiğinde otomatik başlama ağır yaralanma riskidir. Manyetik şalter devreyi keser ve tekrar manuel başlatma ister.',
      },
      {
        id: 'c',
        label: 'Üst bıçak koruyucu otomatik kilitlenir ve fiş sökülmeden açılmaz.',
        isCorrect: false,
        feedback:
          'Koruyucu mekanik bir menteşedir; elektrik kesintisi koruması doğrudan manyetik şalter üzerinden sağlanır.',
      },
    ],
  },
  {
    id: 'exam-2',
    category: 'guvenlik',
    focusPartId: 'riving-knife',
    question:
      'Geri tepme (kickback) olayının tezgâh testeresinde gerçekleşmesinin temel mekanik nedeni nedir ve bunu en kritik şekilde hangi parça engeller?',
    options: [
      {
        id: 'a',
        label: 'Kesim yarığının bıçağın arka dişlerine sıkışıp parçayı yukarı ve kullanıcıya fırlatması; bunu ayırma kaması (riving knife) engeller.',
        isCorrect: true,
        feedback:
          'Kesinlikle doğru! Bıçağın arka dişleri yukarı doğru döner; ayırma kaması yarığı açık tutarak kerestenin bu dişlere temas etmesini önler.',
      },
      {
        id: 'b',
        label: 'Toz emiş hortumunun tıkanması; bunu arka toz portu engeller.',
        isCorrect: false,
        feedback:
          'Toz emişi görüş ve sağlık için önemlidir, ancak geri tepme doğrudan bıçağın arka dişlerinin iş parçasını kavramasıyla oluşur.',
      },
      {
        id: 'c',
        label: 'Tabla uzatmasının kapalı olması; bunu teleskopik ray engeller.',
        isCorrect: false,
        feedback:
          'Tabla uzatması büyük panelleri destekler, ancak geri tepmeyi önleyen birincil güvenlik elemanı bıçak arkasındaki ayırma kamasıdır.',
      },
    ],
  },
  {
    id: 'exam-3',
    category: 'senaryo',
    focusPartId: 'saw-blade',
    question:
      'Bosch GTS 254’te körelen 254 mm bıçağı değiştirmeden önce uygulaman gereken ilk ve vazgeçilmez güvenlik adımı hangisidir?',
    options: [
      {
        id: 'a',
        label: 'Şalterin kapalı olduğunu gözle kontrol etmek yeterlidir.',
        isCorrect: false,
        feedback:
          'Şalter kapalı olsa bile istemsiz bir temas riski vardır. Tüm bıçak ve ara plaka bakım işlemlerinde enerji fiziksel olarak kesilmelidir.',
      },
      {
        id: 'b',
        label: 'Şebeke fişini prizden tamamen çekmek, bıçağın durmasını beklemek ve koruyucu eldiven takmak.',
        isCorrect: true,
        feedback:
          'Doğru! Enerjisiz bırakma (fiş çekme) kuralı her bakım ve bıçak değişimi işleminin istisnasız ilk adımıdır.',
      },
      {
        id: 'c',
        label: 'Yalnızca yükseklik çarkını 0 mm’ye indirmek.',
        isCorrect: false,
        feedback:
          'Bıçağı indirmek enerjiyi kesmez ve ayrıca bıçak değişimi için bıçağın tam yukarı konumda (fiş çekiliyken) olması gerekir.',
      },
    ],
  },
  {
    id: 'exam-4',
    category: 'guvenlik',
    focusPartId: 'dust-port',
    question:
      'Tezgâh testeresinde çalışırken operatör duruş pozisyonu ve kişisel koruyucu donanım (KKD) açısından en güvenli uygulama hangisidir?',
    options: [
      {
        id: 'a',
        label: 'Bıçak hattının tam arkasında durmak ve bol kollu kumaş eldiven giymek.',
        isCorrect: false,
        feedback:
          'İki büyük risk! Dönen tezgâh testeresinde bol eldiven bıçağa kapılma riski yaratır ve bıçak hattının tam arkasında durmak olası geri tepme çizgisinde kalmaktır.',
      },
      {
        id: 'b',
        label: 'Bıçak kesim hattının hafif yan tarafında durmak; koruyucu gözlük, kulaklık, toz maskesi takmak ve dönen bıçakta eldiven/bol kıyafet kullanmamak.',
        isCorrect: true,
        feedback:
          'Mükemmel güvenlik farkındalığı! Geri tepme hattından kaçınan duruş ve doğru KKD seçimi atölye güvenliğinin temelidir.',
      },
      {
        id: 'c',
        label: 'Şeffaf koruyucuyu çıkarıp bıçağı daha net görerek serbest elle kesim yapmak.',
        isCorrect: false,
        feedback:
          'Serbest elle (dayamasız) kesim ve koruyucunun sökülmesi en yüksek kaza nedenidir. Her zaman uygun dayama ve koruyucu kullanılmalıdır.',
      },
    ],
  },
];
