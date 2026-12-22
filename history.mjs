// Run from the main checkout with node history.mjs.
import { createServer } from 'node:http'
import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'

const versions = [
 ['v1a','First solver','52 strands · 1.5 px · immediate sleep'],
 ['v1b','Impulse limits','Lower threshold · slow input can be lost'],
 ['v1','Vertical yarn','50 ms quiet period · three presets'],
 ['v2a','First curtain','168 strands · slack loops · warp slider'],
 ['v2b','Density test','Adjusted soft preset · reconstructed draft'],
 ['v2','Ivory curtain','0.9 px · free ends · before refinement'],
 ['v3','Indigo & ivory','1.4 px · supported spans · refined fibres'],
 ['v4','Cotton curtain','3.6 px · textured plies · deeper side clusters'],
 ['materials','3D material study','Separate experiment · switch 12 ↔ 168 yarns'],
 ['density','Cotton density','9 px cotton · 48 to 96 yarns'],
 ['hero','Hero composition','A / B / C to compare · H for controls'],
 ['pullback','Warp pullback','72 visible yarns · variable warp density'],
 ['poster','Exhibition poster','Individual timing · responsive cotton · H for controls'],
 ['tactile','Tactile cotton','Hold and pull · tap to pluck · H for controls'],
 ['weave','Repetition','Scroll through alignment to weave · H for diagnostics'],
 ['indigo','Deep indigo','Shared cotton dye · uninterrupted visual transition'],
 ['choreography','Material choreography','Travelling tension · curved textile · 1.25× approach'],
 ['textile','Indigo diamonds','Figured cotton · 6.5 screens · 1.25× approach'],
 ['tempo','Accelerated weave','Figured cotton · 2.925 screens · 2× approach'],
 ['continuity','Continuous warp','Retained surface fibres · local crossing detail'],
 ['lens','Within the Weave','Live 3.5× lens · one screen of exploration'],
 ['drape','Natural Cotton','Shared folds · 150vh exploration · lower edge'],
 ['cotton-c','Approved cotton','Shared textile fixture · photographic references'],
 ['cotton-d','Migrating fibres','Elliptical plies · filament relief'],
 ['cotton-e','Directional light','Tangent scattering · occlusion'],
 ['cotton-f','Exterior fibres','Instanced loops · hair · fraying'],
 ['cotton-g','Macro cotton','Final lab · synchronized C–G · live 7× lens'],
 ['cotton-photo','Photographic Magnification','Completed draft · registered photograph · A/B/C lens'],
 ['cotton-atlas','Generated cotton','AI macro sample · registered full weave'],
 ['cotton-light','Colour and light','Current, Rich Indigo and Photographic Cotton · synchronised lighting study'],
 ['cotton-hybrid','Hybrid Photographic Cotton','Live fibres · fold registration · progressive weaving'],
 ['narrative-original','Original narrative','Preserved complete ending · original camera and material'],
 ['narrative-hybrid','Hybrid Photographic Narrative','Full scroll · live yarns · photographic folds and lens · paired winding'],
 ['narrative-navigation','Hybrid Photographic Narrative · revised jumps','Frame-synchronised stage navigation · same materials and choreography'],
 ['narrative-cotton','B · Photographic Cotton','Original narrative · lab preset 2 · procedural lens'],
 ['narrative-photo-lens','C · Generated Reference lens','Photographic Cotton · registered lens only'],
 ['narrative-cotton-controls','C · Photographic Cotton final','Registered lens · original controls with lab defaults'],
 ['narrative-winding','Connected winding','Retained textile edge · curved feeds · reversible hand-wound layers'],
 ['narrative-sequential','Sequential winding','Individual loops · staggered take-up · two retained warp ends'],
 ['narrative-early','Earlier winding','Winding during gathering · fewer simultaneous loops'],
 ['narrative-direct','Direct winding','Individual curves from the hem to the winding layers'],
 ['narrative-editorial','Editorial still life','Longer curved ends · live draped corner · portrait and desktop framing'],
 ['narrative-focus','Narrative typography','Timed focus · contour shadows · lens-aware cues · staggered ending'],
 ['narrative-reading','Caption clarity','Stronger letter contours · longer reading windows · stationary cursor fix'],
 ['narrative-timed','Timed captions','Five focused seconds · sequential fades · soft black glow'],
 ['narrative-glow','Wider glow','Soft black falloff behind intermediate captions'],
]
const pages=new Map()
pages.set('/materials/THREE-LICENSE.txt',['text/plain',readFileSync('.lab-versions/materials/dist/THREE-LICENSE.txt')])
pages.set('/density/THREE-LICENSE.txt',['text/plain',readFileSync('.lab-versions/density/dist/THREE-LICENSE.txt')])
pages.set('/hero/THREE-LICENSE.txt',['text/plain',readFileSync('.lab-versions/hero/dist/THREE-LICENSE.txt')])
for(const [id] of versions){
 const root=join('.lab-versions',id,'dist')
 if(['cotton-photo','cotton-atlas','cotton-light','cotton-hybrid'].includes(id)){
   for(const file of readdirSync(join(root,'exports'))){
     pages.set('/'+id+'/exports/'+file,[file.endsWith('.png')?'image/png':'application/json',readFileSync(join(root,'exports',file))])
   }
 }
 if(id.startsWith('cotton-')||id.startsWith('narrative-')) pages.set('/'+id+'/THREE-LICENSE.txt',['text/plain',readFileSync(join(root,'THREE-LICENSE.txt'))])
 if(['pullback','poster','tactile','weave','indigo','choreography','textile','tempo','continuity','lens','drape'].includes(id)) pages.set('/'+id+'/THREE-LICENSE.txt',['text/plain',readFileSync(join(root,'THREE-LICENSE.txt'))])
 const html=readFileSync(join(root,'index.html'),'utf8')
 pages.set('/'+id+'/', ['text/html',html.replaceAll('"/assets/', '"/'+id+'/assets/')])
 for(const asset of readdirSync(join(root,'assets'))){
   if(asset.endsWith('.jpg')){
     pages.set('/'+id+'/assets/'+asset,['image/jpeg',readFileSync(join(root,'assets',asset))])
     continue
   }
   if(asset.endsWith('.png')){
     pages.set('/'+id+'/assets/'+asset,['image/png',readFileSync(join(root,'assets',asset))])
     continue
   }
   if(/\.(woff2|ttf)$/.test(asset)){
     pages.set('/'+id+'/assets/'+asset,['font/'+asset.split('.').pop(),readFileSync(join(root,'assets',asset))])
     continue
   }
   if(!/\.(css|js)$/.test(asset)) continue
   const js=asset.endsWith('.js')
   pages.set('/'+id+'/assets/'+asset,[js?'text/javascript':'text/css',js?readFileSync(join(root,'assets',asset)):readFileSync(join(root,'assets',asset),'utf8').replaceAll('/assets/','/'+id+'/assets/')])
 }
}
for(const review of ['cotton-review','winding-review'])for(const file of readdirSync('.lab-versions/'+review)){
 if(file==='index.html'||file.endsWith('.jpg'))pages.set('/'+review+'/'+(file==='index.html'?'':file),[file==='index.html'?'text/html':'image/jpeg',readFileSync('.lab-versions/'+review+'/'+file)])
}
const options=versions.map(([id,name])=>`<option value="${id}">${id} · ${name}</option>`).join('')
pages.set('/', ['text/html',`<!doctype html><html lang="en"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Thread Physics Lab · History</title>
<style>
*{box-sizing:border-box}body{margin:0;background:#252425;color:#eee5d5;color-scheme:dark;font:14px system-ui}
main{display:grid;grid-template-columns:1fr 1fr;gap:1px;height:100dvh}
section{display:flex;flex-direction:column;min-width:0;background:#151515}
header{display:flex;align-items:center;gap:10px;padding:12px 14px 5px}
select,a{font:inherit;padding:7px;border-radius:5px;border:1px solid #494744;background:#252423;color:inherit;text-decoration:none}
select{flex:1;min-width:0}small{padding:3px 15px 13px;color:#c4bdb1}iframe{flex:1;width:100%;border:none}
@media(max-width:760px){main{grid-template-columns:1fr;grid-template-rows:1fr 1fr}section{min-height:0}}
</style><main></main>
<script>
const versions=${JSON.stringify(versions)}
const pair=location.search==='?cotton'?['cotton-c','cotton-g']:['lens','drape']
for(const [i,initial] of pair.entries()){
 const panel=document.createElement('section')
 panel.innerHTML='<header><select aria-label="Version '+(i+1)+'">${options}</select><a target="_blank" rel="noopener">Open ↗</a></header><small></small><iframe></iframe>'
 document.querySelector('main').append(panel)
 const select=panel.querySelector('select')
 select.value=initial
 select.onchange=()=>{
  const [id,name,note]=versions.find(([key])=>key===select.value)
  panel.querySelector('small').textContent=note
  const frame=panel.querySelector('iframe')
  frame.title=name
  frame.src=panel.querySelector('a').href='/'+id+'/'+(id==='cotton-hybrid'?'?hybrid':id==='cotton-light'?'?tones':['cotton-photo','cotton-atlas'].includes(id)?'?photo':'')
 }
 select.onchange()
}
</script></html>`])
createServer((req,res)=>{
 const item=pages.get(req.url.split('?')[0])
 if(!item){res.writeHead(404);res.end();return}
 res.writeHead(200,{'Content-Type':item[0]+'; charset=utf-8','Cache-Control':'no-store'})
 res.end(item[1])
}).listen(5180,'127.0.0.1',()=>console.log('http://127.0.0.1:5180/'))
