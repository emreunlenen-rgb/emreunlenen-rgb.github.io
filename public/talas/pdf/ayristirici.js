window.TALAS = window.TALAS || {};
window.TALAS.pdf = window.TALAS.pdf || {};

// Baglam duyarli metin / olcu / donanim / parca ayristiricisi ve gorsel iliski katmani.
// PDF metnini daima guvenilmez veri olarak isler, asla komut olarak yurutmez.
window.TALAS.pdf.ayristirici = (function(){

 function parseNumber(str){
  const cleaned = String(str || '').trim().replace(/\s+/g, '').replace(',', '.');
  return /^\d+(\.\d+)?$/.test(cleaned) ? Number(cleaned) : NaN;
 }

 function toMm(value, unit){
  const u = String(unit || 'mm').toLowerCase().trim();
  if(u === 'cm') return { value: Number((value * 10).toFixed(2)), originalUnit: 'cm' };
  if(u === 'm') return { value: Number((value * 1000).toFixed(2)), originalUnit: 'm' };
  if(u === 'in' || u === 'inç' || u === 'inc' || u === '"') return { value: Number((value * 25.4).toFixed(2)), originalUnit: 'inç' };
  return { value: Number(value.toFixed(2)), originalUnit: 'mm' };
 }

 // 8x, Ø8, M8, 8x40 ve 100123 gibi ifadeleri baglama gore ayirir; donanim adedi ile capi karistirmaz
 function tokenizeLine(rawText){
  const text = String(rawText || '').trim();
  const tokens = {
   raw: text,
   counts: [],     // orn: 12x, 2 adet
   diameters: [],  // orn: Ø8, M6
   fastenerSpecs: [], // orn: Ø8x40, M6x35, 8x40
   partCodes: [],  // orn: 100123, YP-01, RF-01
   dimensions: [], // orn: 800 mm, 80 cm, 1,5 in
   stepNo: null,
   directions: [],
   safety: false
  };
  if(!text) return tokens;

  // 1) Adim numarasi
  const stepM = text.match(/\b(?:Adım|ADIM|Step)\s*(\d{1,2})\b/i);
  if(stepM) tokens.stepNo = Number(stepM[1]);

  // 2) Guvenlik / devrilme / duvar sabitleme
  if(/(?:devrilme|duvar\s*sabitleme|sabitleme\s*braketi|güvenlik|emniyet|koruyucu|sabitle)/i.test(text)){
   tokens.safety = true;
  }

  // 3) Yon ifadeleri / oklar
  const dirMatches = text.match(/(?:→|←|↑|↓|↔|üstten|alttan|soldan|sağdan|arada|yanların arasında|geçmeli|duvara)/gi);
  if(dirMatches) tokens.directions.push(...dirMatches);

  // 4) Baglanti elemani cap x boy (Ø8×40, M6×35, 8×40 kavela/vida) — once bunu yakala ki adetle karismasin!
  let masked = text;
  const specRe = /(?:(Ø|M)\s*(\d+(?:[.,]\d+)?)\s*[×xX]\s*(\d+(?:[.,]\d+)?))|(?:\b(\d+(?:[.,]\d+)?)\s*[×xX]\s*(\d+(?:[.,]\d+)?)\s*(?:mm)?\s*(?:kavela|vida|civata|cıvata|pim)\b)/gi;
  let m;
  while((m = specRe.exec(text)) !== null){
   if(m[1]){
    const d = parseNumber(m[2]), len = parseNumber(m[3]);
    tokens.fastenerSpecs.push({ raw: m[0], prefix: m[1].toUpperCase(), diameter: d, length: len });
    tokens.diameters.push({ raw: m[1].toUpperCase() + m[2], prefix: m[1].toUpperCase(), value: d });
   }else{
    const d = parseNumber(m[4]), len = parseNumber(m[5]);
    tokens.fastenerSpecs.push({ raw: m[0], prefix: 'Ø', diameter: d, length: len });
    tokens.diameters.push({ raw: 'Ø' + m[4], prefix: 'Ø', value: d });
   }
   masked = masked.replace(m[0], ' ');
  }

  // 5) Tekil caplar (Ø8, M8)
  const diaRe = /(Ø|M)\s*(\d+(?:[.,]\d+)?)\b/gi;
  while((m = diaRe.exec(masked)) !== null){
   tokens.diameters.push({ raw: m[0], prefix: m[1].toUpperCase(), value: parseNumber(m[2]) });
   masked = masked.replace(m[0], ' ');
  }

  // 6) Parca / donanim kodlari (ortak P01/A01/K01/D01/G01, eski YP-01 veya 6 haneli 100123)
  const codeRe = /\b([PAKDG]\d{2}|[A-ZÇĞİÖŞÜ]{2,4}-\d{2,4}|\d{6})\b/g;
  while((m = codeRe.exec(masked)) !== null){
   tokens.partCodes.push(m[1]);
   masked = masked.replace(m[0], ' ');
  }

  // 7) Olculer (mm, cm, inç, ") — virgullu olculer destekli
  const dimRe = /(\d+(?:[.,]\d+)?)\s*(mm|cm|inç|inc|in|")(?![a-zçğıöşü])/gi;
  while((m = dimRe.exec(masked)) !== null){
   const rawVal = parseNumber(m[1]);
   if(Number.isFinite(rawVal)){
    const conv = toMm(rawVal, m[2]);
    tokens.dimensions.push({ raw: m[0], rawValue: rawVal, unit: conv.originalUnit, mm: conv.value });
   }
   masked = masked.replace(m[0], ' ');
  }

  // 8) Adetler (8×, 12x, 2 adet) — cap x boy temizlendikten sonra cikarilir!
  const cntRe = /\b(\d{1,3})\s*(?:[×xX](?!\s*\d)|adet\b)/gi;
  while((m = cntRe.exec(masked)) !== null){
   tokens.counts.push({ raw: m[0], value: Number(m[1]) });
  }

  return tokens;
 }

 // Karma sayfalarda metin katmani ile OCR tekrarlarini bolge (IoU) ve metin benzerligine gore birlestirir
 function mergeHybridBlocks(textBlocks, ocrBlocks){
  const merged = (textBlocks || []).map(b => Object.assign({ layer: 'metin', confidence: 1 }, b));
  for(const ob of (ocrBlocks || [])){
   const normO = String(ob.text || '').toLowerCase().replace(/\s+/g, ' ').trim();
   if(!normO) continue;
   const dup = merged.find(tb => {
    const normT = String(tb.text || '').toLowerCase().replace(/\s+/g, ' ').trim();
    if(normT === normO) return true;
    if(tb.bbox && ob.bbox){
     const [ax, ay, aw, ah] = tb.bbox;
     const [bx, by, bw, bh] = ob.bbox;
     const ix = Math.max(0, Math.min(ax + aw, bx + bw) - Math.max(ax, bx));
     const iy = Math.max(0, Math.min(ay + ah, by + bh) - Math.max(ay, by));
     const inter = ix * iy;
     const union = aw * ah + bw * bh - inter;
     if(union > 0 && inter / union > 0.45 && (normT.includes(normO) || normO.includes(normT))) return true;
    }
    return false;
   });
   if(!dup) merged.push(Object.assign({ layer: 'ocr' }, ob));
  }
  return merged;
 }

 // Belge sayfalarindan yapilandirilmis bulgulari, tekrarsiz parcalari, celiskileri ve adimlari cikarir
 function analyzeDocument(doc){
  const findings = [];
  const partsMap = new Map();
  const hardwareMap = new Map();
  const dimCandidates = {}; // key -> [{ value, page, bbox, raw, ocrConfidence, unit }]
  const steps = [];
  const safetyItems = [];
  const visualRelations = [];
  const unreadableRegions = [];

  function addDimCandidate(key, label, value, unit, page, bbox, raw, conf){
   if(!dimCandidates[key]) dimCandidates[key] = [];
   // Ayni sayfada ayni deger zaten varsa tekrar ekleme
   const exists = dimCandidates[key].find(c => c.page === page && Math.abs(c.value - value) < 1e-4 && c.raw === raw);
   if(!exists){
    dimCandidates[key].push({ key, label, value, unit, page, bbox, raw, ocrConfidence: conf });
   }
  }

  for(const page of (doc.pages || [])){
   const pNo = page.pageNumber;
   if(Array.isArray(page.unreadableRegions)){
    page.unreadableRegions.forEach(r => unreadableRegions.push(Object.assign({ page: pNo }, r)));
   }
   if(Array.isArray(page.visualElements)){
    page.visualElements.forEach(ve => {
     visualRelations.push(Object.assign({ page: pNo }, ve));
    });
   }

   const blocks = mergeHybridBlocks(page.textBlocks, page.ocrBlocks);
   for(let bi = 0; bi < blocks.length; bi++){
    const blk = blocks[bi];
    const tok = tokenizeLine(blk.text);
    const findingId = 'b-' + pNo + '-' + bi;
    const isStepPage = !!tok.stepNo || /adım/i.test(page.title || '') || page.kind === 'adim';

    findings.push({
     id: findingId,
     page: pNo,
     bbox: blk.bbox || [0.05, 0.05, 0.5, 0.06],
     text: blk.text,
     layer: blk.layer || 'metin',
     ocrConfidence: typeof blk.confidence === 'number' ? blk.confidence : 1,
     tokens: tok
    });

    const low = blk.text.toLowerCase();

    // Guvenlik adimlari
    if(tok.safety){
     safetyItems.push({
      id: 'guv-' + pNo + '-' + bi,
      page: pNo,
      bbox: blk.bbox || [0.05, 0.75, 0.85, 0.14],
      text: blk.text
     });
    }

    // Adimlar
    if(tok.stepNo){
     steps.push({
      stepNo: tok.stepNo,
      page: pNo,
      bbox: blk.bbox || [0.05, 0.05, 0.9, 0.12],
      text: blk.text,
      safety: tok.safety,
      codes: tok.partCodes.slice()
     });
    }

    // Olcu baglamlari (dis en, yukseklik, derinlik, panel kalinligi, toplam bosluk)
    if(tok.dimensions.length){
     const firstDim = tok.dimensions[0];
     if(/(?:dış\s*en|genişlik|toplam\s*en)/i.test(low)){
      addDimCandidate('dis_en', 'Dış en', firstDim.mm, firstDim.unit, pNo, blk.bbox, blk.text, blk.confidence);
     }
     if(/(?:yükseklik|dış\s*boy|toplam\s*boy)/i.test(low)){
      addDimCandidate('dis_boy', 'Dış yükseklik', firstDim.mm, firstDim.unit, pNo, blk.bbox, blk.text, blk.confidence);
     }
     if(/(?:derinlik)/i.test(low)){
      addDimCandidate('derinlik', 'Derinlik', firstDim.mm, firstDim.unit, pNo, blk.bbox, blk.text, blk.confidence);
     }
     if(/(?:kalınlık|panel\s*kalınlığı|yan\s*panel.*?\d+\s*mm)/i.test(low)){
      addDimCandidate('panel_kalinlik', 'Panel kalınlığı', firstDim.mm, firstDim.unit, pNo, blk.bbox, blk.text, blk.confidence);
     }
     if(/(?:toplam\s*boşluk|boşluk|tolerans)/i.test(low)){
      addDimCandidate('toplam_bosluk', 'Toplam boşluk', firstDim.mm, firstDim.unit, pNo, blk.bbox, blk.text, blk.confidence);
     }
     if(/(?:kanal\s*derinliği|geçme\s*derinliği)/i.test(low)){
      addDimCandidate('kanal_derinligi', 'Kanal derinliği', firstDim.mm, firstDim.unit, pNo, blk.bbox, blk.text, blk.confidence);
     }
    }

    // Parca tespiti — ortak kodlama (P01, P02...) ile 6 haneli donanim referans kodlari (100123) ayri islenir.
    // Ayni parca sonraki sayfalarda tekrar gorununce YENI STOK SAYILMAZ, kanit eklenir!
    const panelCode = tok.partCodes.find(c => /^([PAK]\d{2}|[A-ZÇĞİÖŞÜ]{2,4}-\d{2,4})$/.test(c)) || null;
    const hwCodeFromTok = tok.partCodes.find(c => /^([DG]\d{2}|\d{5,6})$/.test(c)) || null;
    const cnt = tok.counts.length ? tok.counts[0].value : null;

    if(panelCode || (/(?:yan\s*panel|raf\s*tablası)/i.test(low))){
     const isYan = /yan\s*panel/i.test(low) || (panelCode && /^(P01|YP)/i.test(panelCode));
     const partKey = isYan ? 'P01' : 'P02';
     const role = isYan ? 'yan_panel' : 'raf';
     const defaultName = isYan ? 'Yan panel' : 'Raf tablası';
     const existing = partsMap.get(partKey);
     const ev = { page: pNo, bbox: blk.bbox || [0.05, 0.1, 0.4, 0.08], raw: blk.text, isStepRef: isStepPage };
     if(!existing){
      partsMap.set(partKey, {
       kod: partKey,
       ad: defaultName,
       rol: role,
       bomAdet: !isStepPage && cnt ? cnt : null,
       kullanilanAdet: isStepPage && cnt ? cnt : 0,
       evidences: [ev],
       yerlesimIpucu: /geçmeli|kanal/i.test(low) ? 'gecmeli' : (/arada|yanların\s*arasında/i.test(low) ? 'arada' : null)
      });
     }else{
      existing.evidences.push(ev);
      if(!isStepPage && cnt && existing.bomAdet === null) existing.bomAdet = cnt;
      if(isStepPage && cnt) existing.kullanilanAdet += cnt;
      if(!existing.yerlesimIpucu){
       if(/geçmeli|kanal/i.test(low)) existing.yerlesimIpucu = 'gecmeli';
       else if(/arada|yanların\s*arasında/i.test(low)) existing.yerlesimIpucu = 'arada';
      }
     }
    }

    // Donanim tespiti (kavela, vida, duvar sabitleme braketi) — yalnizca donanim kodu veya belirgin baglanti ozelligi ile
    if(/(?:kavela|vida|braket|sabitleme)/i.test(low) && (tok.fastenerSpecs.length || hwCodeFromTok || (!panelCode && cnt))){
     const kind = /kavela/i.test(low) ? 'Kavela' : (/vida/i.test(low) ? 'Vida' : 'Duvar sabitleme braketi');
     const hwCode = hwCodeFromTok || (kind === 'Kavela' ? 'D01' : (kind === 'Vida' ? 'D02' : 'G01'));
     const spec = tok.fastenerSpecs[0] || null;
     // Ayni satirda hem panel hem donanim adedi varsa donanim adedini son adet tokeninden al
     const hwCnt = tok.counts.length > 1 ? tok.counts[tok.counts.length - 1].value : (!panelCode ? cnt : null);
     const existingHw = hardwareMap.get(hwCode);
     const ev = { page: pNo, bbox: blk.bbox || [0.05, 0.2, 0.4, 0.08], raw: blk.text, isStepRef: isStepPage };
     if(!existingHw){
      hardwareMap.set(hwCode, {
       kod: hwCode,
       ad: kind,
       bomAdet: !isStepPage && hwCnt ? hwCnt : null,
       kullanilanAdet: isStepPage && hwCnt ? hwCnt : 0,
       cap: spec ? spec.prefix + spec.diameter : (tok.diameters[0] ? tok.diameters[0].raw : null),
       boy: spec ? spec.length : null,
       evidences: [ev],
       bomConflicts: []
      });
     }else{
      existingHw.evidences.push(ev);
      if(!isStepPage && hwCnt){
       if(existingHw.bomAdet !== null && existingHw.bomAdet !== hwCnt){
        existingHw.bomConflicts.push({ page: pNo, adet: hwCnt, raw: blk.text });
       }else if(existingHw.bomAdet === null){
        existingHw.bomAdet = hwCnt;
       }
      }
      if(isStepPage && hwCnt) existingHw.kullanilanAdet += hwCnt;
     }
    }
   }
  }

  // Celiski (Onay Kuyrugu) olustur: ayni olcude farkli degerler veya donanim adet celiskisi
  const conflicts = [];
  Object.keys(dimCandidates).forEach(key => {
   const arr = dimCandidates[key];
   const uniqueVals = [];
   arr.forEach(c => {
    if(!uniqueVals.some(u => Math.abs(u.value - c.value) < 0.05)) uniqueVals.push(c);
   });
   if(uniqueVals.length > 1){
    conflicts.push({
     id: 'cel-' + key,
     type: 'olcu',
     field: key,
     label: uniqueVals[0].label,
     options: uniqueVals.map(u => ({
      value: u.value,
      page: u.page,
      raw: u.raw,
      unit: u.unit
     })),
     resolved: false,
     chosenValue: null
    });
   }
  });

  hardwareMap.forEach(hw => {
   if(hw.bomConflicts.length){
    conflicts.push({
     id: 'cel-hw-' + hw.kod,
     type: 'donanim_adet',
     field: hw.kod,
     label: hw.ad + ' (' + hw.kod + ') adedi',
     options: [
      { value: hw.bomAdet, page: hw.evidences[0].page, raw: hw.evidences[0].raw },
      ...hw.bomConflicts.map(c => ({ value: c.adet, page: c.page, raw: c.raw }))
     ],
     resolved: false,
     chosenValue: null
    });
   }
  });

  // Parca listesi ile kullanilan adet karsilastirmasi
  const bomChecks = [];
  partsMap.forEach(p => {
   const finalCount = p.bomAdet !== null ? p.bomAdet : (p.kullanilanAdet || null);
   p.adet = finalCount;
   if(p.bomAdet !== null && p.kullanilanAdet > 0 && p.bomAdet !== p.kullanilanAdet){
    bomChecks.push({
     kod: p.kod,
     ad: p.ad,
     bom: p.bomAdet,
     kullanilan: p.kullanilanAdet,
     note: 'Basılı listede ' + p.bomAdet + ', adımlarda ' + p.kullanilanAdet + ' görünüyor (tekrarlanan çizimler yeni stok sayılmadı).'
    });
   }
  });

  steps.sort((a, b) => a.stepNo - b.stepNo);

  return {
   findings,
   parts: Array.from(partsMap.values()),
   hardware: Array.from(hardwareMap.values()),
   dimCandidates,
   conflicts,
   bomChecks,
   steps,
   safetyItems,
   visualRelations,
   unreadableRegions
  };
 }

 return {
  parseNumber,
  toMm,
  tokenizeLine,
  mergeHybridBlocks,
  analyzeDocument
 };
})();
