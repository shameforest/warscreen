/* Zeichnet alle Bilder zum Teilen. Eine Zeichnung für Vorschau, Bilddatei und Video.
   Aufbau jedes Bildes: oben Karte oder Foto, darunter die belegten Angaben mit Quelle und Stand.
   Ein eigener Kommentar steht immer außerhalb dieses Feldes und ist als solcher beschriftet. */
const ADRESSE=(location.host+location.pathname.replace(/index\.html$/,'')).replace(/\/$/,''); /* immer die Adresse, unter der die Seite gerade läuft */
const FARBE={grund:'#0c1626',flaeche:'#18263b',land:'#22364f',grenze:'#0c1626',tinte:'#ffffff',leise:'#b3c0d1',gelb:'#ffd21f',rot:'#ff7565',blau:'#85baff',schwarz:'#141414'};
/* oben, unten, rechts: Bereiche, die die App mit eigenen Knöpfen überdeckt */
const FORMATE={
 story:{w:1080,h:1920,oben:250,unten:340,rechts:0},
 video:{w:1080,h:1920,oben:150,unten:390,rechts:110},
 sprech:{w:1080,h:1920,oben:150,unten:900,rechts:110},
 post:{w:1080,h:1350,oben:0,unten:0,rechts:0},
 link:{w:1200,h:630,oben:0,unten:0,rechts:0}};
const Karten={daten:null,logo:null,fotos:new Map()};
{
const datum=s=>{const[j,m,t]=s.split('-');return t?`${+t}.${+m}.${j}`:s};
const bitmap=async u=>createImageBitmap(await(await fetch(u)).blob());
Karten.laden=async()=>{
 const[k]=await Promise.all([fetch('daten/karte.json').then(r=>r.json()),...['400','600','700','800'].map(w=>document.fonts.load(`${w} 40px Overpass`,'Äß')),
  new Promise(r=>{const i=new Image;i.onload=()=>{Karten.logo=i;r()};i.onerror=r;i.src='logo.png'})]);
 Karten.k={land:new Path2D(k.land),grenzen:new Path2D(k.grenzen),strittig:new Path2D(k.strittig)}};
Karten.fotosFuer=async F=>{await Promise.all(F.filter(f=>f&&!Karten.fotos.has(f.d)).map(async f=>{try{Karten.fotos.set(f.d,await bitmap('fotos/'+f.d))}catch{}}))};

/* ---- Inhalte ---- */
const kampf=o=>!/kein kampf/i.test(o.wer);
Karten.seiten=o=>{const[a,...r]=o.wer.split(';;');return{teile:a.split(' VS '),rest:r.join('. ')}};
const quelle=q=>q.length?'Quelle: '+q.slice(0,3).join(', ')+(q.length>3?' und weitere':''):'Quellen: '+ADRESSE;
/* die Stationen eines Bilderbogens: erste und letzte immer, dazwischen bevorzugt solche mit Foto */
const waehle=(o,n)=>{const S=o.st.map((s,i)=>i),W=[0,S.length-1,...S.slice(1,-1).sort((a,b)=>!o.st[a].f-!o.st[b].f||b-a)];return[...new Set(W)].slice(0,n).sort((a,b)=>a-b).map(i=>({...o.st[i]}))};
Karten.motive=[
 {k:'alles',name:'Alles in einem',satz:'Der Konflikt in wenigen Bildern'},
 {k:'frage',name:'Wo ist das?',satz:'Karte ohne Namen, dann die Auflösung'},
 {k:'wer',name:'Wer gegen wen?',satz:'Die Seiten und der Grund'},
 {k:'zeit',name:'Wie kam es dazu?',satz:'Der Zeitstrahl als Bilderfolge'},
 {k:'tote',name:'Belegte Tote',satz:'Mit Quelle, Zeitraum und Zählweise'},
 {k:'sicht',name:'Was sagen die Seiten?',satz:'Alle Erzählungen in einem Bild'}];
Karten.moeglich=(o,k)=>k==='tote'?o.tote.length>0:k==='sicht'?o.narr.length>1:k==='zeit'?o.st.length>1:true;
/* kurz: Fassung für Linkvorschau und Sprechhintergrund, dort ist nur Platz für das Nötigste */
Karten.folien=(o,k,kurz)=>{
 const st=datum(o.stand),fuss=(q,s=st)=>`${quelle(q)}\nStand: ${s}`;
 const frage={bild:'karte',weit:620,ohneNamen:1,el:[['schild','Wo ist das?'],['gross',`Was geschieht hier seit ${o.seit}?`]],fuss:'Die Antwort steht im nächsten Bild.\n'+ADRESSE};
 const kern={bild:'karte',weit:250,el:[['schild',o.vl],['klein',o.vo?`${o.vo}, seit ${o.seit}`:`Seit ${o.seit}`],['gross',o.worum]],fuss:fuss(o.q)};
 const s=Karten.seiten(o);
 const wer={bild:'karte',weit:190,el:[['klein',`${o.name}, seit ${o.seit}`],[s.teile.length>1?'vs':'gross',s.teile.length>1?s.teile:s.teile[0]],...(s.rest?[['klein',s.rest]]:[]),...(kurz?[]:[['text',o.warum]])],fuss:fuss(o.q)};
 const zeit=n=>waehle(o,n).map(z=>({bild:z.f?'foto':'karte',foto:z.f,punkte:z.p,weit:190,el:[['jahr',z.j],['gross',z.s]],ort:o.name,fuss:fuss(z.q)}));
 const tote={bild:null,titel:`Belegte Tote: ${o.name}`,el:kurz?[['text','Zahlen mit Quelle, Zeitraum und Zählweise'+(o.zeitraum?': '+o.zeitraum:'')+'.']]:[...o.tote.map(t=>['zahl',t]),...(o.zeitraum?[['klein','Gezählt: '+o.zeitraum+'. Gezählt wird nur, was belegt ist, also eher zu wenig.']]:[]),...(o.anm?[['klein',o.anm]]:[])],fuss:fuss(o.totq,datum(o.totst))};
 const sicht={bild:null,titel:`${o.name}: Was sagen die Seiten?`,el:kurz?[...o.narr.map(n=>['gross',n.n]),['klein','Alle Seiten im eigenen Wortlaut, mit Quelle.']]:[...o.narr.map(n=>['stimme',n]),['klein','Aussagen der Seiten. WARSCREEN gibt sie wieder und bewertet sie nicht.']],fuss:fuss([...new Set(o.narr.flatMap(n=>n.q))])};
 const schluss={bild:'karte',weit:420,el:[['schild',o.vl],...(o.vo?[['klein',o.vo]]:[]),['gross','Alle Seiten, alle Quellen, der ganze Verlauf:'],['text',ADRESSE]],fuss:'Karte: Natural Earth. Texte: WARSCREEN.\nStand: '+st};
 if(k==='film')return[frage,kern,...zeit(3),schluss];
 return k==='frage'?[frage,kern]:k==='wer'?[wer]:k==='zeit'?zeit(6):k==='tote'?[tote]:k==='sicht'?[sicht]:
  [frage,kern,wer,...zeit(3),...(Karten.moeglich(o,'tote')?[tote]:[]),...(Karten.moeglich(o,'sicht')?[sicht]:[])]};

/* ---- Text setzen ---- */
const FONT=(g,s)=>`${g} ${s}px Overpass, Arial, sans-serif`;
const umbruch=(c,t,b)=>{const aus=[];for(const abs of String(t).split('\n')){let z='';for(const w of abs.split(' ')){const v=z?z+' '+w:w;if(c.measureText(v).width<=b||!z)z=v;else{aus.push(z);z=w}}aus.push(z)}return aus};
const STIL={schild:[800,84,1.08],jahr:[800,78,1.08],gross:[700,56,1.2],text:[400,43,1.3],klein:[400,34,1.32],fuss:[400,27,1.3]};
/* misst ein Element und gibt Höhe und Zeichenfunktion zurück */
function element(c,[art,w],b,k){
 const txt=(t,s,br,f)=>{const[g,gr,zh]=STIL[s],p=gr*k*(f||1);c.font=FONT(g,p);const z=umbruch(c,t,br);return{z,p,l:p*zh,h:z.length*p*zh,font:FONT(g,p),breit:Math.max(...z.map(x=>c.measureText(x).width))}};
 const mal=(m,x,y,farbe)=>{c.font=m.font;c.fillStyle=farbe;c.textBaseline='alphabetic';m.z.forEach((z,i)=>c.fillText(z,x,y+i*m.l+m.l*.5+m.p*.36))};
 if(art==='schild'||art==='jahr'){const px=30*k,py=14*k,m=txt(w,art,b-2*px);return{h:m.h+2*py,b:m.breit+2*px,mal(x,y){c.fillStyle=FARBE.gelb;c.beginPath();c.roundRect(x,y,m.breit+2*px,m.h+2*py,16*k);c.fill();mal(m,x+px,y+py,FARBE.schwarz)}}}
 if(art==='vs'){const T=w.map(t=>txt(t,'gross',b-56*k)),vh=54*k;return{h:T.reduce((s,m)=>s+m.h+32*k,0)+(T.length-1)*vh,b,mal(x,y){T.forEach((m,i)=>{const h=m.h+32*k;c.fillStyle=FARBE.flaeche;c.beginPath();c.roundRect(x,y,b,h,16*k);c.fill();mal(m,x+28*k,y+16*k,FARBE.tinte);y+=h;if(i<T.length-1){const g=txt('gegen','klein',b);c.font=FONT(700,34*k);g.font=c.font;mal(g,x+28*k,y+(vh-g.h)/2,FARBE.rot);y+=vh}})}}}
 if(art==='zahl'){const kurz=w.t.length<26,a=txt(w.k==='Nicht zuzuordnen'?'Unklar oder nicht getrennt gezählt':w.k,'klein',b-56*k),m=txt(w.t[0].toUpperCase()+w.t.slice(1),'gross',b-56*k,kurz?1.35:.8),n=w.h?txt(w.h,'klein',b-56*k,.88):null,h=a.h+m.h+(n?n.h+8*k:0)+44*k;return{h,b,mal(x,y){c.fillStyle=FARBE.flaeche;c.beginPath();c.roundRect(x,y,b,h,16*k);c.fill();mal(a,x+28*k,y+22*k,FARBE.leise);mal(m,x+28*k,y+22*k+a.h,FARBE.tinte);n&&mal(n,x+28*k,y+30*k+a.h+m.h,FARBE.leise)}}}
 if(art==='stimme'){const a=txt(w.n,'text',b-56*k);a.font=c.font=FONT(700,43*k);const m=txt(w.t,'text',b-56*k),h=a.h+m.h+52*k;return{h,b,mal(x,y){c.fillStyle=FARBE.flaeche;c.beginPath();c.roundRect(x,y,b,h,16*k);c.fill();mal(a,x+28*k,y+22*k,FARBE.gelb);mal(m,x+28*k,y+30*k+a.h,FARBE.tinte)}}}
 const m=txt(w,art,b);return{h:m.h,b:m.breit,mal(x,y){mal(m,x,y,art==='gross'?FARBE.tinte:art==='text'?'#e8e8e8':FARBE.leise)}}}
const stapel=(c,el,b,k)=>{const E=el.map(e=>element(c,e,b,k)),l=26*k;return{h:E.reduce((s,e)=>s+e.h,0)+l*(E.length-1),mal(x,y,ab){E.forEach((e,i)=>{const a=ab?ab(i):1;if(a>0){c.globalAlpha=a;e.mal(x,y+(1-a)*18);c.globalAlpha=1}y+=e.h+l})}}};
/* größte Schrift, bei der alles in die Höhe passt */
const passend=(c,el,b,max,start=1)=>{let k=start,s;do{s=stapel(c,el,b,k);if(s.h<=max)break;k-=.02}while(k>(Karten.min||.4));s.k=k;s.eng=s.h>max;return s};

/* ---- Karte und Foto ---- */
function karte(c,o,f,x,y,w,h,my,t){
 c.save();c.beginPath();c.rect(x,y,w,h);c.clip();c.fillStyle=FARBE.schwarz;c.fillRect(x,y,w,h);
 const b=f.weit*Math.max(1,w/h*.8)*(1.1-.1*t),s=w/b,px=x+w/2-o.x*s,py=y+my-o.y*s;
 c.translate(px,py);c.scale(s,s);c.fillStyle=FARBE.land;c.fill(Karten.k.land);c.lineWidth=1.6/s;c.strokeStyle='#8a8a8a';c.stroke(Karten.k.grenzen);c.setLineDash([6/s,6/s]);c.stroke(Karten.k.strittig);c.setLineDash([]);
 const P=f.punkte?.length?f.punkte:[];c.fillStyle=FARBE.rot;c.globalAlpha=.6;for(const p of P){c.beginPath();c.arc(p[0],p[1],7/s,0,7);c.fill()}c.globalAlpha=1;
 c.restore();c.save();c.beginPath();c.rect(x,y,w,h);c.clip();
 if(!P.length){const X=o.x*s+px,Y=o.y*s+py;c.strokeStyle=FARBE.gelb;c.lineWidth=9;c.beginPath();c.arc(X,Y,44+10*Math.sin(t*Math.PI*4),0,7);c.stroke();c.fillStyle=FARBE.gelb;c.beginPath();c.arc(X,Y,15,0,7);c.fill()}
 if(!f.ohneNamen){c.font=FONT(700,30);c.textBaseline='middle';const B=[];for(const n of o.n){const X=n[1]*s+px,Y=n[2]*s+py,l=c.measureText(n[0]).width,q=[X+14,Y-20,l+16,40];if(q[0]<x+20||q[0]+q[2]>x+w-20||q[1]<y+90||q[1]+40>y+h-20||(!P.length&&Math.hypot(X-o.x*s-px,Y-o.y*s-py)<70)||B.some(r=>q[0]<r[0]+r[2]&&r[0]<q[0]+q[2]&&q[1]<r[1]+r[3]&&r[1]<q[1]+q[3]))continue;B.push(q);c.fillStyle='#fff';c.beginPath();c.arc(X,Y,6,0,7);c.fill();c.lineWidth=7;c.strokeStyle='#141414';c.lineJoin='round';c.strokeText(n[0],X+16,Y+2);c.fillText(n[0],X+16,Y+2)}}
 if(P.length){c.font=FONT(400,25);const t2='Punkt: Ort mit belegten Toten. Daten: UCDP, CC BY 4.0',l=c.measureText(t2).width;c.fillStyle='rgb(20 20 20/.88)';c.fillRect(x,y+h-46,Math.min(w,l+64),46);c.fillStyle=FARBE.leise;c.textBaseline='middle';c.fillText(t2,x+44,y+h-21)}
 c.restore()}
function foto(c,f,x,y,w,h,t){
 const b=Karten.fotos.get(f.d);c.save();c.beginPath();c.rect(x,y,w,h);c.clip();const s=Math.max(w/b.width,h/b.height)*(1.02+.06*t),W=b.width*s,H=b.height*s;c.drawImage(b,x+(w-W)/2,y+(h-H)/2,W,H);
 const t1=(f.a?'Archivbild. ':'')+f.cap,t2=`Foto: ${f.von}, ${f.liz}, Ausschnitt`;c.font=FONT(400,25);const z=[...umbruch(c,t1,w-88),...umbruch(c,t2,w-88)],H2=z.length*32+22;c.fillStyle='rgb(20 20 20/.88)';c.fillRect(x,y+h-H2,w,H2);c.fillStyle='#eee';c.textBaseline='middle';z.forEach((l,i)=>c.fillText(l,x+44,y+h-H2+28+i*32));c.restore()}

/* ---- ein Bild ---- opt: format, kommentar, t (0..1 Lauf im Video) */
Karten.male=(c,o,f,opt)=>{
 const F=FORMATE[opt.format],{w,h}=F,R=48,t=opt.t??1,L=opt.format==='link',ab=opt.t===undefined?null:i=>Math.max(0,Math.min(1,(opt.ms-250-i*420)/380));
 c.fillStyle=FARBE.grund;c.fillRect(0,0,w,h);
 const kom=(opt.kommentar||'').trim();let ende=h-F.unten-(kom&&opt.format==='story'?20:0),blase=null; /* Platz für den Link-Sticker unter der Blase */

 if(kom&&!L){const b=w-2*R-F.rechts;c.font=FONT(600,46);const z=umbruch(c,kom,b-72),H=z.length*58+96;blase={z,H,b,y:ende-H-R};ende=blase.y-R}
 else if(F.unten===0)ende=h;
 const logo=(x,y,b)=>{const H=b*1448/12216;c.fillStyle='#000';c.beginPath();c.roundRect(x,y,b+36,H+30,8);c.fill();Karten.logo&&c.drawImage(Karten.logo,x+18,y+15,b,H)};
 let eng;
 if(L){
  const bw=f.bild?500:0;if(f.bild==='foto'&&Karten.fotos.has(f.foto?.d))foto(c,f.foto,0,0,bw,h,1);else if(f.bild)karte(c,o,{...f,punkte:null,ohneNamen:f.ohneNamen},0,0,bw,h,h/2,1);
  logo(bw+44,40,210);const el=[...(f.titel?[['gross',f.titel]]:[]),...f.el],b=w-bw-88,s=passend(c,el,b,h-240,.95);s.mal(bw+44,120);eng=s.eng;const u=element(c,['fuss',f.fuss.split('\n').pop()],b,.95);u.mal(bw+44,h-36-u.h)}
 else{
  const b=w-2*R-F.rechts,fu=element(c,['fuss',f.fuss+(f.fuss.includes(ADRESSE)?'':'   '+ADRESSE)],b,1),unten=ende-(blase||F.unten?18:40)-fu.h;
  const kopf=Math.max(F.oben,34),minBild=f.bild?(blase?.24:.33)*(ende-F.oben):0;
  const start=f.bild?F.oben+minBild:kopf+100,el=f.titel?[['gross',f.titel],...f.el]:f.el;
  const s=passend(c,el,b,unten-30-start-36,opt.format==='sprech'?1.35:1.08);eng=s.eng;
  if(f.bild){const bh=unten-30-s.h-36;if(f.bild==='foto'&&Karten.fotos.has(f.foto?.d))foto(c,f.foto,0,0,w,bh,t);else karte(c,o,f,0,0,w,bh,F.oben+(bh-F.oben)*.52,t);s.mal(R,bh+36,ab)}
  else s.mal(R,start+Math.max(0,(unten-30-start-s.h)*.3),ab);
  logo(R,kopf,230);if(f.ort){c.font=FONT(700,34);const l=c.measureText(f.ort).width;c.fillStyle='#000';c.beginPath();c.roundRect(w-R-F.rechts-l-36,kopf,l+36,58,8);c.fill();c.fillStyle='#fff';c.textBaseline='middle';c.fillText(f.ort,w-R-F.rechts-l-18,kopf+32)}
  fu.mal(R,unten,null)}
 if(blase){c.fillStyle='#000';c.fillRect(0,ende,w,h-ende);c.font=FONT(400,28);c.fillStyle='#cfcfcf';c.textBaseline='middle';c.fillStyle='#fff';c.beginPath();c.roundRect(R,blase.y,blase.b,blase.H,[36,36,36,6]);c.fill();c.fillStyle='#555';c.fillText('Mein Kommentar, nicht von WARSCREEN',R+36,blase.y+42);c.fillStyle='#111';c.font=FONT(600,46);blase.z.forEach((z,i)=>c.fillText(z,R+36,blase.y+98+i*58))}
 return{eng}};
/* Dauer je Bild im Video, nach Textmenge */
Karten.dauer=f=>{const n=f.el.map(e=>typeof e[1]==='string'?e[1]:Array.isArray(e[1])?e[1].join(' '):Object.values(e[1]).filter(x=>typeof x==='string').join(' ')).join(' ').length;return Math.min(9000,Math.max(2600,1300+n*42))};
Karten.datei=(o,f,opt)=>new Promise(r=>{const v=document.createElement('canvas');v.width=FORMATE[opt.format].w;v.height=FORMATE[opt.format].h;Karten.male(v.getContext('2d'),o,f,opt);v.toBlob(r,'image/jpeg',.9)});
}
