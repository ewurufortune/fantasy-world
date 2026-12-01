import json,subprocess,wave,os
import numpy as np
import imageio_ffmpeg
out='output/essential-popstar-2/voiced-scenes/say-it-was-your-idea'
ff=imageio_ffmpeg.get_ffmpeg_exe();story=json.load(open(out+'/script.json'));timing=[];parts=[];rate=24000
for i,b in enumerate(story['beats']):
 if b.get('stage'):parts.append(np.zeros(rate*4,dtype=np.int16));continue
 path=out+'/voice-'+str(i)
 subprocess.run(['say','-v',b['voice'],'-r','165','-o',path+'.aiff',b['line']],check=True)
 subprocess.run([ff,'-y','-v','error','-i',path+'.aiff','-ar',str(rate),'-ac','1',path+'.wav'],check=True)
 with wave.open(path+'.wav') as w:audio=np.frombuffer(w.readframes(w.getnframes()),dtype=np.int16)
 dur=len(audio)/rate;timing.append({'duration':dur,'voice':b['voice']});parts.extend([np.zeros(int(.25*rate),dtype=np.int16),audio,np.zeros(int(.55*rate),dtype=np.int16)])
 print('Voice',i+1,round(dur,2),flush=True)
parts.append(np.zeros(rate*4,dtype=np.int16))
with wave.open(out+'/dialogue.wav','wb') as w:w.setnchannels(1);w.setsampwidth(2);w.setframerate(rate);w.writeframes(np.concatenate(parts).tobytes())
json.dump(timing,open(out+'/voice-timing.json','w'))
