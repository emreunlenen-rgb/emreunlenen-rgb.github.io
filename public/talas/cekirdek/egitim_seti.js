window.TALAS = window.TALAS || {};

// Program basi Elektrikli Alet Egitim Seti (Teori Check + Coktan Secmeli)
// ve Alet Bazli Kullanim Profesyonelligi Puantaji (Teori 30 + 3D Pratik 70 = 100)
window.TALAS.egitimSeti = (function(){

 const MODULES = [
  {
   id: 'tezgah_testere',
   purpose: 'Düz, paralel ve gönyeli (90°/45°) seri kesim.',
   how: 'Düz kenarı dayamaya yasla · Bıçak +4 mm yukarı · İz fire tarafında · İtme çubuğu.',
   questions: [
    {
     q: 'Testere izi (kerf) kesim çizgisinin neresinde kalmalıdır?',
     options: ['Net parçanın üzerinde', 'Çizginin tam ortasında', 'Fire (artık) tarafında'],
     correct: 2,
     hint: 'Çizgiyi ortalamak net boydan bıçak kalınlığının yarısını (1,5–2 mm) eksiltir.'
    },
    {
     q: 'Geri tepmeyi (kickback) önlemek için hangisi asla sökülmemelidir?',
     options: ['Yarma kaması (riving knife)', 'Toz torbası', 'Ölçü cetveli'],
     correct: 0,
     hint: 'Yarma kaması kesilen ahşabın bıçağın arkasına kapanıp fırlamasını engeller.'
    }
   ]
  },
  {
   id: 'planya',
   purpose: 'Eğri keresteden düz referans yüzü ve 90° kenar hazırlama.',
   how: 'Lif yönünde 0,2–0,5 mm ince paso · Parça sabit · Önce çivi/kum kontrolü.',
   questions: [
    {
     q: 'Pürüzsüz yüzey için planya hangi yönde sürülmelidir?',
     options: ['Liflere dik', 'Ahşap lif yönünde', 'Yön fark etmez'],
     correct: 1,
     hint: 'Ters lifte bıçak ahşap liflerini kaldırıp yolar.'
    },
    {
     q: 'Planyalanan ilk yüz ve komşu 90° kenar ne için kullanılır?',
     options: ['Sadece boya için', 'Tüm kesim ve ölçülerde referans yüzü olarak', 'Yalnız dekor için'],
     correct: 1,
     hint: 'Düz referans yüzü ve 90° kenar olmadan doğru kesim yapılamaz.'
    }
   ]
  },
  {
   id: 'freze',
   purpose: 'Geçme/taban kanalı açma ve kenar profili işleme.',
   how: '2–3 sığ paso (3–4 mm) · Kılavuz sabit · Dönüşe karşı ilerleme · İki elle kavrama.',
   questions: [
    {
     q: '10 mm derinliğinde kanal dik frezeyle nasıl açılmalıdır?',
     options: ['Tek seferde tam derinlikte', '2–3 sığ pasoda kademeli olarak', 'Kılavuzsuz serbest elle'],
     correct: 1,
     hint: 'Tek pasoda derin kesim ucu yakar ve makineyi elinden fırlatabilir.'
    },
    {
     q: 'Freze ucu değiştirirken ilk güvenlik adımı nedir?',
     options: ['Devri en düşüğe almak', 'Fişi çekmek / güç kilidini kapatmak', 'Sadece gözlük takmak'],
     correct: 1,
     hint: 'Uç ve derinlik ayarı mutlaka enerji kesikken yapılır.'
    }
   ]
  },
  {
   id: 'matkap',
   purpose: 'Kavela ve bağlantı için 90° dik kör delik açma.',
   how: 'Merkez t/2 · Kavela çapıyla eşleştir (Ø8) · Derinlik stoperi · Parça mengenede.',
   questions: [
    {
     q: 'Kavelanın dibe dayanıp omzun açık kalmaması için ne yapılır?',
     options: ['Kavela çekiçle zorlanır', 'İkinci delikte stopere +2 mm tutkal payı eklenir', 'Daha geniş uç seçilir'],
     correct: 1,
     hint: 'İkinci kör delik = kavela boyu − ilk giriş + 2 mm tutkal payı.'
    },
    {
     q: 'Küçük ahşap parçayı delerken en güvenli yöntem hangisidir?',
     options: ['Diğer elle sıkıca tutmak', 'Mengeneye sabitleyip dik kılavuz kullanmak', 'Eldivenle tutmak'],
     correct: 1,
     hint: 'Uç yakalarsa eldeki parça hızla döner; dönen uçta eldiven de sarma riski taşır.'
    }
   ]
  }
 ];

 // Oturum ici coktan secmeli secimler
 const answers = {}; // toolId -> [ans0, ans1]

 function getModules(){ return MODULES.slice(); }

 function getSummary(){
  const K = window.TALAS.kayit;
  const scores = K.getAllToolScores();
  const doneTheory = scores.filter(s => s.teoriTamam).length;
  const avgScore = Math.round(scores.reduce((s, x) => s + x.toplam, 0) / Math.max(1, scores.length));
  return { scores, doneTheory, total: scores.length, avgScore, allTheoryDone: doneTheory === scores.length };
 }

 function renderHomeBanner(){
  const sum = getSummary();
  const tools = window.TALAS.araclar ? window.TALAS.araclar.TOOLS : {};
  return '<section class="training-banner" aria-label="Elektrikli alet eğitim seti ve profesyonellik puanı">' +
   '<div class="line" style="justify-content:space-between">' +
    '<div><small>ATÖLYE EĞİTİM SETİ · TEORİ '+sum.doneTheory+' / '+sum.total+' · ORT. PUAN '+sum.avgScore+' / 100</small>' +
    '<h2 style="margin:2px 0 0;font-size:20px">'+(sum.allTheoryDone ? '✓ Elektrikli Alet Teorisi Tamamlandı' : 'Başlamadan Önce: Elektrikli Alet Eğitim Seti')+'</h2></div>' +
    '<button type="button" class="'+(sum.allTheoryDone ? '' : 'go')+'" id="open-training-btn" onclick="TALAS.uygulama.openTrainingSet()">'+(sum.allTheoryDone ? 'Alet Puanları &amp; Tekrar →' : 'Eğitim Setine Başla →')+'</button>' +
   '</div>' +
   '<div class="prof-row">' +
    sum.scores.map(sc => {
     const tName = tools[sc.id] ? tools[sc.id].name.split('(')[0].trim() : sc.id;
     return '<div class="prof-chip'+(sc.teoriTamam?' is-ok':'')+'">' +
      '<div class="line" style="justify-content:space-between;gap:6px"><strong>'+tName+'</strong><small>'+sc.toplam+'/100 · '+sc.rank+'</small></div>' +
      '<div class="bar"><div style="width:'+sc.toplam+'%"></div></div>' +
     '</div>';
    }).join('') +
   '</div>' +
  '</section>';
 }

 function renderPage(){
  const sum = getSummary();
  const arac = window.TALAS.araclar;
  return '<div>' +
   '<div class="line" style="justify-content:space-between;margin-bottom:8px">' +
    '<h2 style="margin:0">Elektrikli Alet Eğitim Seti &amp; Profesyonellik Puanı</h2>' +
    '<small>TEORİ: '+sum.doneTheory+' / '+sum.total+' · ORT. PUAN: '+sum.avgScore+' / 100</small>' +
   '</div>' +
   '<div class="prof-row" style="margin:12px 0 18px">' +
    sum.scores.map(sc => {
     const t = arac && arac.TOOLS[sc.id];
     return '<div class="prof-chip'+(sc.teoriTamam?' is-ok':'')+'">' +
      '<div class="line" style="justify-content:space-between"><strong>'+(t ? t.name.split('(')[0].trim() : sc.id)+'</strong><b>'+sc.rank+' ('+sc.toplam+')</b></div>' +
      '<div class="bar"><div style="width:'+sc.toplam+'%"></div></div>' +
      '<small>Teori '+sc.teori+'/30 · 3D Pratik '+sc.pratik+'/70</small>' +
     '</div>';
    }).join('') +
   '</div>' +

   '<div class="train-grid">' +
    MODULES.map(mod => {
     const tool = arac && arac.TOOLS[mod.id];
     const sc = window.TALAS.kayit.getToolScore(mod.id);
     const curAns = answers[mod.id] || [null, null];
     return '<div class="tool-card train-card'+(sc.teoriTamam?' is-done':'')+'" data-tool-id="'+mod.id+'">' +
      '<div class="tool-head">' +
       '<div><small>'+(sc.teoriTamam ? '✓ TEORİ TAMAMLANDI' : 'TEORİ '+sc.teori+'/30')+' · '+sc.rank.toUpperCase()+'</small><h3>'+(tool ? tool.name : mod.id)+'</h3></div>' +
       '<button type="button" class="btn-sm tool-demo-btn" data-demo-tool="'+mod.id+'">▶ Sına</button>' +
      '</div>' +
      (tool ? '<div class="tool-stage">'+tool.svg()+'</div><div class="tool-ppe">'+tool.ppe.map(p=>'<span>'+p+'</span>').join('')+'</div>' : '') +
      '<p style="margin:4px 0;font-size:13.5px"><strong>Ne için:</strong> '+mod.purpose+'<br><strong>Nasıl:</strong> '+mod.how+'</p>' +
      '<label class="chk train-read"><input type="checkbox" data-read-tool="'+mod.id+'"'+(sc.okundu?' checked':'')+'> <strong>Teoriyi ve güvenlik kurallarını okudum (+10p)</strong></label>' +

      '<div class="quiz-box">' +
       mod.questions.map((qObj, qi) => {
        const picked = curAns[qi];
        return '<div class="q-item"><p><strong>S'+(qi+1)+':</strong> '+qObj.q+'</p>' +
         '<div class="q-opts">' +
          qObj.options.map((opt, oi) =>
           '<label class="q-opt"><input type="radio" name="q-'+mod.id+'-'+qi+'" value="'+oi+'" data-quiz-tool="'+mod.id+'" data-qi="'+qi+'"'+(picked===oi?' checked':'')+'> '+opt+'</label>'
          ).join('') +
         '</div>' +
         '<output class="q-fb" id="fb-'+mod.id+'-'+qi+'"></output>' +
        '</div>';
       }).join('') +
       '<button type="button" class="'+(sc.quiz ? 'btn-sm' : 'go btn-sm')+'" data-check-quiz="'+mod.id+'">'+(sc.quiz ? '✓ Çoktan Seçmeli Geçildi (+20p)' : 'Yanıtları Kontrol Et (+20p)')+'</button>' +
      '</div>' +
     '</div>';
    }).join('') +
   '</div>' +
   '<p class="safety-note" style="margin-top:16px">Not: Profesyonellik puanı (Teori 30 + 3D Pratik 70) eğitim takibi içindir; gerçek makine yetki belgesi yerine geçmez.</p>' +
  '</div>';
 }

 function gradeToolQuiz(toolId, rootEl){
  const mod = MODULES.find(m => m.id === toolId);
  if(!mod) return false;
  const curAns = answers[toolId] || [null, null];
  let allOk = true;
  mod.questions.forEach((qObj, qi) => {
   const ok = curAns[qi] === qObj.correct;
   const fb = rootEl ? rootEl.querySelector('#fb-' + toolId + '-' + qi) : null;
   if(fb){
    fb.textContent = ok ? '✓ Doğru' : 'Tekrar dene · ' + qObj.hint;
    fb.className = 'q-fb ' + (ok ? 'is-ok' : 'is-err');
   }
   if(!ok) allOk = false;
  });
  if(allOk){
   window.TALAS.kayit.passToolQuiz(toolId);
   if(window.TALAS.profil) window.TALAS.profil.recordTrainingUpdate(mod.name, true);
   if(window.TALAS.ses){
    const sum = getSummary();
    window.TALAS.ses.play(sum.allTheoryDone ? 'fanfare' : 'ok');
   }
  }else if(window.TALAS.ses){
   window.TALAS.ses.play('err');
  }
  return allOk;
 }

 function bind(rootEl, onRefresh){
  if(rootEl) window.TALAS.hizli.mount(rootEl);
  if(!rootEl) return;
  if(window.TALAS.araclar) window.TALAS.araclar.bindEffects(rootEl);

  rootEl.querySelectorAll('[data-read-tool]').forEach(chk => {
   chk.addEventListener('change', () => {
    window.TALAS.kayit.setToolRead(chk.dataset.readTool, chk.checked);
    if(chk.checked && window.TALAS.profil){
     const m = MODULES.find(x => x.id === chk.dataset.readTool);
     window.TALAS.profil.recordTrainingUpdate(m ? m.name : chk.dataset.readTool, false);
    }
    if(chk.checked && window.TALAS.ses) window.TALAS.ses.play('tick');
    if(onRefresh) onRefresh();
   });
  });

  rootEl.querySelectorAll('[data-quiz-tool]').forEach(rad => {
   rad.addEventListener('change', () => {
    const tid = rad.dataset.quizTool;
    const qi = Number(rad.dataset.qi);
    if(!answers[tid]) answers[tid] = [null, null];
    answers[tid][qi] = Number(rad.value);
   });
  });

  rootEl.querySelectorAll('[data-check-quiz]').forEach(btn => {
   btn.addEventListener('click', () => {
    const ok = gradeToolQuiz(btn.dataset.checkQuiz, rootEl);
    if(ok && onRefresh) onRefresh();
   });
  });
 }

 return {
  MODULES,
  getModules,
  getSummary,
  renderHomeBanner,
  renderPage,
  gradeToolQuiz,
  setAnswer: (toolId, qi, val) => { if(!answers[toolId]) answers[toolId] = [null, null]; answers[toolId][qi] = val; },
  bind
 };
})();
