// How many questions to ask (stop) and how to turn the result into a number and a range. Same rules for both photo sets.
const E=require('/root/reid/app/engine.js'),TW=require('./tw_splits.json'),O=require('./sets_new.json').outdoor;let s;const r=()=>(s=(s*48271)%2147483647)/2147483647,sh=a=>{a=[...a];for(let i=a.length-1;i;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const CAL0={...E.CAL},P=[2.5,3,4,5],Ls=[4,5,6,7,8],H=0;
function sim(items,T,kmax=15,seed=3){s=seed;const by={};for(const x of items)(by[x.cat]??=[]).push(x);const cats=Object.keys(by),o=[];for(let t=0;t<T;t++){const k=5+Math.floor(r()*(Math.min(kmax,cats.length)-4)),F=2+Math.floor(r()*3),see=.4+r()*.4,it=[];
 for(const c of sh(cats).slice(0,k)){let w=[];for(let f=0;f<F;f++)if(r()<see)w.push(f);if(!w.length)w=[Math.floor(r()*F)];sh(by[c]).slice(0,w.length).forEach((x,i)=>it.push({emb:x.emb,cat:c,feeder:w[i]}))}
 const W=E.logOdds(it),a=new Set();let q,n=0;while(n<10&&(q=E.next(W,a))){const y=it[q.i].cat===it[q.j].cat;E.answer(W,a,q,r()<.1?!y:y);n++}o.push({k,n,P:P.map(d=>E.cluster(W,d).length),L:Ls.map(d=>E.cluster(W,d).length),h:E.cluster(W,H).length})}return o}
const mean=(o,f)=>o.reduce((a,x)=>a+f(x),0)/o.length;
module.exports={sim,mean,P,Ls,E,TW,O,CAL0,sh,seed:x=>s=x};
if(require.main===module)for(const st of [4,6,8,12]){for(const [nm,run] of [['taiwan val',()=>TW.flatMap((t,i)=>{Object.assign(E.CAL,CAL0,{a:t.a,b:t.b,stop:st});return sim(t.val,50,15,i+3)})],['outdoor',()=>{Object.assign(E.CAL,CAL0,{stop:st});return sim(O,400,12)}]]){const o=run();
 console.log('stop',st,nm.padEnd(10),'asked',mean(o,x=>x.n).toFixed(1),'| point',P.map((p,i)=>`${p}: MAE ${mean(o,x=>Math.abs(x.P[i]-x.k)).toFixed(2)} w1 ${mean(o,x=>+(Math.abs(x.P[i]-x.k)<=1)).toFixed(2)} bias ${mean(o,x=>x.P[i]-x.k).toFixed(2)}`).join(' ; '),'| range',Ls.map((l,i)=>`${l}: ${mean(o,x=>+(x.L[i]<=x.k&&x.k<=x.h)).toFixed(2)} w${mean(o,x=>x.h-x.L[i]).toFixed(1)}`).join(' '))}}
