// Which single browser call would give today's text for each of the 15 direct calls? (English, Arabic, Turkish: "exactly as today")
const t=new Date(2026,11,3,7,1,0), sat=new Date("2026-11-28T12:00:00");
const sites=[
 ["app.js:78 fmtDate","toLocaleDateString",{year:"numeric",month:"short",day:"numeric"},t],
 ["features.js:526 / features4.js:204 / features5.js:214 (no options)","toLocaleDateString",undefined,t],
 ["features13.js:60 / features2.js:42b (time)","toLocaleTimeString",{hour:"2-digit",minute:"2-digit"},t],
 ["features2.js:42a / :450 / features9.js:116a (day+month)","toLocaleDateString",{month:"short",day:"numeric"},t],
 ["features2.js:309 / :326 / features3.js:419 (month+2-digit year)","toLocaleDateString",{month:"short",year:"2-digit"},t],
 ["features8.js:152 (date+time)","toLocaleString",{month:"short",day:"numeric",hour:"2-digit",minute:"2-digit"},t],
 ["features9.js:114 (weekday+day)","toLocaleDateString",{weekday:"short",day:"numeric"},sat],
 ["features9.js:116b (day+month+year)","toLocaleDateString",{day:"numeric",month:"short",year:"numeric"},t],
];
for(const loc of ["en-US","ar-IQ-u-nu-latn","tr-TR"]){
  console.log("\n== "+loc+" ==");
  for(const [name,m,o,d] of sites){
    const today=d[m](loc,o), viaS=d.toLocaleString(loc,o), viaD=d.toLocaleDateString(loc,o);
    console.log(name+"\n   today("+m+")="+JSON.stringify(today)+" | toLocaleString "+(viaS===today?"SAME":"DIFFERENT "+JSON.stringify(viaS))+" | toLocaleDateString "+(viaD===today?"SAME":"DIFFERENT "+JSON.stringify(viaD)));
  }
}
