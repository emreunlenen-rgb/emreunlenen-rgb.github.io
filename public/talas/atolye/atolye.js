const money=n=>n.toLocaleString('tr-TR')+' ₺'
const ECO_KEY='talas.ekonomi.1'
let num=0,cash=10000,cost=0,phase=0,cut=0,hole=0,job,items,pins=[],attempts=0
try{let savedEco=JSON.parse(localStorage.getItem(ECO_KEY)||'null');if(savedEco&&Number.isFinite(savedEco.kasa))cash=savedEco.kasa;if(savedEco&&Number.isInteger(savedEco.siparisNo))num=savedEco.siparisNo}catch(_){}
function syncEco(doneOrder){try{let prev=JSON.parse(localStorage.getItem(ECO_KEY)||'{}');localStorage.setItem(ECO_KEY,JSON.stringify({kasa:Math.round(cash),siparisNo:doneOrder?num+1:num,toplamGelir:(prev.toplamGelir||0)+(doneOrder?job[4]:0),toplamGider:(prev.toplamGider||0)+(doneOrder?cost:0),tamamlanan:(prev.tamamlanan||0)+(doneOrder?1:0)}))}catch(_){}}
const stages=['Hazırlık','Kesim','Delik şablonu','Kuru prova','Gönye','Yapıştırma','Tabla bağlantısı','Teslimat','Tamamlandı']
const labels=['Tezgâhı hazırla','Kesimi uygula','Deliği aç','Geçmeyi denetle','Gönye kontrolü yap','Çerçeveyi birleştir','Tablayı bağla','Siparişi teslim et','Sonraki sipariş']
const joints=['Ön sol','Ön sağ','Arka sol','Arka sağ','Sol ön','Sol arka','Sağ ön','Sağ arka']
const field=(id,text,value)=>'<label>'+text+'<input type="number" step="any" id="'+id+'" value="'+value+'"></label>'
const pick=(id,text,options)=>'<label>'+text+'<select id="'+id+'"><option value="">Seç…</option>'+options.map((s,i)=>'<option value="'+i+'">'+s+'</option>').join('')+'</select></label>'
const check=(id,text)=>'<label><input id="'+id+'" type="checkbox"> '+text+'</label>'
const pair=(a,b)=>'<div class="pair">'+a+b+'</div>'
const val=id=>{let el=$(id);return !el||el.value===''?NaN:Number(el.value)}
function setup(){
 job=jobs[num%jobs.length]
 let [name,w,d,h]=job
 items=[['Tabla',w*10,d*10,40]]
 for(let i=0;i<4;i++)items.push(['Ayak '+(i+1),h*10-40,80,80])
 for(let i=0;i<4;i++)items.push([['Ön','Arka','Sol','Sağ'][i]+' kayıt',(i<2?w:d)*10-260,90,18])
 phase=cut=hole=cost=attempts=0;pins=[]
 $('title').textContent=name
 $('info').textContent=[w*10,d*10,h*10].join(' × ')+' mm  ·  '+money(job[4])
 $('order').textContent='SİPARİŞ '+(num+1)+'  /  ÖLÇÜLER mm'
 let rows=items.map(([n,l,b,t])=>'<tr><td>'+n+'</td><td>'+l+'</td><td>'+b+'</td><td>'+t+'</td></tr>').join('')
 $('sheet').innerHTML='<h1>TALAŞ  /  '+name+'</h1><p>Eğitim föyü · Bütün ölçüler mm · Bitmiş ölçü '+$('info').textContent+'</p><table><tr><th>Parça</th><th>Boy</th><th>En</th><th>Kalınlık</th></tr>'+rows+'</table><h3>Referanslar ve kesim</h3><p>Net ölçüler. Eni ve kalınlığı hazırlanmış, başı gönyeli ayrı stoklar. Gerçek testere izini artık parçada ölç. Her kesimde kaybı fire tarafında bırak. Tabla taşması her kenarda 50. Ayak boyu toplam yükseklik − 40. Kayıt boyu ilgili tabla ölçüsü − 2 × (50 + 80).</p><h3>Ayak ve kayıt bağlantısı</h3><p>Üst kenarlar aynı seviyede. İki uzun ve iki kısa kayıt ayakların içe bakan yüzlerinde ortalı. Her uçta 2 adet yivli Ø8 × 40 kavela. 8 birleşim, 16 kavela, 32 kör delik. Üstten merkezler 20 ve 70. Kayıt uç yüzünde yandan 9, derinlik 22. Ayakta yandan 40, derinlik 20. Yüzleri çift olarak etiketle. Şablonu önce artıkta doğrula.</p><h3>Kontroller</h3><p>Tutkalsız prova, açıklık ve yüz hizası. Dıştan dışa çaprazların hedefi '+diagonal().toFixed(1)+' mm. Gönye ve düzlem kontrolü. Tutkalın açık zamanı, sıkma ve kür süreleri için ürün talimatına uy. Masif tabla için hareket payı sağlayan bağlantı kullan. Yuva ve vida ölçülerini seçilen donanımın teknik çiziminden doğrula.</p><p>Bu bir eğitim örneğidir. Taşıma kapasitesi, devrilme güvenliği ve bağlantı dayanımı test edilmedi. Gerçek imalattan önce planı ve makine kurulumunu deneyimli bir marangozla doğrula.</p>'
 show()
}
function diagonal(){return Math.hypot(job[1]*10-100,job[2]*10-100)}
function show(message=''){
 $('cash').textContent='Kasa  '+money(cash)
 $('step').textContent=stages[phase].toLocaleUpperCase('tr')
 $('count').textContent=phase===1?cut+' / 9':phase===2?hole+' / 32':phase+' / 8'
 $('parts').innerHTML=stages.slice(0,8).map((_,i)=>'<i class="'+(phase>i?'done':'')+'"></i>').join('')
 $('ledger').textContent='Gider '+money(cost)+'  ·  '+(phase===8?'Kâr '+money(job[4]-cost):'Satış '+money(job[4]))
 $('action').textContent=labels[phase];$('msg').textContent=message
 let html=''
 if(!phase)html='<p>Bir tabla, dört ayak ve dört kayıt hazırlayacaksın. Kayıtlar ayakları birbirine bağlayan yatay parçalardır.</p>'+check('ppe','Göz ve işitme koruması, toz emişi hazır')+check('guard','Koruyucular ve makine ayarları kontrol edildi')+check('ref','Düz referans yüzü ve gönyeli başı işaretledim')+'<p>Bu simülasyon makine eğitimi yerine geçmez. Gerçek uygulamada usta gözetimi ve ekipman kılavuzu gerekir.</p>'
 if(phase===1){
 let [n,l,b,t]=items[cut]
 html='<b>'+n+' · '+l+' × '+b+' × '+t+'</b><p>Sol baş sıfır. Stok '+(l+100)+' mm. Net parça solda kalacak. Deneme kesiminde testere izi 3 mm ölçüldü.</p>'+pair(field('pos','İşaret (mm)',l-5),pick('side','İz konumu',['Sol','Çizgi ortası','Sağ']))+'<div id="diagram"></div>'+pick('square','Kesim açısı',['45°','90°','60°'])+check('secure','Parça destekli, referans kenarı dayamada')
 }
 if(phase===2){
 let face=hole%4>=2
 html='<b>'+joints[hole>>2]+' · '+(face?'Ayak iç yüzü':'Kayıt ucu')+' · '+(1+hole%2)+'. delik</b><p>Yivli kavela Ø8 × 40. Üst kenardan 20 ve 70 mm. Uç yüz genişliği 18, ayak 80. Her delik yüzün eninde ortalı. Ayakta 20 mm, kayıtta kalan boy + 2 mm tutkal payı.</p><div id="diagram"></div>'+pair(field('x','Soldan (mm)',0),field('y','Üstten (mm)',0))+pair(pick('bit','Ahşap ucu',['Ø6','Ø8','Ø10']),field('depth','Stoper (mm)',0))+check('clamp','Parça ve dik delme kılavuzu sabitlendi')
 if(hole>=4&&hole%4===0)html+='<button id="repeat">Bu birleşime ilk şablonu aktar</button>'
 }
 if(phase===3)html='<p>8 çift yüzü tutkalsız birleştir. Kavela 40 mm. İki kör deliğin toplam derinliğinden sonra ne kadar boşluk kalır?</p>'+field('gap','Toplam boşluk (mm)',0)+check('flush','Üst kenarları ve omuzlarda açıklık olmadığını kontrol ettim')
 if(phase===4)html='<p>Çerçeveyi düz zeminde prova et. Bağlantılar sıkılmadan önce iki çaprazı eşitle.</p><div id="diagram"></div>'+field('skew','Üst kenarın yana kaçıklığı (mm)',6)+check('plane','Dört köşeyi gönye ile ve ayakları düzlemde kontrol ettim')
 if(phase===5)html=pick('glue','Tutkallama sırası',['Tutkalı sür, sonra kuru prova yap','Prova parçalarını ayır, birleştirme yüzlerini temizle, tutkalla, sık ve gönyeyi doğrula'])+check('cure','Ürün talimatındaki sıkma ve kür sürelerini simülasyonda tamamla')
 if(phase===6)html='<p>Masif tabla liflere dik yönde mevsimsel hareket eder. Ayak dışından tabla kenarına dört yanda eşit pay bırak.</p>'+field('edge','Taşma (mm)',0)+pick('fix','Bağlantı seçimi',['Kayıtların tüm üst yüzünü tutkalla','Harekete izin veren sekiz biçimli tabla bağlantısı','Her köşeye sabit vida'])+check('hardware','Bağlantı yerleşimi ve vida boyu için donanım çizimini kontrol et')
 if(phase>=7)html='<p>9 parça · 16 kavela · 32 delik · '+attempts+' düzeltme</p><p>Gerçek üretimde dayanım ve denge ayrıca doğrulanmalı. Donanım yuvaları ve vidalar bu modelde simüle edilmiyor.</p>'
 $('controls').innerHTML=html
 if($('repeat'))$('repeat').onclick=()=>{pins.push(...pins.slice(0,4));hole+=4;if(hole===32)phase++;show('Dört delik aynı üst referansla aktarıldı.')}
 paint()
}
function paint(){
 let [name,w,d,h,price,wood]=job
 raw.visible=phase<2;model.children.forEach(m=>m.geometry.dispose());model.clear()
 if(phase<2){
 let [n,l,b,t]=items[cut],p=val('pos'),side=val('side'),end=p+(side-2)*1.5
 stock.material=wood;stock.scale.set((l+100)/10,t/10,b/10);stock.position.y=80+t/20
 mark.visible=phase===1&&p>=0&&p<=l+100;mark.scale.set(.3,.2,b/10);mark.position.set(((Number.isFinite(end)?end+1.5:p)-(l+100)/2)/10,80+t/10+.1,0)
 if(phase===1)$('diagram').textContent=Number.isFinite(end)&&p>=0&&p<=l+100?'Net boy '+end+' mm · Kalan '+(l+97-end)+' mm':'İşareti ve iz yönünü ayarla.'
 }else{
 let explode=phase===2?5:0
 for(let s of [-1,1]){
 for(let t of [-1,1]){
 let leg=box(s*(w/2-9+explode),80+(h-4)/2,t*(d/2-9+explode),h-4,8,8,wood,model);leg.rotation.z=Math.PI/2
 }
 box(0,80+h-8.5,s*(d/2-9+explode),w-26,9,1.8,wood,model)
 let rail=box(s*(w/2-9+explode),80+h-8.5,0,d-26,9,1.8,wood,model);rail.rotation.y=Math.PI/2
 }
 if(phase===2){
 let j=hole>>2,front=j<4,side=front?(j%2?1:-1):(j>=6?1:-1),dir=front?(j>=2?1:-1):(j%2?1:-1),face=hole%4>=2
 let x=side*(w/2-4),z=dir*(d/2-4);if(front)x-=side*(face?4:9);else z-=dir*(face?4:9)
 box(x,80+h-4-(hole%2?7:2),z,1.2,1.2,1.2,0xff3d18,model)}
 if(phase>=6)box(0,80+h-2+(phase===6?10:0),0,w,4,d,phase===6?ghost:wood,model)
 }
 if(phase===2){
 let face=hole%4>=2,x=val('x'),y=val('y'),width=face?80:18,left=73-width/2
 let svg='<rect x="'+left+'" y="10" width="'+width+'" height="90" fill="#be8753"/>'
 for(let t of [20,70])svg+='<circle cx="73" cy="'+(10+t)+'" r="4" fill="'+(hole%2&&t===20?'#191914':'none')+'" stroke="#fff" stroke-dasharray="2 1"/>'
 if(x>=0&&x<=width&&y>=0&&y<=90)svg+='<circle cx="'+(left+x)+'" cy="'+(10+y)+'" r="4" fill="#fc442e"/>'
 let depth=Math.max(0,Math.min(50,val('depth')||0))
 $('diagram').innerHTML='<svg viewBox="0 0 300 110">'+svg+'<g fill="#f5eedc" font-size="11"><text x="135" y="25">ÜSTTEN KESİT</text><rect x="135" y="40" width="150" height="36" fill="#be8753"/><rect x="135" y="50" width="'+depth*3+'" height="16" fill="#141c1c"/><text x="135" y="95">Derinlik '+depth+' mm</text></g></svg>'
 }
 if(phase===4){
 let k=val('skew')||0,a=w*10-100,b=d*10-100
 $('diagram').textContent='AC '+Math.hypot(a+k,b).toFixed(1)+' mm   /   BD '+Math.hypot(a-k,b).toFixed(1)+' mm'
 }
 render()
}
$('controls').oninput=paint
function fail(text){attempts++;$('msg').textContent=text}
$('action').onclick=()=>{
 const ok=id=>$(id).checked
 let msg=''
 if(phase===0){
 if(!ok('ppe')||!ok('guard')||!ok('ref'))return fail('Koruma ve referans kontrolünü tamamla.')
 phase++
 }else if(phase===1){
 let len=items[cut][1],p=val('pos'),side=val('side')
 if(!ok('secure')||val('square')!==1)return fail('Dik bir uç için parçayı destekle ve 90° ayarla.')
 if(!Number.isFinite(p+side))return fail('Ölçü ve testere izinin tarafını seç.')
 if(p!==len||side!==2)return fail('Kesim durduruldu. Net ölçüyü işaretle. Testere izinin tamamı sağdaki firede kalmalı. Çizgiyi ortalamak 1,5 mm eksiltir.')
 let fee=[200,350,240][num%3]*(cut===0?3:cut<=4 ? 0.8 : 0.2)
 cash-=fee;cost+=fee;cut++
 if(cut===9)phase++
 msg='Net boy doğrulandı. Kesim tamamlandı.'
 }else if(phase===2){
 let face=hole%4>=2,x=val('x'),y=val('y'),depth=val('depth')
 if(!ok('clamp'))return fail('Delmeye başlamadan önce parçayı ve kılavuzu sabitle.')
 if(val('bit')!==1)return fail('Uç çapını kavela çapıyla eşleştir. Büyük delik boşluk, küçük delik sıkışma yapar.')
 if(x!==(face?40:9))return fail('Eni ikiye böl. Merkezden kaçarsan kayıt, ayağın ortasına oturmaz.')
 if(y!==(hole%2?70:20))return fail('Üst yüzeyi sıfır kabul et. İkinci merkez ilkinden 50 mm aşağıda.')
 if(depth!==(face?20:22))return fail('Stoperi kontrol et. Ayakta 20 mm, kayıtta 40 − 20 + 2 mm gerekiyor. Fazla derinlik bu planda kabul edilmiyor.')
 pins.push({x,y,depth});hole++
 if(hole===32)phase++
 msg='Delik '+hole+' tamamlandı.'
 }else if(phase===3){
 if(val('gap')!==pins[0].depth+pins[2].depth-40||!ok('flush'))return fail('22 + 20 − 40 işlemini kontrol et. Omuzlar birleşmeli, boşluk deliğin dibinde kalmalı.')
 phase++
 }else if(phase===4){
 if(val('skew')!==0||!ok('plane'))return fail('Çaprazları eşitle. Eşit çaprazlar tek başına düzlem kontrolünün yerini tutmaz.')
 phase++
 }else if(phase===5){
 if(val('glue')!==1||!ok('cure'))return fail('Önce kuru prova, ardından tutkallama, sıkma ve tekrar gönye kontrolü. Kür süresi ürüne bağlıdır.')
 phase++
 }else if(phase===6){
 if(val('edge')!==50)return fail('Tabla boyundan iki ayak enini ve ön kaydı çıkar. Kalanı iki kenara böl.')
 if(val('fix')!==1||!ok('hardware'))return fail('Masif tablayı enine kilitleme. Dönebilen bir bağlantı seç ve donanım çizimini doğrula.')
 phase++
 }else if(phase===7){cash+=job[4];phase++;syncEco(true);msg='Teslimat tamamlandı.'}
 else {num++;return setup()}
 show(msg)
}
setup();view(1)

