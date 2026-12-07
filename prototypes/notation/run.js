const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:920,height:280}});
p.on('pageerror',e=>console.log('ERR',e.message));await p.goto('file://'+process.cwd()+'/vf.html');await p.waitForTimeout(1500);
console.log(JSON.stringify(await p.evaluate(()=>window.RESULT)).slice(0,900));await p.screenshot({path:'vf.png'});await b.close();})();
