"""Create small, normalized game loops; never overwrite the user's Suno masters.

Requires numpy/scipy and imageio-ffmpeg (install locally in audio/tools/vendor).
The tempo estimate is advisory: AI music is not assumed to be beat-synchronized.
"""
import hashlib
import json
import subprocess
import sys
from pathlib import Path

import numpy as np
from scipy import signal

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'audio/tools/vendor'))
import imageio_ffmpeg

FFMPEG = imageio_ffmpeg.get_ffmpeg_exe()
RATE = 22050
SOURCES = {
    'flow': 'Springy Circus Loop.mp3',
    'pressure': 'Carnival Swing.mp3',
    'boss': 'Carnello Motif.mp3',
    'victory': 'F-Major Flourish.mp3',
}


def run(*args):
    return subprocess.run([FFMPEG, '-hide_banner', '-loglevel', 'error', *map(str, args)], check=True, capture_output=True).stdout


def analyze(p):
    raw = run('-i', p, '-vn', '-ac', 1, '-ar', RATE, '-f', 'f32le', '-')
    x = np.frombuffer(raw, dtype='<f4')
    _, _, spec = signal.stft(x, RATE, nperseg=1024, noverlap=768)
    power = np.abs(spec)
    flux = np.maximum(0, np.diff(np.log1p(power * 100), axis=1)).mean(axis=0)
    fps = RATE / 256
    flux -= np.mean(flux)
    corr = signal.correlate(flux, flux, mode='full', method='fft')[len(flux)-1:]
    lags = np.arange(round(fps * 60 / 150), round(fps * 60 / 90) + 1)
    lag = int(lags[np.argmax(corr[lags])])
    bpm = float(60 * fps / lag)
    # Pick a repeatable phrase in the body, avoiding long opening/closing fades.
    # Endpoint spectrum/level similarity is a heuristic, not harmonic approval.
    # Twelve-bar loops fit the project's remaining 20MiB total-package budget.
    length = 48 * 60 / bpm
    best = None
    for start in np.arange(4, min(45, len(x) / RATE - length - 8), .1):
        end = start + length
        def profile(t):
            a = power[:, int(t * fps):int((t + .15) * fps)].mean(axis=1)
            return a / (np.linalg.norm(a) + 1e-9)
        a, b = profile(start), profile(end)
        level = np.sqrt(np.mean(x[int(start*RATE):int((start+.15)*RATE)] ** 2))
        tail = np.sqrt(np.mean(x[int(end*RATE):int((end+.15)*RATE)] ** 2))
        score = float(np.sum((a-b)**2) + .3 * abs(np.log((level+1e-5)/(tail+1e-5))))
        if best is None or score < best[0]:
            best = score, float(start), float(length)
    return x, bpm, best


def main():
    target = ROOT / 'music'
    target.mkdir(exist_ok=True)
    report = {}
    for key, name in SOURCES.items():
        p = ROOT / 'audio/music' / name
        x, bpm, best = analyze(p)
        start, length = (0, len(x)/RATE) if key == 'victory' else best[1:]
        # Two-pass EBU normalization; conservative peak leaves room for SFX.
        base = [FFMPEG, '-hide_banner', '-ss', str(start), '-t', str(length), '-i', str(p), '-vn']
        first = subprocess.run(base + ['-af', 'aformat=channel_layouts=mono,loudnorm=I=-20:TP=-3:LRA=8:print_format=json', '-f', 'null', '-'], capture_output=True, text=True, check=True).stderr
        stats = json.JSONDecoder().raw_decode(first[first.rfind('{'):])[0]
        normal = 'aformat=channel_layouts=mono,loudnorm=I=-20:TP=-3:LRA=8:linear=true:' + ':'.join(
            f'{key}={stats[value]}' for key, value in [('measured_I','input_i'),('measured_TP','input_tp'),('measured_LRA','input_lra'),('measured_thresh','input_thresh'),('offset','target_offset')])
        pcm = subprocess.run(base + ['-af', normal, '-ar', '44100', '-ac', '1', '-f', 'f32le', '-'], capture_output=True, check=True).stdout
        samples = np.frombuffer(pcm,dtype='<f4').reshape(-1,1).copy()
        if key != 'victory':
            # Bake a 40ms wraparound overlap into the loop, rather than fading to
            # silence at each repeat. Consume the head so samples join in order.
            n = round(.04 * 44100)
            mix = np.linspace(0,1,n)[:,None]
            samples[-n:] = samples[-n:] * (1-mix) + samples[:n] * mix
            samples = samples[n:]
        else:
            n = round(.008 * 44100)
            samples[:n] *= np.linspace(0,1,n)[:,None]
            samples[-n:] *= np.linspace(1,0,n)[:,None]
        length = len(samples)/44100
        out = target / f'{key}.mp3'
        subprocess.run([FFMPEG,'-hide_banner','-loglevel','error','-f','f32le','-ar','44100','-ac','1','-i','-', '-codec:a','libmp3lame','-b:a','64k','-map_metadata','-1','-write_id3v2','0','-y',str(out)], input=samples.astype('<f4').tobytes(), capture_output=True,check=True)
        decoded = np.frombuffer(run('-i',out,'-vn','-ac',1,'-ar',44100,'-f','f32le','-'),dtype='<f4').reshape(-1,1)
        report[key] = {'source':name,'sourceSha256':hashlib.sha256(p.read_bytes()).hexdigest(),
                       'sourceSeconds':round(len(x)/RATE,3),'estimatedBpm':round(bpm,2),
                       'start':round(start,3),'duration':round(length,4),'bytes':out.stat().st_size,
                       'loop':key!='victory','channels':1,'bitrateKbps':64,'wrapCrossfadeSeconds':.04 if key!='victory' else 0,
                       'decodedPeak':round(float(np.abs(decoded).max()),6),
                       'decodedBoundaryStep':round(float(np.abs(decoded[0]-decoded[-1]).max()),6),
                       'normalization':stats}
    (ROOT / 'audio/music/import-report.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
    (target / 'game.js').write_text('// Music-only subpackage; loaded after first-screen art.\n',encoding='utf-8')
    cfg = {k:{'src':f'music/{k}.mp3','duration':v['duration'],'loop':v['loop']} for k,v in report.items()}
    (ROOT / 'src/config/music.js').write_text('// Generated by tools/prepare-music.py. Independent arrangements, not synchronized stems.\nmodule.exports = '+json.dumps(cfg,separators=(',',':'))+';\n',encoding='utf-8')
    print(json.dumps(report,ensure_ascii=False,indent=2))


if __name__ == '__main__':
    main()
