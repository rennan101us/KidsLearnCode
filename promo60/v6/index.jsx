import React, {useLayoutEffect, useRef} from 'react'
import {registerRoot,Composition,AbsoluteFill,Sequence,Img,staticFile,Audio,useVideoConfig,useCurrentFrame,OffthreadVideo,delayRender,continueRender,interpolate} from 'remotion'
import timeline from './timeline.json'
const {shots,captions,frames,logoFrame,siteFrame}=timeline
const loading=delayRender('Carregando fontes e logo');
let logoMarkup='';
Promise.all([new FontFace('Nunito', `url(${staticFile('Nunito.ttf')})`,{weight:'200 1000'}).load(),fetch(staticFile('Logo-Animada.svg')).then(r=>r.text())]).then(([font,svg])=>{document.fonts.add(font);logoMarkup=svg;continueRender(loading)})
function Shot({shot}){
const {id,sourceStart:start,rate,focus:x,frames:shotFrames,panel}=shot
const [desktop,mobile]=panel||[]
const {width,height,fps}=useVideoConfig(), portrait=height>width
const frame=useCurrentFrame(); const t=frame/shotFrames
if(desktop!==undefined){
const size=portrait?920:2440
const zoom=!portrait&&id==='limite'?1.78:1
const scale=width/size*zoom
const left=zoom>1?-width*.755:0
const y=portrait?mobile:desktop
return <Img src={staticFile(portrait?'painel460.png':'painel1220.png')} style={{position:'absolute',width:size*scale,left,top:-scale*(y+t*(portrait?86:48))}}/>
}
const sec=start+frame/fps*rate
const video=(style,which='main')=><OffthreadVideo key={which} muted src={staticFile(id+'.mp4')} trimBefore={Math.round(start*fps)} playbackRate={rate} style={{position:'absolute',...style}}/>
const smooth=(lo,hi)=>{const z=Math.min(1,Math.max(0,(sec-lo)/(hi-lo)));return z*z*(3-2*z)}
const sourceH=['avatar','blocos','conversa','lava','puzzle'].includes(id)?720:696
if(portrait&&['lava','puzzle'].includes(id)){
 const top=832
 const crop=(key,y,h,cx,cy,sw)=>{
 const k=width/sw
 return <AbsoluteFill key={key} style={{top:y,height:h,overflow:'hidden'}}>{video({width:1280*k,height:720*k,left:width/2-cx*k,top:h/2-cy*k},key)}</AbsoluteFill>
 }
 return <>{crop('map',0,top,429,340,855)}{crop('lua',top,height-top,1068,501,424)}</>
}
let zoom=1, focus=x, cy=.5
if(id==='koda')focus=.46-.12*smooth(0,.56)+.145*(smooth(2.58,2.94)-smooth(3.36,3.83))
if(id==='final')focus=.644-.133*(smooth(.85,1.16)-smooth(1.89,2.3))-.145*smooth(3.65,4.13)
if(id==='duelo'){
 focus=.47-.07*smooth(2.4,4.4)+.04*smooth(5,6)
 zoom=portrait?1.05:1.52+.15*smooth(0,5.8)
 cy=.48
}
if(id==='blocos'){
 const lua=smooth(5.08,5.76)-smooth(7.06,7.82)
 const active=1-smooth(7.7,8.27)
 focus=portrait?.5+active*(-.34+.31*smooth(1.25,1.84)-.31*(smooth(3.01,3.61)-smooth(3.72,4.31))+.361*lua):.5+active*(-.115+.185*lua)
 zoom=portrait?1:1+.32*active
 cy=.5-.16*active
}
if(!portrait&&id!=='blocos'&&id!=='duelo')focus=.5
const w=height*1280/sourceH*zoom,h=height*zoom
return video({height:h,width:w,left:Math.max(width-w,Math.min(0,width/2-w*focus)),top:Math.max(height-h,Math.min(0,height/2-h*cy))})
}
function AnimatedLogo({time,portrait}){
  const ref=useRef(null)
  useLayoutEffect(()=>{
    const animations=ref.current?.getAnimations({subtree:true})||[]
    for(const animation of animations){animation.pause();animation.currentTime=time}
  },[time])
  return <div ref={ref} style={{width:'100%',display:'block',filter:'drop-shadow(0 8px 34px rgba(0,0,0,.55))'}} dangerouslySetInnerHTML={{__html:logoMarkup}}/>
}

function Film(){
 const frame=useCurrentFrame(), {width,height,fps}=useVideoConfig(), portrait=height>width
 const ms=frame/fps*1000
 const cue=captions.find(item=>ms>=item.startMs&&ms<item.endMs)
 const opacity=interpolate(frame,[logoFrame-3,logoFrame+12],[0,1],{extrapolateLeft:'clamp',extrapolateRight:'clamp'})
 const closing=frame>=logoFrame-3
 const activeShot=shots.find(s=>frame>=s.fromFrame&&frame<s.fromFrame+s.frames)
 const puzzlePortrait=portrait&&['lava','puzzle'].includes(activeShot?.id)
 return <AbsoluteFill style={{background:'#000'}}>
  {shots.map(shot=><Sequence key={shot.fromFrame} name={shot.id} from={shot.fromFrame} durationInFrames={shot.frames}><Shot shot={shot}/></Sequence>)}
  {closing&&<><AbsoluteFill style={{opacity,background:'rgba(5,10,20,.93)'}}/>
   <div className="takuna-logo-container" style={{position:'absolute',opacity,left:'50%',top:portrait?'39%':'45%',transform:'translate(-50%,-50%)',width:portrait?'86%':'51%'}}>
    <style>{'.takuna-logo-container svg {width:100%;height:auto;display:block;}'}</style>
    <AnimatedLogo time={Math.max(0,(frame-logoFrame)/fps*1000)} portrait={portrait}/>
   </div></>}
  {cue&&<AbsoluteFill style={{display:'flex',alignItems:'center',justifyContent:'flex-end',paddingBottom:puzzlePortrait?1110:portrait?216:67,pointerEvents:'none'}}>
   <div style={{fontFamily:'Nunito',fontWeight:800,fontSize:portrait?(frame>=siteFrame?62:52):(frame>=siteFrame?64:49),lineHeight:1.2,maxWidth:portrait?'88%':'90%',textAlign:'center',whiteSpace:'pre-line',color:'#fdfbf7',textShadow:'0 2px 6px rgba(0,0,0,.95), 0 0 3px rgba(0,0,0,.95), 0 3px 10px rgba(0,0,0,.85)'}}>{cue.text}</div>
  </AbsoluteFill>}
  <Audio src={staticFile('mix.wav')}/>
 </AbsoluteFill>
}
registerRoot(()=> <>{[false,true].map(p=><Composition key={String(p)} id={p?'Vertical':'Horizontal'} component={Film} width={p?1080:1920} height={p?1920:1080} fps={30} durationInFrames={frames}/>)}</>)
