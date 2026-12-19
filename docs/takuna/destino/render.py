"""Assemble the intro cinematic, or replace revised shots with artwork.

With --segments DIR the whole 108s intro is assembled from pre-animated
image-to-video segments (one intro-<shot>.mp4 per shot in SEGMENT_SHOTS,
generated from the approved keyframes with real body motion, Vlad and
Carmilla animated without redesign); the v19 cinematic then contributes
only its Portuguese mixed audio. Without --segments, the five revised
shots come from animate.py (2.5D idle) over the v19 picture, and --still
falls back to the static artwork. Epilogue shots stay still.

Requires only FFmpeg (macOS or Linux): uses h264_videotoolbox when
available, otherwise libx264 with equivalent bitrates. No OpenCV
dependency.

Koda and Misty wear t-shirts (teal and yellow) with the green sprout
emblem on the front only and plain backs, per Rennan's final direction.
Misty's cheek marks match Koda's (small pink diagonal lines) and the
final dive sinks, never rises.
"""

import argparse
import subprocess
import tempfile
from pathlib import Path

HERE = Path(__file__).resolve().parent
VIDEOS = HERE.parents[2] / 'assets/videos'
FPS = 24
WIDTH, HEIGHT = 1920, 1080

INTRO_SHOTS = [
    (43, 52, HERE / 'intro-vigia.png'),
    (61, 70, HERE / 'intro-proa.png'),
    (70, 79, HERE / 'intro-storm.png'),
    (91, 102, HERE / 'intro-attack.png'),
    (102, 108, HERE / 'intro-dive.png'),
]

# Full-intro segments: (file stem, seconds on the timeline, seconds of
# source used). Source shorter than the timeline slot plays slightly
# slower. The attack clip ends with the pair standing underwater with
# eyes open, so it is trimmed at 9.25s (eyes still closed, sinking)
# and crossfaded into the dive; the dive slows to fill the rest.
SEGMENT_SHOTS = [
    ('intro-mural1', 11, 11),
    ('intro-mural2', 11, 11),
    ('intro-mural-onda', 11, 11),
    ('intro-velejando', 10, 10),
    ('intro-vigia', 9, 9),
    ('intro-mapa', 9, 9),
    ('intro-proa', 9, 9),
    ('intro-storm', 9, 9),
    ('intro-kreka1', 6, 6),
    ('intro-kreka2', 6, 6),
    ('intro-attack', 10.5, 9.25),
    ('intro-dive', 7, 6),
]
DIVE_XFADE = 0.5  # attack -> dive crossfade, seconds


def encoder_args(bitrate, maxrate):
    """Pick VideoToolbox on macOS, libx264 elsewhere, same bitrate budget."""
    encoders = subprocess.run(
        ['ffmpeg', '-hide_banner', '-encoders'],
        capture_output=True, text=True, check=True,
    ).stdout
    if 'h264_videotoolbox' in encoders:
        codec = ['-c:v', 'h264_videotoolbox']
    else:
        codec = ['-c:v', 'libx264', '-preset', 'medium']
    return codec + [
        '-b:v', bitrate, '-maxrate', maxrate,
        '-pix_fmt', 'yuv420p', '-g', '48',
    ]


def finish(command, name):
    """Encode the 1080p master from a filter graph, then the 720p copy."""
    output = VIDEOS / f'{name}-1080.rendering.mp4'
    mobile_output = VIDEOS / f'{name}-720.rendering.mp4'
    subprocess.run(command + [
        *encoder_args('4200k', '8500k'),
        '-c:a', 'copy', '-movflags', '+faststart', str(output),
    ], check=True)
    subprocess.run([
        'ffmpeg', '-nostdin', '-y', '-v', 'error', '-i', str(output),
        '-vf', 'scale=1280:720:flags=lanczos',
        *encoder_args('1900k', '3800k'),
        '-c:a', 'copy', '-movflags', '+faststart', str(mobile_output),
    ], check=True)
    output.replace(VIDEOS / f'{name}-1080.mp4')
    mobile_output.replace(VIDEOS / f'{name}-720.mp4')


def render_segments(segments):
    """Assemble the full 108s intro from pre-animated segments.

    Segments are 720p and upscaled to the 1080p master; the v19
    cinematic (input 0) contributes only the original audio, cut at 108s.
    """
    total = sum(slot for _, slot, _ in SEGMENT_SHOTS) - DIVE_XFADE
    assert total == 108, total
    source = VIDEOS / 'takuna-v19-1080.mp4'
    if not source.exists():
        raise FileNotFoundError(source)
    inputs = ['-i', str(source)]
    filters = []
    for index, (stem, slot, used) in enumerate(SEGMENT_SHOTS, start=1):
        segment = Path(segments) / f'{stem}.mp4'
        if not segment.exists():
            raise FileNotFoundError(segment)
        print(f'using segment {segment} ({slot}s)...', flush=True)
        inputs += ['-i', str(segment)]
        filters.append(
            f'[{index}:v]trim=end={used},setpts=(PTS-STARTPTS)*{slot / used},'
            f'fps={FPS},scale={WIDTH}:{HEIGHT}:flags=lanczos,'
            f'format=yuv420p,settb=AVTB[s{index}]'
        )
    joined = ''.join(f'[s{i}]' for i in range(1, len(SEGMENT_SHOTS)))
    filters.append(f'{joined}concat=n={len(SEGMENT_SHOTS) - 1}:v=1:a=0[pre]')
    offset = sum(slot for _, slot, _ in SEGMENT_SHOTS[:-1]) - DIVE_XFADE
    filters.append(
        f'[pre][s{len(SEGMENT_SHOTS)}]xfade=transition=fade:'
        f'duration={DIVE_XFADE}:offset={offset}[vout]'
    )
    finish([
        'ffmpeg', '-nostdin', '-y', '-v', 'error', *inputs,
        '-filter_complex', ';'.join(filters),
        '-map', '[vout]', '-map', '0:a',
        '-t', '108', '-r', str(FPS),
    ], 'takuna-destino-intro')


def render(source, name, duration, shots, animated=False):
    source = VIDEOS / source
    if not source.exists():
        raise FileNotFoundError(source)
    for _, _, path in shots:
        if not path.exists():
            raise FileNotFoundError(path)

    # Inputs: 0 = original cinematic, 1..n = shot artwork. Intro shots
    # are animated segments; epilogue shots are looped stills.
    inputs = ['-i', str(source)]
    tmp = tempfile.TemporaryDirectory(prefix='takuna-anim-')
    for start, end, path in shots:
        if animated:
            import animate
            segment = Path(tmp.name) / f'{path.stem}.mp4'
            print(f'animating {path.name} ({end - start}s)...', flush=True)
            animate.render_segment(path, end - start, segment)
            inputs += ['-i', str(segment)]
        else:
            inputs += ['-loop', '1', '-framerate', str(FPS), '-i', str(path)]

    # Scale every still to full frame, then overlay it only during its shot
    # window, frame-exact at FPS (enable by frame number, not by seconds).
    filters = [f'[0:v]trim=end_frame={duration * FPS},setpts=PTS-STARTPTS,'
               f'fps={FPS},scale={WIDTH}:{HEIGHT}[v0]']
    current = 'v0'
    for index, (start, end, _) in enumerate(shots, start=1):
        # Animated segments start at t=0; shift them into their window.
        shift = f'setpts=PTS+{start}/TB,' if animated else ''
        filters.append(
            f'[{index}:v]{shift}fps={FPS},scale={WIDTH}:{HEIGHT}:flags=lanczos,'
            f'format=yuv420p[still{index}]'
        )
        filters.append(
            f'[{current}][still{index}]overlay=0:0:'
            f"enable='between(n,{start * FPS},{end * FPS - 1})'[v{index}]"
        )
        current = f'v{index}'

    finish([
        'ffmpeg', '-nostdin', '-y', '-v', 'error', *inputs,
        '-filter_complex', ';'.join(filters),
        '-map', f'[{current}]', '-map', '0:a',
        '-t', str(duration), '-r', str(FPS),
    ], name)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('version', choices=['intro', 'koda', 'misty'])
    parser.add_argument('--still', action='store_true',
                        help='static artwork instead of animated shots')
    parser.add_argument('--segments', metavar='DIR',
                        help='directory with the 12 pre-animated intro '
                             'segments (intro-mural1.mp4, ..., '
                             'intro-dive.mp4); assembles the full 108s')
    args = parser.parse_args()
    version = args.version
    if args.segments and version != 'intro':
        parser.error('--segments only applies to the intro')
    if version == 'intro' and args.segments:
        render_segments(args.segments)
    elif version == 'intro':
        render('takuna-v19-1080.mp4', 'takuna-destino-intro', 108,
               INTRO_SHOTS, animated=not args.still)
    else:
        replacement = HERE / f'epilogue-{version}.png'
        render('takuna-epilogue-1080.mp4', f'takuna-epilogue-{version}', 103, [
            (8, 18, replacement),
            (89, 98, replacement),
        ])


if __name__ == '__main__':
    main()
