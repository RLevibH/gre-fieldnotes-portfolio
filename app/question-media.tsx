import type {Question} from '../lib/logic';
export function QuestionMedia({q,original=false}:{q:Question;original?:boolean}){
 const images=original?q.pageImages:q.images;if(!images?.length)return null;
 const content=<div className="question-media">{images.map((im,i)=><a key={im.src+'-'+i} href={im.src} target="_blank" rel="noreferrer" aria-label={im.alt+'，在新页面放大'}><img src={im.src} alt={im.alt} loading="lazy"/></a>)}</div>;
 return original?null:content;
}
export function NumericAnswer({value,onChange,disabled=false}:{value:string;onChange:(v:string)=>void;disabled?:boolean}){return <label className="numeric-answer">Enter a numerical answer<input aria-label="Numerical answer" type="text" inputMode="text" autoComplete="off" spellCheck={false} placeholder="Integer, decimal, or fraction (e.g., 3/4)" maxLength={48} value={value} disabled={disabled} onChange={e=>onChange(e.target.value)}/></label>;}
