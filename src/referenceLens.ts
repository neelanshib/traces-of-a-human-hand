import * as T from 'three'
import type {Draft} from './draft'
import {atlas} from './atlas'
import {crop} from './crop'
import {registered} from './registered'

// Only the existing local lens camera receives this material. Resolve
// coordinates before cloth displacement, then rasterise the original patch.
export function referenceLens(base:T.MeshStandardMaterial){
 const material=base.clone()
 let ready=false,disposed=false,last:Draft|undefined
 const texture=new T.TextureLoader().load(new URL('./diamond-macro.png',import.meta.url).href,()=>{
   if(disposed)texture.dispose()
   else ready=true
 })
 texture.colorSpace=T.SRGBColorSpace
 const uniforms={
   photo:{value:texture},samples:{value:null as T.DataTexture|null},
   cellScale:{value:new T.Vector2(...crop.cell)},offset:{value:new T.Vector2(...crop.offset)},
   lensArea:{value:new T.Vector4()}
 }
 material.customProgramCacheKey=()=>'registered-magnifier'
 material.onBeforeCompile=(shader,r)=>{
   base.onBeforeCompile(shader,r)
   Object.assign(shader.uniforms,uniforms)
   shader.vertexShader='uniform vec4 lensArea; varying vec2 restUV;\n'+shader.vertexShader
     .replace('vec3 yarnPosition=', 'restUV=vec2(-1.);vec3 yarnPosition=')
     .replace('yarnPosition=bendCotton',`
       restUV=(vec2(yarnPosition.x,-yarnPosition.y)-lensArea.xy)/lensArea.zw;
       yarnPosition=bendCotton`)
   shader.fragmentShader=`uniform sampler2D photo,samples;
     uniform vec2 cellScale,offset;
     varying vec2 restUV;
     ${registered}
   `+shader.fragmentShader.replace('#include <opaque_fragment>',`
     vec3 scanned=referenceAt(restUV);
     if(all(greaterThanEqual(restUV,vec2(0.)))&&all(lessThanEqual(restUV,vec2(1.))))outgoingLight=scanned;
     #include <opaque_fragment>`)
 }
 return {
  forPatch(d:Draft,width:number,r:T.WebGLRenderer){
   if(!ready||!d.figured)return base
   if(last!==d){
    const {output}=atlas(d)
    const map=new T.DataTexture(output,d.columns,d.rows.length)
    map.needsUpdate=true
    uniforms.samples.value?.dispose()
    uniforms.samples.value=map
    uniforms.lensArea.value.set((width-d.width)/2,0,d.width,d.pitch*d.rows.length)
    texture.anisotropy=Math.min(4,r.capabilities.getMaxAnisotropy())
    last=d
   }
   return material
  },
  dispose(){disposed=true;texture.dispose();uniforms.samples.value?.dispose();material.dispose()}
 }
}
