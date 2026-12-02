import {type Painter, Stage, P, beat, between, math, code, name, line, pulse, strand, ease, clamp, mix,
  type Pt, tick, brace} from './marks';

function slice(g:Stage,x:number,y:number,first:number,step:number,color:string,a:number){
  for(let i=0;i<4;i++){
    g.glass([x+i*step,y,step-3,48],color,a);
    code(g,String(first+i),x+(i+.5)*step-1.5,y+24,24,P.white,a,'center');
  }
}
export const mappedFile:Painter=(g,b)=>{
  const corpus=beat(b,'corpus',14), mapped=beat(b,'memmap',19),sel=beat(b,'slices',20);
  const page=between(b,'page','pin'),pin=beat(b,'pin'),stream=between(b,'stream','gpu');
  name(g,'盘上语料','Token file',182,104,37);
  // Both capacities use the same byte ruler; a mapped range is not resident RAM.
  const x=183,cap=1104,ram=cap*512/2800;
  const disk=[x,194,cap,48] as [number,number,number,number];
  g.data(disk,P.blue,.64+.24*corpus);
  for(let i=1;i<28;i++)line(g,x+i*cap/28,194,x+i*cap/28,242,P.white,.65,1);
  math(g,'LLaMA  ·  2.8 TB',x+cap+31,219,38,P.lightCyan,corpus,'left');
  g.rect([x,269,ram,39],P.lightCyan,2,.45+.55*beat(b,'ram'),true,true);
  math(g,'512 GB  ·  Host RAM',x+ram+29,289,29,P.white,.45+.55*beat(b,'ram'),'left');
  const startX=185,step=72, y=456;
  code(g,'data.npy',startX,378,32,P.lightCyan);
  code(g,'np.memmap',startX+347,378,32,P.gold,mapped);
  code(g,'int32',startX+10*step-8,380,24,P.white,beat(b,'integer'),'right');
  // These are the ten integers in data_loading(), not opening tokens claimed for LLaMA.
  for(let i=0;i<10;i++){
    const chosen=i>=1 && i<=8,c=i<5?P.lightCyan:P.green;
    const tint=chosen?sel:0,box:[number,number,number,number]=[startX+step*i,y,step-4,69];
    g.glass(box,P.blue,1-.81*sel);
    if(tint)g.glass(box,c,tint);
    math(g,String(i+1),box[0]+(step-4)/2,y+35,32,P.white,.55+.45*beat(b,'file',24));
  }
  const srcCenters=[startX+3*step-2,startX+7*step-2], sourceYs=[600,687];
  for(let r=0;r<2;r++){
    const c=r?P.green:P.lightCyan,sx=startX+(r?5:1)*step;
    brace(g,sx,sx+4*step-4,y+82,10,c,sel);
    // Dedicated lanes: the farther slice travels on the upper route and neither crosses a label.
    const sxm=srcCenters[r], destY=sourceYs[1-r];
    const path:Pt[]=[[sxm,y+112],[sxm,destY+24],[1044,destY+24]];
    g.path(path,c,2,sel*.55,true); pulse(g,path,page,c);
  }
  code(g,'data[start : start + L]',182,788,29,P.white,sel);
  const hostX=1060,gpuX=1462, ys=[sourceYs[1],sourceYs[0]];
  name(g,'锁页','Pinned RAM',hostX,478,28,.48+.52*pin);
  name(g,'设备','GPU',gpuX,478,29,.48+.52*stream);
  const sourceTags=['[1:5]','[5:9]'];
  for(let r=0;r<2;r++){
    const v=r===0?2:6, yRow=ys[r], c=r?P.green:P.lightCyan;
    code(g,sourceTags[r],hostX-25,yRow-20,21,c,sel,'right');
    g.rect([hostX,yRow,214,48],c,1.5,.31,true);
    g.rect([gpuX,yRow,214,48],c,1.5,.31,true);
    slice(g,hostX,yRow,v,54,c,page);
    line(g,hostX+225,yRow+24,gpuX-13,yRow+24,c,.19+.65*pin,2,true);
    if(stream>0&&stream<1){
      const xx=mix(hostX+238,gpuX-23,stream);
      g.data([xx-7,yRow+16,14,16],c,.91);
    }
    slice(g,gpuX,yRow,v,54,c,stream);
  }
  code(g,'non_blocking=True',1434,790,26,P.green,beat(b,'stream'),'center');
};

const gx=835, gy=680, gw=878, spikeU=.70;
function lossCurve(run:number,u:number){
  const bend=318*(1-Math.exp(-3.4*u));
  const jitter=(6.5*Math.sin(94*u+.8*run)+3.6*Math.sin(203*u+run))*(.45+.55*u);
  const offset=run*(12+22*Math.sin(u*7+run*.5));
  const spikeCenter=spikeU+run*.062,spikeAmp=104/(1+Math.abs(run)*.66);
  return gy-342+bend+jitter+offset-spikeAmp*Math.exp(-Math.pow((u-spikeCenter)/.013,2));
}
const runPath=(n:number):Pt[]=>Array.from({length:301},(_,i)=>[gx+gw*i/300,lossCurve(n,i/300)]);
const runPaths=[runPath(0),runPath(1),runPath(-1)];
export const seeds:Painter=(g,b)=>{
  const seeded=beat(b,'python',21),replay=between(b,'python','separate');
  name(g,'随机源','Random streams',182,108,37);
  const sy=[287,419,551],labels=['torch.manual_seed','np.random.seed','random.seed'],cues=['torch','numpy','python'];
  const context=['weight','offsets','mask'];
  for(let i=0;i<3;i++){
    const a=.47+.53*beat(b,context[i]), on=beat(b,cues[i],15);
    const y=sy[i],left=197;
    code(g,labels[i]+'(',left,y,32,P.white,a);
    // Keep parentheses next to the literal when this socket closes.
    const slot=left+(labels[i].length+1)*32*.602;
    g.rect([slot+1,y-23,31,46],P.gold,1.5,.4+.6*on,true,!on);
    code(g,'0',slot+16,y,28,P.gold,on,'center');
    code(g,')',slot+37,y,32,P.white,a);
    line(g,slot+69,y,699,y,P.gold,.18+.82*on,2);
    g.dot(699,y,6,P.gold,.18+.82*on,true);
  }
  line(g,699,287,699,551,P.gold,.18+.82*seeded,2);
  line(g,699,419,gx-23,419,P.gold,.18+.82*seeded,2,true);
  name(g,'损失','Loss',gx,220,31);
  line(g,gx,gy,gx,271,P.axis,1,2,true);
  line(g,gx,gy,gx+gw+27,gy,P.axis,1,2,true);
  math(g,'step',gx+gw+18,gy+49,27,P.white,1,'right');
  const visible=beat(b,'spike',25), xs=gx+spikeU*gw;
  line(g,xs,gy,xs,300,P.gold,visible*.75,1.5,false,true);
  tick(g,xs,gy,'2,000',beat(b,'step'),P.gold);
  const inks=[P.lightCyan,P.coral,P.purple];
  // A rerun redraws the same sequence from step zero; it cannot fix past randomness in place.
  runPaths.forEach((path,i)=>{
    // The old suffix is still visible ahead of each replay head. The three
    // newly computed prefixes all use the exact same step-indexed samples.
    const u=replay===1 ? 1 : clamp(replay*1.16-i*.08),id=Math.floor(u*(path.length-1));
    if(id<path.length-1)g.path(path.slice(id),inks[i],i?2.6:3.7,.6+.4*beat(b,'discipline'),true);
    if(id>0){
      g.path(runPaths[0].slice(0,id+1),P.green,4.5,1,true);
      if(u<1){const [x,y]=runPaths[0][id];g.dot(x,y,6,inks[i],1,true);}
    }
  });
  if(replay>=1){g.dot(xs,lossCurve(0,spikeU),7,P.gold,1,true);}
  math(g,'loss₁ = loss₂ = loss₃',gx+gw-5,332,32,P.green,beat(b,'separate'),'right');
  math(g,'same environment  ·  deterministic ops',gx,806,29,P.green,beat(b,'startup'),'left');
  name(g,'独立子流','Separate generators',185,727,27,beat(b,'separate'));
};

const ckX=1226, faultX=1370, endX=1751, baseY=706;
function historyY(x:number){
  const u=(x-790)/(endX-790);
  return 351+292*(1-Math.exp(-3.1*u))+6*Math.sin(48*u)+3*Math.sin(131*u);
}
function hist(a:number,z:number,fn:(x:number)=>number=historyY):Pt[]{
  return Array.from({length:120},(_,i)=>{const x=mix(a,z,i/119);return [x,fn(x)];});
}
const beforeSave=hist(790,ckX),unsaved=hist(ckX,faultX),restored=hist(ckX,endX);
const wiped=hist(ckX,endX,x=>{
  const t=(x-ckX)/(endX-ckX);
  return historyY(x)-(1-Math.exp(-22*t))*(94+113*t+17*Math.sin(15*t));
});
export const checkpoint:Painter=(g,b)=>{
  const track=between(b,'run','fault'), fault=beat(b,'fault',15),backup=beat(b,'checkpoint');
  const model=beat(b,'model'),opt=beat(b,'optimizer'),resume=between(b,'resume','spike'),bad=between(b,'shock','spike');
  name(g,'检查点','Checkpoint',183,108,39);
  code(g,'checkpoint = {',183,316,33,P.white,backup);
  code(g,'  "model":',183,390,29,P.cyan,.18+.82*model);
  code(g,'    model.state_dict(),',183,440,27,P.white,.18+.82*model);
  code(g,'  "optimizer":',183,521,29,P.green,.18+.82*opt);
  code(g,'    optimizer.state_dict(),',183,573,27,P.white,.18+.82*opt);
  code(g,'}',183,636,33,P.white,backup);
  code(g,'torch.save(checkpoint, …)',185,744,26,P.gold,beat(b,'save'));
  const lx=790;
  line(g,lx,baseY,lx,258,P.axis,1,2,true);
  line(g,lx,baseY,endX+14,baseY,P.axis,1,2,true);
  name(g,'损失','Loss',lx,213,31);
  math(g,'training time',endX,baseY+51,27,P.white,1,'right');
  // The section since the last durable checkpoint is lost. Both continuations start
  // at ckX, *not* at the later hardware fault.
  g.path(beforeSave,P.cyan,3.7,.20,true);
  const prior=[...beforeSave,...unsaved.slice(1)];
  strand(g,prior,0,track,P.cyan,4,1-fault,6);
  g.path(beforeSave,P.cyan,4,fault,true);
  g.path(unsaved,P.lightCyan,2.6,fault*.6,true,true);
  const yp=historyY(ckX);
  for(const x of [941,1085,ckX]){
    const a=clamp((790+(faultX-790)*track-x)/27);
    line(g,x,baseY,x,historyY(x),P.blue,.48*a,1.5,false,true);
    g.data([x-6,historyY(x)-6,12,12],P.gold,.90*a);
  }
  line(g,faultX,289,faultX,baseY,P.coral,fault*.76,1.8,false,true);
  const bolt:Pt[]=[[faultX+13,233],[faultX-10,264],[faultX+7,264],[faultX-11,294]];
  g.path(bolt,P.coral,4.5,fault,true);
  name(g,'断电','Fault',faultX+35,246,29,fault,'left',P.coral);
  const rollback:Pt[]=[[faultX,baseY+44],[faultX,baseY+69],[ckX,baseY+69],[ckX,baseY+24]];
  g.path(rollback,P.gold,2.5,beat(b,'resume'),true);
  pulse(g,rollback,beat(b,'resume',42),P.gold);
  strand(g,restored,0,resume,P.green,4.5,1,5);
  strand(g,wiped,0,bad,P.coral,3.5,1,4);
  g.dot(ckX,yp,8,P.gold,fault,true);
  code(g,'m = v = 0',endX-10,historyY(endX)-249,26,P.coral,beat(b,'moments'),'right');
  math(g,'model + optimizer',endX-5,historyY(endX)+38,31,P.green,resume,'right');
  math(g,'restore',.5*(ckX+faultX),baseY+113,27,P.gold,beat(b,'resume'));
};
