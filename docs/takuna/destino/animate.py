"""Animate the still intro shots as cut-out 2.5D idle scenes.

Each shot is warped by soft elliptical region movers (heads, arms, bodies,
tentacles, flag) over the original artwork, plus procedural particles
(rain, spray, foam, bubbles), drifting/approaching storm clouds, water
shimmer, lightning pulses, ship roll and a slow camera push-in, matching
the rhythm of the animated v19 scenes. Vlad and Carmilla are never
redrawn; they only ride the global ship roll like in the original.

Requires numpy and Pillow. Uses scipy.ndimage when available for faster
resampling, with a pure-numpy bilinear fallback.
"""

import math
import subprocess
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw

try:
    from scipy import ndimage
except ImportError:  # pragma: no cover - macOS without scipy
    ndimage = None

FPS = 24
WIDTH, HEIGHT = 1920, 1080

# Mover: (cx, cy, rx, ry, amp_x, amp_y, rot_deg, freq_hz, phase)
# Coordinates are fractions of the frame; amplitudes in pixels at 1080p.
def mover(cx, cy, rx, ry, ax=0.0, ay=0.0, rot=0.0, freq=0.5, phase=0.0):
    return (cx, cy, rx, ry, ax, ay, rot, freq, phase)


SHOTS = {
    'intro-vigia.png': dict(
        roll=0.25, push=0.035, water=(0.58, 0.88), clouds=6.0, spray=40,
        movers=[
            mover(0.290, 0.470, 0.105, 0.165, 3, 4, 1.6, 0.45, 0.0),   # Koda head
            mover(0.290, 0.750, 0.085, 0.150, 0, 3, 0.0, 0.45, 0.4),   # Koda body
            mover(0.360, 0.700, 0.045, 0.070, 4, 6, 3.0, 0.9, 0.0),    # Koda fist
            mover(0.565, 0.500, 0.105, 0.170, 3, 4, -1.8, 0.5, 1.2),   # Misty head
            mover(0.450, 0.580, 0.075, 0.060, 3, 7, 4.0, 0.8, 0.5),    # pointing arm
            mover(0.570, 0.760, 0.085, 0.140, 0, 3, 0.0, 0.5, 1.6),    # Misty body
            mover(0.645, 0.170, 0.055, 0.095, 2, 3, 2.0, 0.55, 2.0),   # Gael
            mover(0.800, 0.200, 0.060, 0.110, 2, 3, -2.0, 0.5, 0.7),   # Mira
            mover(0.550, 0.045, 0.150, 0.055, 0, 7, 2.5, 1.1, 0.0),    # flag wave
        ],
        eyes=[(0.275, 0.500, 0.030), (0.645, 0.165, 0.016), (0.795, 0.190, 0.016)],
    ),
    'intro-proa.png': dict(
        roll=0.45, push=0.030, water=(0.46, 0.70), clouds=14.0,
        cloud_approach=0.020, spray=70, rain=120,
        movers=[
            mover(0.415, 0.440, 0.090, 0.145, 4, 5, 2.2, 0.4, 0.0),    # Koda head (back)
            mover(0.420, 0.710, 0.075, 0.170, 0, 3, 0.0, 0.4, 0.5),    # Koda body
            mover(0.585, 0.470, 0.090, 0.150, 4, 5, -2.2, 0.45, 1.4),  # Misty head (back)
            mover(0.585, 0.720, 0.075, 0.165, 0, 3, 0.0, 0.45, 1.9),   # Misty body
            mover(0.500, 0.690, 0.045, 0.060, 0, 4, 0.0, 0.45, 0.9),   # joined hands
            mover(0.500, 0.080, 0.160, 0.110, 5, 3, 1.2, 0.6, 0.0),    # sail sway
        ],
        eyes=[],
    ),
    'intro-storm.png': dict(
        roll=0.7, push=0.040, water=(0.68, 1.0), clouds=16.0,
        cloud_approach=0.016, spray=160, rain=520, lightning=True,
        movers=[
            mover(0.210, 0.500, 0.085, 0.135, 4, 5, 2.0, 0.7, 0.0),    # Koda head -> Misty
            mover(0.165, 0.730, 0.085, 0.170, 3, 4, 0.0, 0.7, 0.4),    # Koda body
            mover(0.265, 0.745, 0.060, 0.055, 3, 5, 3.0, 0.9, 0.2),    # pulling arm
            mover(0.375, 0.635, 0.080, 0.125, 4, 5, -2.0, 0.75, 1.1),  # Misty head -> Koda
            mover(0.370, 0.835, 0.085, 0.130, 3, 4, 0.0, 0.75, 1.5),   # Misty body
            mover(0.305, 0.765, 0.050, 0.050, 3, 5, -3.0, 0.9, 1.3),   # held arm
            mover(0.335, 0.190, 0.060, 0.110, 5, 6, 3.0, 0.8, 0.0),    # Gael on rope
            mover(0.435, 0.230, 0.065, 0.120, 5, 6, -3.0, 0.85, 1.0),   # Mira on rope
            mover(0.455, 0.480, 0.065, 0.130, 3, 4, 2.0, 0.8, 2.0),    # white-haired boy
            mover(0.645, 0.600, 0.075, 0.170, 3, 4, -1.5, 0.8, 0.6),   # girl hugging mast
            mover(0.100, 0.300, 0.130, 0.260, 8, 10, 1.5, 0.35, 0.0),   # giant wave surge
            mover(0.370, 0.395, 0.055, 0.045, 7, 5, 6.0, 1.2, 0.0),    # flying map
        ],
        eyes=[(0.235, 0.545, 0.022), (0.350, 0.625, 0.022)],
    ),
    'intro-attack.png': dict(
        roll=0.55, push=0.045, water=(0.55, 1.0), clouds=12.0,
        cloud_approach=0.012, spray=220, rain=420, lightning=True,
        movers=[
            mover(0.615, 0.620, 0.075, 0.115, 4, 7, 2.5, 0.55, 0.0),   # Koda head
            mover(0.500, 0.665, 0.060, 0.075, 5, 10, 7.0, 1.1, 0.0),   # raised arm wave
            mover(0.585, 0.820, 0.120, 0.150, 3, 8, 0.0, 0.55, 0.5),   # Koda body bobbing
            mover(0.765, 0.630, 0.075, 0.115, 4, 7, -2.5, 0.6, 1.2),   # Misty head
            mover(0.800, 0.830, 0.110, 0.140, 3, 8, 0.0, 0.6, 1.7),    # Misty body bobbing
            mover(0.160, 0.300, 0.150, 0.240, 10, 8, 2.0, 0.3, 0.0),    # tentacle left
            mover(0.520, 0.300, 0.130, 0.240, -10, 8, -2.0, 0.35, 1.5), # tentacle center
            mover(0.905, 0.150, 0.090, 0.130, 8, 6, 3.0, 0.4, 0.7),    # tentacle right
            mover(0.200, 0.100, 0.090, 0.045, 0, 8, 4.0, 1.3, 0.0),    # torn flag
            mover(0.790, 0.370, 0.035, 0.075, 7, 3, 6.0, 0.9, 0.0),    # lantern swing
            mover(0.700, 0.120, 0.160, 0.130, 4, 4, 0.8, 0.25, 0.0),   # Kreka looming
        ],
        eyes=[(0.615, 0.645, 0.020), (0.745, 0.660, 0.020)],
    ),
    'intro-dive.png': dict(
        roll=0.0, push=0.050, water=(0.0, 0.30), clouds=0.0, bubbles=90,
        rays=True,
        movers=[
            mover(0.235, 0.450, 0.085, 0.135, 5, 8, 2.5, 0.35, 0.0),   # Koda head drift
            mover(0.240, 0.680, 0.110, 0.170, 4, 10, 1.5, 0.35, 0.6),   # Koda body sinking
            mover(0.300, 0.520, 0.050, 0.060, 4, 8, 6.0, 0.6, 0.3),    # Koda arm float
            mover(0.760, 0.460, 0.085, 0.135, -5, 8, -2.5, 0.38, 1.4), # Misty head drift
            mover(0.745, 0.690, 0.110, 0.170, -4, 10, -1.5, 0.38, 2.0),# Misty body sinking
            mover(0.690, 0.560, 0.050, 0.060, -4, 8, -6.0, 0.65, 1.7), # Misty arm float
        ],
        eyes=[],  # eyes already closed underwater
    ),
}


def _grids():
    x, y = np.meshgrid(
        np.arange(WIDTH, dtype=np.float32), np.arange(HEIGHT, dtype=np.float32)
    )
    return x, y


def _smoothstep(edge0, edge1, value):
    t = np.clip((value - edge0) / (edge1 - edge0), 0.0, 1.0)
    return t * t * (3 - 2 * t)


class ShotAnimator:
    def __init__(self, image_path, seconds):
        self.name = Path(image_path).name
        self.cfg = SHOTS[self.name]
        self.seconds = seconds
        # Overscan plate so roll/push-in never exposes frame borders.
        self.overscan = 1.07
        img = Image.open(image_path).convert('RGB').resize(
            (int(WIDTH * self.overscan), int(HEIGHT * self.overscan)),
            Image.LANCZOS,
        )
        self.base = np.asarray(img).astype(np.float32)
        self.x, self.y = _grids()
        self.masks = []
        for cx, cy, rx, ry, *_ in self.cfg['movers']:
            d = ((self.x / WIDTH - cx) / rx) ** 2 + ((self.y / HEIGHT - cy) / ry) ** 2
            self.masks.append(np.exp(-d * 1.6).astype(np.float32))
        top, bottom = self.cfg['water']
        yn = self.y / HEIGHT
        self.water_mask = (
            _smoothstep(top - 0.04, top + 0.06, yn)
            * (1 - _smoothstep(bottom - 0.02, bottom + 0.04, yn))
        ).astype(np.float32)
        self.sky_mask = (1 - _smoothstep(0.30, 0.55, yn)).astype(np.float32)
        self.rng = np.random.default_rng(abs(hash(self.name)) % 100000)
        self.particles = self._make_particles()

    def _make_particles(self):
        cfg, rng = self.cfg, self.rng
        p = {}
        if cfg.get('rain'):
            n = cfg['rain']
            p['rain'] = np.stack([
                rng.uniform(0, WIDTH, n), rng.uniform(0, HEIGHT, n),
                rng.uniform(700, 1100, n), rng.uniform(18, 34, n),
            ], axis=1)
        if cfg.get('spray'):
            n = cfg['spray']
            top = cfg['water'][0] * HEIGHT
            p['spray'] = np.stack([
                rng.uniform(0, WIDTH, n), rng.uniform(top, HEIGHT, n),
                rng.uniform(40, 130, n), rng.uniform(0, 6.28, n),
                rng.uniform(1.2, 3.2, n),
            ], axis=1)
        if cfg.get('bubbles'):
            n = cfg['bubbles']
            p['bubbles'] = np.stack([
                rng.uniform(0, WIDTH, n), rng.uniform(0, HEIGHT, n),
                rng.uniform(25, 70, n), rng.uniform(0, 6.28, n),
                rng.uniform(2, 6, n),
            ], axis=1)
        return p

    def frame(self, t):
        cfg = self.cfg
        progress = t / self.seconds
        dx = np.zeros((HEIGHT, WIDTH), np.float32)
        dy = np.zeros((HEIGHT, WIDTH), np.float32)

        # Camera push-in + ship roll (global, keeps Vlad/Carmilla design).
        scale = 1.0 + cfg['push'] * (progress * progress * (3 - 2 * progress))
        roll = math.radians(cfg['roll']) * math.sin(2 * math.pi * 0.22 * t)
        cx, cy = WIDTH / 2, HEIGHT / 2
        dx += (self.x - cx) * (1 - 1 / scale) - roll * (self.y - cy)
        dy += (self.y - cy) * (1 - 1 / scale) + roll * (self.x - cx)

        # Region movers: idle bob, head tilt, arm swing.
        for (mcx, mcy, _rx, _ry, ax, ay, rot, freq, phase), mask in zip(
            cfg['movers'], self.masks
        ):
            s = math.sin(2 * math.pi * freq * t + phase)
            c = math.cos(2 * math.pi * freq * t + phase)
            angle = math.radians(rot) * s
            dx += mask * (ax * c - angle * (self.y - mcy * HEIGHT))
            dy += mask * (ay * s + angle * (self.x - mcx * WIDTH))

        # Water shimmer and wave travel.
        dx += self.water_mask * 5.0 * np.sin(self.y / 26.0 + 2.4 * t)
        dy += self.water_mask * 3.5 * np.sin(self.x / 190.0 - 1.7 * t + self.y / 90.0)

        # Clouds drift sideways and approach (radial growth in the sky).
        if cfg.get('clouds'):
            dx += self.sky_mask * cfg['clouds'] * math.sin(2 * math.pi * 0.05 * t)
            approach = cfg.get('cloud_approach', 0.0) * progress
            dx += self.sky_mask * (self.x - cx) * approach
            dy += self.sky_mask * (self.y - HEIGHT * 0.18) * approach

        # Blinking: brief vertical squash toward the eye line.
        for ex, ey, er in cfg['eyes']:
            blink = max(0.0, math.sin(2 * math.pi * 0.28 * t + ex * 20)) ** 24
            if blink > 0.01:
                d = ((self.x / WIDTH - ex) / er) ** 2 + ((self.y / HEIGHT - ey) / (er * 0.7)) ** 2
                dy += np.exp(-d * 1.8) * (self.y - ey * HEIGHT) * 0.55 * blink

        # Sample the central window of the overscan plate.
        sx = self.base.shape[1] / 2 + (self.x + dx - cx)
        sy = self.base.shape[0] / 2 + (self.y + dy - cy)
        sx = np.clip(sx, 0, self.base.shape[1] - 1)
        sy = np.clip(sy, 0, self.base.shape[0] - 1)
        if ndimage is not None:
            out = np.stack([
                ndimage.map_coordinates(self.base[..., ch], [sy, sx],
                                        order=1, mode='nearest')
                for ch in range(3)
            ], axis=-1)
        else:
            x0 = np.clip(sx.astype(np.int32), 0, self.base.shape[1] - 2)
            y0 = np.clip(sy.astype(np.int32), 0, self.base.shape[0] - 2)
            fx = (sx - x0)[..., None]
            fy = (sy - y0)[..., None]
            b = self.base
            out = ((b[y0, x0] * (1 - fx) + b[y0, x0 + 1] * fx) * (1 - fy)
                   + (b[y0 + 1, x0] * (1 - fx) + b[y0 + 1, x0 + 1] * fx) * fy)

        # Lightning pulse in the sky.
        if cfg.get('lightning'):
            flash = max(0.0, math.sin(2 * math.pi * 0.16 * t + 1.0)) ** 18
            flash += 0.6 * max(0.0, math.sin(2 * math.pi * 0.11 * t + 4.0)) ** 24
            out += (self.sky_mask * flash * 46.0)[..., None] * np.array(
                [0.85, 0.8, 1.0], np.float32)

        img = Image.fromarray(np.clip(out, 0, 255).astype(np.uint8))
        self._draw_particles(img, t)
        return img

    def _draw_particles(self, img, t):
        cfg = self.cfg
        overlay = Image.new('RGBA', (WIDTH, HEIGHT), (0, 0, 0, 0))
        draw = ImageDraw.Draw(overlay)
        if 'rain' in self.particles:
            for x0, y0, speed, length in self.particles['rain']:
                y = (y0 + speed * t) % (HEIGHT + 60) - 30
                x = (x0 - 0.22 * speed * t) % (WIDTH + 60) - 30
                draw.line([x, y, x - length * 0.22, y + length],
                          fill=(190, 210, 255, 90), width=2)
        if 'spray' in self.particles:
            for x0, y0, rise, phase, r in self.particles['spray']:
                cycle = (t * 0.45 + phase / 6.28) % 1.0
                y = y0 - rise * math.sin(math.pi * cycle)
                x = x0 + 14 * math.sin(2 * t + phase)
                alpha = int(150 * math.sin(math.pi * cycle))
                draw.ellipse([x - r, y - r, x + r, y + r],
                             fill=(225, 245, 255, alpha))
        if 'bubbles' in self.particles:
            for x0, y0, speed, phase, r in self.particles['bubbles']:
                y = (y0 - speed * t) % (HEIGHT + 40) - 20
                x = x0 + 9 * math.sin(1.6 * t + phase)
                draw.ellipse([x - r, y - r, x + r, y + r],
                             outline=(200, 235, 255, 150), width=2)
                draw.ellipse([x - r * 0.35, y - r * 0.45, x, y - r * 0.1],
                             fill=(255, 255, 255, 130))
        if cfg.get('rays'):
            for i, rx in enumerate((0.30, 0.46, 0.60, 0.72)):
                alpha = int(13 + 9 * math.sin(1.1 * t + i * 1.7))
                x = rx * WIDTH + 26 * math.sin(0.5 * t + i)
                draw.polygon([(x - 34, 0), (x + 34, 0),
                              (x + 150, HEIGHT), (x - 150, HEIGHT)],
                             fill=(150, 220, 255, max(alpha, 0)))
        img.paste(Image.alpha_composite(img.convert('RGBA'), overlay).convert('RGB'),
                  (0, 0))


def render_segment(image_path, seconds, output_path):
    """Render one animated shot to a silent mp4 segment."""
    animator = ShotAnimator(image_path, seconds)
    frames = int(round(seconds * FPS))
    command = [
        'ffmpeg', '-nostdin', '-y', '-v', 'error',
        '-f', 'rawvideo', '-pix_fmt', 'rgb24',
        '-s', f'{WIDTH}x{HEIGHT}', '-r', str(FPS), '-i', '-',
        '-an', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '16',
        '-pix_fmt', 'yuv420p', '-r', str(FPS), str(output_path),
    ]
    proc = subprocess.Popen(command, stdin=subprocess.PIPE)
    try:
        for i in range(frames):
            proc.stdin.write(animator.frame(i / FPS).tobytes())
    finally:
        proc.stdin.close()
    if proc.wait() != 0:
        raise RuntimeError(f'ffmpeg failed rendering {output_path}')
    return output_path


if __name__ == '__main__':  # small self-check: motion exists, frames differ
    import sys
    import tempfile
    here = Path(__file__).resolve().parent
    for name, seconds in [('intro-vigia.png', 9), ('intro-storm.png', 9)]:
        anim = ShotAnimator(here / name, seconds)
        a = np.asarray(anim.frame(0.5)).astype(np.int16)
        b = np.asarray(anim.frame(2.5)).astype(np.int16)
        diff = np.abs(a - b).mean()
        print(f'{name}: mean abs frame diff {diff:.2f}')
        assert diff > 1.0, 'shot looks static'
    print('animate self-check ok')
