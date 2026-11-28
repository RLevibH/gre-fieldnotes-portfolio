import {spawnSync} from 'node:child_process';
import fs from 'node:fs';import path from 'node:path';
const portable=process.env.GRE_PORTABLE==='1';
const result=spawnSync(process.execPath,['node_modules/vite/bin/vite.js','build','--config','offline/vite.config.mjs'],{stdio:'inherit',env:process.env});if(result.status!==0)process.exit(result.status||1);
const dir=path.resolve(portable?'public':'offline-dist');
fs.copyFileSync('offline/offline-runtime.js',path.join(dir,'offline-runtime.js'));
let index=fs.readFileSync(path.join(dir,'index.html'),'utf8');
// Vite leaves the intentional non-module bootstrap reference intact.
for(const route of ['exam','reading','settings']){const target=path.join(dir,route);fs.mkdirSync(target,{recursive:true});fs.writeFileSync(path.join(target,'index.html'),index.replaceAll('src="./','src="../').replaceAll('href="./','href="../'));}
const files=[];function walk(d){for(const e of fs.readdirSync(d,{withFileTypes:true})){const p=path.join(d,e.name);if(e.isDirectory())walk(p);else files.push(p);}}walk(dir);
for(const p of files){const rel=path.relative(dir,p).replaceAll('\\','/');const ext=path.extname(p);if(!['.html','.css','.json'].includes(ext))continue;let s=fs.readFileSync(p,'utf8');
 if(ext==='.html'||ext==='.css'){
  const prefix=path.posix.relative(path.posix.dirname(rel),'.')||'.';
  s=s.replace(/\b(href|src)=(['"])\/(?!\/)([^'"]*)\2/g,(_,attr,q,value)=>`${attr}=${q}${prefix}/${value}${q}`);
  s=s.replace(/url\((['"]?)\/(?!\/)([^)'"\s]+)\1\)/g,(_,q,value)=>`url(${q}${prefix}/${value}${q})`);
  if(ext==='.html'&&!s.includes('offline-runtime.js'))s=s.replace(/<head>/i,`<head><script src="${prefix}/offline-runtime.js"></script>`);
  if(ext==='.html'&&!s.includes('offline-runtime.js'))s=s.replace(/<html[^>]*>/i,m=>m+`<script src="${prefix}/offline-runtime.js"></script>`);
 }
 fs.writeFileSync(p,s);
}
fs.writeFileSync(path.join(dir,'.nojekyll'),'');
console.log('Offline build ready:',dir);