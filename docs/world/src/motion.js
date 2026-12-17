// SilentDrive 0.8.1 | автономный модуль, 12 единиц на метр
// season 0 зима, 1 весна, 2 лето, 3 осень. Шаг 1/60 секунды.
// В drive после расчёта gas и steer заменить блок от let maxV до let u=x (не включая let u=x) вызовом
// ;({v,a,slide}=motion({v,a,slide,damage},{gas,steer,brake:!!key.Space},dt,season.selectedIndex,off,m))
// В исходном drive переменная m — строка spec.
function motion(s, input, dt, season, off, car) {
 const clamp=(n,l,h)=>Math.max(l,Math.min(h,n))
 const grip=[.49,.78,1,.69][season]*(off ? .68:1)
 const brake=input.brake||s.damage>=100
 const limit=car[6]*(1-s.damage/130)*(off ? .48:1)
 const target=brake?0:input.gas<0?-Math.min(80,limit):input.gas*limit
 const reversing=target*s.v<0
 const rate=brake||reversing?96*grip:!target?52:car[5]*Math.sqrt(grip)
 const delta=(reversing?0:target)-s.v
 s.v+=clamp(delta,-rate*dt,rate*dt)
 const yaw=input.steer*clamp(s.v/73,-1,1)*1.95*(.7+.3*grip)
 s.a+=yaw*dt
 s.slide+=(-yaw*s.v*(1.25-grip)*(brake?1.7:1)-s.slide*(2+6*grip))*dt
 return s
}
function testMotion(){
 const results=[]
 for(let season=0;season<4;season++)for(let dir of [1,-1]){
 let s={v:dir*(dir===1?150:70),a:0,damage:0,slide:0},d=0
 for(let j=0;j<600&&s.v;j++){
 const old=s.v
 motion(s,{gas:-dir,steer:0,brake:true},1/60,season,false,[0,0,0,0,0,91,254])
 if(old*s.v<0||Math.abs(s.v)>Math.abs(old))throw Error("brake")
 d+=Math.abs(s.v+old)/1440
 }
 if(s.v!==0)throw Error("stop")
 results.push([season,dir,+d.toFixed(2)])
 }
 return results
}
