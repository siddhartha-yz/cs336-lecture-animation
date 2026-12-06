import {Clock, Stage, mix, type Pose} from '../../stage';
import {PALETTE as P} from '../../theme/palette';
import {at, glyphs, left, math, mono, octets, term, visible} from './bench';

export function choose(g:Stage,b:Clock):Pose[]{
  const intro=b.intro(.30), lift=at(b,'foundation',57);
  // The three completed experiments remain visible as a small register above
  // the scale. The camera moves only this layer, never the hanging weights.
  const summary=new Stage(true);
  summary.camera(mix(1,.78,lift),0,0,[960,0]);
  const sy=mix(137,68,lift), opacity=intro*(1-.82*lift);
  term(summary,'分词 · Tokenizer',left,sy,32,opacity);
  summary.tex('|V|',972,sy,37,'formula',{color:P.white,a:opacity,align:'center'});
  math(summary,'B/token',1516,sy,35,opacity);
  const rows=[
    ['字符 · Character','149,813','1.54',P.purple],
    ['字节 · Byte','256','1.0',P.cyan],
    ['词 · Word','→ ∞','8.8',P.green],
  ];
  const keys=['character','byte','word'];
  rows.forEach(([name,v,ratio,col],i)=>{
    const y=mix(271+207*i,140+87*i,lift);
    const active=at(b,keys[i],23),next=i<2?at(b,keys[i+1],27):0;
    const a=opacity*(.19+.81*Math.max(1-at(b,'character',25),active))*(1-.80*next*(1-lift));
    term(summary,name,left,y,38,a);
    math(summary,v,974,y,54,a,col);
    math(summary,ratio,1517,y,53,a,col);
    const by=y+mix(64,33,lift),bx=left;
    if(i===0)glyphs.forEach((s,k)=>{
      summary.glass([bx+k*33,by-16,30,32],col,a);
      mono(summary,visible(s),bx+k*33+15,by,26,a);
    });
    else if(i===1)octets.forEach((_,k)=>summary.data([bx+k*21,by-7,18,14],col,a));
    else {
      summary.glass([bx,by-18,109,36],P.coral,a);
      mono(summary,'UNK',bx+54,by,27,a);
    }
    // The measured lengths are from the two specimens at right. A numerical
    // bar is meaningful here, whereas a linear picture of an infinite V isn't.
    const length=(i===0?octets.length/glyphs.length:i===1?1:8.8)*26;
    summary.data([1193,by-5,length,10],col,a);
    const note=['20 B / 13','1 B / 1','44 B / 5'][i];
    mono(summary,note,1529,by,26,a);
  });

  const raise=at(b,'foundation',28,54);
  if(raise>0){
    const a=raise,add1=at(b,'merge',44),add2=at(b,'target',44);
    const joins=add1+add2;
    const angle=mix(.086,-.086,joins/2);
    const cx=960,cy=538,dx=566*Math.cos(angle),dy=566*Math.sin(angle);
    const lx=cx-dx,rx=cx+dx,ly=cy-dy,ry=cy+dy;
    term(g,'字节底座 · Byte base',lx,309,31,a,P.lightCyan,'center');
    term(g,'序列长度 · Sequence length',rx,309,31,a,P.gold,'center');
    math(g,'256',lx-51,400,79,a,P.lightCyan);
    g.tex('\\to V',lx+108,397,60,'formula',{color:P.lightCyan,a:a*at(b,'target'),align:'center'});
    math(g,'L = '+(add2>=.68?1:add1>=.68?2:3),rx,400,78,a,P.gold);

    g.line([lx,ly,rx,ry],P.white,6,a,false,true);
    g.path([[cx-92,770],[cx,cy+12],[cx+92,770],[cx-92,770]],P.lightCyan,3.2,a,true);
    g.line([cx-137,773,cx+137,773],P.lightCyan,3.4,a,false,true);
    g.dot(cx,cy,11,P.gold,a,true);
    [[lx,ly,P.lightCyan],[rx,ry,P.gold]].forEach(([xx,yy,ink])=>{
      const x=Number(xx),y=Number(yy),col=String(ink),bottom=y+201;
      g.path([[x-133,bottom],[x-133,bottom-26],[x,y+7],[x+133,bottom-26],[x+133,bottom]],col,2.1,a*.88,true);
      g.line([x-148,bottom,x+148,bottom],col,3.4,a,false,true);
    });
    const deck=ly+197,bx=lx-80,by=deck-70;
    for(let r=0;r<16;r++)for(let c=0;c<16;c++)
      g.data([bx+c*10,by+r*4.36,9.2,3.71],P.lightCyan,a*.93);
    ['th','the'].forEach((s,i)=>{
      const t=i===0?add1:add2, w=i===0?42:52, x=lx+(i===0?-50:-2);
      const y=by-37,h=31;
      g.rect([x,y,w,h],P.cyan,1.6,a*(.6+.4*t),true,true);
      g.glass([x,y,w,h],P.cyan,a*t);
      mono(g,s,x+w/2,y+h/2,22,a*t);
    });

    // Each new dictionary entry consumes the same adjacent symbols on the
    // other pan. The surviving token has a constant type size throughout.
    const y=ry+143,output=add2>=.68?['the']:add1>=.68?['th','e']:['t','h','e'];
    const contracting=add1>0&&add1<.68?add1:add2>0&&add2<.68?add2:0;
    const spread=1-contracting*.61, pitch=61*spread;
    output.forEach((s,i)=>{
      const x=rx+(i-(output.length-1)/2)*pitch,w=output.length===1?79:output.length===2&&i===0?62:47;
      g.glass([x-w/2,y,w,48],P.gold,a);
      mono(g,s,x,y+24,29,a*(1-contracting));
    });
    math(g,'?',cx,409,90,a*at(b,'ask',22),P.gold);
    term(g,'自适应合并 · Adaptive merge',cx,486,28,a*at(b,'merge'),P.gold,'center');
  }
  return [summary.pose,g.pose];
}
