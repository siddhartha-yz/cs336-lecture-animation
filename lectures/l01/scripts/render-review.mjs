// Burn captions with the same Remotion edit that Studio and CI display.
// Keep the signed audio out of public/ and only publish a checked local MP4.
import {mkdtempSync,mkdirSync,renameSync,rmSync} from 'node:fs';
import {dirname,join,resolve} from 'node:path';
import {spawnSync} from 'node:child_process';
import assert from 'node:assert/strict';
import {readCut} from './sidecars.mjs';
export function renderReview(edition,args){
  const first=edition==='act1';
  if(args.length>2)throw Error('Usage: npm run render:'+edition+' -- [voice-directory] [output.mp4]');
  const voice=resolve(args[0]??'../../local/voice/l01'),out=resolve(args[1]??'../../local/renders/l01/l01-'+edition+'.mp4');
  const cut=readCut(edition),frames=cut.scenes.reduce((n,r)=>n+r.frames,0);
  function run(bin,argv,capture=false){
    const p=spawnSync(bin,argv,{stdio:capture?['ignore','pipe','inherit']:'inherit',encoding:'utf8'});
    if(p.error||p.status!==0)throw p.error??Error(bin+' failed: '+(p.status??p.signal));
    return p.stdout;
  }
  run(process.execPath,[first?'scripts/check-act1.mjs':'scripts/check-act23.mjs',join(voice,'voice-manifest.json')]);
  mkdirSync(dirname(out),{recursive:true});
  const dir=mkdtempSync(join(dirname(out),'.'+edition+'-'));
  try{
    const pcm=join(dir,'dialogue.wav'),video=join(dir,'picture.mp4'),candidate=join(dir,'review.mp4');
    run('python3',['scripts/act1-voice.py',voice,pcm,'--edit',edition]);
    run(process.execPath,['scripts/remotion-local.cjs','render','src/index.ts',first?'Act1':'Act2-3',video,
      '--muted','--codec=h264','--crf=17','--x264-preset=veryfast','--color-space=bt709','--concurrency=8','--log=warn']);
    run('ffmpeg',['-v','error','-nostdin','-i',video,'-i',pcm,'-map','0:v:0','-map','1:a:0',
      '-c:v','copy','-c:a','aac','-b:a','192k','-metadata:s:a:0','language=zho','-movflags','+faststart',candidate]);
    const {streams}=JSON.parse(run('ffprobe',['-v','error','-show_streams','-of','json',candidate],true));
    const [v,a]=streams;
    assert.equal(streams.length,2);
    assert.deepEqual([v.codec_name,v.width,v.height,v.avg_frame_rate,Number(v.nb_frames),Number(v.start_time)],
      ['h264',1920,1080,cut.fps+'/1',frames,0]);
    assert.deepEqual([a.codec_name,a.channels,Number(a.sample_rate),Number(a.start_time)],['aac',1,48000,0]);
    assert.ok(Math.abs(Number(a.duration)-frames/cut.fps)<=.001,'AAC duration / frame clock');
    run('python3',['scripts/act1-voice.py',voice,candidate,'--verify','--edit',edition]);
    renameSync(candidate,out);
    console.log(out+' · '+frames+'f / 1080p60 · 48 kHz mono AAC');
  }finally{rmSync(dir,{recursive:true,force:true});}
}
