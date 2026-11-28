import type {Records,Question} from './logic.ts';
import {workday,settingsFrom,daysBetween} from './logic.ts';
import {vocabularyEntries,vocabularyPatch,reviewVocabulary,normalizeTerm} from './vocabulary.ts';
export type FrequencyWord={word:string;meaning:string;frequency:number;rank:number;row:number;list:string;source:string;deck?:string;pages?:number[];required?:boolean;priority?:number;related?:string[];origins?:{file:string;page:number}[]};
export function newWordTarget(records:Records,date:string){return workday(date)?Number(records['vocabulary-config']?.dailyNew||20):0;}
export function learnedToday(words:FrequencyWord[],records:Records,date:string){const terms=new Set(words.map(w=>normalizeTerm(w.word)));return new Set(vocabularyEntries(records).filter(w=>terms.has(normalizeTerm(w.term))&&w.added===date&&w.lastReviewed===date).map(w=>normalizeTerm(w.term))).size;}
export function vocabularyCoverage(words:FrequencyWord[],records:Records,date:string){
 const settings=settingsFrom(records),exams=new Set([settings.exam1,settings.exam2,settings.exam3]);
 const days=daysBetween(date<settings.start?settings.start:date,settings.end).filter(d=>workday(d)&&!exams.has(d));
 const active=workday(date)&&!exams.has(date)&&date>=settings.start&&date<=settings.end;
 const learned=new Set(vocabularyEntries(records).filter(w=>!!w.lastReviewed).map(w=>normalizeTerm(w.term)));
 const required=words.filter(w=>w.required);
 const decks=['bb-se','bb-math'].map(deck=>{
  const list=required.filter(w=>w.deck===deck),remaining=list.filter(w=>!learned.has(normalizeTerm(w.word))).length,today=learnedToday(list,records,date);
  const target=active?Math.min(remaining+today,Math.ceil((remaining+today)/Math.max(1,days.length))):0;
  return {deck,total:list.length,remaining,today,target};
 });
 const requiredNew=decks.reduce((n,d)=>n+d.target,0),remaining=decks.reduce((n,d)=>n+d.remaining,0);
 const target=active?Math.max(requiredNew,Math.min(newWordTarget(records,date),words.filter(w=>!learned.has(normalizeTerm(w.word))).length+learnedToday(words,records,date))):0;
 return {deadline:settings.end,days:days.length,active,decks,required:required.length,remaining,covered:required.length-remaining,requiredNew,target,overdue:remaining>0&&days.length===0};
}
export function nextFrequencyWord(words:FrequencyWord[],records:Records,date:string,extra=false){
 const entries=vocabularyEntries(records),learned=new Set(entries.filter(w=>!!w.lastReviewed).map(w=>normalizeTerm(w.term)));
 const byTerm=new Map(words.map(w=>[normalizeTerm(w.word),w]));
 const due=entries.filter(r=>r.active&&r.added<=date&&r.due<=date&&r.lastReviewed!==date).sort((a,b)=>a.due.localeCompare(b.due));
 for(const r of due){const w=byTerm.get(normalizeTerm(r.term));if(w)return w;}
 const plan=vocabularyCoverage(words,records,date);
 for(const deck of plan.decks)if(deck.today<deck.target){const w=words.find(w=>w.deck===deck.deck&&!learned.has(normalizeTerm(w.word)));if(w)return w;}
 return extra||learnedToday(words,records,date)<plan.target?words.find(w=>!learned.has(normalizeTerm(w.word))):undefined;
}
export function frequencyReview(_words:FrequencyWord[],records:Records,date:string,word:FrequencyWord,known:boolean){const q={id:'frequency-'+word.word,category:'Verbal',prompt:word.word,options:[],answer:[],type:'词汇',difficulty:'',tags:[],explanation:'',provenance:'用户材料',source:{name:word.source,label:word.pages?.length?`${word.list} · 第 ${word.pages.join("、")} 页`:`词频 ${word.frequency} · 排名 ${word.rank} · 第 ${word.row} 行`,page:word.pages?.[0]||0,url:''}} as Question;const op=vocabularyPatch(records,word.word,word.meaning.slice(0,1000),q,date);const entry=vocabularyEntries({[op.key]:op.patch})[0];return {key:op.key,patch:{...op.patch,...reviewVocabulary(entry,date,known)}};}

/** Stable, deduplicated 2:1:1 rotation; existing lex records remain keyed by term. */
export function dailyVocabulary(frequency:FrequencyWord[],supplemental:FrequencyWord[]=[],required:FrequencyWord[]=[]){
 const overrides=new Map(supplemental.map(w=>[normalizeTerm(w.word),w]));
 const queues=[frequency,supplemental.filter(w=>w.deck==='equivalence'),supplemental.filter(w=>w.deck==='math')];
 const positions=[0,0,0],seen=new Set<string>(),result:FrequencyWord[]=[];
 const take=(n:number)=>{while(positions[n]<queues[n].length){const original=queues[n][positions[n]++],key=normalizeTerm(original.word);if(seen.has(key))continue;seen.add(key);const extra=overrides.get(key);result.push(extra?{...original,meaning:extra.meaning,deck:original.deck||extra.deck,source:[...new Set([original.source,extra.source])].join('；'),pages:extra.pages}:original);return;}};
 while(queues.some((q,i)=>positions[i]<q.length)){take(0);take(0);take(1);take(2);}
 const merged=new Map(result.map(w=>[normalizeTerm(w.word),w]));
 const priority=required.map(w=>({...merged.get(normalizeTerm(w.word)),...w}));
 const requiredTerms=new Set(priority.map(w=>normalizeTerm(w.word)));
 return [...priority.sort((a,b)=>(a.priority||9)-(b.priority||9)),...result.filter(w=>!requiredTerms.has(normalizeTerm(w.word)))];
}
