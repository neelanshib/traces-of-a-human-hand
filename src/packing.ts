import * as T from "three"
// Periodic unwrapped ply. Individual filaments wander between the surface
// and the interior. Store relief, slope and exposed fibre coverage separately.
const cache=new Map<string,T.DataTexture>()
export function packing(k:Record<string,number>,size:number){
 const key=[size,k.packing,k.diameter,k.migration,k.frequency].join()
 if(cache.has(key))return cache.get(key)!
 let state=3417
 const random=()=> (state=state*16807%2147483647)/2147483647
 const h=size,w=4*h,heights=new Float32Array(h*w),pixels=new Uint8Array(w*h*4)
 const tau=2*Math.PI
 for(let i=0;i<Math.round(114*k.packing);i++){
 const offset=random(),phase=random()*tau,depth=random()*tau,
 cycles=Math.max(1,Math.round((1+random()*4)*k.frequency)),width=(.004+random()*.006)*h*k.diameter
 for(let x=0;x<w;x++){
 const u=x/w*tau,theta=u*cycles+phase
 const y=h*(offset+.019*k.migration*Math.sin(theta)+.004*Math.sin(u*9+depth))
 const height=.64+.33*Math.sin(theta+depth)+.11*Math.sin(7*u+phase)
 for(let j=Math.floor(y-width);j<=y+width;j++){
 const idx=(j+h)%h*w+x
 heights[idx]=Math.max(heights[idx],height*Math.sqrt(Math.max(0,1-((y-j)/width)**2)))
 }
 }
 }
 for(let i=0;i<heights.length;i++){
 const left=heights[(i+w)%heights.length],right=heights[(i-w+heights.length)%heights.length]
 pixels[4*i]=Math.min(255,heights[i]*240)
 pixels[4*i+1]=128+110*(left-right)
 pixels[4*i+2]=Math.max(0,Math.min(255,128+180*(heights[i]-(left+right)*.5)))
 pixels[4*i+3]=255
 }
 const t=new T.DataTexture(pixels,w,h)
 t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter
 t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;t.needsUpdate=true
 if(cache.size>=4){const [old,map]=cache.entries().next().value!;cache.delete(old);map.dispose()}
 cache.set(key,t)
 return t
}
