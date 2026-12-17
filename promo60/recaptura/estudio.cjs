module.exports=async({p,e,wait,clip})=>{
await e(()=>game.characterCreator.open(game.player.customAvatarConfig));await wait(1600)
function cues(list){return async i=>{while(list.length&&i>=list[0][0]*30)await list.shift()[1]()}}
const click=(x,y)=>()=>p.mouse.click(x,y)
await clip('avatar',5,cues([[.55,click(815,437)],[1.55,click(705,444)],[2.3,click(245,533)],[3.1,click(91,533)],[3.6,click(197,582)]]),true)
await p.mouse.click(1225,36);await wait(400)
await e(()=>{let g=game,n=[...g.npcManager.entities.values()].find(n=>n.id==='npc_monkey_builder');g.player.x=n.x+68;g.player.y=n.y+42})
await wait(800)
await e(()=>game.openCodingChallengeModal('bambu_01_chair'));await wait(1200)
await p.mouse.click(806,660)
const encaixar=()=>e(()=>game.scratchEngine.snapNextBlockWithAnimation(()=>{}))
await clip('codigo',18,cues([[4.9,encaixar],[7.45,encaixar],[13.5,()=>p.click('#btn-run-lua',{timeout:1800})]]),true)
}
