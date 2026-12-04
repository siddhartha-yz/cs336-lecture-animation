import {Stage, Clock, P, anchor, before, bracket, clamp, ease, glass, hatch, ink, mix,
  on, pin, tile, travel, wire} from './geometry';

const requestColors=[P.lightCyan,P.green,P.purple,P.orange,P.cyan] as const;

export function liveArrivals(g:Stage,b:Clock) {
  const neat=on(b,'neat'), live=on(b,'live',55), stagger=on(b,'stagger',72);
  const length=on(b,'length',58), output=on(b,'output',50), shared=on(b,'prefix',45);
  anchor(g,'告别工整训练矩形','Beyond Neat Rectangles',212,128,32,neat*before(b,'prefix'));
  anchor(g,'错落到达长短参差','Staggered & Variable Length',1700,128,32,stagger,'right');
  ink(g,'Live inference server',1700,128,34,live*before(b,'stagger'),P.white,'right');
  ink(g,'Training',399,229,41,.75+.25*neat);
  // A rectangular training minibatch: every row has the same number of positions.
  const train=.73+.27*on(b,'rectangle');
  g.rect([218,290,366,365],P.blue,2.2,train,true);
  for(let r=0;r<5;r++)for(let c=0;c<7;c++){
    const light=ease((b.frame-10-6*r-4*c)/42);
    tile(g,[237+c*47,314+r*65,36,42],P.blue,train*light);
  }
  bracket(g,220,582,692,-9,P.blue,train);
  ink(g,'Batch × Sequence',401,736,28,train,P.lightCyan);

  const x0=786, end=1702;
  g.line([x0,217,x0,700],P.axis,1.5,live,false,true);
  g.line([x0,700,end,700],P.white,2.1,live,true,true);
  for(let j=0;j<=16;j++){
    const xx=x0+(end-x0)*j/16;
    g.line([xx,700,xx,700+(j%4===0?10:5)],P.lightCyan,1.1,live);
  }
  ink(g,'System prompt',x0+22,203,26,on(b,'system'),P.gold,'left');
  ink(g,'Arrival time',end,744,27,live,P.white,'right');
  const offsets=[0,96,204,272,318], counts=[7,4,8,5,6], extra=[150,196,116,150,115];
  for(let i=0;i<5;i++){
    const y=272+82*i, color=requestColors[i];
    const appear=ease((b.frame-(i?b.row.cues.users+37*(i-1):b.row.cues.live))/53);
    const arrive=on(b,'requests',105);
    const x=x0+24+offsets[i]*(.35+.65*stagger)+24*(1-appear);
    const pitch=24, head=counts[i]*pitch;
    ink(g,'Req '+(i+1),750,y,25,appear,P.white,'right');
    g.line([x0,y+40,end,y+40],P.axis,1,.65*appear,false,true,true);
    pin(g,x,y-30,color,appear*(.48+.52*arrive),4.5);
    g.line([x,y-24,x,y-18],color,1.6,appear);
    for(let j=0;j<counts[i];j++){
      const visible=appear*ease((j<3?1:mix(.3,1,length))*counts[i]-j);
      const gold=i%2===0&&j<3?shared:0;
      tile(g,[x+j*pitch,y-15,21,30],color,visible*(1-gold));
      tile(g,[x+j*pitch,y-15,21,30],P.gold,visible*gold);
    }
    const generated=extra[i]*output*(.72+.28*travel(b,'output','traffic'));
    g.line([x+head+8,y,x+head+10+generated,y],color,2.5,output*appear,false,true,true);
    const blink=.72+.28*(.5+.5*Math.cos(b.frame/31+i));
    ink(g,'?',x+head+38+generated,y,31,appear*output*blink,color);
    if(i%2===0)bracket(g,x,x+3*pitch-3,y+24,-5,P.gold,on(b,'system')*appear);
  }
  anchor(g,'共享前缀动态洪流','Shared Prefixes Live',784,802,33,shared,'left',P.gold);
}

const slotY=(row:number)=>301+96*row;
// Only two lifetimes are specified: five steps, and the longest forty steps later.
// The other two histories continue as open traces with no invented completion time.
const staticSteps=[null,5,45,null] as const;

export function staticBatch(g:Stage,b:Clock) {
  const group=on(b,'group',56), five=on(b,'five',25), idle=on(b,'idle',60);
  const thirtyFive=travel(b,'idle','forty'), lastFive=on(b,'forty',65);
  const pending=on(b,'arrivals',65), locked=on(b,'locked'), drain=on(b,'drain',76);
  const x=366, pitch=21, right=x+45*pitch;
  anchor(g,'静态请求级批处理','Static Request Batching',214,122,35,on(b,'static')*before(b,'arrivals'));
  anchor(g,'新请求遭锁门外排队','New Arrivals Blocked',1702,172,30,pending,'right',P.purple);
  g.rect([216,214,1131,481],P.lightCyan,2,.72+.28*group,true);
  ink(g,'Static batch',243,249,28,.85,P.lightCyan,'left');
  const first=5*(.26+.74*travel(b,'static','five'));
  const cursor=first+35*thirtyFive+5*lastFive;
  staticSteps.forEach((end,i)=>{
    const y=slotY(i);
    ink(g,'Req '+(i+1),330,y,27,1,P.white,'right');
    if(i===1)g.line([345,y-16,345,y+16],P.green,2.5,on(b,'short'),false,true);
    for(let j=0;j<45;j++){
      const xx=x+j*pitch;
      g.rect([xx,y-17,18,34],P.axis,1,.52,true);
      const reached=clamp(cursor-j);
      if(j<(end??5))tile(g,[xx,y-17,18,34],requestColors[i],reached*(.46+.54*group));
      else if(i===1){
        const lit=idle*reached;
        tile(g,[xx,y-17,18,34],P.coral,lit);
        hatch(g,[xx+1,y-16,16,32],P.bg,.88*lit,11);
      }else{
        g.line([xx+3,y,xx+13,y],requestColors[i],2.4,.68*reached);
      }
    }
  });
  ink(g,'EOS',x+4.5*pitch,slotY(1)-47,22,five,P.green);
  bracket(g,x+5*pitch,right-3,slotY(1)+35,-7,P.coral,idle);
  ink(g,'40 idle steps',x+25*pitch,248,27,lastFive,P.coral);
  // At tick 40 the first 35 idle cells are filled. The take says “forty more”:
  // five more cells bring the longest request to step 45, on the very same ruler.
  const baseline=647;
  g.line([x,baseline,right,baseline],P.axis,1.8,1,false,true);
  for(let j=0;j<=45;j++){
    const major=j%5===0;
    g.line([x+j*pitch,baseline,x+j*pitch,baseline+(major?11:5)],P.white,1,major?.86:.5);
  }
  for(const n of [0,5,20,40,45])ink(g,String(n),x+n*pitch,677,21,1);
  g.line([right+12,slotY(2)-18,right+12,slotY(2)+18],P.purple,2.8,on(b,'longest'),false,true);
  const endX=x+cursor*pitch;
  g.path([[endX-6,627],[endX,637],[endX+6,627]],P.gold,2.2,.5+.5*group,true);
  g.line([1385,277,1385,620],P.purple,1.5,pending);
  g.line([1396,277,1396,620-278*drain],P.purple,3.4,pending*(1-.72*drain),false,true);
  for(let j=0;j<3;j++){
    const a=ease((b.frame-b.row.cues.arrivals-18*j)/38), y=319+91*j;
    const xx=mix(1484,1440,a)-20*drain;
    glass(g,[xx,y-25,186,50],P.purple,a);
    ink(g,'Req '+(j+5),xx+93,y,26,a);
    g.line([xx-14,y,1409,y],P.purple,2,a*locked,true);
  }
  anchor(g,'早完槽位大片空转','Idle Slots Wait for Longest',x,777,32,idle,'left',P.coral);
}

export function iterationScheduler(g:Stage,b:Clock) {
  const orca=on(b,'orca'), fine=on(b,'iteration'), boundary=on(b,'boundary');
  const eos=on(b,'eos',23), evict=on(b,'evict',52), admit=travel(b,'admit','next');
  const next=on(b,'next',36), pending=orca*before(b,'admit');
  const x=404, pitch=108, col=(j:number)=>x+j*pitch;
  anchor(g,'迭代级细粒度调度','Iteration-Level Scheduling',215,121,35,fine*before(b,'eos'));
  anchor(g,'结束即退新请求即进','Evict Done, Admit New',1689,151,30,eos,'right',P.lightCyan);
  const step=.35+.65*travel(b,'orca','boundary')+2*travel(b,'forward','decode')+
    travel(b,'token','eos')+admit+1.5*next;
  const stops=[230,slotY(0)-29,slotY(0)+29,slotY(1)-29,slotY(1)+29,slotY(2)-29,
    slotY(2)+29,slotY(3)-29,slotY(3)+29,678];
  for(let j=0;j<8;j++){
    const xx=col(j);
    for(let k=0;k<stops.length;k+=2)
      g.line([xx+47,stops[k],xx+47,stops[k+1]],P.axis,1,.45,false,true,true);
    ink(g,j===4?'t':j===5?'t + 1':String(j+1),xx+47,198,24,.57+.43*boundary,j===4||j===5?P.gold:P.white);
  }
  for(let i=0;i<4;i++){
    const y=slotY(i), name=i===1?'Req 2':'Req '+(i+1);
    ink(g,name,351-(i===1?38*evict:0),y,28,i===1?1-evict:1,P.white,'right');
    if(i===1)ink(g,'Req 5',351-14*(1-admit),y,28,admit,P.cyan,'right');
    g.line([219,y+36,1290,y+36],P.axis,1.2,.72,false,true);
    for(let j=0;j<8;j++){
      const xx=col(j), lit=clamp(step+1-j);
      if(i===1&&j===5)continue;
      g.rect([xx,y-16,94,32],P.axis,1.25,.5*(i===1&&j>5?next:1),true);
      if(i===1&&j===4){
        glass(g,[xx,y-19,94,38],P.green,eos);
        ink(g,'EOS',xx+47,y,23,eos);
      }else{
        const a=i===1&&j>5?next:1;
        tile(g,[xx+3,y-13,88*lit,26],i===1&&j>4?P.cyan:requestColors[i],lit*a);
      }
    }
  }
  // The scan passes through the four gutters, never through the EOS or admission lettering.
  const scan=col(step)+47;
  for(let k=0;k<stops.length;k+=2)g.line([scan,stops[k],scan,stops[k+1]],P.gold,3,.50+.50*fine,false,true);
  pin(g,scan,678,P.gold,.6+.4*fine);
  bracket(g,col(0),col(7)+94,717,-8,P.lightCyan,on(b,'continuous'));
  ink(g,'Iteration',219,717,26,orca,P.lightCyan,'left');
  const vacancy=evict*before(b,'admit');
  g.rect([col(5),slotY(1)-16,94,32],P.coral,1.5,vacancy,true);
  hatch(g,[col(5)+2,slotY(1)-14,90,28],P.coral,vacancy);
  const queueX=mix(1349,col(5)-7,admit);
  glass(g,[queueX,slotY(1)-24,108,48],P.cyan,orca);
  ink(g,'Req 5',queueX+54,slotY(1),24,orca);
  wire(g,[[1340,slotY(1)],[1312,slotY(1)]],P.cyan,1,pending,true);
  // A vacancy occupies exactly one slot between eviction and admission.
  const load=4-evict+admit, meterX=1578, base=660;
  ink(g,'GPU',1615,240,34,orca);
  const tick=on(b,'active')*before(b,'eos');
  for(let i=0;i<4;i++)pin(g,col(3)+94,slotY(i)+26,requestColors[i],tick,4.5);
  for(let k=0;k<4;k++){
    const y=base-(k+1)*83;
    g.rect([meterX,y,73,74],P.green,1.5,.62,true);
    const h=70*clamp(load-k);
    tile(g,[meterX+3,y+72-h,67,h],P.green,orca);
  }
  ink(g,Math.round(load)+'/4 slots',1615,710,26,orca);
  anchor(g,'彻底消灭空转气泡','Orca Continuous Batching',408,788,31,on(b,'continuous'),'left',P.green);
  ink(g,'Yu et al., 2022 · Orca',1706,821,18,orca,P.white,'right','source');
}
