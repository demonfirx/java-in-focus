"""Mix the supplied 45.32 s Elowen take with the 62.3 s Jakarta sequence.

Usage: python planning/flight/voice.py path/to/take.mp3 [ffmpeg]
FFmpeg decodes once. All cuts land in silence and no speech is time-stretched.
"""
from pathlib import Path
import argparse
import json
import subprocess

import numpy as np
from scipy.signal import butter, sosfilt

HERE = Path(__file__).resolve().parent
RATE = 44100
DURATION = 62.30
N = round(DURATION * RATE)

# First and last spoken sample (seconds) and clip gain (dB), in lines.json order.
# Keep internal breaths, including the pause between "That's" and "our route".
CUTS = [
    (0.12, 2.39, 1.5), (2.81, 5.40, 2.5), (5.72, 7.59, -1.0),
    (7.89, 9.51, 2.0), (9.81, 10.84, 4.5), (11.15, 13.80, 2.5),
    (14.07, 15.89, -2.5), (16.17, 17.97, 1.0), (18.27, 19.90, -0.5),
    (20.20, 21.91, 2.0), (22.16, 24.14, -1.0), (24.42, 26.11, -0.5),
    (26.43, 27.71, 5.0), (28.02, 30.32, 0.5), (30.62, 32.66, 1.0),
    (32.90, 34.11, 0.0), (34.43, 35.55, 10.5), (35.87, 37.83, 5.0),
    (38.16, 41.21, 3.5), (41.52, 43.04, 2.0), (43.33, 45.10, 4.0),
]


def read_take(exe, filename):
    result = subprocess.run(
        [exe, "-v", "error", "-i", str(filename), "-vn", "-ar", str(RATE),
         "-ac", "1", "-f", "f32le", "pipe:1"], check=True, stdout=subprocess.PIPE)
    take = np.frombuffer(result.stdout, dtype="<f4")
    if abs(len(take) / RATE - 45.32245) > .03:
        raise ValueError("Expected the 45.32-second take. Check the recording and edit points.")
    return take


def dialogue(take, lines):
    voice = np.zeros(N)
    bed = np.ones(N)
    last_end = 0
    handle = round(.083 * RATE)
    fade = np.sin(np.linspace(0, np.pi / 2, round(.012 * RATE))) ** 2
    for (start, end, gain), (at, until, text) in zip(CUTS, lines, strict=True):
        first, last = round(start * RATE) - handle, round(end * RATE) + handle
        where = round(at * RATE) - handle
        stop = where + last - first
        if where < last_end or stop > N or at + end - start > until + .01:
            raise ValueError(f"Check cue timing for {text}")
        clip = take[first:last].astype(float) * 10 ** (gain / 20)
        clip[:len(fade)] *= fade
        clip[-len(fade):] *= fade[::-1]
        voice[where:stop] = clip
        last_end = stop
        # Ease ambience down under the voice. Give the two whispers more space.
        floor = .23 if gain >= 4 else .43
        a, b = max(0, where-round(.08*RATE)), min(N, stop+round(.22*RATE))
        env = np.interp(np.arange(a,b), [a, where, stop, b], [1, floor, floor, 1])
        bed[a:b] = np.minimum(bed[a:b], env)
    return voice, bed


def ambience():
    rng = np.random.default_rng(31)
    t = np.arange(N)/RATE

    def noise(lo, hi, length=N):
        filt = butter(2, (lo, hi), btype="bandpass", fs=RATE, output="sos")
        data = sosfilt(filt, rng.standard_normal(length))
        return data / max(.0001, np.max(np.abs(data)))

    def burst(at, duration, decay, level, lo, hi):
        offset = round(at * RATE)
        dt = np.arange(round(RATE * duration))/RATE
        envelope = np.exp(-decay*dt)*np.minimum(1,dt*900)
        mix[offset:offset+len(dt)] += level*noise(lo, hi, len(dt))*envelope

    rain, wind = noise(1300, 8200), noise(37, 253)
    outdoors = np.interp(t,[0,27.9,28.7,41.4,41.9,46.65,47.2,55,60],[1,1,.08,.08,1,1,.42,.35,0])
    mix = rain*.052*outdoors + wind*.052
    for at in (2.4,4.8,6.4,9,11.5,13.7,15,18,20.3,22,24,26.4,28.4,31.4,34.7,37.6,40,41.7,51.7,57.6,59.7):
        lo,hi = max(0,round((at-1)*RATE)),min(N,round((at+1)*RATE))
        mix[lo:hi] += np.exp(-abs(t[lo:hi]-at)*6)*(wind[lo:hi]*.20+rain[lo:hi]*.084)
    for a,b,period in [(6.3,9.1,.37),(31.45,37.52,.286)]:
        for tick in np.arange(a,b,period):
            for delay in (0,.069):
                burst(tick+delay,.2,18,.113,70,810)
        mix += noise(63,304)*np.clip(np.minimum(t-a,b-t)*2,0,1)*.143
    for at in (46.56,46.69,46.83):
        burst(at,.35,17,.218,180,2580)
    for at in (53.77,54.01,54.14,54.56,55.04,55.14,55.36,55.75,56.14,56.52,56.78,57.52):
        burst(at,.049,120,.122,620,6100)
        burst(at+.014,.09,52,.065,160,455)
    return mix*np.clip(np.minimum(t,DURATION-t)*2,0,1)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("take", type=Path)
    parser.add_argument("ffmpeg", nargs="?", default="ffmpeg")
    args = parser.parse_args()
    lines = json.loads((HERE / "lines.json").read_text(encoding="utf8"))
    voice, bed = dialogue(read_take(args.ffmpeg,args.take), lines)
    mix = voice + bed*ambience()
    # Small peak limiter with look-ahead, leaving headroom for MP3 reconstruction.
    subprocess.run([args.ffmpeg, "-v", "error", "-f", "f64le", "-ar", str(RATE),
                    "-ac", "1", "-i", "pipe:0", "-af",
                    "volume=2.5dB,alimiter=limit=0.79:attack=5:release=65:level=false:latency=true",
                    "-map_metadata", "-1", "-b:a", "160k", "-y", str(HERE/"radio.mp3")],
                   input=mix.astype("<f8").tobytes(), check=True)
    print(f"Mixed {len(lines)} original-speed lines at {RATE} Hz, {DURATION:.1f} s")


if __name__ == "__main__":
    main()
