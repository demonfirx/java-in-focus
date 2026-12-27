"""Non-musical location and movement effects, timed to route.js at 60 fps."""
from pathlib import Path
import numpy as np
from scipy.signal import butter,sosfilt
from scipy.io.wavfile import write

dest=Path(__file__).resolve().parents[2]/'build/journey'
dest.mkdir(parents=True,exist_ok=True)
rng=np.random.default_rng(207)
rate=48000
t=np.arange(15*rate)/rate
bus=np.zeros((len(t),2))

def air(n,low,high):
    band=butter(3,(low,high),fs=rate,output='sos',btype='bandpass')
    x=sosfilt(band,rng.standard_normal(n))
    return x/np.std(x)

def layer(env,low,high,pan=0):
    sound=air(len(t),low,high)
    for i,dir in enumerate((-1,1)):
        bus[:,i]+=env*(.71*sound+.44*air(len(t),low,high))*np.sqrt(1+pan*dir)

def arc(center,width):
    return np.exp(-((t-center)/width)**2)
def step(start,length):
    x=np.clip((t-start)/length,0,1)
    return x*x*(3-2*x)

# Wet traffic fades beneath the rise. A wide air rush crosses the listener.
layer(.067*(1-step(1.1,3.1)),46,142)
layer(.018*(1-step(1.6,2.7)),420,1860)
layer(.022+.017*arc(7.6,3),180,840)
layer(.065*arc(3.34,1.08),40,178,-.4)
layer(.038*arc(3.15,.84),630,3200,.35*np.tanh(t-3.15))
layer(.038*arc(7.5,2.8),165,510,.58*np.tanh((t-7.5)/2))
layer(.083*arc(11.85,.94),39,146,.2)
layer(.039*arc(11.69,.62),370,1820,-.67*np.tanh(3*(t-11.74)))
layer(.014*step(12,1.5),1080,5200)

def mark(at,amplitude,pan):
    offset=round(at*rate)
    u=t[:int(.42*rate)]
    click=air(len(u),1100,5700)*np.exp(-u*134)+.75*air(len(u),190,590)*np.exp(-u*56)
    snap=click+.36*np.roll(click,640)+.12*np.roll(click,3114)
    bus[offset:offset+len(u)]+=amplitude*snap[:,None]*np.sqrt([1-pan,1+pan])

mark(.47,.11,-.34)
mark(3.34,.119,-.43)
# Range ticks originate from crossings of the distance indicator.
u=np.clip((t-3.34)/(10.77-3.34),0,1)
km=405.39*u*u*(3-2*u)
for d in range(50,401,50):
    mark(t[np.searchsorted(km,d)],.032 if d%100 else .058,(d-200)/345)
mark(10.77,.14,.47)
mark(12.36,.079,.07)
layer(.131*arc(10.85,.111),53,123)
layer(.078*arc(12.38,.18),45,90)
bus*=(step(0,.35)*(1-step(14.22,.78)))[:,None]
bus=.81*np.tanh(2.3*bus)
print('Stereo FX RMS, peak (dBFS)',20*np.log10([np.mean(bus**2)**.5,np.max(abs(bus))]))
write(dest/'flight.wav',rate,np.round(bus*32767).astype('<i2'))
