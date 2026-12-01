"""Procedural stereo sweeps timed to the release trailer's camera transitions."""
import numpy as np
import wave
from pathlib import Path
sr=44100;dur=29;x=np.zeros((sr*dur,2));rng=np.random.default_rng(47)
for n,cut in enumerate([0,2.53,4.61,6.09,8.73,11.99,14.05,18.17,21.11,23.93]):
 t0=cut+.15 if cut else 0
 duration=.38;nframes=int(duration*sr);t=np.arange(nframes)/sr
 noise=np.convolve(rng.normal(size=nframes),np.ones(6)/6,'same')
 env=np.sin(np.pi*t/duration)**2;s=.13*noise*env+.05*np.sin(2*np.pi*(160*t+600*t*t))*env
 start=max(0,int((t0-.19)*sr));count=min(nframes,len(x)-start)
 pan=np.linspace(0,1,nframes) if n%2 else np.linspace(1,0,nframes)
 x[start:start+count,0]+=s[:count]*np.sqrt(1-pan[:count]);x[start:start+count,1]+=s[:count]*np.sqrt(pan[:count])
 nt=int(.2*sr);tt=np.arange(nt)/sr;th=.11*np.sin(2*np.pi*(75*tt-100*tt*tt))*np.exp(-tt*24)
 a=int(t0*sr);x[a:a+nt]+=th[:,None]
p=Path(__file__).resolve().parents[2]/'output/essential-popstar-2/release-rush/transition-sound.wav';p.parent.mkdir(parents=True,exist_ok=True)
with wave.open(str(p),'wb') as w:
 w.setnchannels(2);w.setsampwidth(2);w.setframerate(sr);w.writeframes((np.clip(x,-1,1)*32767).astype('<i2').tobytes())
print(p)
