const {chromium}=require('playwright'),rl=require('readline').createInterface({input:process.stdin});
(async()=>{const b=await chromium.launch({args:['--enable-unsafe-swiftshader']}),p=await b.newPage({viewport:{width:1280,height:720},ignoreHTTPSErrors:true}),e=f=>p.evaluate(f),shot=()=>p.screenshot({path:'/tmp/jogo.jpg',quality:88}),wait=n=>p.waitForTimeout(n)
p.on('pageerror',e=>console.log(e.message.slice(0,100)));p.on('requestfailed',r=>{if(r.resourceType()==='script')console.log(r.url().slice(0,90))})
await p.goto('http://127.0.0.1:8837/play',{waitUntil:'domcontentloaded'});for await(let line of rl){try{console.log(await eval('(async()=>{'+line+'})()'))}catch(e){console.log(e.message)}}
})()
