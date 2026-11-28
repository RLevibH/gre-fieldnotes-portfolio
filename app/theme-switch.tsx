'use client';
import {useEffect,useRef,useState} from 'react';
import {Sun,Moon} from './engraved-icons';
import {THEME_KEY,resolveTheme,saveTheme,type Theme} from '../lib/theme';
export default function ThemeSwitch(){
 const [theme,setTheme]=useState<Theme>('light');const [saved,setSaved]=useState(true);const explicit=useRef(false);
 const apply=(value:Theme)=>{setTheme(value);document.documentElement.dataset.theme=value;document.documentElement.style.colorScheme=value;};
 useEffect(()=>{const media=window.matchMedia?.('(prefers-color-scheme: dark)');let value:string|null=null;try{value=localStorage.getItem(THEME_KEY);}catch{}explicit.current=value==='light'||value==='dark';apply(resolveTheme(value,media?.matches));
  const system=()=>{if(!explicit.current)apply(resolveTheme(null,media?.matches));};const sync=(event:StorageEvent)=>{if(event.key!==THEME_KEY)return;explicit.current=event.newValue==='light'||event.newValue==='dark';apply(resolveTheme(event.newValue,media?.matches));setSaved(true);};
  media?.addEventListener?.('change',system);window.addEventListener('storage',sync);return()=>{media?.removeEventListener?.('change',system);window.removeEventListener('storage',sync);};
 },[]);
 const choose=(value:Theme)=>{explicit.current=true;apply(value);let ok=false;try{ok=saveTheme(localStorage,value);}catch{}setSaved(ok);};
 return <div className="theme-control"><button className="theme-toggle" type="button" role="switch" aria-label="夜间模式" aria-checked={theme==='dark'} title={theme==='dark'?'切换到白天模式':'切换到夜间模式'} onClick={()=>choose(theme==='dark'?'light':'dark')}>{theme==='dark'?<Sun size={20} aria-hidden="true"/>:<Moon size={20} aria-hidden="true"/>}</button>{!saved&&<span className="theme-save-note" role="status">当前模式已切换，浏览器无法保存偏好。</span>}</div>;
}
