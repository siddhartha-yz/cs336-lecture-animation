import {Clock, Stage, P, anchor, bead, before, bracket, glass, ink, mix, on, pulse,
  source, span, tile, type Color, type Point} from './geometry';

function matrix(g:Stage,x:number,y:number,w:number,h:number,col:Color,a:number) {
  tile(g,[x,y,w,h],col,a);
  for(let i=1;i<6;i++)g.line([x+w*i/6,y,x+w*i/6,y+h],P.white,1.1,a);
  for(let i=1;i<3;i++)g.line([x,y+h*i/3,x+w,y+h*i/3],P.white,1.1,a);
}

export function latentHeads(g:Stage,b:Clock) {
  const mla=on(b,'mla'), down=on(b,'compress',48), size=on(b,'size');
  const full=on(b,'fullWidth'), cache=on(b,'cache'), project=on(b,'project',34);
  const pos=on(b,'position',35), rope=on(b,'rope'), qual=on(b,'quality',36);
  ink(g,'DeepSeek-V2',223,104,43,on(b,'paper'),P.white,'left');
  ink(g,'/   MLA',530,104,43,mla,P.white,'left');
  // NH measures the expanded head plane. The down-projection actually takes x_t,
  // not those full keys/values, as its input.
  for(let i=0;i<16;i++)
    tile(g,[229+i*27,239,22,58],i%4===0?P.lightCyan:P.cyan,mix(.68,1,full));
  bracket(g,229,656,318,-10,P.lightCyan);
  ink(g,'N · H',440,361,35,before(b,'fullWidth'));
  ink(g,'N · H = 16,384',440,361,35,full,P.lightCyan);
  glass(g,[230,432,139,91],P.cyan);
  ink(g,'xₜ',300,477,45);
  for(let j=0;j<8;j++){
    const yy=432+j*13, throat=465+j*3.3;
    const p:Point[]=[[370,yy],[478,yy],[649,throat],[766,throat]];
    g.path(p,j%2?P.blue:P.lightCyan,1.8,mix(.34,1,down),true);
    pulse(g,p,span(b,'compress','latent'),P.gold,1,5);
  }
  ink(g,'Down-projection',561,410,26,mla);
  // The conventional cache writes two full feature banks for this token.
  // These stay on the comparison side, separate from the live x_t projection.
  ink(g,'Full KV cache',230,575,27,1,P.white,'left');
  for(const [j,name,color] of [[0,'K',P.cyan],[1,'V',P.green]] as const){
    const y=611+j*49;
    ink(g,name,256,y+14,25,1,color);
    for(let i=0;i<16;i++)tile(g,[289+i*22.5,y,18,28],color,mix(.72,1,on(b,'heads')));
    const scan=span(b,'shrink','mla');
    pulse(g,[[289,y-8],[645,y-8]],scan,color,1,5);
  }
  bracket(g,289,644.5,716,-10,P.lightCyan);
  ink(g,'2 × N · H',462,754,26,full);
  ink(g,'HBM',908,267,34,mix(.67,1,on(b,'hbm')));
  g.rect([767,321,285,258],P.gold,2,mix(.45,1,cache),true);
  const latent=on(b,'latent');
  tile(g,[791,457,237,38],P.gold,latent);
  for(let i=1;i<8;i++)g.line([791+237*i/8,457,791+237*i/8,495],P.white,1.25,latent);
  ink(g,'c = 512',909,535,38,size,P.gold);
  // At the same scale as c, the position key is exactly one eighth as wide.
  tile(g,[792,361,237/8,34],P.purple,pos);
  ink(g,'RoPE   64',930,378,29,pos);
  const positionPath:Point[]=[[821.625,361],[821.625,344],[1075,344],[1075,206],[1666,206],[1666,278]];
  g.path(positionPath,P.purple,2.2,rope,true);
  pulse(g,positionPath,span(b,'rope','quality'),P.purple,1);
  for(const [i,name,col,fire] of [[0,'K',P.cyan,on(b,'keys')],[1,'V',P.green,on(b,'values')]] as const){
    const y=312+179*i, route:Point[]=[[1052,476],[1117,476],[1117,y],[1210,y]];
    g.path(route,P.gold,2.2,mix(.20,1,project),true);
    pulse(g,route,on(b,'rebuild',48+20*i),P.gold);
    matrix(g,1211,y-34,133,68,col,mix(.20,1,project));
    ink(g,i?'Up V':'Up K',1277,y-70,25,project);
    g.line([1348,y,1434,y],col,2.4,mix(.20,1,fire),true,true);
    for(let j=0;j<8;j++)tile(g,[1452+24*j,y-28,19,56],col,mix(.18,1,fire));
    if(!i)tile(g,[1654,y-28,24,56],P.purple,rope);
    ink(g,name,1550,y+75,36,mix(.62,1,fire));
  }
  bracket(g,789,1028,614,-14,P.gold,rope);
  ink(g,'512 + 64 = 576',907,661,36,rope,P.gold);
  ink(g,'per layer / token',907,713,25,rope);
  // Two distinct DeepSeek-V2 ablations: never rank the dense and MoE rows together.
  const cols=[1125,1412,1596];
  ink(g,'MMLU',1125,620,24,qual,P.lightCyan,'left');
  g.line([1118,646,1698,646],P.white,1.4,qual,false,true);
  for(const [i,row] of [['7B dense','GQA  41.2','MHA  45.2'],['MoE  large','MHA  57.5','MLA  59.0']].entries()){
    row.forEach((s,j)=>ink(g,s,cols[j],671+59*i,24,qual,P.white,j===0?'left':'center'));
  }
  g.line([1118,702,1698,702],P.axis,1.2,qual,false,true);
  g.line([1118,758,1698,758],P.white,1.4,qual,false,true);
  anchor(g,'低维共享潜向量缓存 · 16,384 → 512 Latent c',222,171,30,
    full*before(b,'position'),'left');
  anchor(g,'解耦 64 维位置键 · +64 Decoupled RoPE',224,811,29,pos,'left');
  anchor(g,'在线升维还原全键值 · Reconstruct K, V On-the-Fly',1695,123,29,project,'right');
  source(g,'DeepSeek-V2, 2024',on(b,'paper'));
}

export function whereToSqueeze(g:Stage,b:Clock) {
  const narrow=on(b,'narrow',67), intuition=on(b,'intuition'), target=on(b,'mla',47);
  const global=.20*narrow+.24*on(b,'shrink',55);
  const squeeze=.35*target+.43*on(b,'compression',57);
  const tested=on(b,'control'), chosen=on(b,'bottleneck',41), experiment=on(b,'test');
  const stages=['Embedding','Attention','MLP','KV cache'];
  const colors=[P.lightCyan,P.cyan,P.green,P.gold] as const;
  for(const side of [0,1]){
    const cx=side?1399:521;
    ink(g,side?'MLA  /  GQA':'Global D',cx,143,41);
    const amount=side?squeeze:global;
    for(let r=0;r<4;r++){
      const y=250+103*r, x0=cx-260, width=520*(1-(side&&r!==3?0:amount));
      const x=cx-width/2, red=side?0:intuition;
      if(r<3)g.line([cx,y+51,cx,y+100],P.white,2,.66,true,true);
      g.rect([x0,y,520,50],side?P.green:P.coral,1.6,.75,true,true);
      for(let j=0;j<12;j++){
        const cell=width/12;
        tile(g,[x+j*cell+2,y+4,cell-4,42],colors[r]);
        if(r===1||r===3)
          g.line([x+(j+.5)*cell,y+9,x+(j+.5)*cell,y+38-(j%3)*5],P.bg,1.8,.88);
      }
      if(!side){
        for(const end of [x,x+width])
          g.line([end,y-5,end,y+55],P.coral,2.3,red);
      }
      if(r===0||r===3)bracket(g,x,x+width,y-14,7,side?P.green:P.coral,side?target:narrow);
      if(side&&r===3)g.rect([x-6,y-5,width+12,60],P.gold,2.4,chosen,true);
    }
  }
  for(const [r,s] of stages.entries())ink(g,s,960,275+103*r,30);
  const control=on(b,'ablations');
  g.rect([260,682,521,72],P.gold,2.1,mix(mix(.18,.38,on(b,'question')),1,control),true,true);
  ink(g,'Global D control',521,718,31,on(b,'compare')*before(b,'control'));
  ink(g,'Global D control    ?',521,718,32,tested);
  g.rect([1139,682,521,72],P.green,1.5,.32*(1-control),true);
  glass(g,[1139,682,521,72],P.green,control);
  ink(g,'KV ablations    MLA  /  GQA',1399,718,30,control);
  ink(g,'D',522,208,28,on(b,'width'),P.coral);
  ink(g,'D',1398,208,28,on(b,'width'),P.green);
  // Witness strokes follow the affected channels without moving their type.
  for(const [r,cue] of [[2,'mlp'],[0,'representation']] as const){
    const y=250+103*r+62,w=520*(1-global);
    g.line([521-w/2,y,521+w/2,y],P.coral,2.2,on(b,cue)*before(b,'design'));
  }
  g.line([1139,629,1659,629],P.gold,1.7,on(b,'kv')*before(b,'mla'),false,true,true);
  anchor(g,'全局变窄无差别削弱 · Shrink Global D vs MLA',260,823,29,
    on(b,'compare')*before(b,'bottleneck'),'left');
  anchor(g,'精准定位可压缩瓶颈 · Squeeze Right Bottleneck',1661,823,29,chosen,'right');
  anchor(g,'消融空白须实验验证 · Empirical Craft Required',260,823,29,experiment,'left');
}

// Brandon et al., 1B, Table 1. Plot the actual validation metric with lower
// perplexity higher on the page. The two 3.5 KiB points have different budgets.
const baseline=[[2560,14.37],[3680,13.96],[5120,13.81],[10240,13.54],[20480,13.52]];
const shared=[[2560,13.89],[3600,13.73],[5120,13.60],[10240,13.51],[20480,13.49]];

export function borrowLayer(g:Stage,b:Clock) {
  const depth=on(b,'depth',36), cla=on(b,'cla'), borrow=on(b,'borrow',65);
  const empirical=on(b,'evidence'), frontier=on(b,'pareto',52), budget=on(b,'budget');
  for(const [s,key,next] of [['Compression axis','axis','heads'],['Heads   N / K','heads','feature'],
    ['Features   N · H → c','feature','depth'],['Depth   L','depth','cla']])
    ink(g,s,228,107,34,on(b,key)*before(b,next),P.white,'left');
  ink(g,'Layer',231,182,31,1,P.white,'left');
  ink(g,'Query',509,182,31);
  ink(g,'K',750,182,32,1,P.gold);
  ink(g,'V',835,182,32,1,P.gold);
  for(let i=0;i<4;i++){
    const y=263+126*i, even=i%2===1;
    glass(g,[228,y-34,164,68],P.blue);
    ink(g,'Layer '+(i+1),310,y,30);
    if(i<3)g.line([310,y+36,310,y+88],P.lightCyan,2.4,1,true,true);
    g.line([392,y,460,y],P.lightCyan,2,mix(.46,1,depth),true);
    for(let q=0;q<4;q++)tile(g,[469+24*q,y-20,19,40],P.cyan);
    const own=even?1-borrow:1;
    g.line([568,y,698,y],P.gold,2.3,own,true,true);
    for(const x of [713,798]){
      g.rect([x,y-25,73,50],P.axis,1.25,1,true,even);
      tile(g,[x+2,y-23,69,46],P.gold,own);
      for(let k=0;k<4;k++)
        g.line([x+14+k*15,y-13,x+14+k*15,y+14-(k+(i-i%2))%3*5],P.bg,2,own);
      const inspect=span(b,'adjacent','similar'),fresh=on(b,'fresh')*before(b,'borrow');
      const xx=x+8+56*inspect;
      g.line([xx,y-25,xx,y+25],P.white,2.2,on(b,'adjacent')*before(b,'fresh'));
      g.line([x,y+32,x+73,y+32],P.gold,2,fresh);
    }
    if(even){
      // The current query still belongs to the even layer. Its read returns
      // to the preceding layer's two KV slots through the empty inter-layer lane.
      const route:Point[]=[[565,y],[611,y],[611,y-66],[790,y-66],[790,y-97]];
      g.path(route,P.gold,3,borrow,true);
      bracket(g,750,835,y-97,-5,P.gold,borrow);
      pulse(g,route,span(b,'reuse','earlier'),P.gold);
    }
  }
  const X=(bytes:number)=>1121+534*Math.log2(bytes/2560)/3;
  const Y=(ppl:number)=>323+(ppl-13.40)*322;
  const point=([bytes,ppl]:number[]):Point=>[X(bytes),Y(ppl)];
  const L=1075,R=1690,bot=662;
  g.line([L,bot,R,bot],P.white,1.7,1,true,true);
  g.line([L,bot,L,271],P.white,1.7,1,true,true);
  ink(g,'Validation PPL ↓',L,226,29,1,P.white,'left');
  ink(g,'1B',R,226,27,empirical,P.lightCyan,'right');
  for(const p of [13.4,13.8,14.2]){
    g.line([L-8,Y(p),L,Y(p)],P.white,1.4);
    ink(g,p.toFixed(1),L-27,Y(p),22,1,P.white,'right');
  }
  for(const bytes of [2560,5120,10240,20480]){
    const xx=X(bytes);
    g.line([xx,bot,xx,bot+8],P.white,1.4);
    ink(g,String(bytes/1024),xx,700,23);
  }
  ink(g,'KV budget  (KiB / token)',R,750,27,1,P.white,'right');
  for(const [i,series] of [baseline,shared].entries()){
    const col=i?P.green:P.blue, a=i?frontier:mix(.36,1,empirical);
    g.path(series.map(point),col,i?4:3,a,true);
    for(const xy of series)bead(g,...point(xy),6.5,col,a);
  }
  const cx=X(5120), baseY=Y(13.81), newY=Y(13.60);
  g.line([cx,bot-2,cx,baseY+12],P.white,1.5,budget,false,true,true);
  g.line([cx,baseY-9,cx,newY+11],P.gold,2.4,budget,true,true);
  bead(g,cx,newY,9,P.green,on(b,'higher',18));
  ink(g,'Baseline',1197,575,23,empirical,P.lightCyan,'left');
  ink(g,'CLA2',1260,343,24,frontier,P.green,'right');
  anchor(g,'跨层共享键值缓存 · Cross-Layer Sharing (CLA)',226,107,31,
    cla*before(b,'pareto'),'left');
  anchor(g,'偶层借用前层缓存 · Reuse Earlier Layer KV',228,779,29,borrow,'left');
  anchor(g,'推高显存精度前沿 · Better Pareto Frontier',1690,127,31,frontier,'right');
  source(g,'Brandon et al., 2024 · CLA',cla);
}
