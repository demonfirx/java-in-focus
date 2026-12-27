"""Seeded stereo effects. All times are seconds on the same clock as story.js."""
import json
from pathlib import Path

import numpy as np
from scipy.signal import butter, sosfilt

CUES = json.loads(Path(__file__).with_name("cues.json").read_text(encoding="utf8"))


def effects(rate, n):
    rng = np.random.default_rng(31)
    mix = np.zeros((n, 2))
    t = np.arange(n)/rate

    def noise(lo, hi, length):
        filt = butter(2, (lo, hi), btype="bandpass", fs=rate, output="sos")
        data = sosfilt(filt, rng.standard_normal(length))
        return data / max(.0001, np.std(data))

    def add(at, x, pan=0.):
        # Equal power panning, with either a fixed position or a moving source.
        i = round(at*rate)
        theta = (1+pan)*(np.pi/4)
        mix[i:i+len(x), 0] += x*np.cos(theta)
        mix[i:i+len(x), 1] += x*np.sin(theta)

    def hit(at, level, lo, hi, decay, pan=0.):
        dt = np.arange(round(rate*5.3/decay))/rate
        env = np.exp(-decay*dt)*np.minimum(1, dt*1550)
        add(at, level*noise(lo, hi, len(dt))*env, pan)

    # Continuous outdoor room tone fills the radio gates in the original.
    weather = np.interp(t,[0, 6, 9, 14, 22, 28.2, 28.75, 41.43, 42, 46.67, 47.07, 51, 53, 57.75, 58.5, 62.3],
                        [.8, 1, .84, 1, .77, .69, .01, .01, .86, .8, .08, .16, .04, .04, .77, .51])
    for ch in (0,1):
        mix[:,ch] += weather*(.008*noise(1100,8830,n) + .011*noise(205,1280,n))
        mix[:,ch] += .007*noise(51,215,n)*(.1+weather)
    for i, at in enumerate(CUES["passes"]):
        dt = np.arange(round(.84*rate))/rate - .42
        cross = np.tanh(dt*6)
        env = (1-cross**2)**1.4
        wet = noise(145,1140,len(dt))*.025 + noise(1800,5200,len(dt))*.008
        air = wet + .033*noise(33,148,len(dt))
        add(at-.42, air*env*(.51 if at==51.81 else 1.), (.81 if i%2 else -.81)*cross)

    # Wheel pairs, a bogie thump and a travelling band of flange noise.
    for a,b,period in [(6.3,9.1,.37),(31.45,37.52,.286)]:
        dt = np.arange(round((b-a)*rate))/rate
        env = np.clip(np.minimum(dt,b-a-dt)*3,0,1)
        pan = (-.17 if a < 10 else .036) + .035*np.sin(dt*3.7)
        add(a, env*(noise(47,215,len(dt))*.033 + noise(372,870,len(dt))*.008), pan)
        for tick in np.arange(a,b-.13,period):
            for delay in (0,.069):
                p = (-.21 if a < 10 else .06) + (.04 if delay else -.04)
                hit(tick+delay, .042, 67, 378, 19, p)
                hit(tick+delay, .012, 875, 2500, 46, p)
    for at,pan in ((28.70,-.58),(30.72,.59)):
        hit(at,.038,1600,7130,4.9,pan)
        hit(at+.115,.07,92,641,17,pan)
    # Reinforce the locator at the exact instants of the reference scanner.
    for at in [10.68, 11.26, 11.91, 12.49, 13.08, 13.65]:
        hit(at,.027,73,360,32,-.26)
        hit(at+.03,.011,900,3300,21,-.22)
    # The first pair is reflected in a puddle. The carriage has its own beeps.
    for location in ("puddle","glass","carriage"):
        for i,at in enumerate(CUES[location]):
            p = {"puddle":.08, "glass":.45, "carriage":.13*(-1)**i}[location]
            hit(at,.035,920,3900,87,p)
            if location != "carriage":
                dt = np.arange(round(rate*.123))/rate
                env = np.minimum(1,dt*785)*np.exp(-32*dt)
                ping = np.sin(2*np.pi*(1840*dt-930*dt**2))
                add(at, (.105 if location == "puddle" else .078)*env*ping,p)
                add(at+.061, .018*env*ping,-p)
            if location == "puddle":
                hit(at+.021, .052, 241, 613, 28, -.18)
    for at in CUES["tunnel"]:
        hit(at,.054,39,122,9)
        for i in range(1,5):
            hit(at+i*.082,.027*.69**i,124,1110,13,.78*(-1)**i)
    for i,at in enumerate(CUES["power"]):
        hit(at,.084,180,2580,23,(i-1)*.63)
        hit(at,.048,1800,7100,120,(i-1)*.65)
    hit(CUES["power"][-1],.108,35,120,7)
    # Small key-down and key-up transients over the return to the desk.
    for i,at in enumerate(CUES["keys"]):
        p = -.17 if i%2 else .23
        hit(at,.049,610,6400,110,p)
        hit(at+.012,.036,190,515,52,p)
        hit(at+.048,.02,945,2630,87,p)
    for at in CUES["storm"]:
        hit(at,.042,33,136,4.1)
    for at in CUES["logo"]:
        hit(at,.049,1250,3850,85)
        hit(at,.042,38,105,9)
    return mix * np.clip(np.minimum(t, n/rate-t)*12,0,1)[:,None]
