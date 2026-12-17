import React from 'react'
import {registerRoot,Composition,AbsoluteFill,Sequence,Img,staticFile,Audio,useVideoConfig,useCurrentFrame,OffthreadVideo} from 'remotion'
import shots from './timeline.json'
function Shot({shot}){
const [a,b,id,start,x,desktop,mobile]=shot
const {width,height,fps}=useVideoConfig(), portrait=height>width
const t=useCurrentFrame()/((b-a)*fps)
if(desktop!==undefined){
const size=portrait?920:2440
const zoom=!portrait&&id==='limite'?1.78:1
const scale=width/size*zoom
const left=zoom>1?-width*.755:0
const y=portrait?mobile:desktop
return <Img src={staticFile(portrait?'painel460.png':'painel1220.png')} style={{position:'absolute',width:size*scale,left,top:-scale*(y+t*(portrait?86:48))}}/>
}
const sec=t*(b-a)
const video=(style,which='main')=><OffthreadVideo key={which} muted src={staticFile(id+'.mp4')} trimBefore={Math.round(start*fps)} style={{position:'absolute',...style}}/>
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
function Film(){return <AbsoluteFill>{shots.map(s=><Sequence key={s[0]} name={s[2]} from={Math.round(s[0]*30)} durationInFrames={Math.round((s[1]-s[0])*30)}><Shot shot={s}/></Sequence>)}<Audio src={staticFile('mix.wav')}/></AbsoluteFill>}
registerRoot(()=> <>{[false,true].map(p=><Composition key={String(p)} id={p?'Vertical':'Horizontal'} component={Film} width={p?1080:1920} height={p?1920:1080} fps={30} durationInFrames={1800}/>)}</>)
