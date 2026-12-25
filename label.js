const F="'Hind Siliguri',sans-serif",HF="'Archivo Black',sans-serif";
let logo=null;
function draw(cv,width,d,size){
  const W=size==='75'?1951:1301,H=1951,CX=W/2,L=40,R=W-40,k=width/W;
  cv.width=width;cv.height=Math.round(H*k);
  const c=cv.getContext('2d');
  c.fillStyle='#fff';c.fillRect(0,0,cv.width,cv.height);
  c.setTransform(k*.98,0,0,k*.98,k*W*.01,k*H*.01);
  function T(s,x,y,n,o={}){
    const font=v=>(o.f===HF?'400 ':'700 ')+v+'px '+(o.f||F);
    c.font=font(n);const w=c.measureText(s).width;
    if(o.max&&w>o.max)c.font=font(n*o.max/w);
    c.fillStyle=o.col||'#000';c.textAlign=o.a||'left';c.fillText(s,x,y);
  }
  const box=(x,y,w,h)=>{c.fillStyle='#000';c.fillRect(x,y,w,h)};
  const frame=(y,h)=>{c.strokeStyle='#000';c.lineWidth=9;c.strokeRect(36,y,W-72,h)};
  box(0,0,W,230);
  if(logo){const s=Math.min(1150/logo.width,180/logo.height);c.drawImage(logo,CX-logo.width*s/2,120-logo.height*s/2,logo.width*s,logo.height*s)}
  else T('HIDDEN GEAR',CX,165,125,{f:HF,col:'#fff',a:'center'});
  T('WHATSAPP  01626-785726',CX,310,76,{a:'center',max:W-100});box(0,335,W,7);
  const paid=d.cod!==''&&Number(d.cod)===0;
  T(d.date?new Date(d.date+'T00:00').toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'}).toUpperCase():'',L,417,68,{max:640});
  box(W-501,360,461,76);T(paid?'PREPAID':'COD PARCEL',W-271,417,54,{col:'#fff',a:'center',max:430});
  frame(462,232);
  T(paid?'PAYMENT STATUS':'CASH ON DELIVERY',CX,528,54,{a:'center'});
  T(paid?'PAID':(d.cod||'______')+' TK',CX,665,150,{f:HF,a:'center',max:W-150});
  T(d.name,L,806,108,{max:W-80});
  T(d.phone,L,922,116,{max:W-80});
  box(L,950,W-80,6);
  T('SHIP TO',L,1012,54);
  if(d.tag)T('⚠ '+d.tag,R,1012,54,{a:'right',max:800});
  let n=76,lines;
  for(;;){
    c.font='700 '+n+'px '+F;lines=[];let line='';
    d.addr.split(/\s+/).forEach(w=>{const t=line?line+' '+w:w;if(line&&c.measureText(t).width>W-80){lines.push(line);line=w}else line=t});
    if(line)lines.push(line);
    if(lines.length<=4||n<=52)break;n-=2;
  }
  lines.slice(0,4).forEach((t,i)=>T(t+(i===3&&lines.length>4?' …':''),L,1088+i*n*1.18,n,{max:W-80}));
  frame(1372,272);
  const id=d.track.toUpperCase().replace(/[^ -~]/g,'');
  if(id){
    const b=document.createElement('canvas');
    JsBarcode(b,id,{format:'CODE128',width:4,height:150,margin:0,displayValue:false});
    const bw=Math.min(W-150,b.width*1.5);c.imageSmoothingEnabled=false;c.drawImage(b,CX-bw/2,1394,bw,150);
    T(id,CX,1624,82,{f:"'Roboto Mono',monospace",a:'center',max:W-150});
    const q=qrcode(0,'M');q.addData(id);q.make();const m=q.getModuleCount(),e=255/m;
    for(let r=0;r<m;r++)for(let j=0;j<m;j++)if(q.isDark(r,j))box(L+j*e,1674+r*e,e+.5,e+.5);
  }
  T('HIDDEN GEAR',325,1755,92,{f:HF,max:W-370});
  T('Dhanmondi, Dhaka, Bangladesh',325,1830,56,{max:W-370});
  T('HOTLINE 09696-372070',325,1914,70,{max:W-370});
}
function mono(d,size,width){
  const cv=document.createElement('canvas');draw(cv,width,d,size);
  const c=cv.getContext('2d'),im=c.getImageData(0,0,cv.width,cv.height),p=im.data;
  for(let i=0;i<p.length;i+=4)p[i]=p[i+1]=p[i+2]=p[i]*.3+p[i+1]*.59+p[i+2]*.11<170?0:255;
  c.putImageData(im,0,0);return cv;
}
