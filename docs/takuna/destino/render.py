"""Replace revised cinematic shots with still artwork.

The existing scenes keep their original motion and the Portuguese mixed audio
is copied from the original cinematic. Requires OpenCV and FFmpeg on macOS.
"""

import argparse
import subprocess
from pathlib import Path

import cv2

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


def image(path):
    source = cv2.imread(str(path))
    if source is None:
        raise FileNotFoundError(path)
    return cv2.resize(source, (WIDTH, HEIGHT), interpolation=cv2.INTER_CUBIC)


def render(source, name, duration, shots):
    source = VIDEOS / source
    stills = [(start * FPS, end * FPS, image(path).tobytes())
              for start, end, path in shots]
    output = VIDEOS / f'{name}-1080.rendering.mp4'
    mobile_output = VIDEOS / f'{name}-720.rendering.mp4'
    capture = cv2.VideoCapture(str(source))
    if not capture.isOpened():
        raise RuntimeError(f'Cannot read {source}')
    command = [
        'ffmpeg', '-nostdin', '-y', '-v', 'error',
        '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-s', f'{WIDTH}x{HEIGHT}',
        '-r', str(FPS), '-i', '-', '-i', str(source),
        '-map', '0:v', '-map', '1:a', '-t', str(duration),
        '-c:v', 'h264_videotoolbox', '-b:v', '4200k', '-maxrate', '8500k',
        '-pix_fmt', 'yuv420p', '-g', '48', '-c:a', 'copy',
        '-movflags', '+faststart', str(output),
    ]
    try:
        with subprocess.Popen(command, stdin=subprocess.PIPE) as encoder:
            for frame_number in range(duration * FPS):
                ok, frame = capture.read()
                if not ok:
                    raise RuntimeError(f'Missing frame {frame_number} in {source}')
                replacement = next(
                    (still for start, end, still in stills if start <= frame_number < end),
                    None,
                )
                encoder.stdin.write(replacement if replacement is not None else frame.tobytes())
            encoder.stdin.close()
            if encoder.wait():
                raise RuntimeError(f'Encoding failed: {output}')
    finally:
        capture.release()

    subprocess.run([
        'ffmpeg', '-nostdin', '-y', '-v', 'error', '-i', str(output),
        '-vf', 'scale=1280:720', '-c:v', 'h264_videotoolbox', '-b:v', '1900k',
        '-pix_fmt', 'yuv420p', '-g', '48', '-c:a', 'copy',
        '-movflags', '+faststart', str(mobile_output),
    ], check=True)
    output.replace(VIDEOS / f'{name}-1080.mp4')
    mobile_output.replace(VIDEOS / f'{name}-720.mp4')


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('version', choices=['intro', 'koda', 'misty'])
    version = parser.parse_args().version
    if version == 'intro':
        render('takuna-v19-1080.mp4', 'takuna-destino-intro', 108, INTRO_SHOTS)
    else:
        replacement = HERE / f'epilogue-{version}.png'
        render('takuna-epilogue-1080.mp4', f'takuna-epilogue-{version}', 103, [
            (8, 18, replacement),
            (89, 98, replacement),
        ])


if __name__ == '__main__':
    cv2.setNumThreads(2)
    main()
