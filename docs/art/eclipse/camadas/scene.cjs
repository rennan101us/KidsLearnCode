const {createCanvas,loadImage,Path2D}=require('@napi-rs/canvas')
const {sin,cos,PI}=Math
const w=1672,h=941,canvas=createCanvas(w,h),c=canvas.getContext('2d')
async function render(){
const [art,sky,clean]=await Promise.all(['B','fundo','limpa'].map(s=>loadImage('../'+s+'.png')))
function cut(path,source=art){
 const p=new Path2D(path)
 return (x=0,y=0,r=0,a=0,b=0,s=1,k=1)=>{
 c.save();c.translate(x+a,y+b);c.rotate(r);c.scale(s,k);c.translate(-a,-b)
 c.clip(p);c.drawImage(source,0,0);c.restore()}
}
const left=cut('M530 96 C599 46 757 51 798 151 Q781 194 850 235 L801 248 Q749 207 725 241 Q722 193 645 223 Q713 144 574 186 Q696 73 530 96')
const right=cut('M923 276 Q970 271 1012 247 Q1089 240 1116 316 Q1083 272 1034 331 Q1022 303 950 340 Q985 301 916 301 Z')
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
// Lift a sprite into local coordinates, then extend the exposed margin from
// its neighbours. Only a narrow guard band is revealed by secondary motion.
function lift(g,path,a,b,margin=18){
 const shape=new Path2D(path),[l,top,r,bot]=shape.getBounds()
 const x=Math.max(0,Math.floor(l)-2),y=Math.max(0,Math.floor(top)-2)
 const W=Math.min(w-x,Math.ceil(r)-x+2),H=Math.min(h-y,Math.ceil(bot)-y+2)
 const sprite=createCanvas(W,H),s=sprite.getContext('2d')
 s.save();s.translate(-x,-y);s.clip(shape);s.drawImage(g.canvas,0,0);s.restore()
 const pixels=g.getImageData(x,y,W,H),data=new Uint32Array(pixels.data.buffer)
 const alpha=s.getImageData(0,0,W,H).data
 const inside=Uint8Array.from(data,(_,i)=>alpha[i*4+3]>16?1:0)
 for(let j=0;j<margin;j++){
 const next=[]
 for(let i=0;i<data.length;i++)if(inside[i]){
 const col=i%W
 for(const k of [i-W,i+W,col>0?i-1:-1,col<W-1?i+1:-1]){
 if(inside[k]===0){next.push(i);data[i]=data[k];break}
 }}
 for(const i of next)inside[i]=0
 }
 g.putImageData(pixels,x,y)
 // Soften only the exposed backing, keeping the lifted artwork crisp.
 if(g===ctx){
 const fill=createCanvas(W,H),bg=fill.getContext('2d')
 bg.putImageData(pixels,0,0)
 g.save();g.clip(shape);g.filter='blur(5px)';g.drawImage(fill,x,y);g.restore()
 }
 return (angle=0,dx=0,dy=0,sx=1,sy=1)=>{
 c.save();c.translate(a+dx,b+dy);c.rotate(angle);c.scale(sx,sy)
 c.drawImage(sprite,x-a,y-b);c.restore()
 }
}
function layer(path,blur=5){
 const img=createCanvas(w,h),g=img.getContext('2d')
 g.filter='blur('+blur+'px)';g.fill(new Path2D(path));g.filter='none'
 g.globalCompositeOperation='source-in';g.drawImage(canvas,0,0);g.globalCompositeOperation='source-over'
 return g
}
function eye(g,x,y,rx,ry,color,beats){
 const sprite=createCanvas(2*rx,2*ry),s=sprite.getContext('2d')
 s.beginPath();s.ellipse(rx,ry,rx,ry,0,0,2*PI);s.clip();s.drawImage(g.canvas,rx-x,ry-y)
 const skin=g.createRadialGradient(x,y,0,x,y,rx*1.2)
 skin.addColorStop(0,color);skin.addColorStop(1,color)
 g.fillStyle=skin;g.beginPath();g.ellipse(x,y,rx,ry,0,0,2*PI);g.fill()
 return n=>{
 const dist=Math.min(...beats.map(b=>Math.abs(b-n)))
 const open=Math.min(1,dist/3)
 const glance=sin(n*PI/60)*rx*.055
 if(open>.1)c.drawImage(sprite,x-rx+glance,y-ry*open,rx*2,ry*2*open)
 if(open<1){
 c.strokeStyle='#4b2733';c.lineWidth=ry*.18;c.lineCap='round'
 c.beginPath();c.moveTo(x-rx*.86,y-ry*open);c.quadraticCurveTo(x,y-ry*open+ry*.28,x+rx*.86,y-ry*open);c.stroke()
 }
 }
}
function joint(x,y,r,dx,dy,draw){
 c.save();c.translate(x+dx,y+dy);c.rotate(r);c.translate(-x,-y);draw();c.restore()
}
const deck=layer('M178 641 L234 508 348 454 409 458 445 403 509 406 524 441 579 445 645 432 699 443 749 406 820 424 888 386 1045 382 1096 306 1225 244 1356 264 1507 295 1500 492 1672 520 1672 941 439 941 328 722 202 691Z',6)
// Replace only the stray white shape, before separating Pingo and his arm.
deck.save()
deck.clip(new Path2D('M380 549 Q386 537 399 535 L404 530 Q429 534 442 536 L458 549 L455 564 427 564 385 561Z'))
deck.drawImage(await loadImage('brutus.png'),376,526,85,42)
deck.restore()
const boyEyes=[eye(deck,1141,397,12,15,'#ffbc87',[48,157,166]),eye(deck,1188,402,18,18,'#ffbd8b',[48,157,166])]
const sideEyes=[eye(deck,467,455,10,9,'#ffc08b',[80,192]),eye(deck,492,451,6,7,'#ffbf87',[80,192]),eye(deck,301,566,10,9,'#ffb27c',[25,144]),eye(deck,325,556,7,8,'#ffb27c',[25,144])]
const hairL=lift(deck,'M1317 399 Q1274 349 1247 404 Q1273 396 1280 406 Q1245 414 1263 455 Q1275 442 1295 441 Q1321 433 1317 399',1315,406)
const hairR=lift(deck,'M1424 403 Q1438 359 1469 389 L1470 425 Q1466 415 1455 416 Q1435 417 1424 403',1428,398)
const girl=lift(deck,'M1303 369 C1264 277 1438 267 1442 353 L1434 377 Q1445 409 1391 421 Q1350 427 1316 409Z',1372,415,10)
const boy=lift(deck,'M1116 434 Q1106 416 1125 388 L1100 355 1107 328 1132 334 1137 315 1168 321 1185 311 1222 314 1235 330 1259 361 1249 400 1254 431 1237 453 1195 460 1162 460Z',1170,451,10)
const fringe=lift(deck,'M1298 507 Q1316 478 1378 492 L1393 458 1356 434 1320 448Z',1351,478)
const torso=lift(deck,'M1075 527 Q1080 496 1118 466 L1124 437 1150 444 1201 471 1169 514 Q1114 493 1075 527',1125,507)
const fist=lift(deck,'M1112 467 L1098 462 Q1078 470 1088 486 C1073 511 1036 487 1056 465 L1091 434 1117 433Z',1114,449)
const hand=lift(deck,'M1400 453 L1413 441 1426 450 C1413 421 1454 406 1462 441 Q1464 464 1424 481 Q1410 481 1396 469Z',1403,458)
const joined=lift(deck,'M1203 470 L1240 475 1261 464 1312 431 1328 458 1281 490 Q1271 520 1238 503 L1191 493Z',1260,484)
// The cape is the only copy of the red fabric. Repaint behind its full sweep.
const capePath='M628 540 Q609 550 583 535 C544 517 503 574 524 611 Q533 579 562 613 Q564 582 609 577 L613 553 Q624 547 628 540Z'
const cloak=cut(capePath)
function backing(path,top,bottom,colors){
 const grad=deck.createLinearGradient(0,top,0,bottom)
 colors.forEach((color,i)=>grad.addColorStop(i/(colors.length-1),color))
 deck.fillStyle=grad;deck.fill(new Path2D(path))
}
backing('M613 548 L599 535 C563 516 536 539 526 565 Q509 591 524 616 Q542 579 562 617 Q569 580 606 579Z',530,614,['#b891c0','#8865a2','#d8b5d5'])
// Extract the outstretched glove before the hair behind it.
const reach=lift(deck,'M656 528 Q667 525 682 517 L677 514 Q673 511 676 508 Q678 505 686 510 Q689 509 693 495 Q696 489 699 493 L696 506 706 497 Q710 495 712 500 L702 509 713 507 Q718 508 714 514 L705 516 712 520 Q715 524 710 525 L703 522 Q700 525 696 526 Q697 539 689 542 L655 550 Q653 538 656 528Z',658,539,15)
// Hide traces of the source fingertips in the hair behind the moving hand.
backing('M683 503 L691 491 713 491 719 515 718 529 700 532 693 526 681 516Z',493,532,['#302139','#251831','#40284d'])
const curls=lift(deck,'M748 492 Q726 485 705 503 L690 511 Q680 553 703 560 Q709 567 735 561 L760 551 754 533 Q738 521 750 512Z',747,495)
const locks=lift(deck,'M793 491 Q828 508 820 526 L810 541 798 539 803 524 796 507Z',795,496)
const hat=lift(deck,'M247 575 Q236 557 271 528 Q299 501 322 519 L326 531 328 535 Q313 532 278 560 Q273 541 263 547 L253 573Z',283,551)
const load=lift(deck,'M470 520 Q492 505 515 525 Q539 534 527 565 Q511 582 493 565 L489 551 471 544Z',505,552)
const rider=lift(deck,'M413 449 Q431 446 418 434 Q432 441 430 430 Q437 412 466 417 Q484 415 488 426 Q503 430 500 417 L508 441 502 449 Q516 480 490 486 L515 518 511 528 Q489 506 469 518 L455 533 Q440 537 446 520 L470 502 459 486 Q436 480 434 462Z',488,517)
const skirt=lift(deck,'M768 549 L789 547 Q817 564 825 602 Q793 586 754 620 L710 625 684 582Z',775,552)
const robe=lift(deck,'M908 519 Q873 545 820 540 L808 571 Q870 590 928 536Z',918,530)
const scarf=lift(deck,'M500 477 Q516 471 529 445 L535 459 Q546 450 567 455 L561 480 Q549 472 536 485 L501 487Z',506,483)
const mane=lift(deck,'M868 465 Q842 487 830 461 Q787 466 817 517 L856 506 882 474Z',872,480)
// The flight matte follows the outline through the horn gap, under
// the chin and around each foot. The background stays on its own plane.
const dragon=layer('M531 341 C515 314 561 294 588 315 Q612 334 622 319 Q599 311 613 286 L605 295 Q603 249 661 254 Q666 244 652 244 Q677 233 698 256 L699 246 Q724 251 724 278 L748 283 738 270 759 271 751 252 780 257 788 239 823 228 848 225 838 216 858 203 Q828 190 825 170 L850 173 Q822 151 823 133 L858 137 C824 106 873 41 932 55 Q852 77 912 125 Q924 126 939 132 Q932 110 946 100 L982 128 Q998 111 977 84 C1029 102 1046 154 1011 184 Q1022 199 1001 230 Q1006 245 993 242 Q967 266 938 256 L924 298 911 309 Q925 341 878 358 Q838 358 871 326 L849 326 Q834 360 802 340 L784 348 Q772 388 745 375 Q735 368 757 342 L773 332 708 318 669 324 684 306 Q660 293 655 324 Q631 365 584 329 Q553 303 531 341Z',.65)
const dragonEyes=[eye(dragon,933,191,29,29,'#dbcee8',[63,206]),eye(dragon,995,212,13,20,'#d7caec',[63,206])]
ctx.drawImage(sky,0,0)
ctx.drawImage(layer('M0 0H445V396L242 459H0Z',15).canvas,0,0)
const {brutusEyes,surprise,lids,oceanPlane}=require('./effects.cjs')
const animateSea=oceanPlane(plate),signals=surprise(deck,c,art)
// Open up the water behind the sailor and the smith, following their outlines.
deck.save();deck.globalCompositeOperation='destination-out'
deck.fill(new Path2D('M165 423 H400 Q379 461 364 485 Q352 525 381 545 Q362 561 365 591 L358 607 344 581 337 548 326 535 Q333 499 289 514 Q236 540 244 575 L252 584 246 604 280 617 270 632 182 639Z'))
deck.restore()
const samples=process.env.SAMPLE?[0,48,63,90,160,205]:Array.from({length:240},(_,i)=>i)
for(const n of samples){
 const t=n*PI/120, wind=sin(4*t),swell=sin(2*t),drift=sin(t)
 c.save();c.translate(836,470);c.scale(1.034+.004*cos(t),1.034+.004*cos(t));c.translate(-836,-470)
 animateSea(t)
 c.drawImage(plate,2*drift,0)
 joint(0,0,0,2*drift,0,()=>lids(c,n,[[311,279,21,11,.71,'#42254e','#28142c'],[382,303,11,7,-.77,'#42254e','#28142c']],[121]))
 // Whitewater drifts behind the silhouettes in world space.
 c.save();c.globalCompositeOperation='screen'
 for(let i=0;i<130;i++){
 const f=(i*.61803399+t*(3+i%3)/(2*PI))%1
 const x=126+i*71%277-40*f+6*cos(3*t+i)
 const y=604+(i*29%45)-4*f*(1-f)*(28+i*37%114)+6*sin(5*t+x*.03)
 c.globalAlpha=.78*sin(PI*f)**2;c.fillStyle='#c4faff'
 c.beginPath();c.ellipse(x,y,.7+i%4*.43,1+i%4*.66,.4,0,2*PI);c.fill()
 }
 c.restore()
 const beat=11*t,stroke=sin(beat+.25*sin(beat))
 joint(856,232,.023*cos(4*t),9*drift+4*cos(2*t),11*wind+6*cos(beat-.6),()=>{
 left(0,0,-.12+.25*stroke,815,232,1,.88+.14*sin(beat-.5))

 right(0,0,.04-.41*stroke,923,282,1,.87+.17*sin(beat-.55))
 c.drawImage(dragon.canvas,0,0);dragonEyes.forEach(e=>e(n))
 })
 joint(836,640,.0028*sin(2*t-.6),10*drift,12*swell+2*sin(4*t-.65),()=>{
 c.drawImage(deck.canvas,0,0)
 signals(n)
 brutusEyes(c,n)
 lids(c,n,[[634,487,11,10,.26,'#ffccbc','#52202c'],[660,485,6,9,-.2,'#ffd3c0','#52202c']],[103,213])
 lids(c,n,[[901,448,11,9,.25,'#ffcea8','#60335b'],[929,447,6,8,-.3,'#ffcea8','#60335b']],[57,173])
 lids(c,n,[[1287,653,42,31,-.43,'#3c5595','#182653']],[92,221])
 const breath=sin(3*t),offset=cos(3*t)
 torso(0,0,0,1,1+.022*breath);fringe(.015*wind)
 fist(.103*breath);hand(-.104*offset);joined(.019*offset,0,1.8*breath)
 joint(1170,451,.021*offset,0,-2*breath,()=>{boy();boyEyes.forEach(e=>e(n))})
 hairL(.093*sin(4*t-.6),0,-1.7*offset);hairR(-.101*wind,0,-1.7*offset)
 girl(.018*breath,0,-1.7*offset)
 const effort=sin(2*t-.58), tilt=.017*cos(2*t-.58)
 const rise=3.1*effort
 load(-.072*effort,0,rise*.58)
 joint(488,517,tilt,0,rise,()=>{
 rider();scarf(.12*wind);sideEyes.slice(0,2).forEach(e=>e(n))
 })
 hat(.063*sin(2*t+.5)+.019*wind,0,-.8+.8*offset)
 sideEyes.slice(2).forEach(e=>e(n))
 cloak(.083*sin(4*t-.4))
 curls(.085*sin(4*t-.92));locks(-.074*sin(4*t-.13))
 skirt(.038*wind);robe(.061*sin(4*t-.8));mane(.06*sin(4*t+.4))
 // Reuse the same painted sleeve, cuff and palm on the opposite shoulder.
 // Reflect the entire pose so that the two thumbs face inward.
 const gesture=.105*sin(3*t-.9)+.025*wind
 reach(gesture)
 c.save()
 c.translate(621,545)
 c.rotate(-.20-.102*sin(3*t-.55)-.025*wind)
 c.scale(-1,1)
 c.translate(-658,-539)
 reach()
 c.restore()
 })
 c.restore()
 if(!process.stdout.write(canvas.data()))await new Promise(done=>process.stdout.once('drain',done))
}
}
render()
