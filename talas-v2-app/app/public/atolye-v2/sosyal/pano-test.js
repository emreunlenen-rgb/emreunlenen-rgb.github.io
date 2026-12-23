(async()=>{
 const wait=()=>new Promise(r=>setTimeout(r,30)),one=s=>document.querySelector(s),click=s=>{if(!one(s))throw Error(s);one(s).click()}
 let n=0
 function assert(v,msg){if(!v)throw Error(msg);n++}
 let before=['talas.profil.1','talas.pano.1'].map(k=>[k,localStorage.getItem(k)])
 try{
 await wait();assert(one('#p-entry'),'home')
 click('header [data-board=tab]');assert(document.querySelectorAll('.p-card').length===12,'demo')
 click('[data-board=save]');click('[data-board=login]');one('#prof-name').value='Demo Usta';click('#prof-save-btn');await wait();assert(one('#p-mine'),'profile')
 click('#p-mine [data-board=add]');const f=one('#p-new')
 f.product.value='TT-02';f.project.value='<b>Atölye</b>';f.wood.value='Huş';f.tip.value='Kuru prova';f.requestSubmit();await wait()
 assert(one('.p-card h3')?.textContent==='<b>Atölye</b>'&&!one('.p-card h3 b'),'safe')
 click('[data-board=save]');click('[data-id=saved]');assert(one('.p-save').textContent.includes('Kayıtlı'),'save')
 click('.p-image');one('#p-reply input').value='Örnek';one('#p-reply').requestSubmit();assert(one('dialog[open]').textContent.includes('Örnek'),'comment')
 click('dialog [data-board=product]');assert(document.querySelectorAll('.p-card').length===3,'product')
 assert(JSON.parse(TALAS.profil.exportBackupJson()).storage['talas.pano.1'],'backup')
 one('#p-q').value='Demo Usta';one('#p-q').dispatchEvent(new Event('input'));assert(document.querySelectorAll('.p-card').length===1,'query')
 TALAS.uygulama.openLibrary();await wait();assert(one('.lib-card [data-board=product]'),'catalog');click('.lib-card [data-board=product]');assert(one('#p-page'),'back')
 assert(document.documentElement.scrollWidth<=innerWidth,'overflow '+document.documentElement.scrollWidth+' vs '+innerWidth)
 document.body.dataset.social='PASS '+n
 }catch(err){document.body.dataset.social='FAIL '+n+' '+err.message}
 finally{before.forEach(([k,v])=>v===null?localStorage.removeItem(k):localStorage.setItem(k,v))}
})()
