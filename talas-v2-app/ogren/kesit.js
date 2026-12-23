window.TALAS.kesit=function(id){
 const T=window.TALAS
 if(T.araclar.TOOLS[id])return '<div class="tool-card is-active"><div class="tool-stage">'+T.araclar.TOOLS[id].svg()+'</div></div>'
 const wood='#dca368',light='#f4cf97',metal='#a9c5c8',hot='#ffc656',bg='#173b35'
 const r=(x,y,w,h,f=wood)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="'+f+'" rx="2"/>'
 const c=(x,y,a,f=metal)=>'<circle cx="'+x+'" cy="'+y+'" r="'+a+'" fill="'+f+'"/>'
 const p=(d,f=light)=>'<path d="'+d+'" fill="'+f+'"/>'
 const move=(s,x,y=0,turn=0,origin='150px 75px')=>'<g class="mx-move" style="--start:translate('+x+'px,'+y+'px) rotate('+turn+'deg);transform-origin:'+origin+'">'+s+'</g>'
 const lines=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('')
 const screw=(id)=>r(146,49,8,63,metal)+lines(8,i=>p('M142 '+(62+6*i)+'l16 -3 -5 6h-6z',metal))+p('M146 111h8l-4 10Z',metal)+(['sink','confirm'].includes(id)?p('M136 45h28l-10 11h-8z',metal):r(136,40,28,9,metal))+r(147,41,6,5,bg)
 let body='',caption=''
 switch(id){
 case 'pin':case 'loose':case 'biscuit':case 'tenon':case 'tail':case 'groove':case 'mark':{
 let h={pin:14,loose:26,biscuit:12,tenon:34,tail:24,groove:18,mark:10}[id]
 let a=75-h/2,b=75+h/2
 const end=id==='tail'?12:0
 const peg='M150 '+a+'L190 '+(a-end)+'V'+(b+end)+'L150 '+b+'Z'
 body=r(20,40,130,70)+move(r(150,40,88,70,light)+(id==='mark'?'':p(peg,bg)),48)
 if(['tail','tenon','groove'].includes(id))body+=p(peg,wood)
 else body+=id==='mark'?p('M118 65H144L150 75L144 85H118Z',metal):id==='biscuit'?'<ellipse cx="150" cy="75" rx="39" ry="9" fill="#ffd775"/>':r(110,a,80,h,hot)+lines(3,i=>r(123+24*i,a,1,h,'#a06936'))
 caption=id==='mark'?'Pim → karşı yüzde merkez':id==='tail'?'Diş profili · üstten kesit':'Referans yüzleri aynı hizada'
 if(id==='tail')body=r(20,40,130,70)+p(peg,wood)+move(p('M150 40H250V110H150V87L190 99V51L150 63Z',light),0,-42)
 break}
 case 'lap':body=p('M30 42H105V75H190V108H30Z',wood)+move(p('M105 42H268V108H190V75H105Z'),0,-32);caption='Çentikler üst üste oturur';break
 case 'screw':case 'sink':case 'confirm':case 'pocket':case 'bolt':case 'insert':case 'barrel':
 body=r(55,45,190,39,light)+r(55,84,190,48)+r(145,45,10,77,bg)
 if(['sink','confirm'].includes(id))body+=p('M136 45h28l-10 11h-8z',bg)
 if(id==='insert'||id==='bolt')body+=r(137,85,26,40,metal)+r(145,85,10,38,bg)
 if(id==='barrel')body+=c(150,108,20)+r(146,88,8,40,bg)
 if(id==='pocket')body=r(50,45,130,87,light)+r(180,45,83,87)+p('M125 45H156L166 57L150 72Z',bg)+'<g transform="rotate(-63 150 55)">'+move(screw(id),0,-42)+'</g>'
 else body+=move(screw(id),0,-37)
 caption=id==='pocket'?'Cep omzu → karşı parça':'Baş · gövde · diş';break
 case 'cam':body=r(28,20,45,105,light)+r(73,45,198,66)+r(73,67,85,16,bg)+move(r(72,71,76,8,metal)+r(142,65,9,20,hot),-42)+move(c(158,75,28,metal)+p('M130 68H152V82H130Z',bg)+p('M153 75h17m-9 -8v16','none'),0,0,-66,'158px 75px');caption='Mil başı · dönen gövde';break
 case 'angle':body=r(66,20,32,110)+r(98,98,146,32)+move(p('M98 38h12v48h53v12H98Z',metal)+c(104,58,4,bg)+c(140,92,4,bg),35,-20);caption='İki kanat · dik köşe';break
 case 'hinge':body=r(52,36,24,94)+move(r(76,35,142,21,light)+c(104,45,8,metal),0,0,44,'76px 46px')+c(76,46,9,hot);caption='Üstten görünüş · kapak yayı';break
 case 'eight':body=r(42,26,216,96,light)+r(42,26,84,96)+move(c(103,74,21)+c(143,74,21)+r(103,60,40,28,metal)+c(103,74,6,bg)+c(143,74,6,bg),0,0,-32,'103px 74px');caption='Dönme payı · üstten görünüş';break
 case 'rail':case 'railjig':body=r(22,28,174,93)+r(29,67,158,24,metal)+move(r(32,72,150,14,hot)+c(48,79,4)+c(166,79,4),id==='rail'?94:0,id==='rail'?0:-42)+(id==='railjig'?p('M28 91H198V121H172V103H28Z',light):'');caption=id==='rail'?'Sabit profil ve hareketli kızak':'Alt dayama · ortak yükseklik';break
 case 'shelf':body=r(45,24,30,100)+r(225,24,30,100)+r(64,95,27,10,metal)+r(209,95,27,10,metal)+move(r(76,76,148,19,light),0,-42);caption='Pimler aynı sırada';break
 case 'slot':body=r(20,86,260,42)+move(r(89,28,122,39,metal)+c(150,54,39,hot)+c(150,54,8),0,-26);caption='Yüzeyde yay biçimli yuva';break
 case 'clamp':body=r(77,49,72,53)+r(149,49,72,53,light)+r(32,110,236,8,metal)+r(63,36,14,90,hot)+move(r(221,36,14,90,hot),40);caption='Çene · parça · çene';break
 case 'ryoba':body=r(83,89,129,38)+move(p('M38 64l159-37 8 41L50 91Z',metal)+p('M202 53l69-16 4 14-70 16Z',wood)+lines(16,i=>p('M'+(55+i*9)+' '+(90-i*1.36)+'l6 -1 -3 5Z',metal)), -25, -3);caption='Kesici dişler · çekiş';break
 case 'dust':body=r(20,37,66,78)+r(197,20,68,117,metal)+r(86,60,111,30,bg)+move(lines(4,i=>c(175-20*i,75,4,hot)), -57);caption='Toplama ağzı → hortum → hazne';break
 default:{
 const wide=id==='cup'?21:id==='hands'?14:6
 body=r(32,78,236,54)+r(150-wide,78,wide*2,31,bg)
 if(id==='hands')body+=r(32,100,120,8,bg)+move(r(33,101,113,6,hot),-26)
 if(id==='rows'||id==='handle')body+=lines(id==='rows'?5:2,i=>c((id==='rows'?66:94)+i*42,107,5,bg))
 if(id!=='cone')body+=r(52,56,196,22,hot)+r(146-wide,49,8+wide*2,29,metal)
 let bit=r(150-wide,18,wide*2,90,metal)+p('M'+(150-wide)+' 108h'+(wide*2)+'l-'+wide+' 6Z',metal)
 if(id==='cone')bit+=p('M128 60h44l-22 26Z',metal)
 if(id==='stop')bit+=r(130,38,40,11,hot)
 if(id==='pocketjig')body='<g transform="rotate(-35 150 80)">'+body+move(bit,0,-42)+'</g>'
 else body+=move(bit,0,-40)
 caption=id==='hands'?'Gövde ve mil eksenleri kesişir':id==='stop'?'Stoper burçta durur':'Kılavuz · uç · iş parçası'
 }}
 return '<svg viewBox="0 0 300 160" role="img" aria-label="'+caption+'"><g stroke="#253e3a" stroke-width="1.4" stroke-linejoin="round">'+body+'</g><text x="150" y="151" text-anchor="middle" fill="#fbebcd" font-size="10">'+caption+'</text></svg>'
}
