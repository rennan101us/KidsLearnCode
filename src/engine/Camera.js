// 2D Camera system supporting infinite smooth player tracking and editor free pan/zoom

export class Camera {
  constructor(viewportWidth = 800, viewportHeight = 600) {
    this.x = 0;
    this.y = 0;
    this.viewportWidth = (typeof viewportWidth === 'number' && viewportWidth > 0) ? viewportWidth : 800;
    this.viewportHeight = (typeof viewportHeight === 'number' && viewportHeight > 0) ? viewportHeight : 600;
    this.zoom = 1.0;

    // Screen Shake state (trauma + directional kick)
    this.shakeTimer = 0;
    this.shakeDuration = 0;
    this.shakeIntensity = 0;
    this.shakeDirX = 0;
    this.shakeDirY = 0;
    this.shakeOffsetX = 0;
    this.shakeOffsetY = 0;
    this._shakePhase = 0;
  }

  shake(duration = 0.25, intensity = 6, dirX = 0, dirY = 0) {
    const dur = Math.max(0.05, Number(duration) || 0.25);
    const amp = Math.max(1, Math.min(28, Number(intensity) || 6));
    if (amp >= this.shakeIntensity * 0.7 || this.shakeTimer <= 0.04) {
      this.shakeDuration = Math.max(this.shakeDuration, dur);
      this.shakeTimer = Math.max(this.shakeTimer, dur);
      this.shakeIntensity = Math.max(this.shakeIntensity, amp);
      const len = Math.hypot(dirX, dirY);
      if (len > 0.001) {
        this.shakeDirX = dirX / len;
        this.shakeDirY = dirY / len;
      } else {
        this.shakeDirX = 0;
        this.shakeDirY = 0;
      }
    }
  }

  update(dt) {
    const sec = Math.min(0.1, Math.max(0, dt || 0));
    if (this.shakeTimer > 0) {
      this.shakeTimer = Math.max(0, this.shakeTimer - sec);
      const progress = this.shakeDuration > 0 ? (this.shakeTimer / this.shakeDuration) : 0;
      const decay = progress * progress; // Quadratic falloff for snappy RPG feel
      const mag = this.shakeIntensity * decay;
      this._shakePhase += sec * 68;

      // Combine directional punch kick (first 35% of duration) with high-frequency jitter
      const kickFactor = progress > 0.65 ? ((progress - 0.65) / 0.35) : 0;
      const kickX = this.shakeDirX * mag * 0.85 * kickFactor;
      const kickY = this.shakeDirY * mag * 0.85 * kickFactor;
      const jitterX = (Math.sin(this._shakePhase * 1.3) * 0.65 + (Math.random() * 2 - 1) * 0.35) * mag;
      const jitterY = (Math.cos(this._shakePhase * 1.7) * 0.65 + (Math.random() * 2 - 1) * 0.35) * mag;

      this.shakeOffsetX = kickX + jitterX;
      this.shakeOffsetY = kickY + jitterY;

      if (this.shakeTimer <= 0) {
        this.shakeIntensity = 0;
        this.shakeDuration = 0;
        this.shakeOffsetX = 0;
        this.shakeOffsetY = 0;
        this.shakeDirX = 0;
        this.shakeDirY = 0;
      }
    } else {
      this.shakeOffsetX = 0;
      this.shakeOffsetY = 0;
    }
  }

  getShakeOffset() {
    return { x: this.shakeOffsetX || 0, y: this.shakeOffsetY || 0 };
  }

  resize(width, height) {
    if (typeof width === 'number' && width > 0 && isFinite(width)) {
      this.viewportWidth = Math.round(width);
    }
    if (typeof height === 'number' && height > 0 && isFinite(height)) {
      this.viewportHeight = Math.round(height);
    }
  }

  // Smoothly center on target in infinite world coordinates without clamping
  follow(targetCenterX, targetCenterY, smoothFactor = 0.1) {
    const cx = (typeof targetCenterX === 'number' && isFinite(targetCenterX)) ? targetCenterX : 0;
    const cy = (typeof targetCenterY === 'number' && isFinite(targetCenterY)) ? targetCenterY : 0;
    const z = Math.max(0.04, (typeof this.zoom === 'number' && isFinite(this.zoom)) ? this.zoom : 1.0);
    const vw = Math.max(100, (typeof this.viewportWidth === 'number' && isFinite(this.viewportWidth)) ? this.viewportWidth : 800);
    const vh = Math.max(100, (typeof this.viewportHeight === 'number' && isFinite(this.viewportHeight)) ? this.viewportHeight : 600);

    const desiredX = cx - (vw / z) / 2;
    const desiredY = cy - (vh / z) / 2;

    if (isNaN(this.x) || !isFinite(this.x)) this.x = desiredX;
    if (isNaN(this.y) || !isFinite(this.y)) this.y = desiredY;

    this.x += (desiredX - this.x) * smoothFactor;
    this.y += (desiredY - this.y) * smoothFactor;
  }

  screenToWorld(screenX, screenY) {
    const z = Math.max(0.04, (typeof this.zoom === 'number' && isFinite(this.zoom)) ? this.zoom : 1.0);
    const cx = (typeof this.x === 'number' && isFinite(this.x)) ? this.x : 0;
    const cy = (typeof this.y === 'number' && isFinite(this.y)) ? this.y : 0;
    return {
      x: cx + screenX / z,
      y: cy + screenY / z
    };
  }

  worldToScreen(worldX, worldY) {
    const z = Math.max(0.04, (typeof this.zoom === 'number' && isFinite(this.zoom)) ? this.zoom : 1.0);
    const cx = (typeof this.x === 'number' && isFinite(this.x)) ? this.x : 0;
    const cy = (typeof this.y === 'number' && isFinite(this.y)) ? this.y : 0;
    return {
      x: (worldX - cx) * z,
      y: (worldY - cy) * z
    };
  }
}

export default Camera;
