window.addEventListener('load', function(){
(function(){
'use strict';
const pi=Math.PI, rad=pi/180;
function plot(host,deg,a,lower=false){
 const canvas=host.querySelector('canvas'),ol=host.querySelector('.ol');
 const w=canvas.clientWidth,h=canvas.clientHeight,dpr=Math.min(2,devicePixelRatio);
 if(!w||!h)return;
 if(canvas.width!==Math.round(w*dpr)||canvas.height!==Math.round(h*dpr)){
  canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);
 }
 const ctx=canvas.getContext('2d'),css=getComputedStyle(host),color=k=>css.getPropertyValue('--'+k).trim();
 const [purple,teal,gold,grid,axis,rim]=['c1','c2','c3','grid','axis','w-rim'].map(color);
 ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,w,h);
 ctx.lineCap=ctx.lineJoin='round';
 const t=deg*rad,s=Math.sin(t),c=Math.cos(t),u=2*c/s,peak=2*s*s;
 const mid=w/2,cy=(h-(lower?56:0))/2;
 const span=host.closest('.gif')?Math.max(3.48,Math.abs(u)*1.12):Math.max(3.12,Math.abs(u)*1.19);
 const scale=Math.min((cy-53)*.96,w/(2*span))*Math.min(1,Math.sqrt(a)*.96);
 const base=cy+scale,X=x=>mid+x*scale,Y=y=>base-y*scale,Q=(x,y)=>[X(x),Y(y)];
 const O=Q(0,0),D=Q(0,2),A=Q(u,2),B=Q(2*s*c,peak),P=Q(u,peak),k=2/Math.sqrt(3);
 const L=(mid-12)/scale,f=x=>8/(4+x*x);
 canvas.geometry={mid,base,scale,P};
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
 const arc=(a,b)=>seq(a,b,Math.ceil((b-a)*scale/2)+1,x=>Q(x,f(x)));
 let gap=host.closest('.gif')?42:scale;while(gap<28)gap*=2;while(gap>64)gap/=2;
 for(let x=mid%gap;x<w-8;x+=gap)path([[x,12],[x,h-12]],grid,.8,[],false);
 for(let y=(host.closest('.gif')?cy:base)%gap;y<h-8;y+=gap)path([[10,y],[w-10,y]],grid,.8,[],false);
 const gradient=ctx.createLinearGradient(0,D[1],0,base);
 gradient.addColorStop(0,purple+'58');gradient.addColorStop(1,teal+'17');
 ctx.beginPath();ctx.moveTo(12,base);for(const p of arc(-L,u))ctx.lineTo(...p);
 ctx.lineTo(P[0],base);ctx.fillStyle=gradient;ctx.fill();
 path([[12,base],[w-12,base]],axis,1.4);
 path([[w-19,base-3],[w-12,base],[w-19,base+3]],axis,1.4);
 path([[mid,D[1]-14],[mid,base+8]],axis,1.2);
 if(!lower){
  disk(Q(0,1),scale,gold+'12');
  path(seq(0,2*pi,150,z=>Q(Math.cos(z),1+Math.sin(z))),gold+'ae',1.6);
  path([D,O],gold,1.7);disk(Q(0,1),2.8,gold);
  path([[12,D[1]],[w-12,D[1]]],axis,1.4);
  path([D,B],gold,1.6,[5,4]);path([A,P,B],teal,1.7,[5,4]);
  path([O,A],teal,2.7);
  const q=Math.min(12,scale*.23,scale*.7*Math.abs(c),scale*.7*s);
  const corner=(i,j)=>[B[0]+q*(-i*c-j*Math.sign(c)*s),B[1]+q*(i*s-j*Math.abs(c))];
  if(q>1)path([corner(1,0),corner(1,1),corner(0,1)],gold,1.6);
  path(seq(0,t,38,z=>Q(.34*Math.cos(z),.34*Math.sin(z))),teal,1.6);
 }else{
  path([P,[P[0],base]],gold,1.7,[4,4]);
  const y=h-55,span=w-64,end=32+span*(1-deg/180);
  path([[32,y],[w-32,y]],grid,10);
  const g=ctx.createLinearGradient(32,0,w-32,0);g.addColorStop(0,teal);g.addColorStop(1,purple);
  path([[32,y],[end,y]],g,9);
  for(let i=0;i<=4;i++)disk([32+i*span/4,y],3,rim);
  disk([end,y],6,gold,rim);
 }
 ctx.shadowBlur=8;ctx.shadowColor=purple+'44';
 if(lower){
  path(arc(-L,-k),teal,3);path(arc(-k,k),purple,3);path(arc(k,L),teal,3);
 }else{
  path(arc(-L,L),purple+'83',2);path(arc(-L,u),purple,3.2);
 }
 ctx.shadowBlur=0;
 function node(p,col,r=4){disk(p,r+4,col+'30');disk(p,r,col,rim);obstacles.push([...p,r+4])}
 for(const i of [-1,1]){
  disk(Q(2*i,1),4,rim,teal,2);
  ctx.save();ctx.translate(...Q(i*k,1.5));ctx.rotate(pi/4);ctx.fillStyle=purple;ctx.fillRect(-4,-4,8,8);
  ctx.strokeStyle=rim;ctx.lineWidth=1.2;ctx.strokeRect(-4,-4,8,8);ctx.restore();
  obstacles.push([...Q(i*k,1.5),6],[...Q(2*i,1),5]);
 }
 node(D,purple);
 if(!lower){node(O,gold);node(B,teal);node(A,teal)}
 node(P,gold,6);
 // Reserve a separate strip for labels on each side of the construction.
 const boxes=[],used=new Set();
 function label(id,tex,x,y,cls='',anchor=null){
  let el=ol.querySelector('[data-id="'+id+'"]');
  if(!el){el=document.createElement('span');el.dataset.id=id;ol.append(el)}
  used.add(el);el.hidden=false;
  if(el.dataset.tex!==tex){el.className='w-kl '+cls;katex.render(tex,el,{output:'html'});el.dataset.tex=tex}
  const dx=el.offsetWidth/2+1,dy=el.offsetHeight/2+1;
  x=Math.max(dx+4,Math.min(w-dx-4,x));y=Math.max(dy+4,Math.min(h-dy-4,y));
  let best=Infinity,bx,by;
  function test(b,d){
   const cost=(x-b)**2+(y-d)**2;
   if(cost>=best||b<dx+2||b>w-dx-2||d<dy+2||d>h-dy-2)return;
   if(boxes.some(([m,n,r,v])=>Math.abs(m-b)<r+dx+6&&Math.abs(n-d)<v+dy+5))return;
   for(const [m,n,r] of obstacles)if(Math.abs(m-b)<dx+17+r&&Math.abs(n-d)<dy+17+r)return;
   best=cost;bx=b;by=d;
  }
  test(x,y);
  if(best)for(let j=dy+3;j<h-dy;j+=5)for(let i=dx+3;i<w-dx;i+=5)test(i,j);
  if(!isFinite(best))throw Error('label space '+tex);
  boxes.push([bx,by,dx,dy]);
  el.style.left=(bx-el.offsetWidth/2)+'px';el.style.top=(by-el.offsetHeight/2)+'px';
  if(anchor&&Math.hypot(anchor[0]-bx,anchor[1]-by)>47){
   const m=anchor[0]-bx,n=anchor[1]-by,l=Math.min(1,(dx+4)/Math.abs(m),(dy+4)/Math.abs(n));
   path([[bx+m*l,by+n*l],anchor],axis,1,[2,4],false);
  }
 }
 if(lower){
  for(let i=0;i<=4;i++)label('n'+i,String(i),32+i*(w-64)/4,h-17,'c1');
  for(const i of [-1,1])label('k'+i,i<0?'120^\\circ':'60^\\circ',X(k*i),D[1]-32,'c1',Q(k*i,1.5));
  label('p','P',P[0]+(u<0?-36:36),D[1]-32,'c3',P);
 }else{
  const sign=c<0?-1:1,top=D[1]-34;
  label('d',deg===90?'D=A=B=P':'D',mid,top-10,'c1');
  label('o','O',mid,base+42,'c3');
  label('diam','2a',mid-sign*Math.max(48,scale*.58),cy,'c3',Q(0,1));
  if(deg!==90){
   label('a','A',A[0],top,'c2',A);
   label('p','P',P[0]+sign*38,P[1]+14,'c3',P);
   label('b','B',B[0],B[1]+40,'c2',B);
  }
  label('line','y=2a',mid-sign*(mid-52),top,'');
 }
 for(const el of ol.children)el.hidden=!used.has(el);
 canvas.audit=()=>[...used].map(el=>{
  const x=parseFloat(el.style.left),y=parseFloat(el.style.top),w=el.offsetWidth,h=el.offsetHeight;
  return Math.min(...obstacles.map(([b,d,r])=>Math.hypot(Math.max(x-b,0,b-x-w),Math.max(y-d,0,d-y-h))-r));
 });
}
const root=document.getElementById('w591p14');
if(!root)return;
if(root.dataset.render){root.plot=plot;return}
const [angle,radius]=root.querySelectorAll('input'),[left,right]=root.querySelectorAll('.w-stage'),btn=root.querySelector('#w591play14');
let playing=false,visible=false,raf,last,dir=-1;
function draw(){
 if(!window.katex)return;
 const d=+angle.value,a=+radius.value,t=d*rad;
 plot(left,d,a);plot(right,d,a,true);
 root.querySelectorAll('output').forEach((e,i)=>e.value=i?a.toFixed(2):d.toFixed(1)+'°');
 root.querySelectorAll('.w-chip b').forEach((e,i)=>e.textContent=[2*a/Math.tan(t),2*a*Math.sin(t)**2,4*(1-d/180)][i].toFixed(3));
}
function frame(now){
 if(now-last>=33){
  let d=+angle.value+dir*Math.min(80,now-last)*.018;
  if(d>=166||d<=14)dir*=-1;
  angle.value=d;draw();last=now;
 }
 raf=requestAnimationFrame(frame);
}
function sync(){
 cancelAnimationFrame(raf);last=performance.now();
 btn.textContent=playing?'暂停':'播放';btn.setAttribute('aria-pressed',String(playing));
 if(visible&&!document.hidden){draw();if(playing)raf=requestAnimationFrame(frame)}
}
btn.onclick=()=>{playing=!playing;sync()};
root.querySelectorAll('[data-angle]').forEach(b=>b.onclick=()=>{angle.value=b.dataset.angle;playing=false;sync()});
angle.oninput=radius.oninput=()=>{playing=false;sync()};
const cv=left.querySelector('canvas');
let drag;
function move(e){
 if(!cv.geometry)return;
 const rect=cv.getBoundingClientRect(),zx=rect.width/cv.clientWidth;
 const {mid,base,scale,P}=cv.geometry,x=(e.clientX-rect.left)/zx,y=(e.clientY-rect.top)/zx;
 if(e.type==='pointerdown'){
  cv.setPointerCapture(e.pointerId);playing=false;sync();
  drag=Math.hypot(x-P[0],y-P[1])<23?{scale}:{};return;
 }
 if(!drag||!cv.hasPointerCapture(e.pointerId))return;
 angle.value=Math.atan2(drag.scale?2*drag.scale:Math.max(0,base-y),x-mid)/rad;draw();
}
cv.onpointerdown=cv.onpointermove=move;cv.onlostpointercapture=()=>drag=null;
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
