const fs=require('fs'),vm=require('vm'),assert=require('assert'),{createCanvas}=require('@napi-rs/canvas')
const html=fs.readFileSync('Atlas_World_03.html','utf8')
const sd=JSON.parse(html.split('id="driveSrc">')[1].split('</script>')[0])
let c=createCanvas(960,600),els={city:c},sent
let w={emit:()=>process.stdout.write(c.toBuffer("image/jpeg",96)),document:{createElement:()=>createCanvas(1,1),getElementById:id=>els[id]??={},querySelectorAll:()=>[]},innerWidth:960,innerHeight:600,addEventListener(){},requestAnimationFrame(){},onresize:null,onblur:null,onkeydown:null,onkeyup:null,parent:{postMessage:m=>sent=m},assert,console,save:name=>fs.writeFileSync(name+'.png',c.toBuffer('image/png'))}
vm.runInNewContext(sd.split('<script>')[1].split('</script>')[0]+`
run()
for(let i=0;i<192;i++){
 for(let j=0;j<5;j++)tick(1/120)
 scene();emit()
}
`,w)
