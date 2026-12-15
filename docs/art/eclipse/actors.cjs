const {createCanvas,loadImage,Path2D}=require('@napi-rs/canvas')
const {sin,cos,PI}=Math
const w=1672,h=941,canvas=createCanvas(w,h),c=canvas.getContext('2d')
async function render(){
const [art,sky,clean]=await Promise.all(['B','fundo','limpa'].map(s=>loadImage(s+'.png')))
function cut(path,source=art){
 const p=new Path2D(path)
 return (x=0,y=0,r=0,a=0,b=0,s=1,k=1)=>{
 c.save();c.translate(x+a,y+b);c.rotate(r);c.scale(s,k);c.translate(-a,-b)
 c.clip(p);c.drawImage(source,0,0);c.restore()}
}
const left=cut('M530 96 C599 46 757 51 798 151 Q781 194 850 235 L801 248 Q749 207 725 241 Q722 193 645 223 Q713 144 574 186 Q696 73 530 96')
const right=cut('M923 276 Q970 271 1012 247 Q1089 240 1116 316 Q1083 272 1034 331 Q1022 303 950 340 Q985 301 916 301 Z')
const chin=cut('M911 177 L1003 181 1006 213 Q1016 227 992 235 Q987 257 952 260 L936 251 918 295 898 290Z')
const plate=createCanvas(w,h),ctx=plate.getContext('2d')
c.drawImage(art,0,0)
cut('M382 142 L557 142 609 236 583 285 525 309 431 302Z',clean)()
function reveal(path,im=sky,blur=9){
 const layer=createCanvas(w,h),g=layer.getContext('2d')
 g.filter='blur('+blur+'px)';g.fill(new Path2D(path));g.filter='none';g.globalCompositeOperation='source-in';g.drawImage(im,0,0);c.drawImage(layer,0,0)
}
reveal('M484 26 L773 2 822 162 806 206 791 227 726 252 653 223 516 193Z',sky,5)
reveal('M930 277 L977 264 1012 238 1128 232 1143 354 931 348Z',sky,4)
// Redraw the pupils on the diagonal from the Kraken to the boy.
function gaze(path,x,y,r){
 c.save();c.clip(new Path2D(path))
 const g=c.createRadialGradient(x-4,y+7,0,x,y,r*3.4)
 g.addColorStop(0,'#ffb046');g.addColorStop(.63,'#ff3921');g.addColorStop(1,'#ad091a')
 c.fillStyle=g;c.fillRect(x-32,y-35,65,68)
 c.beginPath();c.ellipse(x,y,r*.69,r*1.42,.24,0,2*PI);c.fillStyle='#340623';c.fill()
 c.beginPath();c.arc(x-2,y-2,r*.31,0,2*PI);c.fillStyle='#ffedb3';c.fill();c.restore()
}
gaze('M298 260 Q288 299 326 289Z',318,283,6)
gaze('M372 306 Q385 319 389 293Z',385,304,3.4)
ctx.drawImage(canvas,0,0)
for(let n=0;n<240;n++){
 const t=n*PI/120
 c.drawImage(plate,0,0)
 const beat=11*t,stroke=sin(beat+.25*sin(beat))
 left(0,0,-.12+.25*stroke,815,232,1,.88+.14*sin(beat-.5))
 right(0,0,.04-.41*stroke,923,282,1,.87+.17*sin(beat-.55))
 chin()
 if(!process.stdout.write(canvas.data()))await new Promise(done=>process.stdout.once('drain',done))
}
}
render()
