const {chromium}=require('playwright'),{spawn}=require('child_process'),fs=require('fs')
;(async()=>{
const b=await chromium.launch({args:['--enable-unsafe-swiftshader']}),p=await b.newPage({viewport:{width:1280,height:720},ignoreHTTPSErrors:true}),e=f=>p.evaluate(f),wait=n=>p.waitForTimeout(n)
p.on('pageerror',err=>console.error(err.message))
await p.route('**/assets/videos/**',r=>r.abort())
await p.goto('http://127.0.0.1:8837/play',{waitUntil:'domcontentloaded'})
await p.waitForFunction(()=>window.game?.npcManager?.entities?.size>1)
await p.waitForFunction(()=>game.lastTime>0&&document.getElementById("loading-screen").style.display==="none"&&document.querySelector('#auth-modal').offsetWidth>0,null,{timeout:60000});await wait(4200)
await e(async()=>{await game.loadGameFromStorage();document.querySelector('#auth-modal').style.display='none'})
await wait(1500);await e(()=>{document.querySelector('#auth-modal').style.display='none'});console.log('ready');await p.screenshot({path:'/tmp/ready'+process.argv[2]+'.jpg'})
async function clip(id,secs,action,live=false){
const proc=spawn('ffmpeg',['-y','-loglevel','error','-f','image2pipe','-framerate','30','-i','-','-c:v','libx264','-pix_fmt','yuv420p','-preset','veryfast','-crf','13','public/'+id+'.mp4'],{stdio:['pipe','inherit','inherit']})
let start=Date.now(),last=0
for(let i=0;i<secs*30;){
 await action(i,last)
 if(!live)await e(()=>game._gameLoopStep(game.lastTime+1000/30))
 let img=live?await p.screenshot({type:'jpeg',quality:96}):Buffer.from(await e(()=>game.canvas.toDataURL('image/jpeg',.97).split(',')[1]),'base64')
 let stop=live?Math.min(secs*30,Math.max(i+1,Math.round((Date.now()-start)*.03))):i+1
 for(;i<stop;i++){
 if(i%30===15)fs.writeFileSync('/tmp/r'+id+Math.floor(i/30)+'.jpg',img)
 if(!proc.stdin.write(img))await new Promise(r=>proc.stdin.once('drain',r))
 }
 last=stop
}
proc.stdin.end();await new Promise(r=>proc.on('close',r));console.log(id,await e(()=>[game.player.x,game.player.y]))
}
const down=k=>p.keyboard.down(k),up=k=>p.keyboard.up(k)
await e(()=>{let g=game,n=[...g.npcManager.entities.values()].find(n=>n.id==='npc_monkey_builder');g.player.x=n.x;g.player.y=n.y+85;g.player.direction='up'})
await wait(800)
let spoke=false
await clip('conversa',5,async i=>{if(!spoke&&i>16){spoke=true;await e(()=>game.interactWithNPC([...game.npcManager.entities.values()].find(n=>n.id==='npc_monkey_builder')))}},true)
await b.close()
})().catch(e=>{console.error(e);process.exit(1)})
