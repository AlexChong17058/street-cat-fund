// Second check: first-time path, dark mode, phone width, photo zoom, language switch mid-question.
const {chromium}=require(require('child_process').execSync('npm root -g').toString().trim()+'/playwright');
(async()=>{const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});
const c=await b.newContext({viewport:{width:360,height:760},colorScheme:'dark'});const p=await c.newPage();
p.on('response',r=>r.status()>=400&&console.log(r.status(),r.url()));p.on('pageerror',e=>console.log('ERR',e.message));
const O='/root/reid/',ov=async n=>console.log(n,'overflow',await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth));
await p.goto('http://localhost:8123/');await p.waitForTimeout(1200);await p.screenshot({path:O+'d0.png'});await ov('home');
await p.click('#own');console.log(await p.textContent('#bubble'));await p.screenshot({path:O+'d1.png'});await ov('empty');
await p.click('#sample');await p.waitForFunction(()=>document.querySelector('#find')&&!document.querySelector('#find').disabled&&!document.body.classList.contains('busy'),null,{timeout:60000});
await p.click('#find');await p.waitForSelector('#yes');await p.screenshot({path:O+'d2.png'});await ov('match');
await p.click('.pair button');console.log('zoom open',await p.evaluate(()=>zoom.open));await p.click('#unzoom');console.log('zoom closed',await p.evaluate(()=>!zoom.open));
await p.click('#yes');console.log(await p.textContent('#bubble'));await p.click('#bar .lang');console.log(await p.textContent('#bubble'));
for(let i=0;i<10&&await p.$('#no');i++)await p.click('#no');await p.click('#nav button:nth-child(4)');await p.screenshot({path:O+'d3.png'});await ov('budget');
await p.click('#nav button:nth-child(5)');await p.click('#pledge');await p.screenshot({path:O+'d4.png'});await ov('fund');await b.close()})()
