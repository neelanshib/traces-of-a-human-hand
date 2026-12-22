import {narrative} from '../src/narrative.ts'
import test from 'node:test'
import assert from 'node:assert/strict'
function clock(reduced=false){
 const cue=narrative()
 return (ms,a,w=0,t=0,e=0,l=false)=>cue(a,w,t,e,l,true,ms,reduced)
}
test('Hero clears before alignment, with a faster exit on a jump',()=>{
 const at=clock()
 assert.equal(at(0,0).active,'hero')
 assert.deepEqual(at(500,11),{active:'none',leaving:'hero',quick:false})
 assert.equal(at(850,36).active,'none')
 assert.equal(at(1401,36).active,'gesture')
 const jump=clock()
 jump(0,0)
 assert.deepEqual(jump(100,60),{active:'none',leaving:'hero',quick:true})
 assert.equal(jump(339,60).active,'none')
 assert.equal(jump(341,60).active,'gesture')
})
test('Five focused seconds, even when paused, then no retrigger until a new visit',()=>{
 const at=clock()
 assert.equal(at(0,17).active,'none')
 assert.equal(at(100,32).active,'gesture')
 assert.equal(at(5899,32).active,'gesture')
 assert.equal(at(5900,32).leaving,'gesture')
 assert.equal(at(7500,58).active,'none')
 at(8000,100,45)
 assert.equal(at(9000,77).active,'gesture')
})
test('No queued caption when skipping through weaving or winding',()=>{
 const at=clock()
 at(0,0)
 at(200,42)
 assert.equal(at(500,100,55).active,'none')
 assert.equal(at(800,100,100).active,'detail')
 assert.equal(at(1300,100,100,.3,0,true).active,'detail')
 assert.equal(at(1500,100,100,1,.6).quick,true)
 assert.equal(at(1800,100,100,1,1).active,'ending')
 assert.equal(at(50000,100,100,1,1).active,'ending')
})
test('Lens cue accounts for the second line and does not repeat on cursor re-entry',()=>{
 const at=clock()
 at(0,100,100)
 assert.equal(at(5979,100,100,.99).active,'detail')
 assert.equal(at(5980,100,100,.99).leaving,'detail')
 assert.equal(at(8000,100,100,.3,0,true).active,'none')
 assert.equal(at(9000,100,100,.1).active,'none')
})
test('Reduced motion skips focus stagger and retains reading time',()=>{
 const at=clock(true)
 assert.equal(at(0,100,100).active,'detail')
 assert.equal(at(5119,100,100).active,'detail')
 assert.equal(at(5120,100,100).active,'none')
})
