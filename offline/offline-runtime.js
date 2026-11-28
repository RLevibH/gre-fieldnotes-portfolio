/* This file runs before React or standalone readers. No remote service is used. */
(function(){
 'use strict';
 const base=new URL('.',document.currentScript.src).pathname;
 window.__greBase=base;
 const localUrl=value=>{if(typeof value!=='string')return value;if(value.startsWith('/')&&!value.startsWith('//')&&!value.startsWith(base))return base+value.slice(1);return value;};
 window.__greLocalUrl=localUrl;
 try{const theme=localStorage.getItem('gre-fieldnotes-theme')||(matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light');document.documentElement.dataset.theme=theme;document.documentElement.style.colorScheme=theme;}catch{}
 const nativeSet=Element.prototype.setAttribute;
 Element.prototype.setAttribute=function(name,value){return nativeSet.call(this,name,['href','src','poster','action'].includes(name)?localUrl(String(value)):value);};
 const nativeNS=Element.prototype.setAttributeNS;
 Element.prototype.setAttributeNS=function(ns,name,value){return nativeNS.call(this,ns,name,name==='href'||name==='xlink:href'?localUrl(String(value)):value);};
 for(const method of ['pushState','replaceState']){const original=history[method].bind(history);history[method]=function(state,title,value){if(value!=null){const u=new URL(String(value),location.href);if(u.origin===location.origin)u.pathname=localUrl(u.pathname);value=u.href;}return original(state,title,value);};}
 const nativeFetch=window.fetch.bind(window);
 const adjust=value=>{if(Array.isArray(value))return value.map(adjust);if(value&&typeof value==='object'){for(const key of Object.keys(value))value[key]=adjust(value[key]);return value;}return typeof value==='string'?localUrl(value):value;};
 window.fetch=async function(input,init){
  const raw=input instanceof Request?input.url:String(input),u=new URL(localUrl(raw),location.href);
  if(u.origin!==location.origin)throw new Error('离线版不访问外部服务。');
  if(u.pathname.endsWith('/api/records'))return Response.json({mode:'guest',userId:null,records:{}});
  if(u.pathname.includes('/api/'))return Response.json({error:'离线模式不提供在线 AI 服务。'},{status:503});
  const response=await nativeFetch(input instanceof Request?new Request(u,input):u,init);
  if(/\.json$/.test(u.pathname)&&response.ok){const payload=adjust(await response.json());return new Response(JSON.stringify(payload),{status:response.status,headers:{'Content-Type':'application/json'}});}
  return response;
 };
 const isRemote=a=>{const href=a.getAttribute('href');if(!href)return false;const u=new URL(href,location.href);return /^https?:$/.test(u.protocol)&&u.origin!==location.origin;};
 document.addEventListener('click',event=>{const a=event.target.closest?.('a');if(a&&isRemote(a)){event.preventDefault();event.stopPropagation();}},true);
 const markLinks=()=>document.querySelectorAll('a[href]').forEach(a=>{if(isRemote(a)){a.classList.add('offline-external');a.setAttribute('aria-disabled','true');a.setAttribute('tabindex','-1');a.title='外部参考链接，离线版已停用';}});
 document.addEventListener('DOMContentLoaded',()=>{markLinks();new MutationObserver(markLinks).observe(document.body,{childList:true,subtree:true});});
})();
