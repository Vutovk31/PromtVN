'use strict';
const D=JSON.parse(document.getElementById('payload').textContent),F=D.floors,Z=D.zones,G=D.graph,by=new Map(G.nodes.map(n=>[n.id,n])),where=new Map(F.flatMap(f=>f.ids.map(id=>[id,f.number]))),$=id=>document.getElementById(id),pad=n=>String(n).padStart(2,'0');
let floor=1,node=F[0].root,view='building',cut=false,explode=false,walk=false,light=false,quiet=true,linksOn=false,yaw=.64,pitch=.18,zoom=1,walkPos=[0,1.65,0],walkYaw=0,dirty=true,sceneDirty=true,raf=0,boxes=[],markers=[],lastVP=null,drawCount=0,lastMS=0,mapReady=false,mapLoading=false,trace=D.trace,timeMode='replay',step=0,timer=null,liveTrace=null,liveMessage='Нет новых событий. Подключение runtime отсутствует.',evolution=[{name:'rc.16',date:'13.12.2026',note:'Опубликован First Win. Архитектурный граф совпадает с WG02.'},{name:'FW005',date:'14.12.2026',note:'Интервью и импорт снимков. Граф неизменён.'},{name:'WG02',date:'16.12.2026',note:'Warm Graphite & Cobalt / Swarm. Граф неизменён.'},{name:'STI-001',date:'17.12.2026',note:'Локальная 3D-проекция, не production. Граф неизменён.'}];
const canvas=$('scene'),gl=location.hash==="#cpu"?null:canvas.getContext('webgl',{alpha:true,antialias:false,depth:true,preserveDrawingBuffer:true});let program,buffer,loc={},vertexCount=0,verts=[],glError=null;
const V={add:(a,b)=>a.map((v,i)=>v+b[i]),sub:(a,b)=>a.map((v,i)=>v-b[i]),scale:(a,s)=>a.map(v=>v*s),dot:(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0),cross:(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],norm:a=>{let l=Math.hypot(...a)||1;return a.map(x=>x/l)}};
function mul(a,b){let c=new Float32Array(16);for(let j=0;j<4;j++)for(let i=0;i<4;i++)for(let k=0;k<4;k++)c[j*4+i]+=a[k*4+i]*b[j*4+k];return c}
function perspective(f,asp,n,far){let q=1/Math.tan(f/2),m=new Float32Array(16);m[0]=q/asp;m[5]=q;m[10]=(far+n)/(n-far);m[11]=-1;m[14]=2*far*n/(n-far);return m}
function look(eye,t){let z=V.norm(V.sub(eye,t)),x=V.norm(V.cross([0,1,0],z)),y=V.cross(z,x);return new Float32Array([x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,-V.dot(x,eye),-V.dot(y,eye),-V.dot(z,eye),1])}
function transform(m,p){let v=[...p,1];return [0,1,2,3].map(i=>v.reduce((s,x,j)=>s+m[j*4+i]*x,0))}
function rgb(hex){return [1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255)}
function shade(c,k){return c.map(v=>Math.min(1,v*k))}
const colors=()=>light?{slab:'#b4a69a',frame:'#726b77',glass:'#a7b4c6',window:'#e8d1b3',floor:'#d0c1b2',wall:'#e6dcd0',desk:'#9a7561',ground:'#b5aaa0',core:'#898b9b',screen:'#5268a4',chair:'#766a74'}:{slab:'#424550',frame:'#77717e',glass:'#252c3b',window:'#b69a7e',floor:'#55505b',wall:'#686372',desk:'#967761',ground:'#272832',core:'#393c4c',screen:'#8297de',chair:'#464657'};
const faceData=[[[0,0,1],[0,1,1],[1,1,1],[1,0,1],[0,0,1]],[[1,0,0],[1,1,0],[0,1,0],[0,0,0],[0,0,-1]],[[1,0,1],[1,1,1],[1,1,0],[1,0,0],[1,0,0]],[[0,0,0],[0,1,0],[0,1,1],[0,0,1],[-1,0,0]],[[0,1,1],[0,1,0],[1,1,0],[1,1,1],[0,1,0]],[[0,0,0],[0,0,1],[1,0,1],[1,0,0],[0,-1,0]]];
function cube(x,y,z,w,h,d,color,hit=null){let c=typeof color==='string'?rgb(color):color,idx=hit?boxes.length+1:0;boxes.push({id:idx,hit,x,y,z,w,h,d});let m=mats(),kind=color==="#172338"?5:color===m.metal||color===m.bronze?1:color===m.glass||Array.isArray(color)&&h===1.72?2:color===m.wood?3:color===m.lamp?4:0;let pc=[(idx&255)/255,((idx>>8)&255)/255,((idx>>16)&255)/255];for(let f of faceData){let n=f[4],k=.66+.34*Math.max(0,V.dot(n,V.norm([-.4,.85,.6]))),cc=shade(c,k);for(let i of [0,1,2,0,2,3]){let p=f[i];let X=x+(p[0]-.5)*w,Y=y+(p[1]-.5)*h,T=z+(p[2]-.5)*d;
 if(section){
 let cs=section.cs,sn=section.sn;
 [X,T]=[X*cs-T*sn+2.8*Math.sin(Y*.031),X*sn+T*cs];
 }
 verts.push(X,Y,T,cc[0]+(gl?2*kind:0),cc[1],cc[2],...pc)}}}
function beam(a,b,c,th=.12){ // axis-aligned orthogonal conduits, not arbitrary diagonal lines
 let d=V.sub(b,a);if(Math.hypot(...d)<.001)return;let p=V.scale(V.add(a,b),.5);cube(...p,Math.abs(d[0])+th,Math.abs(d[1])+th,Math.abs(d[2])+th,c)}
function dim(f){return [32-f.zone*2.1,24-f.zone*1.45]}
function fy(f){return (f.number-1)*2.25+1.125+(explode?(f.number-floor)*.72:0)}
function towerScene(){let C=colors();cube(0,-.65,0,53,1.2,42,C.ground);cube(0,-.13,0,38,.3,30,C.slab);for(let f of F){let [w,d]=dim(f),y=fy(f),color=Z[f.zone].color,sel=f.number===floor,base=sel?color:C.slab,hit={kind:'floor',floor:f.number};cube(0,y-1.01,0,w+.7,.22,d+.7,base,hit);cube(0,y-.82,0,w,.12,d,C.frame,hit);cube(0,y,0,w*.23,1.7,d*.24,C.core,hit);if(cut){ // open facade; genuine open geometry, not alpha blending
 for(let sign of [-1,1]){cube(sign*(w/2-.25),y,0,.32,1.8,d,C.glass,hit);cube(0,y,-d/2+.13,w,1.8,.25,C.glass,hit)}
 for(let j=0;j<4;j++){let x=(j-1.5)*w/5;cube(x,y-.46,2,w/6,.65,2,sel?color:C.desk,hit)}
 }else{cube(0,y,0,w-.35,1.72,d-.35,sel?shade(rgb(color),.72):C.glass,hit);for(let j=0;j<8;j++){let x=(j-3.5)*w/8;for(let z of [-d/2,d/2])cube(x,y,z,w/9,.92,.12,(sel||((f.number+j*3)%7<3))?C.window:C.core,hit)}for(let j=0;j<5;j++){let z=(j-2)*d/5;for(let x of [-w/2,w/2])cube(x,y,z,.12,.92,d/6,sel||((f.number+j)%5<2)?C.window:C.core,hit)}}
 for(let x of [-w/2,w/2])for(let z of [-d/2,d/2])cube(x,y,z,.24,2.25,.24,C.frame,hit);
 if(f.number===1||F[f.number-2]?.zone!==f.zone){cube(0,y-1.1,0,w+1,.22,d+1,color,hit);let zoneFloors=F.filter(x=>x.zone===f.zone);let middle=zoneFloors[Math.floor(zoneFloors.length/2)];markers.push({p:[w*.76,fy(middle),0],text:Z[f.zone].name,hit});}if(sel){cube(0,y+1.03,0,w+1,.12,d+1,color,hit);markers.push({p:[-w*.76,y,0],text:pad(f.number)+' · '+f.root,hit})}
 }
 let top=F.at(-1),[w,d]=dim(top),y=fy(top)+1.4;cube(0,y,0,w+.35,.5,d+.35,C.frame);cube(0,y+1,0,3,1.6,3,C.core);cube(0,y+3,0,.19,4,.19,C.window);
 if(linksOn){let a=[-17,fy(F[floor-1]),0];for(let e of G.edges.filter(e=>e.from===node||e.to===node)){let f=where.get(e.from===node?e.to:e.from);if(f&&f!==floor){let b=[-17,fy(F[f-1]),0];beam(a,b,'#8798F7',.13);beam([0,a[1],0],a,'#8798F7');beam(b,[0,b[1],0],'#8798F7')}}}
 if(view==='city'){ // placeholders only: no claims of restored external project graphs
 for(let [i,x] of [-32,31].entries()){cube(x,-.25,0,20,.6,26,C.slab);cube(x,5,0,12,10,12,C.glass,{kind:'placeholder'});for(let j=0;j<5;j++)cube(x,j*2+.15,0,12.4,.14,12.4,C.frame,{kind:'placeholder'});markers.push({p:[x,11,0],text:'Резерв '+(i+1),hit:{kind:'placeholder'}})}beam([-32,0,0],[31,0,0],C.frame,.3)}
}
function roomPositions(f){let ids=f.ids,cols=Math.ceil(ids.length/2),out=new Map();ids.forEach((id,i)=>{let side=i<cols?-1:1,j=i%cols;out.set(id,[(j-(cols-1)/2)*5.6,0,side*4.5])});return {out,cols,width:Math.max(12,cols*5.6+2)}}
function interiorScene(){let C=colors(),f=F[floor-1],{out,width}=roomPositions(f),color=Z[f.zone].color;cube(0,-.2,0,width,.4,15,C.slab);cube(0,.03,0,width,.07,3.5,C.floor);cube(0,1.1,-7.45,width,2.2,.18,C.glass);cube(0,1.1,7.45,width,2.2,.18,C.glass);for(let [id,p] of out){let [x,,z]=p,hit={kind:'room',id},is=id===node,sel=is?color:C.floor;cube(x,.05,z,5.25,.1,5.4,sel,hit);let sign=Math.sign(z);cube(x-2.7,1,z,.16,2,5.5,C.wall,hit);cube(x+2.7,1,z,.16,2,5.5,C.wall,hit);cube(x,.9,z+sign*2.7,5.4,1.8,.15,C.glass,hit);cube(x-.45,.64,z+sign*.5,2.1,.15,1,C.desk,hit);for(let a of [-1,1])cube(x-.45+a*.85,.31,z+sign*.5,.15,.62,.8,C.frame,hit);cube(x-.45,1.03,z+sign*.82,1.1,.65,.13,C.screen,hit);cube(x-.45,.38,z-sign*.65,.7,.18,.7,C.chair,hit);cube(x-.45,.8,z-sign*.98,.7,.75,.12,C.chair,hit);cube(x+1.8,.65,z+sign*1.7,.7,1.3,.75,C.core,hit);if(is||(!walk&&f.ids.length<=20))markers.push({p:[x,2.45,z],text:id,hit});}
 lobby(M,out,width);if(linksOn){for(let e of G.edges.filter(e=>e.from===node||e.to===node)){let other=e.from===node?e.to:e.from;if(out.has(other)){let a=out.get(node),b=out.get(other);let q=[a[0],.16,a[2]],r=[b[0],.16,b[2]];beam(q,[q[0],.16,0],color);beam([q[0],.16,0],[r[0],.16,0],color);beam([r[0],.16,0],r,color)}}}
}
function workspaceScene(){let C=colors(),c=Z[F[floor-1].zone].color,hit={kind:'room',id:node};cube(0,-.25,0,12,.5,10,C.floor);cube(0,1.65,-4.85,12,3.3,.3,C.glass);for(let i=-2;i<=2;i++){cube(i*2.3,1.65,-4.65,.14,3.3,.18,C.frame);cube(i*2.3,1.6,-4.55,1.9,2.2,.05,C.core)}cube(-5.85,1.3,0,.3,2.6,10,C.wall);cube(5.85,1.3,0,.3,2.6,10,C.wall);cube(0,.85,-.8,4.6,.22,1.65,C.desk,hit);for(let x of [-1.9,1.9])cube(x,.42,-.8,.23,.84,1.4,C.frame);for(let x of [-1.35,0,1.35]){cube(x,1.58,-1.3,1.2,.78,.14,C.screen,hit);cube(x,1.01,-1.3,.12,.5,.14,C.frame)}cube(0,.53,.65,.95,.2,.95,C.chair,hit);cube(0,1.02,1.05,.95,.9,.16,C.chair,hit);cube(0,.24,.65,.18,.5,.18,C.frame);cube(3.8,1.2,-3,1.8,2.4,.8,C.core);for(let j=0;j<5;j++)cube(3.8,.45+j*.4,-2.55,1.55,.1,.08,c);cube(-3.8,.45,1.6,2.2,.9,1.4,C.chair);cube(-3.8,1,2.15,2.2,1.1,.3,C.chair);cube(0,3.1,-3.9,8,.07,.18,C.window);markers.push({p:[0,2.45,-.8],text:node,hit})}
function setup(){if(!gl){$('engine').textContent=soft?'CPU 3D · depth buffer':'3D недоступен';return}function shader(type,src){let s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s}gl.getExtension('OES_standard_derivatives');program=gl.createProgram();gl.attachShader(program,shader(gl.VERTEX_SHADER,"attribute vec3 aPos,aColor,aPick;\nuniform mat4 uVP;\nvarying highp vec3 pos,col,ident;\nvarying highp float mat;\nvoid main(){\n gl_Position=uVP*vec4(aPos,1.);\n pos=aPos;ident=aPick;mat=floor(aColor.r*.5);\n col=vec3(aColor.r-2.*mat,aColor.gb);\n}\n"));gl.attachShader(program,shader(gl.FRAGMENT_SHADER,"#extension GL_OES_standard_derivatives : enable\nprecision highp float;\nvarying highp vec3 pos,col,ident;\nvarying highp float mat;\nuniform bool uPick;\nuniform vec3 eye;\nuniform float exposure,studio;\nuniform float daylight;\nfloat rnd(vec2 p){\n vec3 q=fract(vec3(p.xyx)*vec3(.1031,.103,.0973));\n q+=dot(q,q.yzx+33.33);\n return fract((q.x+q.y)*q.z);\n}\nfloat cloud(vec2 p){\n vec2 u=fract(p),i=floor(p);u=u*u*(3.-2.*u);\n return mix(mix(rnd(i),rnd(i+vec2(1,0)),u.x),mix(rnd(i+vec2(0,1)),rnd(i+1.),u.x),u.y);\n}\nvec3 world(vec3 d){\n float az=atan(d.x,-d.z),h=d.y+.21*(1.-studio);\n float glow=exp(-abs(h-.025)*9.);\n float sun=length(vec2(az+.31,h-.055));\n vec3 sky=mix(vec3(.022,.046,.104),vec3(.27,.405,.61),clamp(1.-h*3.,0.,1.));\n sky+=vec3(.67,.26,.081)*glow*(.45+.75*exp(-sun*2.));\n vec2 uv=vec2(az*6.,h*42.);\n sky+=.095*(cloud(uv)+.4*cloud(uv*3.)-.72);\n sky+=vec3(1.,.58,.23)*(.56*exp(-sun*12.)+.59*(1.-smoothstep(.012,.014,sun)));\n sky=mix(sky,vec3(.52,.66,.78)+vec3(.45,.32,.18)*glow,daylight*.75);\n for(int j=0;j<4;j++){\n  float i=float(j),sc=40.-i*10.,x=az*sc+i*352.;\n  float id=floor(x),f=fract(x),r=rnd(vec2(id,sc)),v=h+.018+i*.039;\n  float roof=.023+.11*r*r+.065*step(.96,r)-.012*step(.24,abs(f-.5));\n  if(v<roof&&f>.035){\n   vec2 p=vec2(f*10.,v*sc*5.);\n   float a=rnd(floor(p)+id);\n   vec2 b=abs(fract(p)-.5);\n   float lit=step(.78,a)*(1.-smoothstep(.21,.43,b.x))*(1.-smoothstep(.08,.34,b.y));\n   vec3 wall=mix(vec3(.215,.264,.366),vec3(.043,.063,.114),i/3.)*(.68+.43*r+.28*step(.67,f));\n   wall+=vec3(.93,.56,.29)*glow*.21*(1.-i/4.);\n   sky=wall+daylight*.23+lit*mix(vec3(.21,.38,.63),vec3(.99,.65,.32),step(.88,a))*.81;\n  }\n }\n if(h<-.17){\n  vec2 grid=d.xz/max(.01,-h)*4.;\n  vec2 g=abs(fract(grid)-.5);\n  float lane=exp(-55.*min(g.x,g.y));\n  sky=mix(sky,vec3(.058,.072,.104)+.049*rnd(floor(grid*vec2(3.,2.)))+lane*vec3(.29,.17,.08)*(.34+.66*rnd(floor(grid*6.)))+daylight*.19,smoothstep(.17,.245,-h));\n }\n return sky;\n}\n\nvoid main(){\n vec3 N=normalize(cross(dFdx(pos),dFdy(pos)));\n if(uPick){gl_FragColor=vec4(ident,1.);return;}\n vec3 V=normalize(eye-pos), R=reflect(-V,N);\n if(mat>4.5){gl_FragColor=vec4(world(-V),1.);return;}\n float metal=step(.5,mat)*(1.-step(1.5,mat)),glass=step(1.5,mat)*(1.-step(2.5,mat));\n float rough=.73-.42*metal-.59*glass;\n vec3 base=col*col;\n if(mat>2.5&&mat<3.5)base*=.93+.075*sin(pos.z*84.+3.*sin(pos.x*2.+pos.y*17.));\n vec3 sky=mix(vec3(.025,.045,.105),vec3(.41,.34,.32),exp(-abs(R.y-.07)*5.));\n sky+=vec3(.32,.47,.79)*max(R.y,0.);\n float fres=pow(1.-clamp(dot(N,V),0.,1.),5.);\n vec3 F=mix(mix(vec3(.04),base,metal),vec3(1.),fres);\n vec3 L=normalize(vec3(-.65,.77,.48));\n float spec=pow(max(0.,dot(R,L)),2./(rough*rough));\n vec3 c=base*(.62+.69*max(dot(N,L),0.))*(1.-.54*metal)+F*(sky+spec*3.)+glass*sky*.18;\n if(glass>.5){\n  vec3 reflection=world(R);\n  float lit=step(col.b+.065,col.r);\n  c=mix(.023*base+reflection*reflection*(.36+fres)+vec3(.006,.022,.051),vec3(.68,.34,.114)*(.65+.35*sin(pos.y*3.)),lit);\n }\n if(metal>.5)c=c*.48+vec3(.95,.51,.21)*pow(max(dot(R,normalize(vec3(.24,.12,-.91))),0.),18.)*.54;\n if(mat>2.5&&mat<3.5){\n  float grain=cloud(vec2(pos.x*3.+pos.y*32.,pos.z*65.+sin(pos.x*3.)));\n  c*=vec3(1.27,.86,.61)*(.55+.85*grain);\n }\n if(studio>.5){\n  vec3 q=pos-vec3(0.,3.12,-.8);\n  float warm=exp(-.24*dot(q,q));\n  float side=exp(-.65*abs(pos.x+5.55));\n  float pool=exp(-.55*abs(pos.z+3.9));\n  c*=vec3(.51,.59,.78)+vec3(1.9,1.21,.68)*(warm+side+.58*pool);\n  if(pos.y<.12){\n   float desk=length(max(abs(pos.xz-vec2(.14,-.53))-vec2(1.94,.64),0.));\n   c*=1.-.63*exp(-3.*desk)-.29*exp(-distance(pos.xz,vec2(0.,.7))*2.);\n  }\n  float pool2=length((pos.xz-vec2(0.,-.76))*vec2(.4,.94));\n  c+=vec3(.26,.115,.024)*exp(-abs(pool2-1.)*5.)*max(N.y,0.)*smoothstep(.1,1.,pos.y);\n  c+=vec3(.021,.056,.142)*exp(-abs(pos.z+1.38)*2.);\n  c*=.7+.3*smoothstep(0.,.5,5.9-abs(pos.x));\n  if(pos.y<.12)c*=.69+.21*rnd(floor(pos.xz*340.));\n  if(pos.y>.955&&pos.y<.975)c*=.45+.55*smoothstep(.1,.42,length(max(abs(pos.xz-vec2(0.,-.34))-vec2(.61,.16),0.)));\n  if(pos.z< -1.30&&pos.z> -1.39&&pos.y>1.28&&pos.y<2.02&&abs(pos.x)<2.15){\n    vec2 p=vec2(fract(pos.x/1.48+.5),(pos.y-1.29)/.72);\n    c=vec3(.006,.016,.047)+vec3(.018,.067,.165)*p.y;\n    if(p.x<.15)c*=.29;\n    if(p.y>.85)c+=vec3(.02,.049,.1);\n    if(pos.x<-.7){\n      float k=floor(p.y*10.);\n      if(p.y>.21&&p.y<.78&&p.x>.21&&p.x<.85-.22*rnd(vec2(k))&&fract(p.y*10.)<.36)c=vec3(.37,.58,.96);\n    }else if(pos.x<.7){\n      vec2 q=abs(p-vec2(.53,.53));\n      if(q.x<.16&&q.y<.24)c=vec3(.34,.55,.92);\n      if(q.x<.12&&q.y<.19&&fract(p.y*14.)<.48)c=vec3(.02,.068,.12);\n    }else{\n      for(int j=0;j<4;j++){\n       float a=1.57*float(j)+.45;\n       vec2 t=mat2(cos(a),sin(a),-sin(a),cos(a))*(p-vec2(.53,.52));\n       if(abs(t.y)<.012&&t.x>0.&&t.x<.22)c=vec3(.13,.33,.76);\n       if(length(t-vec2(.22,0.))<.044||length(t)<.058)c=vec3(1.,.61,.26);\n      }\n    }\n    if(p.x>.2&&p.x<.88&&p.y<.21&&fract(p.x*14.)<.72)c+=vec3(.18,.26,.43);\n  }\n }\n if(mat>3.5)c=base*vec3(5.,3.6,2.3);\n c*=exposure*(.79+.63*daylight);\n gl_FragColor=vec4(pow(c/(1.+c),vec3(.45455)),1.);\n}\n"));gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));gl.useProgram(program);for(let k of ['aPos','aColor','aPick'])loc[k]=gl.getAttribLocation(program,k);for(let k of ['uVP','uPick','eye','exposure','studio','daylight'])loc[k]=gl.getUniformLocation(program,k);buffer=gl.createBuffer();gl.enable(gl.DEPTH_TEST);gl.disable(gl.CULL_FACE);gl.disable(gl.DITHER);}
function rebuild(){boxes=[];markers=[];verts=[];if(view==='building'||view==='city')premiumTower();else if(view==='floor')premiumFloor();else if(view==='room')premiumRoom();if(gl&&((view==='room'&&walk)||(view==='building'&&!cut)||view==='city')){
 let size=view==='room'?640:1680;
 cube(0,0,0,size,size,size,'#172338');boxes.pop()
 }vertexCount=verts.length/9;if(gl){gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(verts),gl.STATIC_DRAW);for(let [i,k] of ['aPos','aColor','aPick'].entries()){gl.enableVertexAttribArray(loc[k]);gl.vertexAttribPointer(loc[k],3,gl.FLOAT,false,36,i*12)}}sceneDirty=false}
function camera(){let target,dist,eye;let a=canvas.width/Math.max(1,canvas.height);if(walk&&(view==='floor'||view==='room')){eye=walkPos;eyeWorld=eye;target=V.add(eye,[Math.sin(walkYaw),-.10,-Math.cos(walkYaw)]);return mul(perspective(1.12,a,.07,1000),look(eye,target))}if(view==='building'||view==='city'){let lo=fy(F[0])-2,hi=fy(F.at(-1))+6;target=[0,(lo+hi)/2,0];dist=(hi-lo)*1.58/zoom;if(view==='city')dist*=1.18;else if(cut){dist=53/zoom;target=[0,fy(F[floor-1])+2,0]}}else if(view==='floor'){let w=roomPositions(F[floor-1]).width;target=[0,0,0];dist=Math.max(29,w*1.35/Math.max(.65,a),Math.hypot(w,15)*1.2)/zoom}else{target=[0,1,0];dist=16.8/zoom}let p=view==='building'||view==='city'?pitch:Math.max(.42,pitch+.55);target[0]+=panX;target[1]+=panY;eye=V.add(target,[Math.sin(yaw)*Math.cos(p)*dist,Math.sin(p)*dist,Math.cos(yaw)*Math.cos(p)*dist]);eyeWorld=eye;return mul(perspective(.72,a,.1,2000),look(eye,target))}
function paint(pick=false){if(glError||(!gl&&!soft)||view==='map')return;if(sceneDirty)rebuild();let r=canvas.getBoundingClientRect(),d=gl?Math.min(2,Math.max(1.4,devicePixelRatio||1),Math.max(1,Math.sqrt(5600000/(r.width*r.height)))):1;if(!r.width||!r.height)return;let w=Math.round(r.width*d),h=Math.round(r.height*d);if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}lastVP=camera();if(gl){gl.viewport(0,0,w,h);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.uniformMatrix4fv(loc.uVP,false,lastVP);gl.uniform1i(loc.uPick,pick?1:0);gl.uniform1f(loc.daylight,light?1:0);gl.uniform1f(loc.studio,view==='room'?1:0);gl.uniform3fv(loc.eye,eyeWorld);gl.uniform1f(loc.exposure,Number($('exposure').value));gl.drawArrays(gl.TRIANGLES,0,vertexCount)}else if(!pick)softRender(lastVP,w,h);if(!pick){drawCount++;let box=$('markers');box.replaceChildren();for(let m of markers){let p=transform(lastVP,m.p);if(p[3]<=0)continue;let x=p[0]/p[3],y=p[1]/p[3];if(Math.abs(x)> .95||Math.abs(y)>.88)continue;let b=btn(m.text,()=>hitAction(m.hit));b.style.left=(x*.5+.5)*100+'%';b.style.top=(.5-y*.5)*100+'%';box.append(b)}$('metrics').textContent=boxes.length+' объектов · '+(vertexCount/3)+' треуг. · '+(gl?'WebGL':'CPU 3D');}}
function queue(rebuildScene=false){if(rebuildScene)sceneDirty=true;if(document.hidden)return;if(!raf){raf=requestAnimationFrame(()=>{raf=0;let t=performance.now();paint();lastMS=performance.now()-t})}}
function pick(x,y){if(!lastVP||(!gl&&!soft))return;let r=canvas.getBoundingClientRect(),px=Math.max(0,Math.min(canvas.width-1,Math.floor((x-r.left)*canvas.width/r.width))),py=Math.max(0,Math.min(canvas.height-1,Math.floor((y-r.top)*canvas.height/r.height))),id;if(gl){paint(true);let p=new Uint8Array(4);gl.readPixels(px,canvas.height-1-py,1,1,gl.RGBA,gl.UNSIGNED_BYTE,p);id=p[0]+p[1]*256+p[2]*65536;paint()}else id=softIds?.[py*canvas.width+px];let b=boxes[id-1];if(b?.id===id&&b.hit)hitAction(b.hit)}
function hitAction(h){if(h.kind==='display'){if(h.id!==node)jump(h.id);showDisplay(h);return}if(h.kind==='project'){showProject(h.key);return}if(h.kind==='floor')select(h.floor);else if(h.kind==='room')jump(h.id);else if(h.kind==='placeholder')$('viewSub').textContent='Резерв: внешний граф не восстановлен. Функциональность не выдумана.'}
function btn(t,fn,cls=''){let b=document.createElement('button');b.textContent=t;b.onclick=fn;b.className=cls;return b}
function select(f,id){$('displayPanel').hidden=true;floor=Math.max(1,Math.min(66,f));node=id&&where.get(id)===floor?id:F[floor-1].root;walk=false;refresh();if(view==='map')syncMap();queue(true)}
function jump(id){if(where.has(id))select(where.get(id),id)}
function setView(v){v=route(v);cancelFlight();view=v;panX=panY=0;$('displayPanel').hidden=true;walk=false;zoom=1;pitch=.18;yaw=v==='room'?.20:v==='floor'?.31:.52;if(v==='room')pitch=-.18;for(let [id,mode] of [['building','building'],['floor','floor'],['room','room'],['city','city'],['mapBtn','map']])$(id).classList.toggle('active',v===mode);$('map').style.display=v==='map'?'block':'none';canvas.style.display=v==='map'||glError||(!gl&&!soft)?'none':'block';$('overlay').style.display=v==='map'?'none':'block';$('fallback').style.display=(glError||(!gl&&!soft))&&v!=='map'?'block':'none';if(v==='map')syncMap();refresh();tabs();queue(true);easeView()}
function syncMap(){let frame=$('map');if(!mapReady){if(mapLoading)return;mapLoading=true;frame.onload=()=>{mapReady=true;mapLoading=false;try{frame.contentWindow.atlasTowerBridge.subscribe(id=>{if(by.has(id)&&id!==node){floor=where.get(id);node=id;refresh()}});frame.contentWindow.atlasTowerBridge.select(node)}catch(e){$('viewSub').textContent='2D bridge: '+e.message}};let html=JSON.parse($('wg02').textContent);let bridge='<script>window.atlasTowerBridge={select(id){if(!all.has(id))return false;const n=all.get(id);if(n.parent){navigate("methods",n.parent)}else if(n.kind){let found=Object.entries(routeDefs).find(([k,r])=>[r.decision,r.hold,r.yes,r.no].includes(n.id));if(found){routeScenario=found[0];navigate("routes")}else navigate("all")}else navigate("all");inspect(id,true);focusNode(id);return true},subscribe(cb){let last=null;new MutationObserver(()=>{if(selected&&selected!==last){last=selected;cb(selected)}}).observe(document.getElementById("nodes"),{subtree:true,attributes:true,childList:true,attributeFilter:["class"]})},graph:currentSnapshot};<\/script>';frame.srcdoc=html.replace('</body></html>',bridge+'</body></html>');return}try{frame.contentWindow.atlasTowerBridge.select(node)}catch(e){console.warn('2D bridge unavailable',e)}}
function refresh(){titleBar();let f=F[floor-1],z=Z[f.zone],n=by.get(node);$('floorSelect').value=floor;$('down').disabled=floor===1;$('up').disabled=floor===66;$('floorTitle').textContent=pad(floor)+' · '+by.get(f.root).name;$('floorMeta').textContent=z.name+' / '+f.ids.length+' помещений';$('roomSelect').replaceChildren(...f.ids.map(id=>new Option(id+' · '+by.get(id).name,id)));$('roomSelect').value=node;$('rooms').replaceChildren(...f.ids.map(id=>{let b=btn('',()=>jump(id),'room '+(id===node?'active':'')),s=document.createElement('small'),t=document.createElement('strong');s.textContent=id;t.textContent=by.get(id).name;b.append(s,t);return b}));$('nodeTitle').textContent=n.id+' · '+n.name;$('status').textContent=n.status+' / '+(n.sourceStatus||'UNKNOWN');$('rule').textContent=n.rule||'Правило не восстановлено.';$('source').textContent=(n.source||'Источник не подтверждён')+'\n'+(n.anchor||'')+'\n'+(n.revision||'');let es=G.edges.filter(e=>e.from===node||e.to===node);$('links').replaceChildren(...es.map(e=>{let other=e.from===node?e.to:e.from;return btn((e.from===node?'→ ':'← ')+other+' / '+(e.label||e.kind||'связь'),()=>jump(other),'link')}));if(!es.length)$('links').textContent='Нет явных связей.';document.querySelectorAll('.zone').forEach((el,i)=>el.classList.toggle('active',i===f.zone));$('viewLabel').textContent=({building:'L1 / BUILDING',floor:'L3 / FLOOR',room:'L4 / WORKSPACE',city:'L0 / CITY',map:'2D / WG02'})[view];$('viewTitle').textContent=view==='city'?'Atlas City · концепт':view==='building'?'Prompt VN Headquarters':view==='floor'?'Этаж '+pad(floor)+' / '+f.root:view==='room'?n.name:'Atlas WG02';$('viewSub').textContent=view==='building'?`${pad(floor)} / 66 · ${z.name} · ${cut?'открытый фасад':'объёмная модель'}`:view==='city'?'Prompt VN · '+district.size+' внешних графов · локальная проекция':`${node} · ${walk?'камера изнутри':'функциональная геометрия'}`;$('walk').disabled=!['floor','room'].includes(view);$('walk').textContent=walk?'Обзор':'Вид изнутри';$('walkControls').style.display=walk?'inline-flex':'none';$('cut').disabled=!['building','city'].includes(view);$('explode').disabled=$('cut').disabled;$('cut').classList.toggle('active',cut);$('explode').classList.toggle('active',explode);$('scope').textContent='Граф: '+G.head.slice(0,12)+'\nWG02: '+D.baselineSHA.slice(0,12)+'\n30 источников · локальная проекция';}
function setWalk(v){if(!['floor','room'].includes(view))return;walk=v;walkYaw=0;if(view==='floor'){let p=roomPositions(F[floor-1]).out.get(node);walkPos=[p[0],1.65,0];walkYaw=p[2]<0?0:Math.PI}else {walkPos=[1.20,1.65,3.6];walkYaw=-.31};refresh();queue(true)}
function move(a,b){premiumMove(a,b)}
function rot(v){cancelFlight();if(walk)walkYaw+=v;else yaw+=v;queue()}function scale(v){cancelFlight();zoom=Math.max(.45,Math.min(3.5,zoom*v));queue()}
function currentEvents(){if(timeMode==='demo')return Array.from({length:12},(_,i)=>({nodeId:'S'+i,description:'Сценарный этап, не исполнение',status:'SIMULATION'}));if(timeMode==='replay')return trace.steps;if(timeMode==='live')return liveTrace?.steps||[];return evolution}
function pause(){clearInterval(timer);timer=null;$('play').textContent='▶ Пуск'}
function setStep(i,follow=true){let ev=currentEvents();step=Math.max(0,Math.min(i,Math.max(0,ev.length-1)));$('time').max=Math.max(0,ev.length-1);$('time').value=step;$('timeCount').textContent=ev.length?`${step+1} / ${ev.length}`:'0 / 0';let e=ev[step];$('play').disabled=ev.length<2;$('prev').disabled=!step;$('next').disabled=step>=ev.length-1;$('timeTitle').textContent=({demo:'СИМУЛЯЦИЯ · не исполнение',replay:'REPLAY · импортированный отчёт',live:'LIVE · источник не подключён',evolution:'EVOLUTION · версии интерфейса'})[timeMode];if(timeMode==='evolution')$('event').textContent=e.date+' / '+e.name+'\n'+e.note;else if(e){let t=timeMode==='demo'?null:timeMode==='live'?liveTrace:trace;$('event').textContent=(t?'NOT_VERIFIED · '+t.traceId+' · '+t.producer.createdAt+'\n':'')+e.nodeId+' / '+e.status+'\n'+e.description+(t?'\nEvidence: '+(e.evidenceIds||[]).map(id=>{let a=t.evidence.find(v=>v.id===id);return id+(a?' · '+(a.path||'')+' · SHA256 '+a.sha256.slice(0,12)+'…':'')}).join('; '):'');if(follow)jump(e.nodeId)}else $('event').textContent=liveMessage;receiptSummary()}
function changeTime(v){pause();timeMode=v;$('timeMode').value=v;setStep(0,false)}
function validateTrace(t){if(!t||t.schema!=='promptvn.atlas.execution-trace.v1'||t.classification!=='IMPORTED_EXECUTION_CLAIM'||t.verification!=='NOT_VERIFIED'||typeof t.traceId!=='string'||!t.traceId||!t.producer||!Number.isFinite(Date.parse(t.producer.createdAt))||!Array.isArray(t.steps)||!t.steps.length||t.steps.length>5000||!Array.isArray(t.evidence)||typeof t.sourceRevision!=='string')throw Error('Неверный контракт трассировки');let es=new Set();for(let e of t.evidence){if(typeof e.id!=='string'||es.has(e.id)||!/^[a-f0-9]{64}$/i.test(e.sha256||''))throw Error('Некорректное доказательство');es.add(e.id)}let ids=new Set();t.steps.forEach((s,i)=>{if(s.seq!==i+1||!by.has(s.nodeId)||typeof s.id!=='string'||ids.has(s.id)||!['PASS','FAIL','BLOCKED','RUNNING','UNKNOWN','SKIPPED','WAITING','DONE','NOT_RUN','READY','PARTIAL','STOP'].includes(s.status)||typeof s.description!=='string'||!Array.isArray(s.evidenceIds)||s.evidenceIds.some(e=>!es.has(e)))throw Error('Некорректное событие '+(i+1));ids.add(s.id)});return t}
function importTrace(t){validateTrace(t);if(liveTrace){if(liveTrace.traceId!==t.traceId||liveTrace.sourceRevision!==t.sourceRevision||t.steps.length<liveTrace.steps.length||JSON.stringify(t.steps.slice(0,liveTrace.steps.length))!==JSON.stringify(liveTrace.steps)||JSON.stringify(t.evidence.slice(0,liveTrace.evidence.length))!==JSON.stringify(liveTrace.evidence))throw Error('Конфликт снимков. Предыдущие события сохранены. Для другой трассировки перезагрузите локальную страницу.')}liveTrace=t;changeTime('live');setStep(t.steps.length-1);return true}
for(let [i,z] of Z.entries()){let f=F.filter(x=>x.zone===i),b=btn('',()=>select(f[0].number),'zone'),dot=document.createElement('span'),txt=document.createElement('span'),s=document.createElement('small');dot.className='dot';dot.style.background=z.color;txt.textContent=z.name;s.textContent=pad(f[0].number)+'–'+pad(f.at(-1).number)+' · '+f.reduce((a,x)=>a+x.ids.length,0)+' узл.';txt.append(s);b.append(dot,txt);$('zones').append(b)}for(let f of F)$('floorSelect').add(new Option(pad(f.number)+' · '+f.root,f.number));$('floorSelect').onchange=e=>select(+e.target.value);$('roomSelect').onchange=e=>jump(e.target.value);$('up').onclick=()=>select(floor+1);$('down').onclick=()=>select(floor-1);$('enter').onclick=()=>setView('floor');$('building').onclick=()=>setView('building');$('floor').onclick=()=>setView('floor');$('room').onclick=()=>setView('room');$('city').onclick=()=>setView('city');$('mapBtn').onclick=$('locate2d').onclick=$('fallbackMap').onclick=()=>setView('map');$('search').oninput=e=>{let q=e.target.value.trim().toLowerCase();$('results').replaceChildren(...(q?[...by.values()].filter(n=>(n.id+' '+n.name+' '+(n.rule||'')).toLowerCase().includes(q)).slice(0,25).map(n=>btn(n.id+' · '+n.name,()=>{jump(n.id);$('results').replaceChildren();$('search').value=''},'result')):[]))};$('theme').onclick=()=>{light=!light;document.body.classList.toggle('light',light);$('theme').textContent=light?'Тёмная тема':'Светлая тема';queue(true)};$('quiet').onchange=e=>{quiet=e.target.checked;queue()};$('edges').onchange=e=>{linksOn=e.target.checked;queue(true)};$('rotateL').onclick=()=>rot(-.25);$('rotateR').onclick=()=>rot(.25);$('plus').onclick=()=>scale(1.2);$('minus').onclick=()=>scale(1/1.2);$('cut').onclick=()=>{cut=!cut;panX=panY=0;zoom=1;yaw=cut?-.12:.52;pitch=cut?.12:.18;refresh();queue(true)};$('explode').onclick=()=>{explode=!explode;refresh();queue(true)};$('reset').onclick=()=>{cancelFlight();panX=panY=0;zoom=1;yaw=.64;pitch=.18;cut=false;explode=false;walk=false;refresh();queue(true)};$('walk').onclick=()=>setWalk(!walk);$('forward').onclick=()=>move(.5,0);$('back').onclick=()=>move(-.5,0);$('strafeL').onclick=()=>move(0,-.5);$('strafeR').onclick=()=>move(0,.5);$('timeMode').onchange=e=>changeTime(e.target.value);$('time').oninput=e=>{pause();setStep(+e.target.value)};$('prev').onclick=()=>{pause();setStep(step-1)};$('next').onclick=()=>{pause();setStep(step+1)};$('play').onclick=()=>{if(timer){pause();return}if(step===currentEvents().length-1)setStep(0);$('play').textContent='Ⅱ Пауза';timer=setInterval(()=>{if(step>=currentEvents().length-1){pause();return}setStep(step+1)},1100)};$('file').onchange=async e=>{let f=e.target.files[0];try{if(!f||f.size>5e6)throw Error('Максимум 5 МБ JSON');importTrace(JSON.parse(await f.text()))}catch(err){$('event').textContent='Импорт отклонён: '+err.message}finally{e.target.value=''}};
let drag=null;canvas.onpointerdown=e=>{if(e.button!==0)return;cancelFlight();drag={x:e.clientX,y:e.clientY,yaw,pitch,pan:e.shiftKey,px:panX,py:panY,wy:walkYaw};canvas.setPointerCapture(e.pointerId)};canvas.onpointermove=e=>{if(!drag)return;if(walk)walkYaw=drag.wy+(e.clientX-drag.x)*.006;else if(drag.pan){let u=(view==='building'||view==='city'?160:22)/canvas.clientHeight/zoom;panX=drag.px-(e.clientX-drag.x)*u;panY=drag.py+(e.clientY-drag.y)*u}else{yaw=drag.yaw+(e.clientX-drag.x)*.006;pitch=Math.max(-.25,Math.min(.75,drag.pitch+(e.clientY-drag.y)*.003))}queue()};canvas.onpointerup=e=>{if(!drag)return;let click=Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<5;drag=null;if(click)pick(e.clientX,e.clientY)};canvas.onpointercancel=()=>drag=null;canvas.addEventListener('wheel',e=>{e.preventDefault();scale(Math.exp(-e.deltaY*.001))},{passive:false});canvas.onkeydown=e=>{let f=({ArrowLeft:()=>rot(-.15),ArrowRight:()=>rot(.15),ArrowUp:()=>walk?move(.4,0):(pitch=Math.min(.75,pitch+.08),queue()),ArrowDown:()=>walk?move(-.4,0):(pitch=Math.max(-.25,pitch-.08),queue()),w:()=>move(.4,0),s:()=>move(-.4,0),a:()=>move(0,-.4),d:()=>move(0,.4),'+':()=>scale(1.15),'-':()=>scale(1/1.15)})[e.key];if(f){e.preventDefault();f()}};canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();location.hash='cpu';location.reload();glError='WebGL context lost';$('engine').textContent='WebGL потерян';canvas.style.display='none';$('fallback').style.display='block'});new ResizeObserver(()=>queue()).observe($('stage'));
// CPU triangle rasterizer: same geometry, perspective, z-buffer and object IDs as the GPU renderer.
// No canvas painter-order approximation. Near-plane clipping is performed in homogeneous coordinates.
const soft=gl?null:canvas.getContext('2d',{alpha:true});let softIds=null,softDepth=null,softImage=null,softW=0,softH=0;
function softRender(vp,w,h){
 if(!soft)return;
 if(softW!==w||softH!==h){softW=w;softH=h;softImage=soft.createImageData(w,h);softDepth=new Float32Array(w*h);softIds=new Uint32Array(w*h)}
 let rgba=softImage.data;rgba.fill(0);softDepth.fill(Infinity);softIds.fill(0);
 function clip(p){let x=p[0],y=p[1],z=p[2];return [vp[0]*x+vp[4]*y+vp[8]*z+vp[12],vp[1]*x+vp[5]*y+vp[9]*z+vp[13],vp[2]*x+vp[6]*y+vp[10]*z+vp[14],vp[3]*x+vp[7]*y+vp[11]*z+vp[15]]}
 function screen(p){return [(p[0]/p[3]*.5+.5)*w,(.5-p[1]/p[3]*.5)*h,p[2]/p[3]]}
 function near(poly){let out=[];for(let i=0;i<poly.length;i++){let a=poly[i],b=poly[(i+1)%poly.length],da=a[2]+a[3],db=b[2]+b[3],ain=da>=0,bin=db>=0;if(ain)out.push(a);if(ain!==bin){let t=da/(da-db);out.push(a.map((v,j)=>v+(b[j]-v)*t))}}return out}
 function triangle(a,b,c,r,g,bl,id){
 let minx=Math.max(0,Math.ceil(Math.min(a[0],b[0],c[0])-.5)),maxx=Math.min(w-1,Math.floor(Math.max(a[0],b[0],c[0])-.5)),miny=Math.max(0,Math.ceil(Math.min(a[1],b[1],c[1])-.5)),maxy=Math.min(h-1,Math.floor(Math.max(a[1],b[1],c[1])-.5));if(minx>maxx||miny>maxy)return;
 let den=(b[1]-c[1])*(a[0]-c[0])+(c[0]-b[0])*(a[1]-c[1]);if(Math.abs(den)<1e-6)return;
 let du=(b[1]-c[1])/den,dv=(c[1]-a[1])/den;
 for(let y=miny;y<=maxy;y++){let px=minx+.5,py=y+.5,u=((b[1]-c[1])*(px-c[0])+(c[0]-b[0])*(py-c[1]))/den,v=((c[1]-a[1])*(px-c[0])+(a[0]-c[0])*(py-c[1]))/den;for(let x=minx;x<=maxx;x++,u+=du,v+=dv){let t=1-u-v;if(u<-.00001||v<-.00001||t<-.00001)continue;let depth=u*a[2]+v*b[2]+t*c[2],i=y*w+x;if(depth>=softDepth[i]||depth>1)continue;softDepth[i]=depth;softIds[i]=id;let j=i*4;rgba[j]=r;rgba[j+1]=g;rgba[j+2]=bl;rgba[j+3]=255}}
 }
 // All vertices are immutable between scene rebuilds; colors and IDs are flat per triangle.
 for(let i=0;i<verts.length;i+=27){let poly=[clip([verts[i],verts[i+1],verts[i+2]]),clip([verts[i+9],verts[i+10],verts[i+11]]),clip([verts[i+18],verts[i+19],verts[i+20]])];if(poly.every(p=>p[2]+p[3]<0))continue;if(poly.some(p=>p[2]+p[3]<0))poly=near(poly);if(poly.length<3||poly.some(p=>p[3]<=0))continue;let pts=poly.map(screen),r=Math.round(verts[i+3]*255),g=Math.round(verts[i+4]*255),b=Math.round(verts[i+5]*255),id=Math.round(verts[i+6]*255)+(Math.round(verts[i+7]*255)<<8)+(Math.round(verts[i+8]*255)<<16);for(let j=1;j<pts.length-1;j++)triangle(pts[0],pts[j],pts[j+1],r,g,b,id)}
 soft.putImageData(softImage,0,0)
}

// STI-002 presentation-only geometry. Canonical graph and floor mapping are untouched.
// Presentation only. Facade sections rotate around a continuous service core.
let panX=0,panY=0,section=null,eyeWorld=[0,0,0],material=0
function facade(f,w,d,y,hit,M){
 section={w,d,cs:Math.cos((f.number-1)*.009),sn:Math.sin((f.number-1)*.009)}
 if(cut){
  for(let a of [-1,1]) cube(a*2.2,y,-1,.42,2.25,3.8,M.bronze,hit)
  cube(0,y,-1.9,4,2.25,.28,M.blue,hit)
  cube(0,y+.74,0,w*.88,.08,.18,M.lamp,hit)
  return
 }
 for(let a of [-1,1]){
  let x=a*(w*.36-f.number*.018)
  cube(x,y,d/2+.25,.68,2.27,.62,M.bronze,hit)
  cube(x+.33,y,d/2+.57,.06,2.25,.04,M.lamp,hit)
  cube(a*(w/2+.19),y,-d*.29,.41,2.28,1.45,M.metal,hit)
 }
 if(f.number%11===0)for(let i of [0,.28])cube(0,y+.55+i,0,w+1.6,.1,d+1.6,M.bronze,hit)
}
function crown(M,w,d,y){
 for(let i=0;i<16;i++){
  let h=2+9*(1+Math.cos(i*.29))*.5
  cube((i-7.5)*w/18,y+h/2,-2,.38,h,1.5,M.bronze)
  cube((i-7.5)*w/18,y+h,-2,.4,.15,1.52,M.lamp)
 }
 if(!cut&&!explode){ring(0,4.85,14,12,4.4,.22,2.8,M.bronze,null,0,Math.PI);ring(0,4.7,14,11.96,4.36,.06,.16,M.lamp,null,0,Math.PI);
  for(let x of [-9,-4,4,9])cube(x,2.4,14,.45,4.8,1,M.bronze)
  cube(0,4.82,14,22,.36,5,M.metal)
  cube(0,4.59,16.36,21,.09,.18,M.lamp)
  for(let i=0;i<3;i++)cube(0,.29+i*.12,16-i,13-i,.12,1.3,M.stone)
 }
}
function lobby(M,out,width){
 if(floor!==1)return
 for(let [id,[x,,z]] of out){
  let h={kind:'room',id},s=Math.sign(z)
  for(let a of [-1,1]){
   cube(x+a*1.06,1.04,s*1.8,.085,2.08,.18,M.bronze,h)
   cube(x+a*1.15,1.25,s*1.68,.035,1.25,.045,M.lamp,h)
   for(let k=0;k<5;k++)cube(x+a*(1.42+k*.26),.86,s*1.68,.06,1.62,.1,M.wood,h)
  }
  cube(x,2.12,s*1.8,2.24,.08,.2,M.lamp,h)
  cube(x,2.34,s*7.14,5.2,.08,.23,M.lamp,h)
  for(let k=-2;k<=2;k++)cube(x+k,1.31,s*7.2,.07,2.62,.09,M.metal,h)
  for(let k=0;k<6;k++)cube(x-2.2+k*.86,.108,z,.85,.012,5.22,id===node?M.blue:M.wood,h)
 }
 for(let a of [-1,1]){
  let x=a*(width/2-.11)
  cube(x,1.4,0,.18,2.8,3.4,M.dark)
  for(let k of [-1,1])cube(x-a*.15,1.18,k*.59,.1,2.36,1.15,M.metal)
  cube(x-a*.2,2.48,0,.13,.09,2.35,M.lamp)
 }
}
function taskChair(M){
 const graphite='#242835'
 for(let j=0;j<6;j++){
  const y=.69+j*.134
  let width=.39+.054*Math.sin(j*.63)
  cube(0,y,1.12,width*2,.126,.105,graphite)
  for(let side of [-1,1])cube(side*width,y,1.10,.038,.134,.13,M.metal)
 }
 for(let side of [-1,1]){
  cube(side*.29,.86,1.192,.045,.56,.058,M.metal)
  cube(side*.485,.84,.66,.065,.37,.08,M.metal)
  cube(side*.485,1.035,.66,.138,.066,.55,graphite)
  for(let z of [.16,1.14])ring(side*.05,.075,z,.066,.064,.118,.062,graphite)
 }
 cube(0,.62,1.208,.62,.068,.08,M.metal)
 cube(0,.82,1.22,.21,.54,.079,graphite)
 cube(0,1.10,1.24,.26,.026,.05,M.bronze)
 ring(0,.33,.65,.114,.114,.32,.104,M.metal)
}

function studio(M){atelier(M);if(roomType(F[floor-1])!=='meeting')taskChair(M);
 // skyline beyond open bays, desk accessories, padded seating, acoustic wall
 if(!gl)for(let j=-16;j<=16;j++){
  let h=2+3*Math.cos(j*7.87),z=-15-(j*j%7)
  cube(j*1.55,h-6,z,1.47,12,2,j%2?M.glass:M.dark)
  for(let k=0;k<9;k++)cube(j*1.55,h-.3-k*.62,z+1.02,1.14,.055,.05,(j*j+k)%5?M.glassHi:M.lamp)
 }
 for(let j=-8;j<=8;j++)cube(j*.69,.009,0,.681,.016,9.8,M.wood)
 for(let j=0;j<33;j++)cube(-5.73,1.48,-4.65+j*.22,.13,2.96,.09,j%6?M.wood:M.lamp)
 for(let a of [-1,1]){
  cube(a*.52,.74,.65,.07,.44,.08,M.metal)
  cube(a*.52,.98,.65,.13,.08,.65,M.dark)
  cube(0,.13,.65,a===1?1:.09,.09,a===1?.09:1,M.metal)
  cube(a*1.1,.14,-.65,2.2,.025,2.44,'#202332')
 }
 for(let j=0;j<5;j++)cube(0,.73+j*.16,.95,.87,.135,.12,M.dark)
 cube(0,.98,-.34,1.34,.04,.43,M.dark)
 for(let j=0;j<12;j++)for(let k=0;k<4;k++)cube((j-5.5)*.104,1.011,-.47+k*.09,.092,.025,.077,M.metal)
 cube(.93,1,-.32,.18,.08,.26,M.cream)
 for(let j=0;j<4;j++)cube(-1.77,1+j*.074,-.51,.55,.07,.68,[M.blue,M.cream,M.dark,M.wood][j])
 for(let x of [-4.22,-3.18])cube(x,.96,1.65,1,.15,1,M.cream)
 for(let j=0;j<5;j++)cube(5.45,.28+j*.51,-.4,.85,.09,4,M.wood)
 for(let j=0;j<25;j++)cube(5.38,.51+.51*(j%4),-2+(j%7)*.16,.46,.33,.12,[M.blue,M.cream,M.bronze][j%3])
 if(walk){
  cube(0,3.62,0,12,.18,10,M.dark)
  for(let i=-2;i<=2;i++)cube(i*2,3.48,0,.09,.1,8,M.lamp)
 }
}
// Elliptic swept profile. Decorative trim is excluded from the graph.
function ring(x,y,z,rx,rz,h,th,color,hit=null,start=0,end=2*Math.PI,n=40){
 const id=hit?boxes.length+1:0,m=mats()
 boxes.push({id,hit,x,y,z,w:2*rx,h,d:2*rz,trim:true})
 const pc=[(id&255)/255,((id>>8)&255)/255,(id>>16)/255]
 const point=(i,j,k)=>{
  let t=start+(end-start)*i/n
  return [x+(rx-th*j)*Math.cos(t),y+h*(k-.5),z+(rz-th*j)*Math.sin(t)]
 }
 function quad(a,b,c,d,v){
  let col=shade(rgb(color),v)
  if(gl)col[0]+=color===m.lamp?8:color===m.wood?6:2
  for(let pt of [a,b,c,a,c,d])verts.push(...pt,...col,...pc)
 }
 for(let i=0;i<n;i++){
  let a=point(i,0,0),b=point(i+1,0,0),c=point(i+1,0,1),d=point(i,0,1)
  let A=point(i,1,0),B=point(i+1,1,0),C=point(i+1,1,1),D=point(i,1,1)
  quad(a,b,c,d,.77+.22*Math.sin(2*i/n*Math.PI))
  quad(d,c,C,D,1);quad(A,B,b,a,.69);quad(B,A,D,C,.65)
 }
}
function atelier(M){
 // Pendant centered above the workstation; only in first person to keep picking clear.
 if(walk){
  ring(0,2.91,-.76,2.49,1.06,.14,.10,M.bronze)
  ring(0,2.83,-.76,2.48,1.05,.04,.085,M.lamp)
  for(let x of [-2.4,2.4])cube(x,3.2,-.76,.024,.65,.024,M.metal)
 }
 ring(-3.65,.61,.35,.36,.32,.045,.315,M.bronze)
 ring(-3.65,.78,.35,.14,.14,.30,.035,M.cream)
 ring(1.76,1.106,-.55,.135,.135,.28,.023,M.cream)
 ring(1.76,1.196,-.55,.112,.112,.01,.11,M.wood)
 ring(4.55,.26,2.5,.41,.41,.52,.18,M.bronze)
 for(let j=0;j<3;j++){
  ring(4.55,.59+j*.26,2.5,.34-.05*j,.34-.05*j,.16,.13,M.glass)
 }
}

const roomType=f=>f.zone===4?'lab':f.root==='TOOLS'||f.root==='MATS'?'server':f.zone===2?'meeting':f.zone===3?'operations':'office';
const mats=()=>light?{metal:'#837c7c',glass:'#9daec0',glassHi:'#b9c9d3',bronze:'#a47c59',wood:'#a88061',stone:'#d1c3b5',cream:'#e2d8cd',dark:'#535663',blue:'#50689e',lamp:'#f3d4a6'}:{metal:'#6d6f80',glass:'#344455',glassHi:'#53657a',bronze:'#a98160',wood:'#87644e',stone:'#625b62',cream:'#b7a99d',dark:'#282c38',blue:'#758ac2',lamp:'#edc391'};
function premiumTower(){const M=mats(),C=colors();cube(0,-.72,0,60,1.25,48,C.ground);cube(0,-.11,0,43,.35,34,M.stone);cube(0,.12,0,39,.25,30,M.metal);for(let x of [-22,22]){cube(x,.1,0,3,.18,36,M.stone);for(let z of [-13,-6,1,8,15]){cube(x,.45,z,1.7,.7,1.7,M.dark);cube(x,.95,z,1.25,.38,1.25,M.bronze)}}
 for(const f of F){if(view==='building'&&cut&&Math.abs(f.number-floor)>6)continue;let [w,d]=dim(f),y=fy(f),sel=f.number===floor,hit={kind:'floor',floor:f.number},c=Z[f.zone].color;
 facade(f,w,d,y,hit,M);cube(0,y-1.03,0,w+.6,.22,d+.6,sel?c:M.metal,hit);cube(0,y-.86,0,w-.25,.08,d-.25,M.stone,hit);cube(0,y,0,w*.18,1.75,d*.24,M.dark,hit);
 if(!cut){ // framed reflective glazing approximation, not physical transmission
 for(let side of [-1,1]){for(let j=0;j<8;j++){let x=(j-3.5)*w/8,lit=(Math.floor(f.number/2)*5+j*7+side+3)%17<3;let glass=sel?shade(rgb(c),.55):lit?shade(rgb(M.lamp),.72):shade(rgb(M.glass),.82+(j%4)*.095);cube(x,y,side*d/2,w/8-.16,1.72,.09,glass,hit);cube(x-w/16+.03,y,side*(d/2+.055),.085,1.89,.1,M.metal,hit);if(lit||sel)cube(x,y-.68,side*(d/2+.062),w/8-.22,.055,.04,M.lamp,hit)}
 for(let j=0;j<5;j++){let z=(j-2)*d/5;let lit=(f.number+j*3+side+2)%9<2;cube(side*w/2,y,z,.09,1.72,d/5-.16,sel?shade(rgb(c),.58):lit?shade(rgb(M.lamp),.63):shade(rgb(M.glass),.8+j*.045),hit);cube(side*(w/2+.05),y,z-d/10+.03,.1,1.89,.085,M.metal,hit)}}
 }else{for(let x of [-w/2,w/2])cube(x,y,0,.11,1.68,d,M.glass,hit);cube(0,y,-d/2,w,1.68,.11,M.glass,hit);for(let j=0;j<4;j++){let x=(j-1.5)*w/5;cube(x,y-.43,2,w/7,.12,1.4,M.wood,hit);cube(x,y-.11,1.6,w/10,.47,.12,M.blue,hit);cube(x,y-.65,3,.7,.2,.7,C.chair,hit)}}
 for(let x of [-w/2,w/2])for(let z of [-d/2,d/2])cube(x,y,z,.22,2.25,.22,M.bronze,hit);
 if(f.number===1||F[f.number-2]?.zone!==f.zone){cube(0,y-1.12,0,w+1.15,.18,d+1.15,M.bronze,hit);let ff=F.filter(x=>x.zone===f.zone);markers.push({p:[w*.8,fy(ff[Math.floor(ff.length/2)]),0],text:Z[f.zone].name,hit});}
 if(sel){cube(0,y+1.02,0,w+1.1,.14,d+1.1,c,hit);markers.push({p:[-w*.8,y,0],text:pad(f.number)+' · '+f.root,hit})}
 }
 section=null;let top=F.at(-1),[w,d]=dim(top),y=fy(top)+1.35;if(!cut||view==="city"||floor>59){crown(M,w,d,y);cube(0,y,0,w+.5,.48,d+.5,M.bronze);cube(0,y+.65,0,w*.68,.85,d*.65,M.glass);cube(0,y+1.18,0,w*.73,.14,d*.7,M.lamp);cube(0,y+2.8,0,.18,3,.18,M.bronze)}
 if(linksOn){let a=[-18,fy(F[floor-1]),0];for(let e of G.edges.filter(e=>e.from===node||e.to===node)){let f=where.get(e.from===node?e.to:e.from);if(f&&f!==floor){let b=[-18,fy(F[f-1]),0];beam(a,b,'#8798F7',.13);beam([0,a[1],0],a,'#8798F7');beam(b,[0,b[1],0],'#8798F7')}}}
 if(view==='city')cityScene(M);
}
function furniture(x,z,sign,hit,type,detail=false){let M=mats(),C=colors();let sy=.75;const q=(dx,y,dz,w,h,d,c,h2=hit)=>cube(x+dx,y,z+sign*dz,w,h,d,c,h2);
 if(type==='server'){for(let a of [-1.35,.1,1.55]){q(a,1.05,1.25,.9,2.1,.85,M.dark);for(let j=0;j<(detail?8:3);j++)q(a,.26+j*(detail?.22:.52),.79,.73,.065,.035,j%3===0?M.lamp:M.blue)}q(-1.2,.75,-1.2,1.6,.13,.8,M.wood);q(-1.2,1.16,-1.05,1.05,.55,.1,M.blue)}
 else if(type==='meeting'){q(0,.76,.3,3.6,.16,1.35,M.wood);for(let a of [-1.2,0,1.2])for(let b of [-.8,1.35]){q(a,.47,b,.54,.15,.52,C.chair);q(a,.83,b+(b<0?-.22:.22),.54,.65,.1,C.chair)}q(0,1.55,2.48,2.35,1.05,.1,M.blue)}
 else{q(-.45,sy,.55,2.4,.16,1.08,M.wood);for(let a of [-1.4,.5])q(a,.35,.55,.13,.7,.9,M.metal);q(-.45,1.16,.8,1.2,.65,.12,M.blue,{kind:'display',display:'rule',id:hit.id});
 for(let j=0;j<4;j++)q(-.58,1.34-j*.11,.732,.74-j*.09,.024,.018,j?M.glassHi:M.lamp,{kind:'display',display:'rule',id:hit.id});q(-.45,.87,.8,.1,.28,.1,M.metal);q(-.45,.47,-.65,.65,.16,.65,C.chair);q(-.45,.83,-.95,.65,.68,.1,C.chair);q(1.75,.73,1.72,.7,1.46,.8,M.dark);if(type==='lab'||type==='operations'){q(1.55,.9,-.9,.8,.12,1.45,M.stone);q(1.55,1.35,-.9,.12,.74,1.05,M.blue)}}
 if(detail){q(-1.9,.3,-1.95,.48,.6,.48,M.stone);q(-1.9,.85,-1.95,.55,.5,.55,M.bronze);q(0,2.06,1.7,3.9,.045,.16,M.lamp)}
}
function premiumFloor(){let M=mats(),C=colors(),f=F[floor-1],{out,width}=roomPositions(f),color=Z[f.zone].color;cube(0,-.2,0,width,.4,15,M.stone);cube(0,.035,0,width,.07,3.5,M.dark);for(let sign of [-1,1]){cube(0,.07,sign*1.62,width,.06,.08,M.bronze);cube(0,.7,sign*7.43,width,1.4,.13,M.glass);for(let j=0;j<Math.ceil(width/5.6);j++)cube(-width/2+j*5.6,1.05,sign*7.38,.13,2.1,.14,M.metal)}for(let [id,p] of out){let [x,,z]=p,hit={kind:'room',id},sel=id===node,sign=Math.sign(z);cube(x,.05,z,5.25,.1,5.4,sel?shade(rgb(color),.54):M.stone,hit);for(let a of [-1,1]){cube(x+a*2.7,.91,z,.13,1.82,5.5,M.cream,hit);cube(x+a*2.7,1.85,z,.13,.07,5.5,M.metal,hit);cube(x+a*1.88,.72,z-sign*2.72,1.56,1.44,.12,M.glass,hit)}cube(x,1.91,z-sign*2.72,5.4,.11,.13,sel?color:M.bronze,hit);cube(x,.9,z+sign*2.7,5.4,1.8,.13,M.glass,hit);furniture(x,z,sign,hit,roomType(f),sel);if(sel||(!walk&&f.ids.length<=20))markers.push({p:[x,2.35,z],text:id,hit});}
 lobby(M,out,width);if(linksOn){for(let e of G.edges.filter(e=>e.from===node||e.to===node)){let other=e.from===node?e.to:e.from;if(out.has(other)){let a=out.get(node),b=out.get(other);let q=[a[0],.16,a[2]],r=[b[0],.16,b[2]];beam(q,[q[0],.16,0],color);beam([q[0],.16,0],[r[0],.16,0],color);beam([r[0],.16,0],r,color)}}}
}
function premiumRoom(){let M=mats(),C=colors(),c=Z[F[floor-1].zone].color,hit={kind:'room',id:node},type=roomType(F[floor-1]);cube(0,-.22,0,12,.44,10,M.stone);cube(0,.025,1.4,7,.045,5.6,M.dark);for(let x=-5;x<=5;x+=2){cube(x,.026,-3.7,1.98,.026,1.7,M.wood)}cube(0,.55,-4.9,12,1.1,.2,M.glass);for(let i=-3;i<=3;i++){cube(i*1.8,1.75,-4.83,.11,3.5,.15,M.bronze);if(i<3){cube(i*1.8+.9,2.18,-4.9,1.7,.055,.12,M.metal);cube(i*1.8+.9,1.22,-4.78,1.7,.04,.08,M.glassHi)}}cube(-5.9,1.4,0,.18,2.8,10,M.cream);cube(5.9,1.4,0,.18,2.8,10,M.cream);for(let x of [-5.6,5.6])for(let z=-4;z<5;z+=1.25)cube(x,1.4,z,.05,2.8,.055,M.wood);
 if(type==='meeting'){cube(0,.8,-.35,5.4,.17,2.2,M.wood,hit);for(let x of [-1.8,0,1.8])for(let z of [-1.85,1.05]){cube(x,.48,z,.74,.18,.74,C.chair,hit);cube(x,.92,z+(z<0?-.35:.35),.74,.75,.12,C.chair,hit)}}else{cube(0,.85,-.8,4.6,.22,1.65,M.wood,hit);for(let x of [-1.9,1.9])cube(x,.42,-.8,.23,.84,1.4,M.metal);cube(0,.53,.65,.95,.2,.95,C.chair,hit);cube(0,1.02,1.05,.95,.9,.16,C.chair,hit);cube(0,.24,.65,.18,.5,.18,M.metal)}
 for(let [i,x] of [-1.48,0,1.48].entries()){let h={kind:'display',id:node,display:['rule','source','links'][i]};cube(x,1.65,-1.45,1.38,.85,.17,M.dark,h);cube(x,1.65,-1.35,1.26,.72,.035,M.blue,h);for(let j=0;j<4;j++)cube(x-.12,1.86-j*.13,-1.324,.85-j*.07,.035,.02,j===0?M.lamp:M.glassHi,h);cube(x,1.08,-1.45,.1,.45,.15,M.metal,h);markers.push({p:[x,2.24+(i%2)*.56,-1.33],text:['Правила','Источники','Связи'][i],hit:h})}
 studio(M);cube(3.85,1.25,-3.15,1.75,2.5,.75,M.dark,hit);for(let j=0;j<7;j++){cube(3.85,.32+j*.31,-2.76,1.56,.09,.04,type==='server'?M.blue:M.bronze,hit);cube(4.43,.32+j*.31,-2.73,.065,.065,.025,M.lamp,hit)}cube(-3.7,.45,1.8,2.2,.9,1.4,C.chair,hit);cube(-3.7,1,2.4,2.2,1.1,.3,C.chair,hit);cube(-3.7,.52,.35,1.6,.12,.75,M.wood);for(let z of [-3.5,3.7]){cube(4.65,.3,z,.6,.6,.6,M.stone);cube(4.65,.92,z,.65,.66,.65,M.bronze)}for(let x of [-3.8,0,3.8])cube(x,3.1,-3.9,2.75,.06,.14,M.lamp);}
// Separate read-only project projections; never appended to canonical G.
const district=new Map(),bundledKeys=new Set();
function validateProject(p){if(!p||p.schema!=='promptvn.atlas.city-project.v1'||typeof p.name!=='string'||!p.name.trim()||p.name.length>100||typeof p.revision!=='string'||!p.revision||p.revision.length>150||!Array.isArray(p.nodes)||!p.nodes.length||p.nodes.length>3000||!Array.isArray(p.edges)||p.edges.length>10000)throw Error('Некорректный контракт графа проекта');let ids=new Set();for(let n of p.nodes){if(!n||typeof n.id!=='string'||!n.id||n.id.length>150||ids.has(n.id)||typeof n.name!=='string'||n.name.length>300)throw Error('Неверный/повторный ID');ids.add(n.id)}for(let e of p.edges){if(!e||!ids.has(e.from)||!ids.has(e.to))throw Error('Связь вне графа')}let key=p.name+' / '+p.revision;if(district.has(key))throw Error('Версия уже импортирована');if(district.size>=6)throw Error('Лимит 6 локальных зданий');district.set(key,JSON.parse(JSON.stringify(p)));return key}
function cityScene(M){let slots=[[-34,0],[34,0],[-34,-32],[34,-32],[-34,32],[34,32]],entries=[...district];for(let [i,[x,z]] of slots.entries()){if(i>=Math.max(2,entries.length))break;cube(x,-.2,z,23,.5,25,M.stone);let entry=entries[i];if(!entry){cube(x,.1,z,18,.1,18,M.dark,{kind:'placeholder'});markers.push({p:[x,1,z],text:'Резерв '+(i+1),hit:{kind:'placeholder'}});continue}let [key,p]=entry,h={kind:'project',key},levels=Math.min(36,Math.max(1,p.nodes.length<=36?p.nodes.length:Math.ceil(p.nodes.length/12)));for(let j=0;j<levels;j++){cube(x,j*2+1,z,15,1.85,15,j%4?M.glass:M.blue,h);cube(x,j*2+.1,z,15.5,.16,15.5,M.bronze,h)}markers.push({p:[x,levels*2+2,z],text:p.name,hit:h});}for(let x of [-34,34])cube(x,-.05,0,2,.12,65,M.metal);cube(0,-.05,0,68,.12,2,M.metal)}
function showProject(key){let p=district.get(key);if(!p)return;$('displayTitle').textContent=p.name+' · '+p.revision;$('displayBody').textContent=(bundledKeys.has(key)?'Статическая проекция публичных исходников по закреплённой ревизии. '+p.scope+'\n'+p.repository:'Импортированный локальный граф; происхождение заявлено пользователем, независимо не подтверждено.')+'\n'+p.nodes.length+' узлов / '+p.edges.length+' связей\n\n'+p.nodes.slice(0,100).map(n=>n.id+' · '+n.name).join('\n')+'\n\n'+p.edges.slice(0,100).map(e=>e.from+' → '+e.to+(e.label?' · '+e.label:'')).join('\n');$('displayPanel').hidden=false;$('displayClose').focus()}
function showDisplay(h){panel();let n=by.get(h.id);if(!n)return;let k=h.display,content=k==='rule'?(n.rule||'Правило не восстановлено.'):k==='source'?[n.source||'Источник не подтверждён',n.anchor,n.revision,n.sourceStatus].filter(Boolean).join('\n'):G.edges.filter(e=>e.from===n.id||e.to===n.id).map(e=>e.from+' → '+e.to+' · '+(e.label||e.kind||'')).join('\n')||'Нет явных связей.';$('displayTitle').textContent=({rule:'Правила',source:'Источники',links:'Связи'})[k]+' / '+n.id;$('displayBody').textContent=content;$('displayPanel').hidden=false;$('displayClose').focus()}
function closeDisplay(){$('displayPanel').hidden=true;canvas.focus()}
let flightToken=0,flightActive=false;
function easeView(){let token=++flightToken;if(quiet||matchMedia('(prefers-reduced-motion: reduce)').matches||view==='map'){flightActive=false;return}let start=performance.now();zoom=.78;flightActive=true;const tick=now=>{if(token!==flightToken)return;let t=Math.min(1,(now-start)/380);zoom=.78+.22*(1-(1-t)**3);queue();if(t<1)requestAnimationFrame(tick);else flightActive=false};requestAnimationFrame(tick)}
function cancelFlight(){flightToken++;flightActive=false}
function walkCollision(p){let radius=.25;for(let b of boxes){if(b.y+b.h/2<.3||b.y-b.h/2>1.8)continue;if(Math.abs(p[0]-b.x)<b.w/2+radius&&Math.abs(p[2]-b.z)<b.d/2+radius)return true}return false}
function premiumMove(a,b){if(!walk)return;let dx=Math.sin(walkYaw)*a+Math.cos(walkYaw)*b,dz=-Math.cos(walkYaw)*a+Math.sin(walkYaw)*b,N=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.12));for(let j=0;j<N;j++){let p=[walkPos[0]+dx/N,1.65,walkPos[2]+dz/N];let width=view==='floor'?roomPositions(F[floor-1]).width:12,depth=view==='floor'?7.15:4.6;p[0]=Math.max(-width/2+.35,Math.min(width/2-.35,p[0]));p[2]=Math.max(-depth,Math.min(depth,p[2]));if(!walkCollision(p))walkPos=p;else{let x=[p[0],1.65,walkPos[2]],z=[walkPos[0],1.65,p[2]];if(!walkCollision(x))walkPos=x;else if(!walkCollision(z))walkPos=z;}}queue()}
function receiptSummary(){let ev=currentEvents()[step];let index=D.receipts||[];if(timeMode==='replay'&&ev){let matched=(ev.evidenceIds||[]).map(id=>index.find(r=>r.id===id)).filter(Boolean);$('receipt').textContent=matched.length?matched.map(r=>'SHA-256 совпал: '+r.path+' · '+r.sha256.slice(0,16)+'…').join('\n')+'\nЛокальная сверка архива, не независимая аттестация исполнения.':'Нет сверенного файла';}else $('receipt').textContent=timeMode==='live'?'Локальный импорт. Происхождение и выполнение не подтверждены.':''}

for (const p of D.cityProjects||[]) bundledKeys.add(validateProject(p));

document.addEventListener('visibilitychange',()=>{if(document.hidden)pause();else queue()});
$('warm').onchange=()=>canvas.style.filter=$('warm').checked?'sepia(.21) saturate(1.12)':'';
$('exposure').disabled=!gl;$('exposure').oninput=()=>queue();
for(let k of ['rule','source','links'])$('read-'+k).onclick=()=>{if(view!=='room')setView('room');showDisplay({id:node,display:k})};
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&walk&&$('displayPanel').hidden)setWalk(false)});
const pages={
 building:['building','Atlas Tower','Башня'],floor:['floor','Atlas Floor','Этаж'],
 room:['room','Atlas Office','Кабинет'],city:['city','Atlas City','Квартал'],
 map:['mapBtn','Atlas 2D','Карта WG02'],space:['spaceBtn','Atlas 3D','Разрез и связи'],
 clock:['clockBtn','Atlas 4D','События во времени']
}
let mode='building',drawer='',regular=null,previousScene='building'
function panel(side=''){
 drawer=side;document.body.dataset.drawer=side
 for(const key of ['left','right'])$(key+'Toggle').setAttribute('aria-expanded',String(side===key))
}
function titleBar(){
 const [,title,caption]=pages[mode]
 $('brand').textContent=title
 $('caption').textContent=caption+'  ·  '+pad(floor)+' / '+node
 document.title=title+' · '+node
}
function route(key){
 if(!Object.hasOwn(pages,key))return
 const prior=mode
 if(prior==='clock'&&key!=='clock')pause()
 if(prior==='space'&&key!=='space'&&regular){
  ;[cut,explode,linksOn]=regular
  $('edges').checked=linksOn
 }
 if(key==='space'&&prior!=='space'){
  regular=[cut,explode,linksOn];cut=explode=linksOn=true;$('edges').checked=true
 }
 if(['building','floor','room'].includes(key))previousScene=key
 mode=key;panel();document.body.dataset.mode=key
 if(key==='clock'&&prior!=='clock')$('clockScene').value='room'
 return key==='space'?'building':key==='clock'?$('clockScene').value:key
}
function tabs(){
 for(const [key,[id]] of Object.entries(pages)){
  $(id).classList.toggle('active',key===mode)
  $(id).setAttribute('aria-current',key===mode?'page':'false')
 }
 titleBar()
}
for(const k of ['left','right']){
 $(k+'Toggle').onclick=()=>panel(drawer===k?'':k)
 $(k+'Close').onclick=()=>{panel();$(k+'Toggle').focus()}
}
$('spaceBtn').onclick=()=>setView('space')
$('clockBtn').onclick=()=>setView('clock')
$('clockScene').onchange=()=>setView('clock')
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&drawer)panel()})
document.addEventListener('pointerdown',e=>{if(drawer&&e.target.closest('#stage'))panel()})

try{setup()}catch(e){if(location.hash!=='#cpu'){location.hash='cpu';location.reload()}glError=e.message;$('engine').textContent='Ошибка WebGL';$('fallback').style.display='block';canvas.style.display='none'}validateTrace(trace);setView('building');setStep(0,false);
$('displayClose').onclick=closeDisplay;document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('displayPanel').hidden)closeDisplay()});$('cityFile').onchange=async e=>{let f=e.target.files[0];try{if(!f||f.size>5e6)throw Error('Максимум 5 МБ');let key=validateProject(JSON.parse(await f.text()));$('cityStatus').textContent='Импортировано: '+key;setView('city')}catch(err){$('cityStatus').textContent='Отклонено: '+err.message}finally{e.target.value=''}};evolution.push({name:'STI-002',date:'17.12.2026',note:'Локальная презентационная доработка; канонический граф не изменён.'});$('diagnose').onclick=()=>{panel();
 let ext=gl?.getExtension('WEBGL_debug_renderer_info');
 $('displayTitle').textContent='Локальная диагностика · STI-005';
 $('displayBody').textContent=JSON.stringify({browser:navigator.userAgent,renderer:gl?(ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):'WebGL · устройство скрыто'):'CPU',depth:gl?.getParameter(gl.DEPTH_BITS),webGPU_API:!!navigator.gpu,canvas:[canvas.width,canvas.height],selection:window.atlasSTI.selection(),submitMS:lastMS,metrics:window.atlasSTI.metrics()},null,2);
 $('displayPanel').hidden=false;$('displayClose').focus()
};window.atlasSTI={projectCount:()=>district.size,importProject:p=>{let k=validateProject(p);setView('city');return k},roomType:()=>roomType(F[floor-1]),display:showDisplay,flight:()=>flightActive,walkCollision,graph:()=>G,floors:()=>F,select:jump,view:setView,importTrace,selection:()=>({mode,node,floor,view,walk,walkPos:[...walkPos],cut,explode,light,timeMode,step}),metrics:()=>({webgl:!!gl&&!glError,software:!!soft,glError,drawCount,lastMS,vertexCount,boxes:boxes.length,glStatus:gl?.getError()}),mapGraph:()=>mapReady?$('map').contentWindow.atlasTowerBridge.graph():null,project:(p)=>{let q=transform(lastVP,p),r=canvas.getBoundingClientRect();return [r.left+(q[0]/q[3]*.5+.5)*r.width,r.top+(.5-q[1]/q[3]*.5)*r.height]},objects:()=>boxes.filter(b=>b.hit),sampleHit:(kind,target)=>{if(!softIds)return null;let r=canvas.getBoundingClientRect();for(let y=8;y<canvas.height-8;y+=3)for(let x=8;x<canvas.width-8;x+=3){let h=boxes[softIds[y*canvas.width+x]-1]?.hit;if(h?.kind===kind&&(h.floor===target||h.id===target))return [r.left+(x+.5)*r.width/canvas.width,r.top+(y+.5)*r.height/canvas.height]}return null},hitAt:(x,y)=>{let r=canvas.getBoundingClientRect(),px=Math.floor((x-r.left)*canvas.width/r.width),py=Math.floor((y-r.top)*canvas.height/r.height);return boxes[(softIds?.[py*canvas.width+px]||0)-1]?.hit||null},trace:()=>liveTrace};

// Manual diagnostic only. No uploads. Measure RAF separately from submission.
$('field').onclick=async()=>{
 const button=$('field'),tick=()=>new Promise(resolve=>requestAnimationFrame(resolve))
 const report={version:'STI-005',utc:new Date().toISOString(),browser:navigator.userAgent,dpr:devicePixelRatio,webgl:!!gl,checks:[],runs:[]}
 const check=(name,actual,expected)=>report.checks.push({name,actual,expected,ok:actual===expected})
 let restore=quiet
 button.disabled=true
 try{
  let ext=gl?.getExtension('WEBGL_debug_renderer_info')
  report.renderer=ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):gl?'undisclosed':'CPU'
  report.depth=gl?.getParameter(gl.DEPTH_BITS)
  pause();quiet=true;cut=explode=false;jump('S0.3');setView('map')
  for(let i=0;i<150&&!mapReady;i++)await tick()
  await tick()
  const doc=$('map').contentDocument
  check('3D → WG02',doc?.querySelector('#nodes .selected')?.getAttribute('data-id')||null,'S0.3')
  if(mapReady){$('map').contentWindow.atlasTowerBridge.select('S0.4');await tick();await tick();check('WG02 → 3D',node,'S0.4')}
  changeTime('replay');setStep(0,true);check('replay selection',node,trace.steps[0].nodeId)
  jump('S0');setView('room');await tick()
  $('read-rule').onclick();check('monitor',$('displayBody').textContent,by.get('S0').rule);closeDisplay()
  if(gl&&$('measure').checked)for(let mode of ['floor','building']){
   setView(mode);await tick();await tick()
   for(let r=0;r<3;r++){
    let intervals=[],submit=[],last=await tick()
    button.textContent=mode+' · '+(r+1)+'/3'
    for(let i=0;i<400;i++){
     if(document.hidden||view!==mode||floor!==1||walk||cut||explode)throw Error('Сцена изменилась')
     yaw=.4+.22*Math.sin(i*.017)
     let start=performance.now();paint();let end=performance.now(),now=await tick()
     if(i>=100){intervals.push(now-last);submit.push(end-start)}
     last=now
    }
    let sorted=[...intervals].sort((a,b)=>a-b)
    report.runs.push({mode,repeat:r+1,size:[canvas.width,canvas.height],warmup:100,intervals,submit,median:(sorted[149]+sorted[150])/2,p95:sorted[284],error:gl.getError()})
   }
  }
 }catch(e){report.error=String(e)}
 finally{
  quiet=restore;jump('S0');setView('room');button.disabled=false;button.textContent='Проверить на этом ПК'
  $('displayTitle').textContent='Локальное испытание · STI-005'
  $('displayBody').textContent=JSON.stringify({...report,runs:report.runs.map(({intervals,submit,...summary})=>summary)},null,2)
  let a=document.createElement('a');a.textContent='Сохранить полный JSON';a.download='Atlas-STI003-field.json'
  a.href='data:application/json;charset=utf-8,'+encodeURIComponent(JSON.stringify(report));a.style.color='var(--accent)'
  $('displayBody').prepend(a,document.createElement('br'));$('displayPanel').hidden=false
 }
}
