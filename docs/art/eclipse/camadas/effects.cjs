const {Path2D,createCanvas}=require('@napi-rs/canvas')
const {sin,cos,PI}=Math
const smooth=x=>x<0?0:x>1?1:x*x*(3-2*x)
// Redraw the sclera and iris inside one moving eyelid so the skin
// never bleeds through the whites during a blink.
function brutusEyes(c,n){
 const open=smooth(Math.min(Math.abs(n-37),Math.abs(n-186))/4)
 for(const [x,y,rx,ry,angle] of [[418.6,499.1,8.6,6.1,-.2],[443.5,489.8,5.4,4.6,.63]]){
 c.save()
 c.translate(x,y);c.rotate(angle)
 c.fillStyle='#ae5c39'
 c.beginPath();c.ellipse(0,0,rx+.6,ry+.6,0,0,2*PI);c.fill()
 c.scale(rx,ry)
 const arc=new Path2D('M-1 0 C-.89 -1.38 .88 -1.38 1 0 C.92 1.24 -.77 1.26 -1 0')
 if(open>0){
 c.save();c.scale(1,open);c.clip(arc)
 const white=c.createLinearGradient(0,-1,0,1)
 white.addColorStop(0,'#d8c4c4');white.addColorStop(.38,'#fffdf1');white.addColorStop(1,'#ffefdc')
 c.fillStyle=white;c.fillRect(-1,-1.2,2,2.4)
 for(const [a,b,r,h,color] of [[.32,.02,.49,.76,'#74371c'],[.37,.03,.38,.63,'#2c1410'],[.55,-.28,.12,.17,'#fffef6']]){
 c.fillStyle=color;c.beginPath();c.ellipse(a,b,r,h,0,0,2*PI);c.fill()
 }
 c.restore()
 }
 c.beginPath();c.moveTo(-1,0);c.bezierCurveTo(-.89,.3-1.68*open,.88,.3-1.68*open,1,0)
 c.lineWidth=.22;c.strokeStyle='#4a201b';c.stroke()
 c.restore()
 }
}
function surprise(deck,c,art){
 const marks=['M1224 315 L1230 280 1244 281 1232 315Z','M1238 321 L1257 286 1271 295 1244 322Z','M1248 329 L1268 313 1276 326 1249 332Z']
 const sprites=marks.map(path=>{
 const s=createCanvas(60,60),g=s.getContext('2d')
 g.drawImage(art,-1220,-276)
 const m=g.getImageData(0,0,60,60),d=m.data
 const p=new Path2D(path)
 for(let i=0;i<3600;i++){
 const x=i%60+1220,y=Math.floor(i/60)+276
 if(!g.isPointInPath(p,x+.5,y+.5)||d[4*i]<108||d[4*i+1]<95)d[4*i+3]=0
 }
 g.putImageData(m,0,0);return s
 })
 // Replace the original rays with a smooth interpolation of the adjacent sky.
 const region=deck.getImageData(1218,278,62,55),d=region.data
 for(let j=0;j<55;j++)for(let i=0;i<62;i++){
 const x=1218+i,y=278+j
 if(x<1223||x>1277||y>316&&x<1237||y>322&&x<1247)continue
 for(let k=0;k<3;k++)d[(j*62+i)*4+k]=d[(j*62+61)*4+k]*.65+d[i*4+k]*.35
 }
 deck.putImageData(region,1218,278)
 return n=>sprites.forEach((sprite,i)=>{
 const f=n%120-12-6*i
 if(f<0)return
 c.save();c.globalAlpha=smooth((f+1)/4)*smooth((89-n%120)/10)
 c.drawImage(sprite,1220,276-4*sin(PI*Math.min(f/10,1)));c.restore()
 })
}
// Each lid follows a local eye outline, leaving the original eye intact at rest.
function lids(c,n,eyes,beats){
 const dist=Math.min(...beats.map(b=>Math.abs(b-n)))
 if(dist>3)return
 const f=smooth(1-dist/4)
 for(const [x,y,w,h,angle,skin,ink] of eyes){
 c.save();c.translate(x,y);c.rotate(angle);c.scale(w,h)
 c.beginPath();c.ellipse(0,0,1,1,0,0,2*PI);c.clip()
 const g=c.createLinearGradient(0,-1,0,1)
 g.addColorStop(0,skin);g.addColorStop(.6,skin);g.addColorStop(1,ink)
 c.fillStyle=g;c.fillRect(-1,-1,2,2*f)
 c.strokeStyle=ink;c.lineWidth=.17;c.beginPath();c.moveTo(-1,-1+1.06*f)
 c.quadraticCurveTo(0,-1+1.41*f,1,-1+1.06*f);c.stroke();c.restore()
 }
}
// Independent background plane. Each position samples the original once,
// so the curved tips have no stationary duplicate or frame history.
function oceanPlane(plate){
 const g=plate.getContext('2d'),W=684,H=941
 const input=g.getImageData(0,0,W,H),source=input.data
 const output=g.getImageData(0,0,W,H),pixels=output.data
 const areas=[
 [54,93,95,79,15,4],[60,319,66,53,10,2],
 [190,461,141,121,22,7],[594,390,93,63,18,6],
 [150,755,175,132,21,4],[293,900,193,92,26,3],
 [258,345,65,46,5,2],[341,387,70,80,8,2],[410,359,56,54,6,2],
 [445,315,64,37,6,1],[157,596,113,61,6,8]]
 // Dorsal spines from the nape toward the forehead. Limit movement to
 // their ends and keep the exposed arc of the eclipse stationary.
 const firstSpine=areas.length
 areas.push([36,229,48,31,5,6],[80,165,62,41,7,9],
 [137,118,40,36,6,7],[193,88,46,45,7,5],[262,92,52,52,8,5],
 [346,141,32,31,5,4],[393,205,22,28,3,3])
 const fields=areas.map(([cx,cy,r,h,ax,ay],k)=>{
 const points=[]
 for(let j=Math.max(0,cy-h);j<Math.min(H,cy+h);j++)for(let i=Math.max(0,cx-r);i<Math.min(W,cx+r);i++){
 let f=smooth(1.42*(1-((i-cx)/r)**2-((j-cy)/h)**2))*smooth(i/34)*smooth((H-j)/24)*smooth((W-i)/27)
 if(k>=firstSpine)f*=smooth((Math.abs(Math.hypot(i-302,j-113)-97)-1)/19)
 if(f>0)points.push(j*W+i,f)
 }
 return {points:new Float32Array(points),ax,ay,k}
 })
 const dx=new Float32Array(W*H),dy=new Float32Array(W*H)
 return t=>{
 dx.fill(0);dy.fill(0)
 for(const {points,ax,ay,k} of fields){
 const a=k>=firstSpine ? 2*t-.57*(k-firstSpine)+.21*sin(3*t) : (k===10?5:k>5?3:2)*t+1.84*k
 const u=ax*sin(a),v=ay*cos(a)
 for(let l=0;l<points.length;l+=2){const i=points[l],m=points[l+1];dx[i]+=m*u;dy[i]+=m*v}
 }
 for(let i=0;i<W*H;i++){
 const x=-dx[i],y=-dy[i]
 if(!x&&!y)continue
 const a=Math.floor(x),b=Math.floor(y),fx=x-a,fy=y-b
 for(let k=0;k<3;k++){
 const p=4*(i+a+b*W)+k,q=p+4*W
 pixels[4*i+k]=(1-fy)*(source[p]*(1-fx)+source[p+4]*fx)+fy*(source[q]*(1-fx)+source[q+4]*fx)
 }
 }
 g.putImageData(output,0,0)
 }
}
module.exports={brutusEyes,surprise,lids,oceanPlane}
