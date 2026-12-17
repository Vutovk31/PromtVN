function streets(M){
 if(view!=='building'&&view!=='city')return
 cube(0,-2,0,1400,1.2,1400,'#252937')
 for(let i=-4;i<=4;i++){
 let k=i*82
 for(let u of [-.21,.21]){
 cube(0,-1.29,k+35+u,740,.03,.09,'#bca579')
 cube(k+40+u,-1.29,0,.09,.03,740,'#bca579')
 }
 for(let j=-4;j<=4;j++){
 let z=j*82
 cube(k,-1.19,z-5,69,.37,68,'#494956')
 cube(k,-.965,z-5,65,.08,64,'#323743')
 if(cut||view==="city"||Math.abs(i)<2&&Math.abs(j)<2)continue
 for(let t=0;t<4;t++){
 let h=6+Math.abs(Math.sin(i*14+j*7+t*18))*((Math.abs(i)+Math.abs(j)>3)?39:10)
 let x=k+(t%2?16:-16),d=z-5+(t<2?15:-15)
 if(Math.hypot(x,d)<48)continue
 cube(x,h/2-1,d,24,h,22,'#232e43')
 cube(x,h-1,d,25,.46,23,M.metal)
 for(let a=3;a<h;a+=5)cube(x,a,d+11.1,20,.54,.12,(t+j+a)%4===0?M.lamp:M.glassHi)
 }
 }}
 for(let i=-3;i<=3;i++){
 cube(0,-.83,18+i*1.92,12,.16,1.81,M.stone)
 cube(0,-.71,18+i*1.92,12,.04,.09,M.lamp)
 }
 for(let x of [-27,-20,20,27])for(let z of [-25,-12,0,12,25]){
 cube(x,.7,z,.14,3,.14,M.metal);cube(x,2.27,z,.41,.22,.41,M.lamp)
 }
}
