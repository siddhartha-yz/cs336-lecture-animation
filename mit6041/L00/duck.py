"""Preview mix: supply your own licensed audio, float PCM at 48 kHz."""
import numpy as np

def smooth(x,w):
 h=np.hanning(w)
 return np.convolve(np.pad(x,(w//2,w//2),mode='edge'),h/h.sum(),'valid')
def gain(db):return 10**(db/20.)
def db(y):return 10*np.log10(y+1e-13)


def mix_trailer(dry, music):
    """Return a stereo mix and gain in dB every 50 ms. Inputs cover 86.5 s."""
    dur = 5190 * 800
    if dry.shape != (dur,) or music.shape != (dur, 2):
        raise ValueError("Expected 86.5 s of mono speech and stereo music")
    rms=db(np.mean(dry.reshape(-1,2400)**2,axis=1))
    env=np.clip((rms+49)/24,0,1)
    activity=smooth(np.max(np.lib.stride_tricks.sliding_window_view(np.pad(env,(6,4),'edge'),11),axis=1),19)
    t=np.arange(len(env))*.05
    musicdb=db(smooth(np.mean(music.reshape(-1,4800)**2,axis=1),89))
    curve=np.interp(t,[0,1.5,7,9,10.5,14.9,16.9,17.8,19.42,21.1,23.8,25.75,28.5,37,39.5,41,43,52,55.3,57,59,68,70.5,75,78.4,80.25,84.0,85.6,86.5],[-27,-29,-30,-29,-32,-32,-35,-50,-52,-40,-34,-28,-30,-31,-30,-25,-31,-31,-29,-24,-29,-28,-32,-32,-31,-24,-23,-31,-73])
    level=curve-7.1*activity-np.clip(musicdb,-23,-12)
    level=smooth(level,9)
    music=music*np.interp(np.arange(dur),np.arange(len(t))*2400,gain(level))[:,None]
    mix=music+dry[:,None]
    if np.max(np.abs(mix)) >= .96:
        raise ValueError("Insufficient headroom: check input levels")
    return mix, level
