export const copy={
 hero:["Traces of a","Human Hand","What the hand shapes, the thread remembers."],
 gesture:"It begins with a gesture.",
 detail:["Look closer.","Every crossing holds a trace."],
 ending:["TRACES OF A HUMAN HAND","The hand leaves.","The trace remains.","Held within every fibre, every crossing, every weave."]
}
export const cues={heroExit:10,gestureStart:15,gestureExit:90,detailExit:.92,readMs:4000,close:.947,margin:3}
export type Act="hero"|"gesture"|"detail"|"ending"|"none"
export function narrative(){
 let current:Act="none",explored=false,holdUntil=0
 return (alignment:number,weave:number,travel:number,end:number,used:boolean,enabled=true,now=performance.now())=>{
  if(alignment<96)explored=false
  if(used)explored=true
  const c=cues
  // A short reading floor applies only inside the current material stage.
  const reading=now<holdUntil
  let next:Act="none"
  if(end>=(current==="ending"?c.close-.018:c.close))next="ending"
  else if(weave>=100&&enabled&&end===0&&travel<1&&
    ((current==="detail"&&reading)||(!explored&&travel<(current==="detail"?c.detailExit:c.detailExit-.05))))next="detail"
  else if(weave===0){
   const pad=current==="gesture"?c.margin:0
   if(alignment<(current==="hero"?c.heroExit:c.heroExit-c.margin))next="hero"
   else if(alignment>=c.gestureStart-pad&&(alignment<c.gestureExit+pad||(current==="gesture"&&reading&&alignment<99)))next="gesture"
  }
  if(next!==current)holdUntil=now+c.readMs
  current=next
  return next
 }
}
