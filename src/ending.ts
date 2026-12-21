import {clamp,smooth} from "./drape.ts"
export const ending={
 distance:200,length:1.48,variation:.18,gravity:1,sag:1,spacing:1,tension:.64,depth:1,
 onset:.23,separation:1,timing:1,curve:1,crossing:1,stagger:.09,
 wind:.48,speed:1,acceleration:1.45,core:.12,angle:1,density:.62,irregular:.035,tail:.28,
 ivoryX:.335,ivoryY:.695,blueX:.655,blueY:.625,size:1,offset:.52,framing:1,settle:.1,reveal:.26
}
export type Ending=typeof ending
export const phase=(p:number,a:number,b:number)=>smooth((p-a)/Math.max(.001,b-a))
const mix=(a:number,b:number,t:number)=>a+(b-a)*t
function noise(seed:number){const x=Math.sin(seed*53.78+7.31)*17407.33;return x-Math.floor(x)}
export type End={id:number,indigo:boolean,seed:number,x:number,d:number}
export function planEnds(ends:End[],width:number,height:number,o:Ending){
 const volumes=[0,0],list=ends.map(e=>{
 const side=+e.indigo,r=noise(e.seed),l=height*o.length*(1+o.variation*(2*r-1))
 const volume=l*e.d**2,prior=volumes[side]
 volumes[side]+=volume
 return {...e,side,r,l,volume,prior}
 })
 const radii=volumes.map((v,i)=>Math.cbrt(.1875*v/o.density)*(i?1:o.size))
 const scale=Math.min(.185*height/Math.max(...radii),.32*width/(radii[0]+radii[1]))*o.framing
 const tracks=list.map(e=>{
 const total=volumes[e.side],rank=(e.prior+.5*e.volume)/total
 const trail=e.prior+e.volume===total
 return {...e,rank,trail,tilt:noise(e.seed+22),drift:noise(e.seed+3)-.5,band:noise(Math.floor(rank*19)+23*e.side)}
 })
 return {tracks,radii,scale,width,height}
}
export type Plan=ReturnType<typeof planEnds>
export function framingEnd(plan:Plan,p:number,o:Ending,edge:number,initialTop:number,initialZoom:number){
 const {height:h,width:w,scale}=plan
 const descend=phase(p,0,o.reveal),gather=phase(p,o.reveal,.54),close=phase(p,.49,1)
 const zoom=mix(mix(initialZoom,.94,descend),scale,close)
 const top=mix(initialTop,edge+h*(.065+.31*gather+.39*close),descend)
 const settle=phase(p,1-o.settle,1)
 const centers=plan.radii.map((radius,i)=>{
 const x=(i?o.blueX:o.ivoryX)-.5
 const y=(i?o.blueY:o.ivoryY)-.05*(1-settle)
 return {x:w/2+x*w*o.separation/zoom,y:top+y*h/zoom,z:(i?-1:1)*radius*o.offset,radius}
 })
 return {zoom,top,centers,edge}
}
export type CameraEnd=ReturnType<typeof framingEnd>
// Samples run from the attached end toward the free tip. Each rest coordinate
// is allocated either to the incoming strand or to a winding layer.
export function pathFor(e:Plan["tracks"][number],plan:Plan,p:number,o:Ending,cam:CameraEnd){
 const c=cam.centers[e.side],h=plan.height,L=e.l,sign=e.side?1:-1
 const start=Math.max(o.reveal,o.onset)+o.stagger*e.tilt
 const group=phase(p,start,Math.max(start+.08,.52+(o.timing-1)*.12+o.stagger*e.drift))
 const align=phase(p,.42,.57)
 const wind=clamp((p-o.wind)/Math.max(.08,1-o.settle-o.wind))**o.acceleration
 const duration=Math.min(.85,.36/o.speed)
 const roll=phase(wind,e.rank*(1-duration),e.rank*(1-duration)+duration)
 const tail=e.trail?Math.min(.32*L,o.tail*Math.min(h,plan.width)/plan.scale):0
 const loose=L-(L-tail)*roll
 const radius=c.radius*Math.cbrt(o.core**3+(1-o.core**3)*e.rank)
 const turn=(e.band-.5)*Math.PI*o.angle+e.drift*.21+sign*(wind*.58+.17*phase(p,.9,1))
 const inc=(e.tilt-.5)*2.45
 const spin=e.r>.5?1:-1
 const ca=Math.cos(turn),sa=Math.sin(turn),ci=Math.cos(inc),si=Math.sin(inc)
 const trail=phase(roll,.84,1)*Number(e.trail)
 const angle=mix(e.r*6.28,Math.PI*.5,trail)
 const targetX=c.x+e.drift*c.radius*1.9,targetY=c.y+h*(e.r-.5)*.16
 const weight=(1.3-.58*o.tension)/o.gravity
 const winding=(s:number)=>{
 const a=angle+spin*s/radius
 const b=turn+.28*Math.sin(a*.51+e.seed)
 const ax=Math.cos(b),ay=Math.sin(b)
 const r=radius*(1+o.irregular*(.7*Math.sin(3*a+e.seed)+.45*Math.cos(5*a+turn)))
 const u=r*Math.cos(a),v=r*Math.sin(a)*ci
 return {x:c.x+ax*u-ay*v,y:c.y+.96*(ay*u+ax*v),z:c.z+r*Math.sin(a)*si}
 }
 const contact=winding(0)
 const arrive=align+(1-align)*phase(roll,0,.04)
 const rootX=mix(targetX,contact.x,arrive),rootY=mix(targetY,contact.y,arrive),rootZ=mix(c.z+e.drift*c.radius,contact.z,arrive)
 return (u:number)=>{
 const s=u*L-loose
 if(s>=0&&roll>0)return winding(s)
 const a=Math.max(0,-s),q=a/L
 const wave=Math.sin(e.seed+u*4)
 const spread=weight*h*(e.drift*.22+wave*.048)*o.sag
 const x=e.x+u*u*spread+(e.x-plan.width/2)*(o.spacing-1)*u
 const y=cam.edge+L*u*(1-.018*u*weight)
 const z=h*.1*o.depth*e.drift*u
 const bend=q*(1-q)
 const gx=rootX+q*(spread+o.curve*h*.12*wave)+bend*o.curve*h*e.drift*.34
 const gy=rootY-a*.975
 const gz=rootZ+o.crossing*h*e.drift*bend*.38
 return {x:mix(x,mix(gx,contact.x+sign*a*.93,trail),group),
 y:mix(y,mix(gy,contact.y+a*(.18+.18*Math.sin(5*a/Math.max(tail,1))),trail),group),
 z:mix(z,mix(gz,contact.z+a*.04,trail),group)}
 }
}
