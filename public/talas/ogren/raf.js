window.TALAS.rafPlan={
 html([title,s,l,k,n],level,resume){
  return `<div class="rf rf-zen">
   <div class="rf-line">
    <button type="button" class="d2-ghost-btn" onclick="TALAS.uygulama.backToSeries()">← Duvar rafı</button>
    <small style="color:var(--ink-muted)">${level} · ${title}</small>
   </div>
   <div class="rf-line" style="align-items:flex-end;margin:6px 0 12px">
    <div>
     <h1 tabindex="-1" style="margin:0 0 4px;font-size:clamp(24px,3vw,34px)">${s} mm tahtadan ${n} raf çıkar</h1>
     <p style="margin:0;color:var(--ink-muted);font-size:14.5px">Her raf <b>${l} mm</b> · Her kesimde <b>${k} mm</b> testere izi · Son artık <b>${s-n*(l+k)} mm</b></p>
    </div>
    <button class="d2-hero-cta" type="button" onclick="TALAS.uygulama.openWorkshop()">${resume?'Tezgâha devam et':'3B tezgâha geç'} →</button>
   </div>
   <div class="rf-demo">
    <div class="rf-line"><b>2B Kesim Provası</b><small>Şema ölçekli değildir.</small></div>
    <div class="rf-wood">${Array.from({length:n},(_,i)=>'<button type="button" aria-label="'+(i+1)+'. kesimi göster">'+(i+1)+'<small>'+l+' mm</small></button>').join('')}<i></i></div>
    <div class="rf-key"><span>■ Raf (${l} mm)</span><span>▏ Testere izi (${k} mm)</span><span>▧ Kalan (${s-n*(l+k)} mm)</span></div>
    <div class="rf-line"><button type="button" class="d2-hero-subbtn" style="min-height:38px;padding:6px 12px" data-prev>← Geri</button><div aria-live="polite" style="text-align:center"></div><button type="button" class="go" style="min-height:38px;padding:6px 14px" data-next></button></div>
   </div>
   <details class="d2-disclosure" style="margin-top:12px">
    <summary>Adım adım yönerge ve hesap ayrıntıları</summary>
    <div class="d2-disclosure-body">
     <div class="rf-steps">
      <article><b>01 · Başlangıç</b><p>Tahtayı soldaki 0 noktasına yasla. Desteği ve güvenlik adımlarını tamamla.</p></article>
      <article><b>02 · İşaretle</b><p>${l} mm gir. Açıyı 90° seç. Testere izini çizginin sağına koy.</p></article>
      <article><b>03 · Kontrol et</b><p>${n>1?'Kalan tahtanın solundan tekrar '+l+' mm ölç. ':''}${n} kesim sonunda ${s-n*(l+k)} mm artmalı.</p></article>
     </div>
     <div class="spec-pills" style="margin-top:10px">${[['Rafların toplamı',n+' × '+l,n*l],['Talaş kaybı',n+' × '+k,n*k],['Son artık',s+' − '+n*l+' − '+n*k,s-n*(l+k)]].map(([a,b,c])=>'<div class="spec-pill"><small>'+a+'</small>'+b+' = <b>'+c+' mm</b></div>').join('')}</div>
    </div>
   </details>
  </div>`
 },
 bind(root,[,s,l,k,n]){
  const box=root.querySelector('.rf-demo'),prev=box.querySelector('[data-prev]'),next=box.querySelector('[data-next]'),bars=box.querySelectorAll('.rf-wood button')
  let i=0
  function update(v){
   i=v
   bars.forEach((b,j)=>{b.classList.toggle('rf-done',j<i);b.setAttribute('aria-pressed',String(j<i))})
   prev.disabled=!i
   next.textContent=i===n?'Başa dön':(i+1)+'. kesimi göster →'
   box.querySelector('[aria-live]').innerHTML=i?'<b>'+i+' / '+n+' raf hazır · '+(s-i*(l+k))+' mm kaldı</b><br>'+(s-(i-1)*(l+k))+' − '+l+' − '+k+' = '+(s-i*(l+k))+' mm':'<b>Başlangıç · '+s+' mm</b><br>Bir raf için '+l+' + '+k+' = '+(l+k)+' mm gerekir.'
  }
  bars.forEach((b,j)=>b.onclick=()=>update(j+1))
  prev.onclick=()=>update(i-1);next.onclick=()=>update(i===n?0:i+1);update(0)
 }
}
