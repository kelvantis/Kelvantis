(()=>{
'use strict';
function studioNav(){
 const toggle=document.querySelector('.studio-toggle');
 const nav=document.getElementById('studio-nav');
 const shop=document.getElementById('shopify-info');
 function set(open){
  toggle.setAttribute('aria-expanded',String(open));
  toggle.setAttribute('aria-label',open?'Menu sluiten':'Menu openen');
  nav.classList.toggle('expanded',open);
  if(!open)shop.open=false;
 }
 toggle.addEventListener('click',()=>set(!nav.classList.contains('expanded')));
 document.addEventListener('click',e=>{
  if(!shop.contains(e.target))shop.open=false;
  if(!toggle.contains(e.target)&&(!nav.contains(e.target)||e.target.closest('a')))set(false);
 });
 document.addEventListener('focusin',e=>{
  if(!shop.contains(e.target))shop.open=false;
  if(e.target!==toggle&&!nav.contains(e.target))set(false);
 });
 document.addEventListener('keydown',e=>{
  if(e.key!=='Escape')return;
  if(shop.open){shop.open=false;shop.querySelector('summary').focus()}
  else if(nav.classList.contains('expanded')){set(false);toggle.focus()}
 });
 matchMedia('(max-width: 860px)').addEventListener('change',()=>set(false));
}
studioNav();
const anchors=[[-157,-83.38494,0],[134,148.9022,0]];
const ceiling=410;
const {sin,cos,sqrt,hypot,exp,min,max}=Math;
const clamp=(v,l,h)=>min(h,max(l,v)),mix=(a,b,t)=>a+(b-a)*t;
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
// Axis order Ry * Rz * Rx. Solve the remaining two degrees of freedom
// (bank and height) to keep both cables taut, including during yaw.
function pose(x,z,yaw,pitch){
 let b=0,M,t;
 const sa=sin(yaw),ca=cos(yaw),sp=sin(pitch),cp=cos(pitch);
 for(let n=0;n<6;n++){
  let sb=sin(b),cb=cos(b);
  let u=[ca*cb,sb,-sa*cb],v=[-ca*sb*cp+sa*sp,cb*cp,sa*sb*cp+ca*sp],w=cross(u,v);
  M=[...u,...v,...w];
  let h=anchors.map(([i,j])=>{
    let dx=x+i*u[0]+j*v[0]-i,dz=z+i*u[2]+j*v[2];
    return ceiling-sqrt((ceiling-j)**2-dx**2-dz**2)-u[1]*i-v[1]*j;
  });
  t=[x,(h[0]+h[1])*.5,z];
  if(Math.abs(h[1]-h[0])<1e-8)break;
  b+=(h[1]-h[0])/291;
 }
 return {M,t};
}
function point(s,p){
 return s.t.map((q,i)=>q+p[0]*s.M[i]+p[1]*s.M[i+3]+p[2]*s.M[i+6]);
}
function project(p){
 const a=22*Math.PI/180,e=26*Math.PI/180;
 const X=[cos(a),0,-sin(a)],Z=[sin(a)*cos(e),sin(e),cos(a)*cos(e)],Y=cross(Z,X);
 const q=[p[0]+4,p[1]-2,p[2]],f=3100/(3100-dot(q,Z));
 return [.5+f*dot(q,X)/510,.5-f*dot(q,Y)/408];
}
const silhouette=[[-211,-86],[-193,-103],[-166,-115],[-142,-115],[-118,-110],[-100,-99],[-83,-84],[0,0],[91,89],[115,104],[140,114],[162,115],[183,109],[201,99],[211,89]];
function near(state,x,y){
 const path=silhouette.map(([i,j])=>project(point(state,[i,j,0])));
 let nearest=1;
 for(let k=1;k<path.length;k++){
  const [u,v]=path[k-1],dx=path[k][0]-u,dy=(path[k][1]-v)*.8;
  const f=clamp(((x-u)*dx+(y-v)*.8*dy)/(dx*dx+dy*dy),0,1);
  nearest=min(nearest,hypot(x-u-f*dx,(y-v)*.8-f*dy));
 }
 return nearest;
}
class Lamp{
 constructor(latched=false,reduced=false,random=Math.random){
  this.random=random;this.reduced=reduced;this.latched=latched;
  this.time=0;this.next=11+random()*11;this.dropout=-10;this.presses=[];this.note=-4;
  this.hover=0;this.side=0;this.depth=0;
  this.light=latched||reduced?1:.035;
  this.q=(latched||reduced)?[0,0,0,0]:[5,3,-.014,.016];
  this.v=(latched||reduced)?[0,0,0,0]:[-9,7,.029,-.02];this.lastKick=-3;
 }
 aim(x,y,s){
  this.side=clamp((x-.5)*2.3,-1,1);this.depth=clamp((y-.5)*2,-1,1);this.hover=s;
 }
 press(x=.5,y=.5,now=this.time){
  const t=this.time;
  this.presses=this.presses.filter(a=>now-a<2.2);this.presses.push(now);
  const fifth=this.presses.length>=5;if(fifth){this.note=t;this.presses=[]}
  let mult=clamp((t-this.lastKick)/.9,.13,1);
  if(!this.reduced){
   const f=x<.5?1:-1;
   this.v[0]+=mult*f*68;this.v[1]-=mult*(68+12*(.5-y));
   this.v[2]+=mult*(x-.5)*.64;this.v[3]+=mult*(.14+y*.16);
  }
  this.lastKick=t;this.latched=true;return fifth;
 }
 step(seconds){
  if(seconds<=0)return;
  const N=Math.ceil(seconds*180),dt=seconds/N;
  for(let n=0;n<N;n++){
   const t=this.time+=dt;
   if(this.reduced){this.q.fill(0);this.v.fill(0);this.light=1;continue}
   const target=[this.side*3.2,-2.8,this.side*.061,this.depth*.042];
   const freq=[3.78,4.14,3.54,5.25],drag=[1.11,1.22,1.26,1.78],limit=[29,31,.097,.097];
   for(let j=0;j<4;j++){
    const acc=freq[j]**2*(target[j]*this.hover-this.q[j])-2*drag[j]*this.v[j];
    this.v[j]+=acc*dt;this.q[j]=clamp(this.q[j]+dt*this.v[j],-limit[j],limit[j]);
   }
   if(!this.latched&&t>this.next){
    this.dropout=t;this.next=t+14+this.random()*25;
   }
   const pulse=(x,w)=>exp(-((x/w)**2));
   let low=.23-.184*exp(-t*1.35)+.395*pulse(t-.42,.15)+.25*pulse(t-1.08,.22)-.11*pulse(t-.76,.13);
   low-=.129*pulse(t-this.dropout-.27,.195);
   const goal=this.latched?1:clamp(low+this.hover*.16,.033,.68);
   this.light=mix(this.light,goal,1-exp(-dt*(this.latched?16:21)));
   if(this.light>.9999)this.light=1;
  }
 }
 state(){
  return {...pose(this.q[0],this.q[1],this.q[2]+(this.reduced?0:(this.scroll||0)*.085),this.q[3]),light:this.light,note:this.time-this.note<2.05,latched:this.latched};
 }
 resting(){return this.reduced||(!this.hover&&this.time>3&&this.time-this.lastKick>3&&this.time-this.dropout>1&&this.q.every((v,i)=>Math.abs(v)<[.025,.025,.00018,.00018][i])&&this.v.every((v,i)=>Math.abs(v)<[.09,.09,.00062,.00062][i]))}
}
const VERT="#version 300 es\nprecision highp float;\nlayout(location=0) in vec3 p;\nlayout(location=1) in vec3 normal;\nuniform float extra;\nuniform mat3 R;\nuniform vec3 T;\nuniform int mat;\nout vec3 localPos,worldPos,N0,N;\nout vec2 uv;\nconst vec3 X=vec3(.927183855,0.,-.37460659);\nconst vec3 Z=vec3(.336698,.438371,.833355);\nconst vec3 Y=cross(Z,X);\nconst vec3 focus=vec3(-4.,2.,0.);\nvec3 proj(vec3 s){\n vec3 v=s-focus;\n float dist=3100.-dot(v,Z);\n return vec3(dot(v,X)*3100./255.,dot(v,Y)*3100./204.,dist);\n}\nvoid main(){\n if(mat<0){\n  vec2 a=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);\n  gl_Position=vec4(a,.9999,1.);\n  uv=vec2(a.x,(a.y+1.)*(1.+extra)-1.);localPos=worldPos=N0=N=vec3(0.);\n  return;\n }\n localPos=p*500.;\n worldPos=R*localPos+T;\n N0=normalize(normal);N=R*N0;\n if(mat==4){\n  vec3 pin=localPos.x<0.?vec3(-157.,-83.38494,0.):vec3(134.,148.9022,0.);\n  float t=clamp((localPos.y-pin.y)/(410.-pin.y),0.,1.);\n  vec3 anchor=vec3(pin.x,410.,0.);\n  vec3 moving=R*pin+T;\n  vec3 d=normalize(anchor-moving);\n  vec3 a=normalize(cross(d,vec3(0.,0.,1.))),b=cross(a,d);\n  worldPos=mix(moving,anchor,t)+(localPos.x-pin.x)*a+localPos.z*b;\n  N=N0.x*a+N0.z*b+N0.y*d;\n }\n vec3 pos=proj(worldPos);\n gl_Position=vec4(pos.x,(pos.y-pos.z*extra)/(1.+extra),(pos.z-3100.)*4.,pos.z);\n vec3 orig=proj(localPos);\n uv=.5+vec2(.5,-.5)*orig.xy/orig.z;\n}",FRAG="#version 300 es\nprecision highp float;\nprecision highp int;\nin vec3 localPos,worldPos,N0,N;\nin vec2 uv;\nuniform int mat;\nuniform float light;\nuniform vec3 T;\nuniform mat3 R;\nuniform sampler2D dimMap;\nuniform sampler2D brightMap;\nout vec4 color;\nconst vec3 X=vec3(.927183855,0.,-.37460659);\nconst vec3 Z=vec3(.336698,.438371,.833355);\nconst vec3 Y=cross(Z,X);\nconst vec3 eye=vec3(-4.,2.,0.)+3100.*Z;\nfloat sq(float a){return a*a;}\nfloat bell(vec2 p){return exp(-dot(p,p));}\nfloat card(float a,float mid,float w,float e){return 1.-smoothstep(w-e,w+e,abs(a-mid));}\nfloat environment(vec3 a){\n return .06+.19*max(0.,a.y)+1.85*card(a.x,-.55,.105,.052)*card(a.y,.26,.56,.14)\n +1.4*card(a.y,.71,.07,.053)+2.7*card(a.x,.36,.078,.04)*card(a.y,.12,.6,.18)\n +1.07*card(a.x+.18*a.z,-.24,.035,.024)+.82*card(a.z,-.65,.084,.055);\n}\nvec3 floorLight(){\n vec3 d=normalize(X*(uv.x*255.)+Y*(uv.y*204.)-3100.*Z);\n vec3 ground=eye+d*((-186.-eye.y)/d.y);\n vec3 low=R*vec3(-144.,-122.,0.)+T;\n vec2 p=ground.xz-low.xz+vec2(-144.,0.);\n float rise=clamp((low.y+122.)*.008,-.25,.25);\n float k=1.+rise;\n float s=.39*bell((p+vec2(135,0))/vec2(118.,39.*k))+.125*bell((p-vec2(20,0))/vec2(235.,93.*k))+.084*bell((p+vec2(152,0))/vec2(78.,24.*k));\n float g=1.28*bell((p+vec2(70.,6.))/vec2(114.,33.*k))+.58*bell((p-vec2(27,0))/vec2(180.,57.*k))+.12*bell((p+vec2(150,0))/vec2(54.,15.*k));\n float alpha=(1.-smoothstep(.62,1.,abs(uv.x)))*(1.-smoothstep(.82,1.,abs(uv.y)));\n vec3 base=vec3(250.,250.,248.)/255.;\n vec3 lit=base*(1.-s*.47/k)+mix(vec3(.021,-.004,-.012),vec3(.24,.074,-.068),light)*(g/k);\n lit+=vec3(.028,.009,-.008)*light*bell((p+vec2(65.,0.))/vec2(235.,120.));\n return mix(base,min(lit,vec3(1.)),alpha);\n}\nvoid main(){\n if(mat<0){color=vec4(floorLight(),1.);return;}\n vec3 n=normalize(N),v=normalize(eye-worldPos);\n if(dot(v,n)<0.)n=-n;\n vec3 refl=reflect(-v,n);\n float e=environment(refl+worldPos*.00069);\n float ci=clamp(dot(v,n),0.,1.);\n vec3 col;\n if(mat==0 || mat==5){\n  vec3 orig=texture(dimMap,uv).rgb;\n  vec3 hot=texture(brightMap,uv).rgb;\n  col=mix(orig,hot,light);\n  vec3 prev=reflect(normalize(localPos-eye),normalize(N0));\n  float delta=e-environment(prev+localPos*.00069);\n  float mask=1.-smoothstep(.84,.966,col.b);\n  vec3 tint=mat==5?vec3(.63,.195,.054):vec3(.87,.285,.054);\n  col=mix(tint,col,mask);\n  col+=vec3(1.,.84,.64)*(.05+.055*pow(1.-ci,3.))*max(delta,0.);\n  col+=vec3(.064,.046,.026)*min(delta,0.);\n  col+=vec3(.055,.016,.005)*light*(1.-ci);\n  col+=vec3(.032,.026,.014)*e;\n }else if(mat==1){\n  float fade=.085+.915*pow(ci,.77),soft=clamp(-n.y*.6+.66,0.,1.);\n  vec3 opal=vec3(.86,.739,.64)*(.24+.29*clamp(n.y+.42,0.,1.)+.21*ci);\n  vec3 l=vec3(2.85,1.18,.42)*fade*(.21+.85*soft);\n  vec3 lin=opal+(l*light)+e*(.007+.02*pow(1.-ci,3.));\n  lin=min(lin,vec3(.84))+vec3(.16)*(1.-exp(-5.*max(vec3(0.),lin-.84)));\n  col=pow(lin,vec3(.45455));\n }else{\n  float grain=fract(211.23*localPos.y+sin(28.*localPos.x)*.18);\n  float stripe=sin(atan(n.z,n.x)*6.-localPos.y*3.);\n  vec3 alu=vec3(.24+.43*sqrt(e)+.064*grain+.07*n.y);\n  alu+=vec3(.26,.061,-.024)*max(-refl.y,0.)*(.44+.56*light);\n  col=mat==4?vec3(.31+.19*sqrt(e)+stripe*.065):mat==3?alu*.21:alu;\n }\n color=vec4(col,1.);\n}";
'use strict';
const byId=id=>document.getElementById(id);
function makeRenderer(canvas,images,asset,vert,frag){
 const gl=canvas.getContext('webgl2',{alpha:false,antialias:true,powerPreference:'low-power',depth:true});
 if(!gl)throw Error('WebGL 2 unavailable');
 const prog=gl.createProgram();
 function attach(type,src){
  const shader=gl.createShader(type);
  gl.shaderSource(shader,src);gl.compileShader(shader);
  if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader));
  gl.attachShader(prog,shader);gl.deleteShader(shader);
 }
 attach(gl.VERTEX_SHADER,vert);attach(gl.FRAGMENT_SHADER,frag);
 gl.linkProgram(prog);
 if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(prog));
 gl.useProgram(prog);
 const loc=name=>gl.getUniformLocation(prog,name);
 const extra=loc("extra");const R=loc('R'),T=loc('T'),L=loc('light'),M=loc('mat');
 const bytes=new Uint8Array(asset);
 const len=new DataView(bytes.buffer).getUint32(12,true);
 const doc=JSON.parse(new TextDecoder().decode(bytes.subarray(20,20+len)));
 function useBuffer(id){
  const ac=doc.accessors[id],v=doc.bufferViews[ac.bufferView],offset=len+28+v.byteOffset;
  gl.bindBuffer(v.target,gl.createBuffer());
  gl.bufferData(v.target,bytes.subarray(offset,offset+v.byteLength),gl.STATIC_DRAW);
  return ac.count;
 }
 const meshes=doc.meshes.map(m=>{
  const p=m.primitives[0],vao=gl.createVertexArray();gl.bindVertexArray(vao);
  ['POSITION','NORMAL'].forEach((a,i)=>{
   useBuffer(p.attributes[a]);gl.enableVertexAttribArray(i);
   gl.vertexAttribPointer(i,3,gl.FLOAT,false,0,0);
  });
  return {vao,slot:p.material,count:useBuffer(p.indices)};
 });
 images.forEach((img,i)=>{
  gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,img);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.uniform1i(loc(i?'brightMap':'dimMap'),i);
 });
 gl.enable(gl.DEPTH_TEST);
 let max=1800;
 function resize(){
  const w=Math.min(max,Math.max(1,Math.round(canvas.clientWidth*Math.min(devicePixelRatio||1,2.4))));
  const h=Math.round(w*canvas.clientHeight/Math.max(1,canvas.clientWidth));
  if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
  gl.uniform1f(extra,h/(w*.8)-1);
  gl.viewport(0,0,canvas.width,canvas.height);
 }
 resize();
 return {
  resize,lower(){if(max>910){max=Math.floor(max*.78);resize()}},
  draw({M:matrix,t,light}){
   gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
   gl.uniformMatrix3fv(R,false,matrix);gl.uniform3fv(T,t);gl.uniform1f(L,light);
   gl.bindVertexArray(null);gl.uniform1i(M,-1);gl.drawArrays(gl.TRIANGLES,0,3);
   for(const {vao,slot,count} of meshes){gl.bindVertexArray(vao);gl.uniform1i(M,slot);gl.drawElements(gl.TRIANGLES,count,gl.UNSIGNED_SHORT,0)}
  },
  valid(){return gl.getError()===gl.NO_ERROR}
 };
}
function startLamp(){
 const canvas=byId('glass'),target=byId('object'),note=byId('note');
 const preference=matchMedia('(prefers-reduced-motion: reduce)');
 const localKey='kelvantis:c:v1';
 let saved=false;
 try{saved=sessionStorage.getItem(localKey)==='on'}catch{}
 let lamp=new Lamp(saved,preference.matches);
 let renderer=null,visible=true,frame=0,last=0,alarm=0,tip=0,slow=0,lastHover=0,flat=false;
 const imgs=[byId('off'),byId('on')];
 function status(){
  target.setAttribute('aria-pressed',String(lamp.latched||lamp.reduced));
  target.setAttribute('aria-label',lamp.latched||lamp.reduced?'Geef de lamp een tik':'Zet de lamp aan');
 }
 function stop(){
  cancelAnimationFrame(frame);clearTimeout(alarm);frame=0;alarm=0;last=0;
 }
 function queue(){
  if(!visible||document.hidden||frame)return;
  clearTimeout(alarm);frame=requestAnimationFrame(loop);
 }
 function loop(now){
  frame=0;
  if(!visible||document.hidden)return;
  const dt=last?Math.min((now-last)/1000,.065):1/60;
  last=now;if(flat){imgs[1].style.opacity=(lamp.latched||lamp.reduced)?1:0;last=0;return}lamp.step(dt);
  if(renderer){
   if(dt>.036)slow++;else slow=Math.max(0,slow-1);
   if(slow>14){renderer.lower();slow=0}
   renderer.draw(lamp.state());
  }else imgs[1].style.opacity=lamp.light;
  const slowIdle=lamp.time-lastHover>4.6&&lamp.time-lamp.lastKick>5&&lamp.time-lamp.dropout>1.3;
  if(!lamp.reduced&&(!slowIdle&&!lamp.resting()||lamp.time<2.1&&!lamp.latched)){
   queue();return;
  }
  last=0;
  if(!lamp.latched&&!lamp.reduced){
   const t=lamp.next;
   alarm=setTimeout(()=>{lamp.time=Math.max(lamp.time,t);queue()},Math.max(20,1000*(t-lamp.time)));
  }
 }
 function coords(e){
  const box=target.getBoundingClientRect();
  return [(e.clientX-box.left)/box.width,1-(box.bottom-e.clientY)/(box.width*.8)];
 }
 function hit(e){
  const [x,y]=coords(e),d=near(lamp.state(),x,y);
  return {x,y,d};
 }
 target.addEventListener('pointermove',e=>{
  if(e.pointerType==='touch')return;
  if(flat||lamp.reduced){target.style.cursor=hit(e).d<.1?'pointer':'default';return}
  const {x,y,d}=hit(e);
  const h=clamp(1-(d-.032)/.135,0,1);
  target.style.cursor=d<.094?'pointer':'default';
  if(!h&&!lamp.hover)return;
  lamp.aim(x,y,h*h*(3-2*h));lastHover=lamp.time;queue();
 });
 function leave(){lamp.aim(.5,.5,0);lastHover=lamp.time;queue()}
 target.addEventListener('pointerleave',leave);
 target.addEventListener('pointercancel',leave);
 target.addEventListener('click',e=>{
  let {x,y,d}=e.detail===0?{x:.46,y:.5,d:0}:hit(e);
  if(d>.11)return;
  const fifth=lamp.press(x,y,performance.now()/1000);
  try{sessionStorage.setItem(localKey,'on')}catch{}
  if(fifth){
   clearTimeout(tip);note.textContent='Rustig, hij doet het al.';
   note.classList.add('show');tip=setTimeout(()=>{note.classList.remove('show');note.textContent=''},2050);
  }
  status();queue();
 });
 function restart(latched,reduced){
  stop();clearTimeout(tip);note.classList.remove('show');note.textContent='';
  lamp=new Lamp(latched,reduced);lastHover=0;status();queue();
 }
 preference.addEventListener('change',()=>restart(lamp.latched,preference.matches));
 document.addEventListener('visibilitychange',()=>document.hidden?stop():queue());
 new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;if(visible){scroll();queue()}else stop()}).observe(target);
 new ResizeObserver(()=>{renderer?.resize();queue()}).observe(target);
 function fallback(){
  renderer=null;flat=true;status();target.classList.remove('ready');target.classList.add("flat");
  queue();
 }
 let model;
 function init(){
  try{
   renderer=makeRenderer(canvas,imgs,model,VERT,FRAG);flat=false;status();
   renderer.draw(lamp.state());if(!renderer.valid())throw Error('Graphics unavailable');
   target.classList.remove('flat');target.classList.add('ready');queue();
  }catch(err){console.warn(err);fallback()}
 }
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();fallback()});
 canvas.addEventListener('webglcontextrestored',init);
 status();imgs[1].style.opacity=lamp.light;queue();
 const asset=fetch('/hero/C.glb').then(response=>{if(!response.ok)throw Error('Model unavailable');return response.arrayBuffer()});
 Promise.all([asset,...imgs.map(el=>el.decode())]).then(([bytes])=>{model=bytes;init()}).catch(fallback);
 function scroll(){if(!visible||flat||lamp.reduced||document.hidden)return;lamp.scroll=clamp(window.scrollY/Math.max(1,target.clientHeight),0,1);queue()}
 window.addEventListener('scroll',scroll,{passive:true});scroll();
}
startLamp();
})();
