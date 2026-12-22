export const copy={
 hero:["Traces of a","Human Hand","What the hand shapes, the thread remembers."],
 gesture:"It begins with a gesture.",
 detail:["Look closer.","Every crossing holds a trace."],
 ending:["TRACES OF A HUMAN HAND","The hand leaves.","The trace remains.","Held within every fibre, every crossing, every weave."]
}
export const cues={heroExit:10,gestureStart:24,gestureExit:76,detailExit:.68,close:.947,margin:3}
export type Act="hero"|"gesture"|"detail"|"ending"|"none"
export function narrative(){
 let current:Act="none",explored=false
 return (alignment:number,weave:number,travel:number,end:number,used:boolean,enabled=true)=>{
  if(alignment<96)explored=false
  if(used)explored=true
  const c=cues
  let next:Act="none"
  if(end>=(current==="ending"?c.close-.018:c.close))next="ending"
  else if(weave>=100&&enabled&&!explored&&travel<(current==="detail"?c.detailExit:c.detailExit-.05)&&end===0)next="detail"
  else if(weave===0){
   const pad=current==="gesture"?c.margin:0
   if(alignment<(current==="hero"?c.heroExit:c.heroExit-c.margin))next="hero"
   else if(alignment>=c.gestureStart-pad&&alignment<c.gestureExit+pad)next="gesture"
  }
  current=next
  return next
 }
}
