import {Stage,Clock,mix} from '../stage';
import {PALETTE as P} from '../theme/palette';
import {special} from '../data/encoding';
import {L,R,label,id,letter,move} from './bench';

export function specialTokens(g:Stage,b:Clock){
  const f=b.frame,c=b.row.cues;
  const t=(key:string,d=19)=>move(f-c[key],d);
  const {base,merges,literal}=special,total=base+merges+1,w=R-L,barY=334;
  const xByte=L+w*base/total,xSpecial=R-w/total;
  // Keep the scale honest: one terminal entry is only 0.028 pixels. Its
  // identifying tick sits at the true endpoint; the key below is a lookup.
  const amounts=[base,merges,1],xs=[366,946,1545],hits=[t('byte'),t('merges'),t('extra')],inks=[P.cyan,P.purple,P.gold];
  const terms=['原始字节','合并','特殊词元'];
  for(let i=0;i<3;i++){
    const a=.20+.8*hits[i],y=179,x=xs[i],col=inks[i],pin=[(L+xByte)/2,(xByte+xSpecial)/2,xSpecial][i];
    id(g,amounts[i].toLocaleString('en-US'),x,y,66,a,col);
    label(g,terms[i],x,247,a,P.white,'center',30);
    g.path([[x,275],[x,287],[pin,287],[pin,barY-7]],col,2.2,a,true);
  }
  g.data([L,barY,xByte-L,63],P.cyan,.22+.78*hits[0]);
  g.data([xByte,barY,xSpecial-xByte,63],P.purple,.22+.78*hits[1]);
  g.line([xSpecial,barY-6,xSpecial,barY+70],P.gold,3,.3+.7*hits[2],false,true);
  label(g,'GPT-2',L,453,1,P.white,'left',38);
  id(g,'|V| = '+total.toLocaleString('en-US'),617,454,50,.24+.76*t('total'),P.gold);
  if(f>=c.end)letter(g,special.id+' : '+literal,1360,452,38,t('end'),P.gold);

  const route=t('bypass'),match=t('match'),docs=t('docs',18),roles=t('roles',12);
  if(docs<1){
    const a=1-docs,tag=.22+.78*t('end');
    g.glass([L,630,379,93],P.gold,a*tag);
    letter(g,literal,L+189,676,38,a*tag);
    const bx=794,tx=1110;
    g.line([636,676,bx,676],P.white,2.5,a*tag);
    g.path([[bx,676],[bx,572],[tx-62,572]],P.cyan,2.5,a*(.48-.28*route),true);
    g.glass([tx-50,539,167,66],P.cyan,a*(.48-.28*route));
    letter(g,'BPE',tx+34,572,37,a*(.60-.40*route));
    g.path([[bx,676],[bx,784],[1377,784]],P.gold,3.4,a*route,true);
    g.line([1335,784,1380,784],P.gold,3.4,a*route,true);
    label(g,'特殊匹配',1104,734,a*route,P.gold,'center',30);
    g.glass([1403,739,R-1403,89],P.green,a*(.20+.80*match));
    id(g,special.id,1538,783,49,a*match);
    if(route&&!match){
      const q=move(f-c.bypass,c.match-c.bypass),d=q*(108+583);
      g.dot(d<108?bx:bx+d-108,d<108?676+d:784,7,P.gold,a);
    }
  }
  if(docs){
    // 50256 separates this document pair. The distinct chat tags below
    // belong to later fine-tuning, never to GPT-2's single special slot.
    label(g,'文档',L,663,docs,P.white,'left',32);
    const chunks=['Thank you',String(special.id),'strawberry'],cx=[562,960,1404],cw=[384,276,451];
    chunks.forEach((v,i)=>{
      g.glass([cx[i]-cw[i]/2,620,cw[i],86],i===1?P.gold:P.green,docs);
      letter(g,v,cx[i],663,43,docs);
    });
    if(roles){
      label(g,'对话微调',L,813,roles,P.white,'left',32);
      letter(g,'<|user|>',634,813,43,roles,P.purple);
      letter(g,'<|assistant|>',1233,813,43,roles,P.purple);
      g.line([819,813,1003,813],P.purple,2.4,roles,true,true);
    }
  }
  const intro=b.intro(.28);for(const m of g.items)m.a*=intro;
}
