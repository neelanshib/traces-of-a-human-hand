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
    assert.equal(s.feed(0).y,edge)
    if(p<=ending.wind){
     for(const e of plan.tracks.filter(e=>e.side===side)){
      const g=gather(e,plan,p,ending,cam,s)
      assert.equal(g(0).y,edge)
      if(p===ending.wind)assert.ok(Math.abs(g(.8).x-s.feed(.8).x)<1e-6)
     }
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
     assert.ok(b[0]>prev&&b[1]>strip&&b[2]<.98&&b[3]<.98,JSON.stringify({p,b,prev}))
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
