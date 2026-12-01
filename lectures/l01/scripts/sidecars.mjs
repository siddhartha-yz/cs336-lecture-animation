import {readFileSync,mkdirSync,writeFileSync} from 'node:fs';
import {historical,pictureFrames,selectEdit} from '../src/edits.mjs';
import {join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';

const assHead=`[Script Info]
ScriptType: v4.00+
PlayResX: 1920
PlayResY: 1080
ScaledBorderAndShadow: yes

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Chinese,Noto Serif CJK SC,64,&H00F4F4F4,&H00F4F4F4,&H00000000,&H00000000,-1,0,0,0,100,100,0,0,1,1.6,0,2,96,96,52,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
`;
const pad=(v,n)=>String(v).padStart(n,'0');
const halfEven=(n,d)=>{
  const q=Math.floor(n/d),r=n-q*d;
  return 2*r===d?q+(q%2):q+(Number(2*r>d));
};
const split=(n,d)=>[Math.floor(n/d),n%d];
function clock(frame,fps,ass=false){
  const unit=ass?100:1000;
  // ASS time steps sit between the preceding frame and each visible boundary.
  const t=ass?halfEven(Math.max(0,2*frame-1)*unit,2*fps):Math.floor(frame*unit/fps);
  const [h,r]=split(t,3600*unit);
  const [m,q]=split(r,60*unit);
  const [s,f]=split(q,unit);
  return ass?`${h}:${pad(m,2)}:${pad(s,2)}.${pad(f,2)}`:`${pad(h,2)}:${pad(m,2)}:${pad(s,2)},${pad(f,3)}`;
}
const brief=(frame,fps)=>{
  const [m,s]=split(halfEven(frame*1000,fps),60000);
  const [a,b]=split(s,1000);
  return `${pad(m,2)}:${pad(a,2)}.${pad(b,3)}`;
};
const ff=(s)=>s.replaceAll('\n',' ').replace(/[;#=\\]/g,'\\$&');
const ass=(s)=>s.replaceAll('{','｛').replaceAll('}','｝').replaceAll('\\','＼').replaceAll('\n','\\N');
const csv=(v)=>/[,"\r\n]/.test(String(v))?'"'+String(v).replaceAll('"','""')+'"':String(v);
const rememberTable=(lines)=>lines.map(r=>r.map(csv).join(',')).join('\r\n')+'\r\n';
export const captionAss=(captions,fps)=>assHead+captions.map(([a,b,t])=>
  `Dialogue: 0,${clock(a,fps,true)},${clock(b,fps,true)},Chinese,,0,0,0,,${ass(t)}\n`).join('');

export const readClock=file=>JSON.parse(readFileSync('src/data/'+file+'.json','utf8'));
export const readCut=edition=>selectEdit(readClock(historical(edition)?'zh-review':'cut'),edition);

export function writeSidecars(cut,dir,{guide=false}={}){
  const chapters=[],captions=[],scenes=[],caseIndex=[];
  let at=0;
  for(const row of cut.scenes){
    const frames=pictureFrames(row);
    if(row.chapter)chapters.push([at,row.chapter]);
    for(const item of row.examples??[])caseIndex.push([at+row.cues[item.cue],item.title]);
    scenes.push([row.id,brief(at,cut.fps),row.title??row.chapter??'片头或章卡',frames]);
    let end=0;
    for(const [from,to,text] of row.captions){
      if(from<end||to>frames||from>=to||!text)throw Error(`字幕超出镜长或重叠：${row.id}`);
      captions.push([at+from,at+to,text]);end=to;
    }
    at+=frames;
  }
  const {fps,title}=cut;
  const srt=captions.map(([a,b,t],i)=>`${i+1}\n${clock(a,fps)} --> ${clock(b,fps)}\n${t}`).join('\n\n')+'\n';
  const assText=captionAss(captions,fps);
  const ffm=[';FFMETADATA1',`title=${ff(title)}`,...chapters.flatMap(([a,name],i)=>
    ['[CHAPTER]',`TIMEBASE=1/${fps}`,`START=${a}`,`END=${chapters[i+1]?.[0]??at}`,`title=${ff(name)}`])].join('\n')+'\n';
  mkdirSync(dir,{recursive:true});
  const write=(name,text)=>writeFileSync(join(dir,name),text);
  write('captions.srt',srt);write('captions.ass',assText);write('chapters.ffmeta',ffm);
  if(guide){
    write('镜表.csv','\ufeff'+rememberTable([['镜号','绝对入点（分:秒.毫秒）','内容','帧数'],...scenes]));
    const marks=(list)=>list.map(([t,name])=>`${brief(t,fps).replace(/\.\d{3}$/,'')}  ${name}`).join('\n')+'\n';
    write('章节.txt',marks(chapters));write('数值算例.txt',marks(caseIndex));
  }
  return {frames:at,chapters:chapters.length,captions:captions.length};
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const dir=process.argv[2]??'docs';
  const result=writeSidecars(readCut(),dir,{guide:true});
  console.log(dir,result);
}
