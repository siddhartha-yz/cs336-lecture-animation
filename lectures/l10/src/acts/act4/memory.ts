import {Clock, Stage, P, anchor, before, glass, ink, mix, on, pin, solid, span, travel} from './ink';
import {attention, D, embedding, F, GB, H, K, L, mlp, parameters, S, V, W} from './model';

function h100(g:Stage, b:Clock) {
  const memory=on(b,'memory'), named=on(b,'chip'), flow=travel(b,'overlap','hbm');
  g.rect([224,222,622,331],P.blue,2.3,1,true);
  ink(g,'HBM',330,263,34);
  ink(g,'80 GB',330,500,29);
  ink(g,'Compute',709,263,32);
  for(let bank=0;bank<5;bank++){
    const y=306+32*bank;
    solid(g,[261,y,139,20],bank===2?P.lightCyan:P.blue);
    for(let i=1;i<6;i++)g.line([261+i*139/6,y,261+i*139/6,y+20],P.white,1,.85);
  }
  glass(g,[614,306,187,150],P.green);
  for(let r=0;r<4;r++)for(let c=0;c<6;c++)
    solid(g,[632+26*c,322+30*r,19,22],r===c%4?P.green:P.blue);
  for(let j=0;j<3;j++){
    const y=342+34*j;
    g.line([423,y,591,y],P.lightCyan,2,.75,true,true);
    const u=(flow*2+j/3)%1, envelope=Math.sin(Math.PI*u)**2*Math.sin(Math.PI*flow);
    solid(g,[mix(427,571,u),y-5,15,10],P.gold,envelope*memory);
  }
  ink(g,'β',512,297,32,1,P.gold);
  ink(g,'3.35 TB/s',510,485,30,on(b,'bandwidth'),P.gold);
  ink(g,'NVIDIA H100',709,500,28,named);
  for(let i=0;i<12;i++)g.line([258+i*48,553,258+i*48,565],P.blue,2,.85);
}

function overlapBench(g:Stage, b:Clock, a:number) {
  if(a<=0)return;
  const x=1173, end=1684, race=travel(b,'overlap','bytes'), both=on(b,'compute');
  anchor(g,'总搬运字节定步时','Bytes Govern Step Time',966,163,32,a);
  ink(g,'HBM',1137,300,29,a,P.white,'right');
  ink(g,'Compute',1137,398,29,a,P.white,'right');
  for(const [y,w,color] of [[280,511,P.blue],[378,287,P.green]] as const){
    g.rect([x,y,w,40],color,1.8,a,true);
    solid(g,[x,y,w*mix(.16,1,race),40],color,a);
  }
  g.line([x,238,x,444],P.white,1.4,a*on(b,'overlap'),false,true,true);
  span(g,x,end,453,P.gold,both*a);
  ink(g,'t = M / β',1426,531,55,a*on(b,'step'));
  pin(g,mix(x+6,end-5,race),300,P.gold,a*on(b,'overlap')*(1-race),6);
}

function trainingAccounts(g:Stage, a:number, gradients:number, optimizer:number) {
  // The two empty accounts survive the cut from the configuration to the weight inventory.
  for(const [i,name] of ['Gradients','Optimizer'].entries()){
    const x=224+i*316, zero=i===0?gradients:optimizer;
    glass(g,[x,650,292,74],P.purple,a);
    ink(g,name,x+130,687,29,a);
    ink(g,'= 0',x+248,687,28,zero);
    const cx=x+35;
    g.line([cx-8,679,cx+8,695],P.coral,3,zero);
    g.line([cx-8,695,cx+8,679],P.coral,3,zero);
  }
}

export function singleH100(g:Stage, b:Clock) {
  h100(g,b);
  anchor(g,'单卡 H100 实算平台','Llama 2 13B on 1×H100',224,163,32,on(b,'llama'));
  overlapBench(g,b,before(b,'shape',32));
  const config=on(b,'shape',36);
  const slots=[
    ['S',String(S),'sequence'],['D',String(D),'width'],['F',String(F),'feed'],
    ['L',String(L),'layers'],['H',String(H),'heads'],['V',V.toLocaleString('en-US'),'heads'],
  ] as const;
  for(const [i,[symbol,value,cue]] of slots.entries()){
    const x=966+(i%2)*376,y=222+Math.floor(i/2)*83;
    const hit=on(b,cue);
    glass(g,[x,y,348,70],i<3?P.blue:P.green,config);
    ink(g,symbol+' =',x+24,y+35,32,config,P.white,'left');
    ink(g,value,x+322,y+35,33,hit,P.white,'right');
  }
  glass(g,[966,471,724,82],P.purple,config);
  ink(g,'MHA',994,512,31,config,P.white,'left');
  ink(g,'N = K = '+K,1659,512,35,on(b,'heads'),P.white,'right');
  const early=before(b,'llama',32), transfer=travel(b,'memory','hbm');
  ink(g,'HBM read',225,610,27,early,P.white,'left');
  for(let i=0;i<16;i++){
    const x=225+i*38;
    g.rect([x,661,33,43],P.blue,1.3,early,true);
    solid(g,[x,661,33,43],P.cyan,early*on(b,'memory')*mix(.16,1,Math.min(1,Math.max(0,transfer*17-i))));
  }
  glass(g,[966,646,724,82],P.gold,config);
  ink(g,'t = M / β',1328,687,39,config);
}

export function accountHandoff(g:Stage, b:Clock) {
  if(b.row.id==='llama_on_one_h100'){
    const zero=on(b,'zero',9);
    anchor(g,'零梯度零优化器态','No Grads or Optimizer',226,611,28,zero);
    trainingAccounts(g,on(b,'llama'),zero,zero);
  }else if(b.row.id==='fixed_weight_intercept'){
    const a=before(b,'embedding',33);
    trainingAccounts(g,a,a*mix(.7,1,on(b,'gradients')),a*mix(.7,1,on(b,'optimizer')));
  }
}

export function fixedWeights(g:Stage, b:Clock) {
  const count=on(b,'count'), bytes=on(b,'bf16'), baseline=on(b,'fixed');
  anchor(g,'精确清点 130 亿参','P ≈ 13.02B Params',221,155,31,on(b,'params')*before(b,'fixed'));
  ink(g,'P',224,155,47,count*before(b,'params'),P.white,'left');
  const groups=[
    {name:'Embeddings',term:'2VD',n:2,value:embedding,color:P.purple,cue:'embedding'},
    {name:'Gated MLP',term:'3DFL',n:3,value:mlp,color:P.green,cue:'mlp'},
    {name:'Attention projections',term:'(2DNH + 2DKH)L',n:4,value:attention,color:P.cyan,cue:'attention'},
  ];
  const floor=668, tankX=857, tankW=106, scale=5.15;
  g.rect([tankX,floor-80*scale,tankW,80*scale],P.lightCyan,2,1,true);
  ink(g,'80 GB',910,209,29);
  let stack=0;
  for(const [i,part] of groups.entries()){
    const y=238+i*140, hit=on(b,part.cue,30);
    ink(g,part.name,222,y-23,27,1,P.white,'left');
    if(i>0)ink(g,'× '+L,775,y-23,25,on(b,'layers'),P.white,'right');
    for(let j=0;j<part.n;j++){
      const x=224+j*65;
      g.rect([x,y+11,52,56],part.color,1.4,1,true);
      solid(g,[x,y+11,52,56],part.color,hit);
      for(let k=1;k<3;k++){
        g.line([x+52*k/3,y+11,x+52*k/3,y+67],P.white,1,.68*hit);
        g.line([x,y+11+56*k/3,x+52,y+11+56*k/3],P.white,1,.68*hit);
      }
    }
    ink(g,part.term,530,y+39,29,1,P.white,'left');
    const top=y+77;
    g.line([228,top,779,top],part.color,1.6,hit,false,true);
    g.line([779,top,820,top],part.color,1.9,hit,true);
    const h=2*part.value/GB*scale*hit;
    solid(g,[tankX,floor-stack-h,tankW,h],part.color);
    stack+=h;
  }
  for(let gb=0;gb<=80;gb+=10){
    const y=floor-gb*scale;
    g.line([tankX+tankW,y,tankX+tankW+(gb%20?8:15),y],P.white,1.3,.85);
  }
  const x=1105,end=1694,bottom=668,top=241,yW=bottom-(bottom-top)*W/(80*GB);
  g.line([x,bottom,end,bottom],P.axis,2,1,true,true);
  g.line([x,bottom,x,top-8],P.axis,2,1,true,true);
  ink(g,'M  (GB)',x,190,31,1,P.white,'left');
  ink(g,'Batch B',end,756,27,1,P.white,'right');
  for(const n of [0,40,80]){
    const y=bottom-(bottom-top)*n/80;
    g.line([x-7,y,x,y],P.white,1.3);
    ink(g,String(n),x-32,y,23,1,P.white,'right');
  }
  for(const n of [0,32,64]){
    const xx=mix(x,end-22,n/64);
    g.line([xx,bottom,xx,bottom+7],P.white,1.3);
    ink(g,String(n),xx,bottom+40,22);
  }
  const extend=on(b,'weight',52), u=travel(b,'intercept','users');
  g.line([x,yW,mix(x,end-22,extend),yW],P.gold,3.4,extend,false,true);
  pin(g,x,yW,P.gold,extend);
  const cursor=mix(x,end-22,u);
  g.line([cursor,yW+11,cursor,bottom-2],P.lightCyan,1.4,baseline,false,true,true);
  pin(g,cursor,yW,P.green,baseline);
  ink(g,'W = '+(W/GB).toFixed(2)+' GB',x+36,yW-46,35,extend,P.gold,'left');
  anchor(g,'纵轴固定截距基线','Fixed Weight Intercept',x+38,319,26,baseline);
  ink(g,'P = '+parameters.toLocaleString('en-US'),223,635,35,on(b,'params'),P.white,'left');
  ink(g,'BF16  ×  2 bytes/param',223,684,29,bytes,P.white,'left');
  anchor(g,'静态权重 26 GB','W ≈ 26.03 GB (BF16)',824,756,30,bytes);
}
