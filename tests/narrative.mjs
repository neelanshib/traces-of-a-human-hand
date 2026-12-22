import {narrative} from '../src/narrative.ts'
import test from 'node:test'
import assert from 'node:assert/strict'
test('No weaving caption, one lens dismissal per visit, reversible ending',()=>{
 const cue=narrative()
 for(const [a,w,t,e,l,expected] of [
 [0,0,0,0,false,'hero'],[32,0,0,0,false,'gesture'],[23,0,0,0,false,'gesture'],
 [99,0,0,0,false,'none'],[100,84,0,0,false,'none'],[100,100,0,0,false,'detail'],
 [100,100,.2,0,true,'none'],[100,100,.2,0,false,'none'],[100,100,1,.6,false,'none'],
 [100,100,1,1,false,'ending'],[100,100,1,.94,false,'ending'],[100,100,1,.5,false,'none'],
 [100,100,.1,0,false,'none'],[45,0,0,0,false,'gesture'],[100,100,0,0,false,'detail']
 ])assert.equal(cue(a,w,t,e,l),expected)
})
