window.TALAS = window.TALAS || {};

window.TALAS.foy = (function(){
 function render(track, levelIdx, summary){
  const row = track.rows[levelIdx];
  const task = track.task(row);
  let tableRows = '';
  let notes = '';

  if(track.id === 'raf'){
   const [_, s, l, k, n] = row;
   const rem = s - n * (l + k);
   tableRows =
    '<tr><td>Başlangıç stoğu</td><td>'+s+'</td><td>220</td><td>20</td><td>1</td></tr>'+
    '<tr><td>Duvar rafı (net)</td><td>'+l+'</td><td>220</td><td>20</td><td>'+n+'</td></tr>'+
    '<tr><td>Toplam kesim izi ('+k+' mm × '+n+')</td><td>'+(n*k)+'</td><td>—</td><td>—</td><td>'+n+' kesim</td></tr>'+
    '<tr><td>Kalan artık stok</td><td>'+rem+'</td><td>220</td><td>20</td><td>1</td></tr>';
   notes = '<p>Sol baş 0 referansı olarak alınır. Testere izi her kesimde fire (sağ) tarafında bırakılır. Doğrulama denklemi: Başlangıç ('+s+' mm) = Net ('+(n*l)+' mm) + İz ('+(n*k)+' mm) + Artık ('+rem+' mm).</p>';
  }else if(track.id === 'kutu'){
   const [_, t, l, a, p, n] = row;
   const d2 = l - a + p;
   tableRows =
    '<tr><td>Uç yüz delikleri (1. giriş)</td><td>Derinlik '+a+'</td><td>Merkez '+(t/2)+'</td><td>Ø8</td><td>'+n+'</td></tr>'+
    '<tr><td>Karşı yüz delikleri (stoperli)</td><td>Derinlik '+d2+'</td><td>Merkez '+(t/2)+'</td><td>Ø8</td><td>'+n+'</td></tr>'+
    '<tr><td>Yivli kavela</td><td>'+l+'</td><td>Ø8</td><td>—</td><td>'+n+'</td></tr>';
   notes = '<p>Her kavela çiftinde iki yüz aynı referans kenardan ölçülür. Stoper payı (+'+p+' mm) yalnız ikinci deliğe eklenir. Kuru provada omuzlar tam kapanmalı, boşluk deliğin dibinde kalmalıdır.</p>';
  }else if(track.id === 'cerceve'){
   const [_, w, h, t] = row;
   const diag = Math.hypot(w, h).toFixed(1);
   tableRows =
    '<tr><td>Üst / Alt çerçeve çıtası (45° gönye)</td><td>'+w+'</td><td>'+t+'</td><td>20</td><td>2</td></tr>'+
    '<tr><td>Sol / Sağ çerçeve çıtası (45° gönye)</td><td>'+h+'</td><td>'+t+'</td><td>20</td><td>2</td></tr>'+
    '<tr><td>İç açıklık</td><td>'+(w-2*t)+'</td><td>'+(h-2*t)+'</td><td>—</td><td>1</td></tr>';
   notes = '<p>Hedef dış çaprazlar AC = BD = '+diag+' mm. Eşit çaprazlar tek başına yeterli değildir; dört köşe 90° gönye ile ve çerçeve düz yüzeyde burkulma (0 mm) açısından ayrıca kontrol edilir.</p>';
  }else if(track.id === 'cekmece'){
   const [_, w, r, t, n] = row;
   const boxW = w - 2 * r;
   const frontW = boxW - 2 * t;
   tableRows =
    '<tr><td>Gövde iç açıklığı</td><td>'+w+'</td><td>—</td><td>—</td><td>1</td></tr>'+
    '<tr><td>Örnek ray payı (sağ + sol)</td><td>'+r+' + '+r+'</td><td>—</td><td>—</td><td>'+(n*2)+' ray</td></tr>'+
    '<tr><td>Çekmece kutu dış eni</td><td>'+boxW+'</td><td>—</td><td>—</td><td>'+n+'</td></tr>'+
    '<tr><td>Araya giren ön / arka parça</td><td>'+frontW+'</td><td>120</td><td>'+t+'</td><td>'+(n*2)+'</td></tr>';
   notes = '<p>Bu değerler örnek donanım içindir. Gerçek üretimde seçilen rayın üretici teknik çizimindeki boşluk ve montaj ölçülerine uyulmalıdır. Sağ/sol paralellik ve tam açılma–kapanma hareketi kontrol edilir.</p>';
  }else{
   const [_, w, d, h, t, b, e] = row;
   const leg = h - t, lr = w - 2 * (e + b), sr = d - 2 * (e + b);
   const diag = Math.hypot(w - 2 * e, d - 2 * e).toFixed(1);
   tableRows =
    '<tr><td>Tabla</td><td>'+w+'</td><td>'+d+'</td><td>'+t+'</td><td>1</td></tr>'+
    '<tr><td>Kare ayak</td><td>'+leg+'</td><td>'+b+'</td><td>'+b+'</td><td>4</td></tr>'+
    '<tr><td>Uzun kayıt (ön/arka)</td><td>'+lr+'</td><td>90</td><td>18</td><td>2</td></tr>'+
    '<tr><td>Kısa kayıt (sol/sağ)</td><td>'+sr+'</td><td>90</td><td>18</td><td>2</td></tr>';
   notes = '<p>Tabla taşması dört kenarda '+e+' mm. Kavela merkezi ayakta '+(b/2)+' mm, kayıt uç yüzünde 9 mm. Hedef alt çerçeve çaprazı '+diag+' mm. Masif tabla için mevsimsel harekete izin veren sekiz biçimli bağlantı kullanılmalıdır.</p>';
  }

  const extra = summary ? '<p><strong>Uygulama özeti:</strong> '+summary+'</p>' : '';

  return '<h1>TALAŞ · İş Föyü / '+track.name+' — '+row[0]+'</h1>'+
   '<p><strong>Kademe:</strong> '+levels[levelIdx]+' · <strong>Beceri:</strong> '+track.skill+' · <strong>Ölçü birimi:</strong> mm</p>'+
   '<p>'+task[1]+'</p>'+
   '<table><tr><th>Parça / Kalem</th><th>Boy (mm)</th><th>En (mm)</th><th>Kalınlık (mm)</th><th>Adet</th></tr>'+tableRows+'</table>'+
   '<h3>Referans ve Doğrulama Kuralları</h3>'+notes+extra+
   '<p><strong>Uyarı:</strong> Bu föy eğitim amaçlıdır. Taşıma kapasitesi, gerçek malzeme nemi, makine ayarı ve donanım dayanımı test edilmemiştir. Gerçek imalattan önce planı ve fiziksel prototipi deneyimli bir usta ile doğrula.</p>'+window.Kesim3B.lesson(track,row);
 }

 return { render };
})();
