'use client';
import {useCallback,useEffect,useRef,useState} from 'react';
import {applyPatch,patchError,type Entry,type Records} from './logic';
type Op={id:string;key:string;patch:Entry};
export function useRecords(){
 const [records,setRecords]=useState<Records>({});const [ready,setReady]=useState(false);const [status,setStatus]=useState('正在读取行记');const [error,setError]=useState('');
 const data=useRef<Records>({});const queue=useRef<Op[]>([]);const user=useRef('');const local=useRef(false);const busy=useRef(false);const revision=useRef(0);const flushTimer=useRef<ReturnType<typeof setTimeout>|null>(null);
 const persist=useCallback(()=>{if(!user.current)return false;try{localStorage.setItem('gre-user',user.current);localStorage.setItem('gre-journal:'+user.current,JSON.stringify({records:data.current,queue:queue.current}));return true;}catch{setStatus(local.current?'本浏览器保存失败':'本机备份不可用 · 正在云端同步');return false;}},[]);
 const flush=useCallback(async()=>{
  if(local.current||busy.current||!user.current||!queue.current.length)return;busy.current=true;setStatus('正在同步');
  try{while(queue.current.length){const op=queue.current[0];const r=await fetch('/api/records',{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({key:op.key,patch:op.patch})});
   if(!r.ok){const b=await r.json().catch(()=>({})) as {error?:string};if(r.status===400){setError(b.error||'记录无效');queue.current.shift();persist();continue;}throw new Error(b.error||'同步失败');}
   queue.current=queue.current.filter(x=>x.id!==op.id);persist();}
   setStatus('已同步到云端');
  }catch{setStatus('此设备已保存 · 等待联网同步');}finally{busy.current=false;}
 },[persist]);
 const refresh=useCallback(async()=>{if(local.current||!user.current||busy.current||queue.current.length)return;const rev=revision.current;try{const r=await fetch('/api/records',{cache:'no-store'});if(!r.ok)return;const b=await r.json() as {userId:string|null;records:Records;mode?:string};if(b.userId!==user.current){window.location.reload();return;}if(revision.current!==rev||queue.current.length)return;data.current=b.records;setRecords(b.records);persist();setStatus('已同步到云端');}catch{setStatus('此设备已保存 · 等待联网同步');}},[persist]);
 useEffect(()=>{let alive=true;(async()=>{try{
  const r=await fetch('/api/records',{cache:'no-store'});if(!r.ok)throw new Error(r.status===401?'登录已过期，请重新打开网站':'读取失败');const b=await r.json() as {userId:string|null;records:Records;mode?:string};if(!alive)return;
  if(b.mode==='guest'){user.current='guest';local.current=true;let cached:Records={};try{cached=JSON.parse(localStorage.getItem('gre-journal:guest')||'null')?.records||{};}catch{}data.current=cached;queue.current=[];setRecords(cached);setReady(true);setStatus('本浏览器已保存');persist();return;}
  if(!b.userId)throw new Error('身份无效');user.current=b.userId;local.current=false;
  let cached:{queue?:Op[]}|null=null;try{cached=JSON.parse(localStorage.getItem('gre-journal:'+b.userId)||'null');}catch{}
  queue.current=cached?.queue||[];data.current=queue.current.reduce((acc,op)=>applyPatch(acc,op.key,op.patch),b.records as Records);setRecords(data.current);setReady(true);persist();setStatus('已同步到云端');void flush();
 }catch(e){if(!alive)return;try{const uid=localStorage.getItem('gre-user');const c=uid&&JSON.parse(localStorage.getItem('gre-journal:'+uid)||'null');if(c&&!(e instanceof Error&&e.message.includes('登录'))){user.current=uid!;local.current=uid==='guest';data.current=c.records;queue.current=c.queue||[];setRecords(c.records);setReady(true);setStatus('离线行记 · 等待联网同步');return;}}catch{}setError(e instanceof Error?e.message:'无法读取记录');setStatus('暂时无法读取');}})();
  const online=()=>{void flush();void refresh();};window.addEventListener('online',online);const poll=setInterval(()=>{if(document.visibilityState==='visible'){void flush();void refresh();}},30000);return()=>{alive=false;window.removeEventListener('online',online);clearInterval(poll);};
 },[flush,persist,refresh]);
 const patchMany=useCallback((ops:{key:string;patch:Entry}[])=>{if(!user.current)return false;for(const op of ops){const invalid=patchError(op.key,op.patch);if(invalid){setError(invalid);return false;}}const before=data.current;revision.current++;data.current=ops.reduce((acc,op)=>applyPatch(acc,op.key,op.patch),before);
  if(local.current){if(!persist()){data.current=before;setError('浏览器存储空间不足或已禁用，未保存这次更改。请导出备份、缩小导入题库或登录云同步。');return false;}setRecords(data.current);setStatus('本浏览器已保存');return true;}
  for(const {key,patch:value} of ops){const last=queue.current.at(-1);if(last&&last.key===key&&(!busy.current||last!==queue.current[0]))last.patch={...last.patch,...value};else queue.current.push({id:crypto.randomUUID(),key,patch:value});}setRecords(data.current);const saved=persist();setStatus(saved?'已保存 · 正在同步':'本机备份不可用 · 正在云端同步');if(flushTimer.current)clearTimeout(flushTimer.current);flushTimer.current=setTimeout(()=>void flush(),600);return true;
 },[flush,persist]);
 const patch=useCallback((key:string,value:Entry)=>patchMany([{key,patch:value}]),[patchMany]);
 useEffect(()=>()=>{if(flushTimer.current)clearTimeout(flushTimer.current);},[]);
 return {records,ready,status,error,setError,patch,patchMany,refresh,flush,mode:local.current?'guest':'cloud'};
}
