import type {ProductEntry} from './catalog';
import {applyTypeControlOverrides} from './typeControlOverrides';
import {
  resolveSimulationProfile,
  type SimulationArchetype,
  type SimulationProfile,
} from '../engine/machineSimulationEngine';

export interface UniversalControlPoint {
  id: string;
  name: string;
  function: string;
  description: string;
  defaultState: string;
  safetyConditions: string[];
  dependencies: string[];
  cameraFocus: {
    position: [number, number, number];
    target: [number, number, number];
  };
}

export interface UniversalMachineState {
  primaryParam: number; // 0..100 (height, depth, speed, pressure, jaw)
  secondaryParam: number; // 0..45 (tilt, angle, oscillation, grit)
  guideParam: number; // 0..100 (fence, stop, alignment)
  guardRaisedDeg: number; // 0..45 (0 = safe closed, >0 = raised/open)
  guideLocked: boolean;
  explodedFactor: number;
}

export interface UniversalParamLabels {
  primaryLabel: string;
  primaryUnit: string;
  secondaryLabel: string;
  secondaryUnit: string;
  guideLabel: string;
  guideUnit: string;
  guardLabel: string;
}

export interface UniversalDiscoveryMission {
  id: string;
  targetPartId: string;
  prompt: string;
  hint: string;
}

export interface UniversalPredictOption {
  id: string;
  label: string;
  isCorrect: boolean;
  feedback: string;
}

export interface UniversalPredictQuestion {
  id: string;
  partId: string;
  question: string;
  demoAction: Partial<UniversalMachineState>;
  options: UniversalPredictOption[];
}

export interface UniversalPracticeScenario {
  id: string;
  kind: 'simulation' | 'fault';
  title: string;
  brief: string;
  hint: string;
  initialState: UniversalMachineState;
  faultPartId?: string;
  validate: (state: UniversalMachineState) => {passed: boolean; feedback: string};
}

export interface UniversalExamQuestion {
  id: string;
  question: string;
  options: UniversalPredictOption[];
}

export interface UniversalDeviceCurriculum {
  product: ProductEntry;
  profile: SimulationProfile;
  initialState: UniversalMachineState;
  paramLabels: UniversalParamLabels;
  controlPoints: UniversalControlPoint[];
  discoveryMissions: UniversalDiscoveryMission[];
  predictQuestions: UniversalPredictQuestion[];
  practiceScenarios: UniversalPracticeScenario[];
  examQuestions: UniversalExamQuestion[];
}

export const INITIAL_UNIVERSAL_STATE: UniversalMachineState = {
  primaryParam: 45,
  secondaryParam: 0,
  guideParam: 50,
  guardRaisedDeg: 0,
  guideLocked: true,
  explodedFactor: 0,
};

interface ArchetypeTemplate {
  paramLabels: UniversalParamLabels;
  parts: Array<{
    id: string;
    name: string;
    function: string;
    description: string;
    defaultState: string;
    safetyConditions: string[];
    dependencies: string[];
    cameraFocus: {position: [number, number, number]; target: [number, number, number]};
  }>;
  discoveries: Array<{targetPartId: string; prompt: (name: string) => string; hint: string}>;
  predictions: Array<{
    partId: string;
    question: (name: string) => string;
    demoAction: Partial<UniversalMachineState>;
    options: UniversalPredictOption[];
  }>;
  exam: Array<{
    question: (name: string) => string;
    options: UniversalPredictOption[];
  }>;
}

const ARCHETYPE_TEMPLATES: Record<SimulationArchetype, ArchetypeTemplate> = {
  rotary_blade_feed: {
    paramLabels: {
      primaryLabel: 'Kesme Derinliği / Yükseklik',
      primaryUnit: 'mm',
      secondaryLabel: 'Eğim Açısı',
      secondaryUnit: '°',
      guideLabel: 'Kılavuz Dayama',
      guideUnit: 'mm',
      guardLabel: 'Bıçak Koruyucu Açıklığı',
    },
    parts: [
      {
        id: 'active-head',
        name: 'Dairesel Kesici Bıçak',
        function: 'Ahşap malzemeyi yüksek devirde temiz keser.',
        description:
          'Karbür uçlu dairesel kesici disk, malzeme kalınlığından birkaç milimetre fazla çıkacak şekilde ayarlandığında en güvenli kesimi verir.',
        defaultState: 'Durgun (45 mm)',
        safetyConditions: [
          'Bıçak tam durmadan iş parçasına dokunma.',
          'Malzeme cinsine uygun diş sayısına sahip bıçak kullan.',
        ],
        dependencies: ['safety-guard', 'primary-adjust'],
        cameraFocus: {position: [0.95, 1.05, 0.95], target: [0, 0.56, 0]},
      },
      {
        id: 'safety-guard',
        name: 'Şeffaf Bıçak Koruyucu',
        function: 'Kesim boyunca bıçak dişlerini örter ve talaşı yönlendirir.',
        description:
          'Şeffaf polikarbonat koruyucu iş parçası ilerledikçe kendiliğinden yükselir ve kesim sonunda bıçağı yeniden kapatır.',
        defaultState: 'Kapalı (0°)',
        safetyConditions: [
          'Çalıştırmadan önce koruyucunun serbestçe hareket ettiğini kontrol et.',
          'Koruyucuyu yukarıda sabitleyerek kesim yapma.',
        ],
        dependencies: ['active-head'],
        cameraFocus: {position: [0.8, 1.15, 0.85], target: [0, 0.68, 0]},
      },
      {
        id: 'primary-adjust',
        name: 'Derinlik / Yükseklik Ayarı',
        function: 'Bıçağın ahşap içindeki kesim derinliğini belirler.',
        description:
          'Döner kol veya derinlik stoperi bıçağı yukarı-aşağı hareket ettirerek tam kesim veya kanal derinliğini hassasça ayarlar.',
        defaultState: '45 mm',
        safetyConditions: ['Ayarlamayı cihaz tamamen durgun ve enerjisizken yap.'],
        dependencies: ['active-head', 'secondary-adjust'],
        cameraFocus: {position: [0.65, 0.72, 1.1], target: [0, 0.42, 0.2]},
      },
      {
        id: 'secondary-adjust',
        name: 'Eğim (Gönye) Kilidi',
        function: '0° ile 45° arasında açılı pah ve gönye kesimleri sağlar.',
        description:
          'Bıçak gövdesini yana yatırarak 45° gönye birleştirmeleri mümkün kılar; kesim öncesi mutlaka kilitlenmelidir.',
        defaultState: '0° dik',
        safetyConditions: ['Açılı kesimde etkin kesim derinliğinin azaldığını unutma.'],
        dependencies: ['active-head', 'primary-adjust'],
        cameraFocus: {position: [0.75, 0.68, 1.05], target: [0.1, 0.42, 0.18]},
      },
      {
        id: 'guide-assembly',
        name: 'Paralel / Gönye Kılavuz',
        function: 'İş parçasını bıçağa paralel ve düz hatta yönlendirir.',
        description:
          'Kilitli dayama sistemi, iş parçasının kesim sırasında yalpalamasını ve geri tepme (kickback) riskini önler.',
        defaultState: 'Kilitli (50 mm)',
        safetyConditions: ['Kesime başlamadan önce dayama kilidinin sıkı olduğunu doğrula.'],
        dependencies: ['active-head', 'work-base'],
        cameraFocus: {position: [1.05, 1.1, 0.75], target: [0.22, 0.56, 0]},
      },
      {
        id: 'power-control',
        name: 'Emniyetli Güç Şalteri',
        function: 'Cihazı kontrollü başlatır ve acil durumda anında keser.',
        description:
          'İstem dışı çalışmayı engelleyen emniyet kilidi ve belirgin kırmızı durdurma yüzeyi ile hızlı müdahale sağlar.',
        defaultState: 'Kapalı (Güvenli)',
        safetyConditions: ['Aksesuar değişiminde enerjiyi veya aküyü tamamen ayır.'],
        dependencies: ['motor-body'],
        cameraFocus: {position: [-0.7, 0.72, 1.05], target: [-0.25, 0.42, 0.25]},
      },
      {
        id: 'motor-body',
        name: 'Motor Gövdesi ve Havalandırma',
        function: 'Kesici mile yüksek tork aktarır ve ısınmayı önler.',
        description:
          'Marka standardına uygun darbeye dayanıklı gövde ve soğutma kanalları sürekli atölye performansını korur.',
        defaultState: 'Soğuk / Beklemede',
        safetyConditions: ['Hava kanallarını talaş birikmesine karşı düzenli temizle.'],
        dependencies: ['power-control', 'dust-port'],
        cameraFocus: {position: [-1.15, 0.9, 0.85], target: [-0.15, 0.45, 0]},
      },
      {
        id: 'dust-port',
        name: 'Toz ve Talaş Emiş Çıkışı',
        function: 'Kesim sırasında oluşan talaşı atölye süpürgesine iletir.',
        description:
          'Arka taraftaki emiş bağlantısı görüş hattını temiz tutar ve ince ahşap tozunun havaya yayılmasını azaltır.',
        defaultState: 'Açık Bağlantı',
        safetyConditions: ['Uzun kesimlerde mutlaka toz emiş hortumu bağla.'],
        dependencies: ['active-head', 'safety-guard'],
        cameraFocus: {position: [0.45, 0.85, -1.2], target: [0, 0.46, -0.26]},
      },
    ],
    discoveries: [
      {
        targetPartId: 'power-control',
        prompt: (n) => `${n} üzerinde acil durumda enerjiyi kesen emniyetli güç şalterini bul.`,
        hint: 'Ön kontrol yüzeyindeki belirgin kırmızı/yeşil anahtara odaklan.',
      },
      {
        targetPartId: 'safety-guard',
        prompt: () => 'Kesim boyunca dönen bıçağı örten şeffaf üst koruyucuyu işaretle.',
        hint: 'Kesici diskin hemen üstünde şeffaf kapak olarak konumlanır.',
      },
      {
        targetPartId: 'guide-assembly',
        prompt: () => 'İş parçasının düz ilerlemesini sağlayan kılavuz dayamayı bul.',
        hint: 'Tabla üzerinde paralel uzanan ve kilitlenebilen alüminyum raydır.',
      },
      {
        targetPartId: 'primary-adjust',
        prompt: () => 'Kesme derinliğini veya bıçak yüksekliğini ayarlayan mekanizmayı bul.',
        hint: 'Ön gövdedeki yükseklik/derinlik ayar koluna bak.',
      },
      {
        targetPartId: 'dust-port',
        prompt: () => 'Modelin arka tarafındaki talaş emiş çıkışını keşfet.',
        hint: 'Kamerayı arka açıya çevirip silindirik emiş borusuna tıkla.',
      },
    ],
    predictions: [
      {
        partId: 'secondary-adjust',
        question: () => 'Bıçak eğim açısını 0° konumundan 45° konumuna getirdiğinde ne değişir?',
        demoAction: {secondaryParam: 45, primaryParam: 60},
        options: [
          {
            id: 'a',
            label: 'Etkin dikey kesim derinliği azalır ve bıçak 45° gönye kesimi yapar.',
            isCorrect: true,
            feedback: 'Doğru! Eğim arttıkça bıçağın dikey yüksekliği cos(45°) oranında azalır.',
          },
          {
            id: 'b',
            label: 'Motor devri otomatik olarak iki katına çıkar.',
            isCorrect: false,
            feedback: 'Hayır, eğim açısı motor devrini değil bıçak açısını ve dikey derinliği değiştirir.',
          },
          {
            id: 'c',
            label: 'Toz emiş çıkışı kapanır.',
            isCorrect: false,
            feedback: 'Toz emiş hattı eğim açısıyla kapanmaz.',
          },
        ],
      },
      {
        partId: 'safety-guard',
        question: () => 'Ahşap parça kesim hattına girdiğinde şeffaf üst koruyucu nasıl davranmalıdır?',
        demoAction: {guardRaisedDeg: 0, primaryParam: 50},
        options: [
          {
            id: 'a',
            label: 'Parça üzerinden yumuşakça yükselir, kesim bitince kendiliğinden kapanır.',
            isCorrect: true,
            feedback: 'Harika! Serbest çalışan koruyucu parça geçerken açılır ve sonra bıçağı tekrar örter.',
          },
          {
            id: 'b',
            label: 'Kesimden önce tamamen sökülüp kenara bırakılmalıdır.',
            isCorrect: false,
            feedback: 'Koruyucuyu sökmek en yaygın ve tehlikeli atölye hatasıdır.',
          },
          {
            id: 'c',
            label: 'Bıçakla birlikte dönerek talaş iter.',
            isCorrect: false,
            feedback: 'Koruyucu dönmez; mafsalı üzerinde yalnızca yukarı-aşağı salınır.',
          },
        ],
      },
      {
        partId: 'guide-assembly',
        question: () => 'Kılavuz dayama kilidi gevşek bırakılarak kesim yapılırsa en büyük risk nedir?',
        demoAction: {guideLocked: true, guideParam: 60},
        options: [
          {
            id: 'a',
            label: 'Dayama kayarak parçayı bıçağa sıkıştırır ve geri tepmeye yol açar.',
            isCorrect: true,
            feedback: 'Kesinlikle! Dayama kesim öncesi mutlaka kilitli konumda doğrulanmalıdır.',
          },
          {
            id: 'b',
            label: 'Ahşap daha pürüzsüz kesilir.',
            isCorrect: false,
            feedback: 'Gevşek dayama hem ölçüyü bozar hem de ciddi sıkışma riski doğurur.',
          },
          {
            id: 'c',
            label: 'Bıçak soğutması artar.',
            isCorrect: false,
            feedback: 'Aksine sürtünme ve yanma izi artar.',
          },
        ],
      },
      {
        partId: 'primary-adjust',
        question: () => '20 mm kalınlığında bir huş kontraplak keserken en ideal bıçak yüksekliği nedir?',
        demoAction: {primaryParam: 28, secondaryParam: 0},
        options: [
          {
            id: 'a',
            label: 'Malzeme kalınlığından yaklaşık 5–10 mm yukarıda (25–30 mm).',
            isCorrect: true,
            feedback: 'Doğru! Gereksiz bıçak çıkıntısını azaltmak hem güvenliği hem kesim kalitesini artırır.',
          },
          {
            id: 'b',
            label: 'Her zaman en yüksek limit olan 100 mm seviyesinde.',
            isCorrect: false,
            feedback: 'Gereksiz yüksek bıçak açıkta kalan diş alanını büyüterek riski artırır.',
          },
          {
            id: 'c',
            label: 'Malzemenin yarısı kadar (10 mm).',
            isCorrect: false,
            feedback: '10 mm yükseklik 20 mm parçayı boydan boya kesemez.',
          },
        ],
      },
      {
        partId: 'dust-port',
        question: () => 'Arka toz emiş portuna atölye süpürgesi bağlamak neden önemlidir?',
        demoAction: {explodedFactor: 0},
        options: [
          {
            id: 'a',
            label: 'Kesim çizgisini açık tutar, motoru korur ve solunum güvenliğini destekler.',
            isCorrect: true,
            feedback: 'Doğru! Temiz hava ve açık görüş hassas ahşap işçiliğinin temelidir.',
          },
          {
            id: 'b',
            label: 'Bıçağın eğim açısını otomatik sıfırlar.',
            isCorrect: false,
            feedback: 'Toz emiş sistemi yalnızca talaş tahliyesi yapar.',
          },
          {
            id: 'c',
            label: 'Cihazın elektrik tüketimini sıfırlar.',
            isCorrect: false,
            feedback: 'Emiş bağlantısı temizlik ve güvenlik içindir.',
          },
        ],
      },
    ],
    exam: [
      {
        question: (n) => `${n} üzerinde bıçak değişimi veya derinlik bakımı yapmadan önce ilk adım ne olmalıdır?`,
        options: [
          {
            id: 'a',
            label: 'Cihazı kapatıp fişini veya aküsünü tamamen ayırmak.',
            isCorrect: true,
            feedback: 'Doğru! Her mekanik müdahale enerjisiz ortamda başlar.',
          },
          {
            id: 'b',
            label: 'Yalnızca koruyucuyu yukarı kaldırmak yeterlidir.',
            isCorrect: false,
            feedback: 'Enerji bağlıyken bıçak bölgesine kesinlikle el uzatılmaz.',
          },
          {
            id: 'c',
            label: 'Cihazı düşük devirde bırakmak.',
            isCorrect: false,
            feedback: 'Çalışır veya enerjili makinede bakım yapılmaz.',
          },
        ],
      },
      {
        question: () => 'Dar parça kesiminde elleri kesici hattan uzak tutmanın en güvenli yolu nedir?',
        options: [
          {
            id: 'a',
            label: 'İtme çubuğu veya destek bloğu kullanmak.',
            isCorrect: true,
            feedback: 'Mükemmel! İtme çubuğu elleri bıçak bölgesinden güvenle uzaklaştırır.',
          },
          {
            id: 'b',
            label: 'Kalın kumaş eldiven takıp bıçağa yaklaşmak.',
            isCorrect: false,
            feedback: 'Dönen kesici makinelerde eldiven bıçağa dolanma riski yaratır.',
          },
          {
            id: 'c',
            label: 'Parçayı tek elle hızlıca itmek.',
            isCorrect: false,
            feedback: 'Kontrolsüz hız geri tepmeye yol açar.',
          },
        ],
      },
      {
        question: () => 'Kesim sırasında iş parçası bıçak ile kılavuz arasında sıkışırsa ne yapılmalıdır?',
        options: [
          {
            id: 'a',
            label: 'Gücü derhal kesip bıçak tamamen durana kadar beklemek.',
            isCorrect: true,
            feedback: 'Doğru! Makine tamamen durmadan sıkışan parça geri çekilmez.',
          },
          {
            id: 'b',
            label: 'Parçayı güç uygulayarak geri çekmek.',
            isCorrect: false,
            feedback: 'Dönen bıçakta parçayı geri çekmek şiddetli fırlamaya neden olabilir.',
          },
          {
            id: 'c',
            label: 'Eğim kilidini çalışırken gevşetmek.',
            isCorrect: false,
            feedback: 'Çalışan makinede hiçbir kilit gevşetilmez.',
          },
        ],
      },
      {
        question: () => 'Aşağıdaki kişisel koruyucu donanım kombinasyonlarından hangisi ahşap kesimi için uygundur?',
        options: [
          {
            id: 'a',
            label: 'Koruyucu gözlük, kulak koruyucu ve toz maskesi (bol kıyafetsiz).',
            isCorrect: true,
            feedback: 'Tebrikler! Göz, işitme ve solunum koruması temel atölye standardıdır.',
          },
          {
            id: 'b',
            label: 'Bol kollu hırka, sarkık kolye ve açık saç.',
            isCorrect: false,
            feedback: 'Sarkık giysi ve aksesuarlar dönen parçalara takılabilir.',
          },
          {
            id: 'c',
            label: 'Hiçbir koruyucuya gerek yoktur.',
            isCorrect: false,
            feedback: 'Uçuşan talaş ve yüksek ses her zaman koruyucu ekipman gerektirir.',
          },
        ],
      },
    ],
  },

  continuous_band_feed: {
    paramLabels: {
      primaryLabel: 'Üst Kılavuz Yüksekliği',
      primaryUnit: 'mm',
      secondaryLabel: 'Tabla Eğimi',
      secondaryUnit: '°',
      guideLabel: 'Paralel Dayama',
      guideUnit: 'mm',
      guardLabel: 'Bant / Şerit Koruyucu',
    },
    parts: [
      {
        id: 'active-head',
        name: 'Sürekli Şerit / Zımpara Bandı',
        function: 'Kasnaklar arasında sürekli dönerek kavisli veya düz kesim/aşındırma yapar.',
        description:
          'İnce şerit yapısı sayesinde hem kavisli şekillendirme hem de düşük talaş kayıplı boyuna dilme olanağı tanır.',
        defaultState: 'Gerili ve Durgun',
        safetyConditions: ['Şerit gerginliği gevşekken makineyi çalıştırma.'],
        dependencies: ['primary-adjust', 'safety-guard'],
        cameraFocus: {position: [0.95, 1.05, 1.0], target: [0, 0.62, 0]},
      },
      {
        id: 'safety-guard',
        name: 'Kasnak ve Şerit Koruma Kapağı',
        function: 'Dönen kasnakları ve şerit hattını operatörden izole eder.',
        description:
          'Üst ve alt kasnak kapakları kapalı kilitli konumda olmadan çalışma başlatılmamalıdır.',
        defaultState: 'Kapalı (0°)',
        safetyConditions: ['Kapaklar tam kilitlenmeden enerji verme.'],
        dependencies: ['active-head'],
        cameraFocus: {position: [-0.95, 1.1, 0.9], target: [-0.1, 0.72, 0]},
      },
      {
        id: 'primary-adjust',
        name: 'Üst Kılavuz ve Gerdirme Kolu',
        function: 'Şerit sapmasını önler ve iş parçası yüksekliğine göre indirilir.',
        description:
          'Üst bıçak kılavuzu iş parçasının yalnızca 5–10 mm üzerinde konumlandırılarak açık şerit boyunu minimumda tutar.',
        defaultState: '45 mm',
        safetyConditions: ['Kılavuz yüksekliğini parça kalınlığına yaklaştır.'],
        dependencies: ['active-head'],
        cameraFocus: {position: [0.75, 1.15, 0.85], target: [0.05, 0.82, 0]},
      },
      {
        id: 'secondary-adjust',
        name: 'Tabla Eğim Mekanizması',
        function: 'Çalışma tablasını 0°–45° arasında eğimli kesimler için yatırır.',
        description:
          'Döküm veya alüminyum çalışma tablasının altındaki dişli segment açılı kesimlerde hassas destek sunar.',
        defaultState: '0° Yatay',
        safetyConditions: ['Eğim sonrası sabitleme topuzunu sıkılaştır.'],
        dependencies: ['guide-assembly'],
        cameraFocus: {position: [0.95, 0.72, 1.0], target: [0.08, 0.48, 0]},
      },
      {
        id: 'guide-assembly',
        name: 'Paralel / Gönye Dayaması',
        function: 'Düz dilme ve tekrarlı şerit kesimlerinde rehberlik eder.',
        description:
          'Tabla kenar rayına kilitlenen alüminyum siper, şerit sapmasını (drift) dengeleyerek düzgün dilimler üretir.',
        defaultState: 'Kilitli (50 mm)',
        safetyConditions: ['Kesim öncesi dayama kilidini kontrol et.'],
        dependencies: ['active-head', 'secondary-adjust'],
        cameraFocus: {position: [1.05, 0.98, 0.75], target: [0.18, 0.54, 0]},
      },
      {
        id: 'power-control',
        name: 'Emniyetli Açma/Kapama Şalteri',
        function: 'Makineyi başlatır ve acil durdurma kapağıyla enerjiyi keser.',
        description:
          'Düşük voltaj korumalı şalter, elektrik kesilip geri geldiğinde cihazın kendiliğinden çalışmasını engeller.',
        defaultState: 'Kapalı',
        safetyConditions: ['Acil durdurma kapağının önünü açık tut.'],
        dependencies: ['motor-body'],
        cameraFocus: {position: [-0.85, 0.78, 1.05], target: [-0.22, 0.48, 0.16]},
      },
      {
        id: 'motor-body',
        name: 'Tahrik Motoru ve Gövde Sütunu',
        function: 'Alt kasnağa tork iletir ve şerit gerginliğini taşır.',
        description:
          'Rijit C-tipi çelik gövde, yüksek şerit gerginliği altında esnemeyi önleyerek kesim doğruluğunu korur.',
        defaultState: 'Beklemede',
        safetyConditions: ['Cihazı düz ve sarsıntısız zemine sabitle.'],
        dependencies: ['power-control', 'dust-port'],
        cameraFocus: {position: [-1.15, 0.85, 0.85], target: [-0.2, 0.5, 0]},
      },
      {
        id: 'dust-port',
        name: 'Alt Talaş Emiş Çıkışı',
        function: 'Şeridin aşağı çektiği ince talaşı doğrudan emiş sistemine aktarır.',
        description:
          'Alt kasnak haznesinde biriken talaşı uzaklaştırarak kasnak lastiklerinin temiz kalmasını sağlar.',
        defaultState: 'Bağlantıya Hazır',
        safetyConditions: ['Talaş birikmesini önlemek için emiş hortumu kullan.'],
        dependencies: ['active-head'],
        cameraFocus: {position: [0.55, 0.6, -1.18], target: [-0.08, 0.34, -0.22]},
      },
    ],
    discoveries: [
      {
        targetPartId: 'primary-adjust',
        prompt: (n) => `${n} üzerinde üst kılavuz ve şerit gerdirme mekanizmasını bul.`,
        hint: 'Çalışma tablasının yukarısında şeridi yönlendiren kılavuz sütununa bak.',
      },
      {
        targetPartId: 'safety-guard',
        prompt: () => 'Kasnakları ve şerit hattını koruyan yan kapağı işaretle.',
        hint: 'Gövdenin üst ve yan tarafındaki ana koruma kapağıdır.',
      },
      {
        targetPartId: 'guide-assembly',
        prompt: () => 'Düz dilme işlemlerinde kullanılan paralel dayamayı bul.',
        hint: 'Çalışma tablasının sağ tarafındaki alüminyum raydır.',
      },
      {
        targetPartId: 'power-control',
        prompt: () => 'Acil durdurma özellikli güç şalterini göster.',
        hint: 'Gövde sütununun ön-sol tarafındaki anahtar kutusudur.',
      },
      {
        targetPartId: 'dust-port',
        prompt: () => 'Arka alt bölümdeki talaş emiş portunu bul.',
        hint: 'Modeli arkaya çevirip alt kasnak çıkışına tıkla.',
      },
    ],
    predictions: [
      {
        partId: 'primary-adjust',
        question: () => 'Üst şerit kılavuzu iş parçasından çok yüksekte bırakılırsa ne olur?',
        demoAction: {primaryParam: 25},
        options: [
          {
            id: 'a',
            label: 'Şerit kesim sırasında esner, kesim eğrilir ve açıkta kalan diş riski artar.',
            isCorrect: true,
            feedback: 'Doğru! Üst kılavuz her zaman iş parçasının hemen üzerinde (5–10 mm) olmalıdır.',
          },
          {
            id: 'b',
            label: 'Kesim hızı iki katına çıkar.',
            isCorrect: false,
            feedback: 'Yüksek kılavuz hızı artırmaz, şerit kararlılığını düşürür.',
          },
          {
            id: 'c',
            label: 'Tabla otomatik olarak eğilir.',
            isCorrect: false,
            feedback: 'Üst kılavuz tabla açısını etkilemez.',
          },
        ],
      },
      {
        partId: 'secondary-adjust',
        question: () => 'Çalışma tablası 30° eğildiğinde şerit nasıl bir kesim yapar?',
        demoAction: {secondaryParam: 30},
        options: [
          {
            id: 'a',
            label: 'Şerit dikey kalır, eğilen tabla sayesinde 30° pahlı kesim oluşur.',
            isCorrect: true,
            feedback: 'Kesinlikle! Şerit makinelerinde açı şeridi değil tablayı eğerek verilir.',
          },
          {
            id: 'b',
            label: 'Üst kasnak yana yatar.',
            isCorrect: false,
            feedback: 'Kasnaklar sabit düzlemdedir, tabla eğilir.',
          },
          {
            id: 'c',
            label: 'Şerit ters yönde dönmeye başlar.',
            isCorrect: false,
            feedback: 'Tabla açısı dönüş yönünü değiştirmez.',
          },
        ],
      },
      {
        partId: 'active-head',
        question: () => 'Şerit testere kesiminde kesme kuvvetinin yönü nereye doğrudur?',
        demoAction: {primaryParam: 40, guideLocked: true},
        options: [
          {
            id: 'a',
            label: 'Aşağı doğru, parçayı tablaya bastıracak yönde.',
            isCorrect: true,
            feedback: 'Doğru! Aşağı yönlü kesim geri tepme riskini ciddi ölçüde azaltır.',
          },
          {
            id: 'b',
            label: 'Yukarı doğru, parçayı havaya kaldıracak yönde.',
            isCorrect: false,
            feedback: 'Şerit dişleri aşağı bakar ve parçayı tablaya bastırır.',
          },
          {
            id: 'c',
            label: 'Yalnızca sağa doğru.',
            isCorrect: false,
            feedback: 'Kesme hareketi dikey aşağı yönlüdür.',
          },
        ],
      },
      {
        partId: 'safety-guard',
        question: () => 'İş bitiminde şerit gerginliği uzun süre kullanılmayacaksa ne yapılması önerilir?',
        demoAction: {guardRaisedDeg: 0},
        options: [
          {
            id: 'a',
            label: 'Enerji kesildikten sonra şerit gerginliğini gevşeterek kasnak lastiklerini korumak.',
            isCorrect: true,
            feedback: 'Harika bilgi! Gerginliği boşaltmak kasnak lastiklerinin düzleşmesini önler.',
          },
          {
            id: 'b',
            label: 'Gerginliği sonuna kadar sıkmak.',
            isCorrect: false,
            feedback: 'Aşırı sürekli gerilim şerit ve lastik ömrünü kısaltır.',
          },
          {
            id: 'c',
            label: 'Koruyucu kapağı açık bırakmak.',
            isCorrect: false,
            feedback: 'Koruyucu kapak kapalı tutulmalıdır.',
          },
        ],
      },
      {
        partId: 'guide-assembly',
        question: () => 'Dar ve sıkı kavisli bir şekil keserken paralel dayama nasıl kullanılmalıdır?',
        demoAction: {guideParam: 80},
        options: [
          {
            id: 'a',
            label: 'Kavisli kesimde serbest dönüş alanı için paralel dayama uzaklaştırılır veya sökülür.',
            isCorrect: true,
            feedback: 'Doğru! Paralel dayama yalnızca düz boyuna kesimlerde kullanılır.',
          },
          {
            id: 'b',
            label: 'Dayama şeride yapışık kilitlenir.',
            isCorrect: false,
            feedback: 'Kavisli kesimde dayama parçanın dönmesini engeller.',
          },
          {
            id: 'c',
            label: 'Dayama kesim sırasında elle kaydırılır.',
            isCorrect: false,
            feedback: 'Kesim sırasında dayama hareket ettirilmez.',
          },
        ],
      },
    ],
    exam: [
      {
        question: (n) => `${n} ile kavisli kesim yaparken uzun kesimden geri çıkmak gerekirse en güvenli yöntem nedir?`,
        options: [
          {
            id: 'a',
            label: 'Önce rahatlatma kesimleri yapmak veya makineyi durdurup geri çekmek.',
            isCorrect: true,
            feedback: 'Doğru! Çalışırken geri çekmek şeridi kasnaktan çıkarabilir.',
          },
          {
            id: 'b',
            label: 'Makine çalışırken parçayı hızla geriye asılmak.',
            isCorrect: false,
            feedback: 'Şerit kasnaktan sıyrılıp kopabilir.',
          },
          {
            id: 'c',
            label: 'Üst kılavuzu yukarı kaldırmak.',
            isCorrect: false,
            feedback: 'Kılavuz çalışırken ayarlanmaz.',
          },
        ],
      },
      {
        question: () => 'Şerit/bant koruma kapakları ne zaman açılabilir?',
        options: [
          {
            id: 'a',
            label: 'Yalnızca güç kesilip hareket tamamen durduktan sonra.',
            isCorrect: true,
            feedback: 'Doğru! Hareketli kasnaklar açıkken kesinlikle yaklaşma.',
          },
          {
            id: 'b',
            label: 'Şerit hizasını görmek için tam devirde.',
            isCorrect: false,
            feedback: 'Çok tehlikelidir; kapaklar kapalı olmalıdır.',
          },
          {
            id: 'c',
            label: 'Yavaşlarken elle durdurmak için.',
            isCorrect: false,
            feedback: 'Dönen kasnak veya şerit asla elle frenlenmez.',
          },
        ],
      },
      {
        question: () => 'Yuvarlak bir kütük veya silindirik ahşap keserken ne gerekir?',
        options: [
          {
            id: 'a',
            label: 'Parçanın dönmesini önleyen V-blok veya sabitleme kızağı kullanmak.',
            isCorrect: true,
            feedback: 'Doğru! Desteksiz silindir parça şerit temasında aniden dönebilir.',
          },
          {
            id: 'b',
            label: 'Çıplak elle sıkıca bastırmak yeterlidir.',
            isCorrect: false,
            feedback: 'Yuvarlak parça dişlere kapılıp aniden fırlayabilir.',
          },
          {
            id: 'c',
            label: 'Tablayı 45° eğmek.',
            isCorrect: false,
            feedback: 'Eğimli tabla silindir parçayı daha da kayganlaştırır.',
          },
        ],
      },
      {
        question: () => 'Kesim hattına parmaklarınızın doğrudan hizalanması neden sakıncalıdır?',
        options: [
          {
            id: 'a',
            label: 'Ahşap aniden yarıldığında eller şeride doğru kayabilir; eller yan tarafta tutulmalıdır.',
            isCorrect: true,
            feedback: 'Mükemmel! İtme kuvveti şerit hattının iki yanından uygulanır.',
          },
          {
            id: 'b',
            label: 'Toz emişini engeller.',
            isCorrect: false,
            feedback: 'Asıl tehlike elin kesim hattına kaymasıdır.',
          },
          {
            id: 'c',
            label: 'Motoru aşırı ısıtır.',
            isCorrect: false,
            feedback: 'El konumu doğrudan kesilme güvenliğiyle ilgilidir.',
          },
        ],
      },
    ],
  },

  reciprocating_stroke: {
    paramLabels: {
      primaryLabel: 'Strok Hızı / Derinlik',
      primaryUnit: '%',
      secondaryLabel: 'Taban Eğim Açısı',
      secondaryUnit: '°',
      guideLabel: 'Pandül / Kılavuz Ayarı',
      guideUnit: '%',
      guardLabel: 'Talaş Koruyucu Siper',
    },
    parts: [
      {
        id: 'active-head',
        name: 'İleri-Geri Bıçak Mili',
        function: 'Yüksek frekanslı dikey/yatay strok hareketiyle hassas kesim yapar.',
        description:
          'Aletsiz hızlı kilitlenen bıçak mili, ahşap kalınlığına ve kavis yarıçapına uygun bıçaklarla çalışır.',
        defaultState: 'Durgun',
        safetyConditions: ['Bıçak tam durmadan tabanı parçadan kaldırma.'],
        dependencies: ['safety-guard', 'primary-adjust'],
        cameraFocus: {position: [0.95, 0.9, 0.95], target: [0.18, 0.44, 0]},
      },
      {
        id: 'safety-guard',
        name: 'Şeffaf Talaş ve Parmak Siperi',
        function: 'Bıçak önünü korur ve kesim çizgisini görünür kılar.',
        description:
          'İndirilmiş şeffaf ön siper talaş sıçramasını ve bıçağa istemsiz teması engeller.',
        defaultState: 'Kapalı (0°)',
        safetyConditions: ['Kesim sırasında siperi kapalı konumda tut.'],
        dependencies: ['active-head'],
        cameraFocus: {position: [0.85, 0.95, 0.9], target: [0.22, 0.48, 0]},
      },
      {
        id: 'primary-adjust',
        name: 'Elektronik Strok Hızı Ayarı',
        function: 'Malzemeye göre dakika başına vuruş sayısını ayarlar.',
        description:
          'Yumuşak ahşapta yüksek strok, hassas kaplamalı levhalarda kontrollü orta hız seçimi temiz kenar sağlar.',
        defaultState: '%45 Hız',
        safetyConditions: ['Hız ayarını kesime başlamadan önce belirle.'],
        dependencies: ['active-head', 'power-control'],
        cameraFocus: {position: [0.45, 0.92, 1.05], target: [0, 0.56, 0.12]},
      },
      {
        id: 'secondary-adjust',
        name: 'Eğim Ayarlı Taban Plakası',
        function: '0°–45° gönye kesimleri için çelik/alüminyum tabanı yatırır.',
        description:
          'Taban plakası iş parçası yüzeyine tam temas ederek titreşimi sönümler ve düzgün kesim sağlar.',
        defaultState: '0° Düz',
        safetyConditions: ['Kesim boyunca taban plakasını ahşaba sıkıca bastır.'],
        dependencies: ['active-head'],
        cameraFocus: {position: [0.95, 0.65, 0.95], target: [0.05, 0.32, 0]},
      },
      {
        id: 'guide-assembly',
        name: 'Pandül (Salınım) ve Kılavuz',
        function: 'Bıçağa ileri salınım ekleyerek kesim hızını veya hassasiyetini belirler.',
        description:
          'Pandül 0 konumunda en temiz ve kıymıksız kesim, yüksek pandülde ise hızlı kaba ahşap kesimi elde edilir.',
        defaultState: 'Kilitli (%50)',
        safetyConditions: ['Sıkı kavislerde pandül kademesini sıfıra indir.'],
        dependencies: ['active-head'],
        cameraFocus: {position: [0.78, 0.85, -0.92], target: [0.1, 0.46, -0.05]},
      },
      {
        id: 'power-control',
        name: 'Emniyetli Tetik ve Kilit',
        function: 'Kontrollü başlatma ve anında durdurma sağlar.',
        description:
          'Ergonomik tutma kolu üzerindeki tetik bırakıldığında bıçak hareketini hızla sonlandırır.',
        defaultState: 'Kapalı',
        safetyConditions: ['Cihazı elden bırakırken tetik kilidini açık bırakma.'],
        dependencies: ['motor-body'],
        cameraFocus: {position: [-0.75, 0.95, 0.95], target: [-0.08, 0.62, 0]},
      },
      {
        id: 'motor-body',
        name: 'Ergonomik Gövde ve Tutma Kolu',
        function: 'Düşük titreşimle tek veya çift el yönlendirme sunar.',
        description:
          'Yumuşak kavrama yüzeyli gövde, kavisli kesimlerde kesim çizgisini rahatça takip etmeni sağlar.',
        defaultState: 'Beklemede',
        safetyConditions: ['İş parçasını daima işkence ile tezgâha sabitle.'],
        dependencies: ['power-control', 'dust-port'],
        cameraFocus: {position: [-1.1, 0.88, 0.85], target: [-0.12, 0.52, 0]},
      },
      {
        id: 'dust-port',
        name: 'Arka Talaş Emiş Adaptörü',
        function: 'Kesim çizgisindeki ince talaşı süpürgeye çeker.',
        description:
          'Taban arkasındaki kanal sayesinde kalem çizgisi talaş altında kaybolmadan net görünür.',
        defaultState: 'Açık',
        safetyConditions: ['İç mekân kesimlerinde emiş adaptörünü kullan.'],
        dependencies: ['motor-body'],
        cameraFocus: {position: [-0.95, 0.72, -0.85], target: [-0.32, 0.42, 0]},
      },
    ],
    discoveries: [
      {
        targetPartId: 'active-head',
        prompt: (n) => `${n} üzerinde ileri-geri çalışan kesici bıçak milini bul.`,
        hint: 'Cihazın ön burun kısmındaki dikey/yatay hareketli kesici uçtur.',
      },
      {
        targetPartId: 'safety-guard',
        prompt: () => 'Bıçak önünü kapatan şeffaf talaş siperini işaretle.',
        hint: 'Kesici bıçağın hemen önündeki şeffaf koruyucu parçadır.',
      },
      {
        targetPartId: 'secondary-adjust',
        prompt: () => 'Ahşaba tam basan eğim ayarlı taban plakasını bul.',
        hint: 'Gövdenin altındaki düz metal kızaktır.',
      },
      {
        targetPartId: 'power-control',
        prompt: () => 'Tutma kolundaki emniyetli tetiği göster.',
        hint: 'Üst kavrama sapının iç kısmındaki kontrol tetiğidir.',
      },
      {
        targetPartId: 'dust-port',
        prompt: () => 'Arka kısımdaki talaş emiş adaptörünü keşfet.',
        hint: 'Gövdenin arka ucundaki dairesel bağlantı noktasıdır.',
      },
    ],
    predictions: [
      {
        partId: 'guide-assembly',
        question: () => 'Kaplamalı bir mobilya levhasında en kıymıksız kesim için pandül ayarı ne olmalıdır?',
        demoAction: {guideParam: 10, primaryParam: 55},
        options: [
          {
            id: 'a',
            label: 'Pandül kapalı (0) veya en düşük kademede tutulmalıdır.',
            isCorrect: true,
            feedback: 'Doğru! Pandül kapandığında bıçak yalnızca dikey çalışır ve kaplamayı yırtmaz.',
          },
          {
            id: 'b',
            label: 'En yüksek pandül kademesi seçilmelidir.',
            isCorrect: false,
            feedback: 'Yüksek pandül hızlı kaba kesim içindir; kaplama kenarında kıymık bırakır.',
          },
          {
            id: 'c',
            label: 'Taban plakası havada tutulmalıdır.',
            isCorrect: false,
            feedback: 'Taban ahşaba tam basmazsa bıçak vuruntu yapar ve kırılır.',
          },
        ],
      },
      {
        partId: 'secondary-adjust',
        question: () => 'Kesim sırasında taban plakası ahşap yüzeyden kalkarsa ne olur?',
        demoAction: {secondaryParam: 0},
        options: [
          {
            id: 'a',
            label: 'Şiddetli titreşim oluşur, kesim bozulur ve bıçak bükülüp kırılabilir.',
            isCorrect: true,
            feedback: 'Doğru! Taban plakası kesim boyunca daima yüzeye düz basmalıdır.',
          },
          {
            id: 'b',
            label: 'Kesim daha sessiz olur.',
            isCorrect: false,
            feedback: 'Aksine titreşim ve gürültü hızla artar.',
          },
          {
            id: 'c',
            label: 'Eğim açısı kendiliğinden 45° olur.',
            isCorrect: false,
            feedback: 'Taban açısı yalnızca alt kilit vidasıyla ayarlanır.',
          },
        ],
      },
      {
        partId: 'active-head',
        question: () => 'Standart yukarı dişli dekupaj bıçağı ahşabın hangi yüzünde kıymık bırakmaya eğilimlidir?',
        demoAction: {primaryParam: 60},
        options: [
          {
            id: 'a',
            label: 'Üst yüzeyde; bu yüzden görünür temiz yüz aşağı bakacak şekilde kesilir.',
            isCorrect: true,
            feedback: 'Harika atölye püf noktası! Yukarı dişli bıçak üst yüzde çıkış yaptığı için temiz yüz alta çevrilir.',
          },
          {
            id: 'b',
            label: 'Yalnızca arka kenarda.',
            isCorrect: false,
            feedback: 'Yukarı doğru kesen dişler üst yüzey liflerini kaldırır.',
          },
          {
            id: 'c',
            label: 'Hiçbir yüzeyde etkisi olmaz.',
            isCorrect: false,
            feedback: 'Diş yönü yüzey temizliğini doğrudan belirler.',
          },
        ],
      },
      {
        partId: 'safety-guard',
        question: () => 'Kesim bitmeden önce cihazı ahşaptan kaldırmanın riski nedir?',
        demoAction: {guardRaisedDeg: 0},
        options: [
          {
            id: 'a',
            label: 'Hareket halindeki bıçak ahşaba çarpıp sıçrayabilir veya ele temas edebilir.',
            isCorrect: true,
            feedback: 'Doğru! Tetiği bırakıp bıçak tamamen durduktan sonra cihazı kaldır.',
          },
          {
            id: 'b',
            label: 'Hiçbir riski yoktur.',
            isCorrect: false,
            feedback: 'Strok halindeki açık bıçak ciddi yaralanma riskidir.',
          },
          {
            id: 'c',
            label: 'Toz kutusu boşalır.',
            isCorrect: false,
            feedback: 'Asıl risk açıkta çalışan kesici bıçaktır.',
          },
        ],
      },
      {
        partId: 'primary-adjust',
        question: () => 'Dar yarıçaplı bir daire keserken hangi bıçak ve hız yaklaşımı doğrudur?',
        demoAction: {primaryParam: 50, guideParam: 15},
        options: [
          {
            id: 'a',
            label: 'Dar sırtlı kavis bıçağı ve kontrollü orta ilerleme hızı.',
            isCorrect: true,
            feedback: 'Doğru! Dar bıçak kesim yarıçapında sıkışmadan rahatça döner.',
          },
          {
            id: 'b',
            label: 'En geniş gövdeli bıçakla zorlayarak dönmek.',
            isCorrect: false,
            feedback: 'Geniş bıçak kavis içinde sıkışıp kırılır.',
          },
          {
            id: 'c',
            label: 'Cihazı ters yönde itmek.',
            isCorrect: false,
            feedback: 'Bıçak yalnızca ileri kesim yönünde çalışır.',
          },
        ],
      },
    ],
    exam: [
      {
        question: (n) => `${n} kullanırken kesilecek ahşap parça nasıl tutulmalıdır?`,
        options: [
          {
            id: 'a',
            label: 'İşkence ile tezgâha sabitlenmeli ve kesim hattının altı boş olmalıdır.',
            isCorrect: true,
            feedback: 'Doğru! Altta kalan tezgâhı kesmemek ve parçayı sabit tutmak esastır.',
          },
          {
            id: 'b',
            label: 'Diz üzerinde tutarak kesmek.',
            isCorrect: false,
            feedback: 'Son derece tehlikelidir; bıçak parçanın altından çıkar.',
          },
          {
            id: 'c',
            label: 'Bir arkadaşın iki eliyle tutması.',
            isCorrect: false,
            feedback: 'Parça her zaman mekanik işkenceyle sabitlenmelidir.',
          },
        ],
      },
      {
        question: () => 'Bıçak değişimi sırasında dikkat edilmesi gereken kritik nokta nedir?',
        options: [
          {
            id: 'a',
            label: 'Enerjiyi kesmek ve sıcak bıçağın soğumasını bekleyip kilidi tam oturtmak.',
            isCorrect: true,
            feedback: 'Doğru! Kesim sonrası bıçak çok sıcak olabilir ve kilidin tam oturması şarttır.',
          },
          {
            id: 'b',
            label: 'Cihaz fişteyken hızlıca değiştirmek.',
            isCorrect: false,
            feedback: 'Yanlışlıkla tetiğe basılması ağır yaralanmaya yol açar.',
          },
          {
            id: 'c',
            label: 'Bıçağı yarım kilitleyip test etmek.',
            isCorrect: false,
            feedback: 'Tam kilitlenmeyen bıçak ilk vuruşta fırlayabilir.',
          },
        ],
      },
      {
        question: () => 'Kesim hattında eski bir çiviye rastlanma ihtimali varsa ne yapılmalıdır?',
        options: [
          {
            id: 'a',
            label: 'Kesim öncesi yüzeyi kontrol edip metal parçaları çıkarmak.',
            isCorrect: true,
            feedback: 'Doğru! Çiviye çarpan bıçak aniden kırılabilir veya geri tepebilir.',
          },
          {
            id: 'b',
            label: 'Daha hızlı bastırarak üzerinden geçmek.',
            isCorrect: false,
            feedback: 'Ahşap bıçağı metalde anında diş kırar.',
          },
          {
            id: 'c',
            label: 'Siperi kaldırıp izlemek.',
            isCorrect: false,
            feedback: 'Siper daima kapalı olmalıdır.',
          },
        ],
      },
      {
        question: () => 'İlerleme hızı çok fazla zorlanırsa ne yaşanır?',
        options: [
          {
            id: 'a',
            label: 'Bıçak yan yatar, alt kesim dikliğini kaybeder ve motor zorlanır.',
            isCorrect: true,
            feedback: 'Doğru! Bıçağın kendi hızında kesmesine izin vermek en temiz sonucu verir.',
          },
          {
            id: 'b',
            label: 'Kesim çizgisi daha düz olur.',
            isCorrect: false,
            feedback: 'Aşırı itme bıçağı yana esnetir.',
          },
          {
            id: 'c',
            label: 'Pil ömrü uzar.',
            isCorrect: false,
            feedback: 'Aşırı yük motor akımını ve ısınmayı artırır.',
          },
        ],
      },
    ],
  },

  high_speed_spindle: {
    paramLabels: {
      primaryLabel: 'Dalma / Delme Derinliği',
      primaryUnit: 'mm',
      secondaryLabel: 'Devir Kademesi',
      secondaryUnit: 'k',
      guideLabel: 'Kenar Kılavuzu',
      guideUnit: 'mm',
      guardLabel: 'Talaş Koruyucu',
    },
    parts: [
      {
        id: 'active-head',
        name: 'Pens / Mandren ve Kesici Uç',
        function: 'Yüksek devirde kanal açma, pah kırma, delme veya vidalama yapar.',
        description:
          'Hassas merkezlenen pens/mandren sistemi, freze bıçağını veya matkap ucunu salgısız döndürür.',
        defaultState: 'Durgun (45 mm)',
        safetyConditions: ['Uç sapının en az 2/3’ünü pense yerleştir ve tam sık.'],
        dependencies: ['primary-adjust', 'safety-guard'],
        cameraFocus: {position: [0.88, 0.92, 0.96], target: [0, 0.45, 0]},
      },
      {
        id: 'safety-guard',
        name: 'Şeffaf Talaş Kalkanı',
        function: 'Yüksek hızla savrulan ahşap yongalarını operatörden uzak tutar.',
        description:
          'Taban önündeki şeffaf koruyucu görüşü engellemeden kesici bölgeyi çevreler.',
        defaultState: 'Kapalı (0°)',
        safetyConditions: ['Yüksek devirli frezeleme sırasında koruyucuyu açık bırakma.'],
        dependencies: ['active-head'],
        cameraFocus: {position: [0.78, 0.85, 0.92], target: [0, 0.44, 0.14]},
      },
      {
        id: 'primary-adjust',
        name: 'Dalma Derinliği Stoperi',
        function: 'Kesici ucun ahşaba ineceği maksimum derinliği milimetrik sabitler.',
        description:
          'Kademeli derinlik çubuğu sayesinde derin kanallar tek seferde zorlamadan, güvenli pasolarla açılır.',
        defaultState: '45 mm',
        safetyConditions: ['Derin kanalları tek pasoda değil 3–5 mm kademelerle aç.'],
        dependencies: ['active-head', 'motor-body'],
        cameraFocus: {position: [0.85, 1.05, 0.72], target: [0.16, 0.62, 0]},
      },
      {
        id: 'secondary-adjust',
        name: 'Elektronik Devir Seçici',
        function: 'Uç çapı ve ahşap sertliğine göre mil devrini ayarlar.',
        description:
          'Büyük çaplı uçlarda daha düşük devir, küçük çaplı kanal uçlarında daha yüksek devir seçilerek yanma önlenir.',
        defaultState: 'Kademe 3',
        safetyConditions: ['Geniş çaplı bıçaklarda düşük devir tercih et.'],
        dependencies: ['motor-body'],
        cameraFocus: {position: [0.55, 1.18, 0.9], target: [0, 0.82, 0]},
      },
      {
        id: 'guide-assembly',
        name: 'Paralel Kenar Kılavuzu',
        function: 'Kenardan sabit mesafede düz kanal veya delik hizası sağlar.',
        description:
          'İki kılavuz çubuğuna bağlı paralel dayama kilitlendiğinde bıçağın ahşap içinde sapmasını engeller.',
        defaultState: 'Kilitli (50 mm)',
        safetyConditions: ['Kılavuz çubuklarının sıkıca kilitlendiğini doğrula.'],
        dependencies: ['active-head'],
        cameraFocus: {position: [1.05, 0.85, 0.78], target: [0.24, 0.36, 0]},
      },
      {
        id: 'power-control',
        name: 'İki El Kavrama ve Emniyet Tetiği',
        function: 'Yüksek torklu dönüşte dengeli kontrol ve emniyetli başlatma sunar.',
        description:
          'Sağ ve sol ergonomik tutma kolları ani tork tepkisine karşı bileği dengede tutar.',
        defaultState: 'Kapalı',
        safetyConditions: ['Yüksek devirli çalışmada cihazı daima iki elinle kavra.'],
        dependencies: ['motor-body'],
        cameraFocus: {position: [-0.95, 1.0, 0.85], target: [-0.22, 0.68, 0]},
      },
      {
        id: 'motor-body',
        name: 'Sütunlu Gövde ve Motor Ünitesi',
        function: 'Yüksek devirli mili dikey eksende pürüzsüz taşır.',
        description:
          'İki krom dalma sütunu ve yaylı mekanizma hassas dikey hareket ve tekrarlanabilirlik sunar.',
        defaultState: 'Üst Konumda',
        safetyConditions: ['Sütunları reçine ve tozdan temiz tut.'],
        dependencies: ['primary-adjust', 'power-control'],
        cameraFocus: {position: [-1.1, 1.05, 0.9], target: [0, 0.66, 0]},
      },
      {
        id: 'dust-port',
        name: 'Talaş Emiş Adaptörü',
        function: 'Kanal içinde biriken sıcak yongaları anında tahliye eder.',
        description:
          'Taban plakasına entegre emiş kanalı bıçağın ısınmasını azaltır ve temiz kesim çizgisi sunar.',
        defaultState: 'Açık',
        safetyConditions: ['MDF ve sert ağaç işlemede mutlaka toz emiş bağla.'],
        dependencies: ['safety-guard'],
        cameraFocus: {position: [0.45, 0.82, -1.15], target: [0, 0.42, -0.22]},
      },
    ],
    discoveries: [
      {
        targetPartId: 'active-head',
        prompt: (n) => `${n} üzerinde kesici veya delici ucu tutan pens/mandren milini bul.`,
        hint: 'Taban plakasının tam ortasından aşağı inen döner mildir.',
      },
      {
        targetPartId: 'primary-adjust',
        prompt: () => 'Dalma veya delme derinliğini sınırlayan stoper mekanizmasını işaretle.',
        hint: 'Dikey sütun yanındaki derinlik ayar çubuğuna tıkla.',
      },
      {
        targetPartId: 'guide-assembly',
        prompt: () => 'Kenardan sabit mesafede ilerlemeyi sağlayan paralel kılavuzu bul.',
        hint: 'Taban plakasının yanından uzanan dayama çubuğudur.',
      },
      {
        targetPartId: 'power-control',
        prompt: () => 'Emniyetli başlatma tetiğini ve tutma kolunu göster.',
        hint: 'Yan tutma kolları üzerindeki kontrol noktasıdır.',
      },
      {
        targetPartId: 'dust-port',
        prompt: () => 'Arka kısımdaki talaş emiş adaptörünü bul.',
        hint: 'Tabanın arka tarafındaki emiş hortumu çıkışına tıkla.',
      },
    ],
    predictions: [
      {
        partId: 'primary-adjust',
        question: () => '18 mm derinliğinde bir kanal açarken en doğru frezeleme/delme yaklaşımı hangisidir?',
        demoAction: {primaryParam: 25, guideLocked: true},
        options: [
          {
            id: 'a',
            label: '3–4 mm’lik kademeli pasolar halinde derinliği adım adım artırmak.',
            isCorrect: true,
            feedback: 'Doğru! Kademeli paso bıçak yanmasını, geri tepmeyi ve motor zorlanmasını önler.',
          },
          {
            id: 'b',
            label: 'Tek seferde 18 mm tam dalış yapmak.',
            isCorrect: false,
            feedback: 'Tek seferde derin dalış bıçağı yakar ve cihazı elden savurabilir.',
          },
          {
            id: 'c',
            label: 'Kılavuzu kilitlemeden serbest ilerlemek.',
            isCorrect: false,
            feedback: 'Kilitsiz kılavuz kanal ölçüsünü bozar.',
          },
        ],
      },
      {
        partId: 'secondary-adjust',
        question: () => 'Büyük çaplı bir profil bıçağı takıldığında devir ayarı nasıl olmalıdır?',
        demoAction: {secondaryParam: 15},
        options: [
          {
            id: 'a',
            label: 'Çevre hızı çok yükseldiği için daha düşük devir kademesi seçilmelidir.',
            isCorrect: true,
            feedback: 'Doğru! Büyük çaplı uçlar düşük devirde daha güvenli ve yanmasız keser.',
          },
          {
            id: 'b',
            label: 'Her zaman maksimum devir seçilmelidir.',
            isCorrect: false,
            feedback: 'Aşırı çevre hızı ahşabı yakar ve titreşimi artırır.',
          },
          {
            id: 'c',
            label: 'Devir ayarı uç çapından bağımsızdır.',
            isCorrect: false,
            feedback: 'Uç çapı büyüdükçe önerilen RPM değeri düşer.',
          },
        ],
      },
      {
        partId: 'active-head',
        question: () => 'Dış kenar frezeleme yaparken cihazı ahşap kenarında hangi yöne ilerletmek güvenlidir?',
        demoAction: {guideParam: 40},
        options: [
          {
            id: 'a',
            label: 'Bıçağın dönüş yönüne karşı (saat yönünün tersine dış kenarda) kontrollü ilerlemek.',
            isCorrect: true,
            feedback: 'Harika! Dönüş yönüne karşı ilerlemek cihazın kendi kendine fırlamasını (tırmanma kesimi) önler.',
          },
          {
            id: 'b',
            label: 'Bıçakla aynı yönde (tırmanma kesimi) hızlıca çekmek.',
            isCorrect: false,
            feedback: 'Aynı yönde ilerlemek cihazı aniden ileri fırlatabilir.',
          },
          {
            id: 'c',
            label: 'Yön fark etmez.',
            isCorrect: false,
            feedback: 'İlerleme yönü yüksek devirli freze güvenliğinin temel kuralıdır.',
          },
        ],
      },
      {
        partId: 'guide-assembly',
        question: () => 'Kenar kılavuzu kilitlenmeden kanal açılırsa ne olur?',
        demoAction: {guideLocked: true},
        options: [
          {
            id: 'a',
            label: 'Bıçak ahşap damarını takip edip hizadan sapar ve kanalı genişletir.',
            isCorrect: true,
            feedback: 'Doğru! Kilitli kılavuz tam düz ve eşit genişlikte kanal sağlar.',
          },
          {
            id: 'b',
            label: 'Daha parlak yüzey çıkar.',
            isCorrect: false,
            feedback: 'Sapma yüzeyi dalgalı ve hatalı hale getirir.',
          },
          {
            id: 'c',
            label: 'Derinlik otomatik kilitlenir.',
            isCorrect: false,
            feedback: 'Kenar kılavuzu derinliği değil yatay hizayı kontrol eder.',
          },
        ],
      },
      {
        partId: 'safety-guard',
        question: () => 'Cihazı ahşap yüzeyinden kaldırmadan önce ne beklenmelidir?',
        demoAction: {guardRaisedDeg: 0},
        options: [
          {
            id: 'a',
            label: 'Motor kapatılıp dönen uç tamamen durana kadar beklemek.',
            isCorrect: true,
            feedback: 'Doğru! Yüksek devirli uçlar güç kesildikten sonra birkaç saniye daha dönmeye devam eder.',
          },
          {
            id: 'b',
            label: 'Tam devirdeyken yan yatırmak.',
            isCorrect: false,
            feedback: 'Dönen uç tezgâha veya ele çarpabilir.',
          },
          {
            id: 'c',
            label: 'Pensi elle yavaşlatmak.',
            isCorrect: false,
            feedback: 'Dönen mile asla dokunulmaz.',
          },
        ],
      },
    ],
    exam: [
      {
        question: (n) => `${n} için uç takarken pens içine ne kadar yerleştirilmelidir?`,
        options: [
          {
            id: 'a',
            label: 'Minimum işareti geçecek şekilde (en az 2/3 şaft boyu), dibe değip 1–2 mm geri çekilerek.',
            isCorrect: true,
            feedback: 'Doğru! Yeterli kavrama olmadan yüksek devirde uç fırlayabilir.',
          },
          {
            id: 'b',
            label: 'Yalnızca ucu 5 mm tutsa yeterlidir.',
            isCorrect: false,
            feedback: 'Kısa tutuş bıçağın bükülmesine ve fırlamasına yol açar.',
          },
          {
            id: 'c',
            label: 'Sıkmadan serbest bırakılır.',
            isCorrect: false,
            feedback: 'Pens anahtarla tam sıkılmalıdır.',
          },
        ],
      },
      {
        question: () => 'Küçük bir ahşap parçayı delerken veya frezelerken nasıl sabitlenmelidir?',
        options: [
          {
            id: 'a',
            label: 'Mengene veya işkence ile tezgâha sağlamca bağlanmalıdır.',
            isCorrect: true,
            feedback: 'Doğru! Elde tutulan küçük parça uca kapılıp dönebilir.',
          },
          {
            id: 'b',
            label: 'Tek elle bastırmak yeterlidir.',
            isCorrect: false,
            feedback: 'Yüksek torklu uç parçayı elden fırlatabilir.',
          },
          {
            id: 'c',
            label: 'Sabitlemeye gerek yoktur.',
            isCorrect: false,
            feedback: 'Her iş parçası sabitlenmelidir.',
          },
        ],
      },
      {
        question: () => 'Kesim sırasında ahşapta yanık kokusu ve siyah iz görülürse sebebi nedir?',
        options: [
          {
            id: 'a',
            label: 'Çok yavaş ilerleme, aşırı yüksek devir veya körelmiş kesici uç.',
            isCorrect: true,
            feedback: 'Doğru! Keskin uç, uygun devir ve akıcı ilerleme yanmayı önler.',
          },
          {
            id: 'b',
            label: 'Toz emişin açık olması.',
            isCorrect: false,
            feedback: 'Toz emiş bıçağı serin tutmaya yardımcı olur.',
          },
          {
            id: 'c',
            label: 'Ahşabın sabitlenmiş olması.',
            isCorrect: false,
            feedback: 'Sabitleme yanmaya neden olmaz.',
          },
        ],
      },
      {
        question: () => 'İş bitiminde cihaz tezgâha nasıl bırakılmalıdır?',
        options: [
          {
            id: 'a',
            label: 'Uç tamamen durduktan sonra taban/gövde güvenli şekilde yaslanarak ve enerjisiz.',
            isCorrect: true,
            feedback: 'Mükemmel! Düzenli bırakış hem kesici ucu hem kullanıcıyı korur.',
          },
          {
            id: 'b',
            label: 'Uç hâlâ yavaşlarken tezgâha bırakmak.',
            isCorrect: false,
            feedback: 'Dönen uç tezgâhı kesip cihazı savurabilir.',
          },
          {
            id: 'c',
            label: 'Tetik kilitli halde fişi çekmek.',
            isCorrect: false,
            feedback: 'Fiş tekrar takıldığında cihaz aniden çalışabilir.',
          },
        ],
      },
    ],
  },

  rotary_drum_feed: {
    paramLabels: {
      primaryLabel: 'Talaş Kalınlığı / Paso',
      primaryUnit: 'mm',
      secondaryLabel: 'Siper Eğim Açısı',
      secondaryUnit: '°',
      guideLabel: 'Siper Konumu',
      guideUnit: 'mm',
      guardLabel: 'Bıçak Köprüsü Koruyucu',
    },
    parts: [
      {
        id: 'active-head',
        name: 'Silindirik Bıçak Tamburu',
        function: 'Yüksek devirde dönerek kereste yüzeyinden ince talaş kaldırır.',
        description:
          'Çift veya çok bıçaklı çelik tambur, eğri veya pürüzlü keresteyi ayna gibi düz ve paralel hale getirir.',
        defaultState: 'Durgun',
        safetyConditions: ['Tambur tamamen durmadan talaş temizleme.'],
        dependencies: ['safety-guard', 'primary-adjust'],
        cameraFocus: {position: [0.95, 1.1, 0.95], target: [0, 0.56, 0]},
      },
      {
        id: 'safety-guard',
        name: 'Alüminyum Bıçak Köprüsü',
        function: 'Kullanılmayan bıçak tamburu bölümünü sürekli kapalı tutar.',
        description:
          'Kereste genişliğine göre ayarlanan köprü koruyucu, ellerin bıçak tamburuna temas etmesini engeller.',
        defaultState: 'Kapalı (0°)',
        safetyConditions: ['Köprü koruyucu olmadan asla planyalama yapma.'],
        dependencies: ['active-head'],
        cameraFocus: {position: [0.82, 1.12, 0.88], target: [0.05, 0.65, 0.08]},
      },
      {
        id: 'primary-adjust',
        name: 'Talaş Kalınlığı Ayar Kolu',
        function: 'Her geçişte alınacak talaş derinliğini 0.5–3 mm aralığında belirler.',
        description:
          'İnce pasolar (1–1.5 mm) ahşap liflerinde kopma (tear-out) olmadan pürüzsüz yüzey elde etmeyi sağlar.',
        defaultState: '1.5 mm Paso',
        safetyConditions: ['Tek geçişte aşırı derin talaş alma.'],
        dependencies: ['active-head'],
        cameraFocus: {position: [0.95, 0.78, 1.05], target: [0.22, 0.5, 0.2]},
      },
      {
        id: 'secondary-adjust',
        name: 'Siper Açı Kilidi (90°–45°)',
        function: 'Kereste kenarlarını tam gönyesinde veya pahlı düzeltir.',
        description:
          '90° konumu iki bitişik yüzeyi tam dik açıya getirir; mobilya birleştirmelerinin temelidir.',
        defaultState: '90° Dik',
        safetyConditions: ['Açı ayarından sonra kilidi sağlamca sık.'],
        dependencies: ['guide-assembly'],
        cameraFocus: {position: [0.85, 1.0, -0.95], target: [0, 0.64, -0.18]},
      },
      {
        id: 'guide-assembly',
        name: 'Paralel Planya Siperi',
        function: 'Kereste kenarını dikey referansla bıçak tamburuna yönlendirir.',
        description:
          'Uzun alüminyum siper, parça boyunca gönyeden şaşmadan düz kenar elde edilmesini sağlar.',
        defaultState: 'Kilitli (50 mm)',
        safetyConditions: ['Siper kilidi gevşekken parça sürme.'],
        dependencies: ['secondary-adjust', 'active-head'],
        cameraFocus: {position: [1.05, 1.05, 0.72], target: [0, 0.66, -0.15]},
      },
      {
        id: 'power-control',
        name: 'Acil Durdurma ve Güç Şalteri',
        function: 'Güçlü indüksiyon motorunu güvenli başlatır ve durdurur.',
        description:
          'Geniş kırmızı acil stop kapağı diz veya avuç içi ile anında basılabilir konumdadır.',
        defaultState: 'Kapalı',
        safetyConditions: ['Bıçak ayarı öncesi fişi mutlaka çek.'],
        dependencies: ['motor-body'],
        cameraFocus: {position: [-0.85, 0.78, 1.05], target: [-0.28, 0.45, 0.22]},
      },
      {
        id: 'motor-body',
        name: 'Döküm Tablalar ve Ana Şasi',
        function: 'Giriş ve çıkış tablalarını hassas düzlemde taşır.',
        description:
          'Titreşim sönümleyen ağır gövde ve paralel besleme merdaneleri pürüzsüz yüzey kalitesi sağlar.',
        defaultState: 'Dengeli',
        safetyConditions: ['Tablaları temiz ve reçinesiz tut.'],
        dependencies: ['power-control', 'dust-port'],
        cameraFocus: {position: [-1.18, 0.92, 0.95], target: [0, 0.48, 0]},
      },
      {
        id: 'dust-port',
        name: 'Talaş Atış Davlumbazı',
        function: 'Yoğun planya yongalarını yüksek debili emiş sistemine aktarır.',
        description:
          'Planya ve kalınlık makineleri yüksek hacimde talaş ürettiği için geniş çaplı davlumbaz kullanır.',
        defaultState: 'Takılı',
        safetyConditions: ['Davlumbazı emniyet switçine tam oturacak şekilde tak.'],
        dependencies: ['active-head'],
        cameraFocus: {position: [0.4, 0.85, -1.2], target: [0, 0.46, -0.28]},
      },
    ],
    discoveries: [
      {
        targetPartId: 'safety-guard',
        prompt: (n) => `${n} üzerinde bıçak tamburunu örten koruyucu köprüyü bul.`,
        hint: 'Tablanın ortasında kesici tamburu kapatan koruma kapağıdır.',
      },
      {
        targetPartId: 'primary-adjust',
        prompt: () => 'Her geçişte kaldırılacak talaş kalınlığını ayarlayan kolu işaretle.',
        hint: 'Giriş tablasının ön tarafındaki ayar mekanizmasıdır.',
      },
      {
        targetPartId: 'guide-assembly',
        prompt: () => 'Keresteyi dik referansla yönlendiren paralel siperi bul.',
        hint: 'Tablanın arka tarafında uzanan dikey alüminyum siperdir.',
      },
      {
        targetPartId: 'power-control',
        prompt: () => 'Acil durdurmalı güç şalterini göster.',
        hint: 'Ön-sol gövdedeki kırmızı/yeşil şalter kutusudur.',
      },
      {
        targetPartId: 'dust-port',
        prompt: () => 'Yoğun yongaları tahliye eden talaş davlumbazını bul.',
        hint: 'Arka taraftaki geniş emiş çıkışına tıkla.',
      },
    ],
    predictions: [
      {
        partId: 'primary-adjust',
        question: () => 'Sert meşe kerestede tek seferde çok kalın talaş (ör. 3+ mm) alınırsa ne olur?',
        demoAction: {primaryParam: 20},
        options: [
          {
            id: 'a',
            label: 'Liflerde kopma (tear-out), motor zorlanması ve geri tepme riski artar.',
            isCorrect: true,
            feedback: 'Doğru! Sert ağaçta 0.5–1.5 mm’lik ince pasolar ayna gibi pürüzsüz yüzey verir.',
          },
          {
            id: 'b',
            label: 'Yüzey daha parlak çıkar.',
            isCorrect: false,
            feedback: 'Kalın paso lifleri koparır ve yüzey kalitesini düşürür.',
          },
          {
            id: 'c',
            label: 'Talaş oluşmaz.',
            isCorrect: false,
            feedback: 'Aşırı kalın yonga talaş kanalını tıkayabilir.',
          },
        ],
      },
      {
        partId: 'safety-guard',
        question: () => 'Planyalama sırasında keresteyi sürerken el baskısı ne zaman çıkış tablasına aktarılmalıdır?',
        demoAction: {guardRaisedDeg: 0, guideLocked: true},
        options: [
          {
            id: 'a',
            label: 'Parçanın ön ucu çıkış tablasına yeterince oturduğunda baskı itme bloklarıyla çıkış tablasına aktarılır.',
            isCorrect: true,
            feedback: 'Mükemmel! Çıkış tablası referans düzlemidir ve baskı orada dengelenir.',
          },
          {
            id: 'b',
            label: 'Baskı doğrudan bıçak tamburunun tam üstünden çıplak elle uygulanır.',
            isCorrect: false,
            feedback: 'Asla doğrudan dönen tambur üzerine el baskısı yapılmaz.',
          },
          {
            id: 'c',
            label: 'Parça ters yönde geri çekilir.',
            isCorrect: false,
            feedback: 'Kereste yalnızca besleme yönünde ilerletilir.',
          },
        ],
      },
      {
        partId: 'guide-assembly',
        question: () => 'Kereste lif (damar) yönü bıçak tamburuna nasıl beslenmelidir?',
        demoAction: {guideParam: 45},
        options: [
          {
            id: 'a',
            label: 'Liflerin kalkmayacağı yönde (lif yönüyle uyumlu) beslenmelidir.',
            isCorrect: true,
            feedback: 'Doğru! Lif yönüne doğru planyalama pürüzsüz ve kopmasız yüzey sağlar.',
          },
          {
            id: 'b',
            label: 'Enine (liflere 90° dik) beslenmelidir.',
            isCorrect: false,
            feedback: 'Enine (end-grain) planyalama parçayı parçalayıp fırlatabilir.',
          },
          {
            id: 'c',
            label: 'Yön fark etmez.',
            isCorrect: false,
            feedback: 'Ters damar yönü ciddi yüzey kopmalarına yol açar.',
          },
        ],
      },
      {
        partId: 'dust-port',
        question: () => 'Talaş davlumbazı tıkanırsa temizlik nasıl yapılmalıdır?',
        demoAction: {explodedFactor: 0},
        options: [
          {
            id: 'a',
            label: 'Makine kapatılıp fişi çekildikten ve tambur tamamen durduktan sonra.',
            isCorrect: true,
            feedback: 'Doğru! Davlumbaz hemen bıçak tamburunun dibindedir; enerjisiz temizlik şarttır.',
          },
          {
            id: 'b',
            label: 'Makine çalışırken çıta ile iterek.',
            isCorrect: false,
            feedback: 'Çıta tambura çarpıp şarapnel gibi fırlayabilir.',
          },
          {
            id: 'c',
            label: 'Hızını artırarak.',
            isCorrect: false,
            feedback: 'Tıkalı kanal yalnızca makine durdurularak temizlenir.',
          },
        ],
      },
      {
        partId: 'secondary-adjust',
        question: () => 'Çok kısa veya çok ince bir çıta parçasını planyalamak neden tehlikelidir?',
        demoAction: {secondaryParam: 0},
        options: [
          {
            id: 'a',
            label: 'Tambur boşluğuna düşüp parçalanabilir ve geri fırlayabilir.',
            isCorrect: true,
            feedback: 'Doğru! Üreticinin belirttiği minimum parça boyunun altındaki parçalar makineye verilmez.',
          },
          {
            id: 'b',
            label: 'Bıçakları parlatır.',
            isCorrect: false,
            feedback: 'Kısa parçalar kontrol edilemez ve ciddi tehlike oluşturur.',
          },
          {
            id: 'c',
            label: 'Motoru durdurur.',
            isCorrect: false,
            feedback: 'Kısa parça fırlama ve el kapılma riski taşır.',
          },
        ],
      },
    ],
    exam: [
      {
        question: (n) => `${n} kullanırken elleri bıçak tamburundan korumanın altın kuralı nedir?`,
        options: [
          {
            id: 'a',
            label: 'İki adet kauçuk tabanlı itme bloğu kullanmak ve bıçak köprüsünü kapalı tutmak.',
            isCorrect: true,
            feedback: 'Doğru! İtme blokları hem kavrama sağlar hem elleri güvende tutar.',
          },
          {
            id: 'b',
            label: 'İnce eldivenle çıplak elle itmek.',
            isCorrect: false,
            feedback: 'Dönen tamburlarda eldiven kesinlikle yasaktır.',
          },
          {
            id: 'c',
            label: 'Koruyucu köprüyü söküp görüş açmak.',
            isCorrect: false,
            feedback: 'Koruyucu köprü mutlaka takılı olmalıdır.',
          },
        ],
      },
      {
        question: () => 'Geri dönüştürülmüş (eski) bir keresteyi planyaya vermeden önce ne yapılmalıdır?',
        options: [
          {
            id: 'a',
            label: 'Çivi, zımba, taş ve kurumuş sert yapıştırıcı kalıntılarını tamamen temizlemek.',
            isCorrect: true,
            feedback: 'Doğru! Tek bir gizli çivi tüm bıçak takımını bozar ve kıvılcım çıkarır.',
          },
          {
            id: 'b',
            label: 'Doğrudan makineden geçirmek.',
            isCorrect: false,
            feedback: 'Metal kalıntıları bıçakları çentikler ve parça fırlatabilir.',
          },
          {
            id: 'c',
            label: 'Suyla ıslatmak.',
            isCorrect: false,
            feedback: 'Islak ahşap döküm tablada paslanma yapar.',
          },
        ],
      },
      {
        question: () => 'Kalınlık geçişi sırasında ahşap makine içinde durursa ne yapılır?',
        options: [
          {
            id: 'a',
            label: 'Gücü kesip tambur durunca tabloyu hafifçe indirerek parçayı çıkarmak.',
            isCorrect: true,
            feedback: 'Doğru! Asla çalışan makinenin içine el veya sopa sokulmaz.',
          },
          {
            id: 'b',
            label: 'Arka taraftan el uzatıp çekmek.',
            isCorrect: false,
            feedback: 'Besleme merdaneleri ve bıçak tamburu ciddi yaralanma yaratır.',
          },
          {
            id: 'c',
            label: 'İkinci bir tahta ile arkasından vurmak.',
            isCorrect: false,
            feedback: 'Ani itme geri tepmeye yol açar.',
          },
        ],
      },
      {
        question: () => 'Planya makinelerinde çalışma duruşu nerede olmalıdır?',
        options: [
          {
            id: 'a',
            label: 'Parçanın tam arkasında değil, geri tepme hattının hafif yan tarafında.',
            isCorrect: true,
            feedback: 'Mükemmel! Yan duruş olası geri tepme hattından korunmayı sağlar.',
          },
          {
            id: 'b',
            label: 'Besleme açıklığının tam karşısında eğilerek bakmak.',
            isCorrect: false,
            feedback: 'Geri tepme hattında durmak ve içine bakmak çok tehlikelidir.',
          },
          {
            id: 'c',
            label: 'Tablanın üstüne yaslanarak.',
            isCorrect: false,
            feedback: 'Dengeli ve güvenli duruş şarttır.',
          },
        ],
      },
    ],
  },

  orbital_surface: {
    paramLabels: {
      primaryLabel: 'Titreşim / Devir Hızı',
      primaryUnit: '%',
      secondaryLabel: 'Zımpara İncelik Seçimi',
      secondaryUnit: 'P',
      guideLabel: 'Yüzey Baskı Dengesi',
      guideUnit: '%',
      guardLabel: 'Toz Sızdırmazlık Eteği',
    },
    parts: [
      {
        id: 'active-head',
        name: 'Yörüngesel Zımpara Tabanı',
        function: 'Dairesel ve eksantrik titreşimle iz bırakmadan yüzey düzeltir.',
        description:
          'Cırtlı veya klipsli esnek taban, ahşap lifleri üzerinde homojen zımparalama sunar.',
        defaultState: 'Durgun',
        safetyConditions: ['Cihazı ahşaba temas ettirdikten sonra çalıştır.'],
        dependencies: ['dust-port', 'primary-adjust'],
        cameraFocus: {position: [0.9, 0.72, 0.92], target: [0, 0.3, 0]},
      },
      {
        id: 'safety-guard',
        name: 'Taban Freni ve Kenar Koruyucu',
        function: 'Boşta aşırı hızlanmayı önler ve komşu yüzeyleri korur.',
        description:
          'Entegre taban freni zımpara yüzeyden kalktığında diskin savrulmasını önleyerek derin çizikleri engeller.',
        defaultState: 'Aktif (0°)',
        safetyConditions: ['Zımpara kağıdındaki delikleri taban delikleriyle hizala.'],
        dependencies: ['active-head'],
        cameraFocus: {position: [0.85, 0.65, 0.85], target: [0.12, 0.28, 0.12]},
      },
      {
        id: 'primary-adjust',
        name: 'Elektronik Devir Kadranı',
        function: 'Sert ağaç, yumuşak ağaç veya boya sökme için uygun hızı belirler.',
        description:
          'Boya ve vernik zımparasında düşük devir erimeyi önler, ham ahşapta yüksek devir hızlı talaş alır.',
        defaultState: '%45 Devir',
        safetyConditions: ['Hassas kaplamalarda devri düşür.'],
        dependencies: ['active-head'],
        cameraFocus: {position: [0.55, 0.95, 0.92], target: [0, 0.56, 0.14]},
      },
      {
        id: 'secondary-adjust',
        name: 'Zımpara Kum (Grit) Kademesi',
        function: 'Kaba şekillendirmeden ipeksi son kata kadar aşındırma derecesini belirler.',
        description:
          'P80 → P120 → P180 → P240 sıralı geçiş, önceki zımparanın çiziklerini tamamen siler.',
        defaultState: 'P120 Orta',
        safetyConditions: ['Kum numaralarında çok büyük atlamalar yapma.'],
        dependencies: ['active-head'],
        cameraFocus: {position: [0.95, 0.62, 0.8], target: [0.05, 0.25, 0]},
      },
      {
        id: 'guide-assembly',
        name: 'Yüzey Baskı ve Hizalama',
        function: 'Cihazın kendi ağırlığıyla dengeli ilerlemesini sağlar.',
        description:
          'Fazla bastırmak yörüngesel hareketi frenler; yalnızca cihazı yönlendirmek en iyi sonucu verir.',
        defaultState: 'Dengeli (%50)',
        safetyConditions: ['Aşırı bastırarak motoru ve tabanı ısıtma.'],
        dependencies: ['active-head'],
        cameraFocus: {position: [0.98, 0.88, 0.78], target: [0, 0.42, 0]},
      },
      {
        id: 'power-control',
        name: 'Toz Korumalı Açma Şalteri',
        function: 'İnce ahşap tozuna karşı yalıtılmış anahtarla güvenli çalışma sağlar.',
        description:
          'Üst veya ön gövdedeki kauçuk kaplı anahtar, tek elle rahatça açılıp kapatılabilir.',
        defaultState: 'Kapalı',
        safetyConditions: ['Zımpara değiştirirken şalter kapalı ve enerjisiz olmalı.'],
        dependencies: ['motor-body'],
        cameraFocus: {position: [-0.72, 0.95, 0.9], target: [-0.08, 0.58, 0.12]},
      },
      {
        id: 'motor-body',
        name: 'Ergonomik Avuç Kavrama Gövdesi',
        function: 'Düşük titreşimle uzun süreli yüzey işçiliği sunar.',
        description:
          'Yumuşak kavrama yüzeyi ve dengelenmiş ağırlık merkezi bilek yorgunluğunu azaltır.',
        defaultState: 'Beklemede',
        safetyConditions: ['Uzun çalışmalarda mola vererek titreşim maruziyetini azalt.'],
        dependencies: ['power-control', 'dust-port'],
        cameraFocus: {position: [-1.0, 0.95, 0.85], target: [0, 0.52, 0]},
      },
      {
        id: 'dust-port',
        name: 'Mikro-Filtre Toz Kutusu',
        function: 'Taban deliklerinden çekilen ince zımpara tozunu hapseder.',
        description:
          'Şeffaf filtre haznesi doluluk seviyesini gösterir; süpürge adaptörü ile de kullanılabilir.',
        defaultState: 'Temiz / Takılı',
        safetyConditions: ['Toz kutusunu yarı doluluğu geçmeden boşalt ve toz maskesi tak.'],
        dependencies: ['active-head'],
        cameraFocus: {position: [-0.65, 0.82, -1.05], target: [-0.26, 0.46, -0.05]},
      },
    ],
    discoveries: [
      {
        targetPartId: 'active-head',
        prompt: (n) => `${n} üzerinde yörüngesel hareket yapan zımpara tabanını bul.`,
        hint: 'Cihazın en altındaki dairesel veya dikdörtgen aşındırıcı tabandır.',
      },
      {
        targetPartId: 'dust-port',
        prompt: () => 'İnce ahşap tozunu toplayan mikro-filtre toz kutusunu işaretle.',
        hint: 'Gövdenin arka tarafına takılı hazneye tıkla.',
      },
      {
        targetPartId: 'primary-adjust',
        prompt: () => 'Zımparalama hızını ayarlayan elektronik devir kadranını bul.',
        hint: 'Gövdenin üst-ön bölgesindeki hız kontrol noktasıdır.',
      },
      {
        targetPartId: 'power-control',
        prompt: () => 'Toz korumalı açma/kapama şalterini göster.',
        hint: 'Kavrama gövdesinin önündeki korumalı anahtardır.',
      },
      {
        targetPartId: 'motor-body',
        prompt: () => 'Titreşimi azaltan ergonomik üst kavrama gövdesini keşfet.',
        hint: 'Elin oturduğu ana üst gövde kısmıdır.',
      },
    ],
    predictions: [
      {
        partId: 'guide-assembly',
        question: () => 'Zımpara makinesine çok sert bastırarak çalışırsan ne olur?',
        demoAction: {guideParam: 45, primaryParam: 65},
        options: [
          {
            id: 'a',
            label: 'Yörüngesel hareket yavaşlar, zımpara tıkanır ve yüzeyde dairesel izler oluşur.',
            isCorrect: true,
            feedback: 'Doğru! Hafif ve dengeli yönlendirme hem daha hızlı hem daha pürüzsüz sonuç verir.',
          },
          {
            id: 'b',
            label: 'Zımpara iki kat daha uzun ömürlü olur.',
            isCorrect: false,
            feedback: 'Aşırı baskı taban cırtını ve zımpara tanelerini hızla aşındırır.',
          },
          {
            id: 'c',
            label: 'Toz miktarı sıfıra iner.',
            isCorrect: false,
            feedback: 'Baskı toz kanallarını tıkayarak emişi zorlaştırır.',
          },
        ],
      },
      {
        partId: 'dust-port',
        question: () => 'Zımpara kağıdının deliklerini taban delikleriyle hizalamak neden önemlidir?',
        demoAction: {guardRaisedDeg: 0},
        options: [
          {
            id: 'a',
            label: 'Toz emişini etkinleştirir, kağıdın tıkanmasını önler ve ince tozu azaltır.',
            isCorrect: true,
            feedback: 'Doğru! Hizalı delikler hem sağlığını korur hem zımpara ömrünü uzatır.',
          },
          {
            id: 'b',
            label: 'Yalnızca estetik görünüm içindir.',
            isCorrect: false,
            feedback: 'Delikler aktif toz tahliye sisteminin temel parçasıdır.',
          },
          {
            id: 'c',
            label: 'Motor devrini artırır.',
            isCorrect: false,
            feedback: 'Toz çekişi için gereklidir.',
          },
        ],
      },
      {
        partId: 'active-head',
        question: () => 'Eksantrik zımpara makinesini ne zaman çalıştırıp ne zaman kapatmalısın?',
        demoAction: {primaryParam: 55},
        options: [
          {
            id: 'a',
            label: 'Taban ahşaba düz temas ederken çalıştırıp, durduktan sonra yüzeyden kaldırmak.',
            isCorrect: true,
            feedback: 'Mükemmel! Havada çalıştırıp indirmek ahşapta derin kenar oyukları bırakabilir.',
          },
          {
            id: 'b',
            label: 'Tam hızda havadan eğik şekilde ahşaba indirmek.',
            isCorrect: false,
            feedback: 'Eğik temas yüzeyde derin izler açar.',
          },
          {
            id: 'c',
            label: 'Sadece kenar ucuyla değdirmek.',
            isCorrect: false,
            feedback: 'Taban yüzeye tam düz oturmalıdır.',
          },
        ],
      },
      {
        partId: 'secondary-adjust',
        question: () => 'P80 kaba zımparadan doğrudan P320 çok ince zımparaya geçilirse ne olur?',
        demoAction: {secondaryParam: 20},
        options: [
          {
            id: 'a',
            label: 'P320 zımpara P80’in derin çiziklerini silemez; yağ/vernik altında çizikler belirginleşir.',
            isCorrect: true,
            feedback: 'Doğru! P80 → P120 → P180 → P240 gibi kademeli ilerlemek kusursuz yüzey verir.',
          },
          {
            id: 'b',
            label: 'Zaman kazanılır ve aynı parlaklık elde edilir.',
            isCorrect: false,
            feedback: 'Atlanan kademeler son kat boyada tüm çizikleri ortaya çıkarır.',
          },
          {
            id: 'c',
            label: 'Ahşap kendiliğinden cilalanır.',
            isCorrect: false,
            feedback: 'Kademeli aşındırma şarttır.',
          },
        ],
      },
      {
        partId: 'primary-adjust',
        question: () => 'Eski vernik veya akrilik boya zımparalarken neden düşük devir tercih edilir?',
        demoAction: {primaryParam: 30},
        options: [
          {
            id: 'a',
            label: 'Yüksek ısı boyayı eritip zımpara kağıdını anında tıkar.',
            isCorrect: true,
            feedback: 'Doğru! Düşük devir sürtünme ısısını kontrol altında tutar.',
          },
          {
            id: 'b',
            label: 'Düşük devirde makine toz üretmez.',
            isCorrect: false,
            feedback: 'Toz yine oluşur; amaç boyanın ısınarak erimesini önlemektir.',
          },
          {
            id: 'c',
            label: 'Yalnızca pil tasarrufu içindir.',
            isCorrect: false,
            feedback: 'Ana sebep yüzey ısısını kontrol etmektir.',
          },
        ],
      },
    ],
    exam: [
      {
        question: (n) => `${n} ile MDF veya egzotik sert ağaç zımparalarken en kritik koruyucu ekipman hangisidir?`,
        options: [
          {
            id: 'a',
            label: 'FFP2/P2 sınıfı toz maskesi ve aktif toz emiş bağlantısı.',
            isCorrect: true,
            feedback: 'Doğru! İnce zımpara tozu akciğer sağlığı için en önemli risktir.',
          },
          {
            id: 'b',
            label: 'Yalnızca kulak tıkacı yeterlidir.',
            isCorrect: false,
            feedback: 'İnce ahşap tozunda mutlaka solunum koruması gerekir.',
          },
          {
            id: 'c',
            label: 'Hiçbir ekipmana gerek yoktur.',
            isCorrect: false,
            feedback: 'Gözlük ve toz maskesi mutlaka kullanılmalıdır.',
          },
        ],
      },
      {
        question: () => 'Kaplamalı (ince ahşap kaplama) bir tablada zımparalama yaparken en büyük risk nedir?',
        options: [
          {
            id: 'a',
            label: 'Kaba kumla uzun süre aynı noktada kalıp ince kaplamayı delmek.',
            isCorrect: true,
            feedback: 'Doğru! Kaplamalı yüzeyde P150–P220 ince kum ve sürekli hareket kullanılır.',
          },
          {
            id: 'b',
            label: 'Yüzeyin fazla soğuması.',
            isCorrect: false,
            feedback: 'Kaplama tabakası 0.6 mm kadar ince olabilir ve kolayca aşınır.',
          },
          {
            id: 'c',
            label: 'Toz kutusunun boş kalması.',
            isCorrect: false,
            feedback: 'Asıl risk kaplamanın aşınarak alt MDF’nin çıkmasıdır.',
          },
        ],
      },
      {
        question: () => 'Zımpara tabanında yırtık veya kenarı kalkmış zımpara kağıdı kullanılırsa ne olur?',
        options: [
          {
            id: 'a',
            label: 'Cırtlı taban zarar görür ve ahşap yüzeyde derin çizikler oluşur.',
            isCorrect: true,
            feedback: 'Doğru! Hasarlı zımpara kağıdı derhal yenisiyle değiştirilmelidir.',
          },
          {
            id: 'b',
            label: 'Kenarları daha kolay zımparalar.',
            isCorrect: false,
            feedback: 'Yırtık kağıt taban köpüğünü parçalar.',
          },
          {
            id: 'c',
            label: 'Makine daha sessiz çalışır.',
            isCorrect: false,
            feedback: 'Dengesiz yük titreşimi artırır.',
          },
        ],
      },
      {
        question: () => 'Yağlı veya keten yağı sürülmüş bez ve zımpara tozları iş bitiminde nasıl bertaraf edilmelidir?',
        options: [
          {
            id: 'a',
            label: 'Kendiliğinden tutuşma riskine karşı metal kapta suyla veya açık havada düz serilerek.',
            isCorrect: true,
            feedback: 'Harika güvenlik bilinci! Kuruyan yağlı talaş ve bezler kapalı yığında kendi kendine ısınabilir.',
          },
          {
            id: 'b',
            label: 'Sıkıca top yapıp ahşap çöp kutusuna atarak.',
            isCorrect: false,
            feedback: 'Bu ciddi yangın riski doğurur.',
          },
          {
            id: 'c',
            label: 'Toz kutusunun içinde bırakarak.',
            isCorrect: false,
            feedback: 'Yağlı yüzey tozu toz haznesinde bekletilmemelidir.',
          },
        ],
      },
    ],
  },

  airflow_pneumatic: {
    paramLabels: {
      primaryLabel: 'Hava Debisi / Basınç',
      primaryUnit: '%',
      secondaryLabel: 'Nozul / Akış Açısı',
      secondaryUnit: '°',
      guideLabel: 'Regülatör Ayarı',
      guideUnit: '%',
      guardLabel: 'Filtre / Emniyet Kapağı',
    },
    parts: [
      {
        id: 'active-head',
        name: 'Emiş / Püskürtme Nozulu',
        function: 'Hava akışını veya basıncı hedef noktaya kontrollü yönlendirir.',
        description:
          'Uygulamaya göre değişen uç başlığı, talaş emişi, hava üfleme veya ince boya püskürtmesi yapar.',
        defaultState: 'Hazır',
        safetyConditions: ['Basınçlı havayı veya sıcak akımı asla vücuda doğrultma.'],
        dependencies: ['primary-adjust', 'dust-port'],
        cameraFocus: {position: [1.05, 0.92, 0.95], target: [0.25, 0.56, 0.12]},
      },
      {
        id: 'safety-guard',
        name: 'Filtre ve Emniyet Kilidi',
        function: 'İnce partikülleri tutar ve hazne kapağını basınç altında kilitler.',
        description:
          'HEPA/kartuş filtre veya basınç tahliye emniyeti sistemin güvenli sınırlar içinde çalışmasını sağlar.',
        defaultState: 'Kilitli (0°)',
        safetyConditions: ['Filtre takılı olmadan kuru ahşap tozu çekme.'],
        dependencies: ['motor-body', 'dust-port'],
        cameraFocus: {position: [0.85, 1.05, 0.85], target: [0, 0.68, 0]},
      },
      {
        id: 'primary-adjust',
        name: 'Debi / Basınç Regülatörü',
        function: 'Hava akış gücünü veya çalışma basıncını hassasça ayarlar.',
        description:
          'İşin niteliğine göre düşük veya yüksek kademe seçerek enerji tasarrufu ve kontrollü akış sağlar.',
        defaultState: '%45 Güç',
        safetyConditions: ['Bağlı el aletinin maksimum bar/debi sınırını aşma.'],
        dependencies: ['active-head', 'motor-body'],
        cameraFocus: {position: [0.68, 0.95, 1.05], target: [0.05, 0.62, 0.2]},
      },
      {
        id: 'secondary-adjust',
        name: 'Akış Yönü / Püskürtme Açısı',
        function: 'Hava jetini dar odaklı veya geniş yelpaze formuna geçirir.',
        description:
          'Yüzey temizliği, boya uygulaması veya geniş alan emişinde doğru dağılımı sağlar.',
        defaultState: '0° Odaklı',
        safetyConditions: ['Ayarlamayı cihaz beklemedeyken yap.'],
        dependencies: ['active-head'],
        cameraFocus: {position: [1.05, 0.86, 0.72], target: [0.3, 0.56, 0.15]},
      },
      {
        id: 'guide-assembly',
        name: 'Basınç Göstergesi ve Kilit',
        function: 'Anlık çalışma basıncını veya vakum dengesini izlemeni sağlar.',
        description:
          'Kilitlemeli regülatör topuzu çalışma sırasında basıncın istemsiz değişmesini önler.',
        defaultState: 'Kilitli (%50)',
        safetyConditions: ['Manometreyi düzenli kontrol ederek aşırı yüklenmeyi önle.'],
        dependencies: ['primary-adjust'],
        cameraFocus: {position: [0.82, 0.98, 0.95], target: [0.18, 0.68, 0.12]},
      },
      {
        id: 'power-control',
        name: 'Ana Güç ve Senkron Şalteri',
        function: 'Türbin veya kompresör ünitesini başlatır / otomatik moda alır.',
        description:
          'Süpürge ve talaş emiş cihazlarında senkron priz modu bağlı makine açıldığında otomatik devreye girer.',
        defaultState: 'Kapalı',
        safetyConditions: ['Islak/kuru mod geçişinde mutlaka enerjiyi kes.'],
        dependencies: ['motor-body'],
        cameraFocus: {position: [-0.75, 0.92, 1.0], target: [-0.12, 0.66, 0.18]},
      },
      {
        id: 'motor-body',
        name: 'Ana Tank ve Türbin Gövdesi',
        function: 'Hava akışı veya basınçlı hava deposunu barındırır.',
        description:
          'Tekerlekli dengeli şasi atölye içinde kolay hareket ve devrilmeye karşı kararlılık sunar.',
        defaultState: 'Hazır',
        safetyConditions: ['Kompresör tankındaki yoğuşma suyunu düzenli tahliye et.'],
        dependencies: ['power-control', 'safety-guard'],
        cameraFocus: {position: [-1.15, 0.95, 0.95], target: [0, 0.48, 0]},
      },
      {
        id: 'dust-port',
        name: 'Hortum ve Kolektör Bağlantısı',
        function: 'Esnek hortumu gövdeye hava kaçağı olmadan kilitler.',
        description:
          'Bayonet veya hızlı kaplin bağlantısı yüksek vakum/basınç altında hortumun çıkmasını önler.',
        defaultState: 'Bağlı',
        safetyConditions: ['Hızlı kaplinleri sökerken basıncı boşalt ve hortumu sıkı tut.'],
        dependencies: ['active-head', 'motor-body'],
        cameraFocus: {position: [0.55, 0.85, -1.1], target: [0.1, 0.54, -0.15]},
      },
    ],
    discoveries: [
      {
        targetPartId: 'primary-adjust',
        prompt: (n) => `${n} üzerinde akış gücünü veya basıncı ayarlayan regülatörü bul.`,
        hint: 'Üst kontrol panelindeki ayar kadranına tıkla.',
      },
      {
        targetPartId: 'safety-guard',
        prompt: () => 'Filtre ve emniyet kilidi mekanizmasını işaretle.',
        hint: 'Ana haznenin üst kapağındaki kilitli filtre ünitesidir.',
      },
      {
        targetPartId: 'active-head',
        prompt: () => 'Hava veya akışın çıkış/giriş yaptığı nozul ucunu bul.',
        hint: 'Hortum ucundaki yönlendirici başlıktır.',
      },
      {
        targetPartId: 'power-control',
        prompt: () => 'Ana güç şalterini göster.',
        hint: 'Üst gövdenin ön-sol kısmındaki anahtardır.',
      },
      {
        targetPartId: 'dust-port',
        prompt: () => 'Hortumun gövdeye bağlandığı bağlantı portunu keşfet.',
        hint: 'Hortumun ana gövdeye kilitlendiği kaplin noktasıdır.',
      },
    ],
    predictions: [
      {
        partId: 'safety-guard',
        question: () => 'Atölye süpürgesi veya talaş emiş cihazı filtresi tıkandığında ne yaşanır?',
        demoAction: {primaryParam: 75, guardRaisedDeg: 0},
        options: [
          {
            id: 'a',
            label: 'Emiş gücü belirgin şekilde düşer ve motor soğutması zayıflayarak aşırı ısınır.',
            isCorrect: true,
            feedback: 'Doğru! Düzenli filtre temizliği emiş performansını ve motor ömrünü korur.',
          },
          {
            id: 'b',
            label: 'Emiş gücü otomatik iki katına çıkar.',
            isCorrect: false,
            feedback: 'Tıkalı filtre hava akışını keser.',
          },
          {
            id: 'c',
            label: 'Hortum uzar.',
            isCorrect: false,
            feedback: 'Hava akışı düşer ve motor zorlanır.',
          },
        ],
      },
      {
        partId: 'primary-adjust',
        question: () => 'Basınçlı hava veya boya püskürtme sisteminde regülatör gereğinden yüksek açılırsa ne olur?',
        demoAction: {primaryParam: 45, guideLocked: true},
        options: [
          {
            id: 'a',
            label: 'Aşırı sislenme (overspray), parça savrulması veya bağlı alette hasar oluşur.',
            isCorrect: true,
            feedback: 'Doğru! Her alet ve boya kendi önerilen çalışma basıncında en iyi sonucu verir.',
          },
          {
            id: 'b',
            label: 'Yüzey daha düzgün boyanır.',
            isCorrect: false,
            feedback: 'Yüksek basınç boyayı havada kurutup pütürlü yüzey yapar.',
          },
          {
            id: 'c',
            label: 'Gürültü azalır.',
            isCorrect: false,
            feedback: 'Yüksek basınç gürültüyü ve enerji tüketimini artırır.',
          },
        ],
      },
      {
        partId: 'dust-port',
        question: () => 'Elektrikli kesme makinesine bağlı senkron prizli süpürge nasıl çalışır?',
        demoAction: {guideParam: 60},
        options: [
          {
            id: 'a',
            label: 'Kesme makinesi çalıştığında otomatik başlar, kapandıktan birkaç saniye sonra hortumu temizleyip durur.',
            isCorrect: true,
            feedback: 'Doğru! Gecikmeli kapanma hortum içinde talaş kalmasını engeller.',
          },
          {
            id: 'b',
            label: 'Kesme makinesini çalıştırmaz.',
            isCorrect: false,
            feedback: 'Senkron priz her iki cihazı koordineli çalıştırır.',
          },
          {
            id: 'c',
            label: 'Yalnızca su çekmek için kullanılır.',
            isCorrect: false,
            feedback: 'Temel amacı makinelerle eşzamanlı talaş emişidir.',
          },
        ],
      },
      {
        partId: 'motor-body',
        question: () => 'Kompresör tankının altındaki tahliye vanasını düzenli açmak neden gereklidir?',
        demoAction: {secondaryParam: 15},
        options: [
          {
            id: 'a',
            label: 'Havadaki nem tank içinde suya dönüşür; boşaltılmazsa tank içten paslanır.',
            isCorrect: true,
            feedback: 'Harika! Düzenli yoğuşma tahliyesi tank güvenliğini ve hava kalitesini korur.',
          },
          {
            id: 'b',
            label: 'Tankın rengini korur.',
            isCorrect: false,
            feedback: 'Amaç iç korozyonu önlemektir.',
          },
          {
            id: 'c',
            label: 'Basıncı artırır.',
            isCorrect: false,
            feedback: 'Tanktaki su hacmi azaltır ve paslanmaya yol açar.',
          },
        ],
      },
      {
        partId: 'active-head',
        question: () => 'Sıcak hava tabancası veya yüksek basınçlı yıkayıcı kullanırken mesafe neden önemlidir?',
        demoAction: {primaryParam: 55},
        options: [
          {
            id: 'a',
            label: 'Çok yakın tutmak ahşap liflerini yakabilir veya yüzey liflerini parçalayabilir.',
            isCorrect: true,
            feedback: 'Doğru! Uygun mesafe ve sürekli hareketle çalışmak yüzeyi korur.',
          },
          {
            id: 'b',
            label: 'Ne kadar yapıştırılırsa o kadar güvenli olur.',
            isCorrect: false,
            feedback: 'Aşırı yakınlık yüzey hasarı ve geri sıçrama yaratır.',
          },
          {
            id: 'c',
            label: 'Mesafe etki etmez.',
            isCorrect: false,
            feedback: 'Basınç ve sıcaklık mesafeyle çok hızlı değişir.',
          },
        ],
      },
    ],
    exam: [
      {
        question: (n) => `${n} kullanırken basınçlı hava veya sıcak akımı neden asla cilde ya da kıyafete yöneltmemelisin?`,
        options: [
          {
            id: 'a',
            label: 'Basınçlı hava cilt altı emboli, göz yaralanması veya ciddi yanık riski taşır.',
            isCorrect: true,
            feedback: 'Doğru! Basınçlı hava ve sıcak akım asla temizlik için vücuda tutulmaz.',
          },
          {
            id: 'b',
            label: 'Yalnızca kıyafeti kırıştırır.',
            isCorrect: false,
            feedback: 'Ciddi tıbbi yaralanma tehlikesi vardır.',
          },
          {
            id: 'c',
            label: 'Motoru durdurur.',
            isCorrect: false,
            feedback: 'Doğrudan kişisel güvenlik tehlikesidir.',
          },
        ],
      },
      {
        question: () => 'İnce ahşap tozu ve yanıcı boya buharı ortamında nasıl çalışılmalıdır?',
        options: [
          {
            id: 'a',
            label: 'İyi havalandırılmış ortamda, uygun filtreli maske ile ve kıvılcım kaynaklarından uzakta.',
            isCorrect: true,
            feedback: 'Doğru! Havalandırma ve uygun filtreleme hem sağlık hem yangın güvenliği sağlar.',
          },
          {
            id: 'b',
            label: 'Tamamen kapalı penceresiz odada.',
            isCorrect: false,
            feedback: 'Solunum ve patlama/yangın riski oluşturur.',
          },
          {
            id: 'c',
            label: 'Filtreyi çıkararak.',
            isCorrect: false,
            feedback: 'Filtre her zaman takılı olmalıdır.',
          },
        ],
      },
      {
        question: () => 'Hava hortumunu basınç altındayken hızla sökmek neden tehlikelidir?',
        options: [
          {
            id: 'a',
            label: 'Hortum kamçı gibi savrularak yüze veya çevredeki eşyalara çarpabilir.',
            isCorrect: true,
            feedback: 'Doğru! Basıncı düşürüp hortumu sıkıca tutarak ayırmak gerekir.',
          },
          {
            id: 'b',
            label: 'Hortum kısalır.',
            isCorrect: false,
            feedback: 'Basınç boşalması ani savrulma yaratır.',
          },
          {
            id: 'c',
            label: 'Hiçbir tehlikesi yoktur.',
            isCorrect: false,
            feedback: 'Kamçı etkisi sık görülen bir atölye kazasıdır.',
          },
        ],
      },
      {
        question: () => 'Sıcak kül veya köz parçalarını standart atölye süpürgesiyle çekmek neden yasaktır?',
        options: [
          {
            id: 'a',
            label: 'Filtreyi ve haznedeki ahşap tozunu hızla tutuşturarak yangın çıkarır.',
            isCorrect: true,
            feedback: 'Doğru! Kül için yalnızca soğumuş malzemede metal hazneli kül süpürgesi kullanılır.',
          },
          {
            id: 'b',
            label: 'Sadece hortumun rengini koyulaştırır.',
            isCorrect: false,
            feedback: 'Yüksek hava akışı közü alevlendirip hazneyi yakar.',
          },
          {
            id: 'c',
            label: 'Emişi iyileştirir.',
            isCorrect: false,
            feedback: 'Ciddi yangın tehlikesidir.',
          },
        ],
      },
    ],
  },

  fastener_impulse: {
    paramLabels: {
      primaryLabel: 'Çakma Derinliği / Güç',
      primaryUnit: '%',
      secondaryLabel: 'Atış Açısı',
      secondaryUnit: '°',
      guideLabel: 'Şarjör / Kılavuz Ayarı',
      guideUnit: '%',
      guardLabel: 'Emniyet Temas Burnu',
    },
    parts: [
      {
        id: 'active-head',
        name: 'Çakma Namlusu ve Piston',
        function: 'Çivi, zımba veya sıcak tutkalı kontrollü darbeyle ahşaba uygular.',
        description:
          'Hassas hizalanan namlu ucu, bağlantı elemanını ahşap yüzeyine iz bırakmadan yerleştirir.',
        defaultState: 'Emniyette',
        safetyConditions: ['Namlu ucunu asla kendine veya bir başkasına doğrultma.'],
        dependencies: ['safety-guard', 'primary-adjust'],
        cameraFocus: {position: [0.95, 0.86, 0.9], target: [0.24, 0.48, 0]},
      },
      {
        id: 'safety-guard',
        name: 'Emniyet Temas Burnu',
        function: 'Burun ahşaba tam basmadan tetiğin atış yapmasını engeller.',
        description:
          'Mekanik güvenlik kilidi yalnızca iş parçasına tam temas halinde devre dışı kalır.',
        defaultState: 'Aktif (0°)',
        safetyConditions: ['Emniyet burnunu asla bantlayıp devre dışı bırakma.'],
        dependencies: ['active-head', 'power-control'],
        cameraFocus: {position: [0.88, 0.78, 0.88], target: [0.28, 0.36, 0]},
      },
      {
        id: 'primary-adjust',
        name: 'Darbe Derinliği Ayarı',
        function: 'Çivi/zımba başının ahşap yüzeyle sıfır veya gömülü olmasını ayarlar.',
        description:
          'Yumuşak çamda düşük derinlik, sert meşede daha yüksek darbe gücü seçilerek ezilme önlenir.',
        defaultState: '%45 Güç',
        safetyConditions: ['İlk denemeyi daima aynı ahşaptan bir fire parça üzerinde yap.'],
        dependencies: ['active-head'],
        cameraFocus: {position: [0.75, 0.92, 0.92], target: [0.16, 0.54, 0.08]},
      },
      {
        id: 'secondary-adjust',
        name: 'Uygulama Açısı ve Sıkışma Mandalı',
        function: 'Hızlı sıkışma açma erişimi ve açılı çakım dengesi sunar.',
        description:
          'Aletsiz açılan burun mandalı, nadir sıkışmalarda enerji kesildikten sonra hızlı temizlik sağlar.',
        defaultState: '0° Dik',
        safetyConditions: ['Sıkışma gidermeden önce aküyü/havayı ayır.'],
        dependencies: ['active-head'],
        cameraFocus: {position: [0.95, 0.95, 0.65], target: [0.22, 0.56, 0]},
      },
      {
        id: 'guide-assembly',
        name: 'Şarjör ve Besleme Rayı',
        function: 'Çivi veya zımba şeritlerini yaylı kızakla namluya besler.',
        description:
          'Doluluk penceresi sayesinde kalan çivi/zımba sayısını boş atış yapmadan takip edebilirsin.',
        defaultState: 'Kilitli (%50)',
        safetyConditions: ['Yalnızca modelin desteklediği ölçüde bağlantı elemanı kullan.'],
        dependencies: ['active-head'],
        cameraFocus: {position: [0.82, 0.62, 1.05], target: [0.02, 0.34, 0]},
      },
      {
        id: 'power-control',
        name: 'Emniyetli Atış Tetiği',
        function: 'Emniyet burnu basılıyken tekil ve kontrollü atış başlatır.',
        description:
          'Tekli atış modu her bağlantı için bilinçli tetik hareketi gerektirerek çift atış kazalarını önler.',
        defaultState: 'Kilitli',
        safetyConditions: ['Cihazı taşırken parmağını tetikten uzak tut.'],
        dependencies: ['safety-guard', 'motor-body'],
        cameraFocus: {position: [-0.65, 0.78, 0.98], target: [-0.08, 0.46, 0.05]},
      },
      {
        id: 'motor-body',
        name: 'Ergonomik Kabza ve Güç Ünitesi',
        function: 'Geri tepmeyi dengeler ve darbe enerjisini üretir.',
        description:
          'Kauçuk kaplı tutma kolu uzun seri montajlarda bileği destekler.',
        defaultState: 'Beklemede',
        safetyConditions: ['Boş elini çakım noktasından en az 15 cm uzakta tut.'],
        dependencies: ['power-control'],
        cameraFocus: {position: [-1.05, 0.86, 0.88], target: [-0.15, 0.48, 0]},
      },
      {
        id: 'dust-port',
        name: 'Egzoz / Güç Bağlantı Çıkışı',
        function: 'Pnömatik egzozu veya ısı tahliyesini kullanıcıdan uzağa yönlendirir.',
        description:
          'Yönlendirilebilir üst egzoz kapağı, atış anında hava ve toz üflemesini gözlerden uzak tutar.',
        defaultState: 'Yönlendirilmiş',
        safetyConditions: ['Egzoz çıkışını yüzünden uzağa çevir.'],
        dependencies: ['motor-body'],
        cameraFocus: {position: [-0.55, 1.15, -0.85], target: [-0.05, 0.66, 0]},
      },
    ],
    discoveries: [
      {
        targetPartId: 'safety-guard',
        prompt: (n) => `${n} üzerinde ahşaba basmadan atışı engelleyen emniyet burnunu bul.`,
        hint: 'Namlunun en alt ucundaki temas mekanizmasıdır.',
      },
      {
        targetPartId: 'guide-assembly',
        prompt: () => 'Çivi veya zımba şeritlerini tutan şarjör rayını işaretle.',
        hint: 'Namlu ile kabza arasında eğimli uzanan metal raydır.',
      },
      {
        targetPartId: 'primary-adjust',
        prompt: () => 'Çakma derinliğini ayarlayan kontrol tekerleğini bul.',
        hint: 'Namlu gövdesinin üst-yan tarafındaki ayar mekanizmasıdır.',
      },
      {
        targetPartId: 'power-control',
        prompt: () => 'Kontrollü atış başlatan tetiği göster.',
        hint: 'Ergonomik kabzanın ön tarafındaki tetiktir.',
      },
      {
        targetPartId: 'motor-body',
        prompt: () => 'Geri tepmeyi dengeleyen ana kabza ve güç gövdesini bul.',
        hint: 'Cihazın el ile kavranan ana gövdesidir.',
      },
    ],
    predictions: [
      {
        partId: 'safety-guard',
        question: () => 'Emniyet temas burnu ahşaba basmadan tetiğe basılırsa ne olmalıdır?',
        demoAction: {guardRaisedDeg: 0},
        options: [
          {
            id: 'a',
            label: 'Cihaz kesinlikle atış yapmamalı, güvenlik kilidi devrede kalmalıdır.',
            isCorrect: true,
            feedback: 'Doğru! Emniyet burnu kazara havaya veya ele atışı önleyen temel kilittir.',
          },
          {
            id: 'b',
            label: 'Hemen tam güçte çivi fırlatmalıdır.',
            isCorrect: false,
            feedback: 'Böyle bir durumda cihaz arızalıdır ve kesinlikle kullanılmamalıdır.',
          },
          {
            id: 'c',
            label: 'Şarjör kendiliğinden boşalmalıdır.',
            isCorrect: false,
            feedback: 'Emniyet kilidi tüm atış mekanizmasını engeller.',
          },
        ],
      },
      {
        partId: 'primary-adjust',
        question: () => 'Yumuşak çam ağacında çivi başları ahşaba fazla gömülüyorsa ne yapılmalıdır?',
        demoAction: {primaryParam: 35},
        options: [
          {
            id: 'a',
            label: 'Darbe derinliği ayarını azaltıp fire parçada test etmek.',
            isCorrect: true,
            feedback: 'Doğru! Doğru derinlik ayarı çiviyi yüzeyle tam hizada bırakır.',
          },
          {
            id: 'b',
            label: 'Cihazı ahşaptan 2 cm havada tutarak sıkmak.',
            isCorrect: false,
            feedback: 'Emniyet burnu tam basmalıdır; havada atış yapılmaz.',
          },
          {
            id: 'c',
            label: 'Gücü en sona açmak.',
            isCorrect: false,
            feedback: 'Daha yüksek güç çiviyi daha derine gömer.',
          },
        ],
      },
      {
        partId: 'active-head',
        question: () => 'İnce bir çıtaya kenara çok yakın çivi çakarken elini parçanın arkasına koymak neden tehlikelidir?',
        demoAction: {guideLocked: true},
        options: [
          {
            id: 'a',
            label: 'Çivi budak veya damar yüzünden yön değiştirip yan yüzeyden dışarı çıkabilir.',
            isCorrect: true,
            feedback: 'Kesinlikle! İnce çiviler ahşap damarını izleyip beklenmedik yönden çıkabilir.',
          },
          {
            id: 'b',
            label: 'Çivi daha sağlam tutar.',
            isCorrect: false,
            feedback: 'Ciddi el yaralanmasına neden olur.',
          },
          {
            id: 'c',
            label: 'Şarjör sıkışır.',
            isCorrect: false,
            feedback: 'Asıl tehlike çivinin saparak ele isabet etmesidir.',
          },
        ],
      },
      {
        partId: 'guide-assembly',
        question: () => 'Şarjörde çivi veya zımba sıkıştığında ilk adım ne olmalıdır?',
        demoAction: {guideParam: 50},
        options: [
          {
            id: 'a',
            label: 'Aküyü, fişi veya hava hortumunu tamamen ayırıp sonra namlu mandalını açmak.',
            isCorrect: true,
            feedback: 'Doğru! Enerji bağlıyken sıkışma gidermek çok tehlikelidir.',
          },
          {
            id: 'b',
            label: 'Tetiğe birkaç kez daha basıp açmaya çalışmak.',
            isCorrect: false,
            feedback: 'İkinci darbe pistonu bükebilir veya çiviyi fırlatabilir.',
          },
          {
            id: 'c',
            label: 'Namlu içine tornavida sokup tetiğe basmak.',
            isCorrect: false,
            feedback: 'Asla enerjili cihaza metal alet sokulmaz.',
          },
        ],
      },
      {
        partId: 'power-control',
        question: () => 'Sıcak tutkal tabancası veya çivi tabancasıyla çalışırken koruyucu gözlük neden gereklidir?',
        demoAction: {primaryParam: 50},
        options: [
          {
            id: 'a',
            label: 'Sert budaktan seken çivi veya sıçrayan sıcak tutkal göz yaralanması yapabilir.',
            isCorrect: true,
            feedback: 'Doğru! Göz koruması tüm sabitleme aletlerinde zorunludur.',
          },
          {
            id: 'b',
            label: 'Sadece parlak ışıktan korunmak içindir.',
            isCorrect: false,
            feedback: 'Temel amaç mekanik ve termal sıçramalardan korunmaktır.',
          },
          {
            id: 'c',
            label: 'Gerekli değildir.',
            isCorrect: false,
            feedback: 'Her zaman koruyucu gözlük takılmalıdır.',
          },
        ],
      },
    ],
    exam: [
      {
        question: (n) => `${n} kullanırken boş elin güvenli konumu neresi olmalıdır?`,
        options: [
          {
            id: 'a',
            label: 'Çakım noktasından en az 15 cm uzakta veya parça işkence ile sabitlenmiş halde.',
            isCorrect: true,
            feedback: 'Doğru! İşkence kullanımı en güvenli sabitleme yöntemidir.',
          },
          {
            id: 'b',
            label: 'Namlunun hemen 2 cm yanında.',
            isCorrect: false,
            feedback: 'Seken veya eğilen çivi parmağa isabet edebilir.',
          },
          {
            id: 'c',
            label: 'Parçanın tam arka yüzeyinde.',
            isCorrect: false,
            feedback: 'Çivi arka yüzden çıkabilir.',
          },
        ],
      },
      {
        question: () => 'Merdiven üzerinde veya atölyede yürürken cihaz nasıl taşınmalıdır?',
        options: [
          {
            id: 'a',
            label: 'Parmağı tetikten tamamen çekip emniyet kilidi kapalı konumda.',
            isCorrect: true,
            feedback: 'Doğru! Yürürken tetik üzerinde parmak bulundurulmaz.',
          },
          {
            id: 'b',
            label: 'Tetik basılı tutularak.',
            isCorrect: false,
            feedback: 'Burnun herhangi bir yere değmesiyle ani atış gerçekleşir.',
          },
          {
            id: 'c',
            label: 'Hava hortumundan sallayarak.',
            isCorrect: false,
            feedback: 'Cihaz her zaman kabzasından taşınır.',
          },
        ],
      },
      {
        question: () => 'Üst üste iki çiviyi aynı noktaya çakmak neden sakıncalıdır?',
        options: [
          {
            id: 'a',
            label: 'İkinci çivi alttaki çivinin başına çarpıp yüksek hızla geri sekebilir.',
            isCorrect: true,
            feedback: 'Doğru! Metal-metal çarpması sekme (ricochet) riski oluşturur.',
          },
          {
            id: 'b',
            label: 'Birleştirmeyi iki kat güçlendirir.',
            isCorrect: false,
            feedback: 'Aksine ahşabı yarar ve sekme yaratır.',
          },
          {
            id: 'c',
            label: 'Ahşabı parlatır.',
            isCorrect: false,
            feedback: 'Güvenli aralıklarla çakım yapılmalıdır.',
          },
        ],
      },
      {
        question: () => 'İş bitiminde cihazı kaldırmadan önce ne yapılmalıdır?',
        options: [
          {
            id: 'a',
            label: 'Güç kaynağını ayırıp şarjörü emniyete almak (veya tutkal tabancasını soğutmak).',
            isCorrect: true,
            feedback: 'Mükemmel! Enerjisiz depolama her atölyenin altın kuralıdır.',
          },
          {
            id: 'b',
            label: 'Güç açık şekilde tezgâhta bırakmak.',
            isCorrect: false,
            feedback: 'İstemsiz kullanım ve yangın riski doğurur.',
          },
          {
            id: 'c',
            label: 'Emniyet burnunu açık kilitlemek.',
            isCorrect: false,
            feedback: 'Emniyet mekanizması asla devre dışı bırakılmaz.',
          },
        ],
      },
    ],
  },

  precision_instrument: {
    paramLabels: {
      primaryLabel: 'Ölçüm / Hareket Açıklığı',
      primaryUnit: 'mm',
      secondaryLabel: 'Açı / Hiza Referansı',
      secondaryUnit: '°',
      guideLabel: 'Dayama / Sıkma Mesafesi',
      guideUnit: 'mm',
      guardLabel: 'Koruyucu Kapak / Kilit',
    },
    parts: [
      {
        id: 'active-head',
        name: 'Hassas Ölçüm / Çalışma Ağzı',
        function: 'Ahşap üzerinde milimetrik ölçüm, işaretleme, sıkma veya yontma sağlar.',
        description:
          'Sertleştirilmiş çelik veya lazer optik çalışma ucu, tekrarlı atölye hassasiyetinin ana noktasıdır.',
        defaultState: 'Sıfırlanmış',
        safetyConditions: ['Hassas çeneleri veya kesici ağzı düşmeye ve darbelere karşı koru.'],
        dependencies: ['guide-assembly', 'primary-adjust'],
        cameraFocus: {position: [0.9, 0.85, 0.92], target: [0.16, 0.42, 0]},
      },
      {
        id: 'safety-guard',
        name: 'Koruyucu Kılıf / Emniyet Kilidi',
        function: 'Kesici ağzı veya optik merceği kullanım dışında korur.',
        description:
          'Taşıma ve depolama sırasında hassas yüzeylerin körelmesini ve el kesiklerini önler.',
        defaultState: 'Kapalı (0°)',
        safetyConditions: ['Kesici el aletlerini iş bitiminde koruyucu kapağıyla sakla.'],
        dependencies: ['active-head'],
        cameraFocus: {position: [0.85, 0.82, 0.85], target: [0.22, 0.46, 0.08]},
      },
      {
        id: 'primary-adjust',
        name: 'Sürgü / Hassas Ayar Mekanizması',
        function: 'Ölçüm aralığını, çene açıklığını veya bıçak çıkıntısını ayarlar.',
        description:
          'Parmak tekerleği veya ince dişli ayar vidası, milimetrenin kesirlerinde hassas konumlama verir.',
        defaultState: '45 mm',
        safetyConditions: ['Sürgüyü aşırı kuvvetle zorlamadan nazikçe kaydır.'],
        dependencies: ['active-head'],
        cameraFocus: {position: [0.68, 0.88, 0.96], target: [0.05, 0.44, 0.12]},
      },
      {
        id: 'secondary-adjust',
        name: 'Açı / Skala Referansı',
        function: '90° gönye, 45° pah veya yatay/dikey terazi hizasını doğrular.',
        description:
          'Lazer kazınmış yüksek kontrastlı derecelendirme, düşük atölye ışığında dahi net okunur.',
        defaultState: '0° / 90°',
        safetyConditions: ['Ölçüm öncesi referans kenarının tozsuz olduğundan emin ol.'],
        dependencies: ['guide-assembly'],
        cameraFocus: {position: [0.78, 0.95, 0.85], target: [0, 0.46, 0]},
      },
      {
        id: 'guide-assembly',
        name: 'Referans Dayama ve Sabitleme',
        function: 'Aleti iş parçası kenarına sıfır boşlukla yaslar.',
        description:
          'İşlenmiş referans yüzeyi ve kilitleme vidası ölçünün başka bir parçaya hatasız taşınmasını sağlar.',
        defaultState: 'Kilitli (50 mm)',
        safetyConditions: ['Ölçü aktarmadan önce sabitleme vidasını kilitle.'],
        dependencies: ['active-head', 'secondary-adjust'],
        cameraFocus: {position: [0.95, 0.84, 0.72], target: [-0.12, 0.4, 0]},
      },
      {
        id: 'power-control',
        name: 'Sıfırlama (ZERO) / Kilit Düğmesi',
        function: 'Dijital ekranı sıfırlar, lazeri açar veya kilit mekanizmasını yönetir.',
        description:
          'Tek dokunuşla referans sıfırlama sayesinde fark ölçümleri hatasız yapılabilir.',
        defaultState: 'Hazır',
        safetyConditions: ['Lazer ışınına asla doğrudan gözle bakma.'],
        dependencies: ['motor-body'],
        cameraFocus: {position: [0.35, 0.96, 0.95], target: [0, 0.48, 0.14]},
      },
      {
        id: 'motor-body',
        name: 'Ana Gövde ve Ergonomik Sap',
        function: 'Dengeli tutuş ve uzun ömürlü mekanik doğruluk sağlar.',
        description:
          'Paslanmaz çelik, alüminyum veya sert ahşap ergonomik gövde bükülmeden referans doğruluğunu korur.',
        defaultState: 'Kalibre',
        safetyConditions: ['Hassas ölçüm aletlerini çekiç veya levye gibi kullanma.'],
        dependencies: ['primary-adjust'],
        cameraFocus: {position: [-1.02, 0.86, 0.88], target: [-0.08, 0.44, 0]},
      },
      {
        id: 'dust-port',
        name: 'Kalibrasyon ve Bakım Noktası',
        function: 'Düzenli sıfır noktası kontrolü ve ince yağlama bakımı sağlar.',
        description:
          'Temiz kızak yüzeyleri ve hafif koruyucu yağ tabakası paslanmayı önleyip hassasiyeti yıllarca korur.',
        defaultState: 'Temiz',
        safetyConditions: ['Kullanım sonrası talaş ve nemi kuru bezle sil.'],
        dependencies: ['motor-body'],
        cameraFocus: {position: [-0.65, 0.78, -0.95], target: [-0.15, 0.4, -0.05]},
      },
    ],
    discoveries: [
      {
        targetPartId: 'active-head',
        prompt: (n) => `${n} üzerinde hassas ölçüm veya çalışma yapan ana ağzı bul.`,
        hint: 'İş parçasına doğrudan temas eden ön çalışma ucudur.',
      },
      {
        targetPartId: 'primary-adjust',
        prompt: () => 'Ölçü açıklığını veya konumu değiştiren hassas ayar mekanizmasını işaretle.',
        hint: 'Gövde üzerindeki hareketli sürgü veya ayar tekerleğidir.',
      },
      {
        targetPartId: 'guide-assembly',
        prompt: () => 'İş parçası kenarına oturan referans dayama ve kilidi bul.',
        hint: 'Parça kenarına hizalanan taban veya çene dayamasıdır.',
      },
      {
        targetPartId: 'power-control',
        prompt: () => 'Sıfırlama veya kilit kontrol düğmesini göster.',
        hint: 'Üst yüzeydeki kontrol düğmesine tıkla.',
      },
      {
        targetPartId: 'safety-guard',
        prompt: () => 'Ağız veya mercek koruyucu kilidi bul.',
        hint: 'Çalışma ucunun hemen yanındaki koruyucu parçadır.',
      },
    ],
    predictions: [
      {
        partId: 'guide-assembly',
        question: () => 'Bir ölçüyü kumpas, gönye veya işaretleme aletiyle başka bir parçaya aktarırken neden kilitleme vidası sıkılır?',
        demoAction: {guideLocked: true, primaryParam: 55},
        options: [
          {
            id: 'a',
            label: 'Taşıma sırasında sürgünün kaymasını önleyip iki parçayı birebir aynı ölçüde işaretlemek için.',
            isCorrect: true,
            feedback: 'Doğru! Kilitli aktarım ahşap birleştirmelerinde sıfır boşluklu uyum sağlar.',
          },
          {
            id: 'b',
            label: 'Aletin ağırlığını artırmak için.',
            isCorrect: false,
            feedback: 'Amaç ölçünün bozulmadan aktarılmasıdır.',
          },
          {
            id: 'c',
            label: 'Skala rakamlarını büyütmek için.',
            isCorrect: false,
            feedback: 'Kilitleme vidası mekanik sabitleme sağlar.',
          },
        ],
      },
      {
        partId: 'primary-adjust',
        question: () => 'Ölçüm aletinin sıfır noktası kirli talaş yüzünden 0.5 mm kayık başlarsa ne olur?',
        demoAction: {primaryParam: 35},
        options: [
          {
            id: 'a',
            label: 'Tüm kesim ve zıvana ölçüleri hatalı çıkar; birleştirmeler tam oturmaz.',
            isCorrect: true,
            feedback: 'Doğru! Her ölçüm öncesi çenelerin ve referans yüzeyinin temizliği kontrol edilir.',
          },
          {
            id: 'b',
            label: 'Ahşap kendiliğinden hatayı kapatır.',
            isCorrect: false,
            feedback: '0.5 mm hata özellikle zıvana ve gönye birleşimlerinde açık boşluk bırakır.',
          },
          {
            id: 'c',
            label: 'Yalnızca son parça etkilenir.',
            isCorrect: false,
            feedback: 'Hata tüm parçalara zincirleme yansır.',
          },
        ],
      },
      {
        partId: 'active-head',
        question: () => 'Keskin bir el aleti (iskarpela, el rendesi, Japon testeresi) kullanırken iki elin konumu nasıl olmalıdır?',
        demoAction: {guideParam: 45},
        options: [
          {
            id: 'a',
            label: 'Her iki el daima kesici ağzın arkasında, parça ise işkenceyle sabitlenmiş olmalıdır.',
            isCorrect: true,
            feedback: 'Doğru! Kesici ağzın önünde asla el bulunmamalıdır.',
          },
          {
            id: 'b',
            label: 'Bir el parçayı kesici ağzın önünde tutmalıdır.',
            isCorrect: false,
            feedback: 'Kesici ağız kaydığında ağır kesik oluşur.',
          },
          {
            id: 'c',
            label: 'Körelmiş ağızla daha sert bastırmak daha güvenlidir.',
            isCorrect: false,
            feedback: 'Kör ağız daha fazla güç gerektirip kontrolden çıkabilir; keskin alet daha güvenlidir.',
          },
        ],
      },
      {
        partId: 'secondary-adjust',
        question: () => 'Bir marangoz gönyesinin 90° doğruluğunu atölyede nasıl hızlıca test edebilirsin?',
        demoAction: {secondaryParam: 0},
        options: [
          {
            id: 'a',
            label: 'Düz bir kenardan çizgi çizip gönyeyi ters çevirerek aynı noktadan ikinci çizgiyle çakıştırarak.',
            isCorrect: true,
            feedback: 'Harika usta tekniği! İki çizgi tamamen çakışıyorsa gönye kusursuz 90°’dir.',
          },
          {
            id: 'b',
            label: 'Yalnızca göz kararı bakarak.',
            isCorrect: false,
            feedback: 'Göz kararı 0.5° sapmayı fark etmek zordur.',
          },
          {
            id: 'c',
            label: 'Tezgâha vurarak.',
            isCorrect: false,
            feedback: 'Darbe gönyenin hassasiyetini tamamen bozar.',
          },
        ],
      },
      {
        partId: 'safety-guard',
        question: () => 'Lazer hizalama veya lazer mesafe ölçer kullanırken en temel güvenlik kuralı nedir?',
        demoAction: {guardRaisedDeg: 0},
        options: [
          {
            id: 'a',
            label: 'Lazer ışınına doğrudan bakmamak ve başkalarının göz hizasına doğrultmamak.',
            isCorrect: true,
            feedback: 'Doğru! Lazer optik ışını retina için zararlı olabilir.',
          },
          {
            id: 'b',
            label: 'Aynaya tutup gözle incelemek.',
            isCorrect: false,
            feedback: 'Yansıyan lazer ışını da göz için risklidir.',
          },
          {
            id: 'c',
            label: 'Merceği zımparayla silmek.',
            isCorrect: false,
            feedback: 'Optik mercek yalnızca yumuşak mikrofiber bezle temizlenir.',
          },
        ],
      },
    ],
    exam: [
      {
        question: (n) => `${n} gibi hassas bir atölye aletinin doğruluğunu uzun yıllar korumak için ne yapılmalıdır?`,
        options: [
          {
            id: 'a',
            label: 'Kullanım sonrası temizleyip koruyucu kılıfında, darbesiz ve kuru ortamda saklamak.',
            isCorrect: true,
            feedback: 'Doğru! Temiz ve darbesiz saklama hassas kalibrasyonu korur.',
          },
          {
            id: 'b',
            label: 'Çekiç ve vidalarla aynı kutuya atmak.',
            isCorrect: false,
            feedback: 'Darbeler hassas yüzeyleri ve çeneleri bozar.',
          },
          {
            id: 'c',
            label: 'Suyla yıkayıp ıslak bırakmak.',
            isCorrect: false,
            feedback: 'Nem paslanmaya ve elektronik arızaya yol açar.',
          },
        ],
      },
      {
        question: () => 'İşkence ile yapıştırma yaparken ahşap yüzeyde ezilme izi kalmaması için ne kullanılır?',
        options: [
          {
            id: 'a',
            label: 'Çeneler ile iş parçası arasına koruyucu yumuşak takoz veya ped yerleştirmek.',
            isCorrect: true,
            feedback: 'Doğru! Koruyucu takoz basıncı yayar ve iz kalmasını önler.',
          },
          {
            id: 'b',
            label: 'İşkenceyi boru uzatmasıyla sonuna kadar sıkmak.',
            isCorrect: false,
            feedback: 'Aşırı sıkma ahşabı ezer ve tutkalı ek yerinden tamamen dışarı atar.',
          },
          {
            id: 'c',
            label: 'Sadece tek işkenceyle ucundan tutturmak.',
            isCorrect: false,
            feedback: 'Dengeli baskı için karşılıklı hizalı işkence gerekir.',
          },
        ],
      },
      {
        question: () => 'Ahşap ölçümünde "iki kere ölç, bir kere kes" ilkesi neden önemlidir?',
        options: [
          {
            id: 'a',
            label: 'Referans kenarını doğrulamak malzeme israfını ve birleştirme hatalarını önler.',
            isCorrect: true,
            feedback: 'Doğru! Doğru ölçüm kaliteli ahşap işçiliğinin yarısıdır.',
          },
          {
            id: 'b',
            label: 'Sadece zaman harcamak içindir.',
            isCorrect: false,
            feedback: 'Hatalı kesimi düzeltmek çok daha fazla zaman ve kereste kaybettirir.',
          },
          {
            id: 'c',
            label: 'Ölçüm aletini ısıtır.',
            isCorrect: false,
            feedback: 'Amaç ölçüm doğruluğundan emin olmaktır.',
          },
        ],
      },
      {
        question: () => 'Keskin el aletlerini (iskarpela, rende, testere) başka birine uzatırken doğru yöntem nedir?',
        options: [
          {
            id: 'a',
            label: 'Kesici ağzı kapalı veya kendinize dönük tutup sap kısmını uzatarak.',
            isCorrect: true,
            feedback: 'Mükemmel! Sap kısmından uzatmak temel atölye görgüsü ve güvenliğidir.',
          },
          {
            id: 'b',
            label: 'Keskin ucundan fırlatarak.',
            isCorrect: false,
            feedback: 'Asla el aleti fırlatılmaz.',
          },
          {
            id: 'c',
            label: 'Kesici ağız karşıya bakacak şekilde uzatarak.',
            isCorrect: false,
            feedback: 'Alıcı kişinin elini kesme riski taşır.',
          },
        ],
      },
    ],
  },
};

export function buildUniversalCurriculum(product: ProductEntry): UniversalDeviceCurriculum {
  const profile = resolveSimulationProfile(product);
  const template = ARCHETYPE_TEMPLATES[profile.archetype];
  const {paramLabels, controlPoints} = applyTypeControlOverrides(
    product,
    template.paramLabels,
    template.parts
  );

  const discoveryMissions: UniversalDiscoveryMission[] = template.discoveries.map((d, idx) => ({
    id: `${product.slug}-disc-${idx + 1}`,
    targetPartId: d.targetPartId,
    prompt: d.prompt(product.fullName),
    hint: d.hint,
  }));

  const predictQuestions: UniversalPredictQuestion[] = template.predictions.map((q, idx) => ({
    id: `${product.slug}-pred-${idx + 1}`,
    partId: q.partId,
    question: q.question(product.fullName),
    demoAction: q.demoAction,
    options: q.options,
  }));

  const practiceScenarios: UniversalPracticeScenario[] = [
    {
      id: `${product.slug}-prac-1`,
      kind: 'simulation',
      title: 'Senaryo 1 · Standart Güvenli Çalışma Kurulumu',
      brief: `${product.fullName} ile standart bir ahşap işlemi için ${paramLabels.primaryLabel.toLowerCase()} değerini 30–50 ${paramLabels.primaryUnit} aralığına getir, ${paramLabels.secondaryLabel.toLowerCase()} ayarını 0${paramLabels.secondaryUnit} yap, koruyucuyu kapat (0°) ve kılavuzu kilitle.`,
      hint: `${paramLabels.primaryLabel} 30–50 ${paramLabels.primaryUnit}, koruyucu 0° ve kılavuz kilitli olmalı.`,
      initialState: {
        primaryParam: 75,
        secondaryParam: 15,
        guideParam: 45,
        guardRaisedDeg: 25,
        guideLocked: false,
        explodedFactor: 0,
      },
      validate: (s) => {
        if (s.guardRaisedDeg > 2) {
          return {
            passed: false,
            feedback: `${paramLabels.guardLabel} kapalı (0°) olmadan çalışma başlatılamaz.`,
          };
        }
        if (!s.guideLocked) {
          return {passed: false, feedback: 'Çalışma öncesi kılavuz/dayama kilidini kapatmalısın.'};
        }
        if (s.secondaryParam > 3) {
          return {
            passed: false,
            feedback: `Standart düz işlem için ${paramLabels.secondaryLabel.toLowerCase()} 0${paramLabels.secondaryUnit} olmalıdır.`,
          };
        }
        if (s.primaryParam < 28 || s.primaryParam > 55) {
          return {
            passed: false,
            feedback: `${paramLabels.primaryLabel} değerini 30–50 ${paramLabels.primaryUnit} aralığına ayarla.`,
          };
        }
        return {
          passed: true,
          feedback: `Harika kurulum! ${product.fullName} güvenli standart döngüye başlıyor.`,
        };
      },
    },
    {
      id: `${product.slug}-prac-2`,
      kind: 'simulation',
      title: 'Senaryo 2 · Hassas Düşük Kademeli Uygulama',
      brief: `İnce ve hassas ahşap işçiliği için ${paramLabels.primaryLabel.toLowerCase()} değerini 15–32 ${paramLabels.primaryUnit} aralığına indir, ${paramLabels.guideLabel.toLowerCase()} mesafesini 60–85 ${paramLabels.guideUnit} yap, koruyucuyu kapat ve kilitle.`,
      hint: `${paramLabels.primaryLabel} 15–32 ${paramLabels.primaryUnit}, ${paramLabels.guideLabel} 60–85 ${paramLabels.guideUnit}, koruyucu 0° ve kilitli.`,
      initialState: {
        primaryParam: 68,
        secondaryParam: 0,
        guideParam: 25,
        guardRaisedDeg: 18,
        guideLocked: false,
        explodedFactor: 0,
      },
      validate: (s) => {
        if (s.guardRaisedDeg > 2) {
          return {passed: false, feedback: 'Önce koruyucuyu 0° kapalı konuma indir.'};
        }
        if (!s.guideLocked) {
          return {passed: false, feedback: 'Hassas ölçü için kılavuz kilidini kapalı konuma al.'};
        }
        if (s.primaryParam < 12 || s.primaryParam > 34) {
          return {
            passed: false,
            feedback: `${paramLabels.primaryLabel} değerini 15–32 ${paramLabels.primaryUnit} aralığına getir.`,
          };
        }
        if (s.guideParam < 58 || s.guideParam > 88) {
          return {
            passed: false,
            feedback: `${paramLabels.guideLabel} değerini 60–85 ${paramLabels.guideUnit} aralığına getir.`,
          };
        }
        return {
          passed: true,
          feedback: `Mükemmel hassasiyet! ${product.fullName} düşük kademeli çalışmayı başlatıyor.`,
        };
      },
    },
    {
      id: `${product.slug}-prac-3`,
      kind: 'simulation',
      title: 'Senaryo 3 · Açılı / Eğimli İşlem Kurulumu',
      brief: `Açılı işlem için ${paramLabels.secondaryLabel.toLowerCase()} ayarını 30–45${paramLabels.secondaryUnit} aralığına getir, ${paramLabels.primaryLabel.toLowerCase()} değerini en az 45 ${paramLabels.primaryUnit} yap, koruyucuyu kapat ve kılavuzu kilitle.`,
      hint: `${paramLabels.secondaryLabel} 30–45${paramLabels.secondaryUnit}, ${paramLabels.primaryLabel} ≥ 45 ${paramLabels.primaryUnit}, koruyucu 0° ve kilitli.`,
      initialState: {
        primaryParam: 25,
        secondaryParam: 0,
        guideParam: 50,
        guardRaisedDeg: 15,
        guideLocked: false,
        explodedFactor: 0,
      },
      validate: (s) => {
        if (s.guardRaisedDeg > 2) {
          return {passed: false, feedback: 'Açılı işlemde koruyucu mutlaka 0° kapalı konumda olmalıdır.'};
        }
        if (!s.guideLocked) {
          return {passed: false, feedback: 'Kılavuz/dayama kilitli olmalıdır.'};
        }
        if (s.secondaryParam < 28) {
          return {
            passed: false,
            feedback: `${paramLabels.secondaryLabel} değerini en az 30${paramLabels.secondaryUnit} olarak ayarla.`,
          };
        }
        if (s.primaryParam < 42) {
          return {
            passed: false,
            feedback: `${paramLabels.primaryLabel} değerini en az 45 ${paramLabels.primaryUnit} seviyesine çıkar.`,
          };
        }
        return {
          passed: true,
          feedback: `Doğru açılı kurulum! ${product.fullName} açılı çalışma animasyonuna başlıyor.`,
        };
      },
    },
    {
      id: `${product.slug}-prac-4`,
      kind: 'simulation',
      title: 'Senaryo 4 · Yüksek Kapasiteli Kontrollü Çalışma',
      brief: `Daha kalın ahşap parça için ${paramLabels.primaryLabel.toLowerCase()} değerini 60–80 ${paramLabels.primaryUnit} aralığına ayarla, ${paramLabels.secondaryLabel.toLowerCase()} 0${paramLabels.secondaryUnit} olsun, koruyucuyu kapat ve kılavuzu kilitle.`,
      hint: `${paramLabels.primaryLabel} 60–80 ${paramLabels.primaryUnit}, açı 0°, koruyucu 0° ve kilitli.`,
      initialState: {
        primaryParam: 20,
        secondaryParam: 20,
        guideParam: 40,
        guardRaisedDeg: 30,
        guideLocked: false,
        explodedFactor: 0,
      },
      validate: (s) => {
        if (s.guardRaisedDeg > 2) {
          return {passed: false, feedback: 'Yüksek kapasiteli çalışmada koruyucu 0° kapalı olmalıdır.'};
        }
        if (!s.guideLocked) {
          return {passed: false, feedback: 'Çalıştırmadan önce kılavuz kilidini kapat.'};
        }
        if (s.secondaryParam > 3) {
          return {passed: false, feedback: 'Düz yüksek kapasiteli işlem için açıyı 0° yap.'};
        }
        if (s.primaryParam < 58 || s.primaryParam > 84) {
          return {
            passed: false,
            feedback: `${paramLabels.primaryLabel} değerini 60–80 ${paramLabels.primaryUnit} aralığına getir.`,
          };
        }
        return {
          passed: true,
          feedback: `Tebrikler! ${product.fullName} güvenli yüksek kapasite testini başlatıyor.`,
        };
      },
    },
    {
      id: `${product.slug}-prac-5`,
      kind: 'fault',
      title: 'Hata Tespiti 1 · Açık Bırakılmış Güvenlik Koruyucusu',
      brief: `${product.fullName} üzerinde çalışma öncesi tehlikeli şekilde açık bırakılmış parçayı 3B modelde bulup üzerine tıkla.`,
      hint: 'Çalışma ucunun üzerindeki koruyucu kapağa veya emniyet mekanizmasına bak.',
      faultPartId: 'safety-guard',
      initialState: {
        primaryParam: 55,
        secondaryParam: 0,
        guideParam: 50,
        guardRaisedDeg: 40,
        guideLocked: true,
        explodedFactor: 0,
      },
      validate: () => ({passed: false, feedback: ''}),
    },
    {
      id: `${product.slug}-prac-6`,
      kind: 'fault',
      title: 'Hata Tespiti 2 · Kilitsiz Kılavuz / Dayama',
      brief: 'İş parçası beslenirken kayarak geri tepme veya ölçü hatasına yol açacak kilitsiz parçayı 3B model üzerinde işaretle.',
      hint: 'İş parçasını hizalayan kılavuz / dayama parçasına tıkla.',
      faultPartId: 'guide-assembly',
      initialState: {
        primaryParam: 50,
        secondaryParam: 0,
        guideParam: 65,
        guardRaisedDeg: 0,
        guideLocked: false,
        explodedFactor: 0,
      },
      validate: () => ({passed: false, feedback: ''}),
    },
  ];

  const examQuestions: UniversalExamQuestion[] = template.exam.map((q, idx) => ({
    id: `${product.slug}-exam-${idx + 1}`,
    question: q.question(product.fullName),
    options: q.options,
  }));

  return {
    product,
    profile,
    initialState: INITIAL_UNIVERSAL_STATE,
    paramLabels,
    controlPoints,
    discoveryMissions,
    predictQuestions,
    practiceScenarios,
    examQuestions,
  };
}
