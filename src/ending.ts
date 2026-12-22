import {clamp,smooth} from "./drape.ts"
export const ending={
 distance:200,length:1.48,variation:.18,gravity:1,sag:1,spacing:1,tension:.64,depth:1,
 onset:.15,separation:1,timing:1,curve:1,crossing:1,stagger:.065,
 wind:.21,speed:1,acceleration:1.45,core:.12,angle:1,density:.62,irregular:.035,tail:.28,
 ivoryX:.36,ivoryY:.665,blueX:.64,blueY:.595,size:1,offset:.52,framing:1,settle:.1,reveal:.15
}
export type Ending=typeof ending
export const phase=(p:number,a:number,b:number)=>smooth((p-a)/Math.max(.001,b-a))
const mix=(a:number,b:number,t:number)=>a+(b-a)*t
function noise(seed:number){const x=Math.sin(seed*53.78+7.31)*17407.33;return x-Math.floor(x)}
export type End={id:number,indigo:boolean,seed:number,x:number,d:number}
type Point={x:number,y:number,z:number}
const cross=(a:Point,b:Point)=>({x:a.y*b.z-a.z*b.y,y:a.z*b.x-a.x*b.z,z:a.x*b.y-a.y*b.x})
const unit=(a:Point)=>{const l=Math.hypot(a.x,a.y,a.z)||1;return {x:a.x/l,y:a.y/l,z:a.z/l}}
const dot=(a:Point,b:Point)=>a.x*b.x+a.y*b.y+a.z*b.z

export function planEnds(ends:End[],width:number,height:number,o:Ending,center=width/2){
 const counts=[0,0],volumes=[0,0],squares=[0,0]
 const tracks=ends.map(e=>{
  const side=+e.indigo,r=noise(e.seed),l=height*o.length*(1+o.variation*(2*r-1))
  volumes[side]+=l*e.d**2
  squares[side]+=e.d**2
  return {...e,side,r,l,rank:0,connector:false,slot:counts[side]++,tilt:noise(e.seed+22),drift:noise(e.seed+3)-.5}
 })
 for(const side of [0,1]){
  const group=tracks.filter(e=>e.side===side)
  const x=center+width*(side?.25:-.225)
  const keeper=group.slice().sort((a,b)=>Math.abs(a.x-x)-Math.abs(b.x-x))[0]
  if(!keeper)continue
  keeper.connector=true
  const order=(e:typeof keeper)=>-Math.abs((e.slot+.5)/counts[side]-.5)+e.drift*.079
  group.filter(e=>e!==keeper).sort((a,b)=>order(a)-order(b)).forEach((e,i)=>e.rank=i)
 }
 const diameters=squares.map((a,i)=>Math.sqrt(a/Math.max(1,counts[i])))
 const radii=volumes.map((v,i)=>Math.cbrt(.1875*v/o.density)*(i?1:o.size))
 const portrait=phase(height/width,.72,1.7)
 const target=Math.min(.188*height,.152*width+portrait*.045*width)
 radii[1]=Math.max(radii[1],radii[0]*(.81+.07*portrait))
 const scale=Math.max(1,target*o.framing/Math.max(...radii,1))
 return {tracks,radii,counts,diameters,scale,width,height,center,portrait}
}
export type Plan=ReturnType<typeof planEnds>
export function framingEnd(plan:Plan,p:number,o:Ending,edge:number,initialTop:number,initialZoom:number){
 const {height:h,width:w,scale,portrait}=plan
 const reveal=phase(p,0,o.reveal),finish=phase(p,.95,1)
 const editorial=phase(p,.74,1),mobile=h>w
 const baseZoom=mix(initialZoom,1,reveal)+ (scale-1)*phase(p,o.reveal,.88)*(1-.028*finish)
 const strip=mix(.195-.058*reveal+.04*portrait+.021*finish,mobile?.345:.265,editorial)

 const progress=clamp((p-o.wind)/(1-o.settle*.5-o.wind))
 // Spend more of the early gathering interval laying down the inner turns.
 // Keep the existing acceleration at onset and the same final turn count.
 const volume=progress**(o.acceleration/o.speed)
 const rate=volume/(.17+.83*volume)
 // Ease the last outer turns without a velocity discontinuity.
 const k=clamp((rate-.84)/.16)
 const wound=rate+.16*k*k*(1-k)
 const reach=plan.radii.map((r,i)=>((1+o.irregular)*r+plan.diameters[i])*scale)
 const fit=Math.min(1,w*(.40+.05*portrait)/Math.max(...reach,1),.245*h/Math.max(...reach,1))
 // Move the camera, keeping the existing world radii and winding pitch.
 const radius=Math.max(...reach)*fit/scale
 const targetZoom=Math.min(w*(mobile?.248:.153),h*(mobile?.163:.226))/Math.max(radius,.001)
 const zoom=mix(baseZoom,targetZoom,editorial)
 const top=mix(initialTop,edge-h*strip/zoom,reveal)
 const bounds=reach.map(r=>r*fit)
 const spacing=Math.max((bounds[0]+bounds[1])*zoom/scale+.036*w,((o.blueX-o.ivoryX)*o.separation+.155*portrait)*w)
 const mid=(o.blueX+o.ivoryX)*.5*w
 const centers=plan.radii.map((r,i)=>{
  const radius=r*fit
  const sign=i?1:-1,margin=bounds[i]+w*.04
  const x=Math.max(margin,Math.min(w-margin,mid+sign*spacing*.5))
  const y=Math.max(strip*h+bounds[i]+.04*h,Math.min(h*.935-bounds[i],
    h*((i?o.blueY:o.ivoryY)-.036*(1-phase(p,1-o.settle,1))+sign*.02*portrait)))
  const tx=mobile?(i?.719:.311):(i?.844:.613)
  const ty=mobile?(i?.658:.785):(i?.524:.708)
  return {x:plan.center+(mix(x,w*tx,editorial)-w/2)/zoom,y:top+mix(y,h*ty,editorial)/zoom,
    z:-sign*radius*(o.offset+editorial*.34),radius}
 })
 // Rotate the live cloth about its lower left corner. Keep the visible
 // corner and all strand roots in the same coordinate system.
 const angle=editorial*(mobile?-.72:Math.min(.235,.46*h/w))
 const left=plan.center-w/2
 const corner=mix(left,plan.center+w*(mobile?.136:.047)/zoom,editorial)
 function anchor(x:number,fraction:number){
  const u=mix(x-left,w*fraction/zoom,editorial)
  return {x:corner+Math.cos(angle)*u,y:edge-Math.sin(angle)*u,z:0}
 }
 return {zoom,top,centers,edge,wound,editorial,angle,left,corner,anchor,mobile}
}
export type CameraEnd=ReturnType<typeof framingEnd>

// A continuous unit direction, interrupted by neither poles nor loop seams.
// Slow precession groups several wraps into a band before changing axes.
function direction(turn:number,side:number,angle:number,azimuth:number){
 const a=azimuth*Math.PI*2
 const b=side*1.92+angle*(.163*turn+.72*Math.sin(.182*turn)+.16*Math.sin(.713*turn))
 const i=.92+angle*(.78*Math.sin(.121*turn+side)+.44*Math.cos(.327*turn))
 const u=Math.cos(a),v=Math.sin(a)*Math.cos(i)
 return {x:u*Math.cos(b)-v*Math.sin(b),y:u*Math.sin(b)+v*Math.cos(b),z:Math.sin(a)*Math.sin(i)}
}

export function spool(plan:Plan,cam:CameraEnd,side:number,o:Ending,p:number){
 const c=cam.centers[side],sign=side?1:-1
 const d=plan.diameters[side],w=plan.width/cam.zoom,h=plan.height/cam.zoom
 const turns=Math.min(Math.max(0,plan.counts[side]-1)*4,1.9*(c.radius/Math.max(.001,d))**2)
 const head=cam.wound*turns
 // Evaluate in the rolling frame. Separate deposited length from visible
 // angular motion so a wheel event cannot alias hundreds of wrap angles.
 function windDirection(turn:number,behind=turn-head){
  return direction(behind+cam.wound*32,side,o.angle,behind+cam.wound*(side?4.2:5.3))
 }
 const U=windDirection(head)
 const normal=unit(cross(U,windDirection(head+.0001)))
 const V=cross(U,normal)
 const yaw=.49+.23*Math.sin(17*cam.wound+side)+.07*Math.sin(52*cam.wound)
 const tilt=.32+.17*Math.cos(22*cam.wound+side)
 const radial={x:sign*Math.cos(yaw)*Math.cos(tilt),y:-Math.sin(yaw)*Math.cos(tilt),z:Math.sin(tilt)}
 const tangent={x:sign*Math.sin(yaw),y:Math.cos(yaw),z:0}
 const binormal=cross(radial,tangent)
 function coil(turn:number,behind=turn-head){
  const a=windDirection(turn,behind)
  const layer=behind+cam.wound*6
  const r=c.radius*Math.sqrt((turn+o.core)/(turns+o.core))*
   (1+o.irregular*(.62*Math.sin(layer*12.63)+.38*Math.cos(layer*19.08)))
  const x=dot(a,U)*r,y=dot(a,V)*r,z=-dot(a,normal)*r
  return {x:c.x+radial.x*x+tangent.x*y+binormal.x*z,
          y:c.y+.965*(radial.y*x+tangent.y*y+binormal.y*z),
          z:c.z+radial.z*x+binormal.z*z}
 }
 const tip=coil(head)
 const pin=cam.anchor(plan.center+sign*w*(side?.25:.225),side?(cam.mobile?.207:.277):.084)
 const root=pin.x

 const wave=Math.sin(cam.wound*21+side)*.013
 const bow=Math.min(w*.12,h*.16)*o.curve*(1.32-o.tension)*o.tail/.28
 const sweep=mix(sign*bow*.34,side?w*(cam.mobile?.178:.121):-w*(cam.mobile?.415:.23),cam.editorial)
 const arm=Math.min(h*.138,(tip.y-pin.y)*.44)
 // Cubic ends with the same tangent as the first turn on the spool.
 function feed(t:number){
  const a=1-t,b=3*t*a*a,f=3*t*t*a
  return {x:root*a**3+(root+sweep)*b+(tip.x-tangent.x*arm)*f+tip.x*t**3+
    sign*(bow*.36+w*wave)*Math.sin(2*Math.PI*t)*a*t*3,
    y:pin.y*a**3+(pin.y+h*mix(.21,.10,cam.editorial))*b+(tip.y-tangent.y*arm)*f+tip.y*t**3,
    z:tip.z*smooth(t)+Math.sin(Math.PI*t)*a*o.depth*h*.05}
 }
 return {feed,coil,head,turns,d,tip,radius:c.radius*Math.sqrt((head+o.core)/(turns+o.core))}
}

type Track=Plan['tracks'][number]
const blend=(a:Point,b:Point,t:number)=>({x:mix(a.x,b.x,t),y:mix(a.y,b.y,t),z:mix(a.z,b.z,t)})

// A row follows one physical yarn from the hem to its own interval of turns.
// Only the two retained warp ends continue feeding the outside layer.
export function gather(e:Track,plan:Plan,p:number,o:Ending,cam:CameraEnd,sp:ReturnType<typeof spool>){
 const h=plan.height/cam.zoom,w=plan.width/cam.zoom,c=cam.centers[e.side]
 const count=plan.counts[e.side],span=sp.turns/count
 const start=o.onset+e.tilt*o.stagger*.65
 const gathered=o.onset+.20
 const group=e.connector?phase(p,o.onset,o.wind):phase(p,start,gathered+.015*e.r)**o.timing
 const lift=phase(p,o.reveal*.45+e.r*.035,gathered)
 const rank=e.rank/Math.max(1,count-1)
 const duration=.029+.012*e.tilt
 const begin=rank*(1-duration)
 const bend=Math.min(h,w)*o.sag*(1.25-o.tension*.65)/o.gravity
 const lane=(e.slot+.5)/count-.5
 // Leave the waiting ends distributed along the hem. Each end moves
 // independently from here to its own contact on the growing roll.
 // Outer ends wind first. Keep the remaining roots spread across the
 // available edge instead of letting the last few crowd its midpoint.
 const spread=1/Math.max(.13,1-cam.wound)
 const offset=.24*Math.tanh(lane*spread*2.15)
 const hem=plan.center+w*((e.side?.25:-.25)+offset)
 const pin=cam.anchor(hem,.04+.26*(lane+.5))
 const reach=.31+.47*e.r+.11*e.tilt
 const drop=Math.max(0,c.y-pin.y-sp.radius*.85)*reach
 const slackX=(e.drift*.12+.064*Math.sin(e.seed))*bend*o.curve
 function loose(t:number){
  const wave=Math.sin(t*4.7+e.seed)*.045+e.drift*.19
  const x=e.x+t*t*(bend*wave*(.14+.86*lift)+(e.x-plan.center)*(o.spacing-1))
  const y=cam.edge+mix(e.l,h*(.72+.12*e.r),phase(p,.12,.255))*t*(1-.017*t*o.gravity)
  const initial={x:x+lift*(1-group)*bend*.08*Math.sin(t*5+lane*6)*t,y,z:e.drift*h*.09*o.depth*t}
  if(e.connector)return blend(initial,sp.feed(t),group)
  return blend(initial,{
   x:pin.x+(c.x-pin.x)*reach*.76*t*t+slackX*Math.sin(Math.PI*t),
   y:pin.y+drop*t+bend*.034*e.tilt*Math.sin(Math.PI*t),
   z:h*o.depth*e.drift*.025*t},group)
 }
 if(e.connector){
  const extent=Math.min(span,sp.head)
  const split=1-.62*extent/(extent+1)
  return {split,attachment:1,get:(t:number)=>t<=split?loose(t/split):sp.coil(sp.head-extent*(t-split)/(1-split))}
 }
 // Advance by deposited volume. Earlier turns remain in the rolling frame
 // rather than revolving once per incoming turn.
 const take=phase(cam.wound,begin,begin+duration)
 const approach=phase(cam.wound+.025*phase(p,o.onset,o.wind),begin,begin+.025)
 const split=(1-take)/(1+take*3)
 const outer=(e.rank+1)*span
 function wrap(u:number){
  const turn=outer-u*span
  const q=sp.coil(turn,turn-sp.turns)
  const tuck=(1-phase(u,0,.09))*phase(take,.82,1)+phase(u,.91,1)
  return blend(q,c,tuck*Math.min(.45,1.75*e.d/Math.max(e.d,c.radius*Math.sqrt(outer/sp.turns))))
 }
 const tip=wrap(0),next=wrap(.0001)
 const back=unit({x:tip.x-next.x,y:tip.y-next.y,z:tip.z-next.z})
 const arm=Math.min(.036*h,.30*c.radius*Math.sqrt(outer/sp.turns))
 const handle={x:tip.x+arm*back.x,y:tip.y+arm*back.y,z:tip.z+arm*back.z}
 const root=loose(0)
 const slack=bend*o.curve*(.055+.048*e.r)
 const elbow={
  x:mix(root.x,tip.x,.32)+slack*e.drift,
  y:mix(root.y,tip.y,.32)+slack,
  z:mix(root.z,tip.z,.32)+slack*e.drift*o.depth*o.crossing}
 // Pull the free end along the remaining slack, then bury it in the roll.
 function get(t:number){
  if(t>=split&&take>0)return wrap(take*(t-split)/(1-split))
  const u=take+(1+take*3)*t
  const a=loose(u)
  if(!approach)return a
  const m=blend(elbow,handle,u)
  const incoming=blend(blend(blend(root,elbow,u),m,u),blend(m,blend(handle,tip,u),u),u)
  return blend(a,incoming,approach)
 }
 return {split,attachment:1-phase(take,0,.12),get}
}
