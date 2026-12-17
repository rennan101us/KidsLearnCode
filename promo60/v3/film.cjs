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
const mode=process.argv[2]
await e(async()=>{
 const {playerLook,defaultAdventurerLook}=await import('/src/engine/animation/ArcosPlayer.js')
 const {DEFAULT_AVATAR_CONFIG}=await import('/src/engine/animation/AvatarConfig.js')
 window.g=game;window.d=g.dragonManager;window.h=g.player;window.l=g.luaPuzzleManager
 window.hero=name=>{let arcos=playerLook(name==='Misty'?{skin:1,hair:1,color:1,eyes:2,nose:0,cheek:0,mouth:0,glasses:0,top:1,bottom:0,shoe:0,hat:3,neckwear:0,bag:2,trousers:0,laces:1,waist:0,badge:0,wrists:0}:{...defaultAdventurerLook,hair:3,color:2,skin:3,eyes:1,hat:0,top:4,bag:1});h.setCustomAvatar({...DEFAULT_AVATAR_CONFIG,name,arcos});g.updateHeroHeaderBadge()}
 hero('Koda');Object.assign(g.dayNightSystem,{useSimulatedTime:true,simulatedHour:11,simulatedMinute:20})
})
await wait(600)
if(mode==='puzzle')await e(()=>{l.scanPuzzles(g.tileMap);d.adoptHatchedDragon('dragon_water_frost');d.mode='follow';h.x=15*64;h.y=82*64;l.lastFirmTile={tx:15,ty:82};l.enterPuzzle(l.puzzles[4])})
if(mode==='lava')await e(()=>{hero('Misty');l.scanPuzzles(g.tileMap);d.adoptHatchedDragon('dragon_land_magma');d.mode='follow';let q=l.puzzles.find(a=>a.type==='volcano');let [x,y]=q.boulderCoords[0];console.log(q);for(let [dx,dy,t] of [[1,0,'direita'],[-1,0,'esquerda'],[0,1,'baixo'],[0,-1,'cima']]){if(!l._isTileWalkableForDragon(x-dx,y-dy,{allowIce:true}))continue;h.x=(x-dx)*64;h.y=(y-dy)*64;window.move='mover_'+t;if(g.tileMap.getTile('ground',x+dx,y+dy)?.tileId?.includes('lava'))break}l.enterPuzzle(q)})
if(mode==='studio')await e(()=>{hero('Misty');g.characterCreator.open(h.customAvatarConfig)})
if(mode==='map')await e(()=>{d.adoptHatchedDragon('dragon_fly_zephyr');d.toggleMount(h,g.tileMap,g.assetLoader);d.ascendFlight(45)})
if(mode==='arena')await e(()=>{hero('Misty');d.adoptHatchedDragon('dragon_water_frost');Object.assign(d.getActiveDragon(),{level:12,hp:290,maxHp:290});d.toggleMount(h,g.tileMap,g.assetLoader)})
await wait(['lava','puzzle'].includes(mode)?4400:900)
await e(()=>{g.gameLoop=()=>{}})
await wait(150)
const now=Date.now()
await p.clock.install({time:new Date(now)})
await p.clock.pauseAt(new Date(now+300))
await e(()=>{g.lastTime=performance.now();g.lastRenderTimestamp=0;window.ani=new WeakMap;window.tick=0;window.step=()=>{
 g._gameLoopStep(g.lastTime+1000/30);tick+=1000/30
 for(const a of document.getAnimations()){if(!ani.has(a)){ani.set(a,tick);a.pause()}a.currentTime=tick-ani.get(a)}
}})
async function clip(id,secs,action,ui=false){
const proc=spawn('ffmpeg',['-y','-loglevel','error','-f','image2pipe','-framerate','30','-i','-','-c:v','libx264','-pix_fmt','yuv420p','-preset','veryfast','-crf','12','public/'+id+'.mp4'],{stdio:['pipe','inherit','inherit']})
for(let i=0;i<secs*30;i++){
 await action(i);await p.clock.runFor(i%3===2?34:33)
 const str=await p.evaluate(ui=>{step();return ui?'':g.canvas.toDataURL('image/jpeg',.98).split(',')[1]},ui)
 const img=ui?await p.screenshot({type:'jpeg',quality:97}):Buffer.from(str,'base64')
 if(i%15===0)fs.writeFileSync('/tmp/t3'+id+'-'+i+'.jpg',img)
 if(!proc.stdin.write(img))await new Promise(r=>proc.stdin.once('drain',r))
}
proc.stdin.end();await new Promise(r=>proc.on('close',r));console.log(id,await e(()=>[h.x,h.y,g.getLocalPlayerName(),l.statusMessage]))
}
const down=k=>p.keyboard.down(k),up=k=>p.keyboard.up(k)
if(mode==='map'){
await down('a')
await clip('koda',6,async i=>{if(i===78)await down('w');if(i===102)await up('w')})
await up('a');await e(()=>hero('Misty'));await down('s')
await clip('misty',6,async i=>{if(i===26)await down('d');if(i===61)await up('s')})
}else if(mode==='arena'){
await down('a');await clip('gelo',4,async i=>{if(i===54)await p.keyboard.press('1')});await up('a')
await e(()=>{let n=[...g.npcManager.entities.values()].find(n=>n.id==='char_wolf_hunter_m');h.setSpawn(n.x+100,n.y+80);g.camera.follow(h.x+32,h.y+32,1);g.battleArena.startNpcHeroBattle(n,h,d,g.camera)})
await clip('duelo',7,async i=>{
if(i>25&&i%4===0)await e(()=>{let o=g.battleArena.opponentDragon;if(!o)return;let x=o.x-h.x,y=o.y-h.y;let k=Math.abs(x)>Math.abs(y)?x>0?'d':'a':y>0?'s':'w';for(let z of 'wasd')if(h.keys[z]&&(k!==z||Math.hypot(x,y)<155))window.dispatchEvent(new KeyboardEvent('keyup',{key:z,code:'Key'+z.toUpperCase()}));if(Math.hypot(x,y)>155)window.dispatchEvent(new KeyboardEvent('keydown',{key:k,code:'Key'+k.toUpperCase()}))})
if([40,72,113,141,187,240].includes(i))console.log(i,await p.evaluate(s=>{let o=g.battleArena.opponentDragon;if(!o)return 'finish';let x=o.x-h.x,y=o.y-h.y;h.direction=Math.abs(x)>Math.abs(y)?x>0?'east':'west':y>0?'south':'north';let r=d.castSkill(s,h,g.tileMap,g.camera);return [r.success,r.reason,h.direction,o.hp,d.getActiveDragon()?.hp,Math.round(x),Math.round(y)]},({40:0,72:1,113:0,141:2,187:0,240:1})[i]))
})
}else if(mode==='lava'){
console.log(await e(()=>[l.activePuzzle?.id,l.dragonGridPos,l.ui.rootEl.innerText.slice(0,400),window.move]))
await clip('lava',4,async i=>{if(i===5||i===40)await p.evaluate(run=>[...l.ui.rootEl.querySelectorAll('button')].find(b=>b.textContent.includes(run?'Executar':window.move))?.click(),i===40)},true)
}else if(mode==='ilha'){
await e(()=>{d.adoptHatchedDragon('dragon_fly_zephyr');d.mode='follow';d.x=h.x+60;d.y=h.y;})
await down('a')
await clip('caminho',4,async i=>{if(i===59)await down('w');if(i===96)await up('w')})
await up('a')
await e(()=>{let n=[...g.npcManager.entities.values()].find(n=>n.id==='npc_monkey_builder');h.x=n.x;h.y=n.y+87;g.camera.follow(h.x+32,h.y+32,1);h.direction='north';g.interactWithNPC(n)})
await clip('conversa',3,async()=>{},true)
}else if(mode==='puzzle'){
console.log(await e(()=>[l.activePuzzle?.id,l.dragonGridPos,l.ui.rootEl.innerText.slice(0,100)]))
await clip('puzzle',9,async i=>{
if([12,39,68,108].includes(i))await p.evaluate(t=>[...l.ui.rootEl.querySelectorAll('button')].find(b=>b.textContent.includes(t))?.click(),({12:'mover_direita',39:'mover_baixo',68:'mover_direita',108:'Executar'})[i])
if(i%30===0)console.log(await e(()=>[l.ui.blocks.length,l.statusMessage,l.dragonGridPos]))
},true)
}else await require('./studio.cjs')({e,p,clip})
await b.close()
})().catch(e=>{console.error(e);process.exit(1)})
