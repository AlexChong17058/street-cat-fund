// A person's answer always wins in the list: "same" ends in one group, "different" in two, whatever the model thought.
const E=require(__dirname+'/../../app/engine.js'),D=__dirname+'/../../app/sample/sample.json',it=JSON.parse(require('fs').readFileSync(D)),n=it.map(x=>x.file.slice(0,2));let bad=0;
const run=(name,f)=>{const W=E.logOdds(it),asked=new Set(),said=[];let q;while(said.length<7&&(q=E.next(W,asked))){const a=f(q);E.answer(W,asked,q,a);said.push([q.i,q.j,a])}
 const G=E.estimate(W,said.filter(s=>s[2]!==null)).groups,at=[];G.forEach((g,k)=>g.forEach(i=>at[i]=k));for(const [i,j,a] of said)if(a!==null&&(at[i]===at[j])!==a){bad++;console.log('FAIL',name,n[i],n[j],a)}console.log(name,said.length+' questions',G.length+' cats',said.map(([i,j])=>n[i]+'~'+n[j]).join(' '))};
run('all different',()=>false);run('not sure',()=>null);const T=Object.fromEntries(JSON.parse(require('fs').readFileSync(__dirname+'/sample-truth.json')).map(t=>[t.file,t.truth]));run('all same',()=>true);run('right answers',q=>T[it[q.i].file]===T[it[q.j].file]);
for(let k=0;k<7;k++){let c=0;run('only question '+(k+1)+' same',()=>c++===k)}
// The latest answer about a pair is the one that counts.
const W=E.logOdds(it);if(E.estimate(W,[[0,10,true],[0,10,false]]).groups.some(g=>g.includes(0)&&g.includes(10)))bad++,console.log('FAIL latest wins');
console.log(bad?bad+' FAILED':'all passed');process.exit(bad?1:0);
