import {P, arriving, box, die, heading, label, leaving, mix, on, packet, ranks, rise, span, stream, term, trace,
  type Point, type Scene} from './drawing';

export const spawn:Scene=(g,b)=>{
  heading(g,b,'一个程序，四个进程','Single program, multiple data');
  const launch=on(b,'spawn'),workers=on(b,'workers'),same=on(b,'same'),bind=on(b,'bind');
  const laneY=(r:number)=>282+147*r;
  g.glass([166,352,442,278],P.blue,.42+.18*on(b,'script')+.40*launch);
  label(g,'world_size = 4',201,408,30,P.gold,.55+.45*on(b,'world'),'left','mono');
  for(const [i,line] of ['mp.spawn(fn,','  args=(world_size,),','  nprocs=world_size)'].entries()){
    label(g,line,201,480+50*i,29,P.white,.62+.38*launch,'left','mono');
  }
  const execute=span(b,'function','spmd');
  for(const r of ranks){
    const y=laneY(r),born=on(b,'fork',42,12*r);
    const branch:Point[]=[[619,492],[683,492],[683,y],[751,y]];
    g.path(branch,P.axis,2,.48,true);
    trace(g,branch,on(b,'fork',80,10*r),P.blue);
    packet(g,branch,on(b,'fork',90,10*r),P.gold);
    g.glass([765,y-62,590,124],P.blue,.30+.60*born);
    label(g,'Process '+r,795,y-28,26,P.white,.6+.4*born,'left');
    // The same code scrolls through every worker as its program counter advances.
    label(g,'setup(rank, world_size)',796,y+20-13*execute,25,P.white,(.25+.75*same)*leaving(execute),'left','mono');
    label(g,'dist.barrier()',796,y+20+13*(1-execute),25,P.white,arriving(execute),'left','mono');
    const run=span(b,'async','function');
    const pc=mix(792,1084,run);
    g.line([792,y+55,pc,y+55],P.lightCyan,2.4,workers*(1-execute));
    label(g,'rank = '+r,1326,y-21,27,P.gold,.2*on(b,'rank')+.8*on(b,'r'+r,15),'right','mono');
    g.line([1371,y,1482,y],P.axis,2,.66,true);
    packet(g,[[1371,y],[1482,y]],on(b,'bind',61,r*7),P.gold);
    box(g,[1500,y-44,224,88],'cuda:'+r,P.green,.25+.50*bind+.25*on(b,'gpu'),36);
  }
  term(g,'派生','mp.spawn',386,708,30,P.lightCyan,launch);
  term(g,'秩号绑定','rank → device',1470,821,29,P.gold,bind);
};

export const rendezvous:Scene=(g,b)=>{
  heading(g,b,'进程组的两条通路','Rendezvous and data plane');
  const init=on(b,'init'),meta=on(b,'meta'),bulk=on(b,'tensor');
  label(g,'setup(rank, world_size)',1710,114,32,P.white,.52+.48*on(b,'setup'),'right','mono');
  box(g,[210,311,300,84],'rank 0',P.blue,1,34);
  box(g,[1410,311,300,84],'rank r',P.blue,1,34);
  g.glass([664,252,592,195],P.blue,.40+.60*on(b,'addr'));
  label(g,'MASTER_ADDR = "localhost"',960,305,29,P.white,.45+.55*on(b,'addr'),'center','mono');
  label(g,'MASTER_PORT = "15623"',960,364,29,P.white,.37+.63*on(b,'port'),'center','mono');
  term(g,'控制面','Rendezvous',960,412,24,P.lightCyan,.48+.52*on(b,'tcp'));
  for(const [source,target] of [[527,649],[1393,1271]]){
    const route:Point[]=[[source,354],[target,354]];
    g.line([source,354,target,354],P.lightCyan,2.2,.35+.40*init+.25*on(b,'rendezvous'),true,true,true);
    // The TCP store only exchanges setup metadata. Its traffic ends with the handshake.
    packet(g,route,on(b,'init',54),P.lightCyan,1,5);
    packet(g,route.slice().reverse(),on(b,'init',54,49),P.lightCyan,1,5);
    g.dot(target,354,5,P.lightCyan,meta);
  }
  label(g,'0 payload bytes',360,256,25,P.lightCyan,on(b,'socket'),'center','mono');
  for(const x of [360,1560]){
    g.line([x,407,x,535],P.axis,2,.72,true);
    die(g,x-150,553,300,110,bulk);
  }
  const tx:Point[]=[[530,590],[1390,590]],rx:Point[]=[[1390,631],[530,631]];
  g.line([530,590,1390,590],P.green,7,.33+.67*bulk,true,true);
  g.line([1390,631,530,631],P.green,7,.33+.67*bulk,true,true);
  term(g,'数据面','NCCL data plane',960,515,35,P.white,.68+.32*on(b,'distinguish'));
  label(g,'NVLink / RDMA',960,695,33,P.green,.36+.34*on(b,'link')+.30*on(b,'rdma'));
  for(const ph of [0,.25,.5,.75]){
    stream(g,tx,b.frame,145,ph,P.gold,bulk,11);
    stream(g,rx,b.frame,145,ph,P.lightCyan,on(b,'stream'),9);
  }
  // Both ends of the lifetime are printed before the payload is followed into the link.
  label(g,'dist.init_process_group(…)',645,809,27,P.lightCyan,init,'right','mono');
  g.line([671,809,1190,809],P.axis,1.8,on(b,'cleanup'),true);
  label(g,'dist.destroy_process_group()',1212,809,27,P.gloss,on(b,'cleanup'),'left','mono');
};

const logOrder=[0,2,1,3] as const;
export const barrier:Scene=(g,b)=>{
  heading(g,b,'等齐四个进程','dist.barrier()');
  const gateX=1045,gate=on(b,'barrier'),release=on(b,'release',100);
  const railStart=349,printX=670;
  const arrivals=[b.row.cues.early,b.row.cues.all+10,b.row.cues.early+33,b.row.cues.release];
  const slow=on(b,'idle');
  label(g,'print(…)',printX,224,27,P.lightCyan,.36+.64*on(b,'print'),'center','mono');
  label(g,'dist.barrier()',gateX,224,28,P.gold,gate,'center','mono');
  g.glass([1347,260,378,504],P.blue,.74);
  label(g,'stdout',1391,312,33,P.lightCyan,1,'left','mono');
  g.line([1384,355,1688,355],P.axis,1.5);
  for(const [i,r] of logOrder.entries()){
    const printed=on(b,'log'+r,16);
    label(g,'Rank '+r,1391,416+i*84,37,P.white,printed,'left','mono');
    g.dot(1665,416+i*84,6,P.lightCyan,printed);
  }
  for(const r of ranks){
    const y=323+r*122,printedAt=b.row.cues['log'+r],arrivedAt=arrivals[r];
    box(g,[181,y-35,139,70],'R'+r,P.blue,.85,31);
    g.line([railStart,y,1270,y],P.axis,2,.85,true,true);
    g.line([printX,y-12,printX,y+12],P.lightCyan,2,.63);
    const start=[b.row.cues.async,b.row.cues.race,b.row.cues.async+35,b.row.cues.lag][r];
    const toPrint=rise(b.frame,start,printedAt);
    const toGate=rise(b.frame,printedAt,arrivedAt);
    const x=mix(railStart,printX,toPrint)+(gateX-printX)*toGate+189*release;
    g.line([railStart,y,x,y],P.lightCyan,3,.72);
    g.dot(x,y,12,P.lightCyan);g.dot(x,y,5,P.white);
    // The orange strip records how long this worker was parked at the gate.
    const waited=Math.max(0,Math.min(b.frame,b.row.cues.release)-arrivedAt);
    if(waited>0)g.data([gateX-waited*.83,y+22,waited*.83,12],P.orange,.48+.26*on(b,'loops')+.26*slow);
  }
  const lift=on(b,'release',40);
  g.line([gateX,267,gateX,mix(745,269,lift)],P.gold,4,gate);
  g.line([gateX,269,gateX,745],P.gold,1.5,gate*lift,false,false,true);
  term(g,'空等','Idle wait',gateX,806,32,P.orange,on(b,'early'));
};
