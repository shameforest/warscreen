{
const $=i=>document.getElementById('t-'+i),esc=s=>String(s).replace(/[&<>"']/g,c=>`&#${c.charCodeAt(0)};`),kopie=t=>navigator.clipboard.writeText(t);
const MIT_VIDEO=['sudan-darfur','ukraine','gaza'];
/* art: story, post und video gehen als Datei über das Teilen-Menü des Handys; link öffnet das Schreibfenster der Plattform */
const ZIELE=[
 {k:'story',name:'Story',m:'instagram',wo:'Instagram-Story',f:'story',art:'datei'},
 {k:'whatsapp',name:'WhatsApp',m:'whatsapp',wo:'WhatsApp',f:'link',art:'link',mock:'chat',url:(t,u)=>`https://wa.me/?text=${t}%20${u}`,text:1},
 {k:'tiktok',name:'TikTok',m:'tiktok',wo:'TikTok',f:'video',art:'datei'},
 {k:'post',name:'Beitrag',m:'instagram',wo:'Instagram-Beitrag',f:'post',art:'datei'},
 {k:'shorts',name:'Shorts und Reels',m:'youtube',wo:'YouTube oder Instagram',f:'video',art:'datei'},
 {k:'x',name:'X',m:'x',wo:'X',f:'link',art:'link',url:(t,u)=>`https://x.com/intent/tweet?text=${t}&url=${u}`,text:1},
 {k:'threads',name:'Threads',m:'threads',wo:'Threads',f:'link',art:'link',url:(t,u)=>`https://www.threads.com/intent/post?text=${t}&url=${u}`,text:1},
 {k:'bluesky',name:'Bluesky',m:'bluesky',wo:'Bluesky',f:'link',art:'link',url:(t,u)=>`https://bsky.app/intent/compose?text=${t}%20${u}`,text:1},
 {k:'facebook',name:'Facebook',m:'facebook',wo:'Facebook',f:'link',art:'link',url:(t,u)=>`https://www.facebook.com/sharer/sharer.php?u=${u}`},
 {k:'telegram',name:'Telegram',m:'telegram',wo:'Telegram',f:'link',art:'link',mock:'chat',url:(t,u)=>`https://t.me/share/url?url=${u}&text=${t}`,text:1},
 {k:'reddit',name:'Reddit',m:'reddit',wo:'Reddit',f:'link',art:'link',url:(t,u)=>`https://www.reddit.com/submit?url=${u}&title=${t.replaceAll('%0A%0A','%20')}`,text:1},
 {k:'kopieren',name:'Link kopieren',wo:'',f:'link',art:'kopie'}];
const STARTER=['Das wusste ich nicht.','Habt ihr davon gehört?','Was fehlt hier?','Das beschäftigt mich.'];
let O,MK,o,nurSt=null,weiter=null,motiv='alles',ziel=ZIELE[0],weise='video',umfang='eins',bild=0,geraet=matchMedia('(pointer:coarse)').matches?'handy':'pc',lauf=0,bereit=null,downloads=null;
try{ziel=ZIELE.find(z=>z.k===localStorage.getItem('ws-ziel'))||ziel}catch{}

const satz=()=>({alles:`${o.name}: Wer gegen wen, seit wann und warum.`,frage:`Was geschieht hier seit ${o.seit}?`,wer:`${o.name}: Wer gegen wen, und warum?`,zeit:`${o.name}: Wie kam es dazu?`,tote:`${o.name}: Wie viele Tote sind belegt, und wer zählt sie?`,sicht:`${o.name}: Was sagen die Seiten selbst?`})[motiv];
const adresse=()=>`${location.protocol}//${ADRESSE}/#${o.id}`;
const kommentar=()=>$('kommentar').value.trim();
const text=()=>[kommentar(),satz()].filter(Boolean).join(kommentar()?'\n\n':'');
const format=()=>ziel.f==='video'&&weise==='sprech'?'sprech':ziel.f;
const folien=()=>{const F=format();return F==='video'?Karten.folien(o,'film'):F==='link'?Karten.folien(o,motiv,1).slice(motiv==='alles'?1:0).slice(0,1):F==='sprech'?sprech():F==='story'&&umfang==='eins'?einzeln():Karten.folien(o,motiv)};
/* ein einzelnes Story-Bild: bei der Zusammenfassung der Überblick, beim Zeitstrahl der jüngste Stand */
/* Sprechhintergrund: voller Text, wenn er lesbar in die obere Hälfte passt, sonst die kurze Fassung */
const sprech=()=>{const F=Karten.folien(o,motiv),c=document.createElement('canvas').getContext('2d');Karten.min=.72;const eng=F.some(f=>Karten.male(c,o,f,{format:'sprech'}).eng);Karten.min=0;return eng?Karten.folien(o,motiv,1):F};
const einzeln=()=>{if(motiv==='zeit'&&o.st[nurSt])return Karten.folien({...o,st:[o.st[nurSt]]},'zeit');const F=Karten.folien(o,motiv);return[motiv==='alles'?F[1]:motiv==='zeit'?F.at(-1):F[0]]};
/* im Bild steht der Kommentar nur dort, wo die Plattform kein Textfeld hat */
const optionen=i=>({format:format(),kommentar:format()==='story'&&i===0?kommentar():''});
const male=(v,f,opt)=>{const F=FORMATE[opt.format];v.width=F.w;v.height=F.h;Karten.male(v.getContext('2d'),o,f,opt)};

/* ---- Blatt ---- */
function auf(m){motiv=m;bild=0;weise=['alles','zeit','frage'].includes(m)?'video':'sprech';$('danach').hidden=true;zeige();$('blatt').showModal();$('blatt').scrollTop=0}
let warte;
async function zeige(){
 const F=folien();bild=Math.min(bild,F.length-1);await Karten.fotosFuer(F.map(f=>f.foto));
 $('bt').textContent=`${o.name} teilen`;$('was').innerHTML=Karten.motive.filter(m=>Karten.moeglich(o,m.k)).map(m=>`<button type="button" data-m="${m.k}" aria-pressed="${m.k===motiv}">${m.name}</button>`).join('');
 $('ziele').lastElementChild.innerHTML=ZIELE.map(z=>`<button type="button" data-z="${z.k}" aria-pressed="${z===ziel}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${z.m?MK[z.m]:'M10 14a4 4 0 0 0 6 .5l3.5-3.5a4 4 0 0 0-5.700-5.700L12 7.100l1.400 1.400 1.800-1.800a2 2 0 0 1 2.900 2.900L14.600 13a2 2 0 0 1-3-.2zM14 10a4 4 0 0 0-6-.5L4.500 13a4 4 0 0 0 5.700 5.700l1.800-1.800-1.400-1.400-1.800 1.800a2 2 0 0 1-2.900-2.900L9.400 11a2 2 0 0 1 3 .2z'}"/></svg>${z.name}</button>`).join('');
 const viele=ziel.f==='story'?Karten.folien(o,motiv).length:0;$('arten').hidden=ziel.f!=='video'&&viele<2;$('arten').innerHTML=viele>1?`<button data-u="eins" aria-pressed="${umfang==='eins'}">${motiv==='zeit'&&o.st[nurSt]?'Dieses Bild':'Ein Bild'}</button><button data-u="alle" aria-pressed="${umfang==='alle'}">Alle ${viele} Bilder</button>`:ziel.f==='video'?`<button data-w="video" aria-pressed="${weise==='video'}">Fertiges Video</button><button data-w="sprech" aria-pressed="${weise==='sprech'}">Hintergrund zum Drübersprechen</button>`:'';
 $('komwo').textContent=ziel.f==='story'?'Steht als eigene Sprechblase im ersten Bild.':ziel.art==='kopie'?'Wird mit dem Link kopiert.':ziel.art==='link'&&ziel.text?'Steht fertig im Textfeld und lässt sich dort noch ändern.':'Wird kopiert. Du fügst ihn im Textfeld ein.';
 $('los').textContent=ziel.art==='kopie'?'Link kopieren':`Weiter zu ${ziel.wo}`;
 mock(F);clearTimeout(warte);warte=setTimeout(vorbereiten,350)}
function mock(F){
 const fm=format(),bs='<canvas id="t-vb"></canvas>',wer='<div class="wer">dein_name</div>',t=esc(text()),M=$('mock');clearInterval(lauf);
 const karte=`<div class="karte">${bs}<span>${ADRESSE}<b>${esc(satz())}</b></span></div>`;
 M.style.setProperty('--mb',fm==='link'?'260px':fm==='post'?'200px':'176px');
 M.innerHTML=fm==='story'?`<div class="story">${bs}<div class="balken">${F.map((f,i)=>`<i class="${i<=bild?'an':''}"></i>`).join('')}</div>${wer}<div class="sticker">${ADRESSE}</div><div class="antwort">Nachricht senden</div></div>`:
  fm==='video'||fm==='sprech'?`<div class="tk"><div class="bild">${bs}${fm==='sprech'?'<svg class="kopfd" viewBox="0 0 100 82" aria-hidden="true"><path d="M50 4a19 21 0 0 1 11 38c0 6 3 8 12 11 14 4 20 12 22 29H5c2-17 8-25 22-29 9-3 12-5 12-11A19 21 0 0 1 50 4z" fill="#8a8a8a"/></svg>':''}<div class="sp"><i></i><i></i><i></i></div><div class="un"><b>dein_name</b><p>${t}</p></div></div></div>`:
  fm==='post'?`<div class="feed">${wer}${bs}<div class="txt"><p>${t}</p></div></div>`:
  ziel.mock==='chat'?`<div class="chat"><div>${karte}<p>${t}\n${esc(adresse())}</p></div></div>`:
  `<div class="feed">${wer}<div class="txt"><p>${ziel.text||ziel.art==='kopie'?t:esc(kommentar()||'')}</p></div>${karte}</div>`;
 const v=$('vb'),z=$('zaehler');male(v,F[bild],optionen(bild));z.textContent=F.length>1?`${bild+1} von ${F.length}`:'';z.parentElement.hidden=F.length<2;$('vor').disabled=!bild;$('nach').disabled=bild===F.length-1;
 if(fm==='video'&&!matchMedia('(prefers-reduced-motion:reduce)').matches){const c=v.getContext('2d'),mein=o,start=performance.now();const D=Karten.dauer(F[bild]),tick=()=>{if(!v.isConnected||mein!==o||!$('blatt').open&&performance.now()-start>500)return clearInterval(lauf);const ms=performance.now()-start;if(ms>D){bild=(bild+1)%F.length;return mock(F)}Karten.male(c,o,F[bild],{format:fm,t:ms/D,ms})};lauf=setInterval(tick,66)}}
/* Dateien entstehen schon vor dem Klick: das Teilen-Menü öffnet sich nur unmittelbar nach einem Tipp */
async function vorbereiten(){
 bereit=null;if(ziel.art!=='datei')return;const F=folien(),marke={};vorbereiten.marke=marke;let D;
 if(format()==='video'){if(!MIT_VIDEO.includes(o.id))return;const b=await(await fetch(`videos/${o.id}.mp4`)).blob();D=[new File([b],`warscreen-${o.id}.mp4`,{type:'video/mp4'})]}
 else D=await Promise.all(F.map(async(f,i)=>new File([await Karten.datei(o,f,optionen(i))],`warscreen-${o.id}-${motiv}-${i+1}.jpg`,{type:'image/jpeg'})));
 if(vorbereiten.marke===marke)bereit=D}
async function los(){
 try{localStorage.setItem('ws-ziel',ziel.k)}catch{}
 const voll=`${text()}\n${adresse()}`;
 let kopiert=false;try{await kopie(ziel.f==='story'?adresse():voll);kopiert=true}catch{}
 if(ziel.art==='datei'&&bereit&&navigator.canShare?.({files:bereit})){try{await navigator.share({files:bereit});return}catch(e){if(e.name==='AbortError')return}}
 danach(kopiert)}
function danach(kopiert){
 const h=geraet==='handy',u=encodeURIComponent,F=folien(),n=F.length,vid=format()==='video';
 const was=vid?'das Video':n>1?`die ${n} Bilder`:'das Bild',mit=vid?'dem Video':n>1?`den ${n} Bildern`:'dem Bild',S=[];
 if(ziel.art==='kopie')S.push(['WARSCREEN','Kommentar und Link sind kopiert.'],['du','Fügst beides ein, wo du willst. Die Vorschau erscheint dort von selbst.']);
 else if(ziel.art==='link'){S.push(['WARSCREEN',ziel.text?`Öffnet ${ziel.wo} mit deinem Kommentar und dem Link.`:`Kopiert deinen Kommentar und öffnet ${ziel.wo} mit dem Link.`]);if(!ziel.text)S.push(['du','Fügst den Kommentar ein. Facebook erlaubt keinen vorbereiteten Text.']);S.push(['du',ziel.mock==='chat'?'Wählst den Chat und sendest.':'Tippst auf Posten.'])}
 else if(h){S.push(['WARSCREEN',ziel.f==='story'?`Kopiert den Link und öffnet das Teilen-Menü deines Handys mit ${mit}.`:`Kopiert deinen Text und öffnet das Teilen-Menü deines Handys mit ${mit}.`],['du',`Tippst dort auf ${ziel.k==='shorts'?'YouTube oder Instagram':ziel.k==='tiktok'?'TikTok':'Instagram'}${ziel.f==='story'?' und wählst Story':''}.`]);
  S.push(['du',ziel.f==='story'?'Fügst den Link über den Link-Sticker ein und postest. Instagram lässt keine Website den Sticker selbst setzen.':format()==='sprech'?'Nimmst das Bild als Hintergrund (Greenscreen) und sprichst deinen Kommentar dazu.':'Fügst den Text ein und postest.'])}
 else S.push(['du',`Scannst den Code. Am Handy öffnet sich genau dieser Ort.`],['du',`Oder speicherst ${was} hier und schickst ${n>1?'sie':'es'} dir aufs Handy. Storys mit Link-Sticker entstehen in der App.`]);
 if(!h&&ziel.f!=='story'&&ziel.art==='datei')S[1][1]=`Oder speicherst ${was} hier und lädst ${vid||n<2?'es':'sie'} auf der Website der Plattform hoch.`;
 const d=$('danach');d.innerHTML=`<h3>Was dann passiert</h3><ol>${S.map(([a,b])=>`<li class="${a==='du'?'du':''}"><b>${a==='du'?'Du':'Die Seite'}</b><span>${esc(b)}</span></li>`).join('')}</ol>${!h&&ziel.art==='datei'?'<div class="qr"><img id="t-qr" alt="QR-Code zu diesem Ort"><p class="leise">Der Code führt zu diesem Ort.</p></div>':''}<div class="tat">${ziel.url?`<a target="_blank" rel="noopener" href="${ziel.url(u(text()),u(adresse()))}">${esc(ziel.wo)} wirklich öffnen</a>`:''}${downloads&&ziel.art==='datei'&&(!vid||MIT_VIDEO.includes(o.id))?`<button id="t-sichern">${vid?'Video':'Dieses Bild'} speichern</button>`:''}<button id="t-tkopie">Text kopieren</button><span id="t-meld" class="leise">${kopiert?'Schon kopiert.':''}</span></div>${ziel.url?'<p class="leise">Es wird erst gepostet, wenn du es dort bestätigst.</p>':vid&&!MIT_VIDEO.includes(o.id)?'<p class="leise">Als Datei gibt es das Video bisher nur für Darfur, Ukraine und Gaza vor.</p>':''}`;
 d.hidden=false;if($('qr')){const q=qrcode(0,'M');q.addData(adresse());q.make();$('qr').src=q.createDataURL(6,0)}
 d.scrollIntoView({block:'nearest'})}

/* ---- Bedienung ---- */
let da=null;
const laden=()=>da??=Promise.all([...['teilen','marken'].map(n=>fetch(`daten/${n}.json`).then(r=>{if(!r.ok)throw 0;return r.json()})),Karten.laden()]).then(([a,b])=>{O=a;MK=b}).catch(e=>{da=null;throw e});
/* die Fotos der Seite selbst benutzen, statt sie ein zweites Mal zu laden */
async function fotos(){const F=await globalThis.warscreenBilder(o.id);await Promise.all(o.st.filter(s=>s.f&&!Karten.fotos.has(s.f.d)).map(async s=>{const[,n,m]=s.f.d.split('/'),q=F[n]?.[m]?.s;if(!q)return;try{const i=new Image;i.src=q;await i.decode();Karten.fotos.set(s.f.d,await createImageBitmap(i))}catch{}}));for(const s of o.st)if(s.f&&!Karten.fotos.has(s.f.d))s.f=null}
globalThis.warscreenTeilen=async(id,m='alles',{st=null,zu=null}={})=>{
 try{await laden();o=O.find(x=>x.id===id);if(!o)throw 0;await fotos()}catch{globalThis.warscreenHinweis?.('Das Teilen ließ sich nicht laden.');return zu?.()}
 nurSt=st;umfang='eins';weiter=zu;$('starter').innerHTML=STARTER.map((s,i)=>`<button type="button" data-s="${i}">${s}</button>`).join('');auf(Karten.moeglich(o,m)?m:'alles');
 if(!globalThis.qrcode&&!document.querySelector('script[src="qrcode.js"]')){const s=document.createElement('script');s.src='qrcode.js';document.head.append(s)}
 downloads??=await window.claude?.use?.('downloads')||null};
$('blatt').addEventListener('click',async e=>{if(e.target===$('blatt'))return $('blatt').close();const b=e.target.closest('button');if(!b)return;const d=b.dataset;
 if(d.m){motiv=d.m;nurSt=null;bild=0;weise=['alles','zeit','frage'].includes(d.m)?'video':'sprech';$('danach').hidden=true;await zeige();$('was').querySelector(`[data-m="${d.m}"]`)?.focus({preventScroll:true})}
 else if(b.id==='t-zu')$('blatt').close();
 else if(d.z){ziel=ZIELE.find(z=>z.k===d.z);bild=0;$('danach').hidden=true;await zeige();$('ziele').querySelector(`[data-z="${d.z}"]`).focus({preventScroll:true})}
 else if(d.u){umfang=d.u;bild=0;$('danach').hidden=true;zeige()}
 else if(d.w){weise=d.w;bild=0;$('danach').hidden=true;zeige()}
 else if(d.s!==undefined){$('kommentar').value=STARTER[d.s];$('danach').hidden=true;zeige()}
 else if(b.id==='t-vor'||b.id==='t-nach'){bild+=b.id==='t-vor'?-1:1;mock(folien())}
 else if(b.id==='t-los')los();
 else if(b.id==='t-tkopie'){try{await kopie(`${text()}\n${adresse()}`);$('meld').textContent='Kopiert.'}catch{$('meld').textContent='Kopieren ist hier gesperrt.'}}
 else if(b.id==='t-sichern'){const f=format()==='video'?bereit?.[0]:bereit?.[bild];if(!f)return $('meld').textContent='Einen Moment, die Datei entsteht noch.';try{await downloads.save({filename:f.name,data:f});$('meld').textContent='Gespeichert.'}catch{$('meld').textContent='Nicht gespeichert.'}}});
$('kommentar').addEventListener('input',()=>{$('danach').hidden=true;zeige()});
$('blatt').addEventListener('close',()=>{clearInterval(lauf);const w=weiter;weiter=null;w?.()});
}
