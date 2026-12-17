const fs=require('fs'),assert=require('assert'),html=fs.readFileSync('Atlas_World_03.html','utf8')
const els={},noop=()=>{},ctx={createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),putImageData:noop}
function element(){return {clientWidth:750,clientHeight:520,value:'',add:noop,style:{},classList:{toggle:noop,add:noop,remove:noop},dataset:{},append:noop,appendChild:noop,replaceChildren(...kids){this.kids=kids},focus:noop,addEventListener:noop,getContext:k=>k==='2d'?ctx:null,getBoundingClientRect:()=>({width:1200,height:900,left:0,top:0}),attrs:{},setAttribute(k,v){this.attrs[k]=v}}}
const document={querySelectorAll:()=>[],getElementById:k=>els[k]??=element(),createElement:element,addEventListener:noop,body:element(),documentElement:element()},location={hash:'#cpu'},window={addEventListener:(k,f)=>{let old=els['on'+k];els['on'+k]=e=>{old?.(e);f(e)}}},Option=function(){},ResizeObserver=function(){this.observe=noop},requestAnimationFrame=()=>1,devicePixelRatio=1,matchMedia=()=>({matches:true})
document.getElementById('payload').textContent=html.split('id="payload" type="application/json">')[1].split('</script>')[0]
document.getElementById('wg02').textContent=html.split('id="wg02" type="application/json">')[1].split('</script>')[0]
const app=fs.readFileSync('app.js','utf8')
assert(html.includes(app))
const gpu=process.argv.includes("--gles");if(gpu){location.hash="";document.getElementById("scene").getContext=()=>new Proxy({bufferData:(t,v)=>global.vertices=v,getShaderParameter:()=>true,getProgramParameter:()=>true},{get:(o,k)=>o[k]||noop})}
eval(app+'\n'+fs.readFileSync('checks.js','utf8'))
