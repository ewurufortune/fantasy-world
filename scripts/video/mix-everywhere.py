"""Sound design for object handoffs: chart ticks, notifications, pass tear and arrival."""
from pathlib import Path
import numpy as np,wave
sr=44100;out=np.zeros((34*sr,2));rng=np.random.default_rng(517)
def add(at,s,pan=0):
 start=int(max(0,at)*sr);n=min(len(s),len(out)-start)
 out[start:start+n,0]+=s[:n]*np.sqrt((1-pan)/2);out[start:start+n,1]+=s[:n]*np.sqrt((1+pan)/2)
def chime(at,freq=800,vol=.1,dur=.2,pan=0):
 t=np.arange(int(dur*sr))/sr;s=vol*(np.sin(2*np.pi*freq*t)+.2*np.sin(2*np.pi*freq*2*t))*np.exp(-t*22);add(at,s,pan)
for i,at in enumerate(np.linspace(.3,4,15)):
 chime(at,440+i*45,.10,.08,(i%3-1)*.3)
for i,at in enumerate([4.2,7.2,12.7,13.15,14.5,18]):
 chime(at,720+i*63,.24);chime(at+.08,1080+i*55,.12)
for i,at in enumerate([5.1,6.55,8.05,9.7,11.1,12.4,16.6,20.9,22.6,27.8]):
 dur=.48;t=np.arange(int(dur*sr))/sr;noise=np.convolve(rng.normal(size=len(t)),np.ones(8)/8,'same');s=.28*noise*np.sin(np.pi*t/dur)**2
 add(at,s,(-1 if i%2 else 1)*.5)
for at in [4.2,24.05,29.35]:
 t=np.arange(int(.36*sr))/sr;add(at,.30*np.sin(2*np.pi*(82*t-70*t*t))*np.exp(-t*15))
# Distinct received-message ping, camera shutter, and textured ticket tear.
chime(18,1175,.34,.32);chime(18.13,1568,.26,.36)
for at in [16.67,16.76]:
 t=np.arange(int(.045*sr))/sr;add(at,rng.normal(size=len(t))*.11*np.exp(-t*65))
t=np.arange(int(.29*sr))/sr
add(22.62,rng.normal(size=len(t))*.09*np.sin(np.pi*t/.29)**2*(.3+.7*np.sin(t*140)**2))
p=Path(__file__).resolve().parents[2]/'output/essential-popstar-2/everywhere/motion-sound.wav';p.parent.mkdir(exist_ok=True,parents=True)
with wave.open(str(p),'wb') as f:f.setnchannels(2);f.setsampwidth(2);f.setframerate(sr);f.writeframes((np.clip(out,-1,1)*32767).astype('<i2').tobytes())
print(p)
