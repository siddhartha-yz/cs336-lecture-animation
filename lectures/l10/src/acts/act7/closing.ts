import {Stage, P, before, bracket, ease, ink, mix, move, on, term, tile, trace,
  type Painter, type Point} from './drawing';

// The notch, example prompt, fixed weight matrix and first output use the shot-1 coordinates.
const requestX=260, firstX=1430, railY=660;
function model(g: Stage, a: number) {
  g.glass([695,245,410,234],P.blue,a);
  ink(g,'W',793.4,362,46,a);
  for(let r=0;r<4;r++) for(let c=0;c<5;c++) {
    const v=[1,.26,.6,.18,.78][(2*r+c)%5];
    g.data([869.7+c*40.18,293.8+r*35.1,35.18,31.1],P.lightCyan,.88*v*a);
  }
}

function inferenceRoutes(g: Stage, a: number, state: number, linear: number, diffusion: number,
    update: number, compress: number, denoise: number) {
  const x=280, pitch=169, top=286, lower=635;
  const names=[['State space',state],['Linear attention',linear],['Diffusion',diffusion]] as const;
  for(const [s,alpha] of names) ink(g,s,1645,130,37,alpha,P.lightCyan,'right');
  // One fixed strip of positions. The state update consumes the current input,
  // linear attention reads a summary with a query, diffusion revisits the whole strip.
  for(let i=0;i<8;i++) {
    const xx=x+i*pitch, prior=.18+.82*ease(denoise*1.5-(i%3)*.18);
    g.rect([xx,top,139,70],P.lightCyan,1.6,a,true);
    const dataAlpha=state*.86+linear*.86+diffusion*.87*prior;
    g.data([xx+10,top+10,119,50],i===7?P.gold:P.cyan,Math.min(1,dataAlpha));
    const middle=xx+69.5;
    g.line([middle,top+83,middle,lower-55],P.purple,1.5,diffusion*.57,false,true,true);
    const yy=mix(lower-34,top+93,denoise);
    g.dot(middle,yy,6,P.gold,diffusion*ease(denoise/.08)*ease((1-denoise)/.09),true);
    g.rect([xx,lower-40,139,80],P.purple,1.6,diffusion,true);
    for(let k=0;k<3;k++) {
      const h=12+((2*i+3*k)%5)*8;
      g.data([xx+13+k*41,lower+26-h,30,h],P.purple,.87*diffusion);
    }
  }
  const recent=x+6*pitch+69.5;
  const recurrent=state+linear;
  const read: Point[]=[[1097,lower],[1532,lower],[1532,top+82]];
  g.path(read,P.gold,2,recurrent,true);
  trace(g,read,update,P.gold,state);
  trace(g,read,compress,P.gold,linear);
  g.glass([824,lower-55,273,110],P.blue,recurrent);
  ink(g,'hₜ',961,lower,47,state);
  ink(g,'Sₜ',896,lower,43,linear);
  for(let r=0;r<3;r++) for(let c=0;c<3;c++)
    g.data([972+c*26,lower-34+r*24,21,20],P.lightCyan,linear*.88);
  const loop: Point[]=[[824,lower+18],[730,lower+18],[730,lower-125],[914,lower-125],[914,lower-61]];
  g.path(loop,P.cyan,2.4,state,true);
  trace(g,loop,update,P.lightCyan,state);
  const input: Point[]=[[recent,top+78],[recent,469],[1018,469],[1018,lower-60]];
  g.path(input,P.cyan,2,state,true);
  trace(g,input,update,P.lightCyan,state);
  for(let i=0;i<4;i++) {
    const cx=x+(i*2+.5)*pitch;
    const route: Point[]=[[cx,top+78],[cx,410+i*30],[951,410+i*30],[951,lower-60]];
    g.path(route,P.lightCyan,1.7,linear*.62,true);
    trace(g,route,compress,P.lightCyan,linear);
  }
  ink(g,'q',1581,514,31,linear,P.gold);
}

export const closing: Painter = (g,b) => {
  const base=before(b,'state',56);
  const made=on(b,'token'), history=on(b,'history'), arrival=on(b,'live');
  const prompt: Point[]=[[494,362],[695,362]];
  term(g,'推理','Inference',184,109,b.intro()*before(b,'lecture',44));
  g.line([requestX,railY,1660,railY],P.axis,2,base,true,true);
  g.line([requestX,railY-16,requestX,railY+16],P.cyan,3,base,false,true);
  g.line([requestX,405,requestX,railY-19],P.cyan,2,.65*base,false,true,true);
  ink(g,'t₀',requestX,716,35,base,P.cyan);
  ink(g,'t₁',firstX,716,35,base*made,P.gold);
  tile(g,[184,319,310,86],'a language',P.cyan,base,37);
  g.path(prompt,P.lightCyan,2.5,.68*base,true);
  model(g,base);
  const out: Point[]=[[1105,362],[firstX-83,362]];
  g.path(out,P.axis,1.5,base,true);
  trace(g,out,move(b,'transformer','token'),P.gold,base);
  tile(g,[firstX-83,320,166,84],'model',P.gold,base*made,36);
  g.line([firstX,405,firstX,railY-17],P.gold,1.6,base*made*.7,false,true,true);
  g.line([firstX,railY-16,firstX,railY+16],P.gold,4,base*made,false,true);
  const compact=move(b,'store','precision'), check=on(b,'check');
  const bandwidth: Point[]=[[465,551],[1291,551],[1291,390]];
  ink(g,'HBM',422,551,28,history*base,P.lightCyan,'right');
  g.path(bandwidth,P.cyan,2.2,history*base,true);
  for(let i=0;i<8;i++) {
    const xx=513+i*65, w=mix(49,22,compact);
    g.data([xx,503,w,23],P.blue,.87*history*base);
  }
  trace(g,bandwidth,move(b,'move','repeat'),P.lightCyan,base);
  trace(g,bandwidth,move(b,'repeat','people'),P.lightCyan,base);
  const arrivals: Point[]=[[552,614],[1230,614]];
  g.path(arrivals,P.purple,2,arrival*base,true,true);
  for(const x of [590,757,1056])
    g.line([x,599,x,629],P.purple,3,arrival*base,false,true);
  trace(g,arrivals,move(b,'live','arrive'),P.purple,base);
  bracket(g,1186,firstX+79,440,-9,P.gold,check*base);
  const phase=on(b,'state',22)*before(b,'lecture',28);
  const state=phase*before(b,'linear',20);
  const linear=on(b,'linear',20)*before(b,'diffusion',20);
  const diffuse=on(b,'diffusion',26)*before(b,'lecture',28);
  inferenceRoutes(g,phase,state,linear,diffuse,move(b,'state','linear'),
    move(b,'linear','diffusion'),move(b,'diffusion','inference'));

  // The shared compositor freezes the last voiced pose during the signed 90-frame tail.
  const end=b.row.frames-1, fade=ease((end-b.frame)/(end-b.row.cues.part));
  const credit=on(b,'lecture',22)*mix(.78,1,on(b,'scaling'))*fade;
  ink(g,'Tatsunori Hashimoto',960,395,74,on(b,'name',25)*fade);
  term(g,'缩放定律（二）','Scaling laws, part two',960,517,credit,'center',46);
};
