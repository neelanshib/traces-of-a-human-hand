import test from 'node:test'
import assert from 'node:assert/strict'
import {ending,planEnds,framingEnd,spool,gather} from '../src/ending.ts'

for(const [W,H,N] of [[1338,901,330],[1920,1080,330],[768,1024,220],[390,844,115],[320,568,92],[844,390,218]]){
 test('Connected reversible winding and projected bounds '+W+'x'+H,()=>{
  const w=W*2.25,h=H*2.25,edge=h*1.75
  const list=Array.from({length:N},(_,id)=>({id,seed:id*137.51,indigo:id%3===0,
    x:W/2-w/2+(id+.5)*w/N,d:.92*w/N}))
  const plan=planEnds(list,w,h,ending,W/2)
  const frames=new Map()
  function check(p){
   const cam=framingEnd(plan,p,ending,edge,edge-h*.8/1.16,1.16)
   const strip=(edge-cam.top)*cam.zoom/h
   assert.ok(strip>.11&&strip<.82)
   const signature=[]
   let prev=0
   for(const side of [0,1]){
    const s=spool(plan,cam,side,ending,p)
    const f=s.feed(1),a=s.coil(s.head)
    assert.ok(Math.hypot(f.x-a.x,f.y-a.y,f.z-a.z)<1e-6)
    assert.ok(Math.abs(s.feed(0).y-edge)<.18*h/cam.zoom)
    const tracks=plan.tracks.filter(e=>e.side===side)
    const paths=tracks.map(e=>gather(e,plan,p,ending,cam,s))
    assert.equal(tracks.filter(e=>e.connector).length,1)
    assert.equal(new Set(paths.map(g=>g.get(.76).x)).size,tracks.length)
    if(!p)paths.forEach(g=>assert.equal(g.get(0).y,edge))
    if(p===.35)assert.ok(paths.filter(g=>g.split===0).length>tracks.length*.25)
    if(p>=.95)assert.equal(paths.filter(g=>g.split>0).length,1)
    if(p===.5)assert.ok(paths.some(g=>g.split===0)&&paths.some(g=>g.split===1))
    for(const [i,g] of paths.entries()){
     if(p>=.4&&p<.74&&g.split===1&&!tracks[i].connector){
      const root=g.get(0)
      const dx=(root.x-W/2)*cam.zoom/w*(side?1:-1)
      assert.ok(dx>0&&dx<.5)
      for(const t of [.2,.4,.6,.8])assert.ok(g.get(t).y>g.get(t-.2).y)
     }
     if(tracks[i].connector)assert.equal(g.get(0).y,s.feed(0).y)
     const q=g.get(g.split),r=g.get(Math.max(0,g.split-1e-7))
     assert.ok(Math.hypot(q.x-r.x,q.y-r.y,q.z-r.z)<.01)
     signature.push(g.get(.33),q)
    }
    const b=[Infinity,Infinity,-Infinity,-Infinity]
    const steps=Math.max(1,Math.ceil(s.head*64))
    for(let i=0;i<=steps;i++){
     const q=s.coil(s.head*i/steps)
     const x=.5+(q.x-W/2)*cam.zoom/w,y=(q.y-cam.top)*cam.zoom/h
     b[0]=Math.min(b[0],x-s.d*cam.zoom/w);b[1]=Math.min(b[1],y-s.d*cam.zoom/h)
     b[2]=Math.max(b[2],x+s.d*cam.zoom/w);b[3]=Math.max(b[3],y+s.d*cam.zoom/h)
    }
    if(p>=ending.wind){
     assert.ok(b[0]>0&&b[1]>0&&b[2]<1&&b[3]<1&&(p>.74||b[0]>prev&&b[1]>strip),JSON.stringify({p,b,prev}))
     prev=b[2]
    }
    signature.push(b,f,s.head,s.coil(s.head*.6))
   }
   if(frames.has(p))assert.deepEqual(signature,frames.get(p))
   frames.set(p,signature)
  }
  const stages=[0,.15,.25,.35,.37,.4,.5,.6,.75,.85,.92,.95,1]
  stages.forEach(check);stages.reverse().forEach(check)
 })
}

test('Independent take-up never releases a retained end or loses a row at 0.5% intervals',()=>{
 const plan=planEnds(Array.from({length:120},(_,id)=>({id,indigo:id%2===1,seed:id*1.34,x:id*10,d:9})),1200,800,ending)
 const previous=plan.tracks.map(()=>1)
 const stops=new Set()
 for(let step=0;step<=200;step++){
  const p=step/200,cam=framingEnd(plan,p,ending,1200,600,1)
  const rolls=[0,1].map(i=>spool(plan,cam,i,ending,p))
  for(const e of plan.tracks){
   const g=gather(e,plan,p,ending,cam,rolls[e.side])
   if(e.connector||!step)assert.equal(g.get(0).y,rolls[e.side].feed(0).y)
   if(!e.connector){
    assert.ok(g.split<=previous[e.id])
    if(previous[e.id]&&!g.split)stops.add(step)
    previous[e.id]=g.split
   }
   for(const t of [0,g.split,.62,1])assert.ok(Object.values(g.get(t)).every(Number.isFinite))
  }
 }
 assert.ok(stops.size>45)
 assert.equal(previous.filter(Boolean).length,2)
})
