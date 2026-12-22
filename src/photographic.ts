import type {Parameters} from './spatial'
import type {DyeOverride} from './palette'
import * as T from 'three'
import {model} from './model'
import {lighting,lightingUniforms,lights,tune,perturb,finish} from './light'

// cotton-light benchRender preset 2. Keep the website vertex positions,
// including its original detail uniform. Only the fragment uses lab detail.
export function cottonPass(mat:T.MeshStandardMaterial,uniforms:Record<string,T.IUniform>,
 vertex:string,bend:string,shade:string,surface:string,key:T.DirectionalLight,ambient:T.AmbientLight){
 const preset=2
 const fill=new T.DirectionalLight(0xf4f6ff,0)
 lights(preset,key,ambient,fill,1)
 mat.roughness=lighting.roughness
 uniforms.crossings=uniforms.paths
 uniforms.microDetail={value:lighting.micro}
 uniforms.plyShade={value:lighting.ply}
  const original=model(4,bend,surface)
 const more=original.uniforms
 const exact=bend+`
 float offset=mod(spec.y,6.28318)+float(gl_InstanceID%plies)*2.0944;
 float along=center.w/spec.x;
 strandUV=vec4(along/8.+offset,angle/6.2831853+along*.156+offset+.023*u_migration*sin(along*u_frequency+offset),center.z/R,along);
 lay=normalize(vec3(normalize(dir+vec2(.000001)),0.)+.39*(-axis*sin(phase)+eye*cos(phase)));
 contactKnot=vec3(index,float(row),woven?R:0.);
 `
 const {body,paint,extra}=tune(preset,preset===2?exact:original.body,original.paint,original.extra)
 mat.customProgramCacheKey=()=>'cotton'+preset
 mat.onBeforeCompile=s=>{
 Object.assign(s.uniforms,uniforms,more,preset?lightingUniforms:{})
 s.vertexShader=vertex+extra+s.vertexShader.replace('#include <beginnormal_vertex>',body).replace('#include <begin_vertex>','vec3 transformed=yarnPosition;')
 s.fragmentShader=shade+extra+'uniform float microDetail,plyShade;\n'+s.fragmentShader.replace('#include <color_fragment>',paint.replaceAll('detail','microDetail').replaceAll('shadowAmount','plyShade'))
 }
 if(preset){
 const compile=mat.onBeforeCompile
 mat.onBeforeCompile=(s,r)=>{
 compile.call(mat,s,r)
 s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',finish+'\n#include <opaque_fragment>')
 if(preset===2)s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\n'+perturb)
 }
 }

 const prepass=new T.ShaderMaterial({
 uniforms,side:T.DoubleSide,colorWrite:false,
 vertexShader:vertex+'void main(){'+bend+'gl_Position=projectionMatrix*modelViewMatrix*vec4(yarnPosition,1.);}',
 fragmentShader:'void main(){gl_FragColor=vec4(1.);}'
 })
 const depths=new Map<T.WebGLRenderer,T.WebGLRenderTarget>()
 const proxy=new T.Mesh(new T.BufferGeometry(),prepass)
 proxy.frustumCulled=false
 const size=new T.Vector2()
 function render(r:T.WebGLRenderer,scene:T.Scene,camera:T.OrthographicCamera,mesh:T.Mesh,diameter:number){
  let depth=depths.get(r)
  r.getDrawingBufferSize(size)
  if(!depth){
   depth=new T.WebGLRenderTarget(size.x,size.y,{depthTexture:new T.DepthTexture(size.x,size.y,T.UnsignedIntType)})
   depths.set(r,depth)
  }
  depth.setSize(size.x,size.y)
  lightingUniforms.depthField.value=depth.depthTexture!
  lightingUniforms.radiusPx.value=size.x*camera.zoom*diameter*.5/(camera.right-camera.left)
  proxy.geometry=mesh.geometry
  const clear=r.autoClear
  r.autoClear=true
  r.setRenderTarget(depth)
  r.render(proxy,camera)
  r.setRenderTarget(null)
  r.autoClear=clear
  r.render(scene,camera)
 }
 function controls(s:Parameters&DyeOverride){
  lighting.angle=s.direction
  lighting.key=s.power
  lighting.ambient=s.ambient
  lights(preset,key,ambient,fill,1)
  if(s.indigo)lightingUniforms.ink.value.set(s.indigo).multiplyScalar(2**((s.blue-55)/80))
  if(s.ivory)lightingUniforms.cream.value.set(s.ivory)
  mat.roughness=s.roughness
  uniforms.plyShade.value=s.shadow
 }
 return {fill,render,controls,dispose(){depths.forEach(d=>d.dispose());prepass.dispose()}}
}
