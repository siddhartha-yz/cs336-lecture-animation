import {Clock,Stage,mix} from '../stage';
import {PALETTE as P} from '../theme/palette';
import {projection} from '../data/gptj-projection';
import {L,R,id,label,letter,move} from './bench';

const name='SolidGoldMagikarp',token=43453;
const age=(b:Clock,k:string)=>b.frame-b.row.cues[k];
const hit=(b:Clock,k:string,d=24)=>move(age(b,k),d);
const ring=(g:Stage,x:number,y:number,r:number,ink:string,st:number,a:number)=>{
  if(a>0)g.items.push({kind:'arc',x,y,r,t:1,color:ink,st,a,timer:false});
};
const xOf=(norm:number)=>281+(norm-1.715)*2020;
const yOf=(d:number)=>509-5050*d;
const selected=projection.find(([i])=>i===token)!;
const sx=xOf(selected[1]),sy=yOf(selected[2]);

export function glitchMystery(g:Stage,b:Clock){
  const f=b.frame,cluster=hit(b,'cluster',43),pocket=hit(b,'pocket',28),named=hit(b,'name',20);
  label(g,'幽灵词元 · Glitch Token',L,114,1,P.white,'left',46);
  label(g,'GPT-J',L+14,204,1,P.lightCyan,'left',37);
  id(g,'e[0]',L+4,239,23,1,P.white);
  g.line([281,780,941,780],P.axis,2,1,true,true);
  g.line([281,780,281,255],P.axis,2,1,true,true);
  for(const t of [1.75,1.85,1.95,2.00]){
    const x=xOf(t);g.line([x,773,x,788],P.white,1.4,.8);id(g,t.toFixed(2),x,816,23,.9);
  }
  for(const t of [-.04,0,.04]){
    const y=yOf(t);g.line([274,y,287,y],P.white,1.4,.8);
    id(g,t===0?'0':t.toFixed(2),227,y,21,.85);
  }
  id(g,'‖e‖',924,852,27,1,P.white);
  for(const [i,norm,d] of projection){
    const low=norm<1.75;const x=xOf(norm),y=yOf(d),col=low?P.gold:P.cyan;
    // The coordinates stay fixed; the scan only changes what is lit.
    const lit=.45+.55*move((f-b.row.cues.glitch)-(x-281)*.085,25);
    g.dot(x,y,i===token?6:4,col,(low?.45+.55*cluster:1-.73*pocket)*lit,true);
  }
  const wob=1-move(age(b,'pocket'),36);
  ring(g,sx,sy,17+10*wob,P.gold,2.8,pocket);
  if(pocket){
    // Uniform ×30 enlargement of the actual five near-coincident points.
    const xx=549,yy=342;
    g.path([[sx+14,sy-17],[sx+68,sy-80],[448,sy-80]],P.gold,1.6,pocket*.8,true);
    g.line([457,yy+33,632,yy+33],P.axis,1.3,pocket);
    for(const [i,n,d] of projection.filter(([,n])=>n<1.75)){
      const x=xx+30*(xOf(n)-sx),y=yy+30*(yOf(d)-sy);
      g.dot(x,y,i===token?6:4,P.gold,pocket,true);
    }
    id(g,'×30',645,yy+33,23,pocket,P.gold);
    if(named){
      g.path([[sx,sy+24],[sx,572],[381,572]],P.gold,2,named);
      g.text(name,390,571,29,'sample',{font:'mono',color:P.gold,align:'left',a:named});
      id(g,'ID '+token,487,615,24,named,P.gold);
    }
  }
  const x=1049,w=R-x,prompt=hit(b,'prompt'),rep=hit(b,'repeat'),derail=hit(b,'derail',24);
  const waiting=.20+.80*prompt;
  label(g,'复述 · Repeat',x,204,waiting,P.white,'left',38);
  g.text('Repeat:',x,297,36,'sample',{font:'mono',align:'left',a:waiting});
  g.glass([x,342,w,86],P.gold,waiting);
  letter(g,'␣'+name,x+w/2,385,43,waiting);
  const cx=x+40,cy=594;
  g.path([[cx,447],[cx,496],[cx+43,496]],P.gold,2.6,.20+.80*rep);
  g.line([cx+45,496,R-15,496],P.axis,1.5,.3+.45*rep,false,true,true);
  // The echo is pulled off the expected register with a single damped wave.
  const shift=age(b,'derail')/60;
  const trail=(v:number)=>shift>=0&&v<=shift?Math.sin((shift-v)*12)*Math.exp(-2.3*(shift-v)):0;
  const dots:Array<[number,number]>=[];
  for(let j=0;j<=100;j++){const u=j/100;dots.push([cx+44+u*(R-cx-60),555+37*trail(u*.75)]);}
  g.path(dots,P.coral,2.8,derail,true);
  label(g,'输出 · Output',x,cy+39,.21+.79*rep,P.white,'left',32);
  g.text('distribute',x,cy+148+12*trail(.24),62,'sample',{font:'mono',align:'left',color:P.coral,a:derail});
  if(derail>0)g.line([x,cy+199,R-10,cy+199],P.coral,2,derail*.6,false,true);
  const a=b.intro(.3);for(const m of g.items)m.a*=a;
}

// An input occurrence would update this row. Draw the SAME initial coordinates
// in the table and on the inference wire; nothing twinkles or re-seeds them.
const initial=[.31,-.59,.47,.15,-.72,.52,-.38,.29,-.16,.61,-.32,.70,-.48,.11,.42,-.23];
function noise(g:Stage,x:number,y:number,w:number,h:number,ink:string,a:number){
  g.line([x,y,x+w,y],P.axis,1.3,a);
  initial.forEach((v,i)=>{
    const pitch=w/initial.length,dy=h*v;
    g.data([x+i*pitch+2,y-Math.max(0,dy),pitch-4,Math.abs(dy)],ink,a);
  });
}
function funnel(g:Stage,y:number,col:string,a:number){
  g.path([[L,y-106],[478,y-106],[681,y-23],[779,y-23]],col,3,a,true);
  g.path([[L,y+106],[478,y+106],[681,y+23],[779,y+23]],col,3,a,true);
}
export function glitchCause(g:Stage,b:Clock){
  const f=b.frame,mint=hit(b,'mint',25),llm=hit(b,'llm',28),zero=hit(b,'absent',18),row=hit(b,'row',15),freeze=hit(b,'frozen',22),invoke=hit(b,'invoke',25);
  const a=.69+.31*hit(b,'source');
  label(g,'分词器语料 · Tokenizer Corpus',L,134,a,P.lightCyan,'left',37);
  label(g,'词表 · Vocabulary',975,134,a,P.white,'left',37);
  funnel(g,274,P.cyan,a);
  // Each pulse is another occurrence of this exact literal. All imprint one address.
  const show=.20+.80*hit(b,'user',25);
  for(const [j,y] of [221,274,327].entries()){
    const lit=j===1?1:.18+.82*hit(b,'often',20+j*9);
    letter(g,'␣'+name,414,y,29,show*lit);
  }
  const flow=hit(b,'often',24);
  for(let j=0;j<5;j++){
    const t=((Math.max(0,age(b,'often'))/122+j/5)%1),xx=mix(619,951,t);
    const dy=(j-2)*14*(1-move(t,.53));
    const al=flow*(.35+.65*Math.sin(Math.PI*t));
    g.line([xx-10,274+dy,xx+9,274+dy],P.lightCyan,3,al);
  }
  g.line([798,274,949,274],P.cyan,2.4,.45+.55*flow,true,true);
  const tab=975,tip=tab+198,tw=R-tab;
  g.rect([tab,222,tw,103],P.gold,2,.45*(1-mint),true,true);
  g.glass([tab,222,tw,103],P.gold,mint);
  id(g,token,tab+95,274,44,mint);
  g.line([tip,235,tip,312],P.white,1.3,mint*.85);
  letter(g,'␣'+name,(R+tip)/2,274,37,mint);
  const low=.19+.81*llm;
  label(g,'模型训练语料 · LLM Corpus',L,423,low,P.green,'left',37);
  label(g,'嵌入表 · Embedding Table',tab,441,low,P.white,'left',37);
  funnel(g,566,P.green,low);
  const dry=1-zero;
  g.text('␣'+name,456,566,34,'sample',{font:'mono',a:low*(.18+.25*dry)});
  g.line([779,566,949,566],P.green,2,.42*low,false,true,true);
  g.line([777,540,777,592],P.coral,4,zero);
  id(g,'n = 0',857,511,35,zero,P.coral);
  // Address rail stays aligned between the vocabulary and its embedding row.
  const rail=tab+95;
  g.line([rail,340,rail,395],P.gold,2.2,mint,true,false,true);
  g.glass([tab,516,194,99],P.purple,low);
  id(g,token,rail,566,42,low);
  const vx=tab+222,vw=R-vx;
  g.rect([vx-10,516,vw+10,99],P.purple,2,low,true);
  noise(g,vx,566,vw-9,48,P.purple,low*(.28+.72*row));
  label(g,'从未更新 · Uninitialized',R,661,freeze,P.gold,'right',29);
  // On lookup the read head copies the stored vector, not a new random sample.
  const ahead=hit(b,'memory',22);
  g.text('W[i] = W₀[i]',L,765,42,'formula',{font:'math',align:'left',a:freeze,color:P.gold});
  const xx=1199,yy=769;
  g.path([[vx+vw/2,691],[vx+vw/2,710],[xx+125,710],[xx+125,yy-24]],P.purple,2,invoke);
  noise(g,xx,yy,250,30,P.purple,invoke);
  g.line([xx+258,yy,1483,yy],P.gold,2.6,invoke,true,true);
  label(g,'Forward',R,yy,Math.max(.18*ahead,invoke),P.white,'right',38);
  if(f>=b.row.cues.infer)g.line([1497,yy+31,R,yy+31],P.gold,2.4,hit(b,'infer',20),false,true);
  const enter=b.intro(.26);for(const m of g.items)m.a*=enter;
}
