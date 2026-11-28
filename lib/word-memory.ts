import type {Records} from './logic.ts';
export type MemoryAid={example:string;translation:string;roots:string;mnemonic:string;origin:string;comparison?:string};
export const aidKey=(term:string)=>'word-aid:'+Array.from(term.trim().toLowerCase()).map(c=>c.charCodeAt(0).toString(16).padStart(4,'0')).join('');
export function parseAid(value:unknown):MemoryAid|null{try{const a=typeof value==='string'?JSON.parse(value):value;if(!a||typeof a!=='object')return null;for(const k of ['example','translation','roots','mnemonic','origin'])if(typeof a[k]!=='string'||a[k].length>800)return null;if(a.comparison!==undefined&&(typeof a.comparison!=='string'||a.comparison.length>1600))return null;if(!a.example.trim()||!a.translation.trim())return null;return a as MemoryAid;}catch{return null;}}
export function savedAid(records:Records,term:string){return parseAid(records[aidKey(term)]?.data);}
