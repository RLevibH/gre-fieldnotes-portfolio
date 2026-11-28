import {defineConfig} from 'vite';
import react from '@vitejs/plugin-react';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root=path.dirname(fileURLToPath(import.meta.url));
const portable=process.env.GRE_PORTABLE==='1';
export default defineConfig({root,base:'./',publicDir:portable?false:path.join(root,'../public'),plugins:[{
 name:'offline-adapters',enforce:'pre',resolveId(source,importer){
  if(!importer)return;const name=source.replace(/\.(tsx?|jsx?)$/,'');
  if(/\/(ai-explanation|api-settings)$/.test(name))return path.join(root,'unavailable.tsx');
  if(/\/install-app$/.test(name))return path.join(root,'install.tsx');
 },transform(code,id){
  if(id.endsWith('/lib/reading.ts'))return code.replace("return '/reading?'","return ((globalThis as any).__greBase||'/')+'reading?'");
  if(id.endsWith('/app/word-memory.tsx'))return code.replace('<button className="textbutton" disabled={disabled||busy} onClick={generate}>','<button className="textbutton" hidden disabled={true} onClick={generate}>');
  if(id.endsWith('/app/journal.tsx'))return code.replace("window.location.pathname==='/exam'","window.location.pathname.replace(/\\/+$/,'').endsWith('/exam')").replace('原附件位于私密存档','原附件已打包，可离线查看').replaceAll('原附件需存档权限','本地资料');
 }},react()],build:{outDir:portable?path.join(root,'../public'):path.join(root,'../offline-dist'),emptyOutDir:!portable,copyPublicDir:!portable},define:{'process.env.NODE_ENV':JSON.stringify('production')}});
