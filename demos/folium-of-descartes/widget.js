window.addEventListener('load', function(){
(function(){
'use strict';
const pi=Math.PI, rad=pi/180;
function plot(host,deg,a,lower=false){
 const canvas=host.querySelector('canvas'),ol=host.querySelector('.ol');
 const w=canvas.clientWidth,h=canvas.clientHeight,rect=canvas.getBoundingClientRect(),zx=rect.width/w,zy=rect.height/h,dpr=Math.min(2,devicePixelRatio*Math.max(zx,zy));
 if(!w||!h)return;
 if(canvas.width!==Math.round(w*dpr)||canvas.height!==Math.round(h*dpr)){
  canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);
 }
 const ctx=canvas.getContext('2d'),css=getComputedStyle(host),color=k=>css.getPropertyValue('--'+k).trim();
 const [grid,axis]=['grid','axis'].map(color),[purple,teal,gold,rose,ray,rim]=['c1','c2','c3','rose','ray','w-rim'].map(color);
 ctx.setTransform(canvas.width/w,0,0,canvas.height/h,0,0);ctx.clearRect(0,0,w,h);
 ctx.lineCap=ctx.lineJoin='round';


 const t=Math.tan(deg*rad),pole=Math.abs(deg+45)<1e-8,vertical=Math.abs(deg)>=90;
 const scale=Math.min(w,h)/4.55,mid=w/2+.12*scale,base=h/2-.12*scale;
 const Q=(x,y)=>[mid+x*scale,base-y*scale],O=Q(0,0);
 function F(d){
   const u=Math.tan(d*rad),x=3*u/(1+u**3);return Q(x,u*x)
 }
 canvas.geometry={mid,base,scale};
 const obstacles=[];
 function path(points,col,width=1,dash=[],solid=true){
  ctx.beginPath();for(const p of points)ctx.lineTo(...p);
  ctx.lineWidth=width;ctx.strokeStyle=col;ctx.setLineDash(dash);ctx.stroke();ctx.setLineDash([]);
  if(solid)for(let i=1;i<points.length;i++){
   const [x,y]=points[i-1],[b,d]=points[i],n=Math.ceil(Math.hypot(b-x,d-y)/4)||1;
   for(let j=0;j<n;j++)obstacles.push([x+(b-x)*j/n,y+(d-y)*j/n,width/2]);
  }
 }
 function disk(p,r,fill,stroke,sw=1.6){
  ctx.beginPath();ctx.arc(...p,r,0,2*pi);ctx.fillStyle=fill;ctx.fill();
  if(stroke){ctx.lineWidth=sw;ctx.strokeStyle=stroke;ctx.stroke()}
 }
 const seq=(a,b,n,fn)=>Array.from({length:n+1},(_,i)=>fn(a+(b-a)*i/n));
 function node(p,col,r=4){disk(p,r+4,col+'30');disk(p,r,col,rim);obstacles.push([...p,r+4])}
 const boxes=[],used=new Set();
 function label(id,tex,x,y,cls='',anchor=null){
  let el=ol.querySelector('[data-id="'+id+'"]');
  if(!el){el=document.createElement('span');el.dataset.id=id;ol.append(el)}
  used.add(el);el.hidden=false;
  if(el.dataset.tex!==tex){el.className='w-kl '+cls;katex.render(tex,el,{output:'html'});el.dataset.tex=tex}
  const box=el.getBoundingClientRect(),dx=box.width/zx/2+1,dy=box.height/zy/2+1;
  x=Math.max(dx+4,Math.min(w-dx-4,x));y=Math.max(dy+4,Math.min(h-dy-4,y));
  let best=Infinity,bx,by;
  function test(b,d){
   const cost=(x-b)**2+(y-d)**2;
   if(cost>=best||b<dx+2||b>w-dx-2||d<dy+2||d>h-dy-2)return;
   if(boxes.some(([m,n,r,v])=>Math.abs(m-b)<r+dx+6&&Math.abs(n-d)<v+dy+5))return;
   for(const [m,n,r] of obstacles)if(Math.abs(m-b)<dx+18+r&&Math.abs(n-d)<dy+18+r)return;
   best=cost;bx=b;by=d;
  }
  test(x,y);
  if(best)for(let r=4;r<w+h&&r*r<best;r+=4)for(let i=-r;i<=r;i+=4){
    test(x+i,y+r);test(x+i,y-r);test(x+r,y+i);test(x-r,y+i);
  }
  if(!isFinite(best))throw Error('label space '+tex);
  boxes.push([bx,by,dx,dy]);
  el.style.left=(bx-dx+1)+'px';el.style.top=(by-dy+1)+'px';
  if(anchor&&Math.hypot(anchor[0]-bx,anchor[1]-by)>47){
   const m=anchor[0]-bx,n=anchor[1]-by,l=Math.min(1,(dx+4)/Math.abs(m),(dy+4)/Math.abs(n));
   path([[bx+m*l,by+n*l],anchor],axis,1,[2,4],false);
  }
 }

 if(!host.closest('[data-render]')){
  for(let x=mid%32;x<w;x+=32)path([[x,0],[x,h]],grid,.8,[],false);
  for(let y=base%32;y<h;y+=32)path([[0,y],[w,y]],grid,.8,[],false);
 }

 if(!lower){
  const tiny=h<270;
  path([[10,base],[w-10,base]],axis,1.3);
  path([[mid,10],[mid,h-10]],axis,1.3);
  path([Q(-1.72,-1.72),Q(1.95,1.95)],axis,1.3,[3,5]);
  path([Q(-2.16,1.16),Q(1.16,-2.16)],rose,1.9,[7,5]);
  const leaf=seq(0,90,160,F);
  const wash=ctx.createLinearGradient(...O,...Q(1.5,1.5));
  wash.addColorStop(0,teal+'0b');wash.addColorStop(1,teal+'44');
  ctx.beginPath();for(const p of leaf)ctx.lineTo(...p);ctx.fillStyle=wash;ctx.fill();
  for(const [points,col] of [[seq(-90,-60,100,F),gold],[seq(-30,0,100,F),purple],[leaf,teal]]){
   ctx.shadowBlur=7;ctx.shadowColor=col+'47';path(points,col,tiny?2.6:3.25);ctx.shadowBlur=0;
  }
  const A=Q(-1,0),B=Q(0,-1),C=Q(1.5,1.5);
  node(A,rose,3);node(B,rose,3);node(C,teal,3.5);
  const sign=deg>-45&&deg<0?-1:1,dx=sign*Math.cos(deg*rad),dy=-sign*Math.sin(deg*rad);
  const reach=Math.min((dx>0?w-15-mid:mid-15)/Math.abs(dx),(dy>0?h-15-base:base-15)/Math.abs(dy));
  const at=(r,z=0)=>[mid+dx*r-dy*z,base+dy*r+dx*z];
  const P=pole?null:F(deg),inside=P&&Math.hypot(P[0]-mid,P[1]-base)<reach-6;
  const len=inside?Math.min(reach,Math.max(scale*1.4,Math.hypot(P[0]-mid,P[1]-base)+22)):reach;
  path([O,at(len)],ray,2);
  path([at(len-8,4),at(len),at(len-8,-4)],ray,2);
  if(pole)path([O,at(-scale*1.8)],ray,1.7,[4,4]);
  if(inside&&t<0&&!vertical){
   const gap=scale*(t+1)**2/(2*(1-t+t*t));
   path([P,[P[0]-gap,P[1]+gap]],rose,2.3);
  }
  node(O,ray,3);
  if(inside)node(P,gold,5.5);
  if(!tiny){
   label('a','(-a,0)',A[0]-44,base+36,'',A);
   label('b','(0,-a)',mid-56,B[1]+28,'',B);
   label('c','(\\tfrac32a,\\tfrac32a)',C[0]-78,C[1]-18,'c2',C);
  }
  if(inside)label('p','P(t)',P[0]+40,P[1]+37,'c3',P);
  if(!tiny)label('sym','y=x',mid-60,base+1.97*scale,'',Q(-1.48,-1.48));
  if(tiny)label('r','y=tx',w-48,base-32,'c1');
 }else{
  const X=d=>61+(w-91)*(d+90)/180,Y=v=>h-94-(v+1)*(h-133)/4;
  function G(d){const k=Math.sin(2*d*rad);return [X(d),Y(3*k/(2-k))]}
  path([[X(-90),16],[X(-90),Y(-1)+16]],axis,1.3);
  path([[X(-90),Y(0)],[w-13,Y(0)]],axis,1.3);
  path([[X(-90),Y(-1)],[w-13,Y(-1)]],rose,1.6,[6,5]);
  path([[X(-90),Y(3)],[X(45),Y(3)]],axis,1,[4,6]);
  for(const [lo,hi,col] of [[-90,-45,gold],[-45,0,purple],[0,90,teal]]){
    const pts=seq(lo,hi,120,G);
    ctx.beginPath();ctx.moveTo(X(lo),Y(0));for(const p of pts)ctx.lineTo(...p);
    ctx.lineTo(X(hi),Y(0));ctx.fillStyle=col+'18';ctx.fill();
    path(pts,col,3.2);path([[X(lo)+4,h-57],[X(hi)-4,h-57]],col,5);
  }
  path([[X(deg),15],[X(deg),h-57]],ray,1.3,[3,5]);
  disk(G(-45),5,rim,rose,2);node(G(45),teal,3);
  if(!pole)node(G(deg),gold,5);
  for(const n of [-1,0,3])label('y'+n,String(n),19,Y(n));
  for(const [d,k] of [[-45,'-1'],[0,'0'],[45,'1']])label('tick'+k,'t='+k,X(d),h-16);
  label('th','\\theta',w-15,h-16,'c1');
 }
 for(const el of ol.children)el.hidden=!used.has(el);
 canvas.audit=()=>[...used].map(el=>{
  const x=parseFloat(el.style.left),y=parseFloat(el.style.top),w=el.offsetWidth,h=el.offsetHeight;
  return Math.min(...obstacles.map(([b,d,r])=>Math.hypot(Math.max(x-b,0,b-x-w),Math.max(y-d,0,d-y-h))-r));
 });
}
const root=document.getElementById('w592p16');
if(!root)return;
if(root.dataset.render){root.plot=plot;return}
const [angle]=root.querySelectorAll('input'),[left,right]=root.querySelectorAll('.w-stage'),btn=root.querySelector('#w592play16');

let playing=!matchMedia('(prefers-reduced-motion: reduce)').matches,visible=false,raf,last;
function draw(){
 if(!window.katex)return;
 const d=+angle.value,t=Math.tan(d*rad),x=3*t/(1+t**3),sum=3*t/(1-t+t*t);
 plot(left,d,1);plot(right,d,1,true);
 root.querySelector('output').value=d.toFixed(1)+'°';
 const fmt=n=>Math.abs(n)<.0005?'0':Math.abs(n)>9999?n.toExponential(2):n.toFixed(3);
 const vals=[Math.abs(d)===90?(d<0?'−∞':'+∞'):fmt(t),d===-45?'无有限点':'('+fmt(x)+', '+fmt(x*t)+')',d===-45?'→ −1':fmt(sum)];
 root.querySelectorAll('.w-chip b').forEach((e,i)=>e.textContent=vals[i]);
 const detail=root.querySelector('.w-gap');
 detail.classList.toggle('near',d>-72&&d<-18);
 detail.querySelector('b').textContent=d===-45?'极限为零':((1+t)**2/(Math.SQRT2*(1-t+t*t))).toPrecision(3);
}
function frame(now){
 if(now-last>=32){
  const d=+angle.value+Math.min(80,now-last)*.012;
  angle.value=d>90?d-180:d;draw();last=now
 }
 raf=requestAnimationFrame(frame);
}
function sync(){
 cancelAnimationFrame(raf);last=performance.now();
 btn.textContent=playing?'暫停':'播放';btn.setAttribute('aria-pressed',String(playing));
 if(visible&&!document.hidden){draw();if(playing)raf=requestAnimationFrame(frame)}
}
btn.onclick=()=>{playing=!playing;sync()};
root.querySelectorAll('[data-angle]').forEach(b=>b.onclick=()=>{angle.value=b.dataset.angle;playing=false;sync()});
angle.oninput=()=>{playing=false;sync()};
const cv=left.querySelector('canvas');

function move(e){
 if(!cv.geometry)return;
 if(e.type==='pointerdown'){cv.setPointerCapture(e.pointerId);playing=false;sync()}
 else if(!cv.hasPointerCapture(e.pointerId))return;
 const rect=cv.getBoundingClientRect(),zx=rect.width/cv.clientWidth,zy=rect.height/cv.clientHeight;
 const {mid,base}=cv.geometry,x=(e.clientX-rect.left)/zx-mid,y=base-(e.clientY-rect.top)/zy;
 if(Math.hypot(x,y)<5)return;
 let d=Math.atan2(y,x)/rad;
 const value=d>90?d-180:d<-90?d+180:d;
 angle.value=Math.abs(value+45)<.12?-45:value;draw();
}
cv.onpointerdown=cv.onpointermove=move;
new IntersectionObserver(([e])=>{visible=e.isIntersecting;sync()}).observe(root);
new ResizeObserver(draw).observe(left);
new MutationObserver(draw).observe(document.documentElement,{attributes:true,attributeFilter:['class','data-theme']});
document.addEventListener('visibilitychange',sync);
matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change',()=>{playing=false;sync()});
let retries=0;
function start(){if(window.katex){draw();document.fonts.ready.then(draw)}else if(++retries<100)setTimeout(start,150)}
start();
})();


});
