// Two ways to read "the date's own numbers": the phone's local time, or UTC. Do the unit assertions of design line 1191 tell them apart?
const p=n=>String(n).padStart(2,'0');
const local={d:x=>x.getDate(),m:x=>x.getMonth()+1,y:x=>x.getFullYear(),h:x=>x.getHours(),mi:x=>x.getMinutes()};
const utc={d:x=>x.getUTCDate(),m:x=>x.getUTCMonth()+1,y:x=>x.getUTCFullYear(),h:x=>x.getUTCHours(),mi:x=>x.getUTCMinutes()};
const mk=g=>({full:x=>g.d(x)+'/'+g.m(x)+'/'+g.y(x),dm:x=>g.d(x)+'/'+g.m(x),my:x=>g.m(x)+'/'+String(g.y(x)).slice(2),t:x=>p(g.h(x))+':'+p(g.mi(x))});
const L=mk(local),U=mk(utc);
const t=new Date(2026,11,3,7,1), sat=new Date("2026-11-28T12:00:00"), jan=new Date(2027,0,3,7,1);
console.log('TZ='+process.env.TZ+' offset(min)='+t.getTimezoneOffset());
console.log(' listed unit cases  local:',L.full(t),L.dm(t),L.dm(t)+' '+L.t(t),L.dm(sat),L.my(t),L.my(jan),L.t(t));
console.log(' listed unit cases  UTC  :',U.full(t),U.dm(t),U.dm(t)+' '+U.t(t),U.dm(sat),U.my(t),U.my(jan),U.t(t));
const m1=new Date(2026,11,1); // features2.js:326 monthLbl builds new Date(y,m-1,1): local midnight of the 1st
console.log(' month label for December 2026 (features2.js:326)  local:',L.my(m1),' UTC:',U.my(m1));
const late=new Date(2026,11,4,1,30); // 01:30 at night, local
console.log(' an entry made at 01:30 on 4 Dec, local  local:',L.dm(late)+' '+L.t(late),' UTC:',U.dm(late)+' '+U.t(late));
console.log(' money on an Arabic-set phone today, toLocaleString("ar-IQ"):',(273152287).toLocaleString('ar-IQ'),'| ("ar"):',(273152287).toLocaleString('ar'));
