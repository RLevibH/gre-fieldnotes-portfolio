// 1919 Chinese Union Version, simplified characters and modern punctuation.
const source=(book:string)=>'https://zh.wikisource.org/wiki/'+encodeURIComponent('聖經_(和合本)/'+book);
export const DAILY_QUOTES=[
 {text:'那美好的仗我已经打过了，当跑的路我已经跑尽了，所信的道我已经守住了。',reference:'提摩太后书 4:7',url:source('提摩太後書')},
 {text:'你的话是我脚前的灯，是我路上的光。',reference:'诗篇 119:105',url:source('詩篇')},
 {text:'我们行善，不可丧志；若不灰心，到了时候就要收成。',reference:'加拉太书 6:9',url:source('加拉太書')},
 {text:'但那等候耶和华的必从新得力。他们必如鹰展翅上腾；他们奔跑却不困倦，行走却不疲乏。',reference:'以赛亚书 40:31',url:source('以賽亞書')},
 {text:'流泪撒种的，必欢呼收割。',reference:'诗篇 126:5',url:source('詩篇')},
 {text:'在指望中要喜乐，在患难中要忍耐，祷告要恒切。',reference:'罗马书 12:12',url:source('羅馬書')},
 {text:'从前所写的圣经都是为教训我们写的，叫我们因圣经所生的忍耐和安慰可以得着盼望。',reference:'罗马书 15:4',url:source('羅馬書')},
];
export function dailyQuote(date:string){const day=Math.floor((Date.parse(date+'T00:00:00Z')-Date.UTC(2026,9,14))/86400000);return DAILY_QUOTES[Number.isFinite(day)?((day%DAILY_QUOTES.length)+DAILY_QUOTES.length)%DAILY_QUOTES.length:0];}
