import type {ProductEntry} from './catalog';
import type {UniversalControlPoint, UniversalParamLabels} from './universalCurriculum';

interface PartOverride {
  name?: string;
  function?: string;
  description?: string;
  defaultState?: string;
}

export interface TypeCurriculumOverride {
  paramLabels?: Partial<UniversalParamLabels>;
  parts?: Partial<Record<string, PartOverride>>;
}

/**
 * Per-device-type (and model-specific) authentic Turkish control-point & slider overrides.
 * Ensures manual tools never show fake electric motors/power switches, pneumatic nailers
 * never show batteries, glue guns never show nail magazines, and lasers/hand tools never
 * show caliper jaws or zero buttons.
 */
const TYPE_OVERRIDES: Record<string, TypeCurriculumOverride> = {
  'kizakli-gonye-testeresi': {
    paramLabels: {
      primaryLabel: 'Kesme Derinliği / Kızak Strok',
      primaryUnit: 'mm',
      secondaryLabel: 'Şev (Eğim) Açısı',
      secondaryUnit: '°',
      guideLabel: 'Gönye Tabla Açısı',
      guideUnit: '°',
      guardLabel: 'Alt Bıçak Koruyucu',
    },
    parts: {
      'active-head': {name: '216/254 mm Gönye Kesme Bıçağı', function: 'Sürgülü kol aşağı indiğinde temiz enine ve gönye kesim yapar.'},
      'safety-guard': {name: 'Otomatik Açılan Alt Bıçak Muhafazası', function: 'Testere kolu indirildikçe bıçağı açar, kalkınca tekrar kapatır.'},
      'primary-adjust': {name: 'Çift Krom Sürgü Rayı ve Derinlik Stoperi', function: 'Geniş profilleri tek geçişte kesmek için başlığı ileri-geri taşır.'},
      'secondary-adjust': {name: 'Şev (Bevel) Kilitleme Kolu', function: 'Testere başlığını 0°–45° açılı şev kesimi için yatırır.'},
      'guide-assembly': {name: 'Döner Gönye Tablası ve Yüksek Arka Siper', function: 'İş parçasını sırtına yaslar ve sol/sağ gönye açısını kilitler.'},
      'power-control': {name: 'D-Kabza Emniyetli Tetik', function: 'Çift aşamalı emniyet mandalı ile motoru kontrollü çalıştırır.'},
      'motor-body': {name: 'Mafsallı Testere Kolu ve Motor Bloğu', function: 'Yaylı dengeleme mekanizmasıyla bıçağı kesim hattına indirir.'},
      'dust-port': {name: 'Arka Talaş Torbası ve Emiş Çıkışı', function: 'Kesim arkasından fırlayan talaşı torbada veya süpürgede toplar.'},
    },
  },
  'tezgah-tipi-kil-testere': {
    paramLabels: {
      primaryLabel: 'Strok Hızı',
      primaryUnit: '%',
      secondaryLabel: 'Tabla Eğimi',
      secondaryUnit: '°',
      guideLabel: 'Baskı Ayağı ve Üfleyici',
      guideUnit: 'mm',
      guardLabel: 'Şeffaf Parmak Koruyucu',
    },
    parts: {
      'active-head': {name: 'İnce Kıl Testere Bıçağı', function: 'İnce levhalarda çok dar dönüş yarıçaplı oyma ve iç boşaltma yapar.'},
      'safety-guard': {name: 'Şeffaf Parmak ve Baskı Koruyucu', function: 'Parçayı tablaya bastırır ve parmakları ince bıçaktan uzak tutar.'},
      'primary-adjust': {name: 'Elektronik Devir ve Bıçak Gergi Kolu', function: 'Malzemeye göre vuruş hızını ve bıçak gerginliğini ayarlar.'},
      'secondary-adjust': {name: '0°–45° Eğilebilir Döküm Tabla', function: 'Kakma ve açılı maket kesimleri için çalışma açısını ayarlar.'},
      'guide-assembly': {name: 'Esnek Toz Üfleme Nozulu ve Çalışma Işığı', function: 'Kesim çizgisini talaştan temiz tutar ve aydınlatır.'},
      'motor-body': {name: 'Döküm Taban ve Paralel C-Kollar', function: 'Titreşimi emen ağır gövde ve senkron çalışan üst-alt kıl kolları.'},
    },
  },
  'kombine-planya-ve-kalinlik': {
    paramLabels: {
      primaryLabel: 'Talaş / Kalınlık Yüksekliği',
      primaryUnit: 'mm',
      secondaryLabel: 'Yan Siper Eğimi',
      secondaryUnit: '°',
      guideLabel: 'Planya Yan Siperi',
      guideUnit: 'mm',
      guardLabel: 'Bıçak Tamburu Köprü Koruyucu',
    },
    parts: {
      'primary-adjust': {name: 'Alt Kalınlık Tablası Yükseltme Krankı', function: 'Alt tünelden geçen kerestenin nihai kalınlığını milimetrik ayarlar.'},
      'secondary-adjust': {name: 'Üst Giriş/Çıkış Tablası ve Alt Kalınlık Yatağı', function: 'Üstte yüzey düzeltme, altta otomatik beslemeli kalınlık eşitleme sunar.'},
      'dust-port': {name: 'Dönüştürülebilir Talaş Emiş Davlumbazı', function: 'Planya ve kalınlık modları arasında ters çevrilerek takılan emiş başlığı.'},
    },
  },
  'bagimsiz-kalinlik-makinesi': {
    paramLabels: {
      primaryLabel: 'Geçiş Yüksekliği (Kalınlık)',
      primaryUnit: 'mm',
      secondaryLabel: 'Talaş Alma Derinliği',
      secondaryUnit: 'mm',
      guideLabel: 'Uzantı Tabla Hizası',
      guideUnit: '%',
      guardLabel: 'Üst Tambur Muhafaza Kapağı',
    },
    parts: {
      'active-head': {name: 'Kapalı Bıçak Tamburu ve Besleme Silindirleri', function: '4 kolonlu köprü içinde keresteyi otomatik çekerek eşit kalınlığa indirir.'},
      'safety-guard': {name: 'Kapalı Üst Köprü ve Geri Tepme Mandal Sırası', function: 'Tamburu tamamen kapatır ve kerestenin geri fırlamasını engeller.'},
      'primary-adjust': {name: 'Üst Yükseklik Ayar Krank Kolu', function: 'Tüm motor/bıçak köprüsünü 4 krom sütun üzerinde hassasça indirir/kaldırır.'},
      'secondary-adjust': {name: 'Katlanır Paslanmaz Giriş/Çıkış Tablaları', function: 'Uzun tahtaların giriş ve çıkışta sarkmasını (snipe) azaltır.'},
      'guide-assembly': {name: 'Ön Kalınlık Göstergesi ve Derinlik Stoperi', function: 'Tekrarlı seri geçişlerde hedef kalınlığı hızlıca sabitler.'},
    },
  },
  'sutunlu-matkap': {
    paramLabels: {
      primaryLabel: 'Delme Derinliği',
      primaryUnit: 'mm',
      secondaryLabel: 'Tabla Eğimi',
      secondaryUnit: '°',
      guideLabel: 'Mengene / Tabla Konumu',
      guideUnit: 'mm',
      guardLabel: 'Şeffaf Mandren Siperi',
    },
    parts: {
      'active-head': {name: 'Anahtarsız / Dişli Mandren ve Matkap Ucu', function: 'Dikey sabit eksende tam 90° hassas delik açar.'},
      'safety-guard': {name: 'Şeffaf Mandren Koruyucu Siper', function: 'Dönen mandren ve fırlayan talaşa karşı operatörü korur.'},
      'primary-adjust': {name: '3 Kollu İndirme Çarkı ve Derinlik Stoperi', function: 'Mili kontrollü bastırarak belirlenen derinlikte otomatik durdurur.'},
      'secondary-adjust': {name: 'Döküm Taban ve Yükseltilebilir Çalışma Tablası', function: 'İş parçasını tam eksende destekler ve açılı delme için eğilir.'},
      'guide-assembly': {name: 'Hızlı Sıkma Mengenesi / Paralel Dayama', function: 'Parçanın matkapla birlikte dönüp savrulmasını önler.'},
      'power-control': {name: 'Acil Stop ve Dijital/Kayış Hız Kontrolü', function: 'Malzeme çapına uygun devri seçer ve acil durumda motoru keser.'},
      'motor-body': {name: 'Tek Çelik Sütun ve Üst Motor/Kasnak Başlığı', function: 'Dikey rijitliği sağlayan sütun ve tahrik ünitesi.'},
      'dust-port': {name: 'Entegre Lazer Hizalama / Talaş Bölgesi', function: 'Delik merkezini nokta/çapraz lazerle işaretler.'},
    },
  },
  'tezgah-tipi-freze': {
    paramLabels: {
      primaryLabel: 'Mil / Bıçak Yüksekliği',
      primaryUnit: 'mm',
      secondaryLabel: 'Devir Kademesi',
      secondaryUnit: '%',
      guideLabel: 'Bölünmüş Arka Siper',
      guideUnit: 'mm',
      guardLabel: 'Şeffaf Üst Freze Siperi',
    },
    parts: {
      'active-head': {name: 'Tabla Altından Yükselen Ters Freze Mili', function: 'Sabit tezgâh açıklığından çıkarak seri kenar profili ve kanal açar.'},
      'safety-guard': {name: 'Şeffaf Üst Bıçak Koruyucu ve Baskı Tarakları', function: 'Ellerin bıçağa yaklaşmasını önler ve parçayı siperliğe bastırır.'},
      'guide-assembly': {name: 'Mikro Ayarlı Bölünmüş Alüminyum Siper', function: 'Bıçak çevresinde minimum boşluk bırakarak temiz kenar kılavuzluğu yapar.'},
      'secondary-adjust': {name: 'Döküm/Alüminyum Freze Masası ve Yan Uzatmalar', function: 'Uzun ahşap profilleri sarsıntısız taşıyan geniş tezgâh yüzeyi.'},
    },
  },
  'ahsap-tornasi': {
    paramLabels: {
      primaryLabel: 'Devir Kademesi',
      primaryUnit: '%',
      secondaryLabel: 'Bıçak Dayanağı Açısı',
      secondaryUnit: '°',
      guideLabel: 'Gezer Punta Mesafesi',
      guideUnit: 'mm',
      guardLabel: 'Başlık ve Kayış Muhafazası',
    },
    parts: {
      'active-head': {name: 'Fener Mili (Headstock) ve Dönen Ahşap Parça', function: 'Kütüğü ekseninde döndürerek silindirik mobilya ayağı ve kase şekillendirir.'},
      'safety-guard': {name: 'Kasnak / Devir Koruma Kapağı', function: 'Tahrik kayışını kapatır ve yalnızca durgun halde açılır.'},
      'primary-adjust': {name: 'Elektronik / Kayışlı Devir Ayarı', function: 'Parça çapı büyüdükçe daha düşük, güvenli dönme hızı seçilmesini sağlar.'},
      'secondary-adjust': {name: 'Çift Çelik Kızak Yatağı', function: 'Gezer punta ve bıçak dayama sehpasını hassas eksende taşır.'},
      'guide-assembly': {name: 'Hareketli Bıçak Dayanağı (Banjo) ve Gezer Punta', function: 'Torna iskarpelasını destekler ve parçayı karşı merkezden sıkıştırır.'},
      'dust-port': {name: 'Punta Sıkma El Çarkı (Tailstock)', function: 'Döner puntayı ahşabın merkezine kilitleyen arka vida çarkı.'},
    },
  },
  'bant-ve-disk-zimpara': {
    paramLabels: {
      primaryLabel: 'Bant Takip / Gergi Ayarı',
      primaryUnit: '%',
      secondaryLabel: 'Bant Kolu ve Disk Tabla Açısı',
      secondaryUnit: '°',
      guideLabel: 'Gönye Açı Dayaması',
      guideUnit: '°',
      guardLabel: 'Alt Disk ve Bant Muhafazası',
    },
    parts: {
      'active-head': {name: 'Yatay/Dikey Zımpara Bandı ve 150 mm Disk', function: 'Hem uzun kenar düzeltme hem de açılı uç taşlama işlemlerini tek gövdede yapar.'},
      'safety-guard': {name: 'Alt Disk Muhafazası ve Bant Yan Kapağı', function: 'Yukarı dönen tehlikeli disk yarısını kapatır; yalnızca aşağı dönen yarı kullanılır.'},
      'secondary-adjust': {name: 'Eğilebilir Alüminyum Disk Tablası', function: '0°–45° hassas uç ve pah zımparalaması için destek sunar.'},
    },
  },
  'salinimli-silindir-zimpara': {
    paramLabels: {
      primaryLabel: 'Salınım ve Tambur Seçimi',
      primaryUnit: '%',
      secondaryLabel: 'Zımpara Kum İnceliği',
      secondaryUnit: 'P',
      guideLabel: 'Tabla Eklenti Halkası',
      guideUnit: 'mm',
      guardLabel: 'Alt Talaş Emiş Haznesi',
    },
    parts: {
      'active-head': {name: 'Dikey Salınımlı Zımpara Tamburu (ve Bant Modülü)', function: 'Hem dönüp hem yukarı-aşağı salınarak iç kavislerde yatay çizik bırakmaz.'},
      'secondary-adjust': {name: 'Sabit Döküm Çalışma Tablası', function: 'Eğrisel iş parçalarını tam 90° dik tutarak zımparalanmasını sağlar.'},
      'guide-assembly': {name: 'Yedek Tambur ve Tabla Halkası Saklama Yuvaları', function: '6 farklı çapta silindiri ve sıfır boşluklu halkaları gövdede düzenli saklar.'},
    },
  },
  'sulu-bileme-makinesi': {
    paramLabels: {
      primaryLabel: 'Destek Çubuğu Yüksekliği',
      primaryUnit: 'mm',
      secondaryLabel: 'Bileme Pah Açısı',
      secondaryUnit: '°',
      guideLabel: 'Açı Mastarı Konumu',
      guideUnit: 'mm',
      guardLabel: 'Su Teknesi / Kıvılcım Siperi',
    },
    parts: {
      'active-head': {name: 'Yavaş Devirli Sulu Kumtaşı ve Deri Honlama Çarkı', function: 'Çeliği yakmadan soğuk taşlar ve deri tekerlekle kılağıyı parlatır.'},
      'safety-guard': {name: 'Su Banyosu Teknesi ve Koruma Siperi', function: 'Taşı sürekli soğutur; kuru taş tarafında kıvılcım sıçramasını önler.'},
      'guide-assembly': {name: 'Üniversal Çelik Destek Çubuğu', function: 'İskarpela ve rende tığlarının tam 25°–30° açıda sabitlenmesini sağlar.'},
      'dust-port': {name: 'Su Tahliye ve Honlama Macunu Bölgesi', function: 'Kullanım sonrası su teknesinin boşaltılması taşta çatlamayı önler.'},
    },
  },
  'el-tipi-daire-testere': {
    paramLabels: {
      primaryLabel: 'Kesme Derinliği',
      primaryUnit: 'mm',
      secondaryLabel: 'Gönye Eğim Açısı',
      secondaryUnit: '°',
      guideLabel: 'Paralel Yan Dayama',
      guideUnit: 'mm',
      guardLabel: 'Yaylı Alt Bıçak Koruyucu',
    },
    parts: {
      'active-head': {name: '190 mm El Daire Testere Bıçağı', function: 'Masif ahşap ve plakaları doğrudan tezgâh üzerinde boydan boya keser.'},
      'safety-guard': {name: 'Otomatik Kapanan Yaylı Alt Muhafaza', function: 'Ahşap ilerlerken açılır, kesim biter bitmez bıçağın altını örter.'},
      'secondary-adjust': {name: 'Damgalı Çelik/Alüminyum Alt Taban', function: '0°–56° eğim kesimlerinde yüzeye düz basar.'},
      'power-control': {name: 'Üst D-Kabza Emniyetli Tetik', function: 'Başparmak kilidi açılmadan tetiğin basılmasını önler.'},
    },
  },
  'rayli-dalma-testere': {
    paramLabels: {
      primaryLabel: 'Dalma Derinliği Stoperi',
      primaryUnit: 'mm',
      secondaryLabel: 'Eğim Açısı',
      secondaryUnit: '°',
      guideLabel: 'Alüminyum Kılavuz Rayı',
      guideUnit: 'mm',
      guardLabel: 'Kapalı Dalma Muhafazası',
    },
    parts: {
      'active-head': {name: 'Kapalı Gövdeli 165 mm Dalma Bıçağı', function: 'Normalde gövde içinde gizlidir; yalnızca bastırıldığında kılavuz raydan dalar.'},
      'safety-guard': {name: 'Tam Kapalı Dalma Kalkanı ve Kıymık Şeridi', function: 'Bıçağı her yönden kapatır ve temiz talaş vakumlaması sağlar.'},
      'guide-assembly': {name: 'Kaymaz Alüminyum Kılavuz Rayı', function: 'Sıfır sapma ve kıymıksız mobilya levha kesimi için testereyi taşır.'},
    },
  },
  'tilki-kuyrugu-testere': {
    paramLabels: {
      primaryLabel: 'Strok Hızı',
      primaryUnit: '%',
      secondaryLabel: 'Dayama Pabucu Açısı',
      secondaryUnit: '°',
      guideLabel: 'Pabuç Uzatma Mesafesi',
      guideUnit: 'mm',
      guardLabel: 'Ön Kauçuk Kavrama Bölgesi',
    },
    parts: {
      'active-head': {name: 'İleri Uzanan Uzun Kılıç Bıçağı', function: 'Söküm, kaba kereste kısaltma ve yüzeye sıfır kesimler yapar.'},
      'secondary-adjust': {name: 'Oynar Ön Dayama Pabucu', function: 'Kesim boyunca ahşaba yaslanarak geri tepmeyi ve titreşimi sönümler.'},
      'dust-port': {name: '18V Akü Yuvası / Kablo Girişi', function: 'Aksesuar değişiminde enerjiyi tamamen kesmek için ayrılır.'},
    },
  },
  'salinimli-cok-amacli-kesici': {
    paramLabels: {
      primaryLabel: 'Salınım Frekansı',
      primaryUnit: '%',
      secondaryLabel: 'Uç Montaj Açısı',
      secondaryUnit: '°',
      guideLabel: 'Derinlik Stoperi',
      guideUnit: 'mm',
      guardLabel: 'Starlock Uç Kilidi',
    },
    parts: {
      'active-head': {name: '90° Salınımlı Starlock Dalma Bıçağı', function: 'Yüksek frekanslı mikro salınımla dar köşelerde ve kasa diplerinde sıfır kesim yapar.'},
      'safety-guard': {name: 'Hızlı Uç Kilitleme Mandalı', function: 'Bıçağı 30° aralıklarla sabitler ve çalışma sırasında gevşemeyi önler.'},
    },
  },
  'kenar-frezesi': {
    paramLabels: {
      primaryLabel: 'Mikro Derinlik Ayarı',
      primaryUnit: 'mm',
      secondaryLabel: 'Devir Ayarı',
      secondaryUnit: '%',
      guideLabel: 'Rulmanlı Kenar Kılavuzu',
      guideUnit: 'mm',
      guardLabel: 'Şeffaf Sabit Kenar Tabanı',
    },
    parts: {
      'active-head': {name: '6/8 mm Pens ve Rulmanlı Pah Bıçağı', function: 'Tek elle kenar yuvarlama, pah kırma ve laminat tıraşlama yapar.'},
      'safety-guard': {name: 'Şeffaf Kare / Kam Kilitli Sabit Taban', function: 'Bıçağı çevreden görünür tutar ve tek mandalla derinliği kilitler.'},
      'motor-body': {name: 'Tek El Kompakt Silindirik Motor Gövdesi', function: 'Çift kolon olmadan avuç içine oturan ince alüminyum/polimer gövde.'},
    },
  },
  'biskuvi-frezesi': {
    paramLabels: {
      primaryLabel: 'Bisküvi Boyutu (0 / 10 / 20)',
      primaryUnit: 'mm',
      secondaryLabel: 'Ön Siper Açısı',
      secondaryUnit: '°',
      guideLabel: 'Siper Yükseklik Ayarı',
      guideUnit: 'mm',
      guardLabel: 'Yaylı Geri Çekilen Kanal Muhafazası',
    },
    parts: {
      'active-head': {name: 'Gizli 100 mm Kanal Açma Bıçağı', function: 'Yalnızca gövde ileri itildiğinde çıkarak yarım ay kayın bisküvi yuvası açar.'},
      'secondary-adjust': {name: '0°–90° Menteşeli Alüminyum Ön Siper', function: 'Düz eklemeler ve 45° gönye köşe birleştirmeler için açıyı sabitler.'},
      'guide-assembly': {name: 'Merkez İşaretli Yükseklik Kızağı', function: 'Kanalı malzeme kalınlığının tam ortasına hizalar.'},
      'dust-port': {name: 'Arka Kumaş Toz Torbası ve Emiş Çıkışı', function: 'Kanal içindeki ince talaşı doğrudan torbaya toplar.'},
    },
  },
  'elektrikli-el-planyasi': {
    paramLabels: {
      primaryLabel: 'Talaş Derinliği (0–2 mm)',
      primaryUnit: 'mm',
      secondaryLabel: 'V-Oluk Pah Kılavuzu',
      secondaryUnit: '°',
      guideLabel: 'Yan Paralel Dayama',
      guideUnit: 'mm',
      guardLabel: 'Otomatik Park Pabucu',
    },
    parts: {
      'active-head': {name: '82 mm Yüksek Devirli Bıçak Tamburu', function: 'Kapı kenarı alma ve yüzey inceltmede kesintisiz pürüzsüz talaş kaldırır.'},
      'safety-guard': {name: 'Arka Otomatik Park Pabucu', function: 'Makine tezgâha bırakıldığında dönen bıçakların yüzeye değmesini engeller.'},
      'primary-adjust': {name: 'Ön Tırtıklı Talaş Derinliği Topuzu', function: 'Ön tabanı indirip kaldırarak 0–2 mm arası talaş kalınlığını belirler.'},
      'secondary-adjust': {name: '82 mm Alüminyum Alt Taban ve V-Olukları', function: 'Pürüzsüz kayma ve 45° kenar pah kırma kanalları sunar.'},
    },
  },
  'akulu-matkap-ve-vidalama': {
    paramLabels: {
      primaryLabel: 'Tork Kademesi (1–20)',
      primaryUnit: 'Nm',
      secondaryLabel: 'Vites / Darbe Modu',
      secondaryUnit: 'v',
      guideLabel: 'Elektronik Tetik Hızı',
      guideUnit: '%',
      guardLabel: 'Sağ/Sol Yön ve Emniyet Kilidi',
    },
    parts: {
      'active-head': {name: 'Anahtarsız 3 Çeneli Mandren', function: 'Matkap ve vidalama uçlarını tek elle merkezleyerek sıkar.'},
      'safety-guard': {name: 'Sağ/Sol Yön ve Orta Emniyet Kilidi', function: 'Orta konumda tetiği mekanik olarak kilitleyerek taşıma güvenliği sağlar.'},
      'primary-adjust': {name: 'Kademeli Tork (Debriyaj) Bileziği', function: 'Vidanın ahşaba aşırı gömülmesini veya başının sıyrılmasını önler.'},
      'secondary-adjust': {name: 'Üst 2 Vitesli Şanzıman Sürgüsü', function: '1. viteste yüksek torklu vidalama, 2. viteste hızlı delme sağlar.'},
      'guide-assembly': {name: 'Entegre LED Çalışma Işığı ve Kemer Klipsi', function: 'Karanlık dolap içlerinde vida noktasını doğrudan aydınlatır.'},
      'power-control': {name: 'Kademesiz Elektronik Hız Tetiği', function: 'Parmak baskısıyla devri sıfırdan maksimuma yumuşakça artırır.'},
      'motor-body': {name: 'Ergonomik Tabanca Gövdesi ve Soft-Grip', function: 'Bilek ekseninde dengeli baskı ve soğutma kanalları sunar.'},
      'dust-port': {name: '18V Sürgülü Lityum Akü Paketi', function: 'Mandallı kızakla ayrılır; uç değişiminde aküyü çıkarmak en güvenli yoldur.'},
    },
  },
  'darbeli-vidalama': {
    paramLabels: {
      primaryLabel: 'Darbe Torku (Nm)',
      primaryUnit: 'Nm',
      secondaryLabel: 'Devir / Darbe Kademesi',
      secondaryUnit: '%',
      guideLabel: 'Uç Hizalama',
      guideUnit: '%',
      guardLabel: 'Orta Tetik Emniyet Kilidi',
    },
    parts: {
      'active-head': {name: '1/4" Altıgen (Hex) Hızlı Uç Tutucu', function: 'Darbe dayanımlı (impact) vidalama uçlarını çek-bırak mekanizmayla kilitler.'},
      'safety-guard': {name: 'Sağ/Sol Yön ve Tetik Emniyet Kilidi', function: 'Taşıma ve uç değişiminde tetiği devre dışı bırakır.'},
      'primary-adjust': {name: 'Alüminyum Dönel Darbe Kafası', function: 'Bileğe geri tepme vermeden yüksek torklu uzun vidaları sürer.'},
      'secondary-adjust': {name: 'Üçlü Ön LED Aydınlatma Halkası', function: 'Vidalama bölgesini gölgesiz aydınlatır.'},
      'guide-assembly': {name: 'Kompakt Kısa Gövde Dengesi', function: 'Dar karkas ve dolap köşelerinde rahat erişim sağlar.'},
      'power-control': {name: 'Kademesiz Tetik Anahtarı', function: 'Vidayı yavaşça tutturup sonra darbeli sıkmaya geçer.'},
      'motor-body': {name: 'Kauçuk Kaplı Tabanca Gövdesi', function: 'Darbe titreşimini sönümleyen kompakt kasa.'},
      'dust-port': {name: '18V Sürgülü Akü Paketi', function: 'Yüksek akımlı darbeli tahriki besleyen sökülebilir akü.'},
    },
  },
  'kablolu-darbeli-matkap': {
    paramLabels: {
      primaryLabel: 'Ön Devir Seçimi',
      primaryUnit: '%',
      secondaryLabel: 'Delme / Darbe Seçici',
      secondaryUnit: 'm',
      guideLabel: 'Derinlik Çubuğu',
      guideUnit: 'mm',
      guardLabel: 'Ön Yardımcı Yan Tutamak',
    },
    parts: {
      'active-head': {name: '13 mm Metal Mandren', function: 'Ahşap, metal ve tuğla uçlarını yüksek sıkma kuvvetiyle kavrar.'},
      'safety-guard': {name: 'Sıkılabilir Ön Yardımcı Yan Tutamak', function: 'Uç sıkışmasında matkabın bileği bükmesini engeller.'},
      'primary-adjust': {name: 'Tetik Üstü Devir Ön Seçim Tekeri', function: 'Maksimum devri malzeme cinsine göre sınırlar.'},
      'secondary-adjust': {name: 'Üst Darbe / Düz Delme Mandalı', function: 'Ahşap ve metalde düz delme, duvarda darbeli delme modunu seçer.'},
      'guide-assembly': {name: 'Ayarlanabilir Metal Derinlik Çubuğu', function: 'Dübel deliklerini tam istenen milimetrede durdurur.'},
      'power-control': {name: 'Tetik ve Sürekli Çalışma Kilidi', function: 'Kontrollü hız ayarı ve sabit çalışma düğmesi.'},
      'motor-body': {name: 'Kablolu Kompakt Motor Gövdesi', function: '600–650 W kesintisiz şebeke gücü sunar.'},
      'dust-port': {name: 'Kablo Koruma Burcu ve Askı', function: 'Şebeke kablosunun kırılmasını önler; uç değişiminde fiş çekilmelidir.'},
    },
  },
  'hassas-gravur-ve-oyma': {
    paramLabels: {
      primaryLabel: 'Devir Hızı (10–33K rpm)',
      primaryUnit: '%',
      secondaryLabel: 'Pens Çapı',
      secondaryUnit: 'mm',
      guideLabel: 'Kalem Kavrama Dengesi',
      guideUnit: '%',
      guardLabel: 'EZ Twist Burun Kapağı',
    },
    parts: {
      'active-head': {name: '3,2 mm Pens ve Mikro Gravür Ucu', function: 'Yüksek devirde ahşap oyma, detay temizliği ve parlatma yapar.'},
      'safety-guard': {name: 'EZ Twist Entegre Anahtarlı Burun Kapağı', function: 'Ayrı anahtar gerektirmeden pensi sıkıp gevşetir ve eli uçtan ayırır.'},
      'primary-adjust': {name: 'Kademesiz Devir Kaydırıcısı / Kadranı', function: 'Ahşap oyma ve hassas parlatma için 10.000–33.000 dev/dak ayarı yapar.'},
      'secondary-adjust': {name: 'Mil Kilitleme Düğmesi', function: 'Uç değiştirirken mili sabitler; motor dönerken kesinlikle basılmaz.'},
      'guide-assembly': {name: '360° Kauçuk Kalem Kavrama Bölgesi', function: 'İnce çizim ve gravürde kalem tutuşu konforu sağlar.'},
      'power-control': {name: 'Açma/Kapama ve Hız Anahtarı', function: 'Tek parmakla kontrollü başlatma ve durdurma.'},
      'motor-body': {name: 'İnce Antrasit Silindirik El Motoru', function: 'Hafif ve dar çaplı gövde, uzun detaylı işlerde yorgunluğu azaltır.'},
      'dust-port': {name: 'Arka Askı Halkası ve Kablo Girişi', function: 'Esnek mil kullanırken cihazı tezgâh askısına asmayı sağlar.'},
    },
  },
  'gizli-vida-deligi-aparati': {
    paramLabels: {
      primaryLabel: 'Malzeme Kalınlığı Ayarı',
      primaryUnit: 'mm',
      secondaryLabel: '15° Kılavuz Açısı',
      secondaryUnit: '°',
      guideLabel: 'Kademeli Matkap Stoperi',
      guideUnit: 'mm',
      guardLabel: 'İşkence Sabitleme Tabanı',
    },
    parts: {
      'active-head': {name: 'Sertleştirilmiş 15° Çelik Kılavuz Burçları', function: 'Elektriksiz kılavuz gövdede kademeli matkabı tam 15° açıyla yönlendirir.'},
      'safety-guard': {name: 'Kaymaz Taban ve İşkence Baskı Yüzeyi', function: 'Delme sırasında aparatın ahşap üzerinde kaymasını engeller.'},
      'primary-adjust': {name: '13–38 mm Kalınlık Kaydırıcısı', function: 'Tahta kalınlığına göre vida çıkış merkezini otomatik ayarlar.'},
      'secondary-adjust': {name: 'Ayrılabilir Modüler Burç Bloğu', function: 'Dar veya geniş parçalarda tekli/çiftli delik aralığını uyarlar.'},
      'guide-assembly': {name: 'Kademeli Matkap Ucu ve Derinlik Halkası', function: 'Vidanın tam gömülmesi için havşalı cep deliği açar.'},
      'power-control': {name: 'Kalınlık Kilitleme Mandalı (Manuel)', function: 'Seçilen malzeme kalınlığını mekanik olarak sabitler (elektriksizdir).'},
      'motor-body': {name: 'Darbeye Dayanıklı Polimer Jig Gövdesi', function: 'Elektrik motoru yoktur; matkabınız için sabit açılı cep kılavuzudur.'},
      'dust-port': {name: 'Talaş Tahliye Pencereleri', function: 'Delme sırasında ahşap talaşının burç içinde sıkışmadan çıkmasını sağlar.'},
    },
  },
  'ahsap-dubel-baglanti-aparati': {
    paramLabels: {
      primaryLabel: 'Dübel Çapı (6 / 8 / 10 mm)',
      primaryUnit: 'mm',
      secondaryLabel: 'Merkezleme Açıklığı',
      secondaryUnit: 'mm',
      guideLabel: 'Kenar Stoper Mesafesi',
      guideUnit: 'mm',
      guardLabel: 'Kendinden Merkezlemeli Çeneler',
    },
    parts: {
      'active-head': {name: '6 / 8 / 10 mm Çelik Kılavuz Burçları', function: 'Matkap ucunu tam 90° dik tutarak eksen kaçıklığını sıfırlar.'},
      'safety-guard': {name: 'Kendinden Merkezlemeli Sıkıştırma Çeneleri', function: 'Tahta kalınlığı ne olursa olsun deliği tam ortaya hizalar.'},
      'primary-adjust': {name: 'Kalınlık Merkezleme Kızağı', function: 'Kenar, köşe ve T-birleştirmelerde simetrik hizalama sağlar.'},
      'secondary-adjust': {name: 'Kayar Kenar Referans Stoperi', function: 'Karşılıklı iki parçada dübel deliklerinin birebir örtüşmesini sağlar.'},
      'guide-assembly': {name: 'Eksen İşaret Çizgileri', function: 'Kalemle çizilen merkez hattına hızlı görsel hizalama sunar.'},
      'power-control': {name: 'Stoper Kilitleme Kelebeği (Manuel)', function: 'Elektriksiz el aparatında stoper mesafesini mekanik kilitler.'},
      'motor-body': {name: 'Kompakt Kavela Kılavuz Gövdesi', function: 'Elektrik motoru yoktur; dübel birleştirmeleri için mekanik hizalama bloğudur.'},
      'dust-port': {name: 'Yan Talaş Boşaltma Kanalı', function: 'Derin dübel deliklerinde talaşın rahatça tahliye edilmesine yardımcı olur.'},
    },
  },
  'titresimli-zimpara': {
    paramLabels: {
      primaryLabel: 'Titreşim Hızı',
      primaryUnit: '%',
      secondaryLabel: 'Zımpara Kum İnceliği',
      secondaryUnit: 'P',
      guideLabel: 'Taban Dengesi',
      guideUnit: '%',
      guardLabel: 'Kağıt Gerdirme Mandalları',
    },
    parts: {
      'active-head': {name: 'Dikdörtgen Alüminyum Zımpara Tabanı', function: 'Geniş düz panellerde ve köşelere sıfır hatlarda dengeli tesviye yapar.'},
      'safety-guard': {name: 'Ön ve Arka Kağıt Sıkıştırma Mandalları', function: 'Standart rulo veya cırt zımpara kağıdını tabana gergin biçimde kilitler.'},
    },
  },
  'bant-zimpara': {
    paramLabels: {
      primaryLabel: 'Bant Hızı',
      primaryUnit: '%',
      secondaryLabel: 'Bant Merkezleme Ayarı',
      secondaryUnit: '°',
      guideLabel: 'Ön Yardımcı Tutamak',
      guideUnit: '%',
      guardLabel: 'Ön Burun Muhafaza Kapağı',
    },
    parts: {
      'active-head': {name: 'Alt Silindirler ve Sürekli Zımpara Bandı', function: 'Lif yönünde hızlı talaş alma ve eski boya sökme sağlar.'},
      'primary-adjust': {name: 'Bant Takip (Merkezleme) Vidası', function: 'Dönen zımpara bandının gövdeye sürtmeden ortada kalmasını ayarlar.'},
      'safety-guard': {name: 'Açılabilir Ön Burun ve Bant Yan Kalkanı', function: 'Dönen merdaneyi örter; dar köşelerde kontrollü erişim sağlar.'},
    },
  },
  'delta-zimpara': {
    parts: {
      'active-head': {name: 'Ütü Ucu Üçgen (Delta) Zımpara Tabanı', function: 'Pencere pervazları ve dar iç köşelerde uçtan temizlik yapar.'},
      'safety-guard': {name: 'Döndürülebilir Cırt Uç Bölümü', function: 'Sivri uç aşındığında zımparayı çevirerek ömrünü üç katına çıkarır.'},
    },
  },
  'avuc-taslama': {
    paramLabels: {
      primaryLabel: 'Disk Devri (11.000 rpm)',
      primaryUnit: '%',
      secondaryLabel: 'Koruyucu Siper Açısı',
      secondaryUnit: '°',
      guideLabel: 'Yan Tutamak Konumu',
      guideUnit: '°',
      guardLabel: 'Yarım Ay Metal Disk Muhafazası',
    },
    parts: {
      'active-head': {name: '115 / 125 mm Kesme ve Taşlama Diski', function: 'Metal bağlantı elemanları ve atölye aksamlarını yüksek devirde keser/taşlar.'},
      'safety-guard': {name: 'Dönmeye Dayanıklı Yarım Ay Metal Siper', function: 'Kıvılcım ve olası disk kırılmasını daima operatörden uzağa yönlendirir.'},
      'primary-adjust': {name: 'Dişli Kafası Mil Kilidi Düğmesi', function: 'Yalnızca disk tam durduğunda ve fiş çekiliyken disk somununu sökmek için kullanılır.'},
      'guide-assembly': {name: 'Sağ/Sol Vidalanabilir Yan Tutamak', function: 'İki elle tam hakimiyet sağlayarak geri tepmeyi kontrol eder.'},
      'power-control': {name: 'Yeniden Başlatma Korumalı Sürgü Anahtar', function: 'Elektrik kesintisi sonrası istem dışı çalışmayı önler.'},
      'motor-body': {name: 'İnce Silindirik Gövde ve 90° Dişli Başlığı', function: 'Tek elle kavramayı kolaylaştıran dar çaplı motor ve metal redüksiyon kafası.'},
      'dust-port': {name: 'Arka Soğutma Havalandırma Izgarası', function: 'Metal ve taşlama tozunun motora dolmasını azaltan hava giriş kanalları.'},
    },
  },
  'merkezi-talas-emis': {
    paramLabels: {
      primaryLabel: 'Hava Debisi',
      primaryUnit: '%',
      secondaryLabel: '100 mm Giriş Açısı',
      secondaryUnit: '°',
      guideLabel: 'Torba Doluluk Takibi',
      guideUnit: '%',
      guardLabel: 'Üst Filtre Torbası ve Kelepçe',
    },
    parts: {
      'active-head': {name: 'Yüksek Debili Salyangoz Fan ve 100 mm Emiş', function: 'Planya ve tezgâh testeresinin iri talaşını tıkanmadan çeker.'},
      'safety-guard': {name: 'Üst Kumaş Filtre Torbası ve Çelik Kayış', function: 'Havayı filtreleyerek dışarı verir, iri talaşı alt şeffaf torbaya düşürür.'},
      'dust-port': {name: 'Alt Şeffaf Plastik Talaş Toplama Torbası', function: 'Doluluk seviyesini dışarıdan izleyerek zamanında boşaltmayı sağlar.'},
    },
  },
  'ortam-hava-filtreleme': {
    paramLabels: {
      primaryLabel: 'Fan Kademesi (1 / 2 / 3)',
      primaryUnit: '%',
      secondaryLabel: 'Zamanlayıcı (1–4 saat)',
      secondaryUnit: 'sa',
      guideLabel: 'Hava Sirkülasyonu',
      guideUnit: '%',
      guardLabel: 'Ön Pilili Dış Filtre Izgarası',
    },
    parts: {
      'active-head': {name: 'Sessiz Sirkülasyon Fanı (Tavan Tipi)', function: 'Atölye havasını saatte defalarca çevirerek asılı mikron tozunu yakalar.'},
      'safety-guard': {name: 'İki Aşamalı 5 µm Dış ve 1 µm İç Filtre', function: 'Akciğerlere inen görünmez ince ahşap tozunu tutar.'},
      'guide-assembly': {name: '4 Adet Tavan Askı Halkası (Tekerleksiz)', function: 'Üniteyi çalışma baş seviyesinin üzerinde tavana güvenle asar.'},
      'power-control': {name: 'Uzaktan Kumanda Alıcısı ve Zamanlayıcı Paneli', function: 'Atölyeden çıkarken 1-2-4 saat çalışıp otomatik kapanacak şekilde programlanır.'},
    },
  },
  'hava-kompresoru': {
    paramLabels: {
      primaryLabel: 'Çıkış Basıncı Regülatörü (0–8 bar)',
      primaryUnit: 'bar',
      secondaryLabel: 'Tank Basıncı Göstergesi',
      secondaryUnit: 'bar',
      guideLabel: 'Hızlı Hava Bağlantısı',
      guideUnit: '%',
      guardLabel: 'Emniyet Tahliye Valfi',
    },
    parts: {
      'active-head': {name: 'Üst Kanatlı Piston Motor ve Silindir Kafası', function: 'Ortam havasını sıkıştırarak yatay çelik tankta basınçlı depolar.'},
      'safety-guard': {name: 'Aşırı Basınç Emniyet Valfi ve Motor Kapağı', function: 'Aşırı basınçta havayı güvenle tahliye eder ve sıcak silindiri örter.'},
      'primary-adjust': {name: 'Basınç Regülatörü Ayar Topuzu', function: 'Çivi veya boya tabancası için gereken çıkış barını (örn. 4–6 bar) ayarlar.'},
      'guide-assembly': {name: 'Çift Manometre (Tank ve Çalışma Basıncı)', function: 'Hem kazan içindeki hem hortuma giden basıncı anlık gösterir.'},
      'motor-body': {name: 'Yatay 24L / 50L Çelik Hava Kazanı', function: '2 arka tekerlek ve ön titreşim takozu üzerinde duran basınçlı tank.'},
      'dust-port': {name: 'Alt Yoğuşma Suyu Tahliye Vanası', function: 'Tank içinde biriken suyun pas yapmaması için düzenli açılır.'},
    },
  },
  'havali-civi-tabancasi': {
    paramLabels: {
      primaryLabel: 'Çakma Derinliği',
      primaryUnit: 'mm',
      secondaryLabel: 'Hava Basıncı (4–7 bar)',
      secondaryUnit: 'bar',
      guideLabel: '18Ga Şarjör Doluluğu',
      guideUnit: '%',
      guardLabel: 'Emniyet Temas Burnu',
    },
    parts: {
      'active-head': {name: 'İnce Pnömatik Vurma Burnu (Aküsüz)', function: 'Hafif alüminyum gövdede basınçlı havayla 15–50 mm 18Ga ince çivi çakar.'},
      'motor-body': {name: 'Hafif Döküm Pnömatik Gövde (Aküsüz)', function: 'Akü taşımaz; kompresör havasıyla çok seri ve yormadan çalışır.'},
      'dust-port': {name: '1/4" Hızlı Hava Nipeli ve 360° Üst Egzoz', function: 'Kabza altından hava hortumu bağlanır; üst egzoz havayı yüzden uzağa yönlendirir.'},
    },
  },
  'elektrikli-zimba-tabancasi': {
    paramLabels: {
      primaryLabel: 'Elektronik Darbe Gücü',
      primaryUnit: '%',
      secondaryLabel: 'Tekli / Çiftli (DuoTac) Mod',
      secondaryUnit: 'x',
      guideLabel: 'Alt Gömme Şarjör',
      guideUnit: '%',
      guardLabel: 'Push+Release Emniyet Burnu',
    },
    parts: {
      'active-head': {name: 'Düz Tabanlı Zımba Çıkış Ağzı', function: 'Kumaş, arkalık ve ince çıtaları geri tepmesiz sabitler.'},
      'guide-assembly': {name: 'Alt Gömme Zımba Şarjörü ve Doluluk Penceresi', function: 'Dışarı taşmayan düz alt kızak; tek mandalla arkadan yüklenir.'},
      'dust-port': {name: 'Şebeke Kablosu Girişi (Aküsüz)', function: 'Şarjör doldururken fişin prizden çekilmesi zorunludur.'},
    },
  },
  'boya-ve-vernik-puskurtme': {
    paramLabels: {
      primaryLabel: 'Boya Akış Miktarı',
      primaryUnit: '%',
      secondaryLabel: 'Nozul Yelpaze Açısı',
      secondaryUnit: '°',
      guideLabel: 'Hava Basıncı / Viskozite',
      guideUnit: '%',
      guardLabel: 'Hava Başlığı Kilidi',
    },
    parts: {
      'active-head': {name: 'HVLP Püskürtme Nozulu ve İğne', function: 'Düşük basınçlı yüksek hacimli hava ile vernik ve boyayı sis oluşturmadan atar.'},
      'secondary-adjust': {name: 'Yatay / Dikey / Dairesel Yelpaze Halkası', function: 'Kapı, raf veya dar çıtaya göre püskürtme desenini çevirerek değiştirir.'},
      'guide-assembly': {name: '1.000 ml Alt Boya Haznesi (SDS)', function: 'Emiş borusu açısı ayarlanarak yatay ve dikey yüzeylerde son damlaya kadar çalışır.'},
      'motor-body': {name: 'HVLP Hava Türbini ve Püskürtme Tabancası', function: 'Bosch PFS’te omuz askılı ayrı türbin+hortum; Einhell TC-SY’de kompakt tek parça gövde.'},
    },
  },
  'sicak-hava-tabancasi': {
    paramLabels: {
      primaryLabel: 'Sıcaklık Kademesi (50–600 °C)',
      primaryUnit: '°C',
      secondaryLabel: 'Hava Akış Kademesi',
      secondaryUnit: '%',
      guideLabel: 'Çalışma Mesafesi',
      guideUnit: 'mm',
      guardLabel: 'Termal Koruma ve Soğutma',
    },
    parts: {
      'active-head': {name: 'Paslanmaz Çelik Isıtma Nozulu', function: 'Eski boya sökme, kenar bandı ısıtma ve tutkal yumuşatma için sıcak hava üfler.'},
      'safety-guard': {name: 'Isı Koruma Halkası ve Termal Kesici', function: 'Aşırı ısınmada rezistansı kapatır ve nozul çevresini korur.'},
      'power-control': {name: 'Kabza Üzeri 2–3 Kademeli Sürgü Anahtar', function: 'Soğutma, orta ısı ve yüksek ısı kademelerini başparmakla seçer.'},
      'motor-body': {name: 'Düz Arka Destekli Tabanca Gövdesi', function: 'İki elle çalışma ve soğutma için dik pozisyonda masa üstüne bırakılabilir.'},
      'dust-port': {name: 'Arka Hava Emme Izgarası', function: 'Hava akışının kesilip rezistansın yanmaması için daima açık tutulmalıdır.'},
    },
  },
  'sicak-tutkal-tabancasi': {
    paramLabels: {
      primaryLabel: 'Tutkal Akış Baskısı',
      primaryUnit: '%',
      secondaryLabel: 'Sıcaklık (170 °C)',
      secondaryUnit: '°C',
      guideLabel: 'Silikon Çubuğu Besleme',
      guideUnit: '%',
      guardLabel: 'Isı Yalıtımlı Nozul Kılıfı',
    },
    parts: {
      'active-head': {name: 'Damlatmaz Isıtmalı Pirinç/Metal Nozul', function: 'Erimiş sıcak tutkalı şablon ve geçici sabitleme noktalarına hassas uygular.'},
      'safety-guard': {name: 'Silikon Isı Yalıtım Kılıfı ve Park Ayağı', function: 'Sıcak metal uca teması azaltır ve damlatmayı önler.'},
      'guide-assembly': {name: 'Arka Silikon Çubuğu Giriş Kanalı (7 / 11 mm)', function: 'Çivi şarjörü değil, eriyen termoplastik tutkal çubuğunun sürüldüğü kanaldır.'},
      'power-control': {name: 'Akış Tetiği ve Isınma LED Göstergesi', function: 'LED sabit yandığında çalışma sıcaklığına ulaşıldığını bildirir.'},
    },
  },
  'ahsap-nem-olcer': {
    paramLabels: {
      primaryLabel: 'Ölçülen Nem Oranı',
      primaryUnit: '%',
      secondaryLabel: 'Ağaç Grubu Profili (A/B)',
      secondaryUnit: 'G',
      guideLabel: 'Ölçüm Derinliği',
      guideUnit: 'mm',
      guardLabel: 'Üst İğne Koruyucu Kapak',
    },
    parts: {
      'active-head': {name: 'İki Sivri Metal Ölçüm Pimi (İğne)', function: 'Kereste liflerine bastırılarak elektriksel dirençten iç nem yüzdesini okur.'},
      'safety-guard': {name: 'Çıkarılabilir Üst İğne Koruma Kapağı', function: 'Sivri probları korur; içindeki test uçlarıyla kendi kendini doğrulama sağlar.'},
      'primary-adjust': {name: 'Ağaç Türü Seçim Tuşu (Yumuşak / Sert)', function: 'Meşe, kayın veya çam yoğunluğuna göre ölçümü kalibre eder.'},
      'guide-assembly': {name: 'LCD Ekran ve Trafik Işığı LED Göstergesi', function: 'Yeşil (%<12 mobilya kuruluğu), sarı (sınırda) ve kırmızı (yaş) uyarısı verir.'},
      'power-control': {name: 'Ölçüm / Hold (Sabitleme) Tuşu', function: 'Dar alanda okunan değeri ekranda dondurur.'},
      'motor-body': {name: 'Cep Tipi Ergonomik Ölçüm Gövdesi', function: 'Tek elle ahşap yüzeyine dik baskı uygulanmasını sağlar.'},
      'dust-port': {name: 'Arka Pil Yuvası ve Kalibrasyon Referansı', function: 'Pil kapağı ve referans kontrol noktası.'},
    },
  },
  'lazer-metre': {
    paramLabels: {
      primaryLabel: 'Hedef Mesafe',
      primaryUnit: 'm',
      secondaryLabel: 'Ölçüm Modu (Alan / Hacim)',
      secondaryUnit: 'm',
      guideLabel: 'Referans Kenarı',
      guideUnit: '%',
      guardLabel: 'Lazer Optik Merceği',
    },
    parts: {
      'active-head': {name: 'Üst Lazer Verici ve Alıcı Optik Mercek', function: 'Sınıf 2 lazer ışınıyla 20–40 metreye kadar milimetrik mesafe ölçer.'},
      'safety-guard': {name: 'Göz Güvenliği Lazer Çıkış Penceresi', function: 'Lazer ışını asla doğrudan göze veya yansıtıcı aynaya tutulmamalıdır.'},
      'primary-adjust': {name: 'Tek Tuş / 5 Tuşlu Ölçüm ve Alan Takımı', function: 'Uzunluk, m² alan, m³ hacim ve dolaylı Pisagor ölçümü yapar.'},
      'guide-assembly': {name: 'Aydınlatmalı Dijital Ölçüm Ekranı', function: 'Son ölçümleri ve toplam hesaplamayı net gösterir.'},
      'secondary-adjust': {name: 'Arka Referans Dayama Kenarı', function: 'Cihazın arka tabanından itibaren net iç duvar ölçüsü alınmasını sağlar.'},
      'motor-body': {name: 'IP54 Darbe Korumalı Cep Gövdesi', function: 'Atölye tozuna ve hafif sıçramalara dayanıklı kompakt kasa.'},
    },
  },
  'capraz-cizgi-lazer': {
    paramLabels: {
      primaryLabel: 'Yatay / Dikey Çizgi Modu',
      primaryUnit: '%',
      secondaryLabel: 'Eğimli Kilitleme Açısı',
      secondaryUnit: '°',
      guideLabel: 'Otomatik Terazi Aralığı',
      guideUnit: '°',
      guardLabel: 'Sarkaç Taşıma Kilidi',
    },
    parts: {
      'active-head': {name: 'Yüksek Görünürlüklü Yeşil Lazer Diyotları', function: 'Kırmızı lazere göre 4 kat daha net yatay ve dikey referans çizgisi yansıtır.'},
      'safety-guard': {name: 'Yan Sarkaç Kilidi ve Optik Cam Koruyucu', function: 'Taşıma sırasında hassas teraziyi kilitler ve eğimli projeksiyon modunu açar.'},
      'primary-adjust': {name: 'Çizgi Modu Seçim Tuşu', function: 'Yatay, dikey veya tam çapraz çizgi projeksiyonları arasında geçiş yapar.'},
      'secondary-adjust': {name: 'Otomatik Dengeleme Sarkacı (±4°)', function: '±4° içindeki eğimleri saniyeler içinde sıfırlayıp tam teraziye alır.'},
      'guide-assembly': {name: 'L-Formlu Geniş Ön Lazer Camı', function: 'Duvar ve tavanda geniş açılı yeşil çizgi dağılımı sağlar.'},
      'dust-port': {name: 'Alt 1/4" Tripod ve Duvar Kıskacı Dişi', function: 'Üçayaklı sehpa veya üniversal tutucuya sabitlenir.'},
    },
  },
  'duvar-ve-profil-dedektoru': {
    paramLabels: {
      primaryLabel: 'Tarama Derinliği',
      primaryUnit: 'mm',
      secondaryLabel: 'Malzeme Modu (Metal/Ahşap/AC)',
      secondaryUnit: 'm',
      guideLabel: 'Yüzey Tarama Hareketi',
      guideUnit: '%',
      guardLabel: 'Kaydırma Keçeleri ve Sensör',
    },
    parts: {
      'active-head': {name: 'Elektromanyetik ve Kapasitif Tarama Sensörü', function: 'Duvar arkasındaki canlı elektrik kablosunu, metal boruyu ve ahşap dikmeyi saptar.'},
      'safety-guard': {name: 'Işıklı LED İşaretleme Halkası / Deliği', function: 'Yeşil (güvenli), sarı (yakın) ve kırmızı (tehlike!) rengiyle delme noktasını gösterir.'},
      'primary-adjust': {name: 'Otomatik Kalibrasyon ve Mod Tuşları', function: 'Alçıpan, metal veya enerji hattı modları arasında hızlı geçiş sağlar.'},
      'guide-assembly': {name: 'Merkez Yaklaşım Göstergesi ve Ekran', function: 'Gömülü tesisatın tam eksenini grafik çubukla işaretler.'},
      'motor-body': {name: 'Yassı Ergonomik Duvar Tarayıcı Gövdesi', function: 'Duvarda iz bırakmadan pürüzsüz kayması için arka keçe pedlere sahiptir.'},
    },
  },
  'japon-ryoba-testeresi': {
    paramLabels: {
      primaryLabel: 'Çekme Kesim Stroku',
      primaryUnit: 'mm',
      secondaryLabel: 'Bıçak Kesim Açısı',
      secondaryUnit: '°',
      guideLabel: 'Boyuna / Enine Diş Seçimi',
      guideUnit: '%',
      guardLabel: 'Diş Koruyucu Kılıf',
    },
    parts: {
      'active-head': {name: 'Çift Kenarlı İnce Japon Çeliği Lama (240 mm)', function: 'Bir kenarı enine (crosscut), diğer kenarı lif yönünde boyuna (rip) çekerek keser.'},
      'safety-guard': {name: 'Takılabilir Diş Koruyucu Kenar Kılıfı', function: 'Jilet keskinliğindeki impuls sertleştirilmiş dişleri saklama sırasında korur.'},
      'primary-adjust': {name: 'Enine İnce Diş Kenarı (Tatebiki / Yokobiki)', function: 'İnce üçgen dişler enine kesimde sıfır kıymık bırakır.'},
      'secondary-adjust': {name: 'Boyuna Kademeli Diş Kenarı', function: 'Saptan uca doğru büyüyen dişler keresteyi lif yönünde hızla yarma kesimi yapar.'},
      'guide-assembly': {name: 'Bıçak Değiştirme Kilit Vidası / Pimi', function: 'Körelen ultra ince lamayı gövdeden kolayca değiştirme olanağı verir.'},
      'power-control': {name: 'İki Elli Dengeli Tutuş Bölgesi (Manuel)', function: 'Elektriksiz el aletidir; itmeden yalnızca geriye çekerek kesilir.'},
      'motor-body': {name: 'Rattan (Hasır) Sargılı Uzun Ahşap Sap', function: 'Geleneksel uzun sap, iki elle sıfır zorlanmayla düz çekme hattı sağlar.'},
      'dust-port': {name: 'Dar 0,5 mm Kerf Talaş Kanalı', function: 'Çok ince kesim kanalı sayesinde minimum efor ve pürüzsüz zıvana yüzeyi verir.'},
    },
  },
  'manuel-rende': {
    paramLabels: {
      primaryLabel: 'Tığ Çıkıntısı (Talaş Kalınlığı)',
      primaryUnit: '0.1mm',
      secondaryLabel: 'Yanal Tığ Paralelliği',
      secondaryUnit: '°',
      guideLabel: 'Ağız Açıklığı / Talaş Kırıcı',
      guideUnit: '%',
      guardLabel: 'Baskı Kapağı (Lever Cap)',
    },
    parts: {
      'active-head': {name: 'Yüksek Karbonlu Çelik Rende Tığı ve Talaş Kırıcı', function: 'Kâğıt inceliğinde kesintisiz ahşap yongası kaldırarak ipeksi yüzey bırakır.'},
      'safety-guard': {name: 'Eksantrik Baskı Kapağı (Lever Cap)', function: 'Rende tığını yatağa titreşimsiz kilitler ve ağız geometrisini sabitler.'},
      'primary-adjust': {name: 'Pirinç Derinlik Ayar Tekeri', function: 'Tığın tabandan çıkışını onda bir milimetre hassasiyetle artırır veya azaltır.'},
      'secondary-adjust': {name: 'Yanal Hizalama Kolu (Lateral Lever)', function: 'Bıçak ağzını döküm tabana tam paralel konuma hizalar.'},
      'guide-assembly': {name: 'Döküm Demir Taban ve Rende Ağzı', function: 'Taşlanmış kusursuz düz taban ahşaptaki yüksek noktaları tesviye eder.'},
      'power-control': {name: 'Arka Gül Ağacı Sap (Tote) (Manuel)', function: 'Elektriksiz el aletidir; itme kuvvetini tabana paralel aktarır.'},
      'motor-body': {name: 'Siyah Boyalı Döküm Gövde ve Ön Topuz', function: 'Ağır döküm kütle rende hareketine pürüzsüz atalet kazandırır.'},
      'dust-port': {name: 'Talaş Boşaltma Boğazı', function: 'Kıvrılan ahşap yongasının tıkanmadan yukarı çıkmasını sağlar.'},
    },
  },
  'iskarpela-seti': {
    paramLabels: {
      primaryLabel: 'Yontma Derinliği',
      primaryUnit: 'mm',
      secondaryLabel: 'Pah Yatış Açısı (25°–30°)',
      secondaryUnit: '°',
      guideLabel: 'Genişlik Seçimi (6–26 mm)',
      guideUnit: 'mm',
      guardLabel: 'Koruyucu Uç Kılıfı',
    },
    parts: {
      'active-head': {name: '59 HRc Cr-Mn Pahlı Kesici Çelik Ağız', function: 'Zıvana, kırlangıç kuyruğu ve menteşe yuvalarını ustura keskinliğinde yontar.'},
      'safety-guard': {name: 'Plastik Kesici Ağız Koruyucu Kılıf', function: 'Alet çantasında ağız körelmesini ve el kesilmelerini engeller.'},
      'primary-adjust': {name: 'Pahlı Yan Kenarlar (Bevel Edge)', function: 'Dar kırlangıç kuyruğu köşelerine duvarı ezmeden girilmesini sağlar.'},
      'secondary-adjust': {name: 'Düz Referans Sırt Yüzeyi', function: 'Düzgün zıvana duvarı kesmek için ayna parlaklığında düzleştirilir.'},
      'guide-assembly': {name: 'Pirinç / Çelik Boyun Yüksüğü (Ferrule)', function: 'Tokmak darbesinde sapın çatlamasını önler.'},
      'power-control': {name: 'İki Elli Kontrollü İtme (Manuel)', function: 'İki el de her zaman kesici ağzın arkasında tutulur; parça işkenceyle sabitlenir.'},
      'motor-body': {name: 'Gürgen / Dynagrip Ergonomik Sap', function: 'Ahşap tokmakla uyumlu dengeli sap ve vurma başlığı.'},
      'dust-port': {name: 'Çelik Vurma Başlığı / Arka Halka', function: 'Kontrollü tokmak darbelerini doğrudan çelik gövdeye iletir.'},
    },
  },
  'iskence-ve-sikistirma': {
    paramLabels: {
      primaryLabel: 'Çene Açıklığı',
      primaryUnit: 'mm',
      secondaryLabel: 'Sıkıştırma Kuvveti',
      secondaryUnit: '%',
      guideLabel: '90° Paralel Hizalama',
      guideUnit: 'mm',
      guardLabel: 'Yüzey Koruyucu Çene Pedleri',
    },
    parts: {
      'active-head': {name: 'Hareketli Sıkıştırma Çenesi', function: 'Çelik ray boyunca kayarak tutkallanan ahşap panelleri yüksek kuvvetle bastırır.'},
      'safety-guard': {name: 'Çıkarılabilir İz Bırakmayan Çene Pedleri', function: 'Yumuşak ahşapta ezilme izi bırakmaz ve tutkal yapışmasını önler.'},
      'primary-adjust': {name: 'Vidalı Sıkma Kolu / Tek El Tetiği', function: 'Bessey’de 8.000 N vidalı kol; Irwin’de tek elle hızlı tetik sıkıştırması sunar.'},
      'secondary-adjust': {name: 'Hızlı Bırakma / Ayırıcı Dönüşüm Mandalı', function: 'Basıncı tek parmakla boşaltır veya çeneyi ters çevirip ayırıcıya dönüştürür.'},
      'guide-assembly': {name: 'Sertleştirilmiş Çelik Kızak Rayı', function: 'Yüksek baskı altında eğilmeden tam 90° paralel tutkallama sağlar.'},
      'power-control': {name: 'Sıkıştırma Kolu / Tetik (Manuel)', function: 'Elektriksiz mekanik sıkıştırma; aşırı zorlama yapmadan eşit baskı uygulanır.'},
      'motor-body': {name: 'Sabit Başlık Çenesi ve Ray Desteği', function: 'İş parçasının düz zeminde dik durmasını sağlayan taban desteği.'},
      'dust-port': {name: 'Tutkal Dayanımlı Yüzey Koruyucular', function: 'Kuruyan ahşap tutkalının raydan kolayca temizlenmesini sağlar.'},
    },
  },
  'elektrikli-zincir-testere': {
    paramLabels: {
      primaryLabel: 'Zincir Gerginlik Ayarı',
      primaryUnit: '%',
      secondaryLabel: 'Kesim Açısı',
      secondaryUnit: '°',
      guideLabel: 'Zincir Yağ Seviyesi',
      guideUnit: '%',
      guardLabel: 'Ön Geri Tepme Zincir Freni',
    },
    parts: {
      'active-head': {name: '35 / 40 cm Pala ve Kesici Zincir', function: 'Kalın kütük ve kalasları hızla boyutlandırır.'},
      'safety-guard': {name: 'Ön El Koruyucu ve Geri Tepme Zincir Freni', function: 'Geri tepme anında milisaniyeler içinde zinciri tamamen durdurur.'},
      'primary-adjust': {name: 'Yan Aletsiz SDS Zincir Gerdirme Topuzu', function: 'Anahtar gerektirmeden zincir boşluğunu ideal gerginliğe getirir.'},
      'secondary-adjust': {name: 'Çelik Mahmuz Dayama Dişleri', function: 'Kütüğe tutunarak kontrollü kaldıraç kesimi sağlar.'},
      'guide-assembly': {name: 'Şeffaf Otomatik Zincir Yağ Tankı', function: 'Pala ve zincirin aşırı ısınıp aşınmasını önleyen yağ seviyesini gösterir.'},
      'motor-body': {name: 'Üst Çevre Tutamak ve Yatay Motor Gövdesi', function: 'İki elle tam hakimiyet ve denge sağlayan sağlam şasi.'},
    },
  },
  'basincli-yikama-makinesi': {
    paramLabels: {
      primaryLabel: 'Su Basıncı (130–135 bar)',
      primaryUnit: 'bar',
      secondaryLabel: '3’ü 1 Arada Nozul Açısı',
      secondaryUnit: '°',
      guideLabel: 'Köpük / Deterjan Karışımı',
      guideUnit: '%',
      guardLabel: 'Tabanca Tetik Emniyet Kilidi',
    },
    parts: {
      'active-head': {name: 'Yüksek Basınçlı Yıkama Tabancası ve Namlu', function: '130–135 bar su jetiyle ahşap deck ve atölye dış zeminini temizler.'},
      'safety-guard': {name: 'Tabanca Tetik Emniyet Mandalı', function: 'Çalışma aralarında yüksek basınçlı suyun kazara püskürmesini önler.'},
      'secondary-adjust': {name: '3’ü 1 Arada Döner Püskürtme Nozulu', function: 'Yelpaze, döner kir sökücü ve ince kalem jet arasında geçiş yapar.'},
      'motor-body': {name: 'Katlanır Çekçekli Dikey Tekerlekli Gövde', function: 'İki büyük arka tekerlekle kolay taşınır; üstte hortum ve namlu yuvaları vardır.'},
      'dust-port': {name: 'Şeffaf Giriş Su Filtresi ve Hızlı Bağlantı', function: 'Pompayı kireç ve tortudan koruyan su giriş filtresi.'},
    },
  },
  'kul-supurgesi': {
    paramLabels: {
      primaryLabel: 'Vakum Emiş Gücü',
      primaryUnit: '%',
      secondaryLabel: 'ReBoost Filtre Temizliği',
      secondaryUnit: '%',
      guideLabel: 'Kazan Doluluk Payı',
      guideUnit: '%',
      guardLabel: 'Aleve Dayanıklı Metal Kazan ve Filtre',
    },
    parts: {
      'active-head': {name: 'Metal Örgülü Emiş Hortumu ve Alüminyum Uç', function: '40 °C altındaki soğuk soba külünü erimeden güvenle çeker.'},
      'safety-guard': {name: 'Yassı Pileli ve Metal Ön Filtre Kafesi', function: 'İnce kül partiküllerinin motora kaçmasını engeller.'},
      'motor-body': {name: '17–18 L Aleve Dayanıklı Metal Kül Kazanı', function: 'Kärcher’de oluklu tekerlekli kazan; Einhell’de kompakt tekerleksiz metal kova.'},
    },
  },
};

export function applyTypeControlOverrides(
  product: ProductEntry,
  baseLabels: UniversalParamLabels,
  baseParts: UniversalControlPoint[]
): {paramLabels: UniversalParamLabels; controlPoints: UniversalControlPoint[]} {
  const ov = TYPE_OVERRIDES[product.typeSlug];
  if (!ov) {
    return {paramLabels: baseLabels, controlPoints: baseParts};
  }

  const paramLabels: UniversalParamLabels = {
    ...baseLabels,
    ...(ov.paramLabels || {}),
  };

  const controlPoints: UniversalControlPoint[] = baseParts.map((part) => {
    const patch = ov.parts?.[part.id];
    if (!patch) return part;
    return {
      ...part,
      name: patch.name ?? part.name,
      function: patch.function ?? part.function,
      description: patch.description ?? part.description,
      defaultState: patch.defaultState ?? part.defaultState,
    };
  });

  // Model-specific refinement for Bosch GluePen vs Einhell TE-CG 18 Li
  if (product.slug === 'bosch-gluepen') {
    const bodyPart = controlPoints.find((p) => p.id === 'motor-body');
    if (bodyPart) {
      bodyPart.name = 'Şarjlı Kalem Tipi İnce Gövde (GluePen)';
      bodyPart.function = 'Tabanca kabzası olmadan kalem gibi tutularak 15 saniyede ısınır.';
    }
  } else if (product.slug === 'einhell-te-vc-1930-s') {
    const bodyPart = controlPoints.find((p) => p.id === 'motor-body');
    if (bodyPart) {
      bodyPart.name = '30 L Fırçalanmış Paslanmaz Çelik (Inox) Kazan';
      bodyPart.function = 'Islak ve kuru atölye kalıntılarına dayanıklı paslanmaz metal gövde.';
    }
  } else if (product.slug === 'bosch-gas-12-25-pl') {
    const bodyPart = controlPoints.find((p) => p.id === 'motor-body');
    if (bodyPart) {
      bodyPart.name = 'Köşeli L-Boxx Uyumlu Endüstriyel Gövde';
      bodyPart.function = 'Üstüne Bosch L-Boxx çantaların kilitlenebildiği düz kare şasi.';
    }
  }

  return {paramLabels, controlPoints};
}
