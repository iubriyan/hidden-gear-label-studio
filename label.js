// কুরিয়ার স্টাইল লেবেল: 203 dpi (১ মিমি = ৮ ডট), কোনো বড় কালো অংশ নেই
const F="Arial,Roboto,'Hind Siliguri',sans-serif";
let logo=null;
function draw(cv,width,d,size){
  const W=Number(size)*8,H=600,M=16,R=W-M,k=width/W;
  cv.width=width;cv.height=Math.round(H*k);
  const c=cv.getContext('2d');
  c.setTransform(k,0,0,k,0,0);
  c.fillStyle='#fff';c.fillRect(0,0,W,H);
  c.fillStyle='#000';c.textBaseline='alphabetic';
  const font=n=>c.font='700 '+n+'px '+F;
  function T(s,x,y,n,max=W-2*M,align='left'){
    font(n);const w=c.measureText(s).width;
    if(w>max)font(Math.floor(n*max/w));
    c.textAlign=align;c.fillText(s,x,y);
  }
  const line=y=>c.fillRect(M,y,W-2*M,2);

  const date=d.date?new Date(d.date+'T00:00').toLocaleDateString('en-GB',{day:'2-digit',month:'short',year:'numeric'}):'';
  T('HIDDEN GEAR',M,44,36,W-180);
  T(date,R,42,22,140,'right');
  T('Dhanmondi, Dhaka. Hotline: 09696-372070',M,72,22);
  T('WhatsApp: 01626-785726',M,98,22);
  line(108);

  const id=d.track.toUpperCase().replace(/[^ -~]/g,'');
  if(id){
    const make=w=>{const b=document.createElement('canvas');JsBarcode(b,id,{format:'CODE128',width:w,height:78,margin:0,displayValue:false});return b};
    const one=make(1),m=Math.max(1,Math.min(3,Math.floor((W-2*M)/one.width))),b=make(m);
    c.drawImage(b,Math.round((W-b.width)/2),118);
    T(id,W/2,224,26,W-2*M,'center');
  }
  line(236);

  T('SHIP TO:',M,264,22);
  if(d.tag)T(d.tag,R,264,22,W-160,'right');
  T(d.name,M,302,36);
  T(d.phone,M,346,42);
  let n=30,rows;
  for(;;){
    font(n);rows=[];let t='';
    d.addr.split(/\s+/).forEach(w=>{const x=t?t+' '+w:w;if(t&&c.measureText(x).width>W-2*M){rows.push(t);t=w}else t=x});
    if(t)rows.push(t);
    if((rows.length-1)*n*1.15<=96||n<=22)break;n-=2;
  }
  const max=Math.floor(96/(n*1.15))+1;
  rows.slice(0,max).forEach((t,i)=>T(t+(i===max-1&&rows.length>max?' …':''),M,380+i*n*1.15,n));
  line(486);

  const paid=d.cod!==''&&Number(d.cod)===0;
  T(paid?'PREPAID':'CASH ON DELIVERY',M,520,24,W-140);
  T(paid?'PAID':'Tk '+(d.cod||'____'),M,576,54,W-140);
  if(id){
    const q=qrcode(0,'M');q.addData(id);q.make();
    const m=q.getModuleCount(),e=Math.floor(90/m),x=R-m*e,y=494;
    for(let r=0;r<m;r++)for(let j=0;j<m;j++)if(q.isDark(r,j))c.fillRect(x+j*e,y+r*e,e,e);
  }
}
// প্রিন্টারের হুবহু ডটে খাঁটি সাদা-কালো ছবি
function mono(d,size){
  const cv=document.createElement('canvas');draw(cv,Number(size)*8,d,size);
  const c=cv.getContext('2d'),im=c.getImageData(0,0,cv.width,cv.height),p=im.data;
  for(let i=0;i<p.length;i+=4)p[i]=p[i+1]=p[i+2]=p[i]*.3+p[i+1]*.59+p[i+2]*.11<160?0:255;
  c.putImageData(im,0,0);return cv;
}