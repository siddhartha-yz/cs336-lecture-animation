import {Clock, Stage, P, anchor, between, bracket, credit, ease, ink, mix, on, packet, strip, wire, type Point} from './ink';

function eightRanks(g: Stage, x: number, y: number, w: number, h: number, c: string, a: number) {
  g.rect([x,y,w,h],c,2,a,true);
  strip(g,[x+12,y+h*.32,w-24,h*.36],8,c,a,4);
}
export function deepseekQuestion(g: Stage, b: Clock) {
  const model=on(b,'moe'), active=on(b,'active'), fleet=on(b,'cluster');
  const limit=between(b,'throttle','bandwidth'), bw=on(b,'bandwidth'), ep=on(b,'ep64'), nodes=on(b,'nodes');
  ink(g,'DeepSeek-V3',208,112,52,P.white,1,'left','anchor');
  ink(g,'2,048 × H800',1710,116,39,P.lightCyan,fleet,'right');
  const x=216,w=520;
  ink(g,'671B total',x,256,36,P.white,model,'left');
  g.rect([x,312,w,36],P.lightCyan,2,.38+.62*model,true);
  g.data([x,312,w*37/671,36],P.gold,active);
  ink(g,'37B active / token',x,399,32,P.gold,active,'left');
  ink(g,'NVLink',x,502,37,P.white,.38+.62*on(b,'focus'),'left');
  ink(g,'H100  ·  900 GB/s',x+w,502,27,P.white,on(b,'focus'),'right');
  g.rect([x,561,w,42],P.axis,1.5,.76,true);
  const cap=x+w*mix(1,400/900,limit);
  g.data([x,561,cap-x,42],P.cyan,.4+.55*on(b,'focus'));
  wire(g,cap,544,cap,620,P.coral,limit,4);
  ink(g,'400 GB/s',x,664,48,P.coral,bw,'left');

  const left=878,pitch=209,top=281,lower=570,boxW=163,boxH=67,busY=466;
  ink(g,'TP = 1',left,221,37,P.white,on(b,'noTensor'),'left');
  ink(g,'EP = 64',left+3*pitch+boxW,221,42,P.gold,ep,'right');
  const sockets:Point[]=[];
  for (let r=0;r<2;r++) for (let c=0;c<4;c++) {
    const X=left+c*pitch,Y=r?lower:top;
    const first=r===0&&c===0;
    const join=first?ep:ease(between(b,'experts','nodes')*1.65-(r*4+c)*.09);
    eightRanks(g,X,Y,boxW,boxH,P.gold,(first?.58:.22)+(first?.42:.78)*join);
    const port:Point=[X+boxW/2,r?Y:Y+boxH];
    sockets.push(port);
    wire(g,port[0],port[1],port[0],busY,P.lightCyan,.18+.65*nodes,2);
  }
  wire(g,sockets[0][0],busY,sockets[3][0],busY,P.lightCyan,.20+.80*ep,3);
  const routing=on(b,'route');
  for (let i=1;i<sockets.length;i++) {
    const p=sockets[i];
    packet(g,[sockets[0],[sockets[0][0],busY],[p[0],busY],p],
      (b.frame-b.row.cues.route)/165+i/8,P.gold,routing,5);
  }
  bracket(g,left,left+3*pitch+boxW,671,-10,P.gold,nodes);
  ink(g,'8 nodes × 8 GPUs',1272,708,32,P.white,nodes);
  anchor(g,'跨机通信','Where does the stall go?',960,759,32,on(b,'ask')*(.70+.30*on(b,'stall')),'center',P.gold,on(b,'ask'));
  // y=831 belongs to the shared post-speech countdown.
}

export function dualPipe(g: Stage, b: Clock) {
  const tp=on(b,'tp'), mla=on(b,'mla'), fat=on(b,'expert');
  const stages=on(b,'stages'), deep=on(b,'deepEP'), oppose=on(b,'opposing');
  anchor(g,'双向流水线','DualPipe',208,116,45);
  ink(g,'DeepSeek-V3',1710,118,34,P.white,1,'right');
  ink(g,'MLA',228,250,39,P.lightCyan,mla,'left');
  ink(g,'TP = 1',660,250,36,P.gold,tp,'right');
  ink(g,'0 blocking all-reduces',660,295,25,P.white,on(b,'reduce'),'right');
  // Compressed KV state sits above a full-width local expert multiplication.
  const comp=between(b,'mla','expert');
  for (let i=0;i<8;i++) {
    const h=mix(93,27,comp);
    g.data([234+i*50,421-h,40,h],P.lightCyan,.28+.67*mla);
  }
  bracket(g,231,628,448,-10,P.lightCyan,.36+.64*mla);
  ink(g,'Latent KV',430,493,28,P.white,mla);
  g.rect([230,553,397,130],P.green,2,.32+.68*fat,true);
  for (let c=0;c<8;c++) for (let r=0;r<3;r++)
    g.data([248+c*46,570+r*34,37,23],P.green,(.34+.58*fat)*(.75+.25*ease((comp*10-c)/2)));
  ink(g,'Expert GEMM',430,733,30,P.white,fat);
  ink(g,'ZeRO-1 DP',430,803,29,P.green,on(b,'zero'));

  const left=810,right=1706,step=(right-left)/16;
  ink(g,'PP = 16',left,239,37,P.white,stages,'left');
  ink(g,'Microbatches',right,240,29,P.white,stages,'right');
  for (let i=0;i<16;i++) {
    const X=left+i*step;
    g.glass([X,307,step-6,49],P.lightCyan,.22+.46*stages);
  }
  const topRoute:Point[]=[[left,287],[right,287]], backRoute:Point[]=[[right,378],[left,378]];
  g.line([left,287,right,287],P.orange,2,stages,true,true);
  g.line([right,378,left,378],P.green,2,stages,true,true);
  for (let i=0;i<3;i++) {
    packet(g,topRoute,(b.frame-b.row.cues.stages)/210+i/3,P.orange,stages);
    packet(g,backRoute,(b.frame-b.row.cues.opposing)/210+i/3,P.green,oppose);
  }
  ink(g,'EP = 64  /  8 nodes',left,454,30,P.gold,deep,'left');
  ink(g,'FP8',1474,454,29,P.gold,on(b,'fp8'),'right');
  ink(g,'DeepEP',right,454,29,P.white,deep,'right');
  // Time runs to the right in BOTH local resource tracks. The opposing
  // microbatches refer to pipeline direction (above), not reversed local time.
  const t0=969,width=365;
  const overlap=between(b,'dispatch','hide');
  const math=on(b,'focus');
  ink(g,'B · Math',left,557,30,P.green,math,'left');
  ink(g,'A · All-to-all',left-9,676,26,P.orange,deep,'left');
  wire(g,t0,588,1700,588,P.axis,.66,1.5);
  wire(g,t0,707,1700,707,P.axis,.66,1.5);
  for (const [i,label] of ['Attention','MLP'].entries()) {
    const ww=i?174:183, X=t0+(i?191:0);
    g.glass([X,523,ww,63],P.green,math);
    ink(g,label,X+ww/2,554,27,P.white,math);
    const hot=on(b,i?'mlp':'attention');
    wire(g,X,604,X+ww,604,P.green,hot,3);
  }
  for (const [i,label] of ['Dispatch','Combine'].entries()) {
    const arrival=i?between(b,'combine','hide'):overlap;
    const X=mix(t0+width,t0,arrival)+15+i*177;
    g.glass([X,642,159,63],P.orange,deep);
    ink(g,label,X+79.5,673,26,P.white,deep);
  }
  bracket(g,t0,t0+width,750,-12,P.gold,overlap);
  ink(g,'Overlap',t0+width/2,786,28,P.gold,overlap);
  g.line([t0,820,right,820],P.axis,1.5,.71,true,true);
  ink(g,'t',right+38,820,27,P.white);
  credit(g,'DeepSeek-AI, 2024');
}

export function bridgeRecipes(g: Stage, b: Clock) {
  anchor(g,'专家布局','Megatron-Bridge',208,116,45);
  ink(g,'8 GPUs / node',1710,117,31,P.white,on(b,'ep'),'right');
  const centers=[437,973,1498], colors=[P.blue,P.lightCyan,P.gold];
  const show=[on(b,'focus'),on(b,'nemotron'),on(b,'qwen')];
  const name=['Mixtral 8×22B','Nemotron 3 Super','Qwen 3 MoE'];
  for (let i=0;i<3;i++) {
    const x=centers[i], a=show[i], c=colors[i];
    ink(g,name[i],x,236,36,P.white,.50+.50*a);
    wire(g,x-188,655,x+188,655,c,.25+.65*a);
  }
  const [mixX,nemX,qX]=centers;
  eightRanks(g,mixX-146,503,292,70,P.blue,.38+.62*on(b,'mixEP'));
  bracket(g,mixX-146,mixX+146,463,12,P.blue,on(b,'mixEP'));
  ink(g,'EP = 8',mixX,414,41,P.blue,on(b,'mixEP'));
  ink(g,'PP = 4',mixX,701,34,P.white,on(b,'mixPP'));
  ink(g,'Attention TP = 4',mixX,769,31,P.white,on(b,'mixTP'));

  // The published Nemotron recipe specifies wide EP with CP but no single degree.
  // Use a broken sequence strip and an extending group, without inventing a count.
  const cp=on(b,'cp'), long=on(b,'context');
  ink(g,'Wide EP',nemX,373,39,P.lightCyan,show[1]);
  const a=.20+.80*show[1];
  eightRanks(g,nemX-180,477,141,61,P.lightCyan,a);
  eightRanks(g,nemX+39,477,141,61,P.lightCyan,a);
  wire(g,nemX-39,507,nemX+39,507,P.lightCyan,a);
  ink(g,'⋯',nemX,463,31,P.white,show[1]);
  for (let i=0;i<4;i++)
    g.data([nemX-180+i*91,576,84,20],P.lightCyan,(.20+.72*cp));
  ink(g,'EP + CP',nemX,701,34,P.white,cp);
  ink(g,'Long context',nemX,769,31,P.white,long);

  const q=on(b,'wide');
  for (let i=0;i<4;i++) {
    const X=qX-146,Y=288+73*i;
    eightRanks(g,X,Y,292,47,P.gold,.18+.82*q);
    if (i<3) wire(g,qX,Y+47,qX,Y+73,P.gold,.20+.72*q);
  }
  ink(g,'EP = 32',qX,592,39,P.gold,q);
  ink(g,'PP = 8',qX,701,34,P.white,on(b,'qPP'));
  ink(g,'Attention TP = 2',qX,769,31,P.white,on(b,'qTP'));
  credit(g,'NVIDIA Megatron-Bridge',on(b,'bridge'));
}
