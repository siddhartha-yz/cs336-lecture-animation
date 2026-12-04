import {Clock, Stage, P, anchor, before, clamp, glass, ink, mix, on, pin, solid, span, travel} from './ink';
import {bytes, C, GB, H, K, L, S, W} from './model';

export function twoTwos(g:Stage, b:Clock) {
  const cache=on(b,'cache'), split=on(b,'separate'), first=on(b,'first'), second=on(b,'second');
  anchor(g,'单序列缓存六因子','C = S·K·H·L·2·2',232,153,36,cache*before(b,'second'));
  ink(g,'C =',232,282,53);
  const factors=[
    {x:395,w:148,s:'S',v:String(S),cue:'sequence'},
    {x:606,w:148,s:'K',v:String(K),cue:'heads'},
    {x:817,w:148,s:'H',v:String(H),cue:'width'},
    {x:1028,w:148,s:'L',v:String(L),cue:'layers'},
    {x:1264,w:150,s:'2',v:'',cue:'firstTwo'},
    {x:1502,w:168,s:'2',v:'',cue:'nextTwo'},
  ];
  for(const [i,d] of factors.entries()){
    const c=i===4?P.gold:i===5?P.cyan:P.blue, hit=on(b,d.cue);
    glass(g,[d.x,223,d.w,113],c);
    ink(g,d.s,d.x+d.w/2,280,52,i<4?1:hit);
    if(i<4)ink(g,d.v,d.x+d.w/2,382,35,i===0?on(b,'length'):hit);
    if(i>0)ink(g,'×',(factors[i-1].x+factors[i-1].w+d.x)/2,281,31);
    g.line([d.x+8,336,d.x+8+(d.w-16)*hit,336],c,4,hit);
  }
  // Branch below the four numeric substitutions. The byte branch stays in its own column.
  g.path([[1339,337],[1339,417],[553,417],[553,453]],P.gold,2.6,split,true);
  g.path([[1586,337],[1586,442],[1401,442],[1401,461]],P.cyan,2.6,split,true);
  const pairs=mix(.62,1,on(b,'firstTwo')), scalar=mix(.62,1,on(b,'nextTwo'));
  glass(g,[228,469,692,275],P.gold,pairs);
  glass(g,[999,477,693,259],P.cyan,scalar);
  anchor(g,'第一个 ×2 计键与值','First ×2: Key & Value',254,507,28,first);
  anchor(g,'第二个 ×2 计 BF16 字节','Second ×2: BF16 Bytes',1027,515,26,second);
  for(const [i,[name,cue]] of [['Key Vector','key'],['Value Vector','value']].entries()){
    const x=263+i*337, hit=on(b,cue,23);
    ink(g,name,x+144,574,32,hit);
    // Fold H into 4 × 32 actual scalar entries, with identical extent for the key and the value.
    g.rect([x,615,284,42],P.gold,1.2,pairs,true);
    solid(g,[x,615,284,42],i===0?P.gold:P.orange,hit);
    for(let j=1;j<32;j++){
      const xx=x+j*284/32;
      g.line([xx,615,xx,657],P.white,1,mix(.27,1,hit));
    }
    for(let r=1;r<4;r++)g.line([x,615+r*10.5,x+284,615+r*10.5],P.white,1,mix(.27,1,hit));
    span(g,x,x+284,676,P.gold,hit);
    ink(g,'H = '+H,x+142,711,22,hit);
  }
  const entry=on(b,'scalar'), bit=on(b,'bytes');
  ink(g,'1 scalar',1345,561,30,entry);
  span(g,1067,1622,593,P.lightCyan,entry);
  for(let i=0;i<2;i++){
    const x=1067+306*i;
    for(let j=0;j<8;j++){
      const xx=x+j*31.5;
      g.rect([xx,627,29,38],P.cyan,1.2,scalar,true);
      solid(g,[xx,627,29,38],i===0?P.cyan:P.lightCyan,bit);
    }
    ink(g,'Byte '+i,x+125,701,26,bit);
  }
}

export function privateSlope(g:Stage, b:Clock) {
  const cache=on(b,'private'), megabytes=on(b,'mb'), binary=on(b,'mib');
  anchor(g,'单请求 839 MB','C ≈ 838.9 MB / Seq',228,156,31,megabytes*before(b,'extra'));
  glass(g,[228,220,579,108],P.blue);
  ink(g,'C',275,273,47,1,P.lightCyan);
  ink(g,C.toLocaleString('en-US')+' bytes',563,273,33,on(b,'factors')*before(b,'mb'));
  ink(g,(C/1e6).toFixed(2)+' MB',463,273,36,megabytes);
  ink(g,(C/2**20)+' MiB',689,273,33,binary);
  g.line([323,247,323,301],P.blue,1.4,1);
  g.line([585,247,585,301],P.blue,1.4,binary);
  // Each thin slice is one cache. The weight and all slices share a byte scale.
  const batch=mix(1,31,travel(b,'batch','line'))+travel(b,'extra','another');
  const origin=699, k=4.42, base=W/GB*k, slice=C/GB*k, x=300, w=241;
  const fixed=on(b,'fixed');
  solid(g,[x,origin-base,w,base],P.green);
  g.line([x,origin-base,x+w,origin-base],P.white,2.6,on(b,'once'),false,true);
  ink(g,'W',604,origin-base/2,42,1,P.green,'left');
  ink(g,(W/GB).toFixed(2)+' GB',605,origin-base/2+46,26,fixed,P.white,'left');
  for(let i=0;i<32;i++){
    const h=slice*clamp(batch-i);
    solid(g,[x,origin-base-i*slice-h,w,h],P.cyan,cache);
  }
  g.line([x-14,origin,x+w+16,origin],P.white,1.7,1,false,true);
  const top=origin-base-batch*slice;
  g.path([[x+w+12,top],[x+w+27,top],[x+w+27,origin-base],[x+w+12,origin-base]],P.cyan,2,cache,true);
  ink(g,'B · C',606,top-22,36,on(b,'batch'),P.lightCyan,'left');
  // The isolated unit is a magnification, connected to the actual top slice.
  solid(g,[253,378,154,30],P.cyan,cache);
  ink(g,'1 seq',439,393,26,cache,P.white,'left');
  g.path([[265,419],[265,top-slice/2],[x-12,top-slice/2]],P.lightCyan,1.6,cache,true);
  const left=963,right=1684,bottom=644, plotH=389;
  const px=(n:number)=>mix(left,right-16,n/64);
  const py=(value:number)=>bottom-plotH*value/(80*GB);
  g.line([left,bottom,right,bottom],P.axis,2,1,true,true);
  g.line([left,bottom,left,233],P.axis,2,1,true,true);
  ink(g,'M  (GB)',left,187,30,1,P.white,'left');
  for(const v of [0,40,80]){
    const y=py(v*GB);
    g.line([left-8,y,left,y],P.white,1.4);
    ink(g,String(v),left-33,y,23,1,P.white,'right');
  }
  for(const n of [0,16,32,48,64]){
    const xx=px(n);
    g.line([xx,bottom,xx,bottom+8],P.white,1.4);
    ink(g,String(n),xx,bottom+40,22);
  }
  g.line([left,729,px(64),729],P.blue,2.2,1,false,true);
  pin(g,px(batch),729,P.cyan,cache,7);
  ink(g,'Batch B',right,773,27,1,P.white,'right');
  const yW=py(W), curve=on(b,'total');
  g.line([left,yW,right-14,yW],P.green,1.9,1,false,true,true);
  g.line([left,yW,px(64),py(bytes(64))],P.cyan,2,curve*.48,false,true);
  const xx=px(batch), yy=py(bytes(batch));
  g.line([left,yW,xx,yy],P.cyan,4,cache,false,true);
  g.line([xx,yy+12,xx,bottom-2],P.lightCyan,1.5,on(b,'batch'),false,true,true);
  pin(g,xx,yy,P.cyan,cache);
  ink(g,'B = '+Math.round(batch),left,773,29,on(b,'batch'),P.white,'left');
  anchor(g,'总流量呈线性攀升','Linear M = W + B·C',left,122,30,on(b,'line'));
  const slope=on(b,'extra');
  // A finite right triangle on the same line exposes rise/run without exaggerating C.
  const lo=38,hi=58, yl=py(bytes(lo));
  g.path([[px(lo),yl],[px(hi),yl],[px(hi),py(bytes(hi))]],P.gold,2.4,slope,true,true);
  ink(g,'+0.839 GB / request',px(hi)-3,yl+55,28,slope,P.gold,'right');
  anchor(g,'每增用户加私有斜率','Private Cache Slope',226,758,27,slope);
}
