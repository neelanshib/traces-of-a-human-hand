export const copy={
 hero:["Traces of a","Human Hand","What the hand shapes, the thread remembers."],
 gesture:"It begins with a gesture.",
 detail:["Look closer.","Every crossing holds a trace."],
 ending:["TRACES OF A HUMAN HAND","The hand leaves.","The trace remains.","Held within every fibre, every crossing, every weave."]
}
export const cues={
 heroExit:10,gestureStart:30,close:.947,
 focusMs:800,detailDelayMs:180,readMs:5000,fadeMs:900,quickMs:240,reducedMs:120
}
export type Act="hero"|"gesture"|"detail"|"ending"|"none"
export function narrative(){
 let current:Act="none",leaving:Act="none",explored=false
 let gestureShown=false,detailShown=false,expires=Infinity,clearAt=0
 return (alignment:number,weave:number,travel:number,end:number,used:boolean,enabled=true,now=performance.now(),reduced=false)=>{
  const c=cues
  if(alignment<96)explored=false
  if(used)explored=true
  // Rearm only on a genuine return, never on expiry or boundary jitter.
  if(alignment<12||weave>3)gestureShown=false
  if(weave<96||end>.06)detailShown=false
  let wanted:Act="none"
  if(end>=(current==="ending"?c.close-.018:c.close))wanted="ending"
  else if(weave>=100&&enabled&&end===0&&travel<1){
   if(current==="detail"||(!detailShown&&!explored))wanted="detail"
  }else if(weave===0){
   if(alignment<(current==="hero"?c.heroExit:c.heroExit-3))wanted="hero"
   else if(current==="gesture"||(!gestureShown&&alignment>=c.gestureStart&&alignment<95))wanted="gesture"
  }

  if(current!=="none"&&(wanted!==current||now>=expires)){
   const quick=wanted!==current&&(wanted!=="none"||current==="gesture"||current==="detail")
   leaving=current
   current="none"
   clearAt=now+(reduced?c.reducedMs:quick?c.quickMs:c.fadeMs)
   return {active:current,leaving,quick}
  }
  // Re-evaluate the destination every frame so skipped cues never queue.
  if(now<clearAt)return {active:current,leaving,quick:false}
  leaving="none"
  if(current==="none"&&wanted!=="none"){
   current=wanted
   if(current==="gesture")gestureShown=true
   if(current==="detail")detailShown=true
   const focus=reduced?c.reducedMs:c.focusMs+(current==="detail"?c.detailDelayMs:0)
   expires=current==="gesture"||current==="detail"?now+focus+c.readMs:Infinity
  }
  return {active:current,leaving,quick:false}
 }
}
