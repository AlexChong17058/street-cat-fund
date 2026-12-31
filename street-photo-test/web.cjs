// The page's own vision.js on photos where the first look fails: does it agree with the Python test?
const {chromium}=require(require('child_process').execSync('npm root -g').toString().trim()+'/playwright'),fs=require('fs');
(async()=>{const ids=JSON.parse(process.argv[2]),b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']}),p=await b.newPage();await p.goto('http://localhost:8123/');await p.evaluate(()=>Vision.load(()=>{}));const out={};
for(const i of ids){const u='data:image/jpeg;base64,'+fs.readFileSync(`/root/street/p/${String(i).padStart(3,'0')}.jpg`).toString('base64');out[i]=await p.evaluate(async u=>{const im=await createImageBitmap(await (await fetch(u)).blob()),t=performance.now(),r=await Vision.read(im);return {...r,ms:Math.round(performance.now()-t)}},u)}
fs.writeFileSync('/root/street/web.json',JSON.stringify(out));await b.close()})()
