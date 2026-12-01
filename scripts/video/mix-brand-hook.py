from pathlib import Path
import subprocess,wave,json
import numpy as np
import imageio_ffmpeg
root=Path(__file__).resolve().parents[2]
out=root/'output/essential-popstar-2/your-name-your-label'
ff=imageio_ffmpeg.get_ffmpeg_exe()
with wave.open(str(out/'gemini-hook.wav')) as w:
 rate=w.getframerate(); audio=np.frombuffer(w.readframes(w.getnframes()),dtype=np.int16)
active=np.where(np.abs(audio.astype(float))>160)[0]
assert len(active)>rate*.5,'Voice recording has no usable speech'
audio=audio[max(0,active[0]-int(.08*rate)):min(len(audio),active[-1]+int(.2*rate))]
with wave.open(str(out/'gemini-hook-trimmed.wav'),'wb') as w:
 w.setnchannels(1);w.setsampwidth(2);w.setframerate(rate);w.writeframes(audio.tobytes())
duration=len(audio)/rate; duck_end=duration+.25; ramp_end=duck_end+1.0
filter=(f"[0:a]volume='if(lt(t,{duck_end}),0.20,if(lt(t,{ramp_end}),0.20+0.80*(t-{duck_end}),1))':eval=frame[music];"
        "[1:a]loudnorm=I=-16:TP=-2:LRA=7,adelay=100|100[voice];"
        "[music][voice]amix=inputs=2:duration=first:normalize=0,alimiter=limit=0.95:level=false[a]")
dest=out/'Essential-Popstar-2-Your-Name-Your-Label-Voiced.mp4'
subprocess.run([ff,'-y','-v','error','-i',str(out/'Essential-Popstar-2-Your-Name-Your-Label-v2.mp4'),'-i',str(out/'gemini-hook-trimmed.wav'),'-filter_complex',filter,'-map','0:v:0','-map','[a]','-c:v','copy','-c:a','aac','-b:a','192k','-ar','48000','-t','40','-movflags','+faststart',str(dest)],check=True)
subprocess.run([ff,'-v','error','-i',str(dest),'-f','null','-'],check=True)
(out/'voice-hook.json').write_text(json.dumps({'text':'Why stop at being a pop star? Create your own beauty brand in Essential Popstar 2.','provider':'Gemini 3.8 Flash TTS via Google AI Studio','voice':'Fola','voiceDuration':duration,'videoDuration':40,'musicDuckUntil':ramp_end},indent=2))
print('Voice duration',duration,'Video checked:',dest)
