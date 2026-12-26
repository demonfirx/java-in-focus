"""Recombine two time-aligned, non-vocal estimates of the supplied stereo mix.

Run locally with the reference film, the instrumental estimate from MDX Inst HQ3
and the instrumental residual from Kim Vocal 2, in that order. No network access.
"""
from pathlib import Path
import argparse
import subprocess

import numpy as np
from scipy import signal, ndimage
from scipy.io import wavfile

from voice import RATE, N


def decode(path):
    result = subprocess.run(
        ["ffmpeg", "-v", "error", "-i", str(path), "-vn", "-ar", str(RATE),
         "-ac", "2", "-f", "f32le", "pipe:1"], check=True, stdout=subprocess.PIPE)
    samples = np.frombuffer(result.stdout, dtype="<f4").reshape(-1, 2)[:N]
    if len(samples) < N:
        raise ValueError("Use the full-length 62.3 second source and stems")
    return samples


def clean_center(mid, estimate, residual, side):
    # Work on the shared channel. A min mask discounts speech left by either
    # separator. Avoid phase cancellation of the underlying percussion.
    def spec(x):
        return signal.stft(x, RATE, nperseg=2048, noverlap=1536)[2]
    src, a, b, width = map(spec, (mid, estimate, residual, side))
    safe = np.minimum(abs(a), abs(b))
    unsafe = np.maximum(abs(src-a), abs(src-b))
    # Preserve stereo ambience under dialogue. The radio voice is near centre.
    confidence = (safe + 0.8*abs(width)) / (safe + unsafe + 0.8*abs(width) + 1e-7)
    confidence = ndimage.gaussian_filter(confidence, (1.1, 1.1))
    mask = .055 + .945 * np.clip((confidence-.12)/.68, 0, 1)**1.35
    mask[:4] = np.maximum(mask[:4], .74)
    combined = (.8*a + .2*b)*mask
    mid = signal.istft(combined, RATE, nperseg=2048, noverlap=1536)[1]
    return mid[:N]


def backing(source, a, b):
    side = ((a[:,0]-a[:,1])*.76 + (b[:,0]-b[:,1])*.24)*.5
    mid = clean_center(source.mean(1), a.mean(1), b.mean(1), side)
    clean = np.column_stack((mid+side, mid-side))
    # Restore unprocessed thunder, carriage scans, breaker and street ambience
    # only in dialogue-free windows. Taper both edges to avoid discontinuities.
    t = np.arange(N)/RATE
    keep = np.zeros(N)
    for start, end in ((-1,2.29), (14.02,15.11), (28.74,29.22), (33.9,34.76),
                       (46.79,48.35), (51.36,52.76), (58.15,63)):
        keep = np.maximum(keep, np.clip(np.minimum(t-start,end-t)/.095, 0, 1))
    keep = np.sin(keep*np.pi*.5)[:,None]**2
    return (clean*(1-keep) + source*keep).astype("f")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    for arg in ("original", "instrumental", "residual", "output"):
        parser.add_argument(arg, type=Path)
    args = parser.parse_args()
    result = backing(*map(decode, (args.original,args.instrumental,args.residual)))
    wavfile.write(args.output, RATE, result)
