import {usableQuestions} from './question-quality.ts';
import {practicedQuestionIds,validDate,daysBetween,workday,type Question,type Records,type Settings} from './logic.ts';
export function nextExam(settings:Settings,today:string){const dates=[settings.exam1,settings.exam2,settings.exam3].map((date,i)=>({date,number:i+1})).filter(e=>validDate(e.date)&&e.date>=today).sort((a,b)=>a.date.localeCompare(b.date));const e=dates[0];return e?{...e,days:Math.round((Date.parse(e.date+'T12:00:00Z')-Date.parse(today+'T12:00:00Z'))/86400000)}:null;}
export function trainingMinutes(settings:Settings,date:string){
 const exam=nextExam(settings,date);const rest=!workday(date)||date<settings.start||date>settings.end||exam?.days===0;const taper=!!exam&&exam.days<=3;const intense=!!exam&&exam.days<=14&&!taper;
 const minutes=rest?{words:0,verbal:0,quant:0,awa:0}:taper?{words:60,verbal:105,quant:90,awa:45}:intense?{words:60,verbal:125,quant:115,awa:45}:{words:60,verbal:120,quant:105,awa:45};
 return {exam,rest,taper,intense,minutes};
}
export function trainingPlan(settings:Settings,records:Records,bank:Question[],date:string){
 const {exam,rest,taper,intense,minutes}=trainingMinutes(settings,date);
 const deadline=exam?.date||settings.end;const studyDays=Math.max(1,daysBetween(date<settings.start?settings.start:date,deadline).filter(d=>workday(d)&&(!exam||d<deadline)).length);
 const prior=new Set(Object.entries(records).filter(([k,v])=>k.startsWith('attempt:')&&String(v.date)<date).map(([,v])=>String(v.qid)));
 const submitted=new Set(Object.entries(records).filter(([k,v])=>k.startsWith('attempt:')&&v.date===date).map(([,v])=>String(v.qid)));
 const seen=practicedQuestionIds(bank,records),eligible=usableQuestions(bank);
 const items=[{category:'Verbal',budget:minutes.verbal*.65,cost:2.5,base:10},{category:'Reading',budget:minutes.verbal*.35,cost:5,base:5},{category:'Quant',budget:minutes.quant,cost:3,base:10}].map(c=>{
  const pool=eligible.filter(q=>q.category===c.category);const unseen=pool.filter(q=>!seen.has(q.id)).length;const review=pool.filter(q=>prior.has(q.id)&&records['review:'+q.id]?.open===true).length;const remaining=unseen;
  const capacity=Math.floor(c.budget*(taper?.55:.75)/c.cost),need=Math.ceil(remaining/studyDays);
  const automatic=rest?0:Math.min(unseen+pool.filter(q=>submitted.has(q.id)).length,capacity,Math.max(taper?Math.ceil(c.base*.6):c.base,need));const custom=records['daily-plan:'+date];const target=custom?.enabled===true&&typeof custom[c.category]==='number'?Math.min(pool.length,Math.max(0,Math.min(200,Math.floor(Number(custom[c.category]))))):automatic;const done=pool.filter(q=>submitted.has(q.id)).length;
  return {category:c.category,target,done,unseen,review,remaining,capacity,need,gap:Math.max(0,remaining-capacity*studyDays)};
 });return {exam,rest,taper,intense,minutes,totalMinutes:Object.values(minutes).reduce((a,b)=>a+b,0),studyDays,items,gap:items.reduce((s,i)=>s+i.gap,0)};
}
