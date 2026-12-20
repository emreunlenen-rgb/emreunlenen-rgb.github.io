(() => {
 const app=document.getElementById('app')
 const film=document.createElement('figure')
 film.id='p-film'
 film.innerHTML='<iframe title="TALAŞ tanıtım videosu · İlk kesimden önce" style="display:block;width:100%;aspect-ratio:16/9;border:0" referrerpolicy="strict-origin-when-cross-origin" allow="encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe><figcaption style="display:flex;gap:10px;justify-content:space-between;flex-wrap:wrap">TALAŞ · İlk kesimden önce <a style="color:#ffd689" href="https://youtu.be/juLez4Lw_dI" target="_blank" rel="noopener">YouTube’da izle ↗</a></figcaption>'
 const frame=film.querySelector('iframe')
 function mount(){
  const slot=app.querySelector('#home-video-slot')
  const isHome=!!(slot||app.querySelector('#home-go-project'))
  if(!isHome||film.isConnected)return
  if(!frame.src)frame.src='https://www.youtube-nocookie.com/embed/juLez4Lw_dI?playsinline=1&rel=0'
  if(slot)slot.append(film)
  else app.prepend(film)
 }
 new MutationObserver(mount).observe(app,{childList:true})
 mount()
})()
