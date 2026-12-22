import {narrative} from '../src/narrative.ts'
import test from 'node:test'
import assert from 'node:assert/strict'
test('No weaving caption, one lens dismissal per visit, reversible ending',()=>{
 const cue=narrative()
 let time=0
 for(const [a,w,t,e,l,expected] of [
 [0,0,0,0,false,'hero'],[32,0,0,0,false,'gesture'],[23,0,0,0,false,'gesture'],
 [99,0,0,0,false,'none'],[100,84,0,0,false,'none'],[100,100,0,0,false,'detail'],
 [100,100,.2,0,true,'none'],[100,100,.2,0,false,'none'],[100,100,1,.6,false,'none'],
 [100,100,1,1,false,'ending'],[100,100,1,.94,false,'ending'],[100,100,1,.5,false,'none'],
 [100,100,.1,0,false,'none'],[45,0,0,0,false,'gesture'],[100,100,0,0,false,'detail']
 ])assert.equal(cue(a,w,t,e,l,true,time+=5000),expected)
})

test('Earlier focus, reading time and hard stops at material boundaries',()=>{
 const cue=narrative()
 const at=(ms,a,w=0,t=0,e=0,l=false)=>cue(a,w,t,e,l,true,ms)
 assert.equal(at(0,16),'gesture')
 assert.equal(at(900,95),'gesture')
 assert.equal(at(4010,95),'none')
 assert.equal(at(4100,82),'gesture')
 assert.equal(at(4200,100,1),'none')
 assert.equal(at(5000,100,100),'detail')
 assert.equal(at(6100,100,100,.7,0,true),'detail')
 assert.equal(at(8999,100,100,.95),'detail')
 assert.equal(at(9001,100,100,.95),'none')
 assert.equal(at(9100,100,100,.4),'none')
 at(9200,0)
 assert.equal(at(9300,100,100,.82),'detail')
 assert.equal(at(9350,100,100,1,.1),'none')
})
