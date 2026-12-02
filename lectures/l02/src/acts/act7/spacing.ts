import {P,type Painter,type Pt,at,interval,part,label,formula,line,trace,brace} from './instruments';

const gx=290,gy=235,pitchX=79,pitchY=62;
const layerW=65,layerH=43;
// The horizontal axis is log₂(segment length). Candidate schedules are the
// divisors of 64, so both residency terms can be drawn without rounding.
const sizes=[1,2,4,8,16,32,64];
const X=(i:number)=>1058+i*100,Y=(n:number)=>683-4.22*n;

export const spacing: Painter=(g,b)=>{
  const all=at(b,'all',37),none=at(b,'none',45),sweet=at(b,'sweet',36),
    pins=at(b,'eight',32),seg=at(b,'segment',36),finish=at(b,'once',20);
  label(g,'重计算 · Rematerialization',211,115,44);
  const cover=(1-none)*all,rewind=interval(b,'replay','sweet');
  // h_0, h_8, …, h_56 are the eight block INPUTS. The eighth output of
  // one row is the next row's input, not a ninth persistent checkpoint.
  const local=Math.min(7.999,interval(b,'segment','once')*8),activeRow=7-Math.floor(local);
  const prefix=63-Math.floor(rewind*62);
  for(let r=0;r<8;r++){
    const yy=gy+r*pitchY;
    label(g,'h'+String(8*r).replace(/\d/g,d=>'₀₁₂₃₄₅₆₇₈₉'[+d]),gx-30,yy+layerH/2,26,P.gold,pins,'right');
    g.data([gx-13,yy-2,8,layerH+4],P.gold,.88*pins);
    for(let k=0;k<8;k++){
      const x=gx+k*pitchX,z=8*r+k;
      g.rect([x,yy,layerW,layerH],P.lightCyan,1.4,.25+.3*(1-cover),true);
      const save=part(all,z/98,(z+30)/98)*(1-none);
      if(save>0)g.data([x,yy,layerW,layerH],P.orange,.88*save);
      if(none>0&&sweet<1&&z<=prefix){
        // Only the traveling cursor is live in the save-none algorithm.
        const j=Math.round((rewind*10%1)*prefix);
        if(z===j)g.data([x,yy,layerW,layerH],P.coral,.88*none*(1-sweet));
      }
      if(r===activeRow){
        const fill=part(local%1,k/11,(k+3)/11);
        g.data([x,yy,layerW,layerH],P.cyan,.88*seg*fill);
      }
    }
  }
  const xEnd=gx+7*pitchX+layerW;
  brace(g,gx,xEnd,gy+7*pitchY+layerH+29,P.gold,pins);
  label(g,'64 layers',gx,175,34,P.white,at(b,'sixtyfour'));
  formula(g,'8 × 8',xEnd,175,37,P.gold,pins,'right');
  formula(g,'M = O(L)',gx,788,42,P.orange,cover);
  formula(g,'M = O(1)',gx,788,42,P.coral,none*(1-sweet));
  formula(g,'8 checkpoints',gx,788,34,P.gold,pins);
  formula(g,'+   8 local',gx+307,788,34,P.cyan,seg);

  const tri=none*(1-sweet),a0=.18+.82*all;
  label(g,'计算 · Layer evaluations',1055,210,31,P.white,(1-sweet)*a0);
  formula(g,'O(L)',1057,291,56,P.orange,all*(1-none));
  formula(g,'O(L²)',1057,290,56,P.coral,at(b,'quadratic')*(1-sweet));
  // 63 + 62 + … + 1 prefix replays. Each row ends one layer earlier,
  // while all start at the same input (horizontal length is actual work).
  const bot=688,top=355,x0=1063,span=593;
  line(g,x0,bot,x0+span+10,bot,P.axis,1-sweet,1.7,true);
  line(g,x0,bot,x0,top-10,P.axis,1-sweet,1.7,true);
  for(let j=0;j<63;j++){
    const y=top+j*(bot-top)/63,p=part(rewind*1.7,j/64,(j+8)/64);
    if(p>0)line(g,x0+3,y,x0+3+(63-j)/63*span*p,y,P.coral,tri*.86,2);
  }
  g.path([[x0+4,top+8],[x0+4+span,top+8]],P.orange,5,all*(1-none),true);
  formula(g,'63 + 62 + … + 1',1056,758,35,P.coral,tri);

  label(g,'峰值驻留 · Live activations',1055,209,31,P.white,sweet);
  formula(g,'M(s) ≈ L/s + s',1055,291,47,P.white,at(b,'root'));
  line(g,X(0),683,X(6)+32,683,P.axis,sweet,1.7,true);
  line(g,X(0),683,X(0),364,P.axis,sweet,1.7,true);
  const curve:Pt[]=sizes.map((s,i)=>[X(i),Y(64/s+s)]);
  const term=(p:(s:number)=>number,c:string)=>{
    const pts:Pt[]=sizes.map((s,i)=>[X(i),Y(p(s))]);
    g.path(pts,c,2.3,sweet*.82,true);
  };
  term(s=>64/s,P.gold);term(s=>s,P.cyan);
  trace(g,curve,at(b,'root',65),P.white,sweet,3.2);
  sizes.forEach((s,i)=>{
    const x=X(i);
    line(g,x,683,x,692,P.axis,sweet,1.5);
    label(g,String(s),x,718,25,i===3?P.gold:P.white,sweet,'center');
  });
  line(g,X(3),Y(16),X(3),683,P.gold,pins,1.6,false,true);
  g.dot(X(3),Y(16),8,P.gold,pins,true);
  formula(g,'√L',X(3),Y(16)-48,36,P.gold,pins,'center');
  label(g,'s',X(6)+34,716,29,P.white,sweet);
  formula(g,'L/s',1098,395,28,P.gold,pins);
  formula(g,'s',1641,386,30,P.cyan,pins);
  formula(g,'O(√L) HBM',1055,782,40,P.gold,at(b,'cost'));
  label(g,'+1 forward',1663,784,34,P.cyan,finish,'right');
  g.text('Chen et al., 2016',1666,839,20,'source',{font:'serif',align:'right',color:P.white,a:.8});
};
