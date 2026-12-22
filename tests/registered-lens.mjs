import test from 'node:test'
import assert from 'node:assert/strict'
import {atlas} from '../src/atlas.ts'
import {crop} from '../src/crop.ts'

for(const columns of [96,330,421])test('Lens correspondence for '+columns+' ends',()=>{
 const d={columns,rows:Array(190),sign:(j,i)=>(i+j*3)%7<3?1:-1,
  warp:Array.from({length:columns},(_,i)=>i%3?'#284B80':'#DCD0B8')}
 const {output}=atlas(d)
 for(let n=0;n<output.length;n+=4){
  const i=n/4%columns,j=Math.floor(n/4/columns)
  const expected=d.sign(j,i)>0?0:i%3?1:2
  assert.equal(Number(crop.rows[output[n+1]][output[n]]),expected)
 }
})
