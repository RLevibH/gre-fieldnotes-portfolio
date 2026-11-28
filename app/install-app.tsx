'use client';
import {useEffect,useRef,useState} from 'react';
import {Download,Check} from './engraved-icons';
type InstallPrompt=Event&{prompt:()=>Promise<void>;userChoice:Promise<{outcome:string}>};
export default function InstallApp({compact=false}:{compact?:boolean}){
 const prompt=useRef<InstallPrompt|null>(null);const [installed,setInstalled]=useState(false);const [help,setHelp]=useState(false);const [busy,setBusy]=useState(false);
 useEffect(()=>{setInstalled(window.matchMedia?.('(display-mode: standalone)').matches||!!(navigator as Navigator&{standalone?:boolean}).standalone);const before=(e:Event)=>{e.preventDefault();prompt.current=e as InstallPrompt;};const done=()=>{setInstalled(true);prompt.current=null;setHelp(false);};window.addEventListener('beforeinstallprompt',before);window.addEventListener('appinstalled',done);if('serviceWorker'in navigator)navigator.serviceWorker.register('/sw.js',{scope:'/'}).catch(()=>{});return()=>{window.removeEventListener('beforeinstallprompt',before);window.removeEventListener('appinstalled',done);};},[]);
 const install=async()=>{if(busy)return;if(!prompt.current){setHelp(v=>!v);return;}setBusy(true);try{const current=prompt.current;await current.prompt();await current.userChoice;prompt.current=null;}catch{setHelp(true);}finally{setBusy(false);}};
 return <div className={'install-app '+(compact?'compact':'')}>{!compact&&<><span className="eyebrow">YOUR OWN STUDY DESK</span><h2>独立打开，随时回到行记。</h2><p>在普通浏览器中直接使用，也可以添加到桌面或手机主屏幕。学习记录保存在当前浏览器；登录后可使用云同步。</p></>}<button className={compact?'install-menu-button':'smallbutton ghost'} disabled={installed||busy} onClick={install}>{installed?<Check size={16}/>:<Download size={16}/>} {installed?'已添加到桌面 / 主屏幕':'添加到桌面 / 主屏幕'}</button>{help&&<div className="install-instructions" role="status"><p>电脑 Chrome / Edge：浏览器菜单 → 安装 GRE 行记，或点击地址栏的安装图标。</p><p>iPhone / iPad：用 Safari 打开 → 分享 → 添加到主屏幕。</p><p>安卓：浏览器菜单 → 安装应用或添加到主屏幕。</p></div>}</div>;
}
