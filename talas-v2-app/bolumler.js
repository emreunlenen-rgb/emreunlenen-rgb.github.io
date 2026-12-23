const levels=['Başlangıç','Orta','İleri','Zor','Profesyonel']

const tierRules=[
 {level:0,name:'Başlangıç',help:'Hayalet parça, yön okları ve canlı ölçü aktif.',proof:'Tek işlemi doğru referanstan tamamla ve ölçümle doğrula.',ghost:true,arrows:true,liveMeasure:true,faultySample:false,orderSheetOnly:false},
 {level:1,name:'Orta',help:'İlk örneğin ardından yön okları kalkar.',proof:'Aynı sonucu ikinci parçada veya yüz çiftinde tekrarla.',ghost:true,arrows:true,arrowsAfterFirst:false,liveMeasure:true,faultySample:false,orderSheetOnly:false},
 {level:2,name:'İleri',help:'Yalnız teknik resim ve etkileşimli ölçüm aracı.',proof:'Birden fazla parçayı veya iki yüzü ölçerek eşleştir.',ghost:false,arrows:false,liveMeasure:false,faultySample:false,orderSheetOnly:false},
 {level:3,name:'Zor',help:'Hatalı ön örnek ve sınırlı tolerans/stok.',proof:'Hatayı tespit et, yeniden işlem kararını açıkla ve üretimi doğrula.',ghost:false,arrows:false,liveMeasure:false,faultySample:true,orderSheetOnly:false},
 {level:4,name:'Profesyonel',help:'Sipariş föyü ve bağımsız üretim planı.',proof:'Üret, ölç, kuru prova / hareket testini yap ve raporla.',ghost:false,arrows:false,liveMeasure:false,faultySample:false,orderSheetOnly:true}
]

const tracks=[
 {
  id:'raf',
  skillId:'olcu-kesim',
  name:'Duvar rafı',
  skill:'Ölçü ve kesim',
  steps:['Stok boyunu sol baştan oku.','İzi fire tarafına yerleştir.','Net boyu ve artığı kontrol et.'],
  path:'M18 83l116-33 49 22-116 35z M18 83v10l49 25 116-35V72 M67 107v11 M54 110v32l27-27 M139 97v25l22-31',
  rows:[
   ['Tek raf',800,500,3,1],
   ['İkiz raf',1250,550,3,2],
   ['Üçlü seri',1810,575,4,3],
   ['Dar fire',2030,502,3,4],
   ['Beşli seri',2635,523,3,5]
  ],
  task:([_,s,l,k,n])=>[
   'Her parça için ayrı bir kesim yap. Tüm kesimler soldan ilerliyor.',
   'Stok '+s+' mm · '+n+' adet × '+l+' mm · iz '+k+' mm',
   [
    ['Toplam net boy',n*l,'Parça sayısı × tek parça boyu'],
    ['Kesim kaybı',n*k,'Her kesim bir iz bırakır.'],
    ['Kalan stok',s-n*(l+k),'Stoktan net boyu ve tüm izleri çıkar.']
   ]
  ]
 },
 {
  id:'kutu',
  skillId:'kavela-kor-delik',
  name:'Kalem kutusu',
  skill:'Kavela ve kör delik',
  steps:['Uç yüzün orta çizgisini bul.','Kavelanın iki parçaya girişini ayır.','Stoper payını ikinci deliğe ekle.'],
  path:'M28 58l87-22 58 27-89 25z M28 58v54l56 30 89-26V63 M84 88v54 M39 64l76-19 47 22 M43 78h2 M43 98h2 M98 97h2 M98 119h2',
  rows:[
   ['İlk merkez',18,40,20,2,2],
   ['İkinci yüz',18,40,16,2,4],
   ['Asimetrik giriş',20,40,18,2,6],
   ['Seri delik',22,50,22,2,8],
   ['Kutu takımı',24,50,24,2,12]
  ],
  task:([_,t,l,a,p,n])=>[
   'Her kavela iki ayrı kör deliğe girer. Pay yalnız ikinci deliğe eklenir.',
   'Uç en '+t+' mm · kavela boyu '+l+' mm · ilk giriş '+a+' mm · pay '+p+' mm · '+n+' kavela',
   [
    ['Yandan merkez',t/2,'Uç yüzün enini ikiye böl.'],
    ['İkinci derinlik',l-a+p,'Boydan ilk girişi çıkar, payı ekle.'],
    ['Toplam delik (adet)',n*2,'Her birleşen çiftte iki delik var.']
   ]
  ]
 },
 {
  id:'cerceve',
  skillId:'gonye-capraz',
  name:'Resim çerçevesi',
  skill:'Gönye ve çapraz kontrolü',
  steps:['Dış uzunluk ve genişliği oku.','İç açıklık için iki çıta enini düş.','İki dış çaprazı karşılaştır.'],
  path:'M28 30h144v112H28z M48 50h104v72H48z M28 30l20 20 M172 30l-20 20 M28 142l20-20 M172 142l-20-20 M48 50l104 72 M48 122l104-72',
  rows:[
   ['Kare',200,200,20,283,283],
   ['Dikdörtgen',400,300,25,501,499],
   ['Geniş profil',480,360,38,597,603],
   ['İnce ayar',640,480,42,801,799],
   ['Galeri',960,720,57,1198,1202]
  ],
  task:([_,w,h,t,a,b])=>[
   'Çıtalar eşit ende. Çapraz farkı için büyük değerden küçüğü çıkar.',
   'Dış '+w+' × '+h+' mm · çıta '+t+' mm · çaprazlar '+a+' ve '+b+' mm',
   [
    ['İç genişlik',w-2*t,'Sağ ve sol çıta paylarını çıkar.'],
    ['İç yükseklik',h-2*t,'Üst ve alt çıtaları düş.'],
    ['Çapraz farkı',Math.abs(a-b),'Fark sıfır olsa da köşeleri ayrıca kontrol et.']
   ]
  ]
 },
 {
  id:'cekmece',
  skillId:'ray-bosluk',
  name:'Çekmece',
  skill:'Ray payı ve boşluklar',
  steps:['Gövdenin iç açıklığını ölç.','Solda ve sağda ray boşluğu bırak.','Araya giren ön parçayı hesapla.'],
  path:'M25 54l90-23 61 27-93 25z M25 54v47l58 34 93-29V58 M83 83v52 M25 77l58 32 M104 101l48-14 M114 106l29-9 M36 59l79-19 50 22',
  rows:[
   ['Tek göz',400,12,15,1],
   ['Çift göz',500,13,16,2],
   ['Üçlü modül',615,12.5,18,3],
   ['Dar gövde',453,12.5,15,4],
   ['Seri dolap',782,13.5,19,6]
  ],
  task:([_,w,r,t,n])=>[
   'Ön parça iki yanın arasına giriyor. Ray boşluğu bu örnek donanıma ait.',
   'İç açıklık '+w+' mm · tek ray '+r+' mm · tek yan '+t+' mm · '+n+' çekmece',
   [
    ['Bir kutunun dış eni',w-2*r,'İki ray boşluğunu düş.'],
    ['Ön parça boyu',w-2*r-2*t,'Kutu eninden iki yan kalınlığını düş.'],
    ['Tüm önlerin net boyu',(w-2*r-2*t)*n,'Bir ön parça boyunu çekmece sayısıyla çarp.']
   ]
  ]
 },
 {
  id:'masa',
  skillId:'kayit-ayak-montaj',
  name:'Çalışma masası',
  skill:'Kayıt ve ayak montajı',
  steps:['Tablayı ayaklardan ayır.','İki uçta taşma ve ayak payını düş.','Uzun ve kısa kayıtları eşleştir.'],
  path:'M16 58l108-28 63 29-111 34z M16 58v9l60 35 111-34v-9 M76 93v9 M29 75v49h9V80 M76 102v51h10V99 M168 74v48h9V71 M38 91l38 22 M86 111l82-25',
  rows:[
   ['Temel masa',1200,650,750,40,80,50],
   ['Sehpa',950,550,450,40,80,50],
   ['Yemek masası',1650,850,780,40,80,50],
   ['Yazı masası',1420,735,762,32,65,45],
   ['Özel üretim',1835,925,775,38,75,55]
  ],
  prices:[2800,3200,4900,4100,5800],
  woods:['pine','dark','oak','oak','dark'],
  task:([_,w,d,h,t,b,e])=>[
   'Kayıtlar ayakların arasına oturur. Taşma dört tarafta eşittir.',
   'Tabla '+w+' × '+d+' mm · toplam yükseklik '+h+' mm · tabla kalınlığı '+t+' mm · kare ayak '+b+' mm · taşma '+e+' mm',
   [
    ['Ayak boyu',h-t,'Toplam yükseklikten tabla kalınlığını düş.'],
    ['Uzun kayıt',w-2*(e+b),'Uzun kenardan iki taşma ve iki ayak eni çıkar.'],
    ['Kısa kayıt',d-2*(e+b),'Aynı hesabı kısa kenarda yap.']
   ]
  ]
 }
]
