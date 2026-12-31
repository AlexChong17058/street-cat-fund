// Pick the shown range on half of the cats, check it on the other half. 40 random splits of the outdoor cats.
const E=require('/root/reid/app/engine.js'),S=require('/root/street/sets_new.json');let s=5;const r=()=>(s=(s*48271)%2147483647)/2147483647,sh=a=>{a=[...a];for(let i=a.length-1;i;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const Ls=[2.5,4,5,6,7,8,10],Hs=[0,-1,-2,-3,-4];
function sim(by,cats,T){const o=[];for(let t=0;t<T;t++){const k=4+Math.floor(r()*(cats.length-3)),F=2+Math.floor(r()*3),see=.4+r()*.4,it=[];for(const c of sh(cats).slice(0,k)){let w=[];for(let f=0;f<F;f++)if(r()<see)w.push(f);if(!w.length)w=[Math.floor(r()*F)];sh(by[c]).slice(0,w.length).forEach((x,i)=>it.push({emb:x.emb,cat:c,feeder:w[i]}))}
 const W=E.logOdds(it),a=new Set();let q,n=0;while(n<10&&(q=E.next(W,a))){const y=it[q.i].cat===it[q.j].cat;E.answer(W,a,q,r()<.1?!y:y);n++}o.push({k,L:Ls.map(d=>E.cluster(W,d).length),H:Hs.map(d=>E.cluster(W,d).length),P:E.cluster(W,2.5).length})}return o}
const M=(o,l,h)=>[o.reduce((a,x)=>a+(Math.min(x.L[l],x.P)<=x.k&&x.k<=Math.max(x.H[h],x.P)),0)/o.length,o.reduce((a,x)=>a+x.H[h]-x.L[l],0)/o.length];
for(const set of ['outdoor','all']){const by={};for(const x of S[set])(by[x.cat]??=[]).push(x);const cats=Object.keys(by),picks={};let cov=[0,0],wid=[0,0],N=0;
 for(let g=0;g<40;g++){const u=sh(cats),h=u.length>>1,A=sim(by,u.slice(0,h),100),B=sim(by,u.slice(h),100);let best=null;
  Ls.forEach((_,l)=>Hs.forEach((_,h2)=>{const [c,w]=M(A,l,h2);if(c>=.9&&(!best||w<best.w))best={w,l,h:h2}}));best??={l:Ls.length-1,h:Hs.length-1};
  const [c,w]=M(B,best.l,best.h),[c0,w0]=M(B,1,0);cov[0]+=c0;wid[0]+=w0;cov[1]+=c;wid[1]+=w;N++;const k=Ls[best.l]+'/'+Hs[best.h];picks[k]=(picks[k]||0)+1}
 console.log(set,'held-out cats: now 4/0 covers',(cov[0]/N).toFixed(2),'width',(wid[0]/N).toFixed(1),'| rule covers',(cov[1]/N).toFixed(2),'width',(wid[1]/N).toFixed(1),JSON.stringify(picks));
 const o=sim(by,cats.slice(),400);for(const l of [1,3,5,6])console.log('   low',Ls[l],Hs.map((h,i)=>h+':'+M(o,l,i).map(v=>v.toFixed(2)).join(' w')).join('  '))}
