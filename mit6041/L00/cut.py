"""Cut a silent 60 fps trailer from the reading editions in the working directory."""
from pathlib import Path
import json
import subprocess as sp
import sys

D = Path.cwd()

def source(n):
    return D / f'L{n:02}.mp4'

def timeline():
    data = json.loads(Path(__file__).with_name('timeline.json').read_text(encoding='utf-8'))
    return data['voice'], data['pages'], data['shots']

def fr(s):
    return round(60*s)

import av, numpy as np
def ff(*args,**kw):
 return sp.run(['ffmpeg','-v','error','-nostdin','-y','-xerror','-filter_threads','1','-filter_complex_threads','1',*args],check=True,**kw)
def endcard():
 layers=['curve','type','series','thanks']
 args=[];filters=['[0:v]format=yuv420p[b0]']
 for j,l in enumerate(layers,1):
  args+=['-threads','1','-loop','1','-framerate','60','-i',l+'.png']
  if j==1:
   fade="trim=end_frame=64,geq=r='r(X,Y)':g='g(X,Y)':b='b(X,Y)':a='alpha(X,Y)*clip((520+T*890-X)/32,0,1)',tpad=stop_mode=clone:stop=380"
  else:fade='fade=in:st=%s:d=0.65:alpha=1'%[0,0,.07,.51,1.03][j]
  filters+=[f'[{j}:v]format=rgba,{fade}[u{j}]',f'[b{j-1}][u{j}]overlay=0:0[b{j}]']
 filters.append('[b4]fade=out:st=6.6:d=0.77[out]')
 ff('-f','lavfi','-i','color=c=black:s=1920x1080:r=60',*args,'-filter_complex',';'.join(filters),'-map','[out]','-frames:v','444','-c:v','libx264','-preset','veryfast','-crf','9','-threads','3','tail.mp4')
def enc(out,w,h,crf):
 return sp.Popen(['ffmpeg','-v','error','-nostdin','-y','-f','rawvideo','-s',f'{w}x{h}','-pix_fmt','yuv420p','-framerate','60','-i','-','-an','-c:v','libx264','-profile:v','high','-preset','veryfast','-crf',str(crf),'-threads','3','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-color_range','tv','-video_track_timescale','90000','-movflags','+faststart',out],stdin=sp.PIPE)
def yuv(p):
 return ff('-threads','1','-i',p,'-vf','scale=1920:180:out_color_matrix=bt709:out_range=tv,format=yuv420p','-frames:v','1','-f','rawvideo','-threads','1','-',stdout=sp.PIPE).stdout
def layer(a,bar):
 for plane,s,shape,offset in [(0,900,(180,1920),0),(1,450,(90,960),345600),(2,450,(90,960),432000)]:
  target=(a[:1080] if plane==0 else a[1080+(plane-1)*270:1080+plane*270].reshape(540,960))
  target[s:]=np.frombuffer(bar,dtype='uint8',count=shape[0]*shape[1],offset=offset).reshape(shape)
def get(reader,t):
 for im in reader:
  f=round(im.pts*im.time_base*60)
  if f==t:return im
  if f>t:raise ValueError((f,t))
 raise ValueError(('missing',t))
def shot(row,selected):
 l,r,i,x,y,tag=row
 src=source(i) if i else D/'tail.mp4'
 if tag=='table':src=D/'table.mp4';x=0;y=r-l
 with av.open(src) as f:
  v=f.streams.video[0];v.codec_context.thread_count=2
  f.seek(int((x/60)/v.time_base),stream=v)
  reader=f.decode(v)
  for now in selected:
   t=x+(now-l)*(y-x)//(r-l)
   im=get(reader,t)
   a=im.to_ndarray()
   yield now,a
def prep():
 if not Path('table.mp4').is_file():
  ff('-threads','1','-ss','1765.36666667','-i',source(9),'-vf',"crop=1240:582:0:242,setpts=(PTS-STARTPTS)*552/824,fps=60,scale=1920:900:flags=lanczos,pad=1920:1080:0:0:black",'-frames:v','552','-an','-sn','-map_chapters','-1','-threads','3','-c:v','libx264','-preset','veryfast','-crf','9','table.mp4')
 if not Path('tail.mp4').is_file():endcard()
def run(mode):
 clips,cues,rows=timeline()
 cards=[yuv(f'card{j}.png') for j in range(len(cues))];black=yuv('blank-card.png') if Path('blank-card.png').exists() else b'\x10'*345600+b'\x80'*172800
 preview=mode=='preview'
 if preview:
  folder=Path('preview');folder.mkdir(exist_ok=True)
  points=set(fr(t) for t in [.4,4.3,8.65,9.95,14.9,18.1,18.9,22,26.7,31,35.6,38.5,41.4,43,47.8,54.7,56.9,58.95,61.3,64.87,66.9,68,71.25,75.55,79.65,82.2,86])
 else:
  clean=enc('picture.mp4',1920,1080,13);hard=enc('reading.mp4',1920,1080,14)
 for row in rows:
  l,r,i,x,y,tag=row
  print(tag,l,r,flush=True)
  for frame,a in shot(row,[t for t in range(l,r) if not preview or t in points]):
   # Taper out the last classroom frame under the end credit.
   if tag=='teacher' and frame>=r-20:
    opacity=(r-frame-1)/20
    for plane,blackpoint in [(a[:1080],16),(a[1080:],128)]:
     plane[:]=np.rint(plane*opacity+blackpoint*(1-opacity))
   if not preview:clean.stdin.write(memoryview(a))
   if i:
    card=next((cards[j] for j,(p,q,*_) in enumerate(cues) if p<=frame<q),black)
    layer(a,card)
   if preview:
    ff('-f','rawvideo','-pix_fmt','yuv420p','-s','1920x1080','-i','-','-vf','scale=in_color_matrix=bt709','-frames:v','1','-threads','1',folder/f'{frame:04}.png',input=a.tobytes())
   else:hard.stdin.write(memoryview(a))
 if not preview:
  for p in [clean,hard]:
   p.stdin.close();assert p.wait()==0

if __name__ == '__main__':
    if len(sys.argv) != 2 or sys.argv[1] not in ('preview', 'render'):
        raise SystemExit('Usage: python cut.py preview | render')
    prep()
    run(sys.argv[1])
