import type {Question,Records} from './logic';
export type ImportResult={questions:Question[];errors:{row:number;message:string}[];duplicates:number;total:number};
const categories:Record<string,string>={verbal:'Verbal',reading:'Reading',quant:'Quant','填空':'Verbal','阅读':'Reading','数学':'Quant'};
const text=(v:unknown,max:number)=>typeof v==='string'&&v.trim().length<=max?v.trim():'';
export function fingerprint(q:Question){return JSON.stringify([q.category,q.passage?.trim().toLowerCase()||'',q.prompt.trim().toLowerCase(),q.options.map(o=>o.text.trim().toLowerCase())]);}
export function normalizeQuestion(raw:unknown,name='自定义题库',id='custom-'+crypto.randomUUID()):Question{
 if(!raw||typeof raw!=='object'||Array.isArray(raw))throw new Error('每题须为对象');const r=raw as Record<string,unknown>;
 const category=categories[String(r.category||'').toLowerCase()];if(!category)throw new Error('科目须为 Verbal、Reading 或 Quant');
 const prompt=text(r.prompt,3000);if(!prompt)throw new Error('题干必填，最多 3000 字');
 let options:Question['options']=[];
 if(Array.isArray(r.options))options=r.options.map((o,i)=>({id:String.fromCharCode(65+i),text:typeof o==='string'?text(o,1000):text((o as {text?:unknown})?.text,1000)}));
 else options='ABCDEFGHI'.split('').filter(id=>r[id]!==undefined&&r[id]!=='').map(id=>({id,text:text(r[id],1000)}));
 if(options.length<2||options.length>9||options.some((o,i)=>!o.text||o.id!==String.fromCharCode(65+i)))throw new Error('需 2–9 个连续选项 A、B、C…，每项最多 1000 字');
 const answer=(Array.isArray(r.answer)?r.answer.map(String):String(r.answer||'').toUpperCase().split(/[\s,;|、]+/).filter(Boolean)).flatMap(a=>a.toUpperCase().split(''));
 if(!answer.length||new Set(answer).size!==answer.length||!answer.every(a=>options.some(o=>o.id===a)))throw new Error('答案必填且须匹配选项，例如 B 或 A|C');
 const type=text(r.type,60)||'单项选择';if(type.includes('空填空')&&options.length>5&&(![6,9].includes(options.length)||answer.length!==options.length/3||new Set(answer.map(a=>Math.floor((a.charCodeAt(0)-65)/3))).size!==answer.length))throw new Error('多空填空须每空 3 个选项，并且每空恰有一个答案');
 const tags=(Array.isArray(r.tags)?r.tags.map(String):String(r.tags||'').split(/[|,;、]/)).map(s=>s.trim()).filter(Boolean);if(tags.length>8||tags.some(t=>t.length>40))throw new Error('最多 8 个考点标签，每个最多 40 字');
 if(r.passage!==undefined&&!text(r.passage,6000)&&r.passage!=='')throw new Error('文章最多 6000 字');if(r.explanation!==undefined&&!text(r.explanation,3000)&&r.explanation!=='')throw new Error('解析最多 3000 字');
 const q:Question={id,category,type,tags:tags.length?[...new Set(tags)]:[type],difficulty:text(r.difficulty,20)||'未标定',prompt,passage:text(r.passage,6000)||undefined,options,answer,explanation:text(r.explanation,3000)||'这道题尚未添加解析，可以记录卡点。',source:{name:name.slice(0,120),url:'',page:0,label:'个人导入'},provenance:'个人题库 · 答案由导入者提供'};
 if(JSON.stringify(q).length>12000)throw new Error('单题内容过长，请缩短文章或解析');return q;
}
export function parseCSV(input:string){
 const rows:string[][]=[];let row:string[]=[],field='',quoted=false;const s=input.replace(/^\uFEFF/,'');
 for(let i=0;i<s.length;i++){const c=s[i];if(c==='"'){if(quoted&&s[i+1]==='"'){field+='"';i++;}else if(quoted||!field)quoted=!quoted;else throw new Error('CSV 引号格式无效');}else if(c===','&&!quoted){row.push(field);field='';}else if((c==='\n'||c==='\r')&&!quoted){if(c==='\r'&&s[i+1]==='\n')i++;row.push(field);if(row.some(x=>x.trim()))rows.push(row);row=[];field='';}else field+=c;}
 if(quoted)throw new Error('CSV 引号未闭合');row.push(field);if(row.some(x=>x.trim()))rows.push(row);if(rows.length<2)throw new Error('CSV 需包含表头和至少一道题');
 const headers=rows.shift()!.map(h=>h.trim());if(new Set(headers).size!==headers.length)throw new Error('CSV 表头重复');
 return rows.map(row=>Object.fromEntries(headers.map((h,i)=>[h,row[i]||''])));
}
export function parseImport(input:string,name:string,existing:Question[]=[]):ImportResult{
 input=input.replace(/^\uFEFF/,'');
 if(!input.trim())throw new Error('请上传文件、粘贴题库或录入一道题');if(input.length>2000000)throw new Error('单次文件最多 2 MB，请分批导入');
 let rows:unknown[];if(/^[\[{]/.test(input.trim())){const value=JSON.parse(input);rows=Array.isArray(value)?value:value.questions;if(!Array.isArray(rows))throw new Error('JSON 须为数组，或含 questions 数组的对象');}else rows=parseCSV(input);
 if(rows.length>300)throw new Error('每次最多 300 题，请分批导入');const seen=new Set(existing.map(fingerprint));const questions:Question[]=[],errors:ImportResult['errors']=[];let duplicates=0;
 rows.forEach((r,i)=>{try{const q=normalizeQuestion(r,name),key=fingerprint(q);if(seen.has(key)){duplicates++;return;}seen.add(key);questions.push(q);}catch(e){errors.push({row:i+1,message:e instanceof Error?e.message:'题目格式无效'});}});
 return {questions,errors,duplicates,total:rows.length};
}
export function storedQuestionError(key:string,data:unknown){
 if(typeof data!=='string'||data.length>12000)return '题目内容无效';try{const q=JSON.parse(data) as Question;if(q.id!=='custom-'+key.slice(6))return '题目编号无效';const clean=normalizeQuestion(q,q.source?.name,q.id);if(JSON.stringify(clean)!==JSON.stringify(q))return '题目格式无效';return null;}catch{return '题目格式无效';}
}
export function personalBanks(records:Records){return Object.entries(records).filter(([k])=>k.startsWith('bank:')).map(([key,v])=>({id:key.slice(5),name:String(v.name||'自定义题库'),active:v.active===true,count:Object.values(records).filter(x=>x.bankId===key.slice(5)&&typeof x.data==='string').length}));}
export function personalQuestions(records:Records,includeInactive=false){const active=new Set(personalBanks(records).filter(b=>includeInactive||b.active).map(b=>b.id));return Object.entries(records).filter(([k,v])=>k.startsWith('qdata:')&&active.has(String(v.bankId))).flatMap(([k,v])=>{if(storedQuestionError(k,v.data))return [];return [JSON.parse(String(v.data)) as Question];});}
