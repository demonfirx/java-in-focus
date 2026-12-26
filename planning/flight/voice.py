"""Mix the supplied 45.32 s Elowen take with the 62.3 s Jakarta sequence.

Usage: python planning/flight/voice.py path/to/take.mp3 --backing path/to/clean.wav
FFmpeg decodes once. All cuts land in silence and no speech is time-stretched.
"""
from pathlib import Path
import argparse
import json
import subprocess

import numpy as np
from scipy.signal import butter, sosfilt, stft, istft
from scipy.ndimage import uniform_filter1d, median_filter
from scipy.io import wavfile

from foley import effects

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
    return voice, uniform_filter1d(bed,round(.075*RATE))


def score_detail(track):
    """Recover sustained notes behind transients in the reference recording."""
    # Identify sustained partials relative to neighbouring frequencies. Use
    # the same mask on both channels to preserve the stereo image.
    params = dict(fs=RATE, nperseg=8192, noverlap=7168)
    freq, _, pairs = stft(track.T.astype('f'), **params)
    top = np.searchsorted(freq, 1800)
    energy = np.abs(pairs[:, :top]).mean(axis=0)
    held = median_filter(energy, (1, 13))
    floor = median_filter(energy, (17, 1))
    mask = (held**2 / (held**2+4*floor**2+1e-10))**2
    mask *= np.minimum(1, (held*2/(energy+.00001)))
    mask *= np.interp(freq[:top], [0,40,82,430,890,1800], [0,.27,1,1,.58,0])[:,None]
    pairs[:, :top] *= mask
    pairs[:, top:] = 0
    notes = istft(pairs, **params)[1].T[:N]
    power = uniform_filter1d(np.mean(notes.astype(float)**2,axis=1), round(.45*RATE))
    lift = uniform_filter1d(np.clip(.030/np.sqrt(np.maximum(power,1e-10)),.55,8),round(.24*RATE))
    return notes*lift[:,None]


def stereo_mix(voice, bed, track):
    t = np.arange(N)/RATE
    rate, music = wavfile.read(track)
    if rate != RATE or music.shape != (N,2) or music.dtype.kind != "f":
        raise ValueError("Expected a 62.3 s stereo float backing at 44100 Hz")
    # Limit the loudest impacts without letting radio hiss swell in quiet gaps.
    music = sosfilt(butter(2,29,btype="highpass",fs=RATE,output="sos"),music,axis=0)
    power = uniform_filter1d(np.mean(music**2,axis=1),round(.20*RATE))
    compression = np.minimum(1, (.007 / np.maximum(power,1e-10))**.35)
    compression = uniform_filter1d(compression,round(.095*RATE))
    # Leave room for the last whisper and the pause after the streetlights cut.
    level = np.interp(t,[0,2,6,12,14,16,25,28,30,32,34.9,36,41,43,46,46.8,47.6,49,56.9,58,59.6,61.6,62.30],
                      [.89,.89,.86,.91,.87,.91,.88,.87,.91,.82,.62,.88,.89,.91,.87,.89,.81,.66,.73,.91,.74,.79,.58])
    # Tame short radio tail clicks from the old voice channel.
    for at, width in [(16.04,.09),(20.08,.155),(26.08,.12)]:
        level *= 1-.68*np.exp(-((t-at)/width)**2)
    # Lift tonal material from the source while keeping the power cut quiet.
    notes = score_detail(music)
    presence = np.interp(t,[0,2.4,9,14.18,19,27.5,31.3,34,39.99,44,46.56,47,53,58,61.8,62.30],
                       [.78,1.0,1.05,.72,1.05,1.28,1.17,.86,1.12,1,.83,.03,.41,.95,.72,0])
    # Carry the reference's two-beat tunnel phrase into the city shots.
    # Edit only this recording. Trim before the following cut to the square.
    length = round(1.334*RATE)
    start = round(40.58*RATE)
    pulse = sosfilt(butter(2,(46,1300),btype="bandpass",fs=RATE,output="sos"),music[start:start+length],axis=0)
    fade = np.sin(np.linspace(0,np.pi/2,round(.081*RATE)))**2
    pulse[:len(fade)] *= fade[:,None]
    pulse[-len(fade):] *= fade[::-1,None]
    pulse *= .046/np.sqrt(np.mean(pulse**2))
    backing = np.zeros_like(music)
    for at in range(start-28*length,start-10*length,length):
        backing[at:at+length] = pulse
    pulse_level = np.interp(t,[0,3,4.5,6.28,8.5,11.6,13.85,15,19,21.54,25.9,27.2,62],
                            [0,0,.82,.92,.85,.28,0,.72,.96,.85,.76,0,0])
    # Give the voice a little more room during the opening thunder and the
    # low impact at the end of the Blok M shot.
    balance = np.interp(t,[0,.48,2.82,3.06,13.88,14.08,15.64,16,62],[1,.8,.8,1,1,.83,.83,1,1])
    music *= (level * compression * bed**.74)[:,None]
    music += notes*(presence*bed**.45)[:,None]
    music += backing*(pulse_level*bed**.52)[:,None]
    music *= balance[:,None]
    foley = effects(RATE,N) * (.17+.67*bed[:,None])
    # Dry voice stays dead centre. Subtle early wall returns only underground.
    stereo = voice[:,None] + music + foley
    room = np.interp(t,[28.52,28.74,31.28,31.53,34.88,35.24,40.54,41.6],[0,1,1,.32,.32,1,1,0])
    reflected = sosfilt(butter(2,2850,fs=RATE,output="sos"),voice*room)
    for ch,lag,gain in ((0,.048,.071),(1,.067,.068),(0,.112,.033),(1,.137,.028)):
        shift = round(lag*RATE)
        stereo[shift:,ch] += reflected[:-shift]*gain
    return stereo * np.clip(np.minimum(t,DURATION-t)*5,0,1)[:,None]


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("take", type=Path)
    parser.add_argument("ffmpeg", nargs="?", default="ffmpeg")
    parser.add_argument("--backing", type=Path, required=True)
    args = parser.parse_args()
    lines = json.loads((HERE / "lines.json").read_text(encoding="utf8"))
    voice, bed = dialogue(read_take(args.ffmpeg,args.take), lines)
    mix = stereo_mix(voice, bed, args.backing)
    # Small peak limiter with look-ahead, leaving headroom for MP3 reconstruction.
    subprocess.run([args.ffmpeg, "-v", "error", "-f", "f64le", "-ar", str(RATE),
                    "-ac", "2", "-i", "pipe:0", "-af",
                    "volume=1.1dB,alimiter=limit=0.79:attack=5:release=65:level=false:latency=true",
                    "-map_metadata", "-1", "-b:a", "224k", "-y", str(HERE/"radio.mp3")],
                   input=mix.astype("<f8").tobytes(), check=True)
    print(f"Mixed {len(lines)} original-speed lines at {RATE} Hz, {DURATION:.1f} s")


if __name__ == "__main__":
    main()
