// Counting test with the shipped engine.js: 2-4 feeders, each knows 40-80% of the cats, a different-day photo each.
const E=require('/root/reid/app/engine.js'),S=require('/root/street/'+(process.argv[2]||'sets.json'));
for(const set of ['outdoor','all'])for(const [mx] of [[12]])for(const wrong of [0,.1]){let s=11;const r=()=>(s=(s*48271)%2147483647)/2147483647,sh=a=>{a=[...a];for(let i=a.length-1;i;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
 const by={};for(const x of S[set])(by[x.cat]??=[]).push(x);const cats=Object.keys(by),res=[];
 for(let t=0;t<400;t++){const k=5+Math.floor(r()*(mx-4)),F=2+Math.floor(r()*3),see=.4+r()*.4,it=[];
  for(const c of sh(cats).slice(0,k)){let w=[];for(let f=0;f<F;f++)if(r()<see)w.push(f);if(!w.length)w=[Math.floor(r()*F)];sh(by[c]).slice(0,w.length).forEach((x,i)=>it.push({emb:x.emb,cat:c,feeder:w[i]}))}
  const W=E.logOdds(it),a=new Set();let q,n=0;const zero=E.estimate(W);while(n<10&&(q=E.next(W,a))){const y=it[q.i].cat===it[q.j].cat;E.answer(W,a,q,r()<wrong?!y:y);n++}const e=E.estimate(W);res.push({k,n:it.length,c:e.count,z:zero.count,lo:e.low,hi:e.high,q:n})}
 const m=f=>res.reduce((x,y)=>x+f(y),0)/res.length,ratio=m(x=>x.k/x.n);
 console.log(set,'cats',cats.length,'wrong',wrong,'| MAE',m(x=>Math.abs(x.c-x.k)).toFixed(2),'within1',m(x=>+(Math.abs(x.c-x.k)<=1)).toFixed(2),'range covers',m(x=>+(x.lo<=x.k&&x.k<=x.hi)).toFixed(2),'bias',m(x=>x.c-x.k).toFixed(2),'| no questions MAE',m(x=>Math.abs(x.z-x.k)).toFixed(2),'| ratio MAE',m(x=>Math.abs(Math.round(x.n*ratio)-x.k)).toFixed(2),'| sum MAE',m(x=>x.n-x.k).toFixed(2),'photos',m(x=>x.n).toFixed(1),'asked',m(x=>x.q).toFixed(1))}
