import {crop} from './crop.ts'
// Map real draft addresses to photographed-scale samples without changing
// lift direction or dye. Keep neighbouring addresses together along floats.
import type {Draft} from './draft.ts'
export function atlas(d:Pick<Draft,'columns'|'rows'|'step'|'pitch'|'warp'|'sign'>){
 const W=d.columns,H=d.rows.length
 const {x0,y0,rows}=crop
 const sw=rows[0].length
 const src=Uint8Array.from(rows.join(''),Number)
 const sourceShape=new Uint32Array(src.length)
 const codes=new Uint8Array(W*H)
 for(let j=0;j<H;j++)for(let i=0;i<W;i++)
 codes[j*W+i]=d.sign(j,i)>0?0:d.warp[i].toUpperCase()==='#284B80'?1:2
 const output=new Uint8Array(W*H*4)
 const pools:number[][]=[[],[],[]]
 const shape=new Uint32Array(W*H)
 for(let j=0;j<H;j++)for(let i=0;i<W;i++){
 const n=j*W+i
 let bits=0
 for(const delta of [-1,1,-W,W,-W-1,W-1,-W+1,W+1,-2,2,-2*W,2*W])
 bits=(bits<<2)|(codes[n+delta]??0)
 shape[n]=bits
 }
 // Read candidates only from the fixed lab crop. A responsive draft may have
 // a different width, pick count or border layout.
 for(let j=1;j<rows.length-1;j++)for(let i=1;i<sw-1;i++){
 const n=j*sw+i
 let bits=0
 for(const delta of [-1,1,-sw,sw,-sw-1,sw-1,-sw+1,sw+1,-2,2,-2*sw,2*sw])
 bits=(bits<<2)|(src[n+delta]??0)
 sourceShape[n]=bits
 pools[src[n]].push(n)
 }
 function cost(v:number){
 // Count mismatched neighbours with extra weight at shared edges.
 v=(v|(v>>>1))&0x555555
 const direct=v>>>16
 v=(v&0x333333)+((v>>>2)&0x333333)
 v=(v+(v>>>4))&0x0f0f0f
 return (v&15)+((v>>>8)&15)+((v>>>16)&15)*2+
 ((direct&1)+((direct>>>2)&1)+((direct>>>4)&1)+((direct>>>6)&1))*5
 }
 // Only two candidates receive continuity bonuses. Cache the remaining
 // minimum-cost ties by neighbourhood, retaining the lab's seeded ordering.
 const minima=new Map<number,number[]>()
 const order=new Int32Array(src.length).fill(-1)
 pools.forEach(list=>list.forEach((v,k)=>order[v]=k))
 const chosen=new Int32Array(W*H)
 for(let j=0;j<H;j++)for(let i=0;i<W;i++){
 const n=j*W+i,list=pools[codes[n]]
 let best=(j-y0)*sw+i-x0
 if(W!==330||i<x0||i>=x0+sw||j<y0||j>=y0+rows.length||src[best]!==codes[n]){
 let min=Infinity
 const horiz=i?chosen[n-1]+1:-1,vert=j?chosen[n-W]+sw:-1
 const seed=(Math.imul(n+37,2654435761)>>>0)%list.length
 const key=shape[n]*4+codes[n]
 let ties=minima.get(key)
 if(!ties){
  ties=[]
  let low=Infinity
  for(let k=0;k<list.length;k++){
   const score=cost(shape[n]^sourceShape[list[k]])
   if(score<low){low=score;ties.length=0}
   if(score===low)ties.push(k)
  }
  minima.set(key,ties)
 }
 let lo=0,hi=ties.length
 while(lo<hi){const mid=(lo+hi)>>1;if(ties[mid]<seed)lo=mid+1;else hi=mid}
 let first=Infinity
 for(let k=0;k<3;k++){
 const a=k===0?list[ties[lo%ties.length]]:k===1?horiz:vert
 if(src[a]!==codes[n]||order[a]<0)continue
 const rank=cost(shape[n]^sourceShape[a])-(a===horiz?(codes[n]?2:11):0)-(a===vert?(codes[n]?11:2):0)
 const pos=(order[a]-seed+list.length)%list.length
 if(rank<min||(rank===min&&pos<first)){min=rank;best=a;first=pos}
 }
 }
 chosen[n]=best
 output.set([best%sw,Math.floor(best/sw),codes[n],255],n*4)
 }
 return {output,x0,y0}
}
