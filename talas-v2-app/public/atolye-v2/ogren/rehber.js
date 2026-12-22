window.TALAS.hizli={mount(root){
 if(root.querySelector('.mx'))return
 const T=window.TALAS,list=T.dersler,box=document.createElement('div')
 box.className='mx'
 root.prepend(box)
 box.innerHTML='<h2>1 Dakikada Öğren</h2><input type="search" placeholder="Kavela, jig, Minifix…" aria-label="Ders ara"> <select aria-label="Konu"><option value="">Tüm konular</option>'+[...new Set(list.map(p=>p.group))].map(g=>'<option>'+g+'</option>').join('')+'</select> <span></span><div class="mx-grid"></div><dialog></dialog>'
 const [q,g,count,grid,d]=Array.from(box.children).slice(1)
 const norm=s=>s.toLocaleLowerCase('tr').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replaceAll('ı','i')
 let done=[]
 try{const a=JSON.parse(localStorage.talasDers||'[]');if(Array.isArray(a))done=a}catch{}
 function show(){
  grid.replaceChildren()
  list.filter(p=>(!g.value||p.group===g.value)&&norm(q.value).split(/\s+/).every(w=>norm(Object.values(p).join(' ')).includes(w))).forEach(p=>{
   const b=document.createElement('button')
   b.innerHTML='<small>'+p.group+'</small><br>'+(done.includes(p.name)?'✓ ':'')+p.name
   b.onclick=()=>open(p);grid.append(b)
  })
  count.textContent=grid.children.length+' ders · '+done.length+' tekrar tamamlandı'
 }
 function open(p){
  const alt=list[(list.indexOf(p)+1)%list.length]
  d.innerHTML='<button style="float:right" aria-label="Kapat">×</button><small>'+p.group+' / 60 sn</small><h2>'+p.name+'</h2>'+p.goal+'<div class="mx-motion">'+T.kesit(p.id)+'</div><button data-play>Duraklat</button> <button data-again>Başa al</button><ul>'+[p.prep,p.doIt,p.check,p.tip].map((s,i)=>'<li><b>'+['Hazırla','Uygula','Kontrol et','Sorun gider'][i]+'</b> · '+s+'</li>').join('')+'</ul>'+(p.id==='hands'?'<label>Panel (mm) <input type="number" min="1" value="18"></label> <output>Orta eksen 9 mm</output>':'')+'<details><summary>Kendini dene · Hangi kontrol bu derse ait?</summary><div></div><output class="mx-result"></output></details><p><small>Şematik prova · Ayardan önce enerjiyi kes. Üretici kılavuzunu kontrol et. <a href="https://www.ccohs.ca/oshanswers/safety_haz/woodwork/gen_safe.html" target="_blank" rel="noopener">Güvenlik</a></small></p><button data-next>Sıradaki · '+alt.name+'</button>'
  d.querySelector('button').onclick=()=>d.close()
  const m=d.querySelector('.mx-motion'),play=d.querySelector('[data-play]')
  function pause(v){m.classList.toggle('paused',v);play.textContent=v?'Oynat':'Duraklat'}
  pause(matchMedia('(prefers-reduced-motion: reduce)').matches)
  play.onclick=()=>pause(!m.classList.contains('paused'))
  d.querySelector('[data-again]').onclick=()=>{m.innerHTML=T.kesit(p.id);pause(false)}
  d.querySelector('[data-next]').onclick=()=>open(alt)
  const inp=d.querySelector('input')
  if(inp)inp.oninput=()=>d.querySelector('output').value=inp.value>0?'Orta eksen '+inp.value/2+' mm':'Kalınlığı kontrol et'
  for(const x of Math.random()<.5?[alt,p]:[p,alt]){
   const b=document.createElement('button');b.textContent=x.check
   b.onclick=()=>{
    d.querySelector('.mx-result').value=x===p?'✓ Doğru':'Kontrol adımına tekrar bak.'
    if(x===p&&!done.includes(p.name)){done.push(p.name);try{localStorage.talasDers=JSON.stringify(done)}catch{}show()}
   }
   d.querySelector('details div').append(b)
  }
  const ask=document.createElement('form')
  ask.innerHTML='<label>Yerel usta rehberi<br><input placeholder="Nasıl kullanılır?" required maxlength="180"></label> <button>Sor</button><p aria-live="polite"></p>'
  ask.onsubmit=e=>{
   e.preventDefault()
   ask.querySelector('p').textContent=T.final.ogren.askMaster(ask.querySelector('input').value,{lessonName:p.name,permittedProjectSummary:{activeOperation:p.name}}).answer
  }
  d.querySelector('details').before(ask)
  if(!d.open)d.showModal()
  d.scrollTop=0
 }
 q.oninput=g.onchange=show;show()
}}
