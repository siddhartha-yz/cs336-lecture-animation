import {P,Stage,type Painter,at,interval,ease,mix,part,brace,byteStrip,label,formula,line} from './instruments';

export const assignment: Painter=(g,b)=>{
  const ready=at(b,'assignment'),arch=at(b,'arch'),count=at(b,'count');
  const xx=770,ww=935;
  // A real worksheet: the left-hand inventory adds up to the P that is
  // substituted on the right. Input/output embeddings are separate.
  const bench=1-at(b,'arch',36);
  label(g,'核算工具 · Ledger tools',215,153,38,P.lightCyan,bench);
  label(g,'参数 · Parameters',215,153,38,P.lightCyan,1-bench);
  // The four instruments arrive with the results already earned earlier:
  // a matrix area, a 2:4 work split, a 2:2:8 memory split and four micro-batches.
  const toolNames=['P','C','H','B'],terms=['d × d','2ND + 4ND','2P + 2P + 8P','4 × b'];
  const deskY=[315,451,555,715],timing=[b.row.cues.open,b.row.cues.tools,b.row.cues.assignment,b.row.cues.arch-100];
  for(let i=0;i<4;i++){
    const yy=deskY[i],t=ease((b.frame-timing[i])/47),origin=285+30*t,col=[P.lightCyan,P.cyan,P.green,P.gold][i];
    const lamp=bench*(.2+.8*t);
    if(i===0)for(let r=0;r<3;r++)for(let k=0;k<3;k++)g.data([origin+k*23,yy-26+r*19,20,16],col,lamp*.88);
    if(i===1){g.data([origin,yy-15,36,30],P.cyan,lamp*.88);g.data([origin+39,yy-15,72,30],P.purple,lamp*.88);}
    if(i===2){let dx=0;[2,2,8].forEach((n,j)=>{g.data([origin+dx,yy-15,n*9,30],[P.cyan,P.green,P.purple][j],lamp*.88);dx+=n*9+2;});}
    if(i===3)byteStrip(g,origin,yy-15,4,28,30,P.orange,lamp);
    formula(g,toolNames[i],217,yy,43,col,bench);
    formula(g,terms[i],465,yy,31,P.white,lamp);
    if(t>0&&bench>0){
      line(g,695,yy,752,yy,col,bench*.65,1.4,true);
      g.dot(mix(696,748,t),yy,4,col,Math.sin(Math.PI*t)*bench,true);
    }
  }
  label(g,'Pre-Norm Transformer',215,218,34,P.white,arch);
  const parts=[
    ['Embed / LM head','2 V d','embed',P.lightCyan],
    ['RMSNorm','(2L + 1) d','norm',P.green],
    ['RoPE','0','rope',P.gold],
    ['MHA','4 L d^2','mha',P.cyan],
    ['SwiGLU','3 L d f','ffn',P.purple],
  ] as const;
  parts.forEach(([name,value,cue,col],i)=>{
    const y=325+i*82,a=at(b,cue,15);
    // Matrix pairs, diagonal norm scale, rotary pair, four projections
    // and three FFN matrices: shape is part of the parameter count.
    if(i===0){
      g.data([217,y-21,18,43],col,(.18+.7*a)*arch);
      g.data([243,y-9,42,18],col,(.18+.7*a)*arch);
    }else if(i===1){
      for(let k=0;k<4;k++)g.data([219+k*15,y+14-k*8,10,7],col,(.18+.7*a)*arch);
    }else if(i===2){
      line(g,220,y+17,277,y-14,col,(.18+.82*a)*arch,2,true);
      line(g,220,y+17,255,y-24,col,(.18+.82*a)*arch,2,true);
    }else{
      for(let k=0;k<(i===3?4:3);k++)
        g.data([217+k*17,y-(i===3?14:23),12,i===3?28:46],col,(.18+.7*a)*arch);
    }
    label(g,name,307,y,29,P.white,(.18+.82*a)*arch);
    g.tex(value,687,y,33,'formula',{color:col,a,align:'right'});
  });
  line(g,214,704,693,704,P.axis,.8*arch,1.6);
  label(g,'d: model width',216,756,26,P.white,count);
  label(g,'f: FFN width',476,756,26,P.white,count);
  g.glass([xx,137,ww,651],P.blue,.34+.66*ready);
  label(g,'作业一 · Assignment 1',xx+41,196,41,P.white,.55+.45*ready);
  label(g,'CS336',xx+ww-43,194,31,P.lightCyan,ready,'right');
  line(g,xx+41,248,xx+ww-41,248,P.lightCyan,.72,1.4);
  const p=at(b,'ffn'),c=at(b,'six'),attn=at(b,'attn'),m=at(b,'moments'),solve=at(b,'solve'),cap=at(b,'capacity');
  g.tex('P',xx+41,315,47,'formula',{color:P.lightCyan,a:.25+.75*count,align:'left'});
  g.tex('= 2 V d + (2L + 1) d',xx+145,300,36,'formula',{color:P.white,a:at(b,'embed'),align:'left'});
  g.tex('+\\; L(4d^2 + 3df)',xx+145,356,36,'formula',{color:P.white,a:p,align:'left'});
  g.tex('C',xx+41,451,47,'formula',{color:P.cyan,a:.25+.75*c,align:'left'});
  g.tex('\\approx 6 N D',xx+145,449,38,'formula',{color:P.white,a:c,align:'left'});
  g.tex('+\\; O(B L S^2 d)',xx+319,449,38,'formula',{color:P.cyan,a:attn,align:'left'});
  g.tex('D = B S',xx+ww-42,450,27,'formula',{color:P.white,a:c,align:'right'});
  g.tex('H',xx+41,555,47,'formula',{color:P.green,a:.25+.75*m,align:'left'});
  g.tex('= 16 P + B \\cdot A_1',xx+145,548,38,'formula',{color:P.white,a:m,align:'left'});
  label(g,'FP32 · 4P + 4P + 8P',xx+ww-42,548,26,P.green,m,'right');
  label(g,'A₁: activation bytes / sample',xx+145,601,27,P.white,solve);
  line(g,xx+41,645,xx+ww-41,645,P.lightCyan,.72,1.4);
  g.tex('B_{\\max}',xx+41,715,44,'formula',{color:P.gold,a:.24+.76*solve,align:'left'});
  g.tex('= \\left\\lfloor \\frac{80\\text{ GB} - 16 P}{A_1} \\right\\rfloor',xx+194,715,38,'formula',{color:P.white,a:cap,align:'left'});
};

// Match the Act 1 fold and its eight H100 sockets without importing another
// shard. Both capacity answers exclude activations; micro-batches and
// checkpoints buy headroom, they do not raise either static ceiling.
function napkin(g:Stage,b:Parameters<Painter>[1]){
  const on=(key:string,n=18)=>at(b,key,n),known=on('known'),days=on('days'),fwd=on('forward'),back=on('backward'),
    dense=on('dense'),mfu=on('mfu'),big=on('big'),small=on('small'),twelve=on('twelve'),sixteen=on('sixteen');
  line(g,1068,145,1068,766,P.axis,.8,1.4);
  label(g,'训练时间 · Wall time',211,132,40);
  label(g,'参数上限 · Parameter ceiling',1125,133,35,P.lightCyan);
  label(g,'N = 70B',211,256,42,P.white);
  label(g,'D = 15T',496,256,42,P.white);
  label(g,'1,024 H100s',1010,256,34,P.lightCyan,1,'right');
  formula(g,'2ND',456,390,56,P.cyan,.18+.82*fwd,'center');
  formula(g,'+',605,390,43,P.white,back,'center');
  formula(g,'4ND',759,390,56,P.purple,.18+.82*back,'center');
  byteStrip(g,434,441,2,49,15,P.cyan,fwd);
  byteStrip(g,666,441,4,49,15,P.purple,back);
  line(g,235,485,1013,485,P.white,.85,2);
  formula(g,'1,024 × 989.5 TFLOP/s',258,531,34,P.white,.18+.82*dense);
  formula(g,'× 0.5 MFU',993,531,34,P.green,.18+.82*mfu,'right');
  formula(g,'?',594,673,84,P.gold,1-days,'center');
  formula(g,'144',539,677,103,P.gold,days,'center');
  label(g,'days',663,692,48,P.white,days);
  label(g,'÷ 86,400 s/day',612,769,30,P.white,mfu,'center');
  for(let i=0;i<8;i++)g.data([1125+77*i,220,62,48],P.lightCyan,(.37+.51*known));
  brace(g,1125,1726,300,P.lightCyan,.85);
  formula(g,'8 × 80 GB = 640 GB',1421,352,36,P.white,1,'center');
  [0,1].forEach(i=>{
    const yy=422+i*143,activated=i?small:big,bytes=i?sixteen:twelve;
    label(g,i?'16 B/param':'12 B/param',1125,yy,32,i?P.gold:P.lightCyan,.18+.82*bytes);
    const palette=[P.cyan,P.green,P.purple,P.purple,P.gold],ns=[2,2,4,4,4];
    let x=1125;
    for(let j=0;j<(i?5:4);j++){
      byteStrip(g,x,yy+37,ns[j],12,18,palette[j],.18+.82*bytes);x+=ns[j]*12+2;
    }
    formula(g,i?'40B':'53.3B',1729,yy+29,70,i?P.gold:P.lightCyan,activated,'right');
    formula(g,'?',1709,yy+29,67,i?P.gold:P.lightCyan,1-activated,'right');
  });
  const micro=on('micro'),root=on('root');
  g.tex('b = B / K',1126,738,36,'formula',{color:P.orange,a:micro,align:'left'});
  g.tex('M_a \\propto \\sqrt{L}',1718,738,38,'formula',{color:P.gold,a:root,align:'right'});
}

export const homecoming: Painter=(g,b)=>{
  const recede=ease(interval(b,'next','voiceEnd'));
  const lift=at(b,'voiceEnd',b.row.frames-1-b.row.cues.voiceEnd);
  napkin(g,b);
  // Fold back from the same spread as the opening, then lift the guides.
  const away=ease(interval(b,'napkin','next'));
  for(const m of g.items)m.a*=(1-.77*recede)*(1-lift);
  g.camera(mix(1.035,1,away),0,0,[960,460]);
};

export function endTitle(g:Stage,b:Parameters<Painter>[1]):Stage {
  const end=new Stage(g.bilingual);
  // The shared assembler freezes the last spoken pose verbatim for 90f.
  // The last word ends just before that boundary. Use its recorded tail to
  // land the title, then retain the clean pose for the entire hold.
  const cam=ease((b.frame-b.row.cues.voiceEnd)/(b.row.frames-1-b.row.cues.voiceEnd));
  end.camera(1+.03*cam,0,0,[960,445]);
  const title=at(b,'voiceEnd',b.row.frames-1-b.row.cues.voiceEnd);
  end.text('矩阵开跑前：PyTorch、einops 与资源账本',960,406,65,'format',{font:'serif',color:P.gold,a:title,rise:title});
  const sub=part(title,.10,1);
  end.text('CS336 · L02 → Next: Lecture 3 Architectures',960,524,40,'format',{font:'math',color:P.white,a:sub});
  return end;
}
