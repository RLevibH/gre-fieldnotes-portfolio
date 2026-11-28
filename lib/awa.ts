import type {Entry} from './logic';
export type AwaPrompt={id:string;prompt:string;source:{name:string;url:string;page:number;label:string}};
export function dailyAwa(current:AwaPrompt[],legacy:AwaPrompt[],day:Entry,date:string){const saved=[...current,...legacy].find(q=>q.id===day.essayPromptId);if(saved)return saved;const pool=day.essay&&legacy.length?legacy:current;return pool[Number(date.replaceAll('-',''))%pool.length];}
