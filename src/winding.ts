import * as T from "three"
import {applyDye,type DyeOverride} from "./palette.ts"
import type {World} from "./geometry"
import type {Layers,Parameters} from "./spatial"
import {planEnds,spool,gather,phase,type CameraEnd,type Plan,type Ending} from "./ending"
export function winding(world:World,layers:Layers,material:T.MeshStandardMaterial,shape:T.InstancedBufferGeometry,steps:number,strand:T.LineBasicMaterial){
 const scene=new T.Scene(),mesh=new T.Mesh(shape,material)
 mesh.frustumCulled=false
 scene.add(mesh)
 const data=new Float32Array((steps+3)*4*world.length)
 const paths=new T.DataTexture(data,steps+3,world.length,T.RGBAFormat,T.FloatType)
 const frames=new T.DataTexture(new Float32Array(data.length),steps+3,world.length,T.RGBAFormat,T.FloatType)
 const lint=new T.BufferGeometry(),dots=new T.BufferAttribute(new Float32Array(world.length*steps*6),3),colors=new T.BufferAttribute(new Float32Array(dots.array.length),3)
 lint.setAttribute("position",dots);lint.setAttribute("color",colors)
 const hair=new T.LineSegments(lint,strand);hair.frustumCulled=false;scene.add(hair)
 const shadows=[0,1].map(()=>{
 const m=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{strength:{value:0}},
 vertexShader:"varying vec2 v;void main(){v=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
 fragmentShader:"varying vec2 v;uniform float strength;void main(){gl_FragColor=vec4(0.,0.,0.,strength*pow(max(0.,1.-dot(v,v)),3.));}"})
 const shadow=new T.Mesh(new T.PlaneGeometry(1,1),m);shadow.renderOrder=-1;scene.add(shadow);return shadow
 })
 const tangent=new T.Vector3(),axis=new T.Vector3(),color=new T.Color()
 function prepare(w:number,h:number,o:Ending,center:number){
  return planEnds(world.map((r,i)=>({id:r.id,seed:layers[i].seed,indigo:r.indigo,x:r.warpX,d:layers[i].projected})),w,h,o,center)
 }
 const point=new T.Vector3(),last=new T.Vector3()
 const projected=[new T.Box2(),new T.Box2()]
 function update(plan:Plan,p:number,o:Ending,camera:CameraEnd,s:Parameters&DyeOverride,plies:number,fuzz:boolean){
  const basis=frames.image.data as unknown as Float32Array
  const spools=[0,1].map(i=>spool(plan,camera,i,o,p))
  let v=0,row=0
  shadows.forEach((a,i)=>{
   projected[i].makeEmpty()
   const c=camera.centers[i],r=spools[i].radius
   a.position.set(c.x+.12*r,-c.y-.93*r,-950)
   a.visible=plan.counts[i]>0
   a.scale.set(3.6*r,.6*r,1);a.material.uniforms.strength.value=.74*phase(camera.wound,0,.12)
  })
  function emit(e:Plan["tracks"][number]){
   const side=e.side,sp=spools[side],c=camera.centers[side]
   const {get,split,attachment}=gather(e,plan,p,o,camera,sp)
   const l=layers[row],d=e.d,seed=e.seed
   const base=row++*(steps+3)*4
   applyDye(color,e.indigo,l.colour,s)
   let length=camera.edge+10-camera.wound*sp.d*24
   for(let i=0;i<=steps;i++){
    const a=get(i/steps),j=base+i*4
    point.set(a.x,-a.y,a.z)
    if(i)length+=point.distanceTo(last)
    last.copy(point)
    data[j]=a.x;data[j+1]=-a.y;data[j+2]=a.z;data[j+3]=length
    if(i/steps>=split&&split<1){
     const x=.5+(a.x-plan.center)*camera.zoom/plan.width,y=(a.y-camera.top)*camera.zoom/plan.height
     const b=projected[side]
     b.min.x=Math.min(b.min.x,x);b.min.y=Math.min(b.min.y,y)
     b.max.x=Math.max(b.max.x,x);b.max.y=Math.max(b.max.y,y)
    }
   }
   axis.set(1,0,0)
   for(let i=0;i<=steps;i++){
    const j=base+i*4,a=Math.max(base,j-4),b=Math.min(j+4,base+4*steps)
    tangent.set(data[b]-data[a],data[b+1]-data[a+1],data[b+2]-data[a+2]).normalize()
    if(Math.abs(axis.dot(tangent))>.999)axis.set(0,Math.abs(tangent.y)<.9?1:0,Math.abs(tangent.y)<.9?0:1)
    axis.addScaledVector(tangent,-axis.dot(tangent)).normalize()
    basis[j]=axis.x;basis[j+1]=axis.y;basis[j+2]=axis.z
    const r=Math.max(sp.d,sp.radius)
    const dx=(data[j]-c.x)/r,dy=(-data[j+1]-c.y)/r,dz=(data[j+2]-c.z)/r
    const near=1-phase(Math.hypot(dx,dy,dz),1,1.23)
    const light=Math.max(.24,.64+.41*dz-.24*dx-.32*dy)
    basis[j+3]=1+near*phase(camera.wound,0,.08)*(light-1)
    if(fuzz&&i%4===0&&i<steps){
     const f=Math.sin(seed+i*17.51),sideSign=f<0?-1:1
     for(let k=0;k<4;k++){
      const t=Math.floor((k+1)/2)*.5
      const off=d*sideSign*(.36+(.13+.27*Math.abs(f))*s.fuzz*4*t*(1-t))
      dots.setXYZ(v,data[j]+axis.x*off+t*tangent.x*d,data[j+1]+axis.y*off+t*tangent.y*d,data[j+2]+axis.z*off+t*tangent.z*d+.17*d)
      colors.setXYZ(v++,color.r,color.g,color.b)
     }
    }
   }
   data.set([d,seed,2*Math.PI*l.twist/Math.max(8,l.physical*4.2),0,color.r,color.g,color.b,attachment],base+4*(steps+1))
  }
  for(const e of plan.tracks)emit(e)
  spools.forEach((sp,i)=>{
   const pad=sp.d*camera.zoom
   projected[i].expandByVector(new T.Vector2(pad/plan.width,pad/plan.height))
  })
  shape.instanceCount=row*plies
  lint.setDrawRange(0,v);hair.visible=fuzz;dots.needsUpdate=colors.needsUpdate=paths.needsUpdate=frames.needsUpdate=true
 }
 return {scene,mesh,projected,paths,frames,update,prepare,dispose(){for(const s of shadows){s.geometry.dispose();s.material.dispose()}shape.dispose();paths.dispose();frames.dispose();lint.dispose()}}
}
