'use client';
import {useEffect,useRef,useState} from 'react';
import {Sparkles,Lightbulb,Settings,LoaderCircle,X} from './engraved-icons';
import {isSentenceEquivalence} from '../lib/se-comparison.ts';
import ApiSettings from './api-settings';
import {deepSeekConfig,type ApiConfig} from '../lib/api-config';
import {readDeepSeekKey,callDeepSeek} from '../lib/deepseek-client';
import type {Entry,Question} from '../lib/logic';
export default function AiExplanation({q,selected,config,onSave,note='',onAssisted}:{q:Question;selected:string[];config:Entry;onSave:(p:ApiConfig)=>boolean|void;note?:string;onAssisted?:()=>void}){
 const se=isSentenceEquivalence(q);
 const [settings,setSettings]=useState(false);const [busy,setBusy]=useState(false);const [error,setError]=useState('');const [reply,setReply]=useState('');const [label,setLabel]=useState('');const [truncated,setTruncated]=useState(false);const active=useRef<AbortController|null>(null);
 useEffect(()=>()=>active.current?.abort(),[]);
 const run=async(mode:'hint'|'explain')=>{if(busy)return;if(!readDeepSeekKey()){setSettings(true);setError('先在下方填写 DeepSeek 密钥并保存，即可开始讲解。');return;}const ctl=new AbortController();active.current=ctl;setBusy(true);setError('');setReply('');setTruncated(false);setLabel(mode==='hint'?'线索提示':se?'题目讲解与相似词辨析':'题目讲解');try{const result=await callDeepSeek({action:'explain',config:deepSeekConfig(config),question:q,selected,note,mode,signal:ctl.signal});if(ctl.signal.aborted)return;setReply(result.content||'');if(result.content)onAssisted?.();setTruncated(!!result.truncated);}catch(e){if(!ctl.signal.aborted)setError(e instanceof Error?e.message:'讲解暂时不可用。');}finally{if(!ctl.signal.aborted)setBusy(false);}};
 return <section className="ai-explanation" aria-label="DeepSeek题目讲解"><div className="ai-head"><div><h3>解题助手</h3></div><button className="iconbutton" aria-label="配置DeepSeek接口" title="接口设置" onClick={()=>setSettings(s=>!s)}><Settings size={17}/></button></div><div className="ai-actions"><button className="smallbutton ghost" disabled={busy} onClick={()=>run('hint')}><Lightbulb size={16}/>先给提示</button><button className="smallbutton" disabled={busy} onClick={()=>run('explain')}>{busy?<LoaderCircle size={16} className="spinning"/>:<Sparkles size={16}/>}{se?'DeepSeek 讲解与词义辨析':'DeepSeek 讲解'}</button>{busy&&<button className="textbutton" onClick={()=>{active.current?.abort();setBusy(false);setError('已取消。');}}><X size={15}/>取消</button>}</div>{busy&&<p className="ai-wait" role="status">正在梳理{label}，可以随时取消…</p>}{error&&<p className="error" role="alert">{error}</p>}{reply&&<div className="ai-reply" aria-live="polite"><b>{label}</b><div>{reply}</div>{truncated&&<p className="ai-truncated">讲解达到长度上限，当前内容可能未完。</p>}</div>}{settings&&<div className="ai-inline-settings"><ApiSettings initial={config} onSave={p=>{const saved=onSave(p);if(saved!==false)setError('');return saved;}}/></div>}</section>;
}
