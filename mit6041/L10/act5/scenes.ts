import {Clock, PALETTE as P, Stage, type Point, type Shot, type Table, mix, onAt} from '../../../studio/core';

const L = 320, R = 1560, Y = 630, W = R - L;
const tex = String.raw;
const ink = (color:string,s:string) => tex`\textcolor{${color}}{${s}}`;
const V = ink(P.cyan,'V'), T = ink(P.green,'T'), t = ink(P.gold,'t');
const trip = tex`${T}=\frac{200}{${V}}`;
const q = tex`\frac{200}{${t}}`;
const event = tex`P\!\left(${V}\ge ${q}\right)`;
const cdf = tex`F_{${T}}(${t})`;
const height = tex`\frac{1}{30}`;
const width = tex`\left(60-${q}\right)`;
const support = tex`\frac{200}{60}<${t}<\frac{200}{30}`;
const points = (f:(u:number)=>Point,n=100) => Array.from({length:n+1},(_,i)=>f(i/n));

function label(g:Stage,s:string,x:number,y:number,a=1,c:string=P.white,size=42) {
  g.tex(s,x,y,size,'formula',{a,color:c});
}

// Stroke the new TeX on its spoken cue. The outgoing phase is opacity only:
// an established term remains fully inked when it moves or leaves the board.
function pen(g:Stage,b:Clock,start:number,duration:number,s:string,x:number,y:number,
             size:number,visible=1,color:string=P.white) {
  g.tex(s,x,y,size,'formula',{color,a:visible*onAt(b,start,14),write:onAt(b,start,duration)});
}

// The dial unrolls into the top edge of the uniform density. No numerical
// reading other than the two endpoints: the hand is a free parameter.
function dial(g:Stage,a:number,u:number,h:number,lo:number,hi:number,flat:number,up:number){
  const pt = (v:number,r=264):Point => {
    const z=Math.PI*(1-v);
    return [mix(960+r*Math.cos(z),L+W*v,flat),mix(457-r*Math.sin(z),Y-244*up+264-r,flat)];
  };
  g.path(points(v=>pt(v)),P.cyan,5,a,true);
  for(let i=0;i<=30;i++) g.line([...pt(i/30),...pt(i/30,i%5 ? 249:231)],P.white,2.5,a*(1-flat));
  const [x,y]=pt(u,223);
  g.line([960,457,x,y],P.gold,5,h*(1-flat),false,true);
  g.dot(960,457,9,P.gold,h*(1-flat));
  label(g,'V',960,520,h*(1-flat),P.cyan,56);
  label(g,'30',mix(696,L,flat),mix(505,Y+50,flat),lo);
  label(g,'60',mix(1224,R,flat),mix(505,Y+50,flat),hi);
}

function car(g:Stage,a:number,travel:number,d:number) {
  const x=mix(L,R,travel),y=705;
  const shape = (p:Point[])=>p.map(([i,j]):Point=>[i+x,j+y]);
  g.line([210,y,1710,y],P.gloss,4,a);
  g.poly(shape([[-115,-24],[-108,-56],[-76,-65],[-39,-98],[38,-98],[73,-61],[112,-47],[119,-26],[112,-17],[-109,-17]]),{fill:P.blue,fillAlpha:.46,line:P.cyan,st:3,a});
  g.poly(shape([[-61,-63],[-34,-90],[-10,-90],[-10,-63]]),{fill:P.bg,a});
  g.poly(shape([[-3,-63],[-3,-90],[34,-90],[60,-63]]),{fill:P.bg,a});
  g.line([x+96,y-44,x+109,y-39],P.white,7,a);
  for(const i of [-68,68]){
    const cx=x+i,cy=y-23;
    g.dot(cx,cy,26,P.bg,a);
    g.dot(cx,cy,20,P.white,a);
    g.dot(cx,cy,15,P.bg,a);
    for(let j=0;j<3;j++){
      const z=j*2*Math.PI/3+travel*W/24;
      g.line([cx,cy,cx+14*Math.cos(z),cy+14*Math.sin(z)],P.gloss,4,a);
    }
  }
  g.line([L,758,R,758],P.gold,3,d*a);
  for(const xx of [L,R])g.line([xx,742,xx,774],P.gold,4,d*a);
  label(g,'200',960,806,d*a,P.gold,48);
}

function travelTime(g:Stage,x:number,y:number,size:number,b?:Clock){
  const write=b?onAt(b,1346,53):1,rhs=b?onAt(b,1514,85):1;
  g.tex(T,x-size*1.56,y,size,'formula',{write,a:Math.min(1,write*5)});
  g.tex(tex`=\frac{200}{${V}}`,x+.53*size,y,size,'formula',{write:rhs,a:Math.min(1,rhs*5)});
}

// Horizontal coordinate u = (200/t - 30)/30. Corresponding normalised
// time coordinate (t - 200/60)/(200/30 - 200/60) = (1-u)/(1+u).
// Fold the same velocity axis to the left once, then hold it through the
// inverse event, its range, the rectangle and the derivative. The lower
// point is the *same* threshold in time coordinates, not an independent scan.
const v0=190, span=610, top=291, foot=465, timeY=682;
const areaExpr=tex`${height}\,${width}`;
function velocity(g:Stage,u:number,mark:number,tail:number,slide=1,rise=1,axes=1,opening=false) {
  const l=mix(L,v0,slide),w=mix(W,span,slide),h=mix(Y,foot,slide),k=mix(Y-244*rise,top,slide);
  const z=l+w,x=l+w*u;
  g.line([l-mix(140,75,slide),h,z+mix(150,58,slide),h],P.gloss,2.5,axes,true);
  label(g,'v',z+mix(200,91,slide),h,axes,P.cyan,46);
  label(g,'f_V(v)',mix(237,145,slide),k-40,axes,P.cyan,44);
  for(let i=0;i<=30;i++) {
    const xx=l+w*i/30,d=i%5?5:10;
    g.line([xx,h-d,xx,h+d],P.gloss,2,axes*(i%5?.53:1));
  }
  g.poly([[l,h],[l,k],[z,k],[z,h]],{fill:P.cyan,fillAlpha:.24,a:rise});
  g.poly([[x,h],[x,k],[z,k],[z,h]],{fill:P.gold,fillAlpha:.50,a:tail});
  g.path([[l,h],[l,k],[z,k],[z,h]],P.cyan,5,rise,true);
  g.path([[x,h],[z,h],[z,k],[x,k]],P.gold,4.5,tail);
  g.line([x,k-16,x,h+14],P.gold,4.5,mark,false,true);
  g.dot(x,k,8,P.gold,mark);
  label(g,q,x,h+70,mark,P.gold,39);
  label(g,'30',l,h+50,axes);label(g,'60',z,h+50,axes);
  if(!opening)travelTime(g,mix(599,406,slide),120,mix(68,61,slide));
}
function pair(g:Stage,u:number,lower:number,upper:number,link:number,select:number){
  const r=v0+span, x=v0+span*u,z=v0+span*(1-u)/(1+u);
  g.line([v0-75,timeY,r+58,timeY],P.gloss,2.5,upper,true);
  label(g,'t',r+91,timeY,upper,P.green,46);
  g.line([v0,timeY,r,timeY],P.green,5,lower,false,true);
  for(const [a,b,n,show] of [[v0,r,30,upper],[r,v0,60,lower]]){
    g.line([b,timeY-13,b,timeY+13],P.green,5,show);
    label(g,tex`\frac{200}{${n}}`,b,timeY+74,show,P.green,41);
    g.line([a,551,b,timeY-17],P.green,3,link*show,false,false,true);
  }
  for(let i=1;i<6;i++){
    const tick=v0+span*(6-i)/(6+i);
    g.line([tick,timeY-10,tick,timeY+10],P.green,3,select);
  }
  g.line([x,603,z,timeY-12],P.gold,3.5,select,true);
  g.dot(z,timeY,8,P.gold,select);
  label(g,'t',z,timeY+58,select,P.gold,46);
}

function line(g:Stage,s:string,h:number,write=1,a=1,size=58,x=1184){
  g.tex(s,x,h,size,'formula',{align:'left',write,a:a*Math.min(1,write*5)});
}
function head(g:Stage,s:string,h:number,write=1,a=1){
  g.tex(s,1155,h,58,'formula',{align:'right',write,a:a*Math.min(1,write*5)});
}

function curve(g:Stage,increasing:boolean,a:number,draw:number,u:number,probe:number,area:number) {
  const l=increasing?184:1114,w=600,y=670;
  const at=(v:number):Point=>[l+w*v,y-(increasing?380*v**3:420/(1+v))];
  const [x,h]=at(u);
  g.line([l-35,y,l+w+52,y],P.gloss,2.5,a,true);
  g.line([l,y+18,l,200],P.gloss,2.5,a,true);
  const color=increasing?P.cyan:P.green;
  label(g,increasing?'x':'v',l+w+85,y,a,P.cyan);
  if(!increasing){
    label(g,'30',l,y+43,a,P.cyan,38);
    label(g,'60',l+w,y+43,a,P.cyan,38);
  }
  label(g,increasing?'y':'t',l-42,207,a,P.green);
  for(let i=1;i<=5;i++){
    const x1=l+w*i/5,y1=y-83*i;
    g.line([x1,y-7,x1,y+7],P.gloss,2,a);
    g.line([l-7,y1,l+7,y1],P.gloss,2,a);
  }
  g.path(points(v=>at(draw*v)),color,5.5,a,true);
  g.path([[l,h],[x,h],[x,y]],P.gold,3,probe,false,true);
  g.dot(x,h,8,P.gold,probe,true);
  g.line([l,h,l,increasing?y:at(1)[1]],P.gold,5.5,area,false,true);
  g.line([x,y,increasing?l:l+w,y],P.gold,5.5,area,false,true);
}

function decreasing(g:Stage,b:Clock) {
  const first=onAt(b,0,76),second=onAt(b,451,70);
  const v=onAt(b,630,93),scan=onAt(b,1234,171);
  const u=.18+.58*v-.5*scan;
  curve(g,true,first,onAt(b,211,114),.1+.8*onAt(b,323,105),onAt(b,323),onAt(b,875));
  curve(g,false,second,onAt(b,530,110),u,onAt(b,630),onAt(b,1114));
  pen(g,b,211,76,tex`${ink(P.green,'Y')}=${ink(P.cyan,'X')}^3`,484,116,65);
  pen(g,b,530,78,trip,1414,125,60);

  pen(g,b,875,67,tex`${T}\le ${t}`,1170,807,58);
  pen(g,b,1114,62,tex`\Longleftrightarrow`,1350,807,54,1,P.gold);
  pen(g,b,1114,88,tex`${V}\ge ${q}`,1570,790,52);
  const rev=onAt(b,1788,78);
  g.line([1148,855,1148+55*rev,855],P.coral,5,rev);
  g.line([1519,855,1519+56*rev,855],P.coral,5,rev);
}

const SCENES:Record<string,(g:Stage,b:Clock)=>void> = {
  a5_01_cruise(g,b) {
    const out=1-onAt(b,330,100);
    curve(g,true,out,1,.25+.51*onAt(b,104,156),out,out);
    label(g,tex`${ink(P.green,'Y')}=${ink(P.cyan,'X')}^3`,484,116,out,P.white,65);
    const flat=onAt(b,1843,165),up=onAt(b,2170,204);
    const release=1-onAt(b,1891,107);
    const hand=.14+.29*onAt(b,493,100);
    // A fixed cruise setting means constant road speed until arrival.
    const travel=Math.max(0,Math.min(1,(b.frame-593)/(1634-593)));
    car(g,onAt(b,378,80)*(1-onAt(b,1691,77)),travel,onAt(b,1231));
    dial(g,onAt(b,349,114)*(1-up),hand,onAt(b,493)*release,onAt(b,1032)*release,onAt(b,1085)*release,flat,up);
    const between=onAt(b,1008,123);
    g.path(points(v=>[960-264*Math.cos(Math.PI*v*between),457-264*Math.sin(Math.PI*v*between)]),P.gold,6,between*(1-onAt(b,1154,70)));
    const move=onAt(b,2652,128);
    travelTime(g,mix(960,599,move),mix(98,120,move),68,b);
    const show=onAt(b,2053,74);
    if(show>0){
      const u=.43+.36*onAt(b,2436,148);
      velocity(g,u,0,0,0,up,show,true);
      g.dot(L+W*u,Y-244*up,11,P.gold,show*(1-onAt(b,2652)));
    }
    pen(g,b,2784,98,tex`f_{${V}}(v)\;\longrightarrow\;f_{${T}}(t)\;?`,1300,126,60);
  },
  a5_02_time(g,b) {
    const slide=onAt(b,85,118);
    velocity(g,.45,0,0,slide);
    label(g,tex`f_{${V}}(v)\;\longrightarrow\;f_{${T}}(t)\;?`,1300,126,1-onAt(b,85,67),P.white,60);
    head(g,cdf,139,onAt(b,275,77));
    line(g,tex`=P(${T}\le ${t})`,139,onAt(b,602,114));
    const scale=onAt(b,485,76)*(1-onAt(b,1099,60)),cut=onAt(b,709,72)*scale;
    g.line([115,timeY,858,timeY],P.gloss,3,scale,true);
    label(g,'t',891,timeY,scale,P.green,46);
    g.dot(515,timeY,9,P.gold,cut);
    g.line([515,timeY,mix(515,125,onAt(b,709,72)),timeY],P.gold,6,cut,true);
    label(g,'t',515,timeY+55,cut,P.gold,45);
    line(g,tex`=P\!\left(\frac{200}{${V}}\le ${t}\right)`,326,onAt(b,1128,120));
    const k=onAt(b,1403,103);
    g.line([v0,top,v0+span*k,top],P.white,5,k*(1-onAt(b,1679)));
    line(g,tex`=${event}`,526,onAt(b,1915,133));
    label(g,'?',1707,526,onAt(b,2231),P.gold,72);
  },
  a5_03_range(g,b) {
    const before=1-onAt(b,0,46),fold=onAt(b,78,107);
    head(g,cdf,139);
    line(g,tex`=P(${T}\le ${t})`,139,1,before);
    line(g,tex`=P\!\left(\frac{200}{${V}}\le ${t}\right)`,326,1,before);
    line(g,tex`=${event}`,mix(526,139,fold));
    label(g,'?',1707,526,before,P.gold,72);
    const u=.45-.18*onAt(b,1200,141)+.18*onAt(b,1649,138);
    velocity(g,u,onAt(b,236),0);
    line(g,tex`30<${q}<60`,352,onAt(b,551,144));
    pair(g,u,onAt(b,1033),onAt(b,884),onAt(b,884)*(1-onAt(b,1099,68)),onAt(b,1180));
    line(g,support,570,onAt(b,1543,92));
    const suggest=onAt(b,2147,62);
    g.line([v0+span*u,foot,v0+span*mix(u,1,suggest),foot],P.gold,5,suggest);
  },
  a5_04_tail(g,b) {
    const u=.45-.12*onAt(b,1925,176);
    velocity(g,u,1,onAt(b,456,126));
    pair(g,u,1,1,0,1);
    head(g,cdf,139);
    line(g,tex`=${event}`,139);
    line(g,tex`30<${q}<60`,352,1,1-onAt(b,43,64));
    line(g,support,mix(570,704,onAt(b,1644,86)),1,1,mix(58,51,onAt(b,1644,86)));
    const right=v0+span,x=v0+span*u;
    g.line([x,foot,right,foot],P.gold,5,1-onAt(b,456,126));
    const heightMark=onAt(b,772,68),base=onAt(b,988,155);
    const measure=1-onAt(b,1513,66);
    g.line([right+26,foot,right+26,mix(foot,top,heightMark)],P.gold,5,measure*heightMark);
    for(const y of [top,foot])g.line([right+15,y,right+37,y],P.gold,4,measure*heightMark);
    pen(g,b,874,58,height,right+91,381,47,measure,P.gold);
    g.line([x,top-34,mix(x,right,base),top-34],P.gold,5,base*measure);
    for(const xx of [x,right])g.line([xx,top-44,xx,top-24],P.gold,4,base*measure);
    pen(g,b,1274,104,tex`60-${q}`,(x+right)/2,201,38,measure,P.gold);
    line(g,tex`=${height}`,326,onAt(b,874,70));
    line(g,width,326,onAt(b,1319,107),1,58,1352);
  },
  a5_05_differentiate(g,b) {
    // The area stays visible while differentiating: only the moving
    // endpoint contributes; its two minus signs cancel.
    const work=1-onAt(b,1858,104);
    const u=.33+.17*onAt(b,602,107);
    velocity(g,u,work,work);
    pair(g,u,work,work,0,work);
    const lift=onAt(b,70,110);
    head(g,cdf,139,1,work);
    line(g,tex`=${event}`,139,1,1-onAt(b,0,63));
    line(g,tex`=${height}`,mix(326,139,lift),1,work);
    line(g,width,mix(326,139,lift),1,work,58,1352);
    line(g,support,704,1,work,51);
    head(g,tex`f_{${T}}(${t})`,326,onAt(b,121,93),work);
    line(g,tex`=\frac{d}{dt}\!\left[${areaExpr}\right]`,326,onAt(b,383,123),work,54);
    line(g,tex`=\frac{200}{30}`,514,onAt(b,838,84),work);
    line(g,tex`\cdot\;\frac1{${t}^2}`,514,onAt(b,936,130),work,58,1377);
    g.line([1204,788,1204+390*onAt(b,1279,79),788],P.gold,4,onAt(b,1279,79)*work);
    label(g,'?',1380,320,onAt(b,1952),P.gold,80);
  },
  a5_06_decreasing:decreasing,
};

export function paintAct(g:Stage,b:Clock,row:Shot,_table:Table):void {
  const fn=SCENES[row.id];
  if(!fn) throw new Error(`Missing painter for scene ${row.id}`);
  fn(g,b);
}
