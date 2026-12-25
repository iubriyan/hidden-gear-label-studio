const $=i=>document.getElementById(i);
const KEYS=['name','phone','addr','cod','sale','date','track','tag'];
let items=[],cur=0,ch=null,busy=false;
const get=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch(e){return d}};
const put=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v));return true}catch(e){alert('সেভ হয়নি! জায়গা বা প্রাইভেট মোড চেক করুন।');return false}};
const db=()=>get('hg_db',[]),live=()=>db().filter(r=>!r.del);
const today=()=>{const d=new Date();return new Date(d-d.getTimezoneOffset()*60000).toISOString().slice(0,10)};
const newId=()=>'DG'+String(Math.floor(Math.random()*1e8)+1e8).slice(1)+'HGL'+Math.floor(Math.random()*10);
const blank=()=>({name:'',phone:'',addr:'',cod:'',sale:'',date:today(),track:newId(),tag:''});
const en=s=>String(s).replace(/[০-৯]/g,c=>'০১২৩৪৫৬৭৮৯'.indexOf(c));
const phone=s=>{const p=en(s).replace(/\D/g,'').replace(/^880/,'0');return /^1\d{9}$/.test(p)?'0'+p:p};
const money=s=>/paid/i.test(s)?'0':en(s).replace(/\/-/g,'').replace(/[^0-9.]/g,'').replace(/^\.+|\.+$/g,'');
const saleOf=r=>r.tag==='EXCHANGE'?0:Number(r.sale||r.cod)||0;
const prints=(r,day)=>day?r.log[day]||0:Object.values(r.log).reduce((a,b)=>a+b,0);

const LABELS={name:'customer\\s*name|name|নাম',phone:'mobile(?:\\s*(?:no|number))?|phone|contact|মোবাইল(?:\\s*নাম্বার)?|ফোন',addr:'delivery\\s*address|address|ঠিকানা|এড্রেস',track:'tracking(?:\\s*(?:id|no))?|ট্র্যাকিং(?:\\s*আইডি)?',cod:'cod(?:\\s*amount)?|amount|price|total|টাকা'};
function match(l){for(const k in LABELS){const m=new RegExp('^\\s*(?:'+LABELS[k]+')\\s*[:：=\\-–]\\s*(.*)$','i').exec(l);if(m)return [k,m[1].trim()]}}
function split(raw){
  const out=[[]];let has=false;
  raw.split(/\r?\n/).forEach(l=>{
    const sep=/^\s*-{3,}\s*$/.test(l),m=match(l),name=m&&m[0]==='name';
    if(sep||(name&&has)){out.push([]);has=false}
    if(!sep&&l.trim()){out[out.length-1].push(l.trim());if(name)has=true}
  });
  return out.filter(b=>b.length);
}
function parse(lines){
  const d=blank(),rest=[];d.track='';let last='';
  lines.forEach(l=>{
    const m=match(l),n=en(l).replace(/[\s-]/g,'');
    if(m){last=m[0];d[last]=m[1]}
    else if(/^(\+?880|0)?1\d{9}$/.test(n))d.phone=l;
    else if(/^DG[A-Z0-9]{8,}$/i.test(n))d.track=l;
    else if(last==='addr')d.addr+=' '+l;
    else rest.push(l);
  });
  if(!d.name&&rest.length)d.name=rest.shift();
  if(!d.addr)d.addr=rest.join(' ');
  d.phone=phone(d.phone);d.cod=money(d.cod);
  d.track=d.track.replace(/\s/g,'').toUpperCase()||newId();
  return d;
}
const problem=d=>!d.name?'নাম নেই':!/^01\d{9}$/.test(d.phone)?'মোবাইল নম্বর ১১ ডিজিট হয়নি':!d.addr?'ঠিকানা নেই':d.cod===''?'COD টাকা দিন (পেইড হলে 0)':'';
const previous=d=>live().find(r=>r.phone===d.phone&&r.track!==d.track);

function show(){
  const d=items[cur],old=d.phone&&previous(d);
  draw($('cv'),900,d,$('size').value);
  $('count').textContent=(cur+1)+' / '+items.length;
  $('warn').textContent=problem(d);
  $('dup').hidden=!old;
  if(old)$('dupText').textContent=`আগের কাস্টমার: ${old.name}, ${old.addr} (শেষ অর্ডার ${old.made})`;
}
const fill=()=>{KEYS.forEach(k=>$(k).value=items[cur][k]||'');show()};
function ready(){const i=items.findIndex(problem);if(i<0)return true;cur=i;fill();return false}
function remember(count){
  let a=db();
  items.forEach(d=>{
    const old=a.find(x=>d.id?x.id===d.id:x.track===d.track&&x.phone===d.phone);
    const r={...d,id:old?old.id:d.track+'|'+d.phone,made:old?old.made:today(),log:old?old.log:{},size:$('size').value,del:0,dirty:Date.now()};
    if(count)r.log[today()]=(r.log[today()]||0)+1;
    d.id=r.id;a=[r,...a.filter(x=>x.id!==r.id)];
  });
  if(put('hg_db',a))sync();
}

function el(tag,text,parent){const e=document.createElement(tag);e.textContent=text;parent.appendChild(e);return e}
function home(){
  const t=today(),all=db(),a=live(),sum=(l,f)=>l.reduce((s,r)=>s+f(r),0),now=a.filter(r=>r.made===t);
  $('stats').innerHTML='';
  [['আজ প্রিন্ট',sum(all,r=>prints(r,t))],['মোট প্রিন্ট',sum(all,prints)],['আজকের সেল','৳'+sum(now,saleOf)],['মোট সেল','৳'+sum(a,saleOf)],['আজ নতুন স্টিকার',now.length],['মোট স্টিকার',a.length],['মোট কাস্টমার',new Set(a.map(r=>r.phone)).size],['এক্সচেঞ্জ',a.filter(r=>r.tag==='EXCHANGE').length]]
  .forEach(([n,v])=>el('b',v,el('div',n,$('stats'))));
}
const found=()=>{const q=$('search').value.toLowerCase();return live().filter(r=>[r.name,r.phone,r.addr,r.track].join(' ').toLowerCase().includes(q))};
function reorder(r,mode){
  if(r.size)$('size').value=r.size;
  const d=blank();KEYS.forEach(k=>d[k]=r[k]||'');
  if(mode==='again')d.id=r.id;
  else Object.assign(d,{track:newId(),date:today(),cod:'',sale:'',tag:mode==='exchange'?'EXCHANGE':''});
  items=[d];cur=0;location.hash='make';fill();
}
function customers(){
  const box=$('list'),groups={};box.innerHTML='';
  found().forEach(r=>(groups[r.phone]=groups[r.phone]||[]).push(r));
  Object.values(groups).slice(0,100).forEach(g=>{
    const r=g[0],d=el('div','',box);d.className='item';
    el('b',r.name+', '+r.phone,d);
    el('div',`${r.addr}. অর্ডার ${g.length}টি, মোট ৳${g.reduce((s,x)=>s+saleOf(x),0)}`,d);
    el('button','নতুন অর্ডার',d).onclick=()=>reorder(r);
    el('button','আবার প্রিন্ট',d).onclick=()=>reorder(r,'again');
    el('button','এক্সচেঞ্জ',d).onclick=()=>reorder(r,'exchange');
    el('button','নম্বর কপি',d).onclick=()=>copy(r.phone);
    el('button','শেষ অর্ডার মুছুন',d).onclick=()=>{
      if(!confirm(r.name+' এর শেষ অর্ডার মুছবেন?'))return;
      put('hg_db',db().map(x=>x.id===r.id?{...x,del:1,dirty:Date.now()}:x));customers();sync();
    };
  });
  if(!box.children.length)el('p','কোনো কাস্টমার পাওয়া যায়নি।',box);
}
function copy(t){
  const fail=()=>prompt('এখান থেকে কপি করুন',t);
  navigator.clipboard?navigator.clipboard.writeText(t).then(()=>alert('কপি হয়েছে'),fail):fail();
}
const numbers=sep=>copy([...new Set(found().map(r=>r.phone))].join(sep));

const status=t=>$('status').textContent=t;
async function post(body){
  const r=await fetch($('url').value.trim(),{method:'POST',body:JSON.stringify({...body,key:$('key').value})});
  const j=await r.json();if(!j.ok)throw new Error(j.error);return j;
}
async function sync(){
  if(busy||!$('url').value||!$('key').value)return;
  const send=db().filter(r=>r.dirty).slice(0,100);
  if(!send.length)return status('সব তথ্য শিটে সেভ আছে।');
  busy=true;status('সিঙ্ক হচ্ছে...');
  try{
    await post({action:'save',rows:send.map(r=>({...r,total:prints(r)}))});
    const sent=Object.fromEntries(send.map(r=>[r.id,r.dirty]));
    put('hg_db',db().map(r=>{if(sent[r.id]===r.dirty)delete r.dirty;return r}));
    busy=false;sync();
  }catch(e){busy=false;status('সিঙ্ক হয়নি: '+e.message)}
}
async function pull(){
  try{
    status('আনা হচ্ছে...');
    const j=await post({action:'list'}),a=db(),have=new Set(a.map(r=>r.id)),add=j.rows.filter(r=>!have.has(r.id));
    put('hg_db',a.concat(add).sort((x,y)=>y.made.localeCompare(x.made)));status(add.length+'টি রেকর্ড আনা হয়েছে');
  }catch(e){status('আনা যায়নি: '+e.message)}
}

async function connect(){
  if(!navigator.bluetooth)return alert('এই ব্রাউজারে ব্লুটুথ নেই। Android বা কম্পিউটারের Chrome ব্যবহার করুন।');
  try{
    const dev=await navigator.bluetooth.requestDevice({acceptAllDevices:true,optionalServices:[0x18f0,0xff00,'49535343-fe7d-4ae5-8fa9-9fafd205e455','e7810a71-73ae-499d-8c15-faa9aef0c3f2']});
    const g=await dev.gatt.connect();ch=null;
    for(const s of await g.getPrimaryServices())for(const x of await s.getCharacteristics())if(!ch&&(x.properties.write||x.properties.writeWithoutResponse))ch=x;
    if(!ch)throw new Error('প্রিন্ট করার চ্যানেল পাওয়া যায়নি');
    $('printer').textContent='কানেক্ট হয়েছে: '+dev.name;
    dev.addEventListener('gattserverdisconnected',()=>{ch=null;$('printer').textContent='কানেক্ট করা নেই'});
  }catch(e){$('printer').textContent='কানেক্ট হয়নি: '+e.message}
}
function bytes(d){
  const size=$('size').value,cv=mono(d,size,size==='75'?600:400),w=cv.width/8,h=cv.height,p=cv.getContext('2d').getImageData(0,0,cv.width,h).data;
  const tspl=$('lang').value==='tspl',img=new Uint8Array(w*h).fill(tspl?255:0);
  for(let y=0;y<h;y++)for(let x=0;x<cv.width;x++)if(!p[(y*cv.width+x)*4])img[y*w+(x>>3)]^=128>>(x&7);
  const t=s=>[...new TextEncoder().encode(s)];
  return new Uint8Array(tspl?[...t(`SIZE ${size} mm,75 mm\r\nGAP 2 mm,0\r\nCLS\r\nBITMAP 0,0,${w},${h},0,`),...img,...t('\r\nPRINT 1,1\r\n')]
    :[27,64,29,118,48,0,w&255,w>>8,h&255,h>>8,...img,10,10,10]);
}
async function btPrint(){
  if(!ready())return;
  if(!ch){location.hash='settings';return alert('আগে প্রিন্টার কানেক্ট করুন')}
  $('bt').disabled=true;
  try{
    for(const d of items){
      const b=bytes(d);
      for(let i=0;i<b.length;i+=100){
        const part=b.slice(i,i+100);
        ch.properties.writeWithoutResponse?await ch.writeValueWithoutResponse(part):await ch.writeValue(part);
        await new Promise(ok=>setTimeout(ok,10));
      }
    }
    remember(true);
  }catch(e){alert('প্রিন্ট হয়নি: '+e.message)}
  $('bt').disabled=false;
}
async function printAll(){
  if(!ready())return;
  const box=$('printBox'),size=$('size').value;box.innerHTML='';
  for(const d of items){const im=new Image();im.src=mono(d,size,size==='75'?1800:1200).toDataURL();box.appendChild(im);await im.decode()}
  let s=$('page')||el('style','',document.head);s.id='page';s.textContent=`@page{size:${size}mm 75mm;margin:0}`;
  remember(true);window.print();
}
function pdf(){
  if(!ready())return;
  const size=$('size').value,f=[Number(size),75],o=size==='75'?'l':'p',doc=new jspdf.jsPDF({unit:'mm',format:f,orientation:o});
  items.forEach((d,i)=>{if(i)doc.addPage(f,o);doc.addImage(mono(d,size,size==='75'?1800:1200).toDataURL(),'PNG',0,0,f[0],75,undefined,'FAST')});
  doc.save('HiddenGear-'+today()+'.pdf');remember(false);
}
function route(){
  const h=['make','customers','settings'].includes(location.hash.slice(1))?location.hash.slice(1):'home';
  document.querySelectorAll('section').forEach(s=>s.className=s.id===h?'on':'');
  document.querySelectorAll('nav a').forEach(a=>a.className=a.hash==='#'+h?'on':'');
  if(h==='home')home();if(h==='customers')customers();if(h==='make')show();
}
function setLogo(src){if(!src)return;const i=new Image();i.onload=()=>{logo=i;show()};i.src=src}

KEYS.forEach(k=>$(k).oninput=()=>{const v=$(k).value;items[cur][k]=k==='cod'||k==='sale'?money(v):k==='phone'?phone(v):v.trim();show()});
const go=()=>{const b=split($('q').value);if(b.length){items=b.map(parse);cur=0;fill()}};
$('go').onclick=go;$('q').onpaste=()=>setTimeout(go,50);
$('useOld').onclick=()=>{const o=previous(items[cur]);Object.assign(items[cur],{name:o.name,addr:o.addr});fill()};
$('prev').onclick=()=>{cur=(cur+items.length-1)%items.length;fill()};
$('next').onclick=()=>{cur=(cur+1)%items.length;fill()};
$('print').onclick=printAll;$('pdf').onclick=pdf;$('bt').onclick=btPrint;$('connect').onclick=connect;
$('search').oninput=customers;
$('copyLines').onclick=()=>numbers('\n');$('copyComma').onclick=()=>numbers(',');
$('csv').onclick=()=>{
  const cols=['made','name','phone','addr','cod','sale','track','tag'];
  const rows=[cols,...found().map(r=>cols.map(k=>{const v=String(r[k]||'');return /^[=+\-@]/.test(v)?"'"+v:v}))];
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\ufeff'+rows.map(x=>x.map(v=>'"'+v.replace(/"/g,'""')+'"').join(',')).join('\n')],{type:'text/csv'}));
  a.download='customers.csv';a.click();
};
['size','lang','url','key'].forEach(k=>{$(k).value=get('hg_'+k,$(k).value);$(k).onchange=()=>{put('hg_'+k,$(k).value.trim());if(k==='size')show();else sync()}});
$('logo').onchange=e=>{const f=e.target.files[0];if(!f)return;const r=new FileReader();r.onload=()=>{put('hg_logo',r.result);setLogo(r.result)};r.readAsDataURL(f)};
$('sync').onclick=sync;$('pull').onclick=pull;
addEventListener('online',sync);addEventListener('hashchange',route);
items=[blank()];fill();route();sync();setLogo(get('hg_logo',''));
document.fonts.ready.then(()=>Promise.all(['400 40px "Archivo Black"','700 40px "Hind Siliguri"','700 40px "Roboto Mono"'].map(f=>document.fonts.load(f,'Aঅ1')))).then(show,show);
