// Answers are now stored by photo pair. Replaying them must give the same questions and count as asking in order.
const E=require('../../app/engine.js');let s=7;const r=()=>(s=(s*16807)%2147483647)/2147483647,g=()=>Math.sqrt(-2*Math.log(r()))*Math.cos(6.2832*r());let bad=0;
for(let t=0;t<400;t++){const cats=3+Math.floor(r()*9),C=Array.from({length:cats},()=>Array.from({length:12},g)),it=[],id=[];for(const f of 'ABCD')for(let c=0;c<cats;c++)if(r()<.5){const v=C[c].map(x=>x+g()*.75),l=Math.hypot(...v);it.push({emb:v.map(x=>x/l),feeder:f});id.push(c)}
 const W=E.logOdds(it),asked=new Set(),log=[];for(let n=0;n<10;n++){const q=E.next(W,asked);if(!q)break;const u=r(),a=u<.1?null:u<.2?id[q.i]!=id[q.j]:id[q.i]==id[q.j];E.answer(W,asked,q,a);log.push([q.i,q.j,a])}
 const V=E.logOdds(it),as2=new Set();for(const [i,j,v] of log){const G=E.cluster(V),A=G.find(x=>x.includes(i)),B=G.find(x=>x.includes(j));E.answer(V,as2,A===B?{i,j,A:[i],B:A.filter(k=>k!==i)}:{i,j,A,B},v)}
 const d=Math.max(0,...W.flatMap((w,i)=>w.map((x,j)=>Math.abs(x-V[i][j]))));if(d>1e-9)bad++}
console.log('replay mismatches',bad,'of 400');process.exit(bad?1:0);
