'use strict'
const $=id=>document.getElementById(id),C=$('city'),ctx=C.getContext('2d'),{hypot,sin,cos,atan2,abs,min,max,PI}=Math
const clamp=(x,a,b)=>min(b,max(a,x)),rand=i=>{let v=sin(i*83.873+7)*14769;return v-Math.floor(v)}
const cars=[['#943e35',4.14,1.64,1.44,75,295,1],['#677657',3.75,1.72,1.72,65,258,1.24],['#5074a3',4.43,1.78,1.49,102,352,1.16]]
let W,H,active=true,paused=false,auto=false,over=false,key={},t=0,steering=0,shake=0,model=0,surface='',last=0,clock=0,frameId,audio,tone
let roads=[],line=[],blocks=[],traffic=[],people=[],bits=[],p,gate,guide,real=false,travel=0,osmlabel=''
function size(){W=innerWidth;H=innerHeight
 const density=typeof devicePixelRatio==='number'?Math.min(2,Math.max(1.35,devicePixelRatio),Math.max(1,Math.sqrt(5200000/(W*H)))):1
 C.width=Math.round(W*density);C.height=Math.round(H*density)
 ctx.setTransform(C.width/W,0,0,C.height/H,0,0);ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high'
}
onresize=size;size()
const xy=(lon,lat)=>[(lon-40.397652)*62060,(56.127111-lat)*111320]
function fallback(){
 const main=[[40.3938,56.12654],[40.396,56.12687],[40.39765,56.12704],[40.3993,56.12737],[40.401,56.12774],[40.40312,56.12815],[40.4049,56.12834],[40.4062,56.1285],[40.4078,56.12884],[40.4103,56.12936],[40.4128,56.12961]].map(a=>xy(...a))
 return [main,[[0,4],[-31,102],[35,180],[93,231],[180,262]],[[115,-29],[99,-109],[84,-211],[108,-320]],[[337,-116],[324,-184],[270,-247],[203,-285],[108,-320]],[[531,-155],[549,-51],[624,55],[715,107],[842,122]],[[180,262],[294,220],[411,161],[508,120],[624,55]]]
}
function segment(a,b){
 let dx=b[0]-a[0],dy=b[1]-a[1],len=hypot(dx,dy)
 return {x:a[0],y:a[1],a:atan2(dy,dx),l:len,c:dx/len,s:dy/len}
}
function at(r,u,k=0){return {x:r.x+r.c*u-r.s*k,y:r.y+r.s*u+r.c*k,a:r.a}}
function nearest(o,list=roads){
 let best={d:Infinity}
 for(let r of list){
 let x=o.x-r.x,y=o.y-r.y,u=clamp(x*r.c+y*r.s,0,r.l),d=hypot(x-r.c*u,y-r.s*u)
 if(d<best.d)best={d,r,u,s:r.start+u}
 }return best
}
function onLine(s,k=0){let r=line.find(r=>s<=r.start+r.l)||line.at(-1);return at(r,clamp(s-r.start,0,r.l),k)}
function mapData(paths,osm=false){
 const parts=paths.map(path=>path.slice(1).map((b,i)=>segment(path[i],b)).filter(r=>r.l>1)).filter(l=>l.length)
 if(!parts.length)throw Error('Нет дорог')
 const length=l=>l.reduce((s,r)=>s+r.l,0)
 if(osm)parts.sort((a,b)=>length(b)-length(a))
 if(length(parts[0])<45)throw Error('Короткая дорога')
 real=osm;roads=parts.flat().slice(0,3500);line=parts[0];let s=0
 for(let r of line){r.start=s;s+=r.l}
 travel=min(s-9,osm?350:610);gate=onLine(travel,2.3);guide=onLine(travel,-11)
 blocks=[]
 for(const [i,r] of roads.entries()){
 for(let j=9;j<r.l-6;j+=19)for(let k of [-1,1]){
 let seed=i*347+j*k,o={...at(r,j,k*(14+rand(seed)*5)),l:10+rand(seed+3)*6,w:8,h:5+Math.floor(rand(seed+5)*4)*3,hp:100,tint:seed}
 if(nearest(o).d>11&&!blocks.some(b=>hypot(b.x-o.x,b.y-o.y)<16)&&hypot(o.x-guide.x,o.y-guide.y)>16)blocks.push(o)
 }
 if(blocks.length>700)break
 }
 reset()
}
function car(u,m){return {...u,m,l:cars[m][1],w:cars[m][2],mass:cars[m][7]||cars[m][6],damage:0,v:0,slide:0}}
function reset(){
 auto=false;steering=0;shake=0;bits=[];key={};p=car(onLine(6,2.2),model)
 traffic=[];people=[]
 for(let i=0;i<min(18,Math.floor(travel/23));i++){
 let s=32+i*26,d=i%3===2?1:-1,o=car(onLine(s,d*2.2),i%3)
 o.a+=d<0?PI:0;Object.assign(o,{s,d,pace:d<0?8+i%5:12,hit:0});traffic.push(o)
 }
 for(let i=0;i<24;i++){let s=17+rand(i)*max(1,travel-23),k=i%2?6.8:-6.8;people.push({...onLine(s,k),k,s,fall:0,id:i})}
 for(let b of blocks)b.hp=100
}
function contact(a,b){
 let depth=Infinity,nx,ny
 for(let ang of [a.a,b.a])for(let off of [0,PI/2]){
 let q=ang+off,x=cos(q),y=sin(q),proj=o=>(abs(cos(o.a-q))*o.l+abs(sin(o.a-q))*o.w)/2
 let gap=(a.x-b.x)*x+(a.y-b.y)*y,d=proj(a)+proj(b)-abs(gap)
 if(d<=0)return null
 if(d<depth){depth=d;nx=x*(gap<0?-1:1);ny=y*(gap<0?-1:1)}
 }return {depth,nx,ny}
}
function bursts(x,y,n,red=false){
 for(let i=0;i<n&&bits.length<180;i++)bits.push({x,y,vx:Math.random()*8-4,vy:Math.random()*8-4,time:.6,red})
}
function resolve(o,wall){
 let dx=p.x-o.x,dy=p.y-o.y
 if(abs(dx)+abs(dy)>o.l+o.w+7)return
 let h=contact(p,o);if(!h)return
 let {nx,ny,depth}=h,pr=cos(p.a)*nx+sin(p.a)*ny,side=-sin(p.a)*nx+cos(p.a)*ny
 let u=wall?0:o.v*(cos(o.a)*nx+sin(o.a)*ny)+o.slide*(-sin(o.a)*nx+cos(o.a)*ny)
 let impact=max(0,u-p.v/12*pr-p.slide/12*side)
 if(wall&&impact>4){
 o.hp-=impact*5
 if(o.hp<=0){auto=false;bursts(p.x,p.y,45);p.v*=.48;p.damage+=16;shake=.38;return}
 }
 let ratio=wall?1:o.mass/(p.mass+o.mass)
 p.x+=nx*(depth+.004)*ratio;p.y+=ny*(depth+.004)*ratio
 p.v+=12*impact*1.17*ratio*pr;p.slide+=12*impact*1.17*ratio*side
 if(!wall){
 o.x-=nx*(depth+.004)*(1-ratio);o.y-=ny*(depth+.004)*(1-ratio)
 o.v-=impact*1.17*(1-ratio)*(cos(o.a)*nx+sin(o.a)*ny)
 o.slide-=impact*1.17*(1-ratio)*(-sin(o.a)*nx+cos(o.a)*ny)
 o.hit=1;o.damage=min(100,o.damage+impact*3)
 }
 if(auto&&impact>0)auto=false; if(impact>2){p.damage+=impact*1.9;shake=min(.46,impact*.025);bursts(p.x-nx,p.y-ny,12);auto=false}
}
function tick(dt){
 t+=dt;travelGrain+=p.v*dt*1.8;shake=max(0,shake-dt);let n=nearest(p),prev=surface
 surface=n.d<5.3?'Асфальт':n.d<8?'Тротуар':'Грунт'
 if(prev==='Асфальт'&&surface==='Тротуар'){p.v*=model===1?.94:.82;shake=.13}
 let gas=key.KeyW||key.ArrowUp?1:key.KeyS||key.ArrowDown?-1:0
 let turn=Number(!!(key.KeyD||key.ArrowRight))-Number(!!(key.KeyA||key.ArrowLeft))
 steering+=clamp(turn-steering,-dt*4,dt*4)
 if(auto){
 let remaining=travel-auto.s
 auto.speed+=clamp(min(12,Math.sqrt(max(0,7*remaining)))-auto.speed,-dt*5,dt*4)
 auto.s+=dt*auto.speed;Object.assign(p,onLine(auto.s,2.2));p.v=auto.speed*12
 if(remaining<.35){auto=false;p.v=0}
 }else{
 const m=cars[model]
 motion(p,{gas,steer:steering*(.98-.44*min(1,abs(p.v)/320)),brake:!!key.Space},dt,2,n.d>8,[0,0,0,0,0,m[4],m[5]])
 const c=cos(p.a),s=sin(p.a)
 p.x+=(p.v*c-p.slide*s)*dt/12;p.y+=(p.v*s+p.slide*c)*dt/12
 }
 for(let o of traffic){
 if(o.hit){o.x+=(o.v*cos(o.a)-o.slide*sin(o.a))*dt;o.y+=(o.v*sin(o.a)+o.slide*cos(o.a))*dt;o.v*=1-dt*1.8;o.slide*=1-dt*3}
 else{
 o.s+=o.d*dt*o.pace
 if(o.s<0||o.s>line.at(-1).start+line.at(-1).l)o.s=o.d<0?line.at(-1).start+line.at(-1).l:0
 Object.assign(o,onLine(o.s,2.2*o.d));if(o.d<0)o.a+=PI;o.v=o.pace
 }
 resolve(o,false)
 }
 for(let b of blocks)if(b.hp>0)resolve(b,true)
 resolve({...guide,l:10,w:7,hp:Infinity},true)
 for(let h of people){
 if(h.fall>0){h.fall-=dt;continue}
 Object.assign(h,onLine(h.s+sin(t*.4+h.id)*3,h.k))
 if(abs(p.v)>12&&contact(p,{...h,w:.55,l:.55})){h.fall=4;p.v*=.92;shake=.14;if(!$('safe').checked)bursts(h.x,h.y,7,true)}
 }
 for(let b of bits){b.time-=dt;b.x+=dt*b.vx;b.y+=dt*b.vy}bits=bits.filter(b=>b.time>0)
 p.damage=min(p.damage,100);if(p.damage===100){p.v=0;p.slide=0}
}
let polys=[],F,cx,cy,ux,uy,eye,tilt,st,ct
function proj(x,y,z){
 let a=x-cx,b=y-cy,d=a*ux+b*uy,h=eye-z
 return [b*ux-a*uy,h*ct-d*st,d*ct+h*st]
}
function poly(color,points,layer=0){
 let pts=points.map(q=>proj(...q))
 if(pts.every(q=>q[2]<.3))return
 if(pts.some(q=>q[2]<.3)){
 let clipped=[];for(let i=0;i<pts.length;i++){
 let a=pts[i],b=pts[(i+1)%pts.length]
 if(a[2]>=.3)clipped.push(a)
 if((a[2]>=.3)!=(b[2]>=.3)){let u=(.3-a[2])/(b[2]-a[2]);clipped.push(a.map((x,j)=>x+(b[j]-x)*u))}
 }pts=clipped}
 let list=pts.map(([x,y,d])=>[W*.5+F*x/d,H*.52+F*y/d])
 if(list.every(q=>q[0]<0)||list.every(q=>q[0]>W)||list.every(q=>q[1]<0)||list.every(q=>q[1]>H))return
 polys.push([layer+pts.reduce((s,q)=>s+q[2],0)/pts.length,color,list])
}
function point(o,x,y,z){return [o.x+x*cos(o.a)-y*sin(o.a),o.y+x*sin(o.a)+y*cos(o.a),z]}
function rect(o,x,y,z,l,w,color,layer=0){
 poly(color,[[1,1],[1,-1],[-1,-1],[-1,1]].map(([i,j])=>point(o,x+i*l/2,y+j*w/2,z)),layer)
}
function box(o,x,y,z,l,w,h,color,top=color){
 let v=[[1,1],[1,-1],[-1,-1],[-1,1]].map(([i,j])=>point(o,x+i*l/2,y+j*w/2,z))
 let u=v.map(q=>[q[0],q[1],q[2]+h])
 for(let i=0;i<4;i++){let j=(i+1)%4;poly(color,[v[i],v[j],u[j],u[i]])}
 poly(top,u)
}
function wall(o,side,z,x,l,h,col){
 let k=side*o.w*.501
 poly(col,[point(o,x,k,z),point(o,x+l,k,z),point(o,x+l,k,z+h),point(o,x,k,z+h)],-.16)
}
function house(b,tower=false){
 let d=hypot(b.x-p.x,b.y-p.y)
 if(d>150&&!tower)return
 let h=b.hp<=0?.38:b.h
 let colors=['#936b5c','#967f70','#716b76','#555367','#655465']
 let color=tower?'#23334c':b.hp<60?'#544849':colors[Math.floor(rand(b.tint)*5)]
 rect(b,0,.5,.1,b.l+2,b.w+2,'#15152275',290)
 rect(b,1.2,1,.12,b.l+3,b.w+2,'#100c2840',275)
 box(b,0,0,0,b.l,b.w,h,color,'#414050')
 if(b.hp<=0){for(let j=0;j<8;j++)box(b,rand(j)*8-4,rand(j+6)*5-2,.2,.8,1,rand(j)*1.4,'#776562');return}
 for(let side of [-1,1]){
 wall(b,side,.04,-b.l/2,b.l,.63,'#413b42')
 for(let z=1;z<h-1;z+=3){
 wall(b,side,z,-b.l/2,b.l,.14,tower?'#e9b877':'#b59982')
 if(d<80||tower)for(let j=1;j<b.l-1;j+=2.55){
 let lit=rand(b.tint+j*z)>.48
 let x=j-b.l/2
 wall(b,side,z+.16,x,1.38,1.37,lit?'#ffcc88':'#26384c')
 if(d<46){
 wall(b,side,z+.11,x-.1,1.58,.105,'#decbb4')
 wall(b,side,z+.16,x+.64,.07,1.37,'#524650')
 wall(b,side,z+1.12,x,1.38,.064,'#524650')
 }
 }}
 }
 if(tower)box(b,0,0,h,5,4,3,'#607594','#ffe2a3')
 else box(b,0,0,h,b.l+.32,b.w+.32,.24,'#443947','#645b64')
}
function vehicle(o,player=false){
 let [paint,l,w,h]=cars[o.m],d=o.damage/100
 const shell=player?paint:['#bbb5ae','#404862','#44544a','#a75931'][Math.floor(rand(o.pace)*4)]
 const shade=(amt)=>'#'+[1,3,5].map(j=>clamp(Math.round(parseInt(shell.slice(j,j+2),16)*amt),0,255).toString(16).padStart(2,'0')).join('')
 let front=l*.5-.6*d,back=-l*.5+.16*d,b=w*.5,suv=o.m===1,sed=o.m===2
 const Q=(f,arr,layer=0)=>poly(f,arr.map(a=>point(o,...a)),layer)
 const band=(a,z0,z1,lo,hi,color,layer=-.14)=>Q(color,[[a,lo,z0],[a,hi,z0],[a,hi,z1],[a,lo,z1]],layer)
 function loop(x1,x2,y,z,k){
 return [[x1+k,-y,z],[x2-k,-y,z],[x2,-y+k,z],[x2,y-k,z],[x2-k,y,z],[x1+k,y,z],[x1,y-k,z],[x1,-y+k,z]]
 }
 function skin(u,v,colors,top){
 for(let i=0;i<8;i++){let j=(i+1)%8;Q(colors[i%colors.length],[u[i],u[j],v[j],v[i]])}
 if(top)Q(top,v)
 }
 for(let i=0;i<4;i++)rect(o,-.06,.12,.02,l+i*.31,w+i*.2,'#0908154a',255)
 let base=loop(back+.05,front-.05,b-.04,.19,.135),waist=loop(back,front,b,.55,.105),deck=loop(back+.03,front-.06,b-.055,.855,.13)
 skin(base,waist,[shade(.54),shade(.68),'#302c35',shade(.82),shade(.71),shade(.68),shade(.52),shade(.58)])
 skin(waist,deck,[shade(.89),shade(.92),shade(.85),shade(1.1),shade(1.09),shade(.89),shade(.82),shade(.77)],shade(1.21))
 let rear=suv?back+.13:sed?-1.68:-1.35,rt=suv?rear+.17:sed?-.97:-1.05
 let roof=loop(rt,.47,b-.2,h,.08)
 skin(loop(rear,1.03,b-.075,.87,.07),roof,['#1f2c40','#455976','#374660','#70829b','#34475b','#233546','#1e2c3d','#253449'],shade(1.3))
 Q('#8494ae',[[rear,.49,.925],[rear,-.5,.925],[rt,-.44,h-.08],[rt,.44,h-.08]],-.14)
 for(let i=1;i<=5;i++){
 let r=i/6,x=rear+(rt-rear)*r,z=.87+(h-.87)*r
 band(x,z,z+.014,-b+.15,b-.15,'#17273899',-.21)
 }
 band(back,.23,.37,-b+.02,b-.02,'#161928',-.23)
 band(back,.36,.396,-b+.04,b-.04,'#bbb1a5',-.24)
 band(back,.46,.625,-.29,.29,'#eee7d3',-.21)
 for(let j=0;j<7;j++)band(back,.492,.587,-.24+.074*j,-.199+.074*j,'#232032',-.23)
 band(back,.685,.75,-.07,.07,'#d4bb94',-.24)
 for(let s of [-1,1]){
 let lo=s>0?b-.46:-b+.06
 band(back,.51,.706,lo,lo+.4,'#390e16',-.2)
 band(back,.533,.678,lo+.02,lo+.38,player&&key.Space?'#fff3b3':'#ff2729',-.22)
 band(back,.642,.67,lo+.03,lo+.37,'#ffa37e',-.24)
 band(front,.526,.72,lo,lo+.39,'#fff3c5',-.21)
 box(o,.65,s*(b+.055),.93,.18,.19,.112,shade(.88),'#ccd3dd')
 for(let i of [-1,1]){
 let x=i*l*.31
 box(o,x,s*(b-.11),.035,.58,.22,.48,'#10121b')
 for(let r of [.327,.212,.133]){
 let vs=[]
 for(let j=0;j<12;j++)vs.push([x+r*cos(j*PI/6),s*(b+.011),.326+r*sin(j*PI/6)])
 Q(r>.3?'#151620':r>.15?'#858190':'#2c303b',vs,-.34+r*.4)
 }}
 if(player)Q('#ffecb420',[[2,s*.7,.07],[16,s*3.7,.07],[16,-s*.3,.07]],230)
 }
 if(suv)for(let r of [.37,.23,.145]){
 let vs=[];for(let j=0;j<16;j++)vs.push([back-.12,r*cos(j*PI/8),.83+r*sin(j*PI/8)])
 Q(r>.3?'#151720':r>.2?'#858891':'#252936',vs,-.46+r*.35)}
 if(d>.15)for(let i=0;i<6;i++)box(o,l*.29,.24*sin(i),.85+(t*.9+i*.44)%2.1,.4,.38,.39,'#45404a92')
}
function scene(){
 F=min(W*.88,H*1.17);ux=cos(p.a);uy=sin(p.a)
 eye=over?38:2.96+shake*.22*sin(t*81);tilt=over?1.35:.213+shake*.018*cos(t*63)
 st=sin(tilt);ct=cos(tilt);cx=p.x-ux*(over?5:7.3);cy=p.y-uy*(over?5:7.3)
 const horizon=H*.52-F*Math.tan(tilt)
 let g=ctx.createLinearGradient(0,0,0,max(1,horizon+75));g.addColorStop(0,'#445282');g.addColorStop(.6,'#cd8e8a');g.addColorStop(1,'#fed197');ctx.fillStyle=g;ctx.fillRect(0,0,W,H)
 glowAt(ctx,W*.7,horizon-37,H*.42,'#ffc284fa');ctx.fillStyle='#ffefba';ctx.beginPath();ctx.arc(W*.7,horizon-37,26,0,7);ctx.fill()
 for(let i=0;i<65;i++){let h=rand(i)*58;ctx.fillStyle=i%2?'#786275':'#69596c';ctx.fillRect((i/65*W-p.a*185%W+W)%W,horizon-h,W/55,h+4)}
 ctx.fillStyle='#55514c';ctx.fillRect(0,horizon,W,H+abs(horizon))
 polys=[]
 let wet=ctx.createLinearGradient(0,horizon,0,H)
 wet.addColorStop(0,'#ae7e79');wet.addColorStop(.32,'#474452');wet.addColorStop(1,'#191d31')
 for(let r of roads){
 if(hypot(p.x-r.x,p.y-r.y)>r.l+154)continue
 rect(r,r.l/2,0,0,r.l+3,16,'#87838a',650)
 rect(r,r.l/2,0,0,r.l+2,11.1,'#c4b7ab',580)
 rect(r,r.l/2,0,0,r.l+1,10.6,wet,490)
 for(let j=1;j<r.l;j+=2.65){
 let u=r.x+r.y+j
 if(hypot(r.x+j*r.c-p.x,r.y+j*r.s-p.y)>68)continue
 rect(r,j,(rand(u)-.5)*9,.02,2+rand(u+1)*5,.03+rand(u+2)*.21,'#dcc1b20e',449)
 for(let k of [-1,1]){
 rect(r,j,k*2.3,.02,2.65,.56,'#d4ac8f0c',432)
 rect(r,j,k*4.85,.02,2.65,.25,'#201b2877',436)
 }
 }
 for(let i=0;i<r.l;i+=7)rect(r,i,0,.025,3,.12,'#ebc18e',430)
 for(let side of [-1,1]){
 rect(r,r.l/2,side*5,.03,r.l,.1,'#e5dad1',430)
 for(let j=8;j<r.l;j+=19)tree(at(r,j,side*8.6),j+r.x);for(let j=12;j<r.l;j+=35){
 let a=at(r,j,side*7.6);if(hypot(a.x-p.x,a.y-p.y)>84)continue
 box(a,0,0,0,.085,.085,5,'#272c3e');box(a,0,-side*.63,5,.12,1.42,.105,'#343444')
 box(a,0,-side*1.32,4.89,.28,.69,.12,'#ffdfa4')
 for(let d=1;d<=4;d++)rect(a,0,-side*3,.04,2*d,.69*d,'#ffa85614',412)
 
 }
 }}
 for(let b of blocks)house(b)
 house({...guide,w:7,l:10,h:40,hp:100,tint:3},true)
 rect(gate,0,0,.06,8,3.6,'#428fff99',310)
 for(let h of people)walker(h)
 for(let o of traffic)if(hypot(o.x-p.x,o.y-p.y)<110)vehicle(o)
 if(over)vehicle(p,true)
 else {
 for(let k of [-1,1])poly('#ffdda817',[point(p,1,k*.64,.07),point(p,15,k*4,.07),point(p,15,-k*.4,.07)],227)
 if(p.damage>28)for(let j=0;j<7;j++)box(p,1.5+sin(j)*.39,cos(j)*.35,.9+(t+j*.43)%2.8,.34,.39,.43,'#35334566')
 }
 for(let o of bits)if(!o.red||!$('safe').checked)box({...o,a:t*8},0,0,o.time*2,.12,.09,.08,o.red?'#aa1722':'#ffc472')
 polys.sort((a,b)=>b[0]-a[0])
 for(let [,color,v] of polys){if(!color){v();continue}ctx.fillStyle=color;ctx.beginPath();for(let q of v)ctx.lineTo(...q);ctx.closePath();ctx.fill()}
 for(let o of traffic){
 if(hypot(o.x-p.x,o.y-p.y)>67)continue
 for(let k of [-1,1]){
 const [x,y,z]=proj(...point(o,cos(o.a-p.a)<0?o.l*.51:-o.l*.51,k*.57,.6))
 if(z<2)continue
 const a=W*.5+F*x/z,b=H*.52+F*y/z,r=F*.82/z
 const fx=ctx.createRadialGradient(a,b,0,a,b,r)
 fx.addColorStop(0,cos(o.a-p.a)<0?'#fff5d5ca':'#ff2806a0');fx.addColorStop(1,'#ff9a4a00')
 ctx.fillStyle=fx;ctx.fillRect(a-r,b-r,r*2,r*2)
 }}
 const dark=ctx.createRadialGradient(W*.5,H*.48,H*.27,W*.5,H*.5,hypot(W,H)*.61)
 dark.addColorStop(0,'#090c1a00');dark.addColorStop(1,'#090819ba');ctx.fillStyle=dark;ctx.fillRect(0,0,W,H)
 let fog=ctx.createLinearGradient(0,horizon,0,horizon+H*.20);fog.addColorStop(0,'#edad9140');fog.addColorStop(1,'#eda99000');ctx.fillStyle=fog;ctx.fillRect(0,0,W,H)
 surfaceDetail();if(!over){glowAt(ctx,W*.7,horizon-30,H*.45,"#ffba6d80");coach()}
 hud()
}
const distance=()=>hypot(p.x-gate.x,p.y-gate.y)
function canEnter(){return distance()<8&&abs(p.v)<12}
function hud(){
 $('state').textContent=' · '+surface+' · урон '+Math.round(p.damage)+'%'
 $('speed').textContent=Math.round(abs(p.v)*.3)
 $('info').textContent=paused?'Пауза':osmlabel|| (real?'© OpenStreetMap contributors · ODbL':'Владимир · эскиз центра')
 $('hint').textContent=p.damage>=100?'Машина разбита · R':auto?'Автоподъезд · WASD отменяет':p.v<0?'Задний ход':'До Atlas '+Math.round(distance())+' м'
 $('door').disabled=!canEnter();$('door').textContent=canEnter()?'E · Войти в Atlas':'Atlas · остановка у метки'
 let r=min(W,H)*.104,x=r+19,y=H-r-95
 ctx.save();ctx.beginPath();ctx.arc(x,y,r,0,PI*2);ctx.clip();ctx.fillStyle='#10192bea';ctx.fillRect(x-r,y-r,2*r,2*r)
 ctx.translate(x,y);ctx.rotate(-p.a-PI/2);let f=r/110
 for(let o of roads){ctx.strokeStyle='#7d91ac';ctx.lineWidth=5;ctx.beginPath();ctx.moveTo((o.x-p.x)*f,(o.y-p.y)*f);ctx.lineTo((o.x+o.l*o.c-p.x)*f,(o.y+o.l*o.s-p.y)*f);ctx.stroke()}
 for(let o of traffic){ctx.fillStyle='#ff8265';ctx.fillRect((o.x-p.x)*f-2,(o.y-p.y)*f-2,4,4)}
 let v=min(f,(r-8)/max(1,distance()));ctx.fillStyle='#67ddff';ctx.beginPath();ctx.arc((gate.x-p.x)*v,(gate.y-p.y)*v,5,0,7);ctx.fill();ctx.restore()
 ctx.fillStyle='white';ctx.beginPath();ctx.moveTo(x,y-8);ctx.lineTo(x-5,y+5);ctx.lineTo(x+5,y+5);ctx.fill()
 if(tone)tone.frequency.value=48+abs(p.v)*.32
}
function enter(){if(active&&!paused&&canEnter())parent.postMessage('atlas-arrive','*')}
function loop(ms){
 if(!active)return
 clock+=min(.10,(ms-(last||ms))/1000);last=ms
 while(clock>=1/120){if(!paused)tick(1/120);clock-=1/120}
 scene();frameId=requestAnimationFrame(loop)
}
function run(){reset();auto={s:6,speed:0};paused=false}
$('ride').onclick=run;$('repair').onclick=reset;$('cam').onclick=()=>over=!over
$('model').onchange=e=>{model=e.target.selectedIndex;reset()}
$('door').onclick=enter
$('pause').onclick=()=>{paused=!paused;syncSound()}
function syncSound(){if(audio)active&&!paused&&!muted?audio.resume():audio.suspend()}
let muted=true
$('sound').onclick=()=>{if(!audio){audio=new AudioContext();tone=audio.createOscillator();let vol=audio.createGain();tone.type='triangle';vol.gain.value=.045;tone.connect(vol).connect(audio.destination);tone.start()}
 muted=!muted;syncSound();$('sound').textContent=muted?'Звук':'Выкл. звук'}
onkeydown=e=>{
 if(geoOpen){if(e.code==="Escape")closeGeo();return}
 if(e.code==="KeyM"&&!e.repeat){showGeo();return}
 if(e.code==='KeyE')enter()
 if(e.code==='KeyR')reset()
 if(e.code==='KeyV'&&!e.repeat)over=!over
 if(e.code==='Escape'&&!e.repeat)$('pause').onclick()
 if(/^(Key[WASD]|Arrow.*|Space)$/.test(e.code)){key[e.code]=true;auto=false;e.preventDefault()}
}
onkeyup=e=>key[e.code]=false;onblur=()=>key={}
for(let b of document.querySelectorAll('[data-k]')){
 b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);auto=false;key[b.dataset.k]=true}
 b.onpointerup=b.onpointercancel=()=>key[b.dataset.k]=false
}
addEventListener('message',e=>{
 if(e.source!==parent)return
 if(e.data==='leave'){active=false;key={};cancelAnimationFrame(frameId)}
 if(e.data==='return'&&!active){active=true;size();last=0;frameId=requestAnimationFrame(loop)}
 syncSound()
})
function readMap(text){
 let elements
 if(text.trim().startsWith('{'))elements=JSON.parse(text).elements
 else{
 let doc=new DOMParser().parseFromString(text,'application/xml')
 elements=[...doc.querySelectorAll('node,way')].map(el=>({type:el.tagName,id:el.getAttribute('id'),lat:+el.getAttribute('lat'),lon:+el.getAttribute('lon'),nodes:[...el.querySelectorAll('nd')].map(n=>n.getAttribute('ref')),tags:Object.fromEntries([...el.querySelectorAll('tag')].map(n=>[n.getAttribute('k'),n.getAttribute('v')]))}))
 }
 let nodes=new Map(),paths=[]
 for(let e of elements)if(e.type==='node'&&abs(e.lon-40.397)<.19&&abs(e.lat-56.127)<.13)nodes.set(e.id,xy(e.lon,e.lat))
 for(let e of elements)if(e.type==='way'&&/^(primary|secondary|tertiary|residential|living_street|service|unclassified|trunk|primary_link)$/.test(e.tags?.highway)){
 let path=e.nodes.map(id=>nodes.get(id))
 if(path.length>1&&path.every(Boolean))paths.push(path)
 }
 if(!paths.length||paths.length>3500||paths.reduce((a,p)=>a+p.length-1,0)>3500)throw Error('Карта')
 mapData(paths,true);osmlabel=''
}
$('osm').onclick=async()=>{
 osmlabel='Запрос карты…'
 try{let res=await fetch('https://api.openstreetmap.org/api/0.6/map.json?bbox=40.393,56.124,40.414,56.133',{signal:AbortSignal.timeout(20000)})
 if(!res.ok)throw Error();const text=await res.text();readMap(text);try{localStorage.setItem('atlasVladimir1',text)}catch{}}catch{osmlabel=real?'© OSM · сохранённая карта':'Эскиз · сеть недоступна, откройте .osm'}
}
$('file').onchange=async e=>{try{let file=e.target.files[0];if(file.size>16e6)throw Error();readMap(await file.text())}catch{osmlabel='Ошибка файла · нужна карта Владимира'}finally{e.target.value=''}}
// View-dependent detail pass for the fixed chase camera. Physics uses the same car footprint.
function coach(){
 const c=ctx,m=p.m,n=m===1,v=m===2
 const [light,base,shade,deep]=[['#ff9160','#b72f21','#6d141b','#330e19'],['#dce4bd','#778671','#37493d','#1c262c'],['#b2d9f0','#3967a2','#193562','#101729']][m]
 const z=proj(p.x,p.y,0),y=H*.52+F*z[1]/z[2]
 const size=F/(n?1260:1240)
 c.save();c.translate(W/2,y+size*26);c.scale(size,size);c.rotate(-.021*steering*min(1,abs(p.v)/80)+shake*.009*sin(86*t))
 function grad(y,h,...cols){let g=c.createLinearGradient(0,y,0,y+h);cols.forEach((a,i)=>g.addColorStop(i/(cols.length-1),a));return g}
 function box(x,y,w,h,r,color,border){
  c.beginPath();c.roundRect(x,y,w,h,r);c.fillStyle=color;c.fill()
  if(border){c.strokeStyle=border;c.lineWidth=1.25;c.stroke()}
 }
 function path(fill,...pts){c.beginPath();c.moveTo(...pts[0]);for(let a of pts.slice(1))a.length===2?c.lineTo(...a):c.bezierCurveTo(...a);c.closePath();c.fillStyle=fill;c.fill()}
 function line(f,w,...pts){c.beginPath();for(let a of pts)c.lineTo(...a);c.strokeStyle=f;c.lineWidth=w;c.stroke()}
 function ellipse(x,y,r,h,f){c.beginPath();c.ellipse(x,y,r,h,0,0,2*PI);c.fillStyle=f;c.fill()}
 function txt(str,x,y,px,color,font='Arial'){c.fillStyle=color;c.textAlign='center';c.font='bold '+px+'px '+font;c.fillText(str,x,y)}
 const chrome=grad(-9,16,'#39353d','#ebcbb0','#758091','#111927','#3f4651')
 for(let k=0;k<12;k++)ellipse(0,53,183-k*4,43-k*1.9,'#0b081420')
 c.translate(0,sin(t*10)*min(1,abs(p.v)/95)+shake*6*sin(t*33))
 for(let side of [-1,1]){
  c.save();c.scale(side,1)
  box(119,-2,48,86,8,grad(0,86,'#070712','#161626','#080a11'))
  for(let i=0;i<6;i++)box(124+i*7,46,2,33,1,'#050710')
  line('#191b27',7,[128,-133],[155,-144],[175,-141])
  box(150,-153,32,15,6,grad(-153,15,light,base,'#12131d'))
  box(154,-150,23,9,3,'#292d3a','#141924')
  c.restore()
 }
 const top=n?-262:v?-228:-219,glassEnd=n?-71:v?-100:-107
 path(grad(top,300,light,base,shade,base,deep),[-168,29],[-165,-66],[-125,top+8],[-120,top-6,120,top-6,125,top+8],[165,-66],[168,29])
 path(grad(top,46,light,'#ffdfbd',light,base,shade),[-119,top+4],[-99,top-3,87,top-3,119,top+4],[133,top+46],[-133,top+46])
 if(n){for(let k of [-1,1])line('#121b24',6,[k*106,top-4],[k*121,top+51])}
 const win=top+39
 for(let j=0;j<3;j++){
 let k=j*3
 path(['#c9bca8','#10111b',grad(win,glassEnd-win,'#0f1c31','#314260','#8a8591','#333b4d')][j],[-130+k,win+k],[-108,win-7+k,108,win-7+k,130-k,win+k],[147-k,glassEnd-k],[-147+k,glassEnd-k])
 }
 for(let j=0;j<2;j++)box(-103+j*158,glassEnd-28,48,21,8,'#1617269e')
 for(let i=0;i<10;i++)line('#fca68355',.85,[-126-i,win+9+i*(glassEnd-win-16)/10],[126+i,win+9+i*(glassEnd-win-16)/10])
 path('#dae9fa20',[-117,win+4],[-47,win+3],[-99,glassEnd-9],[-133,glassEnd-9])
 if(n)line('#181c21',5,[55,-78],[-71,-101])
 box(-34,glassEnd-14,68,5,2,key.Space?'#ff4730':'#792529')
 path(grad(glassEnd,-glassEnd+45,deep,base,light,shade,base,deep),[-155,glassEnd],[155,glassEnd],[171,-54],[165,39],[-165,39],[-171,-54])
 box(-166,-59,332,94,v?23:9,grad(-59,94,light,base,shade,deep,base,shade),'#171629')
 line('#ffddbaaa',2,[-158,-54],[0,-57],[158,-54])
 if(!n)txt(v?'L   A   D   A':'В А З',0,-37,v?11:10,'#ece3d6')
 const lightY=v?-47:-34
 for(let s of [-1,1]){
  c.save();c.scale(s,1)
  c.shadowColor='#ff2600';c.shadowBlur=(key.Space?34:12)*size
  box(86,lightY,77,30,v?12:4,grad(lightY,30,'#ee4a34','#870a19','#4b0313'),'#21111a')
  c.shadowBlur=0
  if(v){
   line('#ff392b',7,[79,-40],[153,-41],[138,-22],[107,-22])
   line('#ffbca2',2,[79,-41],[152,-42],[138,-23])
  }else{
   for(let j=0;j<4;j++)box(89+j*18,lightY+3,16,22,2,[key.Space?'#ffcc8c':'#ff1f14','#f5321c','#d7c1b3','#f78528'][j])
   for(let j=0;j<6;j++)line('#45122587',1,[88,lightY+5+j*4],[161,lightY+5+j*4])
  }
  line('#181c2690',1,[82,-53],[82,6],[0,6])
  c.restore()
 }
 box(-168,15,336,32,9,grad(15,33,'#555866','#101321','#0b0c10','#232634'))
 box(-165,16,330,6,3,n?'#212636':chrome)
 ellipse(-100,49,14,7,'#999fa2');ellipse(-100,49,12,5,'#06070b')
 let plateX=n?-98:0
 box(plateX-53,-28,106,27,4,'#11131b')
 box(plateX-49,-25,98,21,2,'#dddcd6')
 txt(['А 707 ВН','Н 404 ВН','Т 033 ВН'][m],plateX-12,-9,15,'#151927')
 line('#191922',1,[plateX+24,-25],[plateX+24,-4]);txt('33',plateX+36,-13,12,'#121523');txt('RUS',plateX+36,-6,6,'#1a1a24')
 if(n){
 for(let k of [62,53,38,31,15,9])ellipse(37,-32,k,k,['#171820','#313342','#a69f97','#484753','#777882','#202332'][[62,53,38,31,15,9].indexOf(k)])
 for(let j=0;j<8;j++)ellipse(37+23*cos(j*PI/4),-32+23*sin(j*PI/4),5,5,'#171720')
 }
 for(let i=0;i<p.damage*.75;i++){let x=rand(i+4)*300-150,b=rand(i+9)*80-61;line('#1a1229a0',1+rand(i)*2,[x,b],[x-7,b+6],[x+2,b+9])}
 c.restore()
}
function glowAt(c,x,y,r,f){
 let g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,f);g.addColorStop(1,'#ff915000');c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2)
}
let treeTex,grainTex
function surfaceDetail(){
 if(typeof document.createElement!=='function')return
 if(!grainTex){
 let a=document.createElement('canvas');a.width=a.height=320;let b=a.getContext('2d')
 for(let i=0;i<26000;i++){b.fillStyle=i%2?'#ffffff22':'#0000163b';b.fillRect(rand(i)*320,rand(i+142)*320,rand(i+3)*2+.3,.95)}
 grainTex=ctx.createPattern(a,'repeat')
 }
 ctx.save();ctx.globalAlpha=.16;ctx.fillStyle=grainTex;ctx.translate(0,travelGrain%320);ctx.fillRect(0,-320,W,H+640);ctx.restore()
}
let travelGrain=0
function tree(o,seed){
 if(typeof document.createElement!=='function'||hypot(o.x-p.x,o.y-p.y)>110)return
 if(!treeTex){
 treeTex=document.createElement('canvas');treeTex.width=256;treeTex.height=360
 let c=treeTex.getContext('2d')
 for(let j=0;j<42;j++){
 const x=128+175*(rand(j+20)-.5),y=42+rand(j+99)*130
 c.strokeStyle='#342936';c.lineWidth=j===0?14:3;c.beginPath();c.moveTo(128,358);c.lineTo(130,208);c.lineTo(x,y);c.stroke()
 }
 for(let i=0;i<4800;i++){
 const r=Math.sqrt(rand(i)),u=rand(i+3188)*PI*2,x=128+109*r*cos(u),y=120+100*r*sin(u)
 c.fillStyle=['#262936','#444136','#735239','#aa6337','#ed9851','#ffd584'][clamp(Math.floor((x-y)*.012+rand(i+1)*3+1),0,5)]
 c.beginPath();c.arc(x,y,rand(i+142)*4.7+.8,0,7);c.fill()
 }
 }
 let [x,y,d]=proj(o.x,o.y,0)
 if(d<2)return
 let h=F*(5+rand(seed+o.x)*3.2)/d,w=(.53+rand(o.y)*.35)*h
 if(abs(x*F/d)>W/2+w)return
 polys.push([d,null,()=>ctx.drawImage(treeTex,W/2+F*x/d-w/2,H*.52+F*y/d-h,w,h)])
}

mapData(fallback());try{const stored=localStorage.getItem('atlasVladimir1');if(stored)readMap(stored)}catch{}
frameId=requestAnimationFrame(loop)
function walker(h){
 if(hypot(h.x-p.x,h.y-p.y)>68)return
 let coat=['#c67c48','#486784','#3d3748','#785261'][h.id%4]
 if(h.fall>0){
 box(h,0,0,.09,.86,.43,.3,coat)
 for(let k of [-1,1])box(h,-.72,.12*k,.06,.69,.18,.18,'#232637')
 box(h,.51,0,.1,.23,.26,.24,'#c69578');return
 }
 const swing=sin(t*6+h.id)
 rect(h,.31,.2,.06,1.38,.51,'#16132755',238)
 for(let side of [-1,1]){
 let x=side*swing*.16
 box(h,x,side*.123,.06,.16,.16,.41,'#212539')
 box(h,x*.44,side*.122,.44,.19,.18,.41,'#2d3447')
 box(h,x+.046,side*.12,.03,.25,.16,.12,'#221d28')
 box(h,-x*.5,side*.26,1.03,.16,.139,.39,coat)
 box(h,-x,side*.26,.83,.14,.133,.235,'#262437')
 }
 box(h,0,0,.76,.35,.46,.65,coat)
 box(h,0,0,1.39,.28,.34,.1,'#30303c')
 box(h,0,0,1.47,.24,.23,.24,'#e0ac90')
 box(h,-.03,0,1.65,.29,.26,.11,'#3a2b2b')
}
