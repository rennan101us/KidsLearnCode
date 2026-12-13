// VFXSettingsController.js
// Orchestrates VFX & Audio UI modals, local persistence and connects TallGrassSystem, CloudShadowsOverlay, MusicManager and SoundFX.
import { musicManager } from './MusicManager.js';
import { soundFX } from './SoundFX.js';

export class VFXSettingsController {
  constructor(gameApp) {
    this.gameApp = gameApp;

    this.config = {
      cloudPattern: 'varied',
      cloudSpeed: 12,
      cloudOpacity: 0.22,
      grassSway: 1.0,
      grassParticles: true,
      grassFriction: 0.20
    };

    this.loadSettings();
  }

  loadSettings() {
    try {
      const saved = localStorage.getItem('animal_island_vfx_settings');
      if (saved) {
        const parsed = JSON.parse(saved);
        this.config = { ...this.config, ...parsed };
        if (typeof this.config.cloudSpeed === 'number' && this.config.cloudSpeed > 40) {
          this.config.cloudSpeed = 12;
        }
      }
    } catch (e) {
      console.warn('Failed to load VFX settings from localStorage:', e);
    }
    this.applyToSystems();
  }

  saveSettings() {
    try {
      localStorage.setItem('animal_island_vfx_settings', JSON.stringify(this.config));
    } catch (e) {
      console.warn('Failed to save VFX settings to localStorage:', e);
    }
  }

  applyToSystems() {
    if (this.gameApp.cloudShadowsOverlay) {
      this.gameApp.cloudShadowsOverlay.setPatternType(this.config.cloudPattern || 'varied');
      this.gameApp.cloudShadowsOverlay.speed = this.config.cloudSpeed;
      this.gameApp.cloudShadowsOverlay.opacity = this.config.cloudOpacity;
    }
    if (this.gameApp.tallGrassSystem) {
      this.gameApp.tallGrassSystem.swayIntensity = this.config.grassSway;
      this.gameApp.tallGrassSystem.particlesEnabled = this.config.grassParticles;
      this.gameApp.tallGrassSystem.speedFriction = this.config.grassFriction;
    }
  }

  bindUI() {
    const btnOpen = document.getElementById('btn-vfx-settings');
    const modal = document.getElementById('modal-vfx-settings');
    const btnClose = document.getElementById('btn-close-vfx-settings');
    const btnSave = document.getElementById('btn-save-vfx-settings');

    const patternBtns = document.querySelectorAll('.vfx-cloud-pattern-btn');
    const sliderCloudSpeed = document.getElementById('slider-vfx-cloud-speed');
    const sliderCloudOpacity = document.getElementById('slider-vfx-cloud-opacity');
    const sliderGrassSway = document.getElementById('slider-vfx-grass-sway');
    const toggleGrassParticles = document.getElementById('toggle-vfx-grass-particles');
    const sliderGrassFriction = document.getElementById('slider-vfx-grass-friction');

    const labelCloudSpeed = document.getElementById('label-vfx-cloud-speed');
    const labelCloudOpacity = document.getElementById('label-vfx-cloud-opacity');
    const labelGrassSway = document.getElementById('label-vfx-grass-sway');
    const labelGrassFriction = document.getElementById('label-vfx-grass-friction');

    const updatePatternBtnStyles = () => {
      patternBtns.forEach((btn) => {
        const isActive = btn.dataset.pattern === (this.config.cloudPattern || 'varied');
        btn.classList.toggle('active', isActive);
        btn.style.background = isActive ? '#e6f9f6' : '#fdfbf7';
        btn.style.borderColor = isActive ? '#19c8b9' : '#c4b89e';
        btn.style.color = isActive ? '#0f8e83' : '#794f27';
      });
    };

    const updateControlsUI = () => {
      updatePatternBtnStyles();
      if (sliderCloudSpeed) sliderCloudSpeed.value = this.config.cloudSpeed;
      if (sliderCloudOpacity) sliderCloudOpacity.value = Math.round(this.config.cloudOpacity * 100);
      if (sliderGrassSway) sliderGrassSway.value = Math.round(this.config.grassSway * 100);
      if (toggleGrassParticles) toggleGrassParticles.checked = this.config.grassParticles;
      if (sliderGrassFriction) sliderGrassFriction.value = Math.round(this.config.grassFriction * 100);

      if (labelCloudSpeed) labelCloudSpeed.textContent = `${this.config.cloudSpeed} px/s`;
      if (labelCloudOpacity) labelCloudOpacity.textContent = `${Math.round(this.config.cloudOpacity * 100)}%`;
      if (labelGrassSway) labelGrassSway.textContent = `${Math.round(this.config.grassSway * 100)}%`;
      if (labelGrassFriction) labelGrassFriction.textContent = `${Math.round(this.config.grassFriction * 100)}%`;
    };

    patternBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        this.config.cloudPattern = btn.dataset.pattern || 'varied';
        updatePatternBtnStyles();
        this.applyToSystems();
      });
    });

    if (btnOpen && modal) {
      btnOpen.addEventListener('click', () => {
        updateControlsUI();
        modal.style.display = 'flex';
      });
    }

    if (btnClose && modal) {
      btnClose.addEventListener('click', () => {
        modal.style.display = 'none';
      });
    }

    if (sliderCloudSpeed) {
      sliderCloudSpeed.addEventListener('input', (e) => {
        this.config.cloudSpeed = Number(e.target.value);
        if (labelCloudSpeed) labelCloudSpeed.textContent = `${this.config.cloudSpeed} px/s`;
        this.applyToSystems();
      });
    }

    if (sliderCloudOpacity) {
      sliderCloudOpacity.addEventListener('input', (e) => {
        this.config.cloudOpacity = Number(e.target.value) / 100;
        if (labelCloudOpacity) labelCloudOpacity.textContent = `${e.target.value}%`;
        this.applyToSystems();
      });
    }

    if (sliderGrassSway) {
      sliderGrassSway.addEventListener('input', (e) => {
        this.config.grassSway = Number(e.target.value) / 100;
        if (labelGrassSway) labelGrassSway.textContent = `${e.target.value}%`;
        this.applyToSystems();
      });
    }

    if (toggleGrassParticles) {
      toggleGrassParticles.addEventListener('change', (e) => {
        this.config.grassParticles = e.target.checked;
        this.applyToSystems();
      });
    }

    if (sliderGrassFriction) {
      sliderGrassFriction.addEventListener('input', (e) => {
        this.config.grassFriction = Number(e.target.value) / 100;
        if (labelGrassFriction) labelGrassFriction.textContent = `${e.target.value}%`;
        this.applyToSystems();
      });
    }

    if (btnSave && modal) {
      btnSave.addEventListener('click', () => {
        this.saveSettings();
        modal.style.display = 'none';
        if (typeof this.gameApp.showToast === 'function') {
          this.gameApp.showToast('Configurações de Áudio e VFX salvas com sucesso!');
        }
      });
    }

    // Bind Audio & Music controls
    const sliderBgm = document.getElementById('slider-audio-bgm-vol');
    const labelBgm = document.getElementById('label-audio-bgm-vol');
    const btnBgmMute = document.getElementById('btn-audio-bgm-mute');
    const sliderSfx = document.getElementById('slider-audio-sfx-vol');
    const labelSfx = document.getElementById('label-audio-sfx-vol');
    const btnSfxMute = document.getElementById('btn-audio-sfx-mute');

    const syncMuteBtn = (btn, muted) => {
      if (!btn) return;
      btn.textContent = muted ? 'Mudo' : 'Ativo';
      btn.style.background = muted ? '#fdfbf7' : '#e6f9f6';
      btn.style.borderColor = muted ? '#c4b89e' : '#19c8b9';
      btn.style.color = muted ? '#8a7b66' : '#0f8e83';
    };

    if (sliderBgm) {
      const pct = Math.round(musicManager.volume * 100);
      sliderBgm.value = String(pct);
      if (labelBgm) labelBgm.textContent = `${pct}%`;
      sliderBgm.addEventListener('input', (e) => {
        const val = Number(e.target.value);
        musicManager.setVolume(val / 100);
        if (labelBgm) labelBgm.textContent = `${val}%`;
      });
    }
    if (btnBgmMute) {
      syncMuteBtn(btnBgmMute, musicManager.isMuted);
      btnBgmMute.addEventListener('click', () => {
        const muted = musicManager.toggleMute();
        syncMuteBtn(btnBgmMute, muted);
      });
    }

    if (sliderSfx) {
      const pct = Math.round(soundFX.volume * 100);
      sliderSfx.value = String(pct);
      if (labelSfx) labelSfx.textContent = `${pct}%`;
      sliderSfx.addEventListener('input', (e) => {
        const val = Number(e.target.value);
        soundFX.setVolume(val / 100);
        if (labelSfx) labelSfx.textContent = `${val}%`;
        soundFX.playPop(1.1);
      });
    }
    if (btnSfxMute) {
      syncMuteBtn(btnSfxMute, soundFX.isMuted);
      btnSfxMute.addEventListener('click', () => {
        const muted = soundFX.toggleMute();
        syncMuteBtn(btnSfxMute, muted);
        if (!muted) soundFX.playPop(1.15);
      });
    }
  }
}
