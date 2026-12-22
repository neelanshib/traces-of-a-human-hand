import * as T from 'three'

export const standard={
 indigo:'#2b3e54',ivory:'#e5d1b0',saturation:1.04,exposure:1.08,
 key:3.25,angle:46,elevation:34,ambient:.69,fill:.42,roughness:.92,
 scatter:.88,ply:.76,occlusion:.85,contact:.86,softness:.62,micro:1.38,tone:1
}
export const lighting={...standard}
export const useLighting=new URLSearchParams(location.search).has('tones')
export const depth=new T.WebGLRenderTarget(1,1,{depthTexture:new T.DepthTexture(1,1,T.UnsignedIntType)})
export const lightingUniforms={
 ink:{value:new T.Color()},cream:{value:new T.Color()},lampVector:{value:new T.Vector3()},
 levels:{value:new T.Vector3()},shading:{value:new T.Vector4()},radiusPx:{value:0},
 depthField:{value:depth.depthTexture}
}
export function lights(preset:number,key:T.DirectionalLight,ambient:T.AmbientLight,fill:T.DirectionalLight,pixels:number){
 const c=lighting,m=lightingUniforms,rich=preset===2
 const angle=(rich?c.angle:35)*Math.PI/180
 const altitude=rich?c.elevation*Math.PI/180:Math.atan(.81)
 key.position.set(-Math.cos(angle),Math.sin(angle),Math.tan(altitude))
 key.intensity=rich?c.key:2.25
 ambient.intensity=rich?c.ambient:1.02
 fill.intensity=rich?c.fill:0
 fill.position.set(Math.cos(angle),-.42,.7)
 m.lampVector.value.copy(key.position).normalize()
 m.ink.value.set(c.indigo);m.cream.value.set(c.ivory)
 m.levels.value.set(c.exposure,c.saturation,rich?c.tone:0)
 m.shading.value.set(c.scatter,c.occlusion,c.contact,c.softness)
 m.radiusPx.value=pixels
}
const declarations=`
uniform vec3 ink,cream,lampVector,levels;
uniform vec4 shading;
uniform float radiusPx;
uniform highp sampler2D depthField;
`
// Geometry pass writes only the original ply depths. Neighbouring samples
// use the local projected yarn radius and orthographic depth in world units.
export const occlusion=`
 if(shading.z>0.){
 vec2 screen=vec2(textureSize(depthField,0));
 float blocked=0.;
 for(int j=0;j<12;j++){
 float theta=float(j)*2.399963;
 vec2 rayAO=vec2(cos(theta),sin(theta));
 float range=(.17+.83*fract(.618*float(j)))*(.33+shading.w);
 vec2 uvAO=(gl_FragCoord.xy+rayAO*radiusPx*range)/screen;
 float dz=(gl_FragCoord.z-texture2D(depthField,uvAO).x)*4999.;
 float nearOccluder=smoothstep(.21,1.8+range*3.,dz)*(1.-smoothstep(9.,37.,dz));
 blocked+=nearOccluder*(1.+.32*dot(rayAO,lampVector.xy));
 }
 diffuseColor.rgb*=exp(-2.05*shading.z*blocked/12.);
 }
`
export function tune(preset:number,body:string,paint:string,extra:string){
 if(preset===0)return {body,paint,extra}
 body=body.replace('dye=dataAt(row,2).rgb;',`
 vec3 sourceDye=dataAt(row,2).rgb;
 dye=sourceDye.b>sourceDye.r?ink:cream;`)
 if(preset===2){
 body=body.replace('.3*contactBias','.3*shading.z*contactBias').replace('.58*smoothstep','.58*shading.z*smoothstep').replace('.44*smoothstep','.44*shading.z*smoothstep')
 paint=paint.replace(/vec3 lamp=.*?;/,'vec3 lamp=lampVector;')
 .replace('u_occlusion*.47','shading.z*.47').replace('u_scatter','shading.x').replaceAll('u_occlusion','shading.y')
 paint+=occlusion
 }
 return {body,paint,extra:extra+declarations}
}
export const perturb=`
 vec3 tangentF=normalize(lay);
 vec3 acrossF=normalize(cross(normal,tangentF)+vec3(.0001));
 normal=normalize(normal+detail*(1.14*(packedPly.g-.5)*acrossF+ .45*(packedPly.b-.5)*tangentF));
`
export const finish=`
 vec3 reflectedY=outgoingLight*levels.x;
 // A soft toe retains low-energy scattered light. The contrast response
 // depends on the ratio of actual illumination to the dyed fibre reflectance.
 if(dye.b>dye.r && levels.z>0.){
 vec3 weights=vec3(.2126,.7152,.0722);
 float incident=dot(reflectedY,weights)/max(.0001,dot(ink,weights));
 float response=.149+.71*pow(max(0.,incident),1.75);
 vec3 cotton=ink*response;
 reflectedY=mix(reflectedY,mix(cotton,reflectedY*response/max(.01,incident),.29),min(1.,levels.z));
 }
 float luminanceY=dot(reflectedY,vec3(.2126,.7152,.0722));
 reflectedY=max(vec3(0.),mix(vec3(luminanceY),reflectedY,levels.y));
 // Compress highlights by luminance to keep the dye hue stable.
 float shoulder=max(0.,luminanceY-.57);
 outgoingLight=reflectedY/(1.+levels.z*shoulder*.82);
`


