window.TALAS = window.TALAS || {};

window.TALAS.kayit = (function(){
 const LEGACY_KEY = 'talas.akademi.1';
 const KEY = 'talas.akademi.2';
 const ECO_KEY = 'talas.ekonomi.1';
 const TOOL_KEY = 'talas.alet_puan.1';
 const ELECTRIC_TOOLS = ['tezgah_testere', 'planya', 'freze', 'matkap'];
 let storageOk = true;
 let onWarn = null;

 function emptyToolScores(){
  const obj = {};
  for(const id of ELECTRIC_TOOLS) obj[id] = { okundu: false, quiz: false, pratik: 0 };
  return obj;
 }

 function emptyState(){
  const plan = {}, kanit = {}, beceri = {};
  for(const t of tracks){
   plan[t.id] = 0;
   kanit[t.id] = 0;
   beceri[t.skillId || t.id] = 0;
  }
  return {
   plan,
   kanit,
   beceri,
   ekonomi: { kasa: 10000, siparisNo: 0, toplamGelir: 0, toplamGider: 0, tamamlanan: 0 },
   istatistik: { hatasiz: 0, toplamKanit: 0 },
   aletPuan: emptyToolScores()
  };
 }

 let state = emptyState();

 function notifyWarn(){
  storageOk = false;
  if(typeof onWarn === 'function') onWarn();
 }

 function clampLevel(n){
  return Number.isInteger(n) && n >= 0 && n <= 5 ? n : 0;
 }

 function sanitizeEconomy(raw){
  const def = { kasa: 10000, siparisNo: 0, toplamGelir: 0, toplamGider: 0, tamamlanan: 0 };
  if(!raw || typeof raw !== 'object') return def;
  return {
   kasa: Number.isFinite(raw.kasa) ? Math.round(raw.kasa) : def.kasa,
   siparisNo: Number.isInteger(raw.siparisNo) && raw.siparisNo >= 0 ? raw.siparisNo : 0,
   toplamGelir: Number.isFinite(raw.toplamGelir) && raw.toplamGelir >= 0 ? Math.round(raw.toplamGelir) : 0,
   toplamGider: Number.isFinite(raw.toplamGider) && raw.toplamGider >= 0 ? Math.round(raw.toplamGider) : 0,
   tamamlanan: Number.isInteger(raw.tamamlanan) && raw.tamamlanan >= 0 ? raw.tamamlanan : 0
  };
 }

 function load(){
  state = emptyState();
  storageOk = true;
  try{
   const rawV2 = localStorage.getItem(KEY);
   if(rawV2){
    const parsed = JSON.parse(rawV2);
    for(const t of tracks){
     if(parsed.plan) state.plan[t.id] = clampLevel(parsed.plan[t.id]);
     if(parsed.kanit) state.kanit[t.id] = clampLevel(parsed.kanit[t.id]);
     const sid = t.skillId || t.id;
     if(parsed.beceri) state.beceri[sid] = clampLevel(parsed.beceri[sid]);
     if(state.kanit[t.id] > state.beceri[sid]) state.beceri[sid] = state.kanit[t.id];
    }
    state.ekonomi = sanitizeEconomy(parsed.ekonomi);
    if(parsed.istatistik && typeof parsed.istatistik === 'object'){
     state.istatistik = {
      hatasiz: Number.isInteger(parsed.istatistik.hatasiz) && parsed.istatistik.hatasiz >= 0 ? parsed.istatistik.hatasiz : 0,
      toplamKanit: Number.isInteger(parsed.istatistik.toplamKanit) && parsed.istatistik.toplamKanit >= 0 ? parsed.istatistik.toplamKanit : 0
     };
    }
   }else{
    const rawV1 = localStorage.getItem(LEGACY_KEY);
    if(rawV1){
     const p1 = JSON.parse(rawV1);
     for(const t of tracks){
      const val = clampLevel(p1[t.id]);
      // Eski hesap prototipi sadece plan puanina aktarilir, 3D yeterlilik (kanit) vermez.
      state.plan[t.id] = val;
     }
    }
   }
   const rawEco = localStorage.getItem(ECO_KEY);
   if(rawEco){
    const eco = sanitizeEconomy(JSON.parse(rawEco));
    if(!rawV2 || eco.tamamlanan > state.ekonomi.tamamlanan || eco.siparisNo > state.ekonomi.siparisNo){
     state.ekonomi = eco;
    }
   }
   const rawTools = localStorage.getItem(TOOL_KEY);
   if(rawTools){
    const tp = JSON.parse(rawTools);
    for(const id of ELECTRIC_TOOLS){
     if(tp && tp[id] && typeof tp[id] === 'object'){
      state.aletPuan[id] = {
       okundu: !!tp[id].okundu,
       quiz: !!tp[id].quiz,
       pratik: Number.isFinite(tp[id].pratik) ? Math.max(0, Math.min(70, Math.round(tp[id].pratik))) : 0
      };
     }
    }
   }
  }catch(_){
   notifyWarn();
  }
  return state;
 }

 function save(){
  try{
   localStorage.setItem(KEY, JSON.stringify(state));
   // Legacy anahtarda kanitlanmis 3D bolum sayilarini tut
   const legacyMirror = {};
   for(const t of tracks) legacyMirror[t.id] = state.kanit[t.id] || 0;
   localStorage.setItem(LEGACY_KEY, JSON.stringify(legacyMirror));
   localStorage.setItem(ECO_KEY, JSON.stringify(state.ekonomi));
   localStorage.setItem(TOOL_KEY, JSON.stringify(state.aletPuan));
  }catch(_){
   notifyWarn();
  }
 }

 function getPlan(trackOrId){
  const id = typeof trackOrId === 'string' ? trackOrId : trackOrId.id;
  return state.plan[id] || 0;
 }

 function getProof(trackOrId){
  const id = typeof trackOrId === 'string' ? trackOrId : trackOrId.id;
  return state.kanit[id] || 0;
 }

 function getSkill(skillId){
  return state.beceri[skillId] || 0;
 }

 function passPlan(trackId, levelIndex){
  if(!Number.isInteger(levelIndex) || levelIndex < 0 || levelIndex >= 5) return false;
  state.plan[trackId] = Math.max(state.plan[trackId] || 0, levelIndex + 1);
  save();
  return true;
 }

 function passProof(trackId, levelIndex, skillIds, zeroMistake){
  if(!Number.isInteger(levelIndex) || levelIndex < 0 || levelIndex >= 5) return false;
  state.plan[trackId] = Math.max(state.plan[trackId] || 0, levelIndex + 1);
  state.kanit[trackId] = Math.max(state.kanit[trackId] || 0, levelIndex + 1);
  const track = tracks.find(t => t.id === trackId);
  const skills = Array.isArray(skillIds) && skillIds.length ? skillIds : [track ? (track.skillId || track.id) : trackId];
  for(const sid of skills){
   state.beceri[sid] = Math.max(state.beceri[sid] || 0, levelIndex + 1);
  }
  if(!state.istatistik) state.istatistik = { hatasiz: 0, toplamKanit: 0 };
  state.istatistik.toplamKanit += 1;
  if(zeroMistake) state.istatistik.hatasiz += 1;
  // Ilgili elektrikli aletlerin pratik profesyonellik puanini artir (maks 70)
  const practiceMap = {
   raf: { tezgah_testere: 14, planya: 6 },
   kutu: { matkap: 14 },
   cerceve: { tezgah_testere: 10 },
   cekmece: { freze: 14, tezgah_testere: 8 },
   masa: { planya: 12, tezgah_testere: 10, matkap: 10, freze: 8 }
  };
  const gains = practiceMap[trackId] || {};
  Object.keys(gains).forEach(tid => {
   if(state.aletPuan[tid]){
    const bonus = zeroMistake ? 2 : 0;
    state.aletPuan[tid].pratik = Math.min(70, (state.aletPuan[tid].pratik || 0) + gains[tid] + bonus);
   }
  });
  save();
  return true;
 }

 function rankForScore(score){
  if(score >= 85) return 'Başusta';
  if(score >= 60) return 'Usta';
  if(score >= 30) return 'Kalfa';
  return 'Çırak';
 }

 function getToolScore(toolId){
  const cur = (state.aletPuan && state.aletPuan[toolId]) || { okundu: false, quiz: false, pratik: 0 };
  const teori = (cur.okundu ? 10 : 0) + (cur.quiz ? 20 : 0);
  const pratik = Math.min(70, Math.round(cur.pratik || 0));
  const toplam = teori + pratik;
  return {
   id: toolId,
   okundu: !!cur.okundu,
   quiz: !!cur.quiz,
   teori,
   pratik,
   toplam,
   rank: rankForScore(toplam),
   teoriTamam: !!(cur.okundu && cur.quiz)
  };
 }

 function getAllToolScores(){
  return ELECTRIC_TOOLS.map(id => getToolScore(id));
 }

 function setToolRead(toolId, val){
  if(!state.aletPuan[toolId]) return false;
  state.aletPuan[toolId].okundu = !!val;
  save();
  return true;
 }

 function passToolQuiz(toolId){
  if(!state.aletPuan[toolId]) return false;
  state.aletPuan[toolId].quiz = true;
  save();
  return true;
 }

 function addToolPractice(toolId, pts){
  if(!state.aletPuan[toolId] || !Number.isFinite(pts) || pts <= 0) return false;
  state.aletPuan[toolId].pratik = Math.min(70, (state.aletPuan[toolId].pratik || 0) + Math.round(pts));
  save();
  return true;
 }

 function getBadges(){
  const defs = [
   { id: 'raf', icon: '🪚', title: 'Ölçü ve Kesim', need: 5, cur: state.kanit.raf || 0 },
   { id: 'kutu', icon: '🔩', title: 'Kavela ve Kör Delik', need: 5, cur: state.kanit.kutu || 0 },
   { id: 'cerceve', icon: '📐', title: 'Gönye ve Çapraz', need: 5, cur: state.kanit.cerceve || 0 },
   { id: 'cekmece', icon: '🗄️', title: 'Ray ve Boşluk', need: 5, cur: state.kanit.cekmece || 0 },
   { id: 'masa', icon: '🪵', title: 'Kayıt ve Ayak Montajı', need: 5, cur: state.kanit.masa || 0 }
  ];
  return defs.map(d => Object.assign({}, d, { unlocked: d.cur >= d.need, started: d.cur > 0 }));
 }

 function getStats(){
  return Object.assign({ hatasiz: 0, toplamKanit: 0 }, state.istatistik || {});
 }

 function getEconomy(){
  return Object.assign({}, state.ekonomi);
 }

 function recordEconomy(expense, revenue, completedOrder){
  if(Number.isFinite(expense) && expense > 0){
   state.ekonomi.kasa -= Math.round(expense);
   state.ekonomi.toplamGider += Math.round(expense);
  }
  if(Number.isFinite(revenue) && revenue > 0){
   state.ekonomi.kasa += Math.round(revenue);
   state.ekonomi.toplamGelir += Math.round(revenue);
  }
  if(completedOrder){
   state.ekonomi.siparisNo += 1;
   state.ekonomi.tamamlanan += 1;
  }
  save();
  return getEconomy();
 }

 function resetInMemory(){
  state = emptyState();
 }

 function setWarnHandler(fn){
  onWarn = fn;
  if(!storageOk && typeof onWarn === 'function') onWarn();
 }

 return {
  LEGACY_KEY,
  KEY,
  ECO_KEY,
  TOOL_KEY,
  load,
  save,
  getPlan,
  getProof,
  getSkill,
  passPlan,
  passProof,
  getEconomy,
  recordEconomy,
  getBadges,
  getStats,
  getToolScore,
  getAllToolScores,
  setToolRead,
  passToolQuiz,
  addToolPractice,
  resetInMemory,
  setWarnHandler,
  isStorageOk: () => storageOk,
  snapshot: () => JSON.parse(JSON.stringify(state))
 };
})();
