import {addDays,validDate,type Records,type Entry,type Question} from './logic.ts';
import {recommendedSeconds} from './pace.ts';
export type Evidence={q:Question;attempt:Entry;key:string};
export type SubjectEstimate={name:string;center:number|null;low:number|null;high:number|null;count:number;correct:number;accuracy:number;timedCount:number;paceRatio:number|null;coverage:string[];missing:string[];assisted:number;repeats:number;status:string};
const median=(values:number[])=>{if(!values.length)return null;const a=[...values].sort((a,b)=>a-b);return (a[Math.floor((a.length-1)/2)]+a[Math.floor(a.length/2)])/2;};
export function firstAnswerEvidence(records:Records,bank:Question[],date:string){
 const qs=new Map(bank.map(q=>[q.id,q]));const first=new Map<string,Evidence>();let assisted=0,repeats=0;
 const all=Object.entries(records).filter(([k,a])=>k.startsWith('attempt:')&&validDate(a.date)&&a.date<=date&&typeof a.correct==='boolean').map(([key,attempt])=>({key,attempt})).sort((a,b)=>String(a.attempt.date).localeCompare(String(b.attempt.date))||String(a.attempt.createdAt||'').localeCompare(String(b.attempt.createdAt||''))||a.key.localeCompare(b.key));
 const cutoff=addDays(date,-13);
 for(const {key,attempt} of all){const q=qs.get(String(attempt.qid));if(!q)continue;if(first.has(q.id)){if(String(attempt.date)>=cutoff)repeats++;continue;}first.set(q.id,{q,attempt,key});}
 const recent=[...first.values()].filter(x=>String(x.attempt.date)>=cutoff);for(const x of recent)if(x.attempt.assisted===true)assisted++;
 return {eligible:recent.filter(x=>x.attempt.assisted!==true),recent,assisted,repeats};
}
function subject(name:string,rows:Evidence[],assisted:number,repeats:number):SubjectEstimate{
 const count=rows.length,correct=rows.filter(x=>x.attempt.correct===true).length;const verbal=name==='Verbal';const fill=rows.filter(x=>x.q.category==='Verbal'),reading=rows.filter(x=>x.q.category==='Reading');
 const missing:string[]=[];if(count<8)missing.push(`还需 ${8-count} 道新题首答`);if(verbal&&fill.length<3)missing.push(`填空／等价还需 ${3-fill.length} 题`);if(verbal&&reading.length<3)missing.push(`阅读还需 ${3-reading.length} 题`);
 const coverage=[...new Set(rows.map(x=>x.q.type))];const timed=rows.filter(x=>x.attempt.timed===true&&typeof x.attempt.seconds==='number'&&x.attempt.seconds>=1&&x.attempt.seconds<=3600&&!x.attempt.skipped);const ratios=timed.map(x=>Number(x.attempt.seconds)/(Number(x.attempt.recommendedSeconds)||recommendedSeconds(x.q,x.q.category==='Reading')));const paceRatio=median(ratios);
 const probability=(list:Evidence[]) => (list.filter(x=>x.attempt.correct===true).length+2)/(list.length+4);
 const accuracy=count?correct/count:0;const p=verbal&&fill.length&&reading.length?(probability(fill)+probability(reading))/2:probability(rows);const pacePenalty=timed.length>=5&&paceRatio!==null?Math.min(5,Math.max(0,(paceRatio-1.15)*5)):0;
 const center=count>=8?Math.round(130+40*p-pacePenalty):null;const radius=Math.ceil(6+20/Math.sqrt(count+4)+(missing.length?4:0)+(timed.length<5?3:0));
 return {name,center,low:center===null?null:Math.max(130,center-radius),high:center===null?null:Math.min(170,center+radius),count,correct,accuracy,timedCount:timed.length,paceRatio,coverage,missing,assisted,repeats,status:count<8?'样本不足':missing.length?'题型覆盖待补充':timed.length<5?'计时样本待补充':'练习参考区间'};
}
export function estimateScores(records:Records,bank:Question[],date:string){const evidence=firstAnswerEvidence(records,bank,date);const v=subject('Verbal',evidence.eligible.filter(x=>x.q.category!=='Quant'),evidence.assisted,evidence.repeats),q=subject('Quant',evidence.eligible.filter(x=>x.q.category==='Quant'),evidence.assisted,evidence.repeats);return {verbal:v,quant:q,total:v.low!==null&&q.low!==null?{low:v.low+q.low,high:v.high!+q.high!,center:v.center!+q.center!}:null,excludedAssisted:evidence.assisted,excludedRepeats:evidence.repeats};}
export function dailyTiming(records:Records,bank:Question[],date:string){const qs=new Map(bank.map(q=>[q.id,q]));const attempts=Object.entries(records).filter(([k,a])=>k.startsWith('attempt:')&&a.date===date&&qs.has(String(a.qid))).map(([,a])=>a);const timed=attempts.filter(a=>a.timed===true&&Number(a.seconds)>0);return {attempts:attempts.length,correct:attempts.filter(a=>a.correct===true).length,seconds:attempts.reduce((sum,a)=>sum+Number(a.seconds||0),0),targetSeconds:attempts.reduce((sum,a)=>sum+Number(a.recommendedSeconds||recommendedSeconds(qs.get(String(a.qid))!)),0),timed:timed.length,within:timed.filter(a=>Number(a.seconds)<=Number(a.recommendedSeconds||recommendedSeconds(qs.get(String(a.qid))!))*1.2).length};}
