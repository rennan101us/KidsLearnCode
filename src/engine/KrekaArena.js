import { vertices, pillar, octagonDistance } from './KrekaRing.js';
import { soundFX } from './SoundFX.js';

const rx = 650, ry = 435, cx = 600, cy = 422;
const viewport = { x: -120, y: -125, width: 1440, height: 1040 };
const corners = vertices.map(([x, y]) => [cx + rx * x, cy + ry * y]);
const border = '<polygon points="' + corners.map(v => v.join(',')).join(' ') + '" fill="#23144129" stroke="#e28aaa" stroke-width="3" stroke-dasharray="12 7"/>' +
  corners.map(([x, y]) => '<g transform="translate(' + x + ' ' + y + ') scale(.83)">' + pillar('#ff465d') + '</g>').join('');

const layout = [
  ['impacto', 600, 251, .55], ['abissal', 326, 308, .74], ['varredura', 874, 308, .74],
  ['captura', 170, 490, .89], ['captura', 1030, 490, .89], ['varredura', 325, 626, .91],
  ['abissal', 875, 626, .91], ['impacto', 600, 692, .63]
];
const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const clamp = (n, min, max) => Math.max(min, Math.min(max, n));
const circle = (x, y, r, color) => '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="' + color + '"/>';

export const KREKA_CYCLE_LENGTH = 9;
export const KREKA_OPENING = 5;
const volleyInterval = 0.62;
const EPS = 1e-9;

export function encounter() {
  const arms = layout.map(([type, x, y, k], i) => ({
    type, x, y: y - 145 * k, k, base: y, hp: 5, next: 2 + i * 1.5, hit: -1
  }));
  return {
    arms,
    head: { x: 600, y: 350, hp: 26, maxHp: 26, hit: -1 },
    player: { x: 475, y: 675, hp: 15, maxHp: 15 },
    time: 0,
    shots: [],
    angle: 0,
    cooldown: 0,
    immune: 0,
    snared: 0,
    blockedAt: -1,
    vulnCycleAnnounced: -1
  };
}

export function isKrekaVulnerable(state) {
  if (!state || state.head.hp <= 0 || state.fury === undefined) return false;
  if (state.time + EPS < state.fury) return false;
  const beat = ((state.time - state.fury) + EPS) % KREKA_CYCLE_LENGTH;
  return beat >= KREKA_OPENING;
}

export function getVulnerabilityRemainingRatio(state) {
  if (!isKrekaVulnerable(state)) return 0;
  const beat = ((state.time - state.fury) + EPS) % KREKA_CYCLE_LENGTH;
  const windowDuration = KREKA_CYCLE_LENGTH - KREKA_OPENING;
  return clamp(1 - (beat - KREKA_OPENING) / windowDuration, 0, 1);
}

export function strike(state, target, critical = false) {
  const boss = target === state.head;
  if (!state.player.hp || !target.hp) return false;
  if (boss && !isKrekaVulnerable(state)) {
    state.blockedAt = state.time;
    return false;
  }
  target.hp = Math.max(0, target.hp - (boss && critical ? 2 : 1));
  target.hit = state.time;
  if (!target.hp) {
    target.dead = state.time;
    if (!boss && state.arms.every(a => !a.hp)) {
      state.fury = state.time + 40 / 12;
      state.nextVolley = 0;
      state.shots = [];
      state.vulnCycleAnnounced = -1;
    }
  }
  return true;
}

export function advance(s, dt) {
  const { player: p, head: h, arms } = s;
  const t = s.time += dt;
  if (!h.hp || !p.hp) return { vulnJustOpened: false };
  let vulnJustOpened = false;
  const desired = Math.atan2(p.x - h.x, p.y - h.y);
  const delta = desired - s.angle;
  s.angle += clamp(Math.atan2(Math.sin(delta), Math.cos(delta)), -dt * 0.85, dt * 0.85);
  const hurt = (amount, grab = false) => {
    if (t < s.immune) return;
    p.hp = Math.max(0, p.hp - amount);
    s.immune = t + 1.25;
    if (grab) s.snared = t + 1;
  };
  const fire = (a, b) => {
    const speed = 265 / Math.max(1, distance(a, b));
    s.shots.push({ x: a.x, y: a.y, vx: (b.x - a.x) * speed, vy: (b.y - a.y) * speed, until: t + 4.2 });
  };
  for (const a of arms) {
    if (!a.hp) continue;
    const age = t - a.next;
    if (age < 0) continue;
    a.aim ??= { x: p.x, y: p.y };
    if (age >= 1.4 && !a.fired) {
      a.fired = true;
      const b = a.aim;
      if (a.type === 'abissal') fire(a, b);
      if (a.type === 'impacto' && distance(p, b) < 116) hurt(2);
      if (a.type === 'captura' && distance(p, b) < 82) hurt(1, true);
      if (a.type === 'varredura' && Math.abs(p.y - b.y) < 49) hurt(1);
    }
    if (age >= 3) { a.next += 12; a.aim = null; a.fired = false; }
  }
  if (s.fury !== undefined && t + EPS >= s.fury) {
    const elapsed = Math.max(0, t - s.fury);
    const cycle = Math.floor((elapsed + EPS) / KREKA_CYCLE_LENGTH);
    const beat = (elapsed + EPS) % KREKA_CYCLE_LENGTH;
    const volley = cycle * KREKA_CYCLE_LENGTH + s.nextVolley;
    if (beat < KREKA_OPENING && elapsed + EPS >= volley) {
      const aimed = Math.atan2(p.y - h.y, p.x - h.x);
      const radial = cycle % 2 === 0;
      const count = radial ? 14 : 7;
      for (let i = 0; i < count; i++) {
        const angle = radial
          ? i * 2 * Math.PI / count + s.nextVolley * 0.45
          : aimed + (i - Math.floor(count / 2)) * 0.21;
        const speed = radial ? 225 : 285;
        s.shots.push({ x: h.x, y: h.y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, until: t + 4.5 });
      }
      s.nextVolley += volleyInterval;
    }
    if (beat >= KREKA_OPENING) {
      if (s.vulnCycleAnnounced !== cycle) {
        s.vulnCycleAnnounced = cycle;
        s.nextVolley = 0;
        s.shots = [];
        vulnJustOpened = true;
      }
    }
  }
  s.shots = s.shots.filter(q => {
    q.x += dt * q.vx;
    q.y += dt * q.vy;
    if (distance(q, p) < 26) { hurt(2); return false; }
    return t < q.until;
  });
  return { vulnJustOpened };
}

function getRune(state) {
  const direction = Math.round(state.angle / (Math.PI / 2)) * Math.PI / 2;
  return { x: state.head.x + Math.sin(direction) * 104, y: 285 };
}

function artwork(s, frames) {
  const { head: h, player: p, time: t } = s;
  let scene = '', fx = '';
  function draw(a, name, mode, age, flip = false) {
    if (!a.hp) { mode = 'derrota'; age = t - a.dead; }
    else if (t - a.hit < 0.24) { mode = 'dano'; age = (t - a.hit) * 3; }
    const sequence = frames[name][mode];
    const index = Math.floor(age * 12);
    if (!a.hp && index >= sequence.length) return;
    const k = a.k || 1.6;
    scene += '<g transform="translate(' + a.x + ' ' + (a.base || 530) + ') scale(' + (flip ? -k : k) + ' ' + k + ')">' + sequence[index % sequence.length] + '</g>';
    if (a.hp && a.k) {
      scene += '<rect x="' + (a.x - 36) + '" y="' + a.base + '" width="72" height="8" rx="4" fill="#12233f"/>' +
        '<rect x="' + (a.x - 36) + '" y="' + a.base + '" width="' + (a.hp * 14.4) + '" height="8" rx="4" fill="#19c8b9"/>';
    }
  }
  for (const [i, a] of s.arms.entries()) {
    if (i === 5) {
      const dir = (Math.round(s.angle / (Math.PI / 2)) % 4 + 4) % 4;
      const elapsed = s.fury === undefined ? -1 : t - s.fury;
      const vulnerable = isKrekaVulnerable(s);
      const protectedPhase = h.hp > 0 && s.fury !== undefined && t + EPS >= s.fury && !vulnerable;
      const mode = elapsed < 0 ? (s.fury === undefined ? 'idle' : 'furia') : vulnerable ? 'idle' : 'disparo';
      const name = ['kreka-frente', 'kreka-perfil-direito', 'kreka-costas', 'kreka-perfil-direito'][dir];
      draw(h, name, frames[name][mode] ? mode : 'idle', elapsed >= 0 ? elapsed % KREKA_CYCLE_LENGTH : t, dir === 3);

      if (protectedPhase) {
        const blockedFlash = t - s.blockedAt < 0.28;
        const shieldStroke = blockedFlash ? '#fde68a' : '#c084fc';
        const shieldFill = blockedFlash ? '#f59e0b33' : '#7c3aed24';
        const dashOffset = -(t * 46) % 24;
        fx += '<ellipse cx="600" cy="370" rx="164" ry="152" fill="' + shieldFill + '" stroke="' + shieldStroke + '" stroke-width="' + (blockedFlash ? 7 : 5) + '" stroke-dasharray="14 10" stroke-dashoffset="' + dashOffset.toFixed(1) + '"/>';
      }

      if (vulnerable) {
        const rune = getRune(s);
        const ratio = getVulnerabilityRemainingRatio(s);
        const pulse = 1 + Math.sin(t * 11) * 0.1;
        const rInner = (32 * pulse).toFixed(1);
        const ringR = 46;
        const circ = 2 * Math.PI * ringR;
        const dashOffset = (circ * (1 - ratio)).toFixed(1);
        fx += '<circle cx="' + rune.x + '" cy="' + rune.y + '" r="' + rInner + '" fill="#fef08a4d" stroke="#fde047" stroke-width="5"/>' +
          '<circle cx="' + rune.x + '" cy="' + rune.y + '" r="' + ringR + '" fill="none" stroke="#19c8b955" stroke-width="6"/>' +
          '<circle cx="' + rune.x + '" cy="' + rune.y + '" r="' + ringR + '" fill="none" stroke="#19c8b9" stroke-width="6" stroke-linecap="round" stroke-dasharray="' + circ.toFixed(1) + '" stroke-dashoffset="' + dashOffset + '" transform="rotate(-90 ' + rune.x + ' ' + rune.y + ')"/>';
      }
    }
    draw(a, 'tentaculo-' + a.type, a.aim ? 'ataque' : 'idle', a.aim ? t - a.next : t + i * 0.47, a.x > 600 || i === 7);
    if (a.hp && a.aim && !a.fired) {
      const b = a.aim;
      fx += '<g stroke="#ff8174" stroke-width="4" stroke-dasharray="10 6">' +
        (a.type === 'varredura' ? '<rect x="' + viewport.x + '" y="' + (b.y - 49) + '" width="' + viewport.width + '" height="98" fill="#ff534433"/>' :
          circle(b.x, b.y, a.type === 'impacto' ? 116 : a.type === 'captura' ? 82 : 40, '#ff534433')) +
        '<path d="M' + a.x + ' ' + a.y + ' L' + b.x + ' ' + b.y + '"/></g>';
    }
  }
  for (const q of s.shots) fx += circle(q.x, q.y, 19, '#ff3355') + circle(q.x, q.y, 10, '#ffdf86');
  if (t < s.cooldown - 0.16 && s.target) {
    fx += '<path d="M' + p.x + ' ' + p.y + ' L' + s.target.x + ' ' + s.target.y + '" stroke="#fff7a7" stroke-width="7" stroke-linecap="round"/>';
  }
  if (t < s.snared) fx += circle(p.x, p.y, 48, '#fa799766');
  return border + scene + fx;
}

const HEART_SVG = '<svg width="18" height="18" viewBox="0 0 24 24" fill="#ea580c" stroke="#7a583e" stroke-width="2" stroke-linejoin="round"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>';
const SHIELD_SVG = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>';
const TARGET_SVG = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4"/><line x1="12" y1="2" x2="12" y2="5"/><line x1="12" y1="19" x2="12" y2="22"/></svg>';
const SPARK_SVG = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>';

export async function fightKreka(game, onWin) {
  const modal = document.createElement('dialog');
  modal.id = 'kreka-arena-dialog';
  modal.style.cssText = 'padding:0;border:0;background:#081e36;color:#794f27;max-width:none;max-height:none;width:100vw;height:100dvh;font-family:Nunito,Outfit,sans-serif;text-align:center';
  modal.innerHTML = `<style>
    .krekaPanel {height:100%;display:grid;grid-template-rows:auto 1fr auto;place-items:center;padding:8px 12px;box-sizing:border-box;gap:6px}
    .krekaHeader {width:min(100%, 1040px);display:flex;flex-wrap:wrap;gap:10px;align-items:center;justify-content:space-between;background:#fdfbf7;border:3px solid #7a583e;border-radius:50px;padding:8px 14px;box-shadow:0 4px 0 0 #5c3c26;color:#794f27;box-sizing:border-box}
    .krekaPillGroup {display:flex;align-items:center;gap:10px;flex-wrap:wrap;justify-content:center;flex:1}
    .krekaStatPill {display:inline-flex;align-items:center;gap:6px;background:#f7f3df;border:2px solid #c4b89e;border-radius:50px;padding:4px 12px;font-weight:900;font-size:14px;color:#794f27}
    .krekaBarWrap {width:96px;height:10px;background:#e7dfc8;border-radius:50px;overflow:hidden;border:1.5px solid #7a583e}
    .krekaBarFill {height:100%;transition:width 0.15s ease;border-radius:50px}
    .krekaStatusBadge {display:inline-flex;align-items:center;gap:6px;padding:5px 14px;border-radius:50px;font-weight:900;font-size:13px;border:2px solid #7a583e;background:#e6f9f6;color:#0f8e83}
    .krekaStatusBadge.is-protected {background:#f3e8ff;border-color:#7c3aed;color:#6d28d9}
    .krekaStatusBadge.is-vulnerable {background:#fef9c3;border-color:#d97706;color:#92400e}
    .krekaStatusBadge.is-fury {background:#ffedd5;border-color:#ea580c;color:#9a3412}
    .krekaBtn {border:none;border-radius:50px;background:#19c8b9;color:#fdfbf7;padding:8px 18px;font-family:Nunito,Outfit,sans-serif;font-weight:900;font-size:14px;cursor:var(--animal-cursor-pointer,pointer);box-shadow:0 4px 0 0 #0f8e83;transition:transform 0.08s ease, box-shadow 0.08s ease}
    .krekaBtn:active {transform:translateY(3px);box-shadow:0 1px 0 0 #0f8e83}
    .krekaBtn.is-exit {background:#ea580c;box-shadow:0 4px 0 0 #9a3412}
    .krekaBtn.is-exit:active {box-shadow:0 1px 0 0 #9a3412}
    .krekaPanel section {position:relative;width:min(calc(100vw - 16px), (100dvh - 138px)*1.3846);aspect-ratio:${viewport.width}/${viewport.height};touch-action:none;overflow:hidden;border-radius:20px;border:3px solid #7a583e;background:repeating-radial-gradient(ellipse 80% 23% at 50% 0,#1c5073 0 12%,#194968 13% 23%)}
    .krekaPanel canvas,.krekaPanel svg:first-child {position:absolute;inset:0;width:100%;height:100%;pointer-events:none}
    .krekaFooter {background:#fdfbf7;border:2px solid #c4b89e;border-radius:50px;padding:6px 16px;font-size:13px;font-weight:800;color:#725d42;box-shadow:0 3px 0 0 rgba(92,60,38,0.28)}
    @media (max-width: 720px) {
      .krekaHeader {border-radius:20px;padding:6px 10px;gap:6px}
      .krekaStatPill, .krekaStatusBadge {font-size:12px;padding:4px 10px}
      .krekaBarWrap {width:64px}
      .krekaFooter {font-size:11px;padding:5px 12px}
    }
  </style><div class="krekaPanel">
    <header class="krekaHeader">
      <div class="krekaPillGroup" id="kreka-hud-group">
        <span class="krekaStatPill">${HEART_SVG} <span id="kreka-astra-hp">Astra 15/15</span></span>
        <span class="krekaStatPill" id="kreka-boss-pill">
          <span id="kreka-boss-label">Tentáculos 8/8</span>
          <span class="krekaBarWrap"><span class="krekaBarFill" id="kreka-boss-bar" style="width:100%;background:#19c8b9"></span></span>
        </span>
        <span class="krekaStatusBadge" id="kreka-phase-badge">${TARGET_SVG} <span>Preparando o voo…</span></span>
      </div>
      <div style="display:flex;gap:8px;align-items:center" id="kreka-header-actions">
        <button type="button" class="krekaBtn is-exit" id="kreka-exit-btn">Sair</button>
      </div>
    </header>
    <section><svg viewBox="${viewport.x} ${viewport.y} ${viewport.width} ${viewport.height}"></svg><canvas width="${viewport.width}" height="${viewport.height}"></canvas></section>
    <footer class="krekaFooter">WASD ou setas para voar · Espaço para atacar · Clique/toque para mirar na runa ou arraste para voar</footer>
  </div>`;
  document.body.append(modal);
  modal.showModal();

  const area = modal.querySelector('section');
  const stage = area.querySelector('svg');
  const astraHpEl = modal.querySelector('#kreka-astra-hp');
  const bossLabelEl = modal.querySelector('#kreka-boss-label');
  const bossBarEl = modal.querySelector('#kreka-boss-bar');
  const phaseBadgeEl = modal.querySelector('#kreka-phase-badge');
  const actionsEl = modal.querySelector('#kreka-header-actions');
  const exitBtn = modal.querySelector('#kreka-exit-btn');
  const ctx = area.querySelector('canvas').getContext('2d');

  const events = new AbortController();
  const listen = (node, name, fn) => node.addEventListener(name, fn, { capture: true, signal: events.signal });
  let id;
  let won = false;
  listen(exitBtn, 'click', () => modal.close());
  listen(modal, 'close', () => events.abort());

  try {
    const res = await fetch(new URL('../../assets/kreka/frames.gz', import.meta.url), { signal: events.signal });
    if (!res.ok) throw Error(res.status);
    const frames = await new Response(res.body.pipeThrough(new DecompressionStream('gzip'))).json();
    if (!modal.open) return { won: false };
    const mount = Object.assign(Object.create(game.dragonManager), {
      getActiveDragon: () => ({ id: 'dragon_mythic_lua' }), flightAltitude: 28, battleArena: null, currentTileMap: null, isDodging: false
    });
    const rider = Object.assign(Object.create(game.player), { direction: 'east', scale: Math.min(0.58, game.player.scale || 1) });
    let s = encounter(), last = performance.now(), drag, ended = false, lastBuzzAt = -1;
    const keys = new Set();

    function shoot(point) {
      const { player: p, head: h, time: t } = s;
      if (ended || !h.hp || !p.hp || t < s.cooldown) return;
      let target, critical = false;
      if (s.fury !== undefined && t + EPS >= s.fury) {
        target = h;
        if (!isKrekaVulnerable(s)) {
          s.blockedAt = t;
          if (t - lastBuzzAt > 0.35) {
            lastBuzzAt = t;
            soundFX.playErrorBuzz?.();
          }
          return;
        }
        const rune = getRune(s);
        critical = Boolean(point && distance(point, rune) < 48);
        if (point && !critical && distance(point, h) > 172) return;
        s.target = critical ? rune : h;
      } else {
        const origin = point || p;
        target = s.arms.filter(a => a.hp).sort((a, b) => distance(a, origin) - distance(b, origin))[0];
        if (!target || (point && distance(point, target) > 156)) return;
        s.target = target;
      }
      s.cooldown = t + 0.36;
      const landed = strike(s, target, critical);
      if (landed) {
        soundFX.playPop?.(critical ? 1.5 : 1.15);
      }
      if (!h.hp && !won) {
        won = true;
        onWin?.();
      }
    }

    for (const type of ['keydown', 'keyup']) {
      listen(window, type, e => {
        e.stopImmediatePropagation();
        if (e.code === 'Escape') return;
        e.preventDefault();
        if (type === 'keydown') keys.add(e.code); else keys.delete(e.code);
      });
    }
    listen(window, 'blur', () => { keys.clear(); drag = null; });
    const point = e => {
      const r = area.getBoundingClientRect();
      return {
        x: viewport.x + (e.clientX - r.left) * viewport.width / r.width,
        y: viewport.y + (e.clientY - r.top) * viewport.height / r.height
      };
    };
    listen(area, 'pointerdown', e => { area.setPointerCapture(e.pointerId); drag = point(e); });
    listen(area, 'pointermove', e => { if (drag && (drag.move || distance(point(e), drag) > 8)) drag = { ...point(e), move: true }; });
    listen(area, 'pointerup', e => { if (drag && !drag.move) shoot(point(e)); drag = null; });
    listen(area, 'pointercancel', () => { drag = null; });

    await new Promise((resolve, reject) => {
      modal.addEventListener('close', resolve, { once: true });

      function updateHud() {
        const p = s.player;
        const t = s.time;
        astraHpEl.textContent = `Astra ${p.hp}/${p.maxHp}`;

        if (s.fury === undefined) {
          const aliveArms = s.arms.filter(a => a.hp).length;
          bossLabelEl.textContent = `Tentáculos ${aliveArms}/8`;
          bossBarEl.style.width = `${Math.round((aliveArms / 8) * 100)}%`;
          bossBarEl.style.background = '#19c8b9';
          phaseBadgeEl.className = 'krekaStatusBadge';
          phaseBadgeEl.innerHTML = `${TARGET_SVG} <span>Derrote os tentáculos</span>`;
        } else {
          bossLabelEl.textContent = `Kreka ${s.head.hp}/${s.head.maxHp}`;
          bossBarEl.style.width = `${Math.round((s.head.hp / s.head.maxHp) * 100)}%`;
          if (t + EPS < s.fury) {
            bossBarEl.style.background = '#ea580c';
            phaseBadgeEl.className = 'krekaStatusBadge is-fury';
            phaseBadgeEl.innerHTML = `${SPARK_SVG} <span>Fúria Abissal! Prepare-se para desviar</span>`;
          } else if (isKrekaVulnerable(s)) {
            bossBarEl.style.background = '#f59e0b';
            phaseBadgeEl.className = 'krekaStatusBadge is-vulnerable';
            phaseBadgeEl.innerHTML = `${SPARK_SVG} <span>Vulnerável! Ataque a runa (dano duplo)</span>`;
          } else {
            bossBarEl.style.background = '#7c3aed';
            phaseBadgeEl.className = 'krekaStatusBadge is-protected';
            phaseBadgeEl.innerHTML = `${SHIELD_SVG} <span>Escudo ativo · Desvie dos projéteis</span>`;
          }
        }
      }

      function tick(now) {
        try {
          const dt = clamp((now - last) / 1000, 0, 0.05); last = now;
          const p = s.player, t = s.time;
          let dx = +(keys.has('KeyD') || keys.has('ArrowRight')) - +(keys.has('KeyA') || keys.has('ArrowLeft'));
          let dy = +(keys.has('KeyS') || keys.has('ArrowDown')) - +(keys.has('KeyW') || keys.has('ArrowUp'));
          if (drag?.move && distance(p, drag) > 10) { dx = drag.x - p.x; dy = drag.y - p.y; }
          if (!won && t >= s.snared && (dx || dy)) {
            const d = dt * 310 / Math.hypot(dx, dy);
            p.x += d * dx;
            p.y += d * dy;
            const extent = octagonDistance((p.x - cx) / rx, (p.y - cy) / ry);
            if (extent > 1) {
              p.x = cx + (p.x - cx) / extent;
              p.y = cy + (p.y - cy) / extent;
            }
            rider.direction = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'east' : 'west') : (dy > 0 ? 'south' : 'north');
          }
          if (keys.has('Space')) shoot();
          const stepInfo = advance(s, dt);
          if (stepInfo.vulnJustOpened) {
            soundFX.playSuccess?.();
          }
          if (Math.floor(t * 12) !== Math.floor(s.time * 12) || !stage.childElementCount) {
            stage.innerHTML = artwork(s, frames);
          }
          ctx.setTransform(1, 0, 0, 1, 0, 0);
          ctx.clearRect(0, 0, viewport.width, viewport.height);
          ctx.translate(-viewport.x, -viewport.y);
          mount.x = p.x - 32; mount.y = p.y; mount.floatTimer = s.time;
          ctx.globalAlpha = t < s.immune ? 0.6 : 1;
          mount.renderMountedUnified(ctx, game.assetLoader, rider);

          updateHud();

          if (!p.hp || (won && t - s.head.dead > 2.6)) {
            ended = true;
            if (won) {
              phaseBadgeEl.className = 'krekaStatusBadge is-vulnerable';
              phaseBadgeEl.innerHTML = `${SPARK_SVG} <span>Kreka afundou! A Lua Plena voltou a brilhar.</span>`;
              exitBtn.textContent = 'Voltar ao Arquipélago';
              exitBtn.classList.remove('is-exit');
            } else {
              phaseBadgeEl.className = 'krekaStatusBadge is-fury';
              phaseBadgeEl.innerHTML = `${SHIELD_SVG} <span>Astra precisa recuperar as forças.</span>`;
              if (!modal.querySelector('#kreka-retry-btn')) {
                const retry = document.createElement('button');
                retry.id = 'kreka-retry-btn';
                retry.type = 'button';
                retry.className = 'krekaBtn';
                retry.textContent = 'Tentar novamente';
                retry.onclick = () => {
                  retry.remove();
                  s = encounter();
                  ended = false;
                  keys.clear();
                  last = performance.now();
                  id = requestAnimationFrame(tick);
                };
                actionsEl.prepend(retry);
              }
            }
            return;
          }
          id = requestAnimationFrame(tick);
        } catch (error) { reject(error); }
      }
      id = requestAnimationFrame(tick);
    });
  } catch (error) {
    if (error.name !== 'AbortError') throw error;
  } finally {
    cancelAnimationFrame(id);
    events.abort();
    modal.remove();
  }
  return { won };
}
