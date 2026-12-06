import {Clock, Stage, ease, mix} from '../../stage';
import {PALETTE as P} from '../../theme/palette';
import {at, glyphs, left, math, mono, octets, offsets, right, term, under, visible, width,
  wordEdges, wordParts, wordText} from './bench';

const pitch=width/wordText.length;
const wordInk=[P.cyan,P.purple,P.blue,P.green,P.orange];
export function wordCompression(g:Stage,b:Clock){
  const a=b.intro(.29),fine=at(b,'fine',40),spaces=at(b,'spaces'),reg=at(b,'regex',35);
  const long=at(b,'long'),cut=at(b,'cut',47),join=at(b,'collapse',47);
  term(g,'词级分词 · WordTokenizer',left,127,35,a);
  const rawY=226;
  [...wordText].forEach((s,i)=>{
    const space=s===' ',f=wordEdges[3]<=i&&i<wordEdges[4];
    const ink=space&&spaces>0?P.cyan:f&&long>0?P.green:P.white;
    mono(g,space&&spaces>.5?'␣':s,left+(i+.5)*pitch,rawY,43,a,ink);
  });
  const ry=292;
  g.line([left,ry,right,ry],P.white,1.8,a,false,true);
  for(let i=0;i<=wordText.length;i++){
    const x=left+i*pitch, major=i===0||i===wordText.length||i%8===0,h=major?13:7;
    g.line([x,ry-h,x,ry+h],major?P.white:P.lightCyan,major?1.8:1.3,a*(major?1:.25+.75*fine),false,true);
    if(i===0||i===8||i===24||i===44)mono(g,i===44?'44 B':String(i),x,337,26,a*(.25+.75*at(b,'size')));
  }
  // Cut boundaries are byte offsets, not whitespace-deleted word lengths.
  wordEdges.slice(1,-1).forEach((k,i)=>{
    const x=left+k*pitch, q=at(b,'cut',28,i*11);
    const hint=(k===4||k===8)?spaces*.58:reg*.25;
    const alpha=a*Math.max(q,hint);
    g.path([[x-8,189],[x,176],[x,207]],P.cyan,3,alpha,true);
    const endY=mix(273,407,q);
    // Offset 8 is both a cut and a printed tick. Leave its label band clear.
    g.line([x,251,x,k===8?Math.min(312,endY):endY],P.cyan,2.5,alpha,false,true);
    if(k===8&&endY>358)g.line([x,358,x,endY],P.cyan,2.5,alpha,false,true);
  });
  // Preserve the original text until the gaps close. Letters never scale.
  const final=offsets([76,143,164,962,79]);
  wordParts.forEach((s,i)=>{
    const start=left+mix(wordEdges[i]*pitch,final[i],join);
    const end=left+mix(wordEdges[i+1]*pitch,final[i+1],join);
    const pop=at(b,'five',18,i*1.2), y=401+mix(0,19,join);
    const preview=i===3?at(b,'whole',32):0;
    g.glass([start+3,y,end-start-6,77],wordInk[i],a*(.17+.26*preview+.55*cut));
    mono(g,visible(s),(start+end)/2,y+39,i===0||i===4?30:35,a*(.17+.40*preview*(1-cut)+.83*pop));
    if(i===3){
      under(g,start+4,end-4,y+100,P.green,a*long);
      mono(g,'35 B',(start+end)/2,y+127,29,a*long,P.green);
    }
  });

  const ratio=at(b,'ratio'),answer=at(b,'answer',25);
  term(g,'压缩比 · Bytes/token',left,625,32,a);
  math(g,'44 B / 5',left,727,67,a*(.18+.82*ratio),P.white,'left');
  math(g,'= 8.8',left+279,725,84,a*answer,P.gold,'left');
  // Each denominator belongs to the displayed specimen, not to a pooled corpus.
  const rates=[octets.length/glyphs.length,1,wordText.length/wordParts.length];
  const categories=['Character','Byte','Word'];
  const origins=['20 B / 13','1 B / 1','44 B / 5'];
  const base=783,scale=22.5,first=948,step=250;
  g.line([first-70,base,right,base],P.axis,1.7,a,false,true);
  rates.forEach((r,i)=>{
    const x=first+i*step, t=i===2?answer:1;
    if(t>0)g.data([x-44,base-r*scale*t,88,r*scale*t],i===2?P.gold:i===0?P.purple:P.cyan,a*(i===2?1:.79));
    mono(g,i===0?r.toFixed(2):r.toFixed(1),x,base-r*scale*t-25,31,a*t,i===2?P.gold:P.white);
    term(g,categories[i],x,815,27,a,P.white,'center');
    mono(g,origins[i],x,850,22,a*(i===2?.18+.82*ratio:1),P.lightCyan);
  });
}

const train=['token','tokens','icecream','strawbery','num_tokens','你好'];
const trainBeats=['web','inflection','compound','typo','variable','language'];
// Held-out forms are disjoint from the six entries actually visible in training.
const test=['tokenized','icecreams','strawbbery'];
const hues=[P.cyan,P.purple,P.green];
const probs=['p₁','p₂','p₃'];

export function unknownTrap(g:Stage,b:Clock){
  const a=b.intro(.3), novel=at(b,'test',39), collapse=at(b,'collapse',56);
  const lexA=a*(1-.80*novel), vocab=at(b,'unbounded',40), mass=at(b,'prob',36);
  term(g,'训练词表 · Vocabulary',left,131,33,lexA);
  math(g,'44 B / 5 = 8.8',left,209,43,lexA*(1-.80*at(b,'web')),P.gold,'left');
  const sx=left+15, sw=411, floor=715, rh=63;
  train.forEach((w,i)=>{
    const t=at(b,trainBeats[i],28);
    const y=floor-(i+1)*rh, xx=sx-59*(1-t);
    g.rect([sx,y,sw,rh-6],P.purple,1.8,lexA*(.19+.81*t),true,t<.97);
    if(t>0){
      g.glass([xx,y,sw,rh-6],P.purple,lexA*t);
      mono(g,w,xx+23,y+(rh-6)/2,32,lexA*t,P.white,'left');
    }
  });
  g.rect([sx,floor-7*rh,sw,rh-6],P.purple,2,lexA*(.18+.82*vocab),true,true);
  g.path([[sx+sw+17,floor-5],[sx+sw+32,floor-5],[sx+sw+32,floor-7*rh+4]],P.purple,2,lexA,true);
  g.tex('|V| \\to \\infty',sx+sw/2,782,54,'formula',{color:P.purple,a:lexA*vocab,align:'center'});

  const testA=a*(.18+.82*novel), gateX=1289, inX=843;
  term(g,'测试词形 · Test',inX,131,33,testA);
  term(g,'未知词 · UNK',right,133,31,testA*(.22+.78*collapse),P.coral,'right');
  const ys=[252,347,442], targetY=ys[1], landing=1546;
  const boxW=262, exitX=inX+boxW, homeX=inX+boxW/2, advance=32*.602;
  test.forEach((w,i)=>{
    const y=ys[i], col=hues[i], q=at(b,'novel',25,i*8), t=at(b,'collapse',48,i*37);
    const half=w.length*advance/2, dx=mix(homeX,gateX+half+6,t);
    const head=dx+half, tail=dx-half, boxA=testA*(.40+.60*q);
    // Retract only the exit edge, before the first glyph arrives. Close it
    // behind the last glyph; the other three sides and the glass stay put.
    const gap=24*ease((head-exitX+32)/22)*(1-ease((tail-exitX-10)/22));
    if(gap===0)g.glass([inX,y-30,boxW,60],col,boxA);
    else{
      g.items.push({kind:'rect',box:[inX,y-30,boxW,60],material:'glass',fill:col,st:0,a:boxA,main:true});
      g.path([[exitX,y-gap],[exitX,y-30],[inX,y-30],[inX,y+30],[exitX,y+30],[exitX,y+gap]],col,2,boxA,true);
    }
    g.line([exitX+16,y+34,gateX-14,y+34],col,2,testA*(.34+.66*t),false,true);
    const homeA=t===0?.18+.82*q:.56*ease((tail-exitX-10)/56);
    mono(g,w,homeX,y,32,testA*homeA);
    if(t>0&&t<1){
      [...w].forEach((s,k)=>{
        const px=dx+(k-(w.length-1)/2)*advance;
        mono(g,s,px,y,32,testA*ease((gateX-8-(px+advance/2))/20));
      });
    }
  });
  const top=ys[0]-38,bottom=ys[2]+38;
  g.path([[gateX-14,top],[gateX,top],[gateX,bottom],[gateX-14,bottom]],P.coral,3.4,testA,true);
  g.line([gateX+8,targetY,landing-101,targetY],P.coral,2.3,testA*collapse,true,true);
  g.glass([landing-89,targetY-42,178,84],P.coral,testA*(.18+.82*collapse));
  mono(g,'UNK',landing,targetY,53,testA*at(b,'unknown'),P.white);

  // Symbolic mass, not an invented evaluation set or a made-up perplexity.
  // At a fixed history h, the probability of an unknown *class* includes
  // the masses of its individual spellings. These colored strips add exactly.
  const chartX=885,base=728, lengths=[39,62,49],target=1550;
  const chartA=a*(.19+.81*at(b,'spelling'));
  term(g,'概率质量 · Probability mass',inX,542,31,chartA);
  g.line([chartX-36,base,target+68,base],P.axis,2,chartA,false,true);
  let stacked=0;
  lengths.forEach((h,i)=>{
    const x=chartX+i*113,c=hues[i],y=base-h;
    g.data([x,y,55,h],c,chartA*(1-.77*mass));
    g.tex(`p_${i+1}`,x+27.5,765,32,'formula',{color:P.white,a:chartA*(1-.65*mass),align:'center'});
    const t=at(b,'prob',42,i*5);
    if(t>0)g.data([mix(x,target-32,t),mix(y,base-stacked-h,t),mix(55,64,t),h],
      t>.98?P.orange:c,chartA*t);
    stacked+=h;
  });
  g.tex('p(\\text{UNK} \\mid h)',target,771,30,'formula',{color:P.orange,a:chartA*mass,align:'center'});
  const loss=at(b,'perplexity',25);
  term(g,'困惑度 · Perplexity',inX,837,27,chartA*(.18+.82*loss),P.orange);
  g.tex(loss>.5?'\\exp(-\\operatorname{mean}\\log p(\\text{UNK} \\mid h))':'\\exp(-\\operatorname{mean}\\log p(w \\mid h))',right,837,30,'formula',{color:P.white,a:chartA,align:'right'});
}
