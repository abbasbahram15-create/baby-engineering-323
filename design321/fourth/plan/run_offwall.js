const fs=require('fs'); let src=fs.readFileSync(__dirname+'/net_offwall.js','utf8'); src=src.slice(0,src.indexOf("console.log('net:"));
src+=`
// ---- extra: a door that 3.2 left beyond the end of its wall after a Split (line 39's damage), on a plan with no nb walls
{ const st=house('3.2.1'); st.walls=st.walls.filter(w=>!w.nb); st.openings=st.openings.filter(o=>o.wall!=='p'&&o.wall!=='q');
  st.walls=wc.wcSplit(st.walls,'s',4);                       // 3.2: openings are passed on unchanged
  sync32(st);                                                // the lists as 3.2 saved them
  console.log('walls after split:',st.walls.map(w=>w.id+':'+JSON.stringify(w.a)+'>'+JSON.stringify(w.b)).join(' '));
  console.log('openings:',st.openings.map(o=>o.id+'@'+o.wall+' s='+o.s).join(' '));
  console.log('lists as 3.2 left them:',show(st));
  const len=w=>Math.hypot(w.b[0]-w.a[0],w.b[1]-w.a[1]);
  const off=s=>s.openings.filter(o=>{ const w=s.walls.find(x=>x.id===o.wall); return w&&(o.s<-1e-6||o.s>len(w)+1e-6); }).map(o=>o.id);
  const b=snap(st); const OFF=off(b), LEFT=leftOut(b);
  console.log('before the save: OFF THEIR WALL =',JSON.stringify(OFF),' LEFT OUT =',JSON.stringify(LEFT));
  // the save under 3.2.1: line 39's carry puts each off-wall opening on the wall of the same line that holds its point
  st.openings.forEach(o=>{ const w=st.walls.find(x=>x.id===o.wall), L=len(w); if(o.s<=L+1e-6) return; const u=[(w.b[0]-w.a[0])/L,(w.b[1]-w.a[1])/L], p=[w.a[0]+u[0]*o.s,w.a[1]+u[1]*o.s];
    const t=st.walls.find(x=>{ const l=len(x), v=[(x.b[0]-x.a[0])/l,(x.b[1]-x.a[1])/l], q=[p[0]-x.a[0],p[1]-x.a[1]], s=q[0]*v[0]+q[1]*v[1], d=Math.abs(q[0]*v[1]-q[1]*v[0]); return d<1e-6&&s>=0&&s<=l; });
    if(t){ const l=len(t), v=[(t.b[0]-t.a[0])/l,(t.b[1]-t.a[1])/l]; o.wall=t.id; o.s=(p[0]-t.a[0])*v[0]+(p[1]-t.a[1])*v[1]; } });
  sync321(st);
  const n=net(b,st), m=OFF.filter(id=>!off(st).includes(id)).length;
  console.log('after the save: lists',show(st),'  n =',n,' m =',m,' openings really returned to the bill =',new Set(LEFT.concat(OFF)).size);
}`;
fs.writeFileSync(__dirname+'/_tmp_run.js',src); require(__dirname+'/_tmp_run.js');
