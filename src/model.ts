import {packing} from './packing'
export const levels=['Approved cotton','Migrating fibres','Directional light','Exterior fibres','Macro cotton']
export const knobs:Record<string,number>={light:35,twist:1,roughness:.88,detail:.8,shadow:.6,
 ellipse:.135,migration:1,frequency:1,packing:1,diameter:1,micro:512,compression:.48,scatter:1,occlusion:1,contactSamples:4}
Object.assign(knobs,{hair:1,loop:1,fray:1,budget:5000,density:1,subdivision:12,resolution:1.25,aa:1.25})
export function model(level:number,body:string,paint:string){
 if(!level)return {body,paint,extra:'',uniforms:{}}
 const k=knobs
 const uniforms:Record<string,{value:unknown}>={atlas:{value:packing(k,level===4?k.micro:Math.min(256,k.micro))}}
 let extra='uniform sampler2D atlas; varying vec4 strandUV; varying vec3 lay;'
 for(const key of Object.keys(k)){
 uniforms['u_'+key]={value:k[key]}
 extra+='uniform float u_'+key+';'
 }
 body=body.replace('float angle=',`
 float along=center.w/spec.x;
 float offset=mod(spec.y,6.28318)+float(gl_InstanceID%plies)*2.0944;
 float drift=along*u_frequency+offset;
 phase+=.093*sin(drift*.82)+.038*sin(drift*1.83);
 float angle=`).replace('vec3 yarnPosition=',`
 float elliptic=u_ellipse*(.76+.24*cos(drift*1.91));
 float breathe=.045*sin(drift*2.17)+.019*sin(drift*4.21);
 rough+=breathe+.018*u_migration*sin(drift*3.+angle*4.);
 radial+=elliptic*(radial-2.*arm*dot(arm,radial));
 vec3 yarnPosition=`).replace('vec3 objectNormal=radial;',`
 vec3 objectNormal=normalize(radial+2.*elliptic*arm*dot(arm,radial));
 strandUV=vec4(along/8.+offset,angle/6.2831853+along*.156+offset+.023*u_migration*sin(drift*1.3),center.z/R,along);
 lay=normalize(vec3(normalize(dir),0.)+.39*(-axis*sin(phase)+eye*cos(phase)));
 `).replace('compact*pressure','clamp(compact+(.13*u_compression)*(1.+cos(t*6.283)),0.,.74)*pressure')
 if(level>=3){
 // Free ends taper in staggered plies. Closed ball paths have identical endpoints.
 body=body.replace('vec3 yarnPosition=',`
 if(!woven&&length(path(row,n).xy-path(row,0).xy)>spec.x){
 float tip=smoothstep(float(n)-2.7,float(n),index);
 R*=1.-min(.88,u_fray*tip*(.64+.23*sin(offset)));
 center.xy+=normalize(dir)*tip*spec.x*u_fray*(.21*sin(offset)+.08*cos(angle*4.));
 }
 vec3 yarnPosition=`)
 }
 paint=`
 vec3 packedPly=texture2D(atlas,strandUV.xy).rgb;
 float groove=1.-smoothstep(-.76,.52,fibre.w);
 float nap=(packedPly.r-.48)*.83+(packedPly.g-.5)*.61;
 diffuseColor.rgb=dye*(1.-shadowAmount*.7*groove)*(1.+detail*nap);
 `
 if(level>=2){
 // Evaluate the occluding footprint of the neighbouring raised pick
 // in knot space, before bending the sheet. A broad penumbra softens the edge.
 extra+='varying vec3 contactKnot; uniform highp sampler2D crossings;'
 body+='contactKnot=vec3(index,float(row),woven?R:0.);'
 paint+=`
 vec3 lamp=normalize(vec3(-cos(radians(u_light)),sin(radians(u_light)),.81));
 float cosine=dot(normalize(lay),lamp);
 float responseY=sqrt(max(.001,1.-cosine*cosine));
 vec2 ray=vec2(cosine*.003,sign(dot(lay.xy,vec2(-lamp.y,lamp.x)))*.024);
 float horizon=0.;
 for(int s=1;s<=8;s++){
 if(float(s)>u_contactSamples)break;
 float u=float(s)/u_contactSamples;
 float heightAt=texture2D(atlas,strandUV.xy+u*ray).r;
 horizon+=max(0.,heightAt-packedPly.r-.12*u)/u_contactSamples;
 }
 float uK=fract(contactKnot.x);
 ivec2 address=ivec2(contactKnot.xy+vec2(0.,.5));
 float front=contactKnot.z>0.?texelFetch(crossings,address,0).z/contactKnot.z:1.;
 float rear=contactKnot.z>0.?texelFetch(crossings,address+ivec2(1,0),0).z/contactKnot.z:1.;
 float seat=1.-smoothstep(-.91,.72,strandUV.z);
 float edgeShade=0.;
 for(int s=0;s<8;s++){
 if(float(s)>=u_contactSamples)break;
 float penumbra=(float(s)+.5)/u_contactSamples;
 float proximity=.27+.43*penumbra;
 edgeShade+=max((1.-smoothstep(-.65,.12,front))*(1.-smoothstep(.14,proximity,uK)),
 (1.-smoothstep(-.65,.12,rear))*(1.-smoothstep(.14,proximity,1.-uK)))/u_contactSamples;
 }
 diffuseColor.rgb*=max(.36,1.-u_occlusion*.47*edgeShade);
 float occ=.63*horizon+.12*groove+.29*seat+.24*(.5-packedPly.b);
 float rim=pow(1.-abs(sin(fibre.y)),3.);
 diffuseColor.rgb*=max(.34,1.-u_occlusion*occ)*(1.+u_scatter*(.36*(responseY-.71)+.09*rim+.055));
 `
 }
 // Resolve a second family of near-surface filaments with the same
 // material coordinates. Filter progressively as their width falls below a pixel.
 if(level>=3)paint+=`
 float resolvable=1.-smoothstep(.02,.13,fwidth(strandUV.y));
 vec2 driftUV=vec2(strandUV.x,strandUV.y+.024*sin(strandUV.w*2.2+fibre.z));
 vec3 veil=texture2D(atlas,driftUV+vec2(.34,.57)).rgb;
 float soft=(veil.r-.48)*.47+(veil.g-.5)*.32;
 diffuseColor.rgb*=1.+soft*detail*(.28+.72*resolvable);
 `
 if(level===4)paint+=`
 vec3 fine=texture2D(atlas,driftUV*vec2(1.,1.72)+vec2(.11,.23)).rgb;
 float tuft=smoothstep(.45,.95,fine.r)*smoothstep(.28,.84,veil.r);
 float pore=clamp(.42-fine.r,0.,.42);
 diffuseColor.rgb*=1.+resolvable*u_density*detail*(.39*tuft-.43*pore*u_occlusion+.38*(fine.g-.5));
 `
 return {body,paint,extra:extra+'\n',uniforms}
}


