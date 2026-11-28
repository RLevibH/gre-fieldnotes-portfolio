import {deepSeekConfig,type ApiConfig} from './api-config';
import type {Question} from './logic';
const KEY_STORAGE='gre-fieldnotes:deepseek-session-key';
let memoryKey='';
export function readDeepSeekKey(){try{return typeof window==='undefined'?'':memoryKey||window.sessionStorage.getItem(KEY_STORAGE)||'';}catch{return memoryKey;}}
export function storeDeepSeekKey(key:string){memoryKey=key;try{window.sessionStorage.setItem(KEY_STORAGE,key);return true;}catch{return false;}}
export function clearDeepSeekKey(){try{window.sessionStorage.removeItem(KEY_STORAGE);memoryKey='';return true;}catch{return false;}}
export function keyError(key:string){return /^[A-Za-z0-9_-]{16,256}$/.test(key)?'':'请输入有效的 DeepSeek API Key。';}
export type DeepSeekReply={content?:string;model?:string;models?:string[];truncated?:boolean};
export async function callDeepSeek({action,config,key,question,selected=[],note='',mode='explain',signal,word,meaning,related}:{action:'test'|'explain'|'vocabulary';word?:string;meaning?:string;related?:{word:string;meaning:string}[];config:ApiConfig;key?:string;question?:Question;selected?:string[];note?:string;mode?:'hint'|'explain';signal?:AbortSignal}):Promise<DeepSeekReply>{
 const apiKey=(key??readDeepSeekKey()).trim();const error=keyError(apiKey);if(error)throw new Error(error);
 const value=deepSeekConfig(config);
 const response=await fetch('/api/deepseek',{method:'POST',headers:{'Content-Type':'application/json'},cache:'no-store',signal,body:JSON.stringify({action,apiKey,model:value.model,timeout:value.timeout,...(action==='vocabulary'?{word,meaning,...(related?.length?{related}: {})}:{}),...(action==='explain'?{question:{category:question?.category,type:question?.type,tags:question?.tags,prompt:question?.prompt,passage:question?.passage||'',options:question?.options,answer:question?.answer,explanation:question?.explanation},selected,note:note.slice(0,2000),mode}:{})})});
 let data:{error?:string}&DeepSeekReply;try{data=await response.json();}catch{throw new Error('讲解服务暂时无法响应，请稍后重试。');}
 if(!response.ok||data.error)throw new Error(data.error||'讲解请求失败，请稍后重试。');return data;
}
