import type {Metadata} from 'next';
import ReadingDesk from './reading-desk';
export const dynamic='force-dynamic';
export const metadata:Metadata={title:'阅读行记 · GRE 阅读与批注',description:'完整原文、划线、高亮与个人批注。'};
export default function Page(){return <ReadingDesk/>;}
