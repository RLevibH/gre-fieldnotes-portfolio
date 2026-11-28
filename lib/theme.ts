export type Theme='light'|'dark';
export const THEME_KEY='gre-fieldnotes-theme';
export function resolveTheme(value:unknown,prefersDark=false):Theme{return value==='light'||value==='dark'?value:prefersDark?'dark':'light';}
export function saveTheme(storage:Pick<Storage,'setItem'>,theme:Theme){try{storage.setItem(THEME_KEY,theme);return true;}catch{return false;}}
export const THEME_BOOTSTRAP=`(function(){var v;try{v=localStorage.getItem('${THEME_KEY}')}catch(e){}var t=v==='light'||v==='dark'?v:window.matchMedia&&window.matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light';document.documentElement.dataset.theme=t;document.documentElement.style.colorScheme=t})()`;
