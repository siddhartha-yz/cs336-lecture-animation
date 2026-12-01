import {Stage,Clock,mix} from '../stage';
import {PALETTE as P} from '../theme/palette';
import {fragments,pretext} from '../data/encoding';
import {greeting,visible} from '../data/specimens';
import {L,R,letter,label,id,move} from './bench';

const endings=['.','!','?'],inks=[P.cyan,P.purple,P.gold] as const;
function weldDesk(g:Stage,joins:number[],slots:number[],attention:number,waste:number,word=1){
  label(g,'语料',L,143,1,P.white,'left',39);
  label(g,'词表',1164,143,1,P.white,'left',39);
  const count=slots.filter(t=>t>.50).length;
  for(const [i,p] of endings.entries()){
    const y=268+i*210,a=joins[i],on=slots[i],col=inks[i];
    // Two outlines close at the seam; after welding there is only one token.
    const wx=326,ww=316,h=103,start=823;
    const xx=mix(start,wx+ww,a),pw=115;
    const wordCX=mix(wx+ww/2,wx+(ww+pw)/2-22,a);
    if(word<1){
      for(const [j,ch] of [...'dog'].entries()){
        const sw=ww/3,xx=wx+j*sw;
        g.glass([xx+2,y-h/2,sw-4,h],col,1-word);
        id(g,ch.charCodeAt(0),xx+sw/2,y+30,25,1-move(word,.44));
      }
    }
    g.glass([wx,y-h/2,ww+pw*a,h],col,word);
    if(a<1)g.glass([xx,y-h/2,pw,h],P.coral,1-a);
    if(a===1)letter(g,'dog'+p,wx+(ww+pw)/2,y,72);
    else{
      if(word===1)letter(g,'dog',wordCX,y,72);
      else for(const [j,ch] of [...'dog'].entries()){
        const cx=mix(wx+(j+.5)*ww/3,wordCX+(j-1)*43.35,word);
        letter(g,ch,cx,mix(y-15,y,word),61);
      }
      letter(g,p,mix(xx+pw/2,wx+(ww+pw)/2+65,a),y+(p==='.'?21*a:0),72);
    }
    if(attention>0&&a<1){
      g.path([[xx+12,y-h/2-9],[xx+12,y-h/2-20],[xx+pw-12,y-h/2-20],[xx+pw-12,y-h/2-9]],P.coral,3.5,attention*(1-a));
    }
    if(on<1)g.rect([1164,y-h/2,R-1164,h],col,2,.55*(1-on),true,true);
    if(on){
      g.line([846,y,1138,y],col,3,on,true,true);
      g.glass([1164,y-h/2,R-1164,h],col,on);
      letter(g,'dog'+p,1418,y,64,on);
    }
  }
  if(waste){
    g.path([[1150,764],[1150,781],[R,781],[R,764]],P.gold,2.6,waste,true);
    id(g,count,1418,831,44,waste,P.gold);
  }
}
export function regexWhy(g:Stage,b:Clock){
  const f=b.frame,c=b.row.cues;
  const joins=[c.period,c.bang,c.question].map(n=>move(f-n,21));
  // First approach at “粘”; the individual punctuation attacks finish the welds.
  const approach=move(f-c.stick,29)*.42;
  weldDesk(g,joins.map(t=>approach+(1-approach)*t),joins.map((_,i)=>move(f-(c.weld+[0,21,44][i]),20)),
    move(f-c.punct,15),move(f-c.waste,16),move(f-c.raw,102));
  const a=b.intro(.35);
  for(const m of g.items)m.a*=a;
}
const widths=[348,310,300,181,167],gap=26;
const splitInks=[P.cyan,P.green,P.purple,P.coral,P.gold];
const classes=['letters','letters','numbers','punct','space'];
function splitBench(g:Stage,b:Clock){
  const f=b.frame,c=b.row.cues,divide=move(f-c.cut,64),stop=move(f-c.wall,15);
  const prefix=move(f-c.prefix,25),unit=move(f-c.unit,20);
  const at=[c.letters,c.letters,c.numbers,c.punct,c.space];
  const lineY=369,step=54;
  label(g,'预切分',L,156,1,P.white,'left',39);
  const pat=Math.max(move(f-c.regex,16)*(1-move(f-c.letters,18)),prefix);
  letter(g,'[ ]?\\p{L}+',L+108,220,32,pat,P.green);
  // The white source line uses one monospace advance per character; pieces
  // retain exactly those characters as the blade opens real gaps.
  letter(g,visible(pretext),960,203,51);
  const half=pretext.length*51*.602/2;
  g.path([[960-half,176],[960-half,162],[960+half,162],[960+half,176]],P.white,2.2,.70,true);
  let x=L+5,index=0;
  const top=354,base=655;
  for(let i=0;i<fragments.length;i++){
    const s=fragments[i],w=widths[i],col=splitInks[i],cx=x+w/2;
    const gain=1-prefix*(i===1?0:.80);
    g.glass([x,top,w,101],col,divide*gain);
    const initialX=960+(index+s.length/2-pretext.length/2)*step*.61;
    letter(g,visible(s),mix(initialX,cx,divide),mix(266,lineY+35,divide),50,(.25+.75*divide)*gain);
    const lit=move(f-at[i],16);
    label(g,classes[i],cx,509,(.18+.82*lit)*gain,col,'center',38);
    if(i){
      const bx=x-gap/2,h=move(f-c.cut-(i-1)*9,24);
      if(h){
        g.line([bx,283,bx,mix(283,base+63,h)],col,2.8,Math.max(.45,gain)*h,false,true,true);
        g.path([[bx-10,273],[bx,285],[bx+10,273]],col,2.5,h);
      }
    }
    x+=w+gap;index+=s.length;
  }
  // A merge window approaches from each fragment and stops on its own side.
  const wall=L+5+widths[0]+gap+widths[1]+gap/2;
  if(f>=c.merge){
    const travel=move(f-c.merge,c.wall-c.merge),a=1-prefix;
    g.line([wall-164,597,wall-mix(130,16,travel),597],P.green,3,a,true,true);
    g.line([wall+164,597,wall+mix(130,16,travel),597],P.purple,3,a,true,true);
    g.path([[wall-8,578],[wall-8,615]],P.coral,4,stop*a);
    g.path([[wall+8,578],[wall+8,615]],P.coral,4,stop*a);
  }
  if(prefix){
    const left=L+5+widths[0]+gap;
    const x=left+widths[1]/2;
    g.line([x,541,x,599],P.green,2.5,prefix,true,true);
    g.glass([left+13,615,widths[1]-26,100],P.green,prefix);
    letter(g,'␣you',x,665,65,prefix);
    const hx=x-60;
    g.line([hx-19,733,hx+20,733],P.gold,4,prefix);
    if(unit)id(g,'ID '+greeting.en[1],x,807,44,unit,P.green);
  }
}
export function regexSplit(g:Stage,b:Clock){
  const f=b.frame,c=b.row.cues;
  // Carry the three redundancies through the cut, then replace the material
  // at the start of the new sentence. No double exposure of the two tapes.
  if(f<30){weldDesk(g,[1,1,1],[1,1,1],1,1);for(const m of g.items)m.a*=1-move(f,30);return;}
  splitBench(g,b);
  const a=move(f-30,18);
  for(const m of g.items)m.a*=a;
  if(f>=c.cut&&f<c.cut+40){
    const age=move(f-c.cut,40),y=mix(261,333,age),x=L+5+widths[0]+gap/2;
    g.path([[x-16,y-30],[x,y-10],[x,y]],P.gold,4,1-age);
  }
}
