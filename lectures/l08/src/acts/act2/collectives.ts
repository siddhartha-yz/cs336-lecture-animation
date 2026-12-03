import {Stage,Clock,P,F,ease,mix,clamp,term,txt,solid,hBrace,flight,fracRank,
  type Point} from './ink';
import {gauge} from './memory';

function balance(g:Stage,level:number,answer:number,rs:number,ag:number,unknown:number) {
  const cy=222,pivot=960, half=325,delta=29*(1-level),base=cy+100;
  g.path([[pivot-28,cy+49],[pivot,cy+5],[pivot+28,cy+49],[pivot-28,cy+49]],P.white,2,1,true);
  g.line([pivot-half,cy+delta,pivot+half,cy-delta],P.gold,3.3,1,false,true);
  g.dot(pivot,cy,7,P.gold,1,true);
  for(const [side,cx,off] of [[0,pivot-half,delta],[1,pivot+half,-delta]] as const) {
    const y=base+off;
    g.path([[cx-134,y],[cx,cy+off+5],[cx+134,y]],P.axis,1.7,1,true);
    g.line([cx-145,y,cx+145,y],P.white,2.6,1,false,true);
    const bw=193,sy=y-21;
    if(side===0)solid(g,cx-bw/2,sy,bw,20,P.lightCyan);
    else {
      g.rect([cx-bw/2,sy,bw,20],P.gold,1.7,unknown,true,true);
      solid(g,cx-bw/2,sy,bw/2,20,P.orange,.6*level+.4*rs);
      solid(g,cx,sy,bw/2,20,P.cyan,.6*level+.4*ag);
    }
  }
  txt(g,'DDP',374,237,40);
  txt(g,'All-Reduce',374,289,31,P.lightCyan);
  txt(g,'2Ψ',374,352,50,P.lightCyan);
  txt(g,'ZeRO-1',1546,237,40);
  txt(g,'RS + AG',1546,290,33,P.white,answer);
  txt(g,'?',1546,346,62,P.gold,unknown);
  txt(g,'2Ψ',1546,349,52,P.gold,ag);
  txt(g,'=',pivot,159,76,P.gold,answer);
}

function vectors(g:Stage,route:number,update:number,cast:number,full:number,scatterT:number,
    castT:number,rs:number,ag:number,detail:number) {
  const rows=[452,528,604,680],cx=960,mid=567;
  const xl=291,xr=1448,w=186,dh=27;
  for(const [i,y] of rows.entries()){
    txt(g,'GPU '+i,xl-25,y,25,P.white,1,'right');
    txt(g,'GPU '+i,xr+w+24,y,25,P.white,1,'left');
    for(let j=0;j<4;j++){
      const dx=w*j/4;
      solid(g,xl+dx,y-dh/2,w/4-2,dh,P.orange,(.32+.68*full)*(1-.81*route*(j===0?0:1)));
      g.rect([xr+dx,y-dh/2,w/4-2,dh],P.cyan,1.2,.44,true);
      solid(g,xr+dx,y-dh/2,w/4-2,dh,P.cyan,cast*(j===0?1:.19));
    }
    // Only shard 0 is followed. Four local ∇W₀'s become one sum; the
    // outgoing tensor is the new W₀, not that sum sent back unchanged.
    const l:Point=[xl+w+18,y],li:Point=[cx-139,mid+(i-1.5)*14];
    const ro:Point=[cx+139,mid+(i-1.5)*14],r:Point=[xr-19,y];
    g.line([...l,...li],P.orange,1.9,.17+.63*route,true,true);
    g.line([...ro,...r],P.cyan,1.9,.17+.63*cast,true,true);
    flight(g,l,li,clamp(scatterT-i*.05),P.orange,1,0,8);
    flight(g,ro,r,clamp(castT-i*.05),P.lightCyan,1,0,8);
  }
  g.glass([cx-115,483,230,167],P.green,.62+.38*update);
  txt(g,'GPU 0',cx,523,33);
  txt(g,'AdamW',cx,577,38,P.white,.32+.68*update);
  txt(g,'m₀, v₀',cx,619,23,P.white,.55+.45*update);
  g.rect([cx-115,483,230,167],P.gold,2.8,4*update*(1-update),true);
  term(g,'归约散播','Reduce-Scatter',537,406,28,rs,'center',P.orange);
  term(g,'全收集','All-Gather',1393,406,28,ag,'center',P.cyan);
  txt(g,'∇W → owner',581,755,34,P.orange,(1-detail)*route);
  txt(g,'owner → W′',1338,755,34,P.cyan,(1-detail)*cast);
}

export function priceQuestion(g:Stage,b:Clock) {
  const route=F(b,'route',92),update=F(b,'update',39),cast=F(b,'broadcast',68);
  term(g,'责任卡更新','Owner update',182,122,48);
  balance(g,0,0,0,0,.5+.5*F(b,'price',34));
  const recall=1-F(b,'step',36,-38),loop=F(b,'step',50);
  // Start the question with the actual saving it asks us to account for.
  // Same scale and color code as the upright state columns in the last shot.
  for(let r=0;r<2;r++){
    const y=457+145*r;
    txt(g,r?'ZeRO-1':'DDP',457,y+35,40,P.white,recall,'right');
    let x=542;
    const bytes=[2,2,r?12/64:12],cols=[P.cyan,P.orange,P.green];
    bytes.forEach((n,j)=>{solid(g,x,y,53*n,69,cols[j],recall);x+=53*n;});
    txt(g,r?'31.4 GB':'120 GB',x+34,y+35,39,r?P.green:P.white,recall,'left');
  }
  const firstMark=g.items.length;
  vectors(g,route,update,cast,F(b,'local',43),clamp((b.frame-b.row.cues.route)/134)*1.16,
    clamp((b.frame-b.row.cues.broadcast)/134)*1.16,0,0,0);
  if(loop<1)for(let i=firstMark;i<g.items.length;i++)g.items[i].a*=loop;
  txt(g,'2 phases',1546,289,31,P.white,F(b,'phases',26));
  // story.ts holds this very pose and appends the timer at (960,831).
}

export function equalTraffic(g:Stage,b:Clock) {
  const free=F(b,'free',45),rs=F(b,'reduce',35),ag=F(b,'gather',35);
  const update=F(b,'update',46),sum=F(b,'sum',29);
  term(g,'责任卡更新','Owner update',182,122,48);
  balance(g,free,free,rs,ag,1-free);
  txt(g,'AR = RS + AG',960,367,35,P.gold,F(b,'identity',35)*(1-rs));
  const loopT=(key:string,len:number)=>clamp((b.frame-b.row.cues[key])/len)*1.16;
  vectors(g,1,.45+.55*update,.27+.73*ag,1,loopT('reduce',116),loopT('gather',120),
    rs,ag,1);
  const owns=F(b,'owner',38)*(1-rs);
  for(const y of [452,528,604,680])g.rect([288,y-17,51,34],P.gold,2,owns,true);
  txt(g,'∑ ∇W₀',648,756,43,P.orange,F(b,'local',38)*(1-rs));
  txt(g,'1Ψ',623,754,52,P.orange,F(b,'incoming',24));
  txt(g,'+',745,754,46,P.white,sum);
  txt(g,'1Ψ',861,754,52,P.cyan,F(b,'outgoing',24));
  txt(g,'=   2Ψ',1089,754,55,P.gold,F(b,'equal',23));
  txt(g,'1.0× DDP',1410,754,36,P.lightCyan,F(b,'ddp',28));
  txt(g,'120 / 31.4 ≈ 3.8×',960,836,32,P.green,F(b,'savings',21));
}

// A gradient is born at one layer, reduced to its owners, then dies at the
// source in 12 frames. There is never a full multi-layer gradient buffer.
export function layerScatter(g:Stage,b:Clock) {
  const back=F(b,'backward',41),stage=F(b,'stage',36),traffic=F(b,'traffic',30);
  term(g,'梯度分片','ZeRO-2',183,126,49);
  txt(g,'Ψ = 7.5B   ·   64 GPUs',1710,128,33,P.white,1,'right');
  const src=311,sourceW=267,cols=[764,872,980,1088],rowY=[338,432,526,620];
  const labels=['L','L − 1','…','1'];
  const old=1-F(b,'backward',38,-43);
  txt(g,'ZeRO-1  ·  ∇W',src+sourceW/2,237,33,P.orange,old);
  term(g,'局部梯度','Local ∇W',src+sourceW/2,237,30,back,'center');
  txt(g,'Owner rank',927,212,31,P.orange);
  [0,21,42,63].forEach((rank,c)=>txt(g,''+rank,cols[c]+22,270,24));
  // First row is explained slowly; the following rows execute the same
  // operation in the reverse-layer order. Start times come from the word clock.
  const first=b.row.cues.computed,send=b.row.cues.scatter,free=b.row.cues.release;
  const events=[
    [first,send,free],
    [free+22,free+65,free+111],
    [free+138,free+181,free+227],
    [free+254,free+297,free+343],
  ];
  let retired=0;
  for(const [r,y] of rowY.entries()){
    const [start,dispatch,drop]=events[r],f=b.frame;
    const born=ease((f-start)/32),sent=clamp((f-dispatch)/(drop-dispatch));
    const released=ease((f-drop)/12);
    retired+=released/4;
    txt(g,labels[r],src-49,y,31,P.white,1,'right');
    g.rect([src,y-21,sourceW,42],P.orange,1.7,.27+.5*released,true,true);
    const prior=old*(.48+.52*F(b,'buffer',48,r*20));
    const live=prior+born*(1-released);
    solid(g,src,y-21,sourceW,42,P.orange,live);
    // Reference strips before the backward sweep describe ZeRO-1, not live gradients.
    for(let k=1;k<8;k++)
      g.line([src+sourceW*k/8,y-20,src+sourceW*k/8,y+20],P.white,1,.58*live);
    cols.forEach((x,c)=>{
      g.rect([x,y-17,44,34],P.orange,1.3,.34,true);
      const landed=ease((sent-.76)/.24);
      solid(g,x,y-17,44,34,P.orange,landed);
      const routeAlpha=4*sent*(1-sent);
      const laneY=y-31-(c%2)*4;
      // Fly above occupied cells, with a separate drop into each rank's bin.
      g.path([[src+sourceW+5,y],[src+sourceW+32,laneY],[x+22,laneY],[x+22,y-20]],
        P.orange,1.3,routeAlpha*.72,true);
      const u=clamp((sent-.035*c)/(.88-.035*c));
      flight(g,[src+sourceW+27,laneY],[x+22,laneY],u,P.gold,.97,0,5);
    });
  }
  let sweepY=rowY[0];
  for(let k=1;k<events.length;k++){
    const lastRelease=events[k-1][2],nextBorn=events[k][0];
    sweepY+=(rowY[k]-rowY[k-1])*ease((b.frame-lastRelease)/(nextBorn-lastRelease));
  }
  g.line([src-17,sweepY-24,src-17,sweepY+24],P.gold,4,back,false,true);
  g.dot(src-17,sweepY,6,P.gold,back,true);
  hBrace(g,cols[0],cols[3]+44,691,-17,P.orange,.5+.5*stage);
  txt(g,'Reduce-Scatter',916,732,30,P.orange,F(b,'scatter',27));
  const before=7.5*(4+12/64),after=7.5*(2+14/64);
  gauge(g,31.4,mix(before,after,retired),before,'ZeRO-2',P.lightCyan,F(b,'result',22),P.green);
  const ff=F(b,'formula',25);
  txt(g,'2Ψ   +',340,807,43,P.white,ff);
  fracRank(g,'14Ψ',483,801,34,92,P.lightCyan,ff);
  txt(g,'2Ψ  ·  1.0× DDP',1481,808,35,P.lightCyan,traffic);
}
