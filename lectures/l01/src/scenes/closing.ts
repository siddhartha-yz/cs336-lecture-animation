import {Clock,Stage,mix} from '../stage';
import {PALETTE as P} from '../theme/palette';
import serialized from '../data/serialization.json';
import {opening,raw} from '../data/specimens';
import {L,R,gateX,knife,label,letter,id,move} from './bench';

// Visible lines are excerpts of the same T-shirt record at 2:09:42.
// Each small rectangle counts one token of the COMPLETE serialization.
const formats=(['JSON','YAML'] as const).map((format,i)=>{
  const pieces=serialized[format],lines=pieces.join('').trimStart().split('\n').slice(0,5);
  return {format,pieces,count:pieces.length,ink:i?P.purple:P.cyan,lines:[...lines,'    …']};
});
function cost(g:Stage,b:Clock){
  for(const [k,doc] of formats.entries()){
    const x=k?1028:L,ink=doc.ink,t0=b.row.cues[k?'yaml':'json'];
    const light=move(b.frame-t0+7,10);
    label(g,doc.format,x,140,1,ink,'left',55);
    g.text(doc.count+' tokens',x+638,141,49,'number',{font:'math',align:'right',a:light,color:ink});
    for(const [i,line] of doc.lines.entries()){
      const y=228+i*44;
      g.text(line,x,y,31,'sample',{font:'mono',align:'left',a:(.72+.28*light)*(i===5?.55:1)});
    }
    // Print the actual token cuts beneath the five code lines. Whitespace is
    // counted too; pieces containing a line break continue on the next line.
    let line=0,col=0;
    const textTop=228,width=31*.602;
    for(const [n,piece] of doc.pieces.entries()){
      for(const [j,part] of piece.split('\n').entries()){
        if(j){line++;col=0;}
        const row=line-(k?1:0);
        if(part&&row>=0&&row<5){
          const xx=x+width*col,yy=textTop+44*row+22;
          g.line([xx+1,yy,xx+width*part.length-1,yy],n%2?ink:P.white,2,.48+.32*light,false,true);
        }
        col+=part.length;
      }
    }
    const blocks=32,dx=19.7,dy=49,top=541;
    const grow=move(b.frame-t0,30);
    for(let i=0;i<116;i++){
      const xx=x+i%blocks*dx,yy=top+Math.floor(i/blocks)*dy;
      if(i<doc.count){
        g.data([xx,yy,dx-3,34],ink,(.18+.82*move((grow*(doc.count+5)-i)/5,1)));
      }else g.rect([xx,yy,dx-3,34],P.axis,1,.55,true);
    }
    const a=move(b.frame-b.row.cues.same,20);
    g.line([x,754,x+31*dx+dx-3,754],P.axis,2,a,false,true);
    for(let j=0;j<=blocks;j+=8)g.line([x+j*dx,747,x+j*dx,764],P.white,1.4,a*.7);
  }
  label(g,'cl100k_base',L,818,1,P.white,'left',26);
}
function gate(g:Stage,b:Clock){
  const f=b.frame,c=b.row.cues,a=move(f-c.row-15,26);
  const attach=move(f-c.gate,36),lens=move(f-c.grain,39),book=move(f-c.budget,20),spend=move(f-c.compute,22);
  const settle=move(f-c.return,39),forge=move(f-c.forged,30);
  label(g,'字符 · Characters',L,158,a,P.white,'left',40);
  label(g,'词元 · Tokens',1125,202,a,P.lightCyan,'left',40);
  g.text('分词器 · Tokenizer',gateX+43,305,44,'anchor',{font:'math',a:a*(.65+.35*attach),color:P.gold});
  const s=raw(opening),step=44,yy=439,sourceY=239;
  [...s].forEach((v,i)=>{
    letter(g,v,L+step*(i+.5),sourceY,48,a);
    g.line([L+i*step,sourceY+45,L+i*step,sourceY+62],P.white,1.6,a*.65);
  });
  const last=L+step*s.length;
  g.line([L,sourceY+52,last,sourceY+52],P.axis,2,a,false,true);
  g.line([last,sourceY+45,last,sourceY+62],P.white,1.6,a*.65);
  const seam=L+step*opening[0][0].length;
  g.path([[seam-9,sourceY-54],[seam,sourceY-42],[seam+9,sourceY-54]],P.gold,3,a*lens);
  for(const [i,z] of [[L,seam],[seam,last]].entries()){
    const [u,v]=z,ink=i?P.purple:P.cyan,cx=(u+v)/2,routeY=yy+19-i*36;
    g.path([[u+4,sourceY+79],[u+4,sourceY+90],[v-4,sourceY+90],[v-4,sourceY+79]],ink,3,a*(.4+.6*lens),true);
    g.path([[cx,sourceY+90],[cx,routeY],[gateX-40,routeY]],ink,2,a*(.43+.57*attach),true);
    g.line([gateX-67,routeY,gateX-40,routeY],ink,2,a*attach,true);
  }
  knife(g,gateX,yy,a);
  g.line([gateX+35,yy,1106,yy],P.gold,2,a*(.2+.8*attach),true,true);
  const xs=[1125,1388],ws=[245,284];
  opening.forEach(([word,n],i)=>{
    const x=xs[i],w=ws[i],ink=i?P.purple:P.cyan,cx=x+w/2;
    g.glass([x,yy-49,w,98],ink,a*(.35+.65*attach));
    letter(g,word,cx,yy,51,a);
    id(g,n,cx,yy+90,37,a*(.45+.55*attach),ink);
    // Keep the two addressed rows visible as a quiet context register.
    // Lift the two readouts together when the budget becomes the subject.
    const rack=yy+321;
    g.line([cx,yy+126,cx,rack-52],ink,2,a*(.3+.7*book),true,true);
    g.text('W['+n+']',cx,rack-19,30,'formula',{font:'mono',a:a*(.74+.26*spend)*(1-settle),color:ink});
    if(settle)id(g,'['+i+']',cx,rack-19,30,a*settle,ink);
    g.data([x,rack+11,w,11],ink,a*(.45+.55*book));
  });
  const traveling=move(f-c.chars,c.token-c.chars);
  if(traveling>0&&traveling<1)g.dot(mix(last+25,1111,traveling),yy,5,P.gold,a*Math.sin(Math.PI*traveling));
  g.text('把字拼成词元',595,706,61,'anchor',{a:a*forge,rise:forge,color:P.gold});
  g.text('CS336  ·  L01',595,791,32,'anchor',{font:'math',a:a*forge});
}
export function closing(g:Stage,b:Clock){
  const age=b.frame-b.row.cues.row;
  if(age<15){cost(g,b);const a=b.intro(.28)*(1-move(age,15));for(const m of g.items)m.a*=a;}
  else gate(g,b);
}
