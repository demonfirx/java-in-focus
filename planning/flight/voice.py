"""Optional re-render of the radio dialogue. Requires Piper, en_US-john-medium, ffmpeg and SciPy."""
from pathlib import Path
import tempfile,sys,subprocess,numpy as np,json,wave
from scipy.signal import butter,sosfilt
D=Path(__file__).resolve().parent
W=D.parents[1]/'build/speech'
W.mkdir(exist_ok=True,parents=True)
working=tempfile.TemporaryDirectory(dir=W)
W=Path(working.name)
piper,model,ffmpeg=sys.argv[1:]
lines=json.loads((D/'lines.json').read_text(encoding='utf-8-sig'))
def say(x):
    return x.replace('SCBD','S C B D').replace('Odie','Oh-dee').replace('Melawai','Meh lah why').replace('Fatahillah','Fah tah heel lah').replace('Istora','Iss toh rah').replace('Kota Tua','Koh tah too ah').replace('MRT','Em ar tee,').replace('Blok M','Block M')
subprocess.run([piper,'--model',model,'--output_dir',str(W),'--length_scale','1.01'],input='\n'.join(say(x)for t,end,x in lines)+'\n',text=True,check=True,capture_output=True)
sr=22050
rng=np.random.default_rng(31)
n=int(sr*62.3);t=np.arange(n)/sr
a=np.zeros(n)
def band(x,*f):return sosfilt(butter(2,f,btype='bandpass',fs=sr,output='sos'),x)
def shape(x):return x/max(.0001,np.max(np.abs(x)))
for (start,end,line),wav in zip(lines,sorted(W.glob('*.wav'))[-len(lines):],strict=True):
    with wave.open(str(wav)) as b: x=np.frombuffer(b.readframes(b.getnframes()),'<i2')/32768
    valid=np.where(abs(x)>.009)[0]
    x=x[max(0,valid[0]-520):valid[-1]+420]
    k=int(sr*start)
    frames=min(len(x),int(sr*(end-start)))
    if len(x)>frames:
        x=np.frombuffer(subprocess.run([ffmpeg,'-v','error','-f','f64le','-ar',str(sr),'-i','pipe:0','-af',f'atempo={len(x)/frames:.4f}','-f','f64le','pipe:1'],input=x.tobytes(),stdout=subprocess.PIPE,check=True).stdout,'<f8')
    x=shape(np.tanh(1.85*band(shape(x),98,7020))+.52*x)
    a[k:k+len(x)]=x
    a[k-800:k]+=.013*rng.normal(size=800)*np.hanning(800)
    a[k+1660:k+1660+len(x)]+=.09*x
rain=band(rng.normal(size=n),1300,8200)
wind=shape(band(rng.normal(size=n),37,253))
a+=rain*.022+wind*.078
for tau in [2.4,4.8,6.4,9,11.5,13.7,15,18,20.3,22,24,26.4,28.4,31.4,34.7,37.6,40,41.7,46.7,51.7,57.6,59.7]:
    a+=np.exp(-abs(t-tau)*6)*(wind*.33+rain*.045)
    k=int(tau*sr)
    a[k:k+350]+=.038*rng.normal(size=350)
for tau in (6.4,35.2):
    dt=t-tau
    a+=np.exp(-np.square(dt-1)*.21)*(.18*wind+.09*np.sin(61*dt)**14*shape(band(rng.normal(size=n),54,1500)))
# Train bogies, steel wheels, the blackout relay and the last few keystrokes.
def burst(tau,span,decay,level,lo,hi):
    i=int(tau*sr)
    dt=np.arange(min(int(sr*span),n-i))/sr
    noise=shape(band(rng.normal(size=len(dt)),lo,hi))
    a[i:i+len(dt)]+=level*noise*np.exp(-decay*dt)*np.minimum(1,dt*900)
for start,end,period in [(6.3,9.1,.37),(31.45,37.52,.286)]:
    for tick in np.arange(start,end,period):
        for delay in (0,.069):
            burst(tick+delay,.2,18,.12,70,810)
    a+=shape(band(rng.normal(size=n),63,304))*np.clip(np.minimum(t-start,end-t)*2,0,1)*.16
for tau in [46.56,46.69,46.83]:burst(tau,.35,17,.24,180,2580)
for tau in (53.77,54.01,54.14,54.56,55.04,55.14,55.36,55.75,56.14,56.52,56.78,57.52):
    burst(tau,.049,120,.17,620,6100);burst(tau+.014,.09,52,.11,160,455)
a*=np.clip(np.minimum(t,62.3-t)*2,0,1)
subprocess.run([ffmpeg,'-v','error','-f','f64le','-ar',str(sr),'-i','pipe:0','-map_metadata','-1','-b:a','128k','-y',str(D/'radio.mp3')],input=shape(a).tobytes(),check=True)
