/* TALAŞ · Usta Vitrini. Sunucuya veri göndermez. */
(() => {
'use strict'
const T=window.TALAS, app=document.querySelector('#app'), key='talas.pano.1'
const models=()=>T.kutuphane.getAll(), find=code=>models().find(m=>m.code===code)
const e=value=>String(value??'').replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]))
const photo=x=>/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(x||'')?x:''
const fmt=s=>String(s).toLocaleLowerCase('tr-TR').replace(/ı/g,'i')

const refs=[["Hankster333","https://commons.wikimedia.org/wiki/File%3AStepStoolByHenryCaroselli2025.jpg","CC0"],["Sww9999","https://commons.wikimedia.org/wiki/File%3ABlack_Walnut_Workbench.jpg","CC BY-SA 4.0"],["Vaibhavratnaparkhi","https://commons.wikimedia.org/wiki/File%3ADining_table_brown.jpg","CC BY-SA 4.0"],["Zohasheikh","https://commons.wikimedia.org/wiki/File%3AWooden_Sofa_with_Red_Cushions.jpg","CC BY-SA 4.0"],["epSos.de","https://commons.wikimedia.org/wiki/File%3AWooden_Chair.jpg","CC BY 2.0"],["Ahmed Ramadan Ead","https://commons.wikimedia.org/wiki/File%3AArtisan_crafting_wooden_chairs_in_Al-Darb_al-Ahmar.jpg","CC BY-SA 4.0"],null,null,["Nabunje Leticia","https://commons.wikimedia.org/wiki/File%3AHandmade_Wooden_Stool.jpg","CC BY-SA 4.0"],["Ditigibt","https://commons.wikimedia.org/wiki/File%3AWooden_stool_made_in_1930_in_France.jpeg","Kamu malı"],null,["Tubaazeem2076","https://commons.wikimedia.org/wiki/File%3AWooden_desk.jpg","CC0"],["Frank C. Müller, Baden-Baden","https://commons.wikimedia.org/wiki/File%3ABarhocker_%28fcm%29.jpg","CC BY-SA 4.0"],["Amanda Slater","https://commons.wikimedia.org/wiki/File%3AThree_Legged_Stool_185_365_%2828325075337%29.jpg","CC BY-SA 2.0"],null,["JesusisGreat7","https://commons.wikimedia.org/wiki/File%3AWooden_table_with_two_chairs.jpg","CC0"]]
const picks=[3,13,1,4,11,0,5,2,9,8,12,15]
const notes=[
 ['Seda','Meşe','Kılıfları çıkarabilmek için minderle kolçak arasındaki boşluğu önce kumaşla denedim.','Ketenin dokusu cevizle çok uyumlu olmuş.'],
 ['Can','Kayın','Ayakları kuru provada numaraladım. Üçgenin yönünü küçük oklarla belirledim.','Kayıtları numaralandırma fikrini kendi taburemde deneyeceğim.'],
 ['Arda','Kayın','Önce işkencelerimi dizdim. En sık kullandığım köşeyi boş bıraktım.','Mengene için de yer ayırdın mı?'],
 ['Gül','Dişbudak','Sırtı kurarken iki eşit takoz kullandım. Çıtaları sırayla sabitledim.','Takoz sayesinde aralıklar çok düzenli görünüyor.'],
 ['Cem','Huş','Kablo geçişini pencerenin açılma yönüne göre yerleştirdim.','Damarları gün ışığında eşleştirmek çok iyi fikir.'],
 ['İpek','Meşe','Şablonun ön yüzünü renkli bantla işaretledim. İki yanı karşılıklı dizdim.','Sağ ve sol işareti beni de ikinci kez kesmekten kurtardı.'],
 ['Oya','Kayın','Sırtın kesişimini tam boy kâğıtta çizdim. İki çıtayı sırayla üzerine yatırdım.','Karton şablonu sakladım, ikinci sandalyede de kullandım.'],
 ['Duru','Meşe','Ayakların arasına önce iki sandalye yerleştirdim. Oturma aralığını böyle seçtim.','Uçlarda sandalye çekmek için ne kadar boşluk bıraktın?'],
 ['Eren','Ladin','Kısa artıkları çiftler hâlinde ayırdım. Aynı renktekileri ön yüze aldım.','Artıkları boylarına göre ayırınca benim de bir rafım çıktı.'],
 ['Naz','Ceviz','Üç küçük numuneyi farklı yüzey işlemleriyle hazırlayıp bir gün sonra karşılaştırdım.','Kuruduktan sonra rengin değiştiğini ben de fark ettim.'],
 ['Mert','Kayın','Ayak dayama noktasını önce karton makette işaretledim.','Tezgâh altındaki payı ölçmek aklıma gelmemişti.'],
 ['Ada','Çam','Açılı ayakların iç yüzlerine birer ok çizdim. Önce masayı ters konumda prova ettim.','Ön ve arka için farklı renk bant kullanmak da işe yarıyor.']
]
const lic={'CC0':'publicdomain/zero/1.0/','CC BY-SA 4.0':'licenses/by-sa/4.0/','CC BY-SA 2.0':'licenses/by-sa/2.0/','CC BY 2.0':'licenses/by/2.0/'}
function credit(p){
 if(!p.sample)return '<small>'+(photo(p.img)?'Kullanıcı fotoğrafı':'Kütüphane modeli')+'</small>'
 const [name,url,license]=refs[p.ref]
 return '<small class="p-credit">Referans fotoğrafı · <a target="_blank" rel="noopener" href="'+url+'">'+e(name)+' / Wikimedia Commons</a> · '+(lic[license]?'<a target="_blank" rel="noopener" href="https://creativecommons.org/'+lic[license]+'">'+license+'</a>':license)+'</small>'
}
function other(p){
 const same=posts().filter(x=>x.code===p.code&&x.id!==p.id&&x.name!==p.name).slice(0,2)
 const note=notes[p.idx]
 const related=same.map(x=>'<button class="p-other" data-board="detail" data-id="'+e(x.id)+'">'+art(x)+'<span><b>'+e(x.name)+' · '+e(x.wood)+(x.sample?' · Demo':'')+'</b><br>'+e(x.tip)+'</span></button>'+credit(x)).join('')
 return (note||same.length?'<h3>Aynı model, başka eller</h3>':'')+related+(note&&same.length<2?'<div class="p-example"><b>'+note[0]+' · '+note[1]+' · Demo</b><br>'+note[2]+'</div>':'')
}

const seed=[
 ['TK-01','Ece','Ceviz','Keten ve ceviz','Minderleri sipariş etmeden önce iç açıklığı karton bir kalıpla prova ettim.'],
 ['TT-02','Deniz','Huş','Üç ayağın dengesi','Üçgen kayıtları önce kuru prova ettim. Her ayağa bir numara verince parçalar karışmadı.'],
 ['TM-03','Bora','Meşe','İlk çalışma tezgâhım','İşkencenin nereye tutunacağını bir artık parçada denedim. Kenardaki payı sonra belirledim.'],
 ['TS-01','Selin','Kayın','Çıtaların ritmi','Sırt çıtaları arasına hep aynı küçük mesafe takozunu koydum.'],
 ['TM-01','Ece','Çam','Pencere önü masası','Tahtaları birleştirmeden önce damarları yan yana dizip sabah ışığında fotoğrafladım.'],
 ['TT-01','Ali','Kayın','İki basamak, tek şablon','Yan parçaları sağ ve sol olarak işaretledim. Aynı yönde iki parça yapmaktan kurtuldum.'],
 ['TS-02','Deniz','Çam','Çapraz sırtlık','Çaprazları önce kartondan kestim. Kesişimi çizimden çok daha rahat gördüm.'],
 ['TM-04','Mina','Ceviz','Uzun sofralar için','Ayak yerlerini zemine bantla işaretleyip sandalyelerin hareketini denedim.'],
 ['TT-03','Bora','Çam','Atölyede kalan parçalar','Artıkları önce uzunluğa göre ayırdım. Kayıtların tamamı önceki projeden çıktı.'],
 ['TT-02','Mina','Huş','Huşta renk denemesi','Oturakla aynı parçadan kalan küçük bir örnekte yüzeyin kuruduktan sonraki tonunu karşılaştırdım.'],
 ['TS-04','Ali','Meşe','Yüksek sandalye','Oturak yüksekliğini seçmeden önce tezgâhın altındaki net diz boşluğunu ölçtüm.'],
 ['TM-02','Selin','Dişbudak','Bir çift açılı ayak','Ön ve arka kayıtları karıştırmamak için sökülebilir kâğıt bant kullandım.']
].map(([code,name,wood,title,tip],i)=>({idx:i,ref:picks[i],id:'sample'+i,code,name,wood,title,tip,sample:true}))
const user=()=>T.profil.getProfile()
const owner=()=>user().signedIn?user().userId:null
function read(){
 let raw;try{raw=JSON.parse(localStorage.getItem(key)||'{}')||{}}catch{raw={}}
 return {posts:Array.isArray(raw.posts)?raw.posts.filter(p=>p&&find(p.code)&&p.owner):[],saved:raw.saved||{},comments:raw.comments||{}}
}
function edit(fn){try{const db=read();fn(db);localStorage.setItem(key,JSON.stringify(db));return true}catch{alert('Vitrin kaydedilemedi. Tarayıcı alanını kontrol et veya daha küçük fotoğraf kullan.');return false}}
const posts=()=>[...read().posts.filter(p=>owner()&&p.owner===owner()).map(p=>({...p,name:user().displayName,sample:false})),...seed.filter(p=>find(p.code))]
const saved=id=>(read().saved[owner()]||[]).includes(id)
const btn=(a,s,v='',c='')=>'<button type="button" class="'+c+'" data-board="'+a+'" data-id="'+e(v)+'">'+e(s)+'</button>'
function art(p){
 const url=photo(p.img)||(p.sample?'sosyal/ref-'+p.ref+'.jpg':'')||(/^(TM|TS|TT)-0[1-4]$|^TK-01$/.test(p.code)?'sosyal/'+p.code+'.webp':'')
 return url?'<img src="'+url+'" alt="'+e(p.title)+(photo(p.img)?' · proje fotoğrafı':p.sample?' · referans fotoğrafı':' · model görseli')+'">':'<span class="p-drawn">'+e(find(p.code).name)+'</span>'
}
let code='',author='',tab='all',q=''
function cards(list){
 return '<div class="p-masonry">'+list.map(p=>'<article class="p-card"><button class="p-image" data-board="detail" data-id="'+e(p.id)+'">'+art(p)+'<span>'+e(p.wood)+'</span></button><div class="p-copy">'+credit(p)+btn('product',find(p.code).name,p.code,'p-label')+'<h3>'+e(p.title)+'</h3><p>'+e(p.tip)+'</p><div class="p-line">'+btn('author',p.name+(p.sample?' · Demo':''),p.name,'p-name')+btn('save',saved(p.id)?'✓ Kayıtlı':'＋ Kaydet',p.id,'p-save')+'</div></div></article>').join('')+'</div>'+(list.length?'':'<p>Bu seçimde proje yok. Başka bir ürün seçebilir veya kendi çalışmanı ekleyebilirsin.</p>')
}
const opts=(selected)=>models().map(m=>'<option value="'+e(m.code)+'" '+(selected===m.code?'selected':'')+'>'+e(m.name)+'</option>').join('')
function filter(){
 const list=posts().filter(p=>(!author||author===p.name)&&(!code||p.code===code)&&(tab==='mine'?!p.sample:tab==='saved'?saved(p.id):true)&&fmt([p.name,p.wood,p.title,p.tip,find(p.code).name].join(' ')).includes(fmt(q)))
 document.querySelector('#p-results').innerHTML=cards(list)
}
function show(){
 const title=author?author+' · Atölye':code?find(code).name:tab==='mine'?'Vitrinim':tab==='saved'?'Kaydettiklerim':'Usta Vitrini'
 T.uygulama.home()
 document.querySelectorAll('header nav .is-nav-active').forEach(b=>b.classList.remove('is-nav-active'))
 document.querySelector('header [data-board]').classList.add('is-nav-active')
 app.innerHTML='<div class="pano" id="p-page"><div class="p-line"><div><small>TALAŞ　/　TOPLULUK DEMOSU</small><h1>'+e(title)+'</h1></div>'+btn('add','＋ Ürün sergile',code,'go')+'</div><p>Fotoğrafa dokun, aynı modeli yapanların notlarını keşfet. Demo adları ve yorumlar kurgusal. Referans fotoğrafları planın birebir uygulaması değildir. Kayıtlar bu tarayıcıda kalır.</p><div class="p-line p-tabs">'+[['all','Keşfet'],['mine','Vitrinim'],['saved','Kaydettiklerim']].map(([id,s])=>btn('tab',s,id,tab===id&&!author?'go':'')).join('')+'<input aria-label="Vitrinde ara" id="p-q" value="'+e(q)+'" placeholder="Ahşap, usta veya ipucu ara…"><select aria-label="Ürün seç" id="p-filter"><option value="">Tüm ürünler</option>'+opts(code)+'</select></div>'+(code?btn('model','3B planda incele →',code):'')+'<div id="p-results"></div></div>'
 document.querySelector('#p-q').oninput=o=>{q=o.target.value;filter()}
 document.querySelector('#p-filter').onchange=o=>{code=o.target.value;show()}
 filter();scrollTo(0,0)
}
const modal=document.createElement('dialog')
modal.className='pano p-modal';document.body.append(modal)
function dialog(body){
 modal.innerHTML='<div class="p-line"><small>TALAŞ　 /　 YEREL DEMO</small>'+btn('close','Kapat ×')+'</div>'+body
 if(!modal.open)modal.showModal();modal.scrollTop=0
}
function detail(p){
 const replies=read().comments[owner()]?.[p.id]||[]
 dialog('<h2>'+e(p.title)+'</h2><p>'+e(p.name)+' · '+e(p.wood)+(p.sample?' · Örnek paylaşım':'')+'</p><div class="p-preview">'+art(p)+'</div>'+credit(p)+'<p>'+e(p.tip)+'</p><div class="p-line">'+btn('product',find(p.code).name,p.code)+btn('model','3B plan',p.code)+btn('save',saved(p.id)?'✓ Kayıtlı':'＋ Kaydet',p.id)+(p.sample?'':btn('remove','Vitrinden kaldır',p.id))+'</div>'+other(p)+'<h3>Yorumlar</h3>'+(p.sample?'<p class="p-comment"><b>'+notes[p.idx][0]+' · Demo</b><br>'+notes[p.idx][3]+'</p>':'')+replies.map(t=>'<p><b>'+e(user().displayName)+'</b><br>'+e(t)+'</p>').join('')+(owner()?'<form id="p-reply"><label>Bir yorum ekle<input name="reply" required maxlength="300"></label><button class="go">Yorumu kaydet</button></form>':btn('login','Yorum için profil aç')))
 if(owner())modal.querySelector('form').onsubmit=o=>{o.preventDefault();let t=o.target.reply.value.trim();if(t&&edit(db=>{const replies=db.comments[owner()]??={};(replies[p.id]??=[]).push(t)}))detail(p)}
}
async function picture(file){
 if(!file?.size)return ''
 if(!/^image\/(png|jpeg|webp)$/.test(file.type)||file.size>10000000)throw Error('10 MB altı JPEG, PNG veya WebP seç.')
 const bmp=await createImageBitmap(file),can=document.createElement('canvas'),scale=Math.min(1,920/Math.max(bmp.width,bmp.height))
 can.width=Math.max(1,Math.round(bmp.width*scale));can.height=Math.max(1,Math.round(bmp.height*scale))
 can.getContext('2d').drawImage(bmp,0,0,can.width,can.height);bmp.close()
 return can.toDataURL('image/jpeg',.77)
}
function add(which){
 const uid=owner()
 dialog('<h2>Ürününü sergile</h2><p>'+e(user().displayName)+' · Yalnızca bu cihazdaki profilinde görünür.</p><form id="p-new"><label>Ürün<select name="product">'+opts(which)+'</select></label><label>Projene bir isim ver<input name="project" maxlength="62" required></label><label>Hangi ahşabı kullandın?<input name="wood" maxlength="40" required placeholder="Örn. masif huş"></label><label>Ne işe yaradı?<textarea rows="3" name="tip" maxlength="500" required placeholder="Bir sonraki ustaya ipucu bırak…"></textarea></label><label>Üretim fotoğrafın · isteğe bağlı<input type="file" name="photo" accept="image/jpeg,image/webp,image/png"></label><output>Fotoğraf eklemezsen kütüphane görseli kullanılır.</output><button class="go">Vitrinime ekle</button></form>')
 modal.querySelector('form').onsubmit=async o=>{
  o.preventDefault();const f=o.target,b=f.querySelector('button');b.disabled=true
  try{
   const v=new FormData(f),post={id:'p'+Date.now(),owner:uid,code:v.get('product'),title:v.get('project').trim(),wood:v.get('wood').trim(),tip:v.get('tip').trim(),img:await picture(v.get('photo'))}
   if(!post.wood||!post.tip||!post.title)throw Error('Başlık, ahşap ve ipucu alanlarını doldur.')
   if(!f.isConnected||!modal.open||uid!==owner())return
   if(edit(db=>db.posts.unshift(post))){modal.close();open('mine')}
  }catch(err){f.querySelector('output').textContent=err.message}finally{b.disabled=false}
 }
}
function open(t='all',product='',who=''){tab=t;code=product;q='';author=who;show()}
document.addEventListener('click',o=>{
 const el=o.target.closest('[data-board]');if(!el)return
 let a=el.dataset.board,id=el.dataset.id
 if(a==='close')return modal.close()
 if(!owner()&&(['add','save'].includes(a)||a==='tab'&&id!=='all'))return dialog('<h2>Vitrinini oluştur</h2><p>Ürün eklemek ve fikir kaydetmek için yerel profilini aç.</p>'+btn('login','Profil aç','','go'))
 if(a==='save'){
  if(edit(db=>{let s=new Set(db.saved[owner()]);if(s.has(id))s.delete(id);else s.add(id);db.saved[owner()]=[...s]})){
   if(document.querySelector('#p-results'))filter()
   if(modal.open)detail(posts().find(p=>p.id===id))
  }return
 }
 modal.close()
 switch(a){
 case 'tab':open(id);break
 case 'login':T.uygulama.openProfile();break
 case 'author':open('all','',id);break
 case 'product':open('all',id);break
 case 'model':T.uygulama.openLibrary();T.kutuphaneUI.openItem(find(id).id);break
 case 'detail':detail(posts().find(p=>p.id===id));break
 case 'add':add(id);break
 case 'remove':if(confirm('Bu ürünü vitrinden kaldırmak istiyor musun?')&&edit(db=>{db.posts=db.posts.filter(p=>p.id!==id||p.owner!==owner());if(db.comments[owner()])delete db.comments[owner()][id]}))open('mine');break
 }
})
const nav=document.querySelector('#nav-profile')
nav.insertAdjacentHTML('beforebegin',btn('tab','Usta Vitrini','all','btn-dark'))
function attach(){
 if(document.getElementById('p-page'))return
 document.querySelector('header [data-board]')?.classList.remove('is-nav-active')
 const form=document.querySelector('#prof-login-form'),home=document.querySelector('#home-go-project')
 if(form?.closest('.pdf-panel-grid')&&owner()&&!document.getElementById('p-mine')){
  const mine=posts().filter(p=>!p.sample)
  form.closest('.pdf-panel-grid').insertAdjacentHTML('beforebegin','<div id="p-mine" class="pano"><div class="p-line"><h2>Vitrinim · '+mine.length+'</h2>'+btn('add','＋ Ürün sergile','','go')+btn('tab','Tümünü gör','mine')+'</div>'+(mine.length?cards(mine.slice(0,3)):'<p>Yaptığın ürünü, ahşap tercihini ve uygulama notunu burada sergile.</p>')+'</div>')
 }
 if(home?.closest('.career-strip')&&!document.getElementById('p-entry')){
  home.closest('.career-strip').insertAdjacentHTML('afterend','<div id="p-entry" class="pano p-line"><strong>Usta Vitrini</strong><span>Ahşap seçimleri ve yapım ipuçları</span>'+btn('tab','Usta Vitrini →','all','go')+'</div>')
 }
 document.querySelectorAll('.lib-card [data-lib-open]').forEach(b=>{
  let m=T.kutuphane.getById(b.dataset.libOpen)
  if(m&&!b.parentElement.querySelector('[data-board]'))b.insertAdjacentHTML('afterend',btn('product','Paylaşımlar · '+posts().filter(p=>p.code===m.code).length,m.code,'btn-sm'))
 })
}
new MutationObserver(attach).observe(app,{childList:true,subtree:true})
attach()
T.pano={open}
})()
