const fs=require('fs'),vm=require('vm'),assert=require('assert'),{createCanvas}=require('@napi-rs/canvas')
const html=fs.readFileSync('Atlas_World_03.html','utf8')
const sd=JSON.parse(html.split('id="driveSrc">')[1].split('</script>')[0])
let c=createCanvas(1200,800),els={city:c},sent
let w={document:{createElement:()=>createCanvas(1,1),getElementById:id=>els[id]??={},querySelectorAll:()=>[]},innerWidth:1200,innerHeight:800,addEventListener(){},requestAnimationFrame(){},onresize:null,onblur:null,onkeydown:null,onkeyup:null,parent:{postMessage:m=>sent=m},assert,console,save:name=>fs.writeFileSync(name+'.png',c.toBuffer('image/png'))}
vm.runInNewContext(sd.split('<script>')[1].split('</script>')[0]+`
scene();save('Start')
run();for(let i=0;i<9000;i++)tick(1/120)
console.log('arrival',distance(),p.v,p.damage,auto);scene();save('HQ')
assert(canEnter());enter();assert.equal(testMotion().length,8)
function straight(){
 mapData([[[0,0],[550,0]]]);traffic=[];blocks=[];people=[]
 p=car({x:0,y:0,a:0},0);key={};auto=false
}
for(let m=0;m<3;m++){
 model=m;reset();scene();save('car'+m)
}
straight();p.v=324
const other=car({x:12,y:0,a:PI},1)
Object.assign(other,{hit:1,v:12});traffic=[other]
for(let j=0;j<120;j++){tick(1/120);assert(p.x<other.x)}
console.log('front damage',p.damage,other.damage);assert(other.damage>0&&p.damage>0)
straight();p.a=PI/2;p.v=155;for(let j=0;j<85;j++)tick(1/120)
console.log('curb',p.y,surface);assert(p.y>5.3)
straight();p.v=320;blocks=[{x:9,y:0,l:4,w:10,hp:100,a:0,h:6,tint:1}]
for(let j=0;j<55;j++)tick(1/120)
assert(blocks[0].hp<=0);assert(bits.length>0);console.log('breakable building',blocks[0].hp)
straight();p.v=63;blocks=[{x:6,y:0,l:4,w:10,hp:100,a:0}]
for(let j=0;j<150;j++)tick(1/120)
assert(p.x<2&&blocks[0].hp>0)
for(let safe of [true,false]){
 straight();$('safe').checked=safe;people=[{s:4,k:0,id:0,fall:0}];p.v=153
 for(let j=0;j<32;j++)tick(1/120)
 assert(people[0].fall>0);assert.equal(bits.some(b=>b.red),!safe)
}
const fake={elements:[{type:'node',id:1,lon:40.398,lat:56.127},{type:'node',id:2,lon:40.400,lat:56.128},{type:'way',nodes:[1,2],tags:{highway:'primary'}}]}
readMap(JSON.stringify(fake));assert(real&&roads.length===1&&roads[0].a<0)
assert.throws(()=>readMap('{"elements":[]}'))
console.log('3 models, brakes, impact, curb, damage, pedestrians, OSM fixture OK')
`,w)
assert(sd.includes('id="geo"'))
Object.assign(w,{AbortController,setTimeout,clearTimeout,fetch:async()=>({ok:true,json:async()=>({elements:[{tags:{highway:'primary'},geometry:[{lon:40.401,lat:56.128},{lon:40.405,lat:56.129}]}]})})})
vm.runInNewContext(`(async()=>{
$('network').setAttribute=(k,v)=>{assert(!v.includes('NaN'))}
$('area').value='0';showGeo();assert(paused&&$('osmView').src.includes('openstreetmap.org/export'))
for(let i=1;i<=4;i++){let [a,b,c,d]=boundsGeo(i);assert(a<c&&b<d)}
$('area').value='1';viewGeo();await $('loadArea').onclick()
assert(real&&!online&&$('network').innerHTML.includes('circle'))
let prior=span;scaleGeo(.75);assert(span<prior)
closeGeo();assert(!paused)
console.log('Vladimir: 4 zones, synthetic geometry, SVG, zoom and resume OK')
})()`,w)
