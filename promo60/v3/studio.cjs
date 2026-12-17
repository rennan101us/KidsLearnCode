module.exports=async({e,p,clip})=>{
 if(process.argv[3]!=='skip')await clip('avatar',4,async i=>{if(i===22||i===55||i===86)await p.mouse.click(i===22?245:i===55?319:94,533)},true)
 await p.mouse.click(1225,36)
 await p.clock.runFor(600)
 await e(()=>{let n=[...g.npcManager.entities.values()].find(n=>n.id==='npc_monkey_builder');h.x=n.x+64;h.y=n.y+56;g.camera.follow(h.x+32,h.y+32,1);g.openCodingChallengeModal('bambu_01_chair')})
 await p.clock.runFor(850)
 await e(()=>[...document.querySelectorAll('button')].find(x=>x.innerText.trim()==='Pular Tutorial')?.click())
 await p.clock.runFor(400)
 await clip('blocos',11,async i=>{
 if([40,113].includes(i))await e(()=>g.scratchEngine.snapNextBlockWithAnimation(()=>{}))
 if(i===154||i===221)await e(()=>document.querySelector('#btn-toggle-lua-drawer').click())
 if(i===234)await e(()=>document.querySelector('#btn-run-lua').click())
 if(i%60===0)console.log(await e(()=>[g.scratchEngine.blocksInWorkspace.length,document.querySelector('#lua-code-editor').value.slice(0,120)]))
 },true)
}
