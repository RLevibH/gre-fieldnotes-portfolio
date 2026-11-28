export default function ExamMark({compact=false}:{compact?:boolean}){
 return <svg className={compact?'study-sigil exam-mark compact':'exam-mark'} viewBox="0 0 240 240" fill="none" aria-hidden="true">
  <g stroke="currentColor">
   <g className="sigil-orbit exam-orbit"><g className="exam-orbit-drift">
    <circle cx="120" cy="120" r="104" strokeWidth=".7" strokeDasharray="170 18 24 18"/>
    <circle cx="120" cy="120" r="92" strokeWidth=".5" opacity=".4"/>
    <path d="M120 3v30M120 207v30M3 120h30M207 120h30M42 42l19 19M179 179l19 19" strokeWidth="1"/>
    {[0,1,2,3].map(i=><path key={i} d="M116 17h8v8h-8Z" transform={`rotate(${i*90} 120 120)`} fill="currentColor"/>)}
   </g></g>
   <g className="sigil-motif exam-gate">
    <path d="M120 35l67 85-67 85-67-85Z" strokeWidth="1.5"/>
    <path d="M120 51l54 69-54 69-54-69Z" strokeWidth=".6"/>
    <path d="M86 165V99a34 34 0 0 1 68 0v66M96 165V99a24 24 0 0 1 48 0v66M78 165h84M120 82v67" strokeWidth="2"/>
    <path className="exam-check" d="M105 133l15 16 27-40" strokeWidth="2" pathLength="1"/>
   </g>
   <path className="sigil-construction" d="M24 85h192M24 155h192M85 24v192M155 24v192" strokeWidth=".4" opacity=".3"/>
  </g>
 </svg>;
}
