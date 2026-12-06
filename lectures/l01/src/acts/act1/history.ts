import {Clock, Stage, P, clamp, ease, glass, grid, head, label, leaving, mix, phase, rail, source, span, trace} from './marks';

const ty=598;
const events=[
  ['shannon',270,'1950','Shannon'],['ngram',448,'N-gram',''],['bengio',629,'2003','Bengio'],
  ['seq',797,'2014','Seq2Seq'],['transformer',975,'2017','Transformer'],['pretrain',1157,'2018–19','Pretraining'],
  ['gpt2',1344,'2019','GPT-2'],['gpt3',1488,'2020','GPT-3'],['palm',1655,'2022',''],
] as const;
function historyRail(g:Stage,b:Clock,a:number){
  rail(g,ty,a);
  let x=230;
  events.forEach(([cue,xx,year,name],i)=>{
    const on=phase(b,cue,25),yy=i%2?ty+68:ty-71;
    x+=((xx-(i?events[i-1][1]:230))*on);
    g.dot(xx,ty,i===4||i===7?8:5,i===7?P.gold:i===4?P.cyan:P.white,a*(.2+.8*on),true);
    g.line([xx,ty+(i%2?12:-12),xx,yy+(i%2?-24:24)],P.axis,1.6,a*(.3+.7*on));
    label(g,year,xx,yy,28,i===7?P.gold:i===4?P.cyan:P.white,a*(.3+.7*on),'center','number');
    if(name)label(g,name,xx,yy+(i%2?38:-38),26,P.white,a*on,'center');
  });
  label(g,'Adam · Attention',797,ty+143,23,P.white,a*phase(b,'attention'),'center');
  trace(g,[[230,ty],[x,ty]],1,P.lightCyan,3,a,7);
}

function balance2022(g:Stage,palm:number,chin:number,a:number) {
  // Each pair has its own unit. PaLM, §2 / Table 31; Chinchilla, Table 1.
  // No common *training budget* is implied by comparing these two models.
  const l=651,r=1193,w=353;
  label(g,'参数 · Parameters',l,166,32,P.white,a);
  label(g,'训练词元 · Training tokens',r,166,32,P.white,a);
  for(const [j,name,n,d,p,c] of [
    [0,'PaLM',540,780,palm,P.orange],[1,'Chinchilla',70,1400,chin,P.green],
  ] as const){
    const y=232+103*j;
    label(g,name,254,y+23,45,c,a*p);
    g.line([l,y+50,l+w,y+50],P.axis,1.3,a*.55);g.line([r,y+50,r+w,y+50],P.axis,1.3,a*.55);
    if(p>0){
      g.data([l,y,w*n/540*p,46],c,a*.88);g.data([r,y,w*d/1400*p,46],c,a*.88);
      label(g,n+'B',l+w+13,y+23,27,P.white,a*p,'left','number');
      label(g,d===780?'780B':'1.4T',r+w+13,y+23,27,P.white,a*p,'left','number');
    }
  }
}
export function history(g:Stage,b:Clock){
  const a=b.intro(.32),model=phase(b,'bengio',30),attention=phase(b,'seq',30);
  const pre=phase(b,'pretrain',34),big=phase(b,'gpt2',32),compare=phase(b,'palm',38);
  historyRail(g,b,a);
  const before=a*leaving(b,'palm');
  if(before>0){
    const ngram=phase(b,'ngram',26);
    // The object above the rail changes with the highlighted era.
    if(model<1){
      const k=before*leaving(b,'bengio');
      label(g,'香农英语熵 · Shannon',250,189,38,P.lightCyan,k*leaving(b,'ngram'));
      label(g,'N-gram',250,189,40,P.lightCyan,k*ngram);
      g.tex('P(\\text{next letter} \\mid \\text{context})',252,297,46,'formula',{color:P.white,a:k,align:'left'});
      // Overlapping context windows, not fabricated Shannon probabilities.
      const letters='LANGUAGE',pos=Math.floor(ngram*4);
      letters.split('').forEach((s,i)=>{
        const x=997+i*78,active=i>=pos&&i<pos+3;
        glass(g,[x,212,67,99],active?P.lightCyan:P.blue,k*(active?1:.32));
        label(g,s,x+33,262,39,P.white,k*(active?1:.4),'center','sample');
      });
    }
    if(model>0&&pre<1){
      const k=before*model*leaving(b,'pretrain');
      label(g,attention>.5?'注意力 · Attention':'神经语言模型 · Neural LM',250,187,37,P.lightCyan,k);
      g.tex(attention>.5?'\\operatorname{softmax}\\!\\left(\\frac{Q K^\\top}{\\sqrt{d}}\\right) V':'P(w \\mid \\text{context})',250,297,44,'formula',{color:P.white,a:k,align:'left'});
      // Causal access to successively longer prefixes.
      for(let j=0;j<5;j++)grid(g,1185,155+46*j,attention>.5?j+1:5,1,45*(attention>.5?j+1:5),41,P.cyan,k*.85);
      label(g,'Adam',860,366,32,P.green,k*phase(b,'adam'));
    }
    if(pre>0&&big<1){
      const k=before*pre*leaving(b,'gpt2');
      label(g,'预训练 · Pretraining',250,187,39,P.green,k);
      label(g,'ELMo',256,294,58,P.white,k);
      label(g,'BERT',760,294,58,P.white,k*phase(b,'bert'));
      label(g,'T5',1250,294,58,P.white,k*phase(b,'t5'));
      g.line([252,356,1490,356],P.green,2,k,true,true);
    }
    if(big>0){
      const k=before*big,q=phase(b,'gpt3',34);
      label(g,'GPT-2 → GPT-3',250,190,40,P.white,k);
      label(g,'175B',250,310,74,P.gold,k*q,'left','number');
      grid(g,925,177,14,5,650,177,P.gold,k*.88,.04+.96*q);
    }
  }
  if(compare>0)balance2022(g,1,phase(b,'chinchilla',33),a*compare);
  source(g,'Chowdhery et al. / Hoffmann et al., 2022',1651,785,a*compare);
}

function lock(g:Stage,x:number,y:number,c:string,a:number){
  g.path([[x-8,y+1],[x-8,y-8],[x-4,y-13],[x+4,y-13],[x+8,y-8],[x+8,y+1]],c,2,a);
  g.rect([x-13,y+1,26,18],c,2,a);g.dot(x,y+8,2,c,a);
}
function matrix(g:Stage,b:Clock,a:number){
  const xs=[539,918,1297],w=350,top=343,h=64,dy=86;
  const open=phase(b,'wave',31), docs=phase(b,'rival',25), withheld=phase(b,'data',24);
  const full=phase(b,'full',31),layers=[phase(b,'weights',20),phase(b,'code',20),phase(b,'corpus',20)];
  const img=phase(b,'bedrock',30),focus=1-.52*img;
  label(g,'闭源接口',xs[0]+w/2,180,38,P.white,a*.55*focus,'center');
  label(g,'Closed API',xs[0]+w/2,229,32,P.white,a*.55*focus,'center');
  label(g,'开放权重',xs[1]+w/2,180,38,P.lightCyan,a*open*focus,'center');
  label(g,'Open weights',xs[1]+w/2,229,32,P.white,a*open*focus,'center');
  label(g,'全栈开源',xs[2]+w/2,180,38,P.green,a*full*focus,'center');
  label(g,'Open source',xs[2]+w/2,229,32,P.white,a*full*focus,'center');
  label(g,'Llama 3  /  Mistral',xs[1]+w/2,280,25,P.white,a*phase(b,'llama')*focus,'center');
  label(g,'DeepSeek  /  Qwen',xs[1]+w/2,313,25,P.white,a*phase(b,'deep')*focus,'center');
  label(g,'AI2 OLMo',xs[2]+w/2,280,25,P.white,a*phase(b,'olmo')*focus,'center');
  label(g,'Stanford Marin',xs[2]+w/2,313,25,P.white,a*phase(b,'marin')*focus,'center');
  const rows=[['权重','Weights'],['论文','Paper'],['训练代码','Train code'],['数据','Data']];
  for(const [i,[zh,en]] of rows.entries()){
    const yy=top+dy*i;
    label(g,zh+' · '+en,242,yy+h/2,28,P.white,a*focus);
    for(const [j,x] of xs.entries()){
      const on=j===0?0:j===1?(i===0?open:i===1?docs:0):[layers[0],full,layers[1],layers[2]][i];
      const c=j===0?P.blue:j===1?P.lightCyan:P.green;
      glass(g,[x,yy,w,h],c,a*(.18+.82*on)*focus,.36);
      if(on>0){
        const t=['Wq   Wk   Wv', j===1?'Llama 3 report':'OLMo report','loss.backward()','Training corpus'][i];
        label(g,t,x+w/2,yy+h/2,28,P.white,a*on*focus,'center','sample');
      }else if(i===3||j===0&&i===0){
        lock(g,x+w/2,yy+h/2-3,c,a*(j===1&&i===3?.28+.62*withheld:.32)*focus);
      }else{
        g.line([x+w/2-9,yy+h/2,x+w/2+9,yy+h/2],P.axis,2,a*.7*focus);
      }
    }
  }
}
export function openness(g:Stage,b:Clock){
  const open=phase(b,'wave',56),early=1-ease(open*2.5),bed=phase(b,'bedrock',37);
  const y=mix(ty,785,open);
  rail(g,y,1-ease(bed*2.5));
  if(early>0){
    label(g,'开放复现 · Open replications',237,158,40,P.white,early);
    const opt=phase(b,'opt',32),bloom=phase(b,'bloom',32),fault=phase(b,'fault',21);
    for(const [j,name,c,a] of [[0,'OPT',P.blue,opt],[1,'BLOOM',P.green,bloom]] as const){
      const x=450+j*607;
      label(g,name,x,270,52,c,early*(.5+.5*a));
      grid(g,x,333,8,3,333,124,c,early*(.25+.63*a));
      if(fault>0){
        const col=j?5:2;
        g.rect([x+col*333/8,333+124/3,333/8,124/3],P.coral,5,early*fault,true);
        g.line([x+col*333/8+4,333+2*124/3-4,x+(col+1)*333/8-4,333+124/3+4],P.coral,3,early*fault);
      }
    }
    label(g,'2022',292,y+65,42,P.white,early,'center','number');
    label(g,'2026',1634,y+65,42,P.gold,early,'center','number');
    trace(g,[[286,y],[mix(286,1632,span(b,'gpt','wave')),y]],1,P.gold,3,early,7);
  }
  if(open>0)matrix(g,b,ease((open-.25)/.75));
  if(bed>0){
    g.data([231,y-35,1458*bed,73],P.gold,bed);
    // The line and arrow are gone before the first black letters appear.
    label(g,'底层基石 · Core bedrock',270,y+2,29,P.bg,ease((bed-.4)/.6));
    const x=[786,1063,1340],show=['gpu','gradients','transformer'];
    ['GPUs','Gradients','Transformer'].forEach((s,i)=>{
      label(g,(i?'·   ':'')+s,x[i],y+2,38,P.bg,phase(b,show[i],20));
    });
  }
}
