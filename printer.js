// নম্বর বদলাতে হলে শুধু এই দুটো লাইন বদলান
const HOTLINE='0965-8294281';
const WHATSAPP='01626-785726';
// M860 [TSPL] সরাসরি প্রিন্ট। script.js-এর পরে লোড হবে
let sendRaw=null;
const opt=k=>Number($('p_'+k).value)||0;
(()=>{
  $('size').value='75';put('hg_size','75');$('size').hidden=true;
  $('connect').remove();$('printer').remove();
  ['lang','logo'].forEach(i=>$(i).parentElement.remove());
  document.querySelectorAll('#settings h2').forEach(h=>{if(h.textContent!=='Google Sheet')h.remove()});
  const sel=(id,label,list,def)=>`<label>${label}<select id="p_${id}">${list.map(([v,t])=>`<option value="${v}"${v==def?' selected':''}>${t}</option>`).join('')}</select></label>`;
  const num=(id,label,def,step=1)=>`<label>${label}<input id="p_${id}" type="number" step="${step}" value="${def}"></label>`;
  const box=document.createElement('div');
  box.innerHTML='<h2>প্রিন্টার কানেক্ট</h2><button id="cSerial" class="main">ব্লুটুথ (পেয়ার করা M860)</button><div class="two"><button id="cUsb">USB কেবল</button><button id="cBle">ব্লুটুথ BLE</button></div><h2>প্রিন্ট কন্ট্রোল</h2><div class="two">'+
    num('copies','প্রতি লেবেল কত কপি',1)+num('density','কালির ঘনত্ব (0-15)',6)+
    sel('speed','গতি',[[2,'ধীর'],[3,'মাঝারি'],[4,'দ্রুত']],2)+sel('dir','দিক',[[0,'সোজা'],[1,'উল্টো (১৮০°)']],0)+
    num('x','ডানে সরান (mm, মাইনাসে বামে)',0,.5)+num('y','নিচে সরান (mm, মাইনাসে উপরে)',0,.5)+
    num('gap','দুই স্টিকারের ফাঁক (mm)',2,.5)+
    '</div><div class="two"><button id="cal">স্টিকার ক্যালিব্রেট</button><button id="feed">পরের স্টিকারে যান</button></div><button id="self">প্রিন্টারের টেস্ট পেজ</button>';
  $('settings').querySelector('h1').after(box);
  const p=document.createElement('p');p.id='printer';p.textContent='কানেক্ট করা নেই';$('cSerial').before(p);
  box.querySelectorAll('input,select').forEach(e=>{e.value=get('hg_'+e.id,e.value);e.onchange=()=>put('hg_'+e.id,e.value)});
  $('bt').textContent='সরাসরি প্রিন্ট';$('bt').className='main';$('print').className='';$('print').textContent='সাধারণ প্রিন্ট';
  const s=document.createElement('style');s.textContent='@page{size:75mm 75mm;margin:0}';document.head.appendChild(s);
})();

const connected=name=>$('printer').textContent='কানেক্ট হয়েছে: '+name;
const failed=e=>{sendRaw=null;$('printer').textContent='কানেক্ট হয়নি: '+e.message};
async function useSerial(port){
  if(!port.writable)await port.open({baudRate:115200});
  sendRaw=async data=>{const w=port.writable.getWriter();try{await w.write(data)}finally{w.releaseLock()}};
  connected('ব্লুটুথ/সিরিয়াল');
}
$('cSerial').onclick=async()=>{
  if(!navigator.serial)return alert('এই ব্রাউজারে সাপোর্ট নেই। Chrome আপডেট করুন।');
  try{await useSerial(await navigator.serial.requestPort())}catch(e){failed(e)}
};
$('cUsb').onclick=async()=>{
  if(!navigator.usb)return alert('এই ব্রাউজারে USB সাপোর্ট নেই।');
  try{
    const dev=await navigator.usb.requestDevice({filters:[]});await dev.open();
    if(!dev.configuration)await dev.selectConfiguration(1);
    for(const i of dev.configuration.interfaces){
      const out=i.alternate.endpoints.find(e=>e.direction==='out'&&e.type==='bulk');
      if(!out)continue;
      await dev.claimInterface(i.interfaceNumber);
      sendRaw=async data=>{await dev.transferOut(out.endpointNumber,data)};
      return connected(dev.productName||'USB');
    }
    throw new Error('প্রিন্ট চ্যানেল পাওয়া যায়নি');
  }catch(e){failed(e)}
};
$('cBle').onclick=async()=>{
  await connect();
  if(!ch)return;
  sendRaw=async data=>{
    for(let i=0;i<data.length;i+=100){
      const part=data.slice(i,i+100);
      ch.properties.writeWithoutResponse?await ch.writeValueWithoutResponse(part):await ch.writeValue(part);
      await new Promise(ok=>setTimeout(ok,10));
    }
  };
};
navigator.serial&&navigator.serial.getPorts().then(a=>a.length===1&&useSerial(a[0])).catch(()=>{});

const text=s=>new TextEncoder().encode(s);
async function command(cmd){
  if(!sendRaw)return alert('আগে প্রিন্টার কানেক্ট করুন');
  try{await sendRaw(text(cmd+'\r\n'))}catch(e){failed(e)}
}
$('cal').onclick=()=>command(`SIZE 75 mm,75 mm\r\nGAP ${opt('gap')} mm,0 mm\r\nGAPDETECT`);
$('feed').onclick=()=>command('FORMFEED');
$('self').onclick=()=>command('SELFTEST');

// প্রিন্টারের নিজের ফন্ট, বারকোড ও QR। ইংরেজি লেখায় কোনো ছবি পাঠানো হয় না
const ascii=s=>/^[\x20-\x7E]*$/.test(s);
const clean=s=>String(s||'').replace(/"/g,"'").replace(/[\r\n]+/g,' ').replace(/[’‘]/g,"'").trim();
function wrap(s,n){
  const rows=[''];
  s.split(/\s+/).forEach(w=>{
    for(;w;w=w.slice(n)){
      const p=w.slice(0,n),i=rows.length-1,t=rows[i]?rows[i]+' '+p:p;
      if(t.length<=n)rows[i]=t;else rows.push(p);
    }
  });
  return rows;
}
function job(d){
  const parts=[],ox=Math.round(opt('x')*8),oy=Math.round(opt('y')*8);
  const X=x=>Math.max(0,x+ox),Y=y=>Math.max(0,y+oy);
  const cmd=s=>parts.push(text(s+'\r\n'));
  // বাংলা থাকলে শুধু ওই অংশটুকু ছোট ছবি হিসেবে যায়
  function picture(s,y,h,size){
    const cv=document.createElement('canvas');cv.width=552;cv.height=h;
    const c=cv.getContext('2d');c.fillStyle='#fff';c.fillRect(0,0,552,h);
    c.fillStyle='#000';c.font=`600 ${size}px 'Hind Siliguri',sans-serif`;c.textBaseline='top';
    let line='',top=0;
    s.split(/\s+/).forEach(w=>{const t=line?line+' '+w:w;if(line&&c.measureText(t).width>552){c.fillText(line,0,top,552);line=w;top+=size*1.15}else line=t});
    c.fillText(line,0,top,552);
    const p=c.getImageData(0,0,552,h).data,img=new Uint8Array(69*h).fill(255);
    for(let i=0;i<552*h;i++)if(p[i*4]<140)img[i>>3]&=~(128>>(i&7));
    parts.push(text(`BITMAP ${X(12)},${Y(y)},69,${h},0,`),img,text('\r\n'));
  }
  const T=(x,y,f,s,m=1)=>cmd(`TEXT ${X(x)},${Y(y)},"${f}",0,${m},${m},"${s}"`);
  cmd(`SIZE 75 mm,75 mm\r\nGAP ${opt('gap')} mm,0 mm\r\nDENSITY ${opt('density')}\r\nSPEED ${opt('speed')}\r\nDIRECTION ${opt('dir')}\r\nREFERENCE 0,0\r\nCLS`);
  // সব লেখা ও বারকোড প্রিন্টার নিজে আঁকে
  const big=(y,v,x=24)=>cmd(`TEXT ${X(x)},${Y(y)},"3",0,${v.length>16?1:2},2,"${v.slice(0,33)}"`);
  const small=(x,y,v)=>T(x,y,'2',v);
  const name=clean(d.name),addr=clean(d.addr),paid=d.cod!==''&&Number(d.cod)===0;
  const line=y=>cmd(`BAR ${X(8)},${Y(y)},560,3`);
  // ১. হেডার (প্রেরক)
  big(18,'HIDDEN GEAR');
  if(d.date)small(408,34,new Date(d.date+'T00:00').toLocaleDateString('en-GB',{day:'2-digit',month:'short',year:'numeric'}));
  small(24,74,'Dhanmondi, Dhaka  Hotline '+HOTLINE);
  small(24,98,'WhatsApp '+WHATSAPP);
  line(124);
  // ২. প্রাপক
  small(24,136,'SHIP TO:');
  if(d.tag)T(200,134,'3',`** ${clean(d.tag)} **`);
  if(ascii(name))big(160,name);else picture(name,158,50,36);
  big(214,clean(d.phone));
  if(ascii(addr)){
    let f='3',rows=wrap(addr,32),step=28,max=3;
    if(rows.length>3){f='2';rows=wrap(addr,43);step=24;max=4}
    rows.slice(0,max).forEach((r,i)=>T(24,268+i*step,f,r));
  }else picture(addr,268,96,24);
  // ৩. টাকার অংশ (কালো ব্যাকগ্রাউন্ডে সাদা লেখা)
  small(24,398,paid?'PAYMENT:':'CASH ON DELIVERY:');
  big(384,paid?'PAID':'Tk '+clean(d.cod),244);
  cmd(`REVERSE ${X(8)},${Y(374)},560,68`);
  // ৪. বারকোড ও পার্সেল আইডি, দুটোই মাঝখানে
  const id=clean(d.track).toUpperCase().replace(/[^A-Z0-9-]/g,'');
  if(id){
    const b=document.createElement('canvas');JsBarcode(b,id,{format:'CODE128',width:1,margin:0,displayValue:false});
    const n=b.width*2<=528?2:1;
    cmd(`BARCODE ${X(Math.round((576-b.width*n)/2))},${Y(452)},"128",68,0,0,${n},${n},"${id}"`);
    // ফন্ট "2"-এর প্রতিটা অক্ষর ১২ ডট চওড়া
    const m=id.length*24<=540?2:1;
    cmd(`TEXT ${X(Math.round((576-id.length*12*m)/2))},${Y(528)},"2",0,${m},2,"${id}"`);
  }
  // ৫. বাইরের বর্ডার
  cmd(`BOX ${X(8)},${Y(8)},${X(568)},${Y(580)},3`);
  cmd(`PRINT 1,${Math.max(1,opt('copies'))}`);
  const all=new Uint8Array(parts.reduce((s,p)=>s+p.length,0));
  let at=0;parts.forEach(p=>{all.set(p,at);at+=p.length});
  return all;
}
$('bt').onclick=async()=>{
  if(!ready())return;
  if(!sendRaw){location.hash='settings';return alert('আগে প্রিন্টার কানেক্ট করুন')}
  $('bt').disabled=true;
  try{for(const d of items)await sendRaw(job(d));remember(true)}catch(e){failed(e);alert('প্রিন্ট হয়নি: '+e.message)}
  $('bt').disabled=false;
};