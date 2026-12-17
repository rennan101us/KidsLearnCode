import React from 'react';
import {AbsoluteFill, Audio, Composition, continueRender, delayRender, Img, interpolate, OffthreadVideo, registerRoot, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import captions from './captions.json';

const fontLoading = delayRender('Carregando Nunito');
new FontFace('Nunito', `url(${staticFile('Nunito.ttf')})`, {weight: '200 1000'}).load()
  .then(font => {document.fonts.add(font); continueRender(fontLoading);});

function Trailer() {
  const frame = useCurrentFrame();
  const {width, height, fps} = useVideoConfig();
  const timeMs = frame / fps * 1000;
  const portrait = height > width;
  const ending = interpolate(timeMs, [53900, 54500], [0, 1], {extrapolateLeft:'clamp',extrapolateRight:'clamp'});
  const cue = captions.find(item => timeMs >= item.startMs && timeMs < item.endMs);
  const website = timeMs >= 56080;
  return <AbsoluteFill style={{backgroundColor:'#000'}}>
    <OffthreadVideo src={staticFile(portrait ? 'Mudo-Vertical.mp4' : 'Mudo-Horizontal.mp4')} muted style={{width,height}}/>
    <AbsoluteFill style={{background:'rgba(5, 10, 20, .91)', opacity:ending}}/>
    <AbsoluteFill style={{opacity:ending, display:'flex', justifyContent:'center', alignItems:'center', paddingBottom:portrait?220:120}}>
      <Img src={staticFile('Logo_Final.svg')} style={{width:portrait?'86%':'55%',maxHeight:'54%',objectFit:'contain',filter:'drop-shadow(0 8px 34px rgba(0,0,0,.55))'}}/>
    </AbsoluteFill>
    {cue && <AbsoluteFill style={{pointerEvents:'none', justifyContent:'flex-end', alignItems:'center', paddingBottom:portrait?222:74}}>
      <div style={{fontFamily:'Nunito, sans-serif', fontWeight:800, fontSize:portrait?(website?56:52):(website?62:49), lineHeight:1.2, maxWidth:portrait?'85%':'90%', textAlign:'center', whiteSpace:'pre-line', color:'#fdfbf7', textShadow:'0 2px 6px rgba(0,0,0,.95), 0 0 2px rgba(0,0,0,.95), 0 3px 10px rgba(0,0,0,.85)'}}>
        {cue.text}
      </div>
    </AbsoluteFill>}
    <Audio src={staticFile('mix.wav')}/>
  </AbsoluteFill>;
}

registerRoot(() => <>
  <Composition id="Horizontal" component={Trailer} width={1920} height={1080} fps={30} durationInFrames={1800}/>
  <Composition id="Vertical" component={Trailer} width={1080} height={1920} fps={30} durationInFrames={1800}/>
</>);
