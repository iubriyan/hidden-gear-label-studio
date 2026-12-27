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
    num('gap','দুই স্টিকারের ফাঁক (mm)',2,.5)+sel('dark','PDF/সাধারণ প্রিন্টের লেখা',[[110,'পাতলা'],[140,'স্বাভাবিক'],[175,'গাঢ়']],110)+
    '</div><div class="two"><button id="cal">স্টিকার ক্যালিব্রেট</button><button id="feed">পরের স্টিকারে যান</button></div><button id="self">প্রিন্টারের টেস্ট পেজ</button>';
  $('settings').querySelector('h1').after(box);
  const p=document.createElement('p');p.id='printer';p.textContent='কানেক্ট করা নেই';$('cSerial').before(p);
  box.querySelectorAll('input,select').forEach(e=>{e.value=get('hg_'+e.id,e.value);e.onchange=()=>put('hg_'+e.id,e.value)});
  $('bt').textContent='সরাসরি প্রিন্ট';$('bt').className='main';$('print').className='';$('print').textContent='সাধারণ প্রিন্ট';
  const s=document.createElement('style');s.textContent='@media print{#printBox img{width:72mm!important;height:72mm}}@page{size:75mm 75mm;margin:0}';document.head.appendChild(s);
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
  T(12,8,'3','HIDDEN GEAR',2);
  if(d.date)T(424,20,'2',new Date(d.date+'T00:00').toLocaleDateString('en-GB',{day:'2-digit',month:'short',year:'numeric'}));
  T(12,66,'2','Dhanmondi, Dhaka  Hotline 09696-372070');
  T(12,90,'2','WhatsApp 01626-785726');
  cmd(`BAR ${X(12)},${Y(116)},552,2`);
  // বড় লেখা: HIDDEN GEAR-এর ফন্ট; লম্বা হলে চাপা করে
  const big=(y,v)=>cmd(`TEXT ${X(12)},${Y(y)},"3",0,${v.length>17?1:2},2,"${v.slice(0,34)}"`);
  T(12,126,'2','SHIP TO');
  if(d.tag)T(320,126,'2',`[${clean(d.tag)}]`);
  const name=clean(d.name),addr=clean(d.addr);
  if(ascii(name))big(152,name);else picture(name,150,50,36);
  big(208,clean(d.phone));
  if(ascii(addr)){
    let f='3',rows=wrap(addr,34),step=30;
    if(rows.length>4){f='2';rows=wrap(addr,46);step=23}
    rows.slice(0,f==='3'?4:5).forEach((r,i)=>T(12,268+i*step,f,r));
  }else picture(addr,266,118,25);
  const paid=d.cod!==''&&Number(d.cod)===0;
  cmd(`BOX ${X(12)},${Y(392)},${X(452)},${Y(478)},2`);
  T(24,400,'2',paid?'PAYMENT':'CASH ON DELIVERY');
  cmd(`TEXT ${X(24)},${Y(424)},"3",0,2,2,"${paid?'PAID':'Tk '+clean(d.cod)}"`);
  cmd(`BAR ${X(12)},${Y(488)},552,2`);
  const id=clean(d.track).toUpperCase().replace(/[^A-Z0-9-]/g,'');
  if(id){
    cmd(`QRCODE ${X(470)},${Y(393)},M,4,A,0,"${id}"`);
    if($('p_bar').value==='on'){
      const b=document.createElement('canvas');JsBarcode(b,id,{format:'CODE128',width:1,margin:0,displayValue:false});
      const n=b.width*2<=544?2:1;
      cmd(`BARCODE ${X(Math.round((576-b.width*n)/2))},${Y(498)},"128",48,0,0,${n},${n},"${id}"`);
      T(Math.max(12,288-id.length*6),550,'2',id);
    }else T(Math.max(12,288-id.length*8),516,'3',id);
  }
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
const place=()=>[.5+opt('x'),1.5+opt('y')];
$('print').onclick=async()=>{
  if(!ready())return;
  const box=$('printBox'),[x,y]=place();box.innerHTML='';
  for(const d of items)for(let n=0;n<Math.max(1,opt('copies'));n++){
    const im=new Image();im.src=mono(d,'75',opt('dark')).toDataURL();
    im.style.cssText=`margin:${y}mm 0 0 ${x}mm`;box.appendChild(im);await im.decode();
  }
  remember(true);window.print();
};
$('pdf').onclick=()=>{
  if(!ready())return;
  const doc=new jspdf.jsPDF({unit:'mm',format:[75,75]}),[x,y]=place();
  items.forEach((d,i)=>{if(i)doc.addPage([75,75]);doc.addImage(mono(d,'75',opt('dark')).toDataURL(),'PNG',x,y,72,72)});
  doc.save('HiddenGear-'+today()+'.pdf');remember(false);
};

$('p_dir').parentElement.insertAdjacentHTML('afterend','<label>বারকোড<select id="p_bar"><option value="on">চালু (নিচে)</option><option value="off">বন্ধ (শুধু QR)</option></select></label>');
$('p_bar').value=get('hg_p_bar','on');$('p_bar').onchange=()=>put('hg_p_bar',$('p_bar').value);