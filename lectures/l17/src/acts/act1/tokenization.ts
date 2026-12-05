import {mix} from '../../stage';
import {arrow, caption, curve, dog, formula, heading, icon, palette as P, trace} from './geometry';
import type {Painter, XY} from './geometry';

export const tokenizerTracks: Painter = (g,b) => {
  const split=b.fade('split',1.5), media=b.fade('media',1.2), unknown=b.fade('unknown');
  const inputs=b.fade('input'), outputs=b.fade('output'), focus=b.fade('focus');
  heading(g,['文本分词 · BPE Tokenizer','非文转换 · Vision Equivalent','两大命题 · Input vs. Generation'],
    b.fade('media'),b.fade('fork'));
  const from=275, to=1645, top=325, lower=558;
  caption(g,'原始字符串',430,220,30);
  formula(g,'transform',430,top,51);
  arrow(g,[592,top],[701,top],P.green);
  g.glass([726,top-58,264,116],P.green,.88);
  formula(g,'BPE',858,top,47);
  // The seam between subwords opens, leaving the original string on the left.
  formula(g,'trans',mix(1093,1075,split),top,35,b.fade('string'));
  formula(g,'form',mix(1169,1188,split),top,35,b.fade('string'));
  g.line([1134,top-40,1134,top+40],P.gold,2.5,split);
  arrow(g,[1256,top],[1307,top],P.green,.6+.4*b.fade('working'));
  g.glass([1330,top-58,315,116],P.green,.8);
  formula(g,'Transformer',1487,top,39);
  g.line([from,438,to,438],P.axis,1,.62);
  [0,1,2].forEach((i)=>icon(g,(['image','audio','video'] as const)[i],318+112*i,lower,34,P.cyan,.42+.58*media));
  arrow(g,[592,lower],[701,lower],P.cyan,media);
  g.glass([726,lower-58,264,116],P.gold,.42+.58*unknown);
  formula(g,'?',858,lower,62,.54+.46*unknown);
  const tokens=b.fade('tokens');
  for(let i=0;i<4;i++) g.data([1040+i*52,lower-17,32,34],P.cyan,tokens*.87);
  arrow(g,[1256,lower],[1307,lower],P.cyan,b.fade('engine'));
  g.glass([1330,lower-58,315,116],P.cyan,.4+.44*b.fade('engine'));
  formula(g,'Transformer',1487,lower,39,.6+.4*media);
  const fork=b.fade('fork');
  const route=(dest:number)=>(t:number)=>curve([858,635],[858,671],[dest,660],[dest,715],t);
  trace(g,route(586),P.cyan,3,fork, fork);
  trace(g,route(1140),P.purple,3,fork*(1-.53*focus),fork);
  caption(g,'1  读入图像',586,768,36,inputs);
  caption(g,'2  生成图像',1140,768,36,outputs*(1-.5*focus));
};

export const pairedWeb: Painter = (g,b) => {
  const language=b.fade('language'), web=b.fade('web',1.6), labels=b.fade('labels',1.2);
  const crack=b.fade('scrape',1.3), pairs=b.fade('pairs',2), joined=b.fade('match',.9);
  heading(g,['语言先行 · GPT-3 Web Text Era','精标旧径 · ImageNet & ResNet','网页配对 · Web Image-Text Pairs'],
    b.fade('vision'),b.fade('pairs'));
  // An irregular stack of web pages feeds the text models.
  for(let i=2;i>=0;i--){
    const x=280+i*36,y=249-i*17;
    g.glass([x,y,245,280],P.purple,.82);
    for(let j=0;j<5;j++){
      const len=[142,177,108,164,125][(i+j)%5];
      g.line([x+26,y+43+j*43,x+26+len,y+43+j*43],P.white,3,.65);
    }
  }
  const path=(t:number)=>curve([548,410],[635,410],[624,574],[680,574],t);
  trace(g,path,P.purple,3,.8);
  g.dot(...path(web),7,P.white,Math.sin(web*Math.PI),true);
  g.glass([704,517,222,114],P.purple,.8);
  formula(g,'GPT-2 / GPT-3',815,574,29);
  caption(g,'网页文本',418,605,32);
  caption(g,'2021',341,735,46,b.fade('year'),P.gold);
  const fence=1-.85*pairs;
  const x=1043,y=245,w=598,h=380;
  g.path([[x+w,y],[x,y],[x,y+h],[x+w,y+h]],P.cyan,3,fence,true);
  g.line([x+w,y,x+w,y+105],P.cyan,3,fence,false,true);
  g.line([x+w,y+105,x+w+48*crack,y+187-58*crack],P.cyan,3,fence,false,true);
  g.line([x+w+44*crack,y+187+50*crack,x+w,y+265],P.cyan,3,fence,false,true);
  g.line([x+w,y+265,x+w,y+h],P.cyan,3,fence,false,true);
  const old=1-pairs;
  formula(g,'ImageNet',1239,315,42,old);
  dog(g,1239,455,1.33,false,P.cyan,old);
  caption(g,'人工标签',1485,366,30,old*labels);
  formula(g,'ResNet',1495,459,33,old*b.fade('resnet'));
  caption(g,'增强',1495,545,30,old*b.fade('augment'));
  const bolt:XY[]=[[1655,308],[1616,384],[1649,380],[1608,475]];
  g.path(bolt,P.cyan,6,crack*(1-pairs),true);
  const ax=mix(1203,1158,pairs),ay=442;
  g.glass([ax-105,ay-95,210,190],P.cyan,pairs);
  dog(g,ax,ay,1,false,P.white,pairs);
  g.glass([1369,ay-95,242,190],P.purple,pairs);
  formula(g,'a photo',1490,ay-27,35,pairs);
  formula(g,'of a dog',1490,ay+32,35,pairs);
  g.line([ax+126,ay,1348,ay],P.green,4,pairs,false,true);
  g.path([[ax,565],[ax,600],[1490,600],[1490,565]],P.green,3,pairs,true);
  g.line([1324,600,1324,640],P.green,3,joined);
  formula(g,'CLIP',1324,702,48,.32+.68*b.fade('clip'));
  // A curve across the divide draws the analogy between the two web corpora.
  trace(g,t=>curve([841,692],[887,766],[1040,766],[1110,691],t),P.gold,2.5,
    b.fade('question')*(.45+.55*language),b.fade('question',1.8),true);
};
