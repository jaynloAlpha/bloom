"""Bake authored home cels into alpha-safe motion-compensated in-betweens.

Authoring-only: Python + numpy, scipy, Pillow, OpenCV. No interpolation runs on phones.
Uses OpenCV DIS dense optical flow; interpolates premultiplied RGBA so
transparent edges remain clean. Stable feet are aligned before estimating flow.
"""
from pathlib import Path
import json
import sys
import numpy as np
from PIL import Image, ImageFilter
from scipy.ndimage import gaussian_filter, map_coordinates, label

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT/'vfx/tools/home-interpolation'))
import cv2
CELL = 320
IDLE_COUNT, IDLE_FPS, ATTACK_COUNT, ATTACK_FPS = 48, 24, 32, 30
IDLE_TIMES = np.array([0, .42, .69, .98, 1.05, 1.12, 1.29, 1.63, 2.0])
ATTACK_TIMES = np.array([0, .12, .23, .34, .45, .60, .76, .91])


def normalize(sheet, cols, rows, index):
    w, h = sheet.size
    x, y = index % cols, index // cols
    im = sheet.crop((round(x*w/cols), round(y*h/rows), round((x+1)*w/cols), round((y+1)*h/rows)))
    rgba = np.array(im.convert('RGBA'))
    components, count = label(rgba[:, :, 3] > 55)
    sizes = np.bincount(components.ravel()); sizes[0] = 0
    mask = components == int(np.argmax(sizes))
    # Remove detached generation specks and drawn wiggle marks, keeping the cel.
    rgba[~mask, 3] = 0
    yy, xx = np.nonzero(mask)
    bottom, top = int(yy.max()), int(yy.min())
    feet = (yy > bottom - max(15, int((bottom-top)*.09)))
    anchor = (float(xx[feet].min()) + float(xx[feet].max())) / 2
    # Keep a common scale per source sheet; do not normalize away breathing.
    scale = (CELL*.8671875) / (h/rows * (.96 if rows == 2 else .91))
    affine = (1/scale, 0, anchor - CELL*.5/scale, 0, 1/scale, bottom - CELL*.93/scale)
    return np.array(Image.fromarray(rgba).transform((CELL, CELL), Image.Transform.AFFINE, affine, Image.Resampling.BICUBIC)).astype(np.float32)/255


def grey(rgba):
    alpha = rgba[:, :, 3]
    return gaussian_filter(((rgba[:, :, :3] @ np.array([.299, .587, .114])) * alpha + .88 * (1-alpha)).astype(np.float32), .65)


def flow(a, b):
    """DIS regularizes the displacement instead of fitting paper-grain noise."""
    solver = cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM)
    solver.setFinestScale(0)
    solver.setVariationalRefinementIterations(10)
    solver.setVariationalRefinementAlpha(30)
    field = solver.calc(np.uint8(np.clip(a*255, 0, 255)), np.uint8(np.clip(b*255, 0, 255)), None)
    return np.stack([gaussian_filter(field[:, :, 1], 1), gaussian_filter(field[:, :, 0], 1)])


def warp(rgba, vector, amount):
    yy, xx = np.mgrid[:CELL, :CELL].astype(np.float32)
    sy, sx = yy.copy(), xx.copy()
    # Invert the forward flow instead of simply translating the whole image.
    for _ in range(3):
        vy = map_coordinates(vector[0], [sy, sx], order=1, mode='nearest')
        vx = map_coordinates(vector[1], [sy, sx], order=1, mode='nearest')
        sy, sx = yy-amount*vy, xx-amount*vx
    premult = rgba.copy(); premult[:, :, :3] *= premult[:, :, 3:4]
    return np.stack([map_coordinates(premult[:, :, c], [sy, sx], order=1, mode='constant') for c in range(4)], axis=-1)


def interpolate(a, b, forward, backward, amount):
    first, second = warp(a, forward, amount), warp(b, backward, 1-amount)
    mixed = first*(1-amount) + second*amount
    # Occluded hands/eyelids have no valid correspondence. Choose the nearest
    # authored contour there, instead of displaying two translucent limbs/eyes.
    disagreement = gaussian_filter(np.mean(np.abs(first-second), axis=-1), .65)
    confidence = np.clip((.13-disagreement)/.10, 0, 1)[:, :, None]
    dominant = first if amount < .5 else second
    mixed = mixed*confidence + dominant*(1-confidence)
    mixed[:, :, :3] /= np.maximum(mixed[:, :, 3:4], .00001)
    return np.clip(mixed, 0, 1)


def sequence(keys, times, count, fps, loop):
    if loop:
        keys = keys+[keys[0]]
    pairs = []
    for i in range(len(keys)-1):
        print('flow pair', i+1, '/', len(keys)-1, flush=True)
        pairs.append((flow(grey(keys[i]), grey(keys[i+1])), flow(grey(keys[i+1]), grey(keys[i]))))
    result = []
    for frame in range(count):
        t = frame/fps
        segment = min(len(keys)-2, max(0, int(np.searchsorted(times, t, side='right'))-1))
        u = np.clip((t-times[segment])/(times[segment+1]-times[segment]), 0, 1)
        u = float(u*u*(3-2*u))
        a, b = pairs[segment]
        result.append(interpolate(keys[segment], keys[segment+1], a, b, u))
    return result


def outlined(frame):
    im = Image.fromarray(np.rint(frame*255).astype(np.uint8))
    alpha = im.getchannel('A')
    out = Image.new('RGBA', im.size)
    for radius, colour in [(3, '#284B43'), (2, '#FFF0CD'), (1, '#B58D48')]:
        layer = Image.new('RGBA', im.size, colour); layer.putalpha(alpha.filter(ImageFilter.MaxFilter(2*radius+1)))
        out = Image.alpha_composite(out, layer)
    return Image.alpha_composite(out, im)


def main():
    old = Image.open(ROOT/'vfx/sources/lobby/lobby-motion-v23-source.png')
    angry = Image.open(ROOT/'vfx/sources/lobby/lobby-angry-v24-source.png')
    idle = [normalize(old, 4, 4, i) for i in range(8)]
    attack = [normalize(angry, 4, 2, i) for i in range(8)]
    frames = sequence(idle, IDLE_TIMES, IDLE_COUNT, IDLE_FPS, True) + sequence(attack, ATTACK_TIMES, ATTACK_COUNT, ATTACK_FPS, False)
    out = Image.new('RGBA', (8*CELL, 10*CELL))
    for i, frame in enumerate(frames):
        out.paste(outlined(frame), ((i%8)*CELL, (i//8)*CELL))
    target = ROOT/'art/lobbymascot/lobby-motion-v24.png'
    out.save(target, optimize=True)
    meta = {'lobby_motion': {'width': out.width, 'height': out.height, 'cols': 8, 'rows': 10}}
    (ROOT/'src/config/illustrations-v23.js').write_text('// Complete cels, with authored expressions and offline alpha-safe optical-flow in-betweens.\nmodule.exports='+json.dumps(meta, indent=2)+';\n', encoding='utf8')
    report = {'tool': 'authoring-only OpenCV DIS / premultiplied RGBA', 'opencv': cv2.__version__, 'idleFrames': IDLE_COUNT, 'idleFps': IDLE_FPS, 'attackFrames': ATTACK_COUNT, 'attackFps': ATTACK_FPS, 'cell': CELL, 'runtime': str(target.relative_to(ROOT)), 'bytes': target.stat().st_size}
    (ROOT/'docs/art/home-motion-interpolation.json').write_text(json.dumps(report, indent=2)+'\n', encoding='utf8')
    # Real animation preview for visual inspection, not a separate mockup.
    previews=[]
    for f in frames[:IDLE_COUNT]:
        im=Image.new('RGBA',(CELL,CELL),'#EBDAB8'); im.alpha_composite(outlined(f));previews.append(im.convert('RGB'))
    previews[0].save(ROOT/'vfx/previews/home-idle-v24.gif', save_all=True, append_images=previews[1:], duration=round(1000/IDLE_FPS), loop=0, disposal=2)
    print(json.dumps(report), flush=True)


if __name__=='__main__':
    main()
