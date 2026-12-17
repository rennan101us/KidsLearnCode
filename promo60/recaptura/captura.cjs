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
if(process.argv[2]==='map'){
await e(()=>{let d=game.dragonManager;d.adoptHatchedDragon('dragon_fly_zephyr');d.toggleMount(game.player,game.tileMap,game.assetLoader);d.ascendFlight(60)})
await wait(1000);await e(()=>{game.gameLoop=()=>{}})
await down('a')
await clip('voo',5,async i=>{if(i===63)await down('w');if(i===91)await up('w')})
await up('a')
await down('s')
await clip('volta',5,async i=>{if(i===32)await down('d');if(i===93)await up('s')})
await up('d')
await e(()=>{let g=game,d=g.dragonManager;d.descendFlight(120,g.player,g.tileMap);g.player.x=1792;g.player.y=0;for(let i=0;i<60;i++)g._gameLoopStep(g.lastTime+33.33);if(d.isMounted())d.toggleMount(g.player,g.tileMap,g.assetLoader)})
await down('a');await clip('trilha',4,async i=>{if(i===55)await down('w');if(i===95)await up('w')});await up('a')
await e(()=>{let g=game,n=[...g.npcManager.entities.values()].find(n=>n.id==='npc_monkey_builder');g.player.x=n.x;g.player.y=n.y+80;g.player.direction='up';for(let i=0;i<25;i++)g._gameLoopStep(g.lastTime+33.33)})
await clip('bambu',4,async i=>{if(i===22)await p.keyboard.press('e')})
await p.keyboard.press('Escape')
}else if(process.argv[2]==='gelo'){
await e(()=>{let g=game,d=g.dragonManager;d.adoptHatchedDragon('dragon_water_frost');d.toggleMount(g.player,g.tileMap,g.assetLoader)})
await wait(700);await e(()=>{game.gameLoop=()=>{}})
await down('a');await clip('gelo',5,async i=>{if(i===36){await up('a');await down('d')}if(i===67)await p.keyboard.press('1');if(i===108)await up('d')})
await e(()=>{let g=game,n=[...g.npcManager.entities.values()].find(n=>n.id==='char_wolf_hunter_m');g.player.x=n.x+75;g.player.y=n.y;for(let i=0;i<24;i++)g._gameLoopStep(g.lastTime+33.33);g.battleArena.startNpcHeroBattle(n,g.player,g.dragonManager,g.camera)})
await clip('duelo',6,async i=>{if(i===45)await down('d');if(i===80){await up('d');await p.keyboard.press('1')}if(i===105)await down('w')})
}else{
await require('./estudio.cjs')({p,e,wait,clip})
}
await b.close()
})().catch(e=>{console.error(e);process.exit(1)})
