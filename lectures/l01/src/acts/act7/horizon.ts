import {mix} from '../../stage';
import {knife} from '../../scenes/bench';
import {P,Clock,Stage,left,right,hit,ramp,term,mono,formula,chip,brace} from './instruments';

// An exact 4:1 slice from the lecture's "the quick brown fox". This is the
// number of dense attention scores, not the cost of the whole Transformer.
const pieces=['the',' quick',' brown',' '],bytes=[...pieces.join('')];
const display=(s:string)=>s.replaceAll(' ','␣');
export function byteCost(g:Stage,b:Clock){
  const f=b.frame,c=b.row.cues, x=left,top=215,pitch=78;
  const stretchFrames=38;
  const lifted=hit(b,'remove',40),preview=hit(b,'raw'),spread=hit(b,'stretch',stretchFrames);
  term(g,'序列长度 · Length',x,106,40);
  mono(g,'the quick brown␣',x+585,108,35,1,P.white);
  const knifeX=right-100,knifeY=276;
  term(g,'Tokenizer',knifeX,106,33,P.gold,1,'center');
  g.rect([knifeX-46,knifeY-96,92,192],P.gold,2,lifted,true,true);
  knife(g,knifeX,knifeY-30*lifted,1-lifted);
  const flash=(1-hit(b,'fourfold',47))*preview;
  const ns=pitch*4,ws=pitch*16;
  const yy=top+58;
  // Move empty token shells; reveal bytes only once every seam is on the byte grid.
  const opening=1-ramp(f,c.stretch-15,15);
  const cellAlpha=ramp(f,c.stretch+stretchFrames,22);
  let at=0;
  pieces.forEach((s,i)=>{
    const w=mix(pitch,pitch*s.length,spread),xx=x+mix(i*pitch,at*pitch,spread);
    g.glass([xx+2,top,w-4,83],P.green,1-cellAlpha);
    mono(g,display(s),xx+w/2,top+40,Math.max(20,Math.min(30,Math.floor((pitch-8)/(.604*s.length)))),opening);
    at+=s.length;
  });
  for(const [i,s] of bytes.entries()){
    const xx=x+i*pitch;
    if(cellAlpha){
      chip(g,[xx+2,top,pitch-4,83],display(s),P.lightCyan,cellAlpha,32,s.charCodeAt(0),cellAlpha);
    }
  }
  brace(g,x+2,yy+48,mix(ns,ws,spread)-4,spread>.5?P.lightCyan:P.green,1);
  formula(g,spread>.53?'4N = 16':'N = 4',x+mix(ns,ws,spread)/2,yy+103,35,spread>.53?P.lightCyan:P.green);
  if(flash)mono(g,'0 … 255',x+718,yy-10,38,flash,P.lightCyan);
  if(spread>.97)mono(g,'0 … 255',knifeX,yy+124,27,cellAlpha,P.lightCyan);

  term(g,'注意力 · Attention',x,460,39);
  const mx=x+2,my=529,step=19.3;
  const expand=hit(b,'quadratic',60),side=4+12*expand;
  for(let j=0;j<16;j++)for(let k=0;k<16;k++){
    const v=Math.min(1,Math.max(0,side-Math.max(j,k)));
    if(v>0)g.data([mx+k*step,my+j*step,step-1.7,step-1.7],k<4&&j<4?P.cyan:P.coral,v);
  }
  const tx=x+358;
  g.tex('N \\times N',tx,my+35,39,'formula',{color:P.cyan,a:1,align:'left'});
  g.tex('4N \\times 4N',tx,my+113,39,'formula',{color:P.coral,a:expand,align:'left'});
  formula(g,'16×',tx,my+217,72,P.gold,hit(b,'sixteen'),'left');

  const fx=x+772,fly=785,fl=hit(b,'flops',28);
  term(g,'均摊算力 · Dense FFN',fx,460,38,P.orange);
  const bx=fx+16,d=57,pos=[0,1,2,3,4,5,6,7,8,9,10];
  g.line([bx-9,fly+2,bx+11*d,fly+2],P.axis,2,1,false,true);
  pos.forEach(i=>{
    const active=ramp(f,c.flops+i*2,18),on=.18+.82*active;
    g.data([bx+i*d,fly-136,d-9,136],P.orange,on);
  });
  const trivial=hit(b,'trivial'),hard=hit(b,'reason');
  brace(g,bx+2*d,fly+13,2*d-11,P.lightCyan,trivial);
  mono(g,'q → u',bx+3*d-5,fly+58,28,trivial,P.lightCyan);
  brace(g,bx+8*d,fly+13,3*d-11,P.gold,hard);
  term(g,'推理 · Reasoning',bx+9.5*d-7,fly+60,27,P.gold,hard,'center');
  g.line([bx-6,fly-143,bx+11*d-6,fly-143],P.white,1.4,fl,false,true,true);
}

const lineage=[['ByT5','2022','byt5'],['MegaByte','2023','mega'],['BLT','2024','blt'],['H-Net','2025','hnet']] as const;
const streams=[
  {name:'UTF-8',ink:P.cyan,chars:[...'the quick br'],parts:[4,5,2,1],cue:'bytes'},
  {name:'Pixels',ink:P.purple,chars:[...'000011122211'],parts:[4,3,3,2],cue:'pixels'},
  {name:'DNA',ink:P.green,chars:[...'AAAACGGTTTAC'],parts:[4,1,2,3,1,1],cue:'dna'},
];
export function architectures(g:Stage,b:Clock){
  const f=b.frame,c=b.row.cues,top=151;
  term(g,'无分词探索 · Byte Models',left,76,38);
  g.line([left,top,right,top],P.axis,2,1,true,true);
  lineage.forEach(([name,year,key],i)=>{
    const xx=left+135+i*377,a=hit(b,key,20);
    g.dot(xx,top,7,P.lightCyan,.27+.73*a,true);
    mono(g,year,xx,top-33,25,.35+.65*a,P.lightCyan);
    term(g,name,xx,top+51,37,P.white,.36+.64*a,'center');
    if(a)g.line([xx-50,top,xx+50,top],P.lightCyan,3,a,false,true);
  });
  const rx=left+122,dx=39,ox=1014,od=45, gx=884;
  const dyn=hit(b,'hnet',53),universal=hit(b,'inside',55),adaptive=hit(b,'adaptive',39);
  term(g,'原始信号 · Input',left,296,32);
  term(g,'序列抽象 · Abstraction',ox,296,33,P.lightCyan);
  term(g,'计算 · Compute',right+5,296,31,P.green,1,'right');
  for(const [r,{name,ink,chars,parts,cue}] of streams.entries()){
    const cy=400+r*142,spoke=hit(b,cue,24);
    const a=r===0?1:.20+.8*Math.max(spoke,universal*.45);
    term(g,name,left,cy,30,ink,a);
    for(let j=0;j<chars.length;j++){
      const sx=rx+j*dx,ch=chars[j];
      if(r===1){
        // Raw pixel intensities: a flat field, a bright edge and a return.
        const alpha=[.30,.62,1][Number(ch)];
        g.data([sx+1,cy-14,dx-3,28],ink,a*alpha);
      }else mono(g,display(ch),sx+dx/2,cy,35,a,P.white);
      g.line([sx+1,cy+34,sx+dx-2,cy+34],ink,2.3,a,false,true);
    }
    const stageCut=f<c.mega?Array(12).fill(1) as number[]:f<c.blt?[4,4,4]:parts;
    const show=.25+.75*Math.max(hit(b,'byt5'),universal);
    let at=0;
    stageCut.forEach((n,k)=>{
      const x=ox+at*od,w=n*od,lit=show*a;
      // Distinct chunks, not a claim about the learned model's byte-by-byte predictions.
      g.glass([x+2,cy-30,w-4,60],ink,lit);
      if(r===1){
        for(let j=0;j<n;j++)g.line([x+(j+.5)*od,cy+9,x+(j+.5)*od,cy-2-Number(chars[at+j])*5],P.white,3,lit);
      }else if(r===2||r===0){
        const v=display(chars.slice(at,at+n).join(''));mono(g,v,x+w/2,cy,30,lit);
      }
      if(adaptive){
        // One downstream read per abstracted patch; short patches pack reads densely.
        g.line([x+w/2,cy+33,x+w/2,cy+51],P.green,2,adaptive);
        g.dot(x+w/2,cy+58,4,P.green,adaptive,true);
      }
      at+=n;
    });
    g.line([rx+dx*12+9,cy,gx-42,cy],ink,2,a,true,true);
    g.line([gx+41,cy,ox-12,cy],P.gold,2,a,true,true);
    g.glass([right-74,cy-31,75,62],P.green,.20+.80*adaptive);
    formula(g,String(stageCut.length),right-37,cy,36,P.white,.20+.80*adaptive);
  }
  g.path([[gx-29,334],[gx-15,441],[gx-15,656],[gx-29,743]],P.gold,3,.56+.44*dyn,true);
  g.path([[gx+29,334],[gx+15,441],[gx+15,656],[gx+29,743]],P.gold,3,.56+.44*dyn,true);
  const mechanism=f<c.mega?'Bytes':f<c.blt?'Fixed patches':f<c.hnet?'Entropy':'Learned boundaries';
  term(g,mechanism,gx,805,32,P.gold,.65+.35*dyn,'center');
  term(g,'自适应计算 · Adaptive Compute',right,804,32,P.green,adaptive,'right');
}
