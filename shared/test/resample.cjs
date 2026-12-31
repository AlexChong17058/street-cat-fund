// Rebuilds sample/sample.json with the page's own models. Run after any change to vision.js or the model files.
const {chromium}=require(require('child_process').execSync('npm root -g').toString().trim()+'/playwright'),fs=require('fs');
const U=process.env.URL||'http://localhost:8787/',f=process.argv[2]||__dirname+'/../../app/sample/sample.json',l=JSON.parse(fs.readFileSync(f));
(async()=>{const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']}),p=await b.newPage();await p.goto(U);
const r=await p.evaluate(async l=>{await Vision.load();const o=[];for(const x of l){const im=await createImageBitmap(await(await fetch('sample/'+x.file)).blob()),t=performance.now(),v=await Vision.read(im);o.push({feeder:x.feeder,file:x.file,emb:v.emb,found:v.found,box:v.box,ms:Math.round(performance.now()-t)})}return o},l);
console.log('found',r.map(x=>x.found).join(),'ms per photo',r.map(x=>x.ms).join());const cos=r.map((x,i)=>x.emb.reduce((s,v,k)=>s+v*l[i].emb[k],0).toFixed(2));console.log('same as before',cos.join());
fs.writeFileSync(f,JSON.stringify(r.map(({ms,...x})=>x)));await b.close()})();
