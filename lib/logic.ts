import {questionFingerprint,usableQuestions} from './question-quality.ts';
import {storedQuestionError} from './custom-banks.ts';
import {annotationPatchError} from './reading.ts';
export type Entry = Record<string, string | number | boolean>;
export type Records = Record<string, Entry>;
export type Settings = { start: string; end: string; exam1: string; exam2: string; exam3: string };
export type Question = { vocabularyWeight?:number; scoreEnabled?:boolean; duplicateOf?:string|null; importId?:string; id: string; category: string; type: string; tags: string[]; difficulty: string; prompt: string; passage?: string; answerMode?:'numeric'; images?:{src:string;alt:string}[]; pageImages?:{src:string;alt:string}[]; options: {id:string;text:string}[]; answer: string[]; explanation: string; source:{name:string;url:string;page:number;label:string}; answerSource?:{name:string;url:string;page:number;label:string}; provenance:string };
export const TASKS = [
 {id:'words',name:'单词',en:'VOCABULARY',minutes:60,detail:'10 词启动 + 新词与复习',category:'Words'},
 {id:'verbal',name:'Verbal',en:'VERBAL REASONING',minutes:120,detail:'填空 10 题 · 阅读 5 题 · 复盘',category:'Verbal'},
 {id:'quant',name:'Quant',en:'QUANTITATIVE REASONING',minutes:105,detail:'数学 10 题 · 错题与同类训练',category:'Quant'},
 {id:'awa',name:'AWA',en:'ANALYTICAL WRITING',minutes:45,detail:'30 分钟写作 · 15 分钟检查',category:'AWA'},
];
const demoStart=(()=>{const today=todayShanghai();try{const old=localStorage.getItem("fieldnotes-plan-start");if(old&&/^\d{4}-\d{2}-\d{2}$/.test(old))return old;localStorage.setItem("fieldnotes-plan-start",today);}catch{}return today;})();
export const DEFAULT_SETTINGS:Settings={start:demoStart,end:addDays(demoStart,41),exam1:'',exam2:'',exam3:''};
export function todayShanghai(now=new Date()){return new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Shanghai',year:'numeric',month:'2-digit',day:'2-digit'}).format(now);}
export function addDays(date:string,n:number){const d=new Date(date+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10);}
export function weekday(date:string){return new Date(date+'T12:00:00Z').getUTCDay();}
export function workday(date:string){return ![0,6].includes(weekday(date));}
export function validDate(s:unknown):s is string {if(typeof s!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(s))return false;try{return new Date(s+'T12:00:00Z').toISOString().slice(0,10)===s;}catch{return false;}}
export function daysBetween(start:string,end:string){const a:string[]=[];if(!validDate(start)||!validDate(end)||start>end)return a;for(let d=start;d<=end&&a.length<1830;d=addDays(d,1))a.push(d);return a;}
export function settingsFrom(r:Records):Settings{return {...DEFAULT_SETTINGS,...r.settings} as Settings;}
export function doneCount(day:Entry={}){return TASKS.filter(t=>day[t.id]===true).length;}
export function completed(day:Entry={}){return doneCount(day)===TASKS.length;}
export function streak(records:Records,today:string,settings:Settings){let d=today>settings.end?settings.end:today;if(!workday(d)||!completed(records['day:'+d]))d=addDays(d,-1);let count=0;for(let i=0;i<1830&&d>=settings.start;i++,d=addDays(d,-1)){if(!workday(d))continue;if(!completed(records['day:'+d]))break;count++;}return count;}
export function weekDays(date:string){const mon=addDays(date,-((weekday(date)+6)%7));return Array.from({length:7},(_,i)=>addDays(mon,i));}
export function progress(records:Records,dates:string[]){const n=dates.length;return {tasks:dates.reduce((s,d)=>s+doneCount(records['day:'+d]),0),target:n*TASKS.length,fullDays:dates.filter(d=>completed(records['day:'+d])).length,minutes:dates.reduce((s,d)=>s+Number(records['day:'+d]?.minutes||0),0)};}
export function phases(s:Settings){
 const labels=['建立底盘','专项突破','稳定冲刺'];let start=s.start;
 return labels.map((name,i)=>{
  const exam=s[('exam'+(i+1)) as keyof Settings];let end=exam;
  if(!end){let next=2;let anchor=s.end;for(let j=i+1;j<3;j++){const x=s[('exam'+(j+1)) as keyof Settings];if(x){next=j;anchor=x;break;}}const remaining=daysBetween(start,anchor).filter(workday);end=remaining[Math.max(0,Math.ceil(remaining.length/(next-i+1))-1)]||anchor;}
  const result={name,start,end,exam,dates:daysBetween(start,end).filter(workday)};start=addDays(end,1);return result;
 });
}
export function numericValue(s:string){const value=s.normalize('NFKC').replace(/−/g,'-').trim();if(!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:\s*\/\s*[+-]?(?:\d+(?:\.\d*)?|\.\d+))?$/.test(value))return null;const [a,b]=value.split('/').map(Number);const n=b===undefined?a:a/b;return Number.isFinite(n)?n:null;}
export function scoreAnswer(q:Question,selected:string[]){if(q.scoreEnabled===false||!q.answer.length)return false;if(q.answerMode==='numeric'){if(selected.length!==1)return false;const a=numericValue(selected[0]),b=numericValue(q.answer[0]);return a!==null&&b!==null&&Math.abs(a-b)<=1e-10*Math.max(1,Math.abs(b));}return [...selected].sort().join('')===[...q.answer].sort().join('');}
export function selectOptions(q:Question,selected:string[],id:string){if(q.answer.length===1)return [id];if(selected.includes(id))return selected.filter(x=>x!==id);if(q.type.includes('空填空')&&q.options.length>5){const group=Math.floor((id.charCodeAt(0)-65)/3);return [...selected.filter(x=>Math.floor((x.charCodeAt(0)-65)/3)!==group),id];}return selected.length<q.answer.length?[...selected,id]:selected;}
export function matchingQuestions(q:Question,bank:Question[],_records:Records,limit=5){return bank.filter(x=>x.id!==q.id&&x.category===q.category&&x.tags.includes(q.tags[0])).map(x=>({q:x,score:x.tags.filter(t=>q.tags.includes(t)).length*4+(x.type===q.type?2:0)+(x.difficulty===q.difficulty?1:0)})).filter(x=>x.score>2).sort((a,b)=>b.score-a.score||a.q.id.localeCompare(b.q.id)).slice(0,limit).map(x=>x.q);}
/** Include old IDs and duplicate imports when resolving historical attempts. */
export function practicedQuestionIds(bank:Question[],records:Records){
 const fingerprint=(q:Question)=>questionFingerprint({...q,options:[...q.options].sort((a,b)=>a.text.localeCompare(b.text))});
 const ids=new Set<string>();
 for(const [key,r] of Object.entries(records)){
  if(key.startsWith('attempt:')&&r.qid)ids.add(String(r.qid));
  // Legacy review records are evidence that a question has already been encountered.
  if(key.startsWith('review:'))ids.add(key.slice(7));
 }
 const fingerprints=new Set(bank.filter(q=>ids.has(q.id)||!!q.duplicateOf&&ids.has(q.duplicateOf)).map(fingerprint));
 for(const q of bank)if(ids.has(q.id)&&q.duplicateOf)ids.add(q.duplicateOf);
 for(const q of bank)if(ids.has(q.id)||!!q.duplicateOf&&ids.has(q.duplicateOf))fingerprints.add(fingerprint(q));
 for(const q of bank)if(fingerprints.has(fingerprint(q)))ids.add(q.id);
 return ids;
}
/** Fresh questions only. Review and manual archive practice are explicit separate flows. */
export function dailyQuestions(bank:Question[],records:Records,_date:string,category:string,limit:number,random:()=>number=Math.random){
 const practiced=practicedQuestionIds(bank,records);
 const pool=usableQuestions(bank).filter(q=>q.category===category&&!practiced.has(q.id));
 const result:Question[]=[];const count=Math.min(pool.length,Math.max(0,Math.floor(limit)));
 for(let i=0;i<count;i++){
  const weight=(q:Question)=>Math.max(1,Math.min(8,q.vocabularyWeight||1));
  let cursor=Math.max(0,Math.min(.999999999,random()))*pool.reduce((n,q)=>n+weight(q),0);
  let index=pool.length-1;
  for(let j=0;j<pool.length;j++){cursor-=weight(pool[j]);if(cursor<0){index=j;break;}}
  result.push(pool.splice(index,1)[0]);
 }
 return result;
}
export function applyPatch(records:Records,key:string,patch:Entry):Records{return {...records,[key]:{...records[key],...patch}};}
export function patchError(key:unknown,p:unknown):string|null{
 if(typeof key!=='string'||!p||typeof p!=='object'||Array.isArray(p))return '无效记录';const patch=p as Entry;
 if(Object.keys(patch).length>20)return '字段过多';
 let allowed:string[]=[];
 if(/^daily-plan:\d{4}-\d{2}-\d{2}$/.test(key)){if(!validDate(key.slice(11)))return '日期无效';allowed=['enabled','Verbal','Reading','Quant'];}
 else if(key==='mock-paper')allowed=['data','essay'];
 else if(key==='api-config')allowed=['baseUrl','model','protocol','timeout'];
 else if(key==='vocabulary-config')allowed=['dailyNew'];
 else if(/^word-aid:[a-f0-9]{4,320}$/.test(key))allowed=['data'];
 else if(key==='training-config')allowed=['builtin'];
 else if(/^bank:[a-z0-9-]{1,80}$/.test(key))allowed=['name','active','createdAt'];
 else if(/^qdata:[a-z0-9-]{1,80}$/.test(key))allowed=['bankId','data'];
 else if(key==='settings')allowed=['start','end','exam1','exam2','exam3'];
 else if(/^day:\d{4}-\d{2}-\d{2}$/.test(key)){if(!validDate(key.slice(4))||key.slice(4)>todayShanghai())return '不能记录未来日期';allowed=['words','verbal','quant','awa','apply','warmup','minutes','note','essay','essayPromptId'];}
 else if(/^attempt:[a-z0-9-]{1,80}$/.test(key))allowed=['qid','answer','correct','date','seconds','createdAt','timed','assisted','skipped','recommendedSeconds','category'];
 else if(/^lex:[a-z0-9-]{1,80}$/.test(key))allowed=['term','meaning','sources','added','due','lastReviewed','level','active'];
 else if(/^study:[a-z0-9-]{1,80}$/.test(key))allowed=['task','date','seconds','createdAt','active','source'];
 else if(/^annotation:[a-z0-9-]{1,80}$/.test(key))allowed=['passageId','start','end','quote','type','note','active','createdAt'];
 else if(/^review:[a-z0-9-]{1,80}$/.test(key))allowed=['open','reason','note','date'];
 else if(/^exam:[123]$/.test(key))allowed=['verbal','quant','awa','note'];
 else return '未知记录类型';
 for(const [k,v] of Object.entries(patch)){
  if(!allowed.includes(k)||!['string','number','boolean'].includes(typeof v))return '无效字段';
  if(typeof v==='string'&&v.length>(key==='mock-paper'&&k==='data'?20000:key.startsWith('qdata:')&&k==='data'?12000:k==='essay'?30000:5000))return '文本过长';
  if(typeof v==='number'&&(!Number.isFinite(v)||v<0||v>86400))return '无效数值';
  if(['words','verbal','quant','awa','apply'].includes(k)&&key.startsWith('day:')&&typeof v!=='boolean')return '任务状态须为布尔值';
  if(k==='warmup'&&(typeof v!=='number'||v<0||v>10||!Number.isInteger(v)))return '启动词数应为 0–10';
  if(k==='minutes'&&(typeof v!=='number'||v>1440))return '时长应为 0–1440 分钟';
  if(key.startsWith('daily-plan:')&&(k==='enabled'?typeof v!=='boolean':typeof v!=='number'||!Number.isInteger(v)||v>200))return '题量应为 0–200';
  if(key==='mock-paper'&&k==='data'){try{const a=JSON.parse(String(v));if(!a||!Array.isArray(a.ids)||![4,5].includes(a.ids.length)||!Number.isInteger(a.section)||a.section<0||a.section>4||typeof a.deadline!=='number')return '试卷记录无效';}catch{return '试卷记录无效';}}
  if(key==='vocabulary-config'&&(typeof v!=='number'||!Number.isInteger(v)||v<10||v>60))return '每日新词应为 10–60';
  if(key.startsWith('word-aid:')){try{const a=JSON.parse(String(v));if(a?.comparison!==undefined&&(typeof a.comparison!=='string'||a.comparison.length>1600))return '辨析内容无效';if(!a||['example','translation','roots','mnemonic','origin'].some(k=>typeof a[k]!=='string'||a[k].length>800)||!a.example.trim()||!a.translation.trim())return '助记内容无效';}catch{return '助记内容无效';}}
  if(key.startsWith('lex:')){
   if(k==='term'&&(typeof v!=='string'||v.length>80||! /^[a-zA-Z]+(?:['-][a-zA-Z]+)*(?: [a-zA-Z]+(?:['-][a-zA-Z]+)*){0,5}$/.test(v)))return '单词无效';
   if(k==='meaning'&&(typeof v!=='string'||v.length>1000||!/[\u3400-\u9fff]/.test(v)))return '请填写中文释义';
   if(['added','due'].includes(k)&&!validDate(v)||k==='lastReviewed'&&v!==''&&!validDate(v))return '生词日期无效';
   if(k==='active'&&typeof v!=='boolean')return '生词状态无效';
   if(k==='level'&&(typeof v!=='number'||!Number.isInteger(v)||v>5))return '复习阶段无效';
   if(k==='sources'){try{const a=JSON.parse(String(v));if(!Array.isArray(a)||a.length>8||a.some(x=>!x||typeof x.qid!=='string'||typeof x.name!=='string'||typeof x.label!=='string'||typeof x.context!=='string'||typeof x.url!=='string'||x.url&&!/^https?:\/\//.test(x.url)))return '生词出处无效';}catch{return '生词出处无效';}}
  }
  if(key.startsWith('study:')){
   if(k==='date'&&(!validDate(v)||v>todayShanghai()))return '不能记录无效或未来日期';
   if(k==='task'&&v!=='apply'&&!TASKS.some(t=>t.id===v))return '学习分类无效';
   if(k==='seconds'&&(typeof v!=='number'||!Number.isInteger(v)))return '学习时长须为整数秒';
   if(k==='active'&&typeof v!=='boolean')return '时长状态无效';
   if(k==='source'&&!['timer','manual'].includes(String(v)))return '时长来源无效';
   if(k==='createdAt'&&(typeof v!=='string'||!Number.isFinite(Date.parse(v))))return '记录时间无效';
  }
  if(key.startsWith('attempt:')){
   if(k==='category'&&!['Verbal','Reading','Quant'].includes(String(v)))return '题目分类无效';
   if(k==='seconds'&&(typeof v!=='number'||!Number.isInteger(v)))return '答题时长须为整数秒';
   if(['timed','assisted','skipped','correct'].includes(k)&&typeof v!=='boolean')return '答题标记须为布尔值';
   if(k==='recommendedSeconds'&&(typeof v!=='number'||!Number.isInteger(v)||v<1||v>900))return '建议用时应为 1–900 秒';
   if(k==='createdAt'&&(typeof v!=='string'||!Number.isFinite(Date.parse(v))))return '答题时间无效';
  }
  if(key==='api-config'){
   if(k==='timeout'&&(typeof v!=='number'||!Number.isInteger(v)||v<10||v>180))return '超时时间应为 10–180 秒';
   if(['baseUrl','model','protocol'].includes(k)&&typeof v!=='string')return '配置字段应为文本';
   if(k==='model'&&typeof v==='string'&&v.length>120)return '模型名称过长';
   if(k==='protocol'&&!['chat-completions','responses'].includes(String(v)))return '协议无效';
   if(k==='baseUrl'&&v){try{const u=new URL(String(v));if(u.protocol!=='https:'||u.username||u.password||u.search||u.hash)return '接口地址无效';}catch{return '接口地址无效';}}
  }
  if(key==='settings'&&v!==''&&!validDate(v))return '日期格式无效';
  if((k==='builtin'&&key==='training-config'||k==='active'&&key.startsWith('bank:'))&&typeof v!=='boolean')return '题库状态须为布尔值';
  if(key.startsWith('bank:')&&k==='name'&&(typeof v!=='string'||!v.trim()||v.length>120))return '题库名称应为 1–120 字';
  if(key.startsWith('qdata:')&&k==='bankId'&&(typeof v!=='string'||! /^[a-z0-9-]{1,80}$/.test(v)))return '题库编号无效';
  if(key.startsWith('qdata:')&&k==='data'){const e=storedQuestionError(key,v);if(e)return e;}
 }
 if(key.startsWith('annotation:'))return annotationPatchError(patch);
 return null;
}
