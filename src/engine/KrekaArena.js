import { vertices, pillar, octagonDistance } from './KrekaRing.js';

const rx = 650, ry = 435, cx = 600, cy = 422;
const viewport = { x: -120, y: -125, width: 1440, height: 1040 };
const corners=vertices.map(([x,y])=>[cx+rx*x,cy+ry*y]);
const border='<polygon points="'+corners.map(v=>v.join(',')).join(' ')+'" fill="#23144129" stroke="#e28aaa" stroke-width="3" stroke-dasharray="12 7"/>'+
  corners.map(([x,y])=>'<g transform="translate('+x+' '+y+') scale(.83)">'+pillar('#ff465d')+'</g>').join('');

const layout = [
  ['impacto',600,251,.55], ['abissal',326,308,.74], ['varredura',874,308,.74],
  ['captura',170,490,.89], ['captura',1030,490,.89], ['varredura',325,626,.91],
  ['abissal',875,626,.91], ['impacto',600,692,.63]
];
const distance = (a,b) => Math.hypot(a.x-b.x,a.y-b.y);
const clamp = (n,min,max) => Math.max(min,Math.min(max,n));
const circle = (x,y,r,color) => '<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+color+'"/>';

export function encounter() {
  const arms = layout.map(([type,x,y,k],i)=>({
    type,x,y:y-145*k,k,base:y,hp:5,next:2+i*1.5,hit:-1
  }));
  return {arms, head:{x:600,y:350,hp:26,hit:-1}, player:{x:475,y:675,hp:15}, time:0,
    shots:[], angle:0, cooldown:0, immune:0, snared:0};
}

export function strike(state,target,critical=false) {
  const boss = target===state.head;
  if (!target.hp || (boss && !(state.time>=state.fury))) return;
  target.hp=Math.max(0,target.hp-(boss && critical ? 2 : 1));
  target.hit=state.time;
  if (!target.hp) {
    target.dead=state.time;
    if (!boss && state.arms.every(a=>!a.hp)) {
      state.fury=state.time+40/12;
      state.shots=[];
    }
  }
}

function advance(s,dt) {
  const {player:p,head:h,arms}=s;
  const t=s.time+=dt;
  if (!h.hp || !p.hp) return;
  const desired=Math.atan2(p.x-h.x,p.y-h.y);
  const delta=desired-s.angle;
  s.angle+=clamp(Math.atan2(Math.sin(delta),Math.cos(delta)),-dt*.85,dt*.85);
  const hurt=(amount,grab=false)=>{
    if (t<s.immune) return;
    p.hp=Math.max(0,p.hp-amount);
    s.immune=t+1.25;
    if(grab) s.snared=t+1;
  };
  const fire=(a,b)=>{
    const speed=275/Math.max(1,distance(a,b));
    s.shots.push({x:a.x,y:a.y,vx:(b.x-a.x)*speed,vy:(b.y-a.y)*speed,until:t+4});
  };
  for (const a of arms) {
    if (!a.hp) continue;
    const age=t-a.next;
    if(age<0) continue;
    a.aim??={x:p.x,y:p.y};
    if(age>=1.4 && !a.fired) {
      a.fired=true;
      const b=a.aim;
      if(a.type==='abissal') fire(a,b);
      if(a.type==='impacto' && distance(p,b)<116) hurt(2);
      if(a.type==='captura' && distance(p,b)<82) hurt(1,true);
      if(a.type==='varredura' && Math.abs(p.y-b.y)<49) hurt(1);
    }
    if(age>=3) {a.next+=12; a.aim=null; a.fired=false;}
  }
  if(t>=s.fury) {
    const elapsed=t-s.fury;
    const phase=Math.floor(elapsed/3);
    if(phase && phase%2 && elapsed%3>=1.25 && phase!==s.lastFire) {
      s.lastFire=phase;
      fire(h,p);
    }
    if(phase && !(phase%2)) {
      const radius=(elapsed%3-1.25)*410;
      if(s.wave!==phase && radius>0 && Math.abs(distance(p,h)-radius)<19) {
        s.wave=phase;
        hurt(2);
      }
    }
  }
  s.shots=s.shots.filter(q=>{
    q.x+=dt*q.vx; q.y+=dt*q.vy;
    if(distance(q,p)<39) {hurt(2);return false;}
    return t<q.until;
  });
}

function artwork(s,frames) {
  const {head:h,player:p,time:t}=s;
  let scene='',fx='';
  function draw(a,name,mode,age,flip=false) {
    if(!a.hp) {mode='derrota';age=t-a.dead;}
    else if(t-a.hit<.24) {mode='dano';age=(t-a.hit)*3;}
    const sequence=frames[name][mode];
    const index=Math.floor(age*12);
    if(!a.hp && index>=sequence.length)return;
    const k=a.k||1.6;
    scene+='<g transform="translate('+a.x+' '+(a.base||530)+') scale('+(flip?-k:k)+' '+k+')">'+sequence[index%sequence.length]+'</g>';
    if(a.hp && a.k) scene+='<rect x="'+(a.x-36)+'" y="'+a.base+'" width="72" height="8" rx="4" fill="#12233f"/><rect x="'+(a.x-36)+'" y="'+a.base+'" width="'+a.hp*14.4+'" height="8" rx="4" fill="#62e9d2"/>';
  }
  for(const [i,a] of s.arms.entries()) {
    if(i===5) {
      const dir=(Math.round(s.angle/(Math.PI/2))%4+4)%4;
      const elapsed=t-s.fury;
      const phase=Math.floor(elapsed/3);
      const mode=elapsed>=0 ? (!phase?'furia':phase%2?'disparo':'onda'):'idle';
      const name=['kreka-frente','kreka-perfil-direito','kreka-costas','kreka-perfil-direito'][dir];
      draw(h,name,frames[name][mode]?mode:'idle',elapsed>=0?elapsed%3:t,dir===3);
      if(h.hp && mode==='onda' && elapsed%3>1.25)
        fx+='<circle cx="600" cy="350" r="'+(elapsed%3-1.25)*410+'" fill="none" stroke="#b6faff" stroke-width="12"/>';
    }
    draw(a,'tentaculo-'+a.type,a.aim?'ataque':'idle',a.aim?t-a.next:t+i*.47,a.x>600||i===7);
    if(a.hp && a.aim && !a.fired) {
      const b=a.aim;
      fx+='<g stroke="#ff8174" stroke-width="4" stroke-dasharray="10 6">'+
        (a.type==='varredura'?'<rect x="'+viewport.x+'" y="'+(b.y-49)+'" width="'+viewport.width+'" height="98" fill="#ff534433"/>':
          circle(b.x,b.y,a.type==='impacto'?116:a.type==='captura'?82:40,'#ff534433'))+
        '<path d="M'+a.x+' '+a.y+' L'+b.x+' '+b.y+'"/></g>';
    }
  }
  for(const q of s.shots)fx+=circle(q.x,q.y,20,'#ff3355')+circle(q.x,q.y,11,'#ffdf86');
  if(t<s.cooldown-.16) fx+='<path d="M'+p.x+' '+p.y+' L'+s.target.x+' '+s.target.y+'" stroke="#fff7a7" stroke-width="7"/>';
  if(t<s.snared)fx+=circle(p.x,p.y,48,'#fa799766');
  return border+scene+fx;
}

export async function fightKreka(game,onWin) {
  const modal=document.createElement('dialog');
  modal.style.cssText='padding:0;border:0;background:#081e36;color:white;max-width:none;max-height:none;width:100vw;height:100dvh;font: bold 16px Nunito,sans-serif;text-align:center';
  modal.innerHTML=`<style>
    .krekaPanel {height:100%;display:grid;grid-template-rows:auto 1fr auto;place-items:center}
    .krekaPanel button {border:none;border-radius:24px;background:#77e4da;color:#11294b;padding:8px 16px;font:inherit;cursor:pointer}
    .krekaPanel header {display:flex;gap:18px;align-items:center;padding:6px}
    .krekaPanel section {position:relative;width:min(100vw, (100dvh - 116px)*1.3846);aspect-ratio:${viewport.width}/${viewport.height};touch-action:none;overflow:hidden;background:repeating-radial-gradient(ellipse 80% 23% at 50% 0,#1c5073 0 12%,#194968 13% 23%)}
    .krekaPanel canvas,.krekaPanel svg:first-child {position:absolute;inset:0;width:100%;height:100%;pointer-events:none}
    .krekaPanel footer {padding:7px}
  </style><div class="krekaPanel"><header><span>Preparando o voo…</span><button>Sair</button></header>
  <section><svg viewBox="${viewport.x} ${viewport.y} ${viewport.width} ${viewport.height}"></svg><canvas width="${viewport.width}" height="${viewport.height}"></canvas></section>
  <footer>WASD ou setas para voar · Espaço para atacar o mais próximo · Clique para mirar ou arraste para voar</footer></div>`;
  document.body.append(modal);
  modal.showModal();
  const area=modal.querySelector('section'), stage=area.querySelector('svg'), hud=modal.querySelector('span');
  const ctx=area.querySelector('canvas').getContext('2d');
  const events=new AbortController();
  const listen=(node,name,fn)=>node.addEventListener(name,fn,{capture:true,signal:events.signal});
  let id;
  listen(modal.querySelector('button'),'click',()=>modal.close());
  listen(modal,'close',()=>events.abort());
  try {
    const res=await fetch(new URL('../../assets/kreka/frames.gz',import.meta.url),{signal:events.signal});
    if(!res.ok)throw Error(res.status);
    const frames=await new Response(res.body.pipeThrough(new DecompressionStream('gzip'))).json();
    if(!modal.open)return;
    const mount=Object.assign(Object.create(game.dragonManager),{
      getActiveDragon:()=>({id:'dragon_mythic_lua'}),flightAltitude:28,battleArena:null,currentTileMap:null,isDodging:false
    });
    const rider=Object.assign(Object.create(game.player),{direction:'east',scale:Math.min(.58,game.player.scale || 1)});
    let s=encounter(),last=performance.now(),drag,won=false,ended=false;
    const keys=new Set();
    function shoot(point) {
      const {player:p,head:h,time:t}=s;
      if(ended||!h.hp||!p.hp||t<s.cooldown)return;
      let target,critical=false;
      if(t>=s.fury) {
        target=h;
        const dir=Math.round(s.angle/(Math.PI/2));
        const rune={x:600+Math.sin(dir*Math.PI/2)*104,y:285};
        critical=point && Math.cos(dir*Math.PI/2)>-.5 && distance(point,rune)<44;
        if(point && !critical && distance(point,h)>172)return;
        s.target=critical?rune:h;
      } else {
        const origin=point||p;
        target=s.arms.filter(a=>a.hp).sort((a,b)=>distance(a,origin)-distance(b,origin))[0];
        if(!target || (point && distance(point,target)>156))return;
        s.target=target;
      }
      s.cooldown=t+.36;
      strike(s,target,critical);
      if(!h.hp && !won){won=true;onWin();}
    }
    for(const type of ['keydown','keyup'])listen(window,type,e=>{
      e.stopImmediatePropagation();
      if(e.code==='Escape')return;
      e.preventDefault();
      if(type==='keydown')keys.add(e.code);else keys.delete(e.code);
    });
    listen(window,'blur',()=>{keys.clear();drag=null;});
    const point=e=>{
      const r=area.getBoundingClientRect();
      return {
        x: viewport.x + (e.clientX - r.left) * viewport.width / r.width,
        y: viewport.y + (e.clientY - r.top) * viewport.height / r.height
      };
    };
    listen(area,'pointerdown',e=>{area.setPointerCapture(e.pointerId);drag=point(e);});
    listen(area,'pointermove',e=>{if(drag && (drag.move||distance(point(e),drag)>8))drag={...point(e),move:true};});
    listen(area,'pointerup',e=>{if(drag&&!drag.move)shoot(point(e));drag=null;});
    listen(area,'pointercancel',()=>drag=null);
    await new Promise((resolve,reject)=>{
      modal.addEventListener('close',resolve,{once:true});

      function tick(now) {
        try {
          const dt=clamp((now-last)/1000,0,.05);last=now;
          const p=s.player,t=s.time;
          let dx=+(keys.has('KeyD')||keys.has('ArrowRight'))-+(keys.has('KeyA')||keys.has('ArrowLeft'));
          let dy=+(keys.has('KeyS')||keys.has('ArrowDown'))-+(keys.has('KeyW')||keys.has('ArrowUp'));
          if(drag?.move && distance(p,drag)>10){dx=drag.x-p.x;dy=drag.y-p.y;}
          if(!won && t>=s.snared && (dx||dy)){
            const d=dt*310/Math.hypot(dx,dy);
            p.x += d * dx;
            p.y += d * dy;
            const extent=octagonDistance((p.x-cx)/rx,(p.y-cy)/ry);
            if(extent>1) {
              p.x=cx+(p.x-cx)/extent;
              p.y=cy+(p.y-cy)/extent;
            }
            rider.direction=Math.abs(dx)>Math.abs(dy)?dx>0?'east':'west':dy>0?'south':'north';
          }
          if(keys.has('Space'))shoot();
          advance(s,dt);
          if(Math.floor(t*12)!==Math.floor(s.time*12)||!stage.childElementCount)stage.innerHTML=artwork(s,frames);
          ctx.setTransform(1, 0, 0, 1, 0, 0);
          ctx.clearRect(0, 0, viewport.width, viewport.height);
          ctx.translate(-viewport.x, -viewport.y);
          mount.x=p.x-32;mount.y=p.y;mount.floatTimer=s.time;
          ctx.globalAlpha=t<s.immune ? .6 : 1;
          mount.renderMountedUnified(ctx,game.assetLoader,rider);
          hud.textContent='Astra ♥ '+p.hp+'/15   •   '+(t>=s.fury?'Fúria Abissal · Kreka '+s.head.hp+'/26 · Mire na runa para dano duplo':'Tentáculos restantes  '+s.arms.filter(a=>a.hp).length+'/8');
          if(!p.hp || (won && t-s.head.dead>3.4)){
            ended=true;
            hud.textContent=won?'Kreka afundou! A Lua Plena voltou a brilhar.':'Astra precisa recuperar as forças.';
            if(!won){
              const retry=document.createElement('button');
              retry.textContent='Tentar novamente';
              retry.onclick=()=>{retry.remove();s=encounter();ended=false;keys.clear();id=requestAnimationFrame(tick);};
              hud.after(retry);
            }
            return;
          }
          id=requestAnimationFrame(tick);
        } catch(error){reject(error);}
      }
      id=requestAnimationFrame(tick);
    });
  } catch(error) {
    if (error.name!=='AbortError') throw error;
  } finally {
    cancelAnimationFrame(id);events.abort();modal.remove();
  }
}
