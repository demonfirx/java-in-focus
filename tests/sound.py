"""Run from the project root with the original take and optional deployed MP3 path."""
from pathlib import Path
import sys,json,subprocess
from scipy.signal import correlate
import numpy as np
sys.path.insert(0,'planning/flight')
import voice as v
master = Path(sys.argv[2]) if len(sys.argv)>2 else Path('docs/flight/radio.mp3')
src = v.read_take("ffmpeg",sys.argv[1])
x = np.frombuffer(subprocess.run(["ffmpeg","-v","error","-i",str(master),"-f","f32le","-ac","2","-ar",str(v.RATE),"pipe:1"],check=True,stdout=subprocess.PIPE).stdout,dtype="<f4")
stereo=x.reshape(-1,2)
assert np.isfinite(stereo).all()
assert np.max(np.abs(stereo)) < .91
assert np.sqrt(np.mean(np.diff(stereo,axis=1)**2)) > .006, "Missing stereo ambience"
x=stereo.mean(axis=1)
lines=json.loads(Path('planning/flight/lines.json').read_text(encoding="utf8"))
positions=[]
checks=[]
assert len(x)==v.N, (len(x),v.N)
assert master.read_bytes()==Path("planning/flight/radio.mp3").read_bytes()
for ix,((a,b,gain),(start,end,_)) in enumerate(zip(v.CUTS,lines,strict=True)):
    speech=src[round(v.RATE*a):round(v.RATE*b)].astype(float)
    at=round(v.RATE*start)
    guard=round(v.RATE*.16)
    window=x[at-guard:at+len(speech)+guard].astype(float)
    pos=correlate(window,speech,'valid',method='fft').argmax()-guard
    mixed=window[pos+guard:pos+guard+len(speech)]
    match=np.corrcoef(mixed, speech)[0,1]
    delta=(pos*1000/v.RATE)
    positions.append(abs(delta));checks.append(match)
    print(f'{ix+1:02d} {start:.2f}s - {start+b-a:.2f}s: {delta:+.2f}ms, waveform match {match:.4f}')
    # The stereo mix includes the city sounds and the low boom at 14.6 s.
    # Match centre dialogue to the dry take, including the quiet last line.
    assert abs(delta)<1.5 and match>.90
print(f'PASS {len(lines)} lines = {len(x)/v.RATE}s. Largest shift {max(positions):.2f} ms. Minimum match {min(checks):.4f}')
