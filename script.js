const $=s=>document.querySelector(s);
const store={get(k,d){try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch{}}};
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
if(window.pdfjsLib)pdfjsLib.GlobalWorkerOptions.workerSrc='https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';

/* theme */
function theme(t){document.documentElement.dataset.theme=t;$('#theme').textContent=t==='dark'?'Light mode':'Dark mode'}
const mq=matchMedia('(prefers-color-scheme: dark)');
theme(store.get('theme',mq.matches?'dark':'light'));
$('#theme').onclick=()=>{const t=document.documentElement.dataset.theme==='dark'?'light':'dark';theme(t);store.set('theme',t)};
mq.onchange=e=>store.get('theme',null)||theme(e.matches?'dark':'light');

/* helpers */
const num=(v,n='Number')=>{const x=parseFloat(v);if(!isFinite(x)||x<0)throw Error(n+' sahi bharein');return x};
const need=f=>{if(!f||!f.length)throw Error('Pehle file chunein');return f[0]};
const cv=(w,h)=>Object.assign(document.createElement('canvas'),{width:Math.max(1,Math.round(w)),height:Math.max(1,Math.round(h))});
const toBlob=(c,t='image/jpeg',q=.92)=>new Promise(r=>c.toBlob(r,t,q));
async function draw(file,w,h,white=true){const i=await createImageBitmap(file);const c=cv(w||i.width,h||(w?i.height*w/i.width:i.height)),x=c.getContext('2d');if(white){x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height)}x.drawImage(i,0,0,c.width,c.height);return c}
async function underKB(c,kb){const max=kb*1024;for(let n=0;n<30;n++){let lo=.05,hi=.98,best;for(let i=0;i<7;i++){const q=(lo+hi)/2,b=await toBlob(c,'image/jpeg',q);if(b.size<=max){best=b;lo=q}else hi=q}if(best)return best;const s=cv(c.width*.85,c.height*.85);s.getContext('2d').drawImage(c,0,0,s.width,s.height);c=s}throw Error('Itni chhoti KB me nahi ho paya')}
function give(blob,name){const u=URL.createObjectURL(blob),a=document.createElement('a');a.href=u;a.download=name;a.className='btn main';a.textContent=`Download ${name} (${(blob.size/1024).toFixed(1)} KB)`;const d=document.createElement('div');if(blob.type.startsWith('image')){const i=new Image();i.src=u;d.append(i,document.createElement('br'))}d.append(a);$('#out').append(d)}
const say=t=>{const p=document.createElement('p');p.className='big';p.textContent=t;$('#out').append(p)};
const pdfOut=async(d,n)=>give(new Blob([await d.save()],{type:'application/pdf'}),n);
const load=async f=>PDFLib.PDFDocument.load(await f.arrayBuffer());
async function render(file,scale,cb){const d=await pdfjsLib.getDocument({data:await file.arrayBuffer()}).promise;for(let n=1;n<=d.numPages;n++){const p=await d.getPage(n),v=p.getViewport({scale}),c=cv(v.width,v.height);await p.render({canvasContext:c.getContext('2d'),viewport:v}).promise;await cb(c,n,v.width/scale,v.height/scale)}}
function pages(s,max){const set=new Set();for(const part of s.split(',').filter(x=>x.trim())){const [a,b=a]=part.split('-').map(Number);if(!(a>=1&&b>=a&&b<=max))throw Error('Page number galat hai');for(let i=a;i<=b;i++)set.add(i-1)}return set}
const R=v=>'₹'+v.toLocaleString('en-IN',{maximumFractionDigits:2});

/* tools: [id, category, name, icon path, fields, run] ; field: [key,label,type,default] */
const img=['f','Photo chunein','img'],pdf=['f','PDF chunein','pdf'];
const UNITS={'meter':['L',1],'cm':['L',.01],'km':['L',1000],'inch':['L',.0254],'feet':['L',.3048],'kg':['W',1],'gram':['W',.001],'quintal':['W',100],'pound':['W',.4536],'sq meter':['A',1],'sq feet':['A',.0929],'gaj':['A',.8361],'acre':['A',4046.86],'hectare':['A',10000],'bigha':['A',0]};
const TOOLS=[
['resize','Photo aur signature','Photo resize','M4 4h16v16H4zM9 15l6-6M10 9h5v5',[img,['w','Width (pixel)','n',413],['h','Height (pixel)','n',531]],async v=>give(await toBlob(await draw(need(v.f),num(v.w),num(v.h))),'photo.jpg')],
['kb','Photo aur signature','KB size set karein','M5 4h14v16H5zM8 9h8M8 13h5',[img,['k','Zyada se zyada KB','n',50]],async v=>give(await underKB(await draw(need(v.f)),num(v.k)),'photo-kb.jpg')],
['sign','Photo aur signature','Signature resize','M3 17c5-12 8-12 7-3s3 4 5 0 3 0 6 0M3 21h18',[img,['w','Width','n',140],['h','Height','n',60],['k','Max KB','n',20]],async v=>give(await underKB(await draw(need(v.f),num(v.w),num(v.h)),num(v.k)),'signature.jpg')],
['crop','Photo aur signature','Crop aur rotate','M7 2v15h15M2 7h15v15',[img,['l','Left se kaatein %','n',0],['r','Right se %','n',0],['t','Upar se %','n',0],['b','Neeche se %','n',0],['a','Ghumayein','sel',['0','90','180','270']]],async v=>{const s=await draw(need(v.f));const l=num(v.l),r=num(v.r),t=num(v.t),b=num(v.b);if(l+r>=100||t+b>=100)throw Error('Crop 100% se kam rakhein');const w=s.width*(100-l-r)/100,h=s.height*(100-t-b)/100,a=+v.a,side=a%180,c=cv(side?h:w,side?w:h),x=c.getContext('2d');x.translate(c.width/2,c.height/2);x.rotate(a*Math.PI/180);x.drawImage(s,s.width*l/100,s.height*t/100,w,h,-w/2,-h/2,w,h);give(await toBlob(c),'cropped.jpg')}],
['conv','Photo aur signature','JPG, PNG, WebP badlein','M4 8h14l-3-4M20 16H6l3 4',[img,['t','Kis format me','sel',['jpeg','png','webp']]],async v=>give(await toBlob(await draw(need(v.f),0,0,v.t==='jpeg'),'image/'+v.t),'image.'+(v.t==='jpeg'?'jpg':v.t))],
['mark','Photo aur signature','Watermark lagayein','M12 3s7 7 7 12a7 7 0 01-14 0c0-5 7-12 7-12z',[img,['t','Watermark text','t','Sirf form ke liye'],['o','Gehrapan %','n',45]],async v=>{const c=await draw(need(v.f)),x=c.getContext('2d');x.globalAlpha=Math.min(num(v.o),100)/100;x.font=`bold ${c.width/14}px sans-serif`;x.textAlign='center';x.fillStyle='#fff';x.strokeStyle='#000';x.translate(c.width/2,c.height/2);x.rotate(-.5);x.strokeText(v.t,0,0);x.fillText(v.t,0,0);give(await toBlob(c),'watermark.jpg')}],
['i2p','PDF','Image se PDF','M6 2h9l4 4v16H6zM8 18l4-5 5 5',[['f','Photos chunein','imgs']],async v=>{need(v.f);const d=await PDFLib.PDFDocument.create();for(const f of v.f){const c=await draw(f),j=await d.embedJpg(await (await toBlob(c)).arrayBuffer()),s=Math.min(555/c.width,802/c.height),w=c.width*s,h=c.height*s;d.addPage([595,842]).drawImage(j,{x:(595-w)/2,y:(842-h)/2,width:w,height:h})}await pdfOut(d,'photos.pdf')}],
['p2i','PDF','PDF se image','M4 4h16v16H4zM6 17l4-5 3 3 2-2 3 4',[pdf],async v=>render(need(v.f),2,async(c,n)=>give(await toBlob(c),`page-${n}.jpg`))],
['comp','PDF','PDF compress','M12 3v6l-3-3m3 3l3-3M12 21v-6l-3 3m3-3l3 3M4 12h16',[pdf,['q','Quality','sel',['0.6','0.4','0.8']]],async v=>{const f=need(v.f),d=await PDFLib.PDFDocument.create();await render(f,1.3,async(c,n,w,h)=>{const j=await d.embedJpg(await (await toBlob(c,'image/jpeg',+v.q)).arrayBuffer());d.addPage([w,h]).drawImage(j,{x:0,y:0,width:w,height:h})});const b=await d.save();if(b.length>=f.size)return say('Ye PDF pehle se chhoti hai, aur compress nahi hui.');give(new Blob([b],{type:'application/pdf'}),'compressed.pdf');say('Dhyan dein: compressed PDF ka text select nahi hoga.')}],
['merge','PDF','PDF jodein','M4 4h9v11H4zM11 9h9v11h-9z',[['f','2 ya zyada PDF chunein','pdfs']],async v=>{if((v.f?.length||0)<2)throw Error('Kam se kam 2 PDF chunein');const d=await PDFLib.PDFDocument.create();for(const f of v.f){const s=await load(f);(await d.copyPages(s,s.getPageIndices())).forEach(p=>d.addPage(p))}await pdfOut(d,'merged.pdf')}],
['rot','PDF','Pages ghumayein ya hatayein','M19 12a7 7 0 11-3-6M16 2v4h-4',[pdf,['del','Hatane wale pages (jaise 2,4-5)','t',''],['a','Baaki pages ghumayein','sel',['0','90','180','270']]],async v=>{const d=await load(need(v.f)),x=pages(v.del,d.getPageCount());if(x.size===d.getPageCount())throw Error('Saare pages nahi hata sakte');[...x].sort((a,b)=>b-a).forEach(i=>d.removePage(i));d.getPages().forEach(p=>p.setRotation(PDFLib.degrees((p.getRotation().angle+ +v.a)%360)));await pdfOut(d,'edited.pdf')}],
['psign','PDF','PDF par signature','M6 2h9l4 4v16H6zM8 17c3-6 4-4 4-1s3 0 4-1',[pdf,['s','Signature image','img'],['p','Page number','n',1],['x','Left se %','n',60],['y','Neeche se %','n',10],['w','Signature width %','n',25]],async v=>{const d=await load(need(v.f)),i=+v.p-1,p=d.getPages()[i];if(!p)throw Error('Ye page nahi hai');if(!v.s.length)throw Error('Signature image chunein');const c=await draw(v.s[0],0,0,false),s=await d.embedPng(await (await toBlob(c,'image/png')).arrayBuffer()),{width:W,height:H}=p.getSize(),w=W*num(v.w)/100;p.drawImage(s,{x:W*num(v.x)/100,y:H*num(v.y)/100,width:w,height:w*c.height/c.width});await pdfOut(d,'signed.pdf')}],
['lock','PDF','PDF par password','M6 11h12v10H6zM8 11V7a4 4 0 018 0v4',[pdf,['pw','Password','pw','']],async v=>{if(v.pw.length<4)throw Error('Kam se kam 4 akshar ka password');let d;await render(need(v.f),1.5,async(c,n,w,h)=>{const o=w>h?'l':'p';if(!d)d=new jspdf.jsPDF({unit:'pt',format:[w,h],orientation:o,encryption:{userPassword:v.pw,ownerPassword:v.pw+'#dq',userPermissions:['print']}});else d.addPage([w,h],o);d.addImage(c.toDataURL('image/jpeg',.85),'JPEG',0,0,w,h)});give(d.output('blob'),'locked.pdf');say('Ye basic suraksha hai. Bahut gupt documents ke liye is par bharosa na karein.')}],
['words','Likhna','Word counter','M4 6h16M4 11h16M4 16h10',[['t','Text likhein ya paste karein','ta','']],v=>say(`Words: ${(v.t.trim().match(/\S+/g)||[]).length}\nAkshar: ${v.t.length}\nLines: ${v.t?v.t.split('\n').length:0}`)],
['note','Likhna','Online notepad','M5 3h14v18H5zM9 8h6M9 12h6',[['t','Aapka note (apne aap save hota hai)','ta','']],v=>give(new Blob([v.t],{type:'text/plain'}),'note.txt')],
['int','Paisa','Byaaj calculator','M5 19L19 5M7 9a2 2 0 100-4 2 2 0 000 4zm10 10a2 2 0 100-4 2 2 0 000 4z',[['p','Mool rakam ₹','n',10000],['r','Saalana byaaj %','n',8],['t','Saal','n',2],['m','Prakaar','sel',['Saadharan','Chakravriddhi (saalana)']]],v=>{const p=num(v.p),r=num(v.r)/100,t=num(v.t),a=v.m==='Saadharan'?p*(1+r*t):p*(1+r)**t;say(`Byaaj: ${R(a-p)}\nKul: ${R(a)}`)}],
['gst','Paisa','GST calculator','M5 3h14v18l-3-2-4 2-4-2-3 2zM9 9h6M9 13h6',[['a','Rakam ₹','n',1000],['r','GST %','n',18],['m','Rakam me GST','sel',['Jodna hai','Pehle se shamil hai']]],v=>{const a=num(v.a),r=num(v.r)/100,base=v.m==='Jodna hai'?a:a/(1+r);say(`Bina GST: ${R(base)}\nGST: ${R(base*r)}\nKul: ${R(base*(1+r))}`)}],
['kharch','Paisa','Ghar kharch tracker','M3 7h18v13H3zM3 7l13-4v4M16 13h2',[['n','Kharch kis cheez ka','t',''],['a','Rakam ₹','n','']],()=>{}],
['split','Paisa','Bill baantein','M12 3v18M4 7h5M4 12h5M15 12h5M15 17h5',[['a','Kul bill ₹','n',1200],['p','Kitne log','n',4]],v=>{const p=Math.floor(num(v.p));if(p<1)throw Error('Kam se kam 1 aadmi');say(`Har ek: ${R(num(v.a)/p)}`)}],
['cgpa','Roz ke kaam','Percentage aur CGPA','M2 9l10-5 10 5-10 5zM6 12v5c3 3 9 3 12 0v-5',[['o','Mile hue marks','n',420],['t','Kul marks','n',500],['c','CGPA (optional)','n',''],['m','CGPA multiplier (board ke hisaab se)','n',9.5]],v=>{const t=num(v.t);if(!t)throw Error('Kul marks 0 nahi ho sakte');say(`Percentage: ${(num(v.o)/t*100).toFixed(2)}%`+(v.c?`\nCGPA se: ${(num(v.c)*num(v.m)).toFixed(2)}%`:''))}],
['unit','Roz ke kaam','Unit aur zameen naap','M3 15L15 3l6 6L9 21zM7 11l3 3M11 7l3 3',[['v','Value','n',1],['a','Se','sel',Object.keys(UNITS)],['b','Me','sel',Object.keys(UNITS)],['g','1 bigha = kitne sq meter (ilaake ke hisaab se badlein)','n',2529]],v=>{const A=UNITS[v.a],B=UNITS[v.b];if(A[0]!==B[0])throw Error('Dono unit ek hi tarah ki chunein');const k=(n,u)=>n==='bigha'?num(v.g):u[1];say(`${v.v} ${v.a} = ${+(num(v.v)*k(v.a,A)/k(v.b,B)).toPrecision(7)} ${v.b}`)}],
['qr','Roz ke kaam','QR code maker','M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h2v2h-2zM18 18h2v2',[['t','Link ya text','ta','']],async v=>{if(!v.t)throw Error('Kuch likhein');const d=document.createElement('div');new QRCode(d,{text:v.t,width:240,height:240});const c=cv(272,272),x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,272,272);x.drawImage(d.querySelector('canvas'),16,16);give(await toBlob(c,'image/png'),'qr.png')}],
['timer','Roz ke kaam','Timer aur stopwatch','M12 6a8 8 0 100 16 8 8 0 000-16zM12 10v4l3 2M9 2h6',[['m','Timer minute (0 = stopwatch)','n',0]],v=>{clearInterval(tick);const m=num(v.m),start=Date.now(),p=document.createElement('p');p.className='big';$('#out').append(p);const run=()=>{const e=(Date.now()-start)/1000,s=Math.max(0,m?Math.ceil(m*60-e):Math.floor(e));p.textContent=[s/3600,s/60%60,s%60].map(n=>String(Math.floor(n)).padStart(2,'0')).join(':');if(m&&!s){clearInterval(tick);p.textContent='Samay poora ho gaya';beep()}};run();tick=setInterval(run,250)}]
];
let tick,audio;
function beep(){const o=audio.createOscillator();o.connect(audio.destination);o.start();o.stop(audio.currentTime+1)}

/* list, search, favourites */
const CATS=['Sab','Pasandida','Photo aur signature','PDF','Likhna','Paisa','Roz ke kaam'];
let cat='Sab',favs=store.get('favs',[]);
function list(){const q=$('#search').value.toLowerCase();$('#chips').innerHTML=CATS.map(c=>`<button class="btn small ${c===cat?'on':''}">${c}</button>`).join('');
[...$('#chips').children].forEach((b,i)=>b.onclick=()=>{cat=CATS[i];list()});
const box=$('#list');box.innerHTML='';
for(const c of CATS.slice(2)){const items=TOOLS.filter(t=>t[1]===c&&(cat==='Sab'||cat===c||cat==='Pasandida'&&favs.includes(t[0]))&&(t[2]+' '+c).toLowerCase().includes(q));if(!items.length)continue;
box.insertAdjacentHTML('beforeend',`<h2>${c}</h2><div class="grid"></div>`);
for(const t of items){const d=document.createElement('div');d.className='card clay';const on=favs.includes(t[0]);d.innerHTML=`<button class="open"><svg viewBox="0 0 24 24"><path d="${t[3]}"/></svg>${t[2]}</button><button class="fav" aria-label="Pasandida" aria-pressed="${on}">${on?'★':'☆'}</button>`;
d.onclick=e=>{if(e.target.closest('.fav')){favs=on?favs.filter(x=>x!==t[0]):[...favs,t[0]];store.set('favs',favs);list()}else openTool(t)};box.lastElementChild.append(d)}}
if(!box.innerHTML)box.innerHTML='<p>Koi tool nahi mila. Star dabakar pasandida jodein ya doosra shabd likhein.</p>'}
$('#search').oninput=list;

/* tool window */
function openTool([id,,name,,fields,run]){$('#dt').textContent=name;$('#out').innerHTML='';$('#msg').textContent='';const form=$('#form'),saved=store.get('t_'+id,{}),els={};form.innerHTML='';
for(const [k,label,type,def] of fields){const l=document.createElement('label');l.textContent=label;const e=document.createElement(type==='sel'?'select':type==='ta'?'textarea':'input');
if(type==='sel')def.forEach(o=>e.add(new Option(o)));else if(type==='ta')e.rows=7;else e.type={n:'number',t:'text',pw:'password'}[type]||'file';
if(e.type==='file'){e.accept=type.startsWith('img')?'image/*':'.pdf';e.multiple=type.endsWith('s')}else{e.value=saved[k]??(type==='sel'?def[0]:def);if(type!=='pw')e.oninput=()=>{saved[k]=e.value;store.set('t_'+id,saved)}}
els[k]=e;l.append(e);form.append(l)}
const b=document.createElement('button');b.className='btn main';b.textContent={kharch:'Kharch jodein',timer:'Shuru karein',note:'Note download karein'}[id]||'Banayein';form.append(b);
const values=()=>Object.fromEntries(Object.entries(els).map(([k,e])=>[k,e.type==='file'?[...e.files]:e.value]));
b.onclick=async()=>{$('#out').innerHTML='';$('#msg').textContent='Kaam ho raha hai…';b.disabled=true;try{const fs=Object.values(values()).filter(Array.isArray).flat();if(fs.some(f=>f.size>25e6))throw Error('Har file 25 MB se chhoti honi chahiye');if(id==='timer')audio??=new AudioContext();if(id==='kharch'){const v=values();if(!v.n.trim())throw Error('Cheez ka naam likhein');store.set('kharch',[...store.get('kharch',[]),[v.n,num(v.a,'Rakam'),new Date().toLocaleDateString('en-IN')]]);expenses()}else await run(values());$('#msg').textContent=''}catch(e){$('#msg').textContent='Nahi ho paya: '+(e.message||'file check karein')}b.disabled=false};
if(id==='kharch')expenses();$('#dlg').showModal()}
function expenses(){const a=store.get('kharch',[]);$('#out').innerHTML=`<p class="big">Kul kharch: ${R(a.reduce((s,x)=>s+x[1],0))}</p>`+a.map((x,i)=>`<p>${x[2]}: ${esc(x[0])}, ${R(x[1])} <button class="btn small" data-i="${i}">Hatayein</button></p>`).join('');$('#out').querySelectorAll('button').forEach(b=>b.onclick=()=>{a.splice(b.dataset.i,1);store.set('kharch',a);expenses()})}
$('#close').onclick=()=>$('#dlg').close();
$('#dlg').onclose=()=>clearInterval(tick);

const real=typeof REVIEWS!=='undefined'?REVIEWS.slice(0,5):[];
$('#revs').innerHTML=real.length?real.map(r=>{const s=Math.min(5,Math.max(1,r.stars|0));return `<figure><blockquote>${esc(r.text)}</blockquote><figcaption>${esc(r.name)} · ${'★'.repeat(s)+'☆'.repeat(5-s)} · ${esc(r.date||'')}</figcaption></figure>`}).join(''):'<p>Abhi koi review nahi hai. Pehla review aap bhejein. Jaanch ke baad yahan dikhega.</p>';
const INFO={about:['About us','<p>Developer: <b>Aditya Singh</b></p><p>Founder: <b>Raj Singh</b></p><p>Co-Founder: Not Assigned</p>'],contact:['Contact us','<p>WhatsApp: <a href="https://wa.me/918840583727" target="_blank">8840583727</a></p><p>Email: <a href="mailto:ds.destiqora@gmail.com">ds.destiqora@gmail.com</a></p><p>Address: Fatehpur, Uttar Pradesh, India (212641)</p>']};
document.querySelectorAll('[data-info]').forEach(e=>e.onclick=ev=>{ev.preventDefault();const [t,x]=INFO[e.dataset.info];$('#it').textContent=t;$('#ib').innerHTML=x;$('#info').showModal()});
$('#iclose').onclick=()=>$('#info').close();
$('#rs').onclick=()=>{const n=$('#rn').value.trim(),t=$('#rt').value.trim();if(!n||!t)return $('#rt').focus();window.open('https://wa.me/918840583727?text='+encodeURIComponent(`Review\nNaam: ${n}\n${t}`),'_blank')};
list();

/* image upgrade */
const dpiJpg=async(b,d)=>{const u=new Uint8Array(await b.arrayBuffer());if(u[3]===0xE0){u[13]=1;u[14]=u[16]=d>>8;u[15]=u[17]=d&255}return new Blob([u],{type:'image/jpeg'})};
TOOLS[0][4]=[img,['m','Resize kaise','sel',['Pixel','Percent']],['w','Width (pixel ya %)','n',800],['h','Height (khali = ratio same)','n',''],['t','Format','sel',['jpeg','png','webp']],['q','Quality % (JPG/WebP)','n',90],['d','DPI (sirf JPG)','sel',['96','72','150','200','300']]];
TOOLS[0][5]=async v=>{const f=need(v.f),i=await createImageBitmap(f),p=v.m==='Percent',w=p?i.width*num(v.w)/100:num(v.w),ht=v.h?(p?i.height*num(v.h)/100:num(v.h)):i.height*w/i.width;if(w>8000||ht>8000||w<1||ht<1)throw Error('Size 1 se 8000 pixel ke beech rakhein');let b=await toBlob(await draw(f,w,ht,v.t==='jpeg'),'image/'+v.t,num(v.q)/100);if(v.t==='jpeg')b=await dpiJpg(b,+v.d);say(`Pehle: ${(f.size/1024).toFixed(1)} KB, ${i.width}×${i.height}\nBaad: ${(b.size/1024).toFixed(1)} KB, ${Math.round(w)}×${Math.round(ht)}`);give(b,'resized.'+(v.t==='jpeg'?'jpg':v.t))};
/* naye PDF tools */
TOOLS.push(
['pick','PDF','Pages nikaalein ya reorder','M5 3h10v14H5zM9 21h10V7',[pdf,['o','Pages is kram me (jaise 3,1,4-6)','t','1']],async v=>{const s=await load(need(v.f)),n=s.getPageCount(),ids=v.o.split(',').flatMap(x=>{const [a,b=a]=x.split('-').map(Number);if(!(a>=1&&b>=a&&b<=n))throw Error('Page number galat hai');return Array.from({length:b-a+1},(_,k)=>a-1+k)}),d=await PDFLib.PDFDocument.create();(await d.copyPages(s,ids)).forEach(p=>d.addPage(p));await pdfOut(d,'pages.pdf')}],
['pnum','PDF','PDF page number','M5 3h14v18H5zM10 17h4',[pdf],async v=>{const d=await load(need(v.f));d.getPages().forEach((p,i)=>p.drawText(String(i+1),{x:p.getWidth()/2,y:20,size:11}));await pdfOut(d,'numbered.pdf')}],
['info','PDF','PDF ki jaankari','M12 3a9 9 0 100 18 9 9 0 000-18zM12 11v6M12 7v1',[pdf],async v=>{const f=need(v.f),d=await load(f);say(`Pages: ${d.getPageCount()}\nSize: ${(f.size/1024).toFixed(1)} KB\nTitle: ${d.getTitle()||'-'}\nAuthor: ${d.getAuthor()||'-'}`)}]);
/* homepage, recent, most used */
function home(){const rec=store.get('recent',[]),use=store.get('use',{});const sec=(t,ids)=>{const x=ids.map(i=>TOOLS.find(a=>a[0]===i)).filter(Boolean);return x.length?`<h2>${t}</h2><p>${x.map(a=>`<button class="btn" data-t="${a[0]}">${a[2]}</button>`).join('')}</p>`:''};
$('#home').innerHTML=sec('Popular tools',['kb','sign','i2p','merge','comp'])+sec('Naye tools',['batch','pass','psplit','pmark'])+sec('Aapke pasandida',favs)+sec('Haal me use kiye',rec)+sec('Aapke sabse zyada use',Object.keys(use).sort((a,b)=>use[b]-use[a]).slice(0,4));
$('#home').querySelectorAll('button').forEach(b=>b.onclick=()=>openTool(TOOLS.find(a=>a[0]===b.dataset.t)))}
const base=openTool;openTool=t=>{const id=t[0],use=store.get('use',{});use[id]=(use[id]||0)+1;store.set('use',use);store.set('recent',[id,...store.get('recent',[]).filter(x=>x!==id)].slice(0,5));base(t);home()};
const oldList=list;list=()=>{oldList();home()};$('#search').oninput=list;
$('#names').innerHTML=TOOLS.map(t=>`<option value="${t[2]}">`).join('');
/* company pages */
const wa=(t,l)=>`<p><a href="https://wa.me/918840583727?text=${encodeURIComponent(t)}" target="_blank" rel="noopener">${l}</a></p>`;
Object.assign(INFO,{
about:['About DestiQora',INFO.about[1]+'<h3>Mission</h3><p>Roz ke digital kaam sabke liye aasaan banana.</p><h3>Vision</h3><p>Bharose layak tools ka ek hi platform.</p><h3>Hum kya dete hain</h3><p>Photo, signature, PDF, likhne, paise aur roz ke kaam ke free tools.</p>'],
faq:['FAQ aur help','<p><b>Kya files upload hoti hain?</b> Nahi, browser me hi process hoti hain.</p><p><b>File limit?</b> Har file 25 MB tak. Photo: JPG, PNG, WebP. Document: PDF.</p><p><b>Offline chalega?</b> Abhi poori tarah nahi.</p><p><b>Text select kyun nahi ho raha?</b> Compress aur password tool pages ko image bana dete hain.</p>'],
privacy:['Privacy Policy','<p>Tools aapki files server par nahi bhejte. Notes, kharch, pasandida, history aur settings sirf is browser ke LocalStorage me rehte hain. Hum cookies set nahi karte. Fonts aur libraries bahari CDN se aate hain. WhatsApp ya email bhejne par aapki di hui jaankari hume milti hai.</p>'],
terms:['Terms and Conditions','<p>Tools ka kanooni istemal karein. Sirf wahi files badlein jinka aapko haq hai. Service bina guarantee ke di jaati hai.</p>'],
disc:['Disclaimer','<p>Calculator ke nateeje andaaza hain. Zaroori faislon aur form jama karne se pehle khud jaanch lein. PDF password sirf basic suraksha hai.</p>'],
feedback:['Feedback',wa('Feedback: ','Feedback bhejein')+wa('Problem: ','Problem report karein')+wa('Naya tool sujhav: ','Naya tool sujhayein')],
data:['Mera data','<button class="btn" id="exp">Export</button><label>Import file<input type="file" id="imp" accept=".json"></label><button class="btn" id="clr">Saara data mitayein</button><p id="dm" role="status"></p>']});
const KEYS=['theme','favs','recent','use','kharch','t_note'];
document.querySelectorAll('[data-info]').forEach(e=>{const show=e.onclick;e.onclick=ev=>{show(ev);if(e.dataset.info!=='data')return;
$('#exp').onclick=async()=>{const blob=new Blob([JSON.stringify(Object.fromEntries(KEYS.map(k=>[k,store.get(k,null)])))],{type:'application/json'});try{const d=window.claude?.use&&await claude.use('downloads');if(d)return await d.save({filename:'destiqora-data.json',data:blob})}catch{return $('#dm').textContent='Export nahi hua'}const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='destiqora-data.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)};
$('#imp').onchange=async ev=>{try{const o=JSON.parse(await ev.target.files[0].text()),arr=k=>o[k]==null||Array.isArray(o[k]);if(!arr('favs')||!arr('recent')||!arr('kharch')||!(o.kharch||[]).every(x=>Array.isArray(x)&&typeof x[1]==='number'))throw 0;KEYS.forEach(k=>{if(o[k]!=null)store.set(k,o[k])});$('#dm').textContent='Import ho gaya. Page reload karein.'}catch{$('#dm').textContent='File sahi nahi hai'}};
let sure;$('#clr').onclick=ev=>{if(!sure){sure=1;ev.target.textContent='Pakka? Dobara dabayein';return}try{Object.keys(localStorage).filter(k=>KEYS.includes(k)||k.startsWith('t_')).forEach(k=>localStorage.removeItem(k))}catch{}location.reload()}}});
list();

/* batch, split, watermark, passport, background */
const zipOut=async(z,n)=>give(await z.generateAsync({type:'blob'}),n);
TOOLS.push(
['batch','Photo aur signature','Kai photos ek saath','M3 7h13v13H3zM8 7V3h13v13h-5',[['f','Photos chunein (20 tak)','imgs'],['w','Zyada se zyada width','n',1200],['q','Quality %','n',80]],async v=>{need(v.f);if(v.f.length>20)throw Error('20 se zyada photo nahi');const z=new JSZip();for(const [i,f] of v.f.entries()){const b=await createImageBitmap(f),w=Math.min(b.width,num(v.w)||b.width);z.file(`photo-${i+1}.jpg`,await toBlob(await draw(f,w),'image/jpeg',num(v.q)/100))}await zipOut(z,'photos.zip')}],
['pass','Photo aur signature','Passport photo sheet','M4 3h16v18H4zM12 7a3 3 0 100 6 3 3 0 000-6zM7 18c1-4 9-4 10 0',[img,['n','Kitni photo (1–8)','sel',['8','6','4','2','1']]],async v=>{const s=await draw(need(v.f)),c=cv(1800,1200),x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,1800,1200);const r=413/531;let w=s.width,ht=w/r;if(ht>s.height){ht=s.height;w=ht*r}for(let i=0;i<+v.n;i++)x.drawImage(s,(s.width-w)/2,(s.height-ht)/2,w,ht,30+(i%4)*440,40+Math.floor(i/4)*570,413,531);give(await dpiJpg(await toBlob(c),300),'passport-sheet.jpg')}],
['bg','Photo aur signature','Transparent photo ka background rang','M4 4h16v16H4zM4 14l5-5 11 11',[img,['c','Rang (naam ya code)','t','#ffffff']],async v=>{const s=await draw(need(v.f),0,0,false),c=cv(s.width,s.height),x=c.getContext('2d');x.fillStyle=v.c;x.fillRect(0,0,c.width,c.height);x.drawImage(s,0,0);give(await toBlob(c),'background.jpg')}],
['psplit','PDF','PDF split (har page alag)','M6 3h12v7H6zM6 14h12v7H6zM3 12h18',[pdf],async v=>{const s=await load(need(v.f)),z=new JSZip();for(const i of s.getPageIndices()){const d=await PDFLib.PDFDocument.create();d.addPage((await d.copyPages(s,[i]))[0]);z.file(`page-${i+1}.pdf`,await d.save())}await zipOut(z,'pages.zip')}],
['pmark','PDF','PDF watermark','M6 2h9l4 4v16H6zM8 17l8-8',[pdf,['t','Text (English akshar)','t','COPY'],['i','Ya image watermark','img']],async v=>{const d=await load(need(v.f));let m;if(v.i.length)m=await d.embedPng(await (await toBlob(await draw(v.i[0],0,0,false),'image/png')).arrayBuffer());for(const p of d.getPages()){const {width:W,height:H}=p.getSize();if(m){const w=W*.4;p.drawImage(m,{x:(W-w)/2,y:(H-w*m.height/m.width)/2,width:w,height:w*m.height/m.width,opacity:.25})}else p.drawText(v.t,{x:W*.2,y:H*.3,size:W/8,opacity:.25,rotate:PDFLib.degrees(45)})}await pdfOut(d,'watermarked.pdf')}]);
/* preview, free crop, reset */
const openBefore=openTool;openTool=t=>{$('#prev').innerHTML='';openBefore(t);const r=document.createElement('button');r.className='btn';r.textContent='Reset';r.onclick=()=>{try{if(t[0]!=='note')localStorage.removeItem('t_'+t[0])}catch{}openTool2(t)};$('#form').append(r)};
function openTool2(t){$('#dlg').close();openTool(t)}
let turn=0;
$('#form').addEventListener('change',async e=>{const f=e.target.files?.[0];if(!f)return;const me=++turn,box=$('#prev');box.innerHTML='<p>Preview (pehle):</p>';
try{if(f.type==='application/pdf'){await render(f,.25,(c,n)=>{if(n<=12&&me===turn)box.append(c)})}else{const c=await draw(f);const s=Math.min(1,500/c.width),p=cv(c.width*s,c.height*s),x=p.getContext('2d');x.drawImage(c,0,0,p.width,p.height);box.append(p);if($('#dt').textContent==='Crop aur rotate')freeCrop(p)}}catch{box.textContent='Preview nahi ban paya'}});
function freeCrop(p){p.className='crop';box=$('#prev');box.firstChild.textContent='Photo par ungli ghaseet kar crop area chunein:';const x=p.getContext('2d'),orig=x.getImageData(0,0,p.width,p.height);let a;
const at=e=>{const r=p.getBoundingClientRect();return [Math.min(1,Math.max(0,(e.clientX-r.left)/r.width)),Math.min(1,Math.max(0,(e.clientY-r.top)/r.height))]};
p.onpointerdown=e=>{a=at(e);p.setPointerCapture(e.pointerId)};p.onpointerup=()=>a=null;
p.onpointermove=e=>{if(!a)return;const b=at(e),l=Math.min(a[0],b[0]),r=Math.max(a[0],b[0]),t=Math.min(a[1],b[1]),d=Math.max(a[1],b[1]);if(r-l<.02||d-t<.02)return;x.putImageData(orig,0,0);x.strokeStyle='#ffb648';x.lineWidth=3;x.strokeRect(l*p.width,t*p.height,(r-l)*p.width,(d-t)*p.height);const n=$('#form').querySelectorAll('input[type=number]');[l,1-r,t,1-d].forEach((v,i)=>{n[i].value=(v*100).toFixed(1);n[i].dispatchEvent(new Event('input'))})}}
$('#names').innerHTML=TOOLS.map(t=>`<option value="${t[2]}">`).join('');list();
if('serviceWorker' in navigator&&!window.claude&&location.protocol==='https:')navigator.serviceWorker.register('sw.js').catch(()=>{});
