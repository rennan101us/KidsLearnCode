// Only the selected rendition is requested, at the start of first-time onboarding before passport/avatar creation.
export function playPrologue(options) {
  return playCinematic({
    ...options,
    title: 'Prólogo de Takuna',
    file: 'takuna-v19',
    captions: 'takuna-v19-pt-BR.vtt?rev=2',
    loading: 'Carregando aventura…',
    resumeLabel: 'Continuar introdução'
  });
}

export function playKrekaEpilogue(options) {
  return playCinematic({
    ...options,
    title: 'Epílogo de Takuna',
    file: 'takuna-epilogue',
    revision: '?rev=45',
    captions: 'takuna-epilogue-pt-BR.vtt?rev=45',
    loading: 'Carregando o epílogo…',
    resumeLabel: 'Continuar epílogo'
  });
}

async function playCinematic({ mobile, music, effects, title, file, revision = '', captions: captionsFile, loading, resumeLabel, beforeReveal }) {
  const overlay = document.createElement('dialog');
  overlay.className = 'takuna-intro';
  overlay.setAttribute('aria-label', title);
  overlay.innerHTML = `
    <video playsinline preload="metadata" disablepictureinpicture>
      <track kind="captions" label="Português" srclang="pt-BR" src="/assets/videos/${captionsFile}">
    </video>
    <div class="intro-captions" aria-live="polite" hidden><span class="intro-caption-text"></span></div>
    <div class="intro-tools">
      <button class="intro-skip"><span>Segure <kbd>Espaço</kbd> para pular</span></button>
    </div>
    <div class="intro-status" role="status">${loading}</div>
    <button class="intro-play" hidden>${resumeLabel}</button>`;
  const video = overlay.querySelector('video');
  const captionsBox = overlay.querySelector('.intro-captions');
  const captionsText = overlay.querySelector('.intro-caption-text');
  const skip = overlay.querySelector('.intro-skip');
  const play = overlay.querySelector('.intro-play');
  const status = overlay.querySelector('.intro-status');
  document.fonts?.load?.('800 20px Nunito').catch(() => {});
  const small = mobile || matchMedia('(pointer: coarse)').matches ||
    navigator.connection?.saveData || innerWidth <= 820;
  if (mobile || matchMedia('(pointer: coarse)').matches) {
    skip.firstElementChild.textContent = 'Segure para pular';
  }
  const events = new AbortController();
  const on = (el, type, fn) => el.addEventListener(type, fn, { signal: events.signal, capture: true });
  let timeout, hold, holding, done = false, needsGesture = false;
  const buses = [music, effects];
  const muted = buses.every(bus => bus.isMuted || bus.volume === 0);
  function cancelHold() {
    clearTimeout(hold);
    holding = null;
    skip.classList.remove('holding');
  }
  try {
    document.body.append(overlay);
    overlay.showModal();
    for (const bus of buses) bus.setCinematicMuted(true);
    video.muted = muted;
    // A single mixed track, slightly above the island theme for speech clarity.
    video.volume = Math.min(1, (music.isMuted ? 0 : music.volume) +
      (effects.isMuted ? 0 : effects.volume) * 0.2);
    // WebVTT follows the media clock, rendered via HTML overlay so Animal Island UI font works on mobile & desktop.
    const captions = video.querySelector('track').track;
    let lastCueText = '';
    function renderActiveCues() {
      const active = captions?.activeCues;
      const text = active && active.length
        ? Array.from(active).map(cue => String(cue.text || '').trim()).filter(Boolean).join('\n')
        : '';
      if (text === lastCueText) return;
      lastCueText = text;
      captionsText.textContent = text;
      captionsBox.hidden = !text;
    }
    function hideNativeCaptions() {
      if (captions && captions.mode !== 'hidden') captions.mode = 'hidden';
      renderActiveCues();
    }
    on(video.textTracks, 'change', hideNativeCaptions);
    on(video, 'loadedmetadata', hideNativeCaptions);
    on(captions, 'cuechange', renderActiveCues);
    hideNativeCaptions();
    await new Promise(resolve => {
      function finish() {
        if (done) return;
        done = true;
        cancelHold();
        clearTimeout(timeout);
        video.pause();
        try {
          beforeReveal?.();
        } catch (error) {
          console.warn('Falha ao preparar a cena após o vídeo', error);
        }
        overlay.classList.add('closing');
        setTimeout(resolve, 400);
      }
      function startHold(source) {
        if (done || holding || document.hidden) return;
        holding = source;
        skip.classList.add('holding');
        hold = setTimeout(finish, 1200);
      }
      function watchdog() {
        clearTimeout(timeout);
        if (!done && !needsGesture && !document.hidden) timeout = setTimeout(finish, 15000);
      }
      async function resume() {
        if (done || document.hidden) return;
        needsGesture = false;
        play.hidden = true;
        watchdog();
        try {
          await video.play();
        } catch (err) {
          if (document.hidden || done) return;
          if (err.name !== 'NotAllowedError' && err.name !== 'AbortError') return finish();
          needsGesture = true;
          clearTimeout(timeout);
          status.hidden = true;
          play.hidden = false;
          play.focus();
        }
      }
      on(overlay, 'cancel', e => e.preventDefault());
      on(play, 'click', resume);
      on(skip, 'pointerdown', e => {
        if (e.button !== 0 || !e.isPrimary) return;
        skip.setPointerCapture(e.pointerId);
        startHold(e.pointerId);
      });
      for (const name of ['pointerup','pointercancel','lostpointercapture']) {
        on(skip, name, e => { if (holding === e.pointerId) cancelHold(); });
      }
      on(skip, 'contextmenu', e => e.preventDefault());
      for (const name of ['keydown','keyup']) {
        on(window, name, e => {
          e.stopImmediatePropagation();
          if (e.code !== 'Space' && e.key !== ' ') return;
          e.preventDefault();
          if (name === 'keydown' && !e.repeat) startHold('space');
          if (name === 'keyup' && holding === 'space') cancelHold();
        });
      }
      on(window, 'blur', cancelHold);
      on(document, 'visibilitychange', () => {
        cancelHold();
        if (document.hidden) {
          clearTimeout(timeout);
          video.pause();
        } else if (!needsGesture) resume();
      });
      on(video, 'ended', finish);
      on(video, 'error', event => { if (event.target === video) finish(); });
      let lastTime = -1;
      on(video, 'timeupdate', () => {
        if (lastTime !== video.currentTime) watchdog();
        lastTime = video.currentTime;
        renderActiveCues();
      });
      on(video, 'playing', () => { status.hidden = true; });
      on(video, 'waiting', () => { status.hidden = needsGesture; });
      video.src = `/assets/videos/${file}-${small ? '720' : '1080'}.mp4${revision}`;
      resume();
    });
  } finally {
    events.abort();
    cancelHold();
    clearTimeout(timeout);
    video.removeAttribute('src');
    video.load();
    overlay.close();
    overlay.remove();
    for (const bus of buses) bus.setCinematicMuted(false);
  }
}
