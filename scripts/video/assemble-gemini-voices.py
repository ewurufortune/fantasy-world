import json,pathlib,subprocess,wave
import numpy as np
import imageio_ffmpeg
root=pathlib.Path('output/essential-popstar-2/gemini-scenes/say-it-was-your-idea')
ff=imageio_ffmpeg.get_ffmpeg_exe();rate=24000;parts=[];timing=[]
voices=['Charon','Kore','Algieba','Kore','Achernar','Kore','Achernar']
for i,voice in enumerate(voices):
 src=root/f'voice-{i}.wav';dst=root/f'normalized-{i}.wav'
 subprocess.run([ff,'-y','-v','error','-i',str(src),'-ar',str(rate),'-ac','1','-c:a','pcm_s16le',str(dst)],check=True)
 with wave.open(str(dst)) as w:a=np.frombuffer(w.readframes(w.getnframes()),dtype=np.int16)
 # Retain a breath of room around each performance, removing only excess silence.
 active=np.where(abs(a.astype(float))>180)[0]
 assert len(active)>rate*.1,f'Empty voice {i}'
 a=a[max(0,active[0]-int(.08*rate)):min(len(a),active[-1]+int(.16*rate))]
 # Gentle per-take peak matching; final soundtrack has its own limiter.
 peak=max(abs(a.astype(float)));a=(a.astype(float)*min(2.5,24500/peak)).astype(np.int16)
 duration=len(a)/rate;timing.append({'duration':duration,'voice':voice,'provider':'Google AI Studio / Gemini 3.8 Flash TTS'})
 parts.extend([np.zeros(int(.25*rate),dtype=np.int16),a,np.zeros(int(.55*rate),dtype=np.int16)])
 print(i,voice,round(duration,2),flush=True)
parts.append(np.zeros(rate*8,dtype=np.int16))
with wave.open(str(root/'dialogue.wav'),'wb') as w:w.setnchannels(1);w.setsampwidth(2);w.setframerate(rate);w.writeframes(np.concatenate(parts).tobytes())
(root/'voice-timing.json').write_text(json.dumps(timing,indent=2))
