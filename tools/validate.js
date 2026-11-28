const fs=require('fs');global.window={};
const dir=__dirname+'/../data/';
require(dir+'topics.js');global.q=window.q;
fs.readdirSync(dir).filter(f=>/^ch\d\.js$/.test(f)).sort().forEach(f=>require(dir+f));require(dir+'balance.js');
const tids=new Set(window.CHAPTERS.flatMap(c=>c.topics.map(t=>t.id)));
let err=0,longest=0;const seen=new Map();
window.QB.forEach((x,i)=>{
 const bad=m=>{err++;console.log('#'+i,x.t,m,'|',x.q.slice(0,60))};
 if(!tids.has(x.t))bad('topic');
 if(!Array.isArray(x.o)||x.o.length!==4)return bad('4 options');
 if(new Set(x.o.map(s=>s.trim())).size!==4)bad('dup option');
 if(x.o.some(s=>!s||s.length<2))bad('empty option');
 if(!x.e||x.e.length<10)bad('explanation');
 const k=x.q.trim().toLowerCase();if(seen.has(k))bad('dup question');seen.set(k,i);
 if(/cả a và b|không có đáp án/i.test(x.o.join('|')))bad('banned option');
 if(x.o[0].length>=Math.max(...x.o.slice(1).map(s=>s.length)))longest++;
});
console.log('total',window.QB.length,'errors',err,'correct-is-longest',longest,(longest/window.QB.length*100).toFixed(0)+'%');
