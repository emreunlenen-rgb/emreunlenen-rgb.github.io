window.Kesim3B=(()=>{
 const esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
 const num=x=>Number.isFinite(+x)&&+x>0?String(+x).replace('.',','):'?'
 function card(p){
  const z=p.netSizeMm||{}, l=num(p.boy??z.length), w=num(p.en??z.width), t=num(p.kalinlik??z.thickness), n=num(p.adet??p.quantity)
  const name=p.ad||p.name||'',a=p.aciSol||'?',b=p.aciSag||'?',circle=/daire|yuvarlak.*Ø/i.test(name+' '+a),pin=p.pin
  const bad=[l,w,t,n].includes('?')||!Number.isInteger(Number(n))||p.representative
  const angle=a+' '+b
  const tip=bad?'DUR · Eksik veya temsili değerleri doğrula.':pin?'İki yuvanın derinliğini ayrı kontrol et.':angle.includes('?')?'DUR · Uç açılarını plandan doğrula.':circle?'Çapı ve kenar profilini ayrı doğrula.':/paralel/.test(angle)?'İki uç paralel. Aynı yüzü referans al.':/köşe|gönye/.test(angle)?'Köşe ve uç açısını ayır. Eş parçaları kuru birleştir.':a!=='90°'||b!=='90°'?'Yönü ve ölçünün alındığı kenarı şablonda doğrula.':'İlk parçayı ölç. Seri kesimden önce gönyeyi kontrol et.'
  const X=200,Y=+w/+l||1,d=Math.max(24,Math.min(74,Y*94)),h=Math.max(14,Math.min(52,(+t/+l||.1)*230)),y=94+d/4-h/2
  const s=/paralel|gönye/.test(angle)?Math.min(42,d*Math.tan(parseFloat(a)*Math.PI/180))||0:0, end=/gönye/.test(angle)?-s:s
  const path=(v,c)=>'<path d="'+v+'" fill="'+c+'"/>'
  const label=(x,y,v)=>'<text x="'+x+'" y="'+y+'">'+esc(v)+'</text>'
  const body=circle?path('M48 80a105 37 0 0 0 210 0v'+h+'a105 37 0 0 1 -210 0Z','#b97e52')+'<ellipse cx="153" cy="80" rx="105" ry="37" fill="#f5dcb4"/>':pin?'<rect x="34" y="74" width="216" height="38" rx="18" fill="#ebc693"/><ellipse cx="235" cy="93" rx="14" ry="19" fill="#b97e52"/>':
  '<g transform="translate(26 '+y+')">'+path('M0 0h200v'+h+'H0Z','#deb384')+path('M200 0l'+(d+end)+' '+(-d*.62)+'v'+h+'L200 '+h+'Z','#ad7851')+path('M0 0L'+(d+s)+' '+(-d*.62)+'H'+(X+d+end)+'L200 0Z','#f7e2bb')+'</g>'
  const svg='<svg viewBox="0 0 350 180" role="img" aria-label="Ölçü şeması"><g stroke="#483728" stroke-linejoin="round">'+body+'</g><g stroke="#31756d" fill="none"><path d="M26 144v12m0 -6h200m0 -6v12"/>'+(circle||pin?'':'<path d="M226 '+(y-8)+'l'+d+' '+(-d*.62)+'M'+(226+d)+' '+(y-d*.62-4)+'V22h25"/>')+'<path d="M239 129h57v-13"/></g><g text-anchor="middle" font-family="Arial" font-weight="bold" font-size="14" fill="#15524b">'+label(126,169,(circle?'Ø ':'Boy ')+l)+(circle||pin?'':label(296,16,'En '+w))+label(296,110,(pin?'Ø ':'K ')+t)+'</g></svg>'
  return '<div class="kc-row">'+svg+'<div><b>'+esc(p.kod||p.id)+'　 /　'+n+' adet</b><h3>'+esc(name)+'</h3><strong>'+(pin?'Ø'+w+' × '+l:circle?'Ø'+l+' × '+t:l+' × '+w+' × '+t)+' mm</strong><div>'+ (pin?'Silindirik kavela':circle?'Profil · '+esc(a+' / '+b):'Sol · '+esc(a)+'　 Sağ · '+esc(b))+'</div><div>'+esc([p.egim,p.baglanti].filter(Boolean).join(' · '))+'</div><aside>! '+tip+'</aside></div></div>'
 }
 function render(parts,title){
  if(!parts?.length)return ''
  let out='<style>@page{size:A4;margin:12mm}@media print{#sheet{padding:0!important}body,main,#sheet{height:auto!important;overflow:visible!important}}.kc-page{break-before:page;color:#173b35;font:10pt/1.35 Arial,sans-serif;text-align:left}.kc-page h2{font:700 17pt Arial;margin:6px 0}.kc-row{border-top:1.5px solid #32655e;display:grid;grid-template-columns:49% 1fr;align-items:center;gap:3%;min-height:62mm;padding:3mm 0;break-inside:avoid;overflow-wrap:anywhere}.kc-row svg{width:100%;height:auto}.kc-row h3{font:700 13pt Arial;margin:3px 0}.kc-row strong{font:700 12pt Arial}.kc-row aside{display:block;position:static;background:none;margin-top:6px;color:#9a3412;border-left:3px solid;padding-left:6px;font-weight:bold}</style>'
  for(let i=0;i<parts.length;i+=3)out+='<div class="kc-page">T A L A Ş　 /　 3B KESİM FÖYÜ　　 '+(1+i/3)+' / '+Math.ceil(parts.length/3)+'<h2>'+esc(title)+'</h2>Boy × en × kalınlık (K) · mm　 /　 Şematik görünüş · Ölçekli şablon değildir.<br>Uç bilgileri modelden gelir. Makine ayarını ayrıca doğrula. Kesim izini firede bırak.<br><br>'+parts.slice(i,i+3).map(card).join('')+'</div>'
  return out
 }
 function lesson(track,row){
  const parts=track.id==='kutu'?[{kod:'D01',ad:'Yivli kavela',adet:row[5],boy:row[2],en:8,kalinlik:8,pin:true}]:window.TALAS.maliyet.partsForTrack(track.id,row)
  if(track.id==='cekmece'){parts.splice(1);parts[0].boy=row[1]-2*row[2]-2*row[3]}
  const a=track.id==='cerceve'?'45° gönye':track.id==='raf'?'90°':null
  return render(parts.map(p=>({...p,aciSol:a,aciSag:a})),track.name+' · '+row[0])
 }
 return {render,lesson}
})()
