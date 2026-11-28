import {TASKS,settingsFrom,todayShanghai,validDate,type Records,type Question} from './logic.ts';
import {trainingMinutes} from './training-plan.ts';
export type TaskId='words'|'verbal'|'quant'|'awa';
export type TaskTimes=Record<TaskId,number>;
const zero=():TaskTimes=>({words:0,verbal:0,quant:0,awa:0});
export function taskForCategory(category:unknown):TaskId|null{return category==='Quant'?'quant':category==='Verbal'||category==='Reading'?'verbal':null;}
export function studyTotals(records:Records,bank:Question[]){
 const questions=new Map(bank.map(q=>[q.id,q]));const dates:Record<string,TaskTimes>={};
 for(const [key,row] of Object.entries(records)){
  if(!validDate(row.date)||typeof row.seconds!=='number'||!Number.isFinite(row.seconds)||row.seconds<0||row.seconds>86400)continue;
  let task:TaskId|null=null;
  if(key.startsWith('attempt:'))task=taskForCategory(row.category||questions.get(String(row.qid))?.category);
  else if(key.startsWith('study:')&&row.active!==false&&TASKS.some(t=>t.id===row.task))task=row.task as TaskId;
  if(task)(dates[row.date]??=zero())[task]+=Math.floor(row.seconds);
 }
 return dates;
}
export function durationText(seconds:number){const n=Math.max(0,Math.floor(seconds));const h=Math.floor(n/3600),m=Math.floor(n%3600/60),s=n%60;return (h?`${h}小时 `:'')+(m||h?`${m}分 `:'')+`${s}秒`;}
export function timeComplete(seconds:number,targetMinutes:number){return targetMinutes>0&&seconds>=targetMinutes*60;}
export function timedRecords(records:Records,totals:Record<string,TaskTimes>,today=todayShanghai()):Records{
 const next={...records},settings=settingsFrom(records);
 for(const [date,values] of Object.entries(totals)){
  if(date>today)continue;
  const key='day:'+date,day={...records[key]},goal=trainingMinutes(settings,date).minutes;
  for(const task of TASKS)if(timeComplete(values[task.id as TaskId],goal[task.id as TaskId]))day[task.id]=true;
  // Historical manual total is a whole-day estimate, never add it to measured time.
  day.minutes=Math.max(Number(day.minutes)||0,Object.values(values).reduce((a,b)=>a+b,0)/60);
  next[key]=day;
 }
 return next;
}
export function emptyTimes(){return zero();}
