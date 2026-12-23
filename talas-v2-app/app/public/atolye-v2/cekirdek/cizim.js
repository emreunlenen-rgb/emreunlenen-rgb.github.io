window.TALAS = window.TALAS || {};

window.TALAS.cizim = (function(){
 function svg(body, label){
  return '<svg class="tech-svg" role="img" aria-label="'+(label||'Teknik çizim')+'" viewBox="0 0 220 175" stroke="currentColor" fill="none" stroke-linejoin="round" stroke-width="2.2">'+body+'</svg>';
 }

 function icon(track){
  return '<svg class="icon-svg" aria-hidden="true" viewBox="0 0 200 170" stroke="currentColor" fill="none" stroke-linejoin="round" stroke-width="2.5"><path d="'+track.path+'"/></svg>';
 }

 function badge(text, x, y, fill){
  const f = fill || '#193830';
  return '<g stroke="none"><rect x="'+(x-28)+'" y="'+(y-11)+'" width="56" height="16" rx="3" fill="'+f+'"/><text x="'+x+'" y="'+y+'" text-anchor="middle" fill="#fffdf5" font-size="9.5" font-family="monospace" font-weight="700">'+text+'</text></g>';
 }

 function txt(text, x, y, anchor, color, size){
  return '<text x="'+x+'" y="'+y+'" stroke="none" fill="'+(color||'#193830')+'" text-anchor="'+(anchor||'middle')+'" font-size="'+(size||10.5)+'" font-family="monospace" font-weight="700">'+text+'</text>';
 }

 function dimLine(x1, y1, x2, y2, label, ly){
  const mx = (x1 + x2) / 2;
  return '<path d="M'+x1+' '+y1+'H'+x2+' M'+x1+' '+(y1-5)+'v10 M'+x2+' '+(y2-5)+'v10" stroke="#32735e" stroke-width="1.6"/>'+txt(label, mx, ly || (y1-7), 'middle', '#193830', 10);
 }

 // Modeller arasi tutarli simge dili: Referans=0 (yesil ucgen), Iz/Kerf (kiremit tarama), Kontrol (altin)
 function manualPanels(track, row){
  const id = track.id;
  if(id === 'raf'){
   const [_, s, l, k, n] = row;
   const rem = s - n * (l + k);
   const p1 = svg(
    '<path d="'+track.path+'" transform="translate(8,4)"/>'+
    badge('STOK '+s, 165, 22, '#193830')+
    txt(n+' × '+l+' mm', 110, 162, 'middle', '#32735e', 11),
    'Duvar rafı genel görünümü'
   );
   const p2 = svg(
    '<rect x="18" y="64" width="184" height="48" fill="#f5e6c4" stroke="#193830"/>'+
    '<rect x="122" y="64" width="12" height="48" fill="#c94a27" fill-opacity="0.35" stroke="#c94a27" stroke-dasharray="3 2"/>'+
    '<path d="M122 36v104" stroke="#c94a27" stroke-width="2"/>'+
    '<polygon points="18,122 13,132 23,132" fill="#32735e" stroke="none"/>'+
    txt('0 REF', 26, 145, 'start', '#32735e', 9.5)+
    dimLine(18, 48, 122, 48, 'Net '+l+' mm', 41)+
    txt('İz '+k+' mm →', 162, 52, 'middle', '#9b371b', 10)+
    txt('Fire tarafı', 166, 92, 'middle', '#9b371b', 9.5),
    'Referans ve testere izi konumu'
   );
   const p3 = svg(
    '<rect x="16" y="70" width="98" height="36" fill="#d9eadc" stroke="#193830"/>'+
    '<rect x="114" y="70" width="14" height="36" fill="#f3c5b7" stroke="#c94a27"/>'+
    '<rect x="128" y="70" width="76" height="36" fill="#f5e6c4" stroke="#193830" stroke-dasharray="4 2"/>'+
    txt('Net '+(n*l), 65, 92, 'middle', '#193830', 10)+
    txt('−'+(n*k), 121, 92, 'middle', '#9b371b', 9)+
    txt('Artık '+rem, 166, 92, 'middle', '#193830', 10)+
    dimLine(16, 46, 204, 46, 'Toplam stok = '+s+' mm', 38)+
    txt('Stok = Net + İz + Artık', 110, 142, 'middle', '#32735e', 10.5),
    'Net parça, kesim kaybı ve artık dengesi'
   );
   return [p1, p2, p3];
  }

  if(id === 'kutu'){
   const [_, t, l, a, p, n] = row;
   const d2 = l - a + p;
   const p1 = svg(
    '<path d="'+track.path+'" transform="translate(8,4)"/>'+
    badge(n+' KAVELA', 168, 22, '#193830')+
    txt('Uç en '+t+' mm · Ø8×'+l, 110, 162, 'middle', '#32735e', 10.5),
    'Kalem kutusu kavela bağlantısı'
   );
   const p2 = svg(
    '<rect x="36" y="34" width="148" height="96" fill="#f5e6c4" stroke="#193830"/>'+
    '<path d="M110 20v124 M24 82h172" stroke="#32735e" stroke-dasharray="4 3" stroke-width="1.6"/>'+
    '<circle cx="110" cy="82" r="11" fill="#fffdf5" stroke="#c94a27" stroke-width="2.4"/>'+
    dimLine(36, 148, 110, 148, 'Merkez '+(t/2)+' mm', 165)+
    txt('Uç en = '+t+' mm', 110, 26, 'middle', '#193830', 10),
    'Uç yüz orta ekseni'
   );
   const p3 = svg(
    '<rect x="16" y="42" width="76" height="86" fill="#f5e6c4" stroke="#193830"/>'+
    '<rect x="128" y="42" width="76" height="86" fill="#e9dfc7" stroke="#193830"/>'+
    '<rect x="46" y="74" width="128" height="22" fill="#c9884a" stroke="#193830"/>'+
    '<rect x="174" y="74" width="10" height="22" fill="#c94a27" fill-opacity="0.35" stroke="#c94a27"/>'+
    txt('1. giriş '+a, 54, 62, 'middle', '#193830', 9.5)+
    txt('2. derinlik '+d2, 162, 62, 'middle', '#9b371b', 9.5)+
    txt('Kavela '+l+' mm (+'+p+' pay)', 110, 152, 'middle', '#32735e', 10),
    'Kavela kesit ve stoper derinliği'
   );
   return [p1, p2, p3];
  }

  if(id === 'cerceve'){
   const [_, w, h, t, a, b] = row;
   const p1 = svg(
    '<path d="'+track.path+'" transform="translate(8,4)"/>'+
    badge(w+'×'+h, 168, 22, '#193830')+
    txt('Çıta eni '+t+' mm · 45° gönye', 110, 162, 'middle', '#32735e', 10.5),
    'Resim çerçevesi dış ölçüleri'
   );
   const p2 = svg(
    '<rect x="24" y="30" width="172" height="114" fill="#f5e6c4" stroke="#193830"/>'+
    '<rect x="48" y="54" width="124" height="66" fill="#fffdf5" stroke="#193830"/>'+
    '<path d="M24 30l24 24 M196 30l-24 24 M24 144l24-24 M196 144l-24-24" stroke="#c94a27" stroke-width="1.8"/>'+
    dimLine(48, 88, 172, 88, 'İç '+(w-2*t)+' mm', 80)+
    txt('Çıta '+t, 36, 90, 'middle', '#9b371b', 9)+
    txt('İç boy '+(h-2*t)+' mm', 110, 114, 'middle', '#32735e', 9.5),
    'İç açıklık ve 45 derece gönye köşeleri'
   );
   const p3 = svg(
    '<rect x="28" y="28" width="164" height="110" fill="#f5e6c4" stroke="#193830"/>'+
    '<path d="M28 28L192 138" stroke="#32735e" stroke-width="2.2"/>'+
    '<path d="M192 28L28 138" stroke="#c94a27" stroke-width="2.2" stroke-dasharray="5 3"/>'+
    txt('AC '+a, 66, 62, 'middle', '#32735e', 10)+
    txt('BD '+b, 154, 62, 'middle', '#9b371b', 10)+
    txt('Çapraz + 90° köşe + düzlem', 110, 158, 'middle', '#193830', 10),
    'Çapraz ve düzlem kontrolü'
   );
   return [p1, p2, p3];
  }

  if(id === 'cekmece'){
   const [_, w, r, t, n] = row;
   const boxW = w - 2 * r;
   const frontW = boxW - 2 * t;
   const p1 = svg(
    '<path d="'+track.path+'" transform="translate(8,4)"/>'+
    badge(n+' ÇEKMECE', 166, 22, '#193830')+
    txt('İç açıklık '+w+' mm · ray '+r+' mm', 110, 162, 'middle', '#32735e', 10.5),
    'Çekmece modülü genel görünümü'
   );
   const p2 = svg(
    '<path d="M18 36v102h184V36" stroke="#193830" stroke-width="3"/>'+
    '<rect x="18" y="72" width="22" height="24" fill="#c94a27" fill-opacity="0.3" stroke="#c94a27"/>'+
    '<rect x="180" y="72" width="22" height="24" fill="#c94a27" fill-opacity="0.3" stroke="#c94a27"/>'+
    '<rect x="40" y="48" width="140" height="74" fill="#f5e6c4" stroke="#193830"/>'+
    dimLine(18, 26, 202, 26, 'Gövde içi '+w+' mm', 20)+
    txt('Ray '+r, 29, 112, 'middle', '#9b371b', 8.5)+
    txt('Ray '+r, 191, 112, 'middle', '#9b371b', 8.5)+
    txt('Kutu dış '+boxW+' mm', 110, 90, 'middle', '#193830', 10),
    'Sağ ve sol ray boşlukları'
   );
   const p3 = svg(
    '<rect x="28" y="38" width="18" height="92" fill="#e5d5b5" stroke="#193830"/>'+
    '<rect x="174" y="38" width="18" height="92" fill="#e5d5b5" stroke="#193830"/>'+
    '<rect x="46" y="74" width="128" height="26" fill="#d9eadc" stroke="#193830"/>'+
    dimLine(46, 56, 174, 56, 'Ön parça '+frontW+' mm', 49)+
    txt('Yan '+t, 37, 146, 'middle', '#9b371b', 9)+
    txt('Yan '+t, 183, 146, 'middle', '#9b371b', 9)+
    txt('Paralellik + tam hareket', 110, 160, 'middle', '#32735e', 10),
    'Ön parça ve hareket kontrolü'
   );
   return [p1, p2, p3];
  }

  // masa
  const [_, w, d, h, t, b, e] = row;
  const legH = h - t;
  const longR = w - 2 * (e + b);
  const shortR = d - 2 * (e + b);
  const p1 = svg(
   '<path d="'+track.path+'" transform="translate(8,4)"/>'+
   badge(w+'×'+d, 168, 22, '#193830')+
   txt('Yükseklik '+h+' · Ayak '+b+' · Taşma '+e, 110, 162, 'middle', '#32735e', 10),
   'Çalışma masası genel görünümü'
  );
  const p2 = svg(
   '<rect x="18" y="30" width="184" height="16" fill="#e5c896" stroke="#193830"/>'+
   '<rect x="38" y="46" width="20" height="94" fill="#f5e6c4" stroke="#193830"/>'+
   '<rect x="162" y="46" width="20" height="94" fill="#f5e6c4" stroke="#193830"/>'+
   '<rect x="58" y="48" width="104" height="24" fill="#d9eadc" stroke="#193830"/>'+
   txt('Taşma '+e, 28, 62, 'middle', '#9b371b', 8.5)+
   txt('Tabla '+t, 110, 22, 'middle', '#193830', 9.5)+
   dimLine(58, 96, 162, 96, 'Kayıt '+longR+' mm', 90)+
   txt('Ayak '+legH+' mm', 110, 134, 'middle', '#32735e', 10),
   'Tabla taşması, ayak ve kayıt kesiti'
  );
  const p3 = svg(
   '<rect x="16" y="28" width="188" height="106" fill="#fffdf5" stroke="#193830" stroke-dasharray="4 2"/>'+
   '<rect x="32" y="42" width="18" height="18" fill="#c9884a" stroke="#193830"/>'+
   '<rect x="170" y="42" width="18" height="18" fill="#c9884a" stroke="#193830"/>'+
   '<rect x="32" y="102" width="18" height="18" fill="#c9884a" stroke="#193830"/>'+
   '<rect x="170" y="102" width="18" height="18" fill="#c9884a" stroke="#193830"/>'+
   '<path d="M50 51h120 M50 111h120 M41 60v42 M179 60v42" stroke="#32735e" stroke-width="3"/>'+
   txt('Uzun '+longR+' · Kısa '+shortR, 110, 84, 'middle', '#193830', 10)+
   txt('Gönye + hareketli tabla bağlantısı', 110, 155, 'middle', '#9b371b', 9.5),
   'Alttan kayıt çerçevesi ve tabla bağlantısı'
  );
  return [p1, p2, p3];
 }

 function legendHtml(){
  return '<div class="legend" aria-label="Çizim sembol anahtarı">' +
   '<span><i class="sym-ref"></i> 0 Referans</span>' +
   '<span><i class="sym-kerf"></i> Kesim izi / pay</span>' +
   '<span><i class="sym-dim"></i> Net ölçü (mm)</span>' +
   '<span class="scale-note">Çizimler ölçekli değildir.</span>' +
  '</div>';
 }

 return { icon, manualPanels, legendHtml };
})();
