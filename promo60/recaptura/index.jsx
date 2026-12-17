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
const w=height*1280/(['avatar','codigo','conversa'].includes(id)?720:696)
const focus = !portrait ? .5 :
 id==='voo' ? .47-.13*Math.min(1,t*10)+.14*Math.max(0,Math.min(1,(t-.42)*10,(.69-t)*10)) :
 id==='volta' ? .49+.17*Math.min(1,t*4) :
 id==='desafio' ? .46+.14*Math.min(1,t*2) :
 id==='gelo' ? .46+.11*Math.min(1,t*2.6) :
 a===29.5 ? .16+.30*Math.min(1,t*3)-.11*Math.max(0,1-Math.abs(t-.72)*5) : x
return <OffthreadVideo muted src={staticFile(id+'.mp4')} trimBefore={Math.round(start*fps)} style={{position:'absolute',height,width:w,left:Math.max(width-w,Math.min(0,width/2-w*focus))}}/>
}
function Film(){return <AbsoluteFill>{shots.map(s=><Sequence key={s[0]} name={s[2]} from={Math.round(s[0]*30)} durationInFrames={Math.round((s[1]-s[0])*30)}><Shot shot={s}/></Sequence>)}<Audio src={staticFile('mix.wav')}/></AbsoluteFill>}
registerRoot(()=> <>{[false,true].map(p=><Composition key={String(p)} id={p?'Vertical':'Horizontal'} component={Film} width={p?1080:1920} height={p?1920:1080} fps={30} durationInFrames={1800}/>)}</>)
