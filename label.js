// ৭৫×৭৫ স্টিকার, প্রিন্ট এলাকা ৭২×৭২ মিমি = ৫৭৬×৫৭৬ ডট (২০৩ dpi)
const F="Arial,Roboto,'Hind Siliguri',sans-serif";
let logo=null;
function draw(cv,width,d){
  const W=576,M=12,R=W-M,I=W-2*M,k=width/W;
  cv.width=cv.height=width;
  const c=cv.getContext('2d');c.setTransform(k,0,0,k,0,0);
  c.fillStyle='#fff';c.fillRect(0,0,W,W);c.fillStyle=c.strokeStyle='#000';c.lineWidth=3;
  const font=(n,w)=>c.font=(w||700)+' '+n+'px '+F;
  function T(s,x,y,n,max=I,align='left',w){
    font(n,w);const l=c.measureText(s).width;if(l>max)font(Math.floor(n*max/l),w);
    c.textAlign=align;c.fillText(s,x,y);
  }
  const line=y=>c.fillRect(M,y,I,2);
  const date=d.date?new Date(d.date+'T00:00').toLocaleDateString('en-GB',{day:'2-digit',month:'short',year:'numeric'}):'';
  T('HIDDEN GEAR',M,40,40,360);
  T(date,R-4,36,22,160,'right');
  T('Dhanmondi, Dhaka  |  Hotline 09696-372070',M,68,21,I,'left',600);
  T('WhatsApp 01626-785726',M,93,21,I,'left',600);
  line(102);
  const id=d.track.toUpperCase().replace(/[^ -~]/g,'');
  if(id){
    const make=w=>{const b=document.createElement('canvas');JsBarcode(b,id,{format:'CODE128',width:w,height:76,margin:0,displayValue:false});return b};
    const b=make(Math.max(1,Math.min(3,Math.floor((I-20)/make(1).width))));
    c.drawImage(b,Math.round((W-b.width)/2),112);
    T(id,W/2,214,24,I,'center');
  }
  line(224);
  T('SHIP TO',M,250,20);
  if(d.tag)T('['+d.tag+']',R-4,250,22,360,'right');
  T(d.name,M,287,36);
  T(d.phone,M,331,44);
  let n=28,rows;
  for(;;){
    font(n,600);rows=[];let t='';
    d.addr.split(/\s+/).forEach(w=>{const x=t?t+' '+w:w;if(t&&c.measureText(x).width>I){rows.push(t);t=w}else t=x});
    if(t)rows.push(t);
    if(rows.length*n*1.12<=126||n<=21)break;n-=1;
  }
  const max=Math.floor(126/(n*1.12));
  rows.slice(0,max).forEach((t,i)=>T(t+(i===max-1&&rows.length>max?' …':''),M,365+i*n*1.12,n,I,'left',600));
  const paid=d.cod!==''&&Number(d.cod)===0;
  c.strokeRect(M+1,481,I-102,88);
  T(paid?'PAYMENT':'CASH ON DELIVERY',M+16,510,21,I-130);
  T(paid?'PAID':'Tk '+(d.cod||'____'),M+16,558,50,I-130);
  if(id){
    const q=qrcode(0,'M');q.addData(id);q.make();
    const m=q.getModuleCount(),e=Math.floor(88/m),x=R-m*e;
    for(let r=0;r<m;r++)for(let j=0;j<m;j++)if(q.isDark(r,j))c.fillRect(x+j*e,483+r*e,e,e);
  }
}
function mono(d,size,th){
  const cv=document.createElement('canvas');draw(cv,576,d);
  const c=cv.getContext('2d'),im=c.getImageData(0,0,576,576),p=im.data,t=typeof th==='number'&&th<255?th:140;
  for(let i=0;i<p.length;i+=4)p[i]=p[i+1]=p[i+2]=p[i]*.3+p[i+1]*.59+p[i+2]*.11<t?0:255;
  c.putImageData(im,0,0);return cv;
}