"""Replace only the four-second stage shot, then apply the selected music."""
import subprocess
from pathlib import Path
import imageio_ffmpeg
ff=imageio_ffmpeg.get_ffmpeg_exe()
root=Path('output/essential-popstar-2')
for name,music in [('the-stolen-song','catch-it'),('you-sold-my-breakdown','beautiful-you'),('the-replacement','catch-it')]:
 out=root/'drama-trailers-v2'/name
 args=[ff,'-y','-i',str(root/'drama-trailers'/name/(name+'.mp4')),'-i',str(out/'stage.mp4'),'-stream_loop','-1','-i',f'scripts/video/media/{music}.mp3',
 '-filter_complex','[0:v]trim=start=0:end=20,setpts=PTS-STARTPTS[a];[1:v]trim=start=0:end=4,setpts=PTS-STARTPTS[b];[0:v]trim=start=24:end=38,setpts=PTS-STARTPTS[c];[a][b][c]concat=n=3:v=1:a=0[v];[2:a]atrim=duration=38,asetpts=PTS-STARTPTS,volume=0.65,afade=t=in:d=0.25,afade=t=out:st=36:d=2[audio]',
 '-map','[v]','-map','[audio]','-t','38','-r','24','-c:v','libx264','-preset','fast','-crf','18','-pix_fmt','yuv420p','-c:a','aac','-b:a','192k','-movflags','+faststart',str(out/(name+'.mp4'))]
 result=subprocess.run(args,capture_output=True,text=True)
 if result.returncode:raise RuntimeError(result.stderr[-3000:])
 check=subprocess.run([ff,'-v','error','-i',str(out/(name+'.mp4')),'-f','null','-'],capture_output=True,text=True)
 if check.returncode:raise RuntimeError(check.stderr)
 print(name+': assembled and decoded successfully',flush=True)
