import {P, type Scene, type Pt, label, mono, math, on, mesh, trace} from './ink';
import {a100Wall,b200Event,dims,mlpSweeps} from './observations';

export const square:Scene=(g,b)=>{
  const x0=302,x1=1230,y0=663,top=184;
  const xx=(i:number)=>x0+(x1-x0)*i/4;
  const yy=(ms:number)=>y0-(Math.log2(ms)-Math.log2(.4))/Math.log2(300/.4)*(y0-top);
  mono(g,'a @ b',197,92,43,P.white,1,'left');
  label(g,'方阵 · Square GEMM',422,92,29,P.lightCyan,1,'left');
  g.line([x0-24,y0,x1+49,y0],P.axis,2,1,true,true);
  g.line([x0-24,y0,x0-24,top-34],P.axis,2,1,true,true);
  math(g,'ms',246,top-33,30,P.white,1,'right');
  for(const t of [1,10,100]){
    const y=yy(t);
    g.line([x0-32,y,x0-18,y],P.axis,2);
    math(g,String(t),x0-54,y,26,P.white,1,'right');
  }
  const ticks=['n1024','n2048','n4096','n8192','n16384'];
  for(let i=0;i<5;i++){
    const x=xx(i),u=on(b,ticks[i],24);
    g.line([x,y0,x,y0+9],P.axis,2);
    math(g,String(dims[i]),x,y0+45,27,P.white,.42+.58*u);
    if(i>0)trace(g,[[xx(i-1),yy(a100Wall[i-1])],[x,yy(a100Wall[i])]],u,P.gold,4);
    g.dot(x,yy(a100Wall[i]),8,P.gold,u,true);
  }
  label(g,'边长 · dim',765,777,29);
  const theory=on(b,'cubic',28),eight=on(b,'eight');
  g.line([xx(2),yy(5.25),xx(4),yy(5.25*64)],P.white,2,theory,false,true,true);
  g.tex('\\propto N^3',953,215,42,'formula',{color:P.white,a:theory,write:theory});
  mono(g,'2× dim',1510,204,32,P.white,eight);
  math(g,'8× FLOPs',1510,273,51,P.gold,eight);
  const bw=on(b,'blackwell',30);
  b200Event.forEach((t,i)=>{
    if(i)trace(g,[[xx(i-1),yy(b200Event[i-1])],[xx(i),yy(t)]],bw,P.lightCyan,2.5);
    g.dot(xx(i),yy(t),5,P.lightCyan,bw,true);
  });
  // Legend is outside the axes; these runs are not a matched hardware speed test.
  for(const [i,[txt,ink,alpha]] of ([['A100 · wall',P.gold,1],['B200 · events',P.lightCyan,bw]] as const).entries()){
    g.dot(1425,397+59*i,6,ink,alpha,true);
    label(g,txt,1450,397+59*i,28,ink,alpha,'left');
  }
  const floor=on(b,'floor',22),fy=yy(.66);
  g.line([x0,fy,xx(1)+78,fy],P.coral,2.5,floor,false,false,true);
  math(g,'~0.7 ms',x0+99,fy-64,35,P.coral,floor);
  // Small tiles fill only a few of the visible SM slots; no inferred occupancy %.
  const chip=on(b,'small',28),sm=on(b,'sm',25);
  for(let r=0;r<3;r++)for(let c=0;c<8;c++){
    const box:[number,number,number,number]=[1373+c*39,575+r*39,28,28];
    g.rect(box,P.blue,1.5,chip*.8,true);
    if((r===1&&c<3)||(r===2&&c===0))g.data(box,P.cyan,sm);
  }
  label(g,'空闲 · Idle SMs',1524,753,30,P.coral,chip);
};

export const sweeps:Scene=(g,b)=>{
  mono(g,'run_mlp',177,104,40,P.white,1,'left');
  label(g,'独立缩放 · A100',488,103,30,P.white,1,'left');
  const ren=on(b,'scale',30);
  math(g,'2×   3×   4×   5×',1713,102,31,P.gold,ren,'right');
  mlpSweeps.forEach((s,i)=>{
    const col=i%2,row=Math.floor(i/2);
    const left=293+col*795,top=229+row*314,width=520,height=136,bottom=top+height;
    const ink=row?P.orange:P.lightCyan;
    const lo=row?5.9:0,hi=row?6.12:30;
    const xx=(k:number)=>left+31+k*(width-48)/3;
    const yy=(v:number)=>bottom-(v-lo)/(hi-lo)*height;
    // The lower pair share one explicitly magnified scale, independent of the upper pair.
    const base=.35+.65*on(b,s.key);
    mono(g,s.name,left,top-65,32,ink,base,'left');
    const baseline=[2,4,256,256][i];
    mono(g,'base = '+baseline,left+width,top-65,23,P.white,base,'right');
    g.line([left,bottom,left+width+24,bottom],P.axis,2,1,true,true);
    g.line([left,bottom,left,top-17],P.axis,2,1,true,true);
    for(const tick of row?[5.9,6.0,6.1]:[0,15,30]){
      const y=yy(tick);
      g.line([left-8,y,left+4,y],P.axis,1.5);
      math(g,row?tick.toFixed(1):String(tick),left-30,y,23,P.white,base,'right');
    }
    math(g,'ms',left-62,top-44,24,P.gloss,1,'right');
    for(let k=0;k<4;k++){
      const x=xx(k),y=yy(s.ms[k]),u=on(b,row?'shapes':'straight',34,20*k);
      math(g,(k+2)+'×',x,bottom+34,24,P.white);
      // Measured samples form the quiet context before the voice singles
      // out this knob. The bright trace is built over those same positions.
      const preview=.20*ren*(1-u);
      if(k){
        const segment:Pt[]=[[xx(k-1),yy(s.ms[k-1])],[x,y]];
        trace(g,segment,1,ink,2,preview);
        trace(g,segment,u,ink,4);
      }
      g.dot(x,y,7,ink,preview+u,true);
    }
    // A moving focus follows the real nearest sample; shape changes are discrete.
    const focus=on(b,row?'jumps':'repeat',30)*(1-on(b,'suite',30));
    const ix=row?2:3;
    g.dot(xx(ix),yy(s.ms[ix]),12,ink,.35*focus);
  });
  const detail=on(b,'tile',18)*(1-on(b,'suite',22)),wave=on(b,'wave',18)*(1-on(b,'suite',22));
  label(g,'分块 · Tile',493,814,30,P.gold,detail,'right');
  for(let i=0;i<2;i++)mesh(g,[532+i*85,794,66,40],i?4:2,2,P.gold,detail);
  label(g,'尾波 · Wave tail',1327,814,30,P.gold,wave,'right');
  for(let i=0;i<6;i++){
    const cell:[number,number,number,number]=[1363+i*27,799,20,27];
    if(i<2)g.data(cell,P.orange,wave);else g.rect(cell,P.orange,1.5,wave);
  }
  mono(g,'torch.utils.benchmark',553,811,30,P.white,on(b,'suite'));
  mono(g,'triton.testing.do_bench',1346,811,30,P.white,on(b,'triton'));
};
