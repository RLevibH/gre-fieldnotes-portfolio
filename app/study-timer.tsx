'use client';
import {useEffect,useRef,useState} from 'react';
import {durationText,type TaskId} from '../lib/study-time';
import type {Entry} from '../lib/logic';
// One stable record per mounted session; checkpoints replace its duration, never add it again.
export default function StudyTimer({task,date,patch}:{task:TaskId;date:string;patch:(key:string,p:Entry)=>boolean|void}){
 const state=useRef({id:'',started:Date.now(),elapsed:0,running:true,saved:0});const patchRef=useRef(patch);patchRef.current=patch;
 const [seconds,setSeconds]=useState(0),[running,setRunning]=useState(true),[error,setError]=useState(false);
 const snapshot=()=>Math.min(86400,Math.floor((state.current.elapsed+(state.current.running?Math.max(0,Date.now()-state.current.started):0))/1000));
 const save=()=>{const value=snapshot();if(value<=state.current.saved)return true;if(!state.current.id)state.current.id='study:'+crypto.randomUUID();const ok=patchRef.current(state.current.id,{task,date,seconds:value,source:'timer',active:true,createdAt:new Date(state.current.started).toISOString()})!==false;if(ok)state.current.saved=value;return ok;};
 useEffect(()=>{const timer=setInterval(()=>{setSeconds(snapshot());if(snapshot()-state.current.saved>=5)setError(!save());},1000);const leave=()=>{save();};window.addEventListener('pagehide',leave);return()=>{clearInterval(timer);window.removeEventListener('pagehide',leave);save();};},[task,date]);
 const toggle=()=>{const x=state.current;if(x.running){x.elapsed+=Math.max(0,Date.now()-x.started);x.running=false;}else{x.started=Date.now();x.running=true;}setRunning(x.running);setSeconds(snapshot());setError(!save());};
 return <div className="study-timer"><div><strong>{durationText(seconds)}</strong><small>{running?'本次学习计时中 · 关闭窗口即停止':'已暂停 · 暂停时间不计入'}</small></div><button className="smallbutton ghost" onClick={toggle}>{running?'暂停计时':'继续计时'}</button>{error&&<p role="alert">时长尚未保存，请保持窗口打开。<button onClick={()=>setError(!save())}>重试保存</button></p>}</div>;
}
