import {P, Stage, arriving, box, bracket, heading, label, leaving, mix, on, packet, ranks,
  rise, span, term, type Ink, type Point, type Scene} from './drawing';

const input=(rank:number,column:number)=>rank+column;
const sums=ranks.map(j=>ranks.reduce<number>((sum,r)=>sum+input(r,j),0));
const yAt=(rank:number)=>325+117*rank;
function cell(g:Stage,x:number,y:number,w:number,h:number,ink:Ink,a:number){
  g.glass([x-w/2,y-h/2,w,h],ink,a);
}
function empty(g:Stage,x:number,y:number,w:number,h:number,a:number){
  g.rect([x-w/2,y-h/2,w,h],P.axis,1.5,a,true,true);
}

export const allReduce:Scene=(g,b)=>{
  heading(g,b,'同一块显存','In-place all-reduce');
  const call=on(b,'call'),write=on(b,'write'),every=on(b,'every');
  const lines=[
    'tensor = torch.tensor(', '    [0., 1, 2, 3],', '    device=get_device(rank)', ') + rank',
    'dist.all_reduce(', '    tensor=tensor,', '    op=dist.ReduceOp.SUM,', '    async_op=False)',
  ];
  const lineY=[316,365,414,463,557,606,655,704];
  g.glass([173,256,648,503],P.blue,.45);
  let cursor=lineY[0];
  for(const [cue,line] of [['vector',1],['rank',3],['call',4],['sum',6],['sync',7]] as const){
    cursor=mix(cursor,lineY[line],on(b,cue,28));
  }
  g.line([202,cursor-16,202,cursor+16],P.gold,4);
  for(const [i,line] of lines.entries()){
    const hot=1-Math.min(1,Math.abs(lineY[i]-cursor)/49);
    label(g,line,225,lineY[i],27,P.white,.55+.45*hot,'left','mono');
  }
  g.text('lecture_08.py  L133–138',815,811,23,'source',{align:'right',font:'mono',color:P.gloss});
  const xAt=(j:number)=>1171+159*j;
  bracket(g,1110,1710,226,13,P.lightCyan);
  label(g,'tensor',1410,186,33,P.lightCyan,1,'center','mono');
  for(const r of ranks){
    const y=yAt(r),loaded=on(b,'row'+r,23);
    box(g,[903,y-35,158,70],'rank '+r,P.blue,.88,27);
    for(const j of ranks){
      const x=xAt(j),result=on(b,'result'+j,20);
      empty(g,x,y,124,80,1-loaded);
      cell(g,x,y,124,80,P.blue,loaded*(1-result));
      cell(g,x,y,124,80,P.green,result);
      label(g,input(r,j)+'.',x,y,45,P.white,loaded*leaving(result));
      label(g,sums[j]+'.',x,y,45,P.white,arriving(result));
      const pulse=on(b,'kernels',34,j*14)*(1-result);
      g.rect([x-65,y-43,130,86],P.gold,2.4,pulse*.86);
    }
  }
  for(const j of ranks){
    const x=xAt(j)-76;
    const path:Point[]=[[x,yAt(0)-41],[x,yAt(3)+41]];
    packet(g,path,on(b,'kernels',117,j*12),P.gold,1,6);
  }
  // The brace changes colour; its extent and the sixteen addresses stay fixed.
  bracket(g,1109,1710,755,-14,P.green,write);
  term(g,'原地求和','ReduceOp.SUM',1410,810,31,P.green,call*(.64+.36*every));
};

const srcX=(j:number)=>432+89*j;
const dstX=(j:number)=>1243+130*j;
export const scatterGather:Scene=(g,b)=>{
  heading(g,b,'一列归约，四卡重组','Reduce-scatter → all-gather');
  const rs=on(b,'scatter'),alloc=on(b,'allocate'),gather=on(b,'gather'),proof=on(b,'proof');
  const async=on(b,'async'),handle=on(b,'handle');
  label(g,'input',565,232,34,P.lightCyan,.68+.32*on(b,'identity'),'center','mono');
  bracket(g,391,740,269,8,P.lightCyan,on(b,'keep'));
  label(g,'output · (1,)',952,232,30,P.gold,leaving(gather),'center','mono');
  label(g,'input = output',952,232,26,P.gold,arriving(gather),'center','mono');
  label(g,'output · (4,)',1441,232,30,P.green,.40+.60*gather,'center','mono');
  const branchX=[1100,1115,1130,1145];
  const u=span(b,'feed','rebuild');
  g.line([1122,yAt(0),1122,yAt(3)],P.green,2,.54*gather);
  for(const r of ranks){
    const y=yAt(r),shard=on(b,'sum'+r);
    box(g,[193,y-32,142,64],'R'+r,P.blue,.86,29);
    for(const j of ranks){
      const x=srcX(j),col=on(b,'sum'+j,15,-26)*(1-on(b,'sum'+j,45,5));
      cell(g,x,y,75,62,P.blue,.68+.32*(1-gather));
      g.rect([x-38,y-32,76,64],P.gold,2.6,col);
      label(g,input(r,j)+'.',x,y,33);
    }
    // Follow one complete input COLUMN, even though this symmetric example
    // happens to have the same row sums. Each route exits below its source.
    const launch=r===0?'allocate':'sum'+(r-1),arrive='sum'+r;
    const progress=rise(b.frame,b.row.cues[launch]+5,b.row.cues[arrive]);
    const summing=on(b,launch,18,5)*(1-on(b,arrive,25));
    const bus=817+9*r;
    for(const source of ranks){
      const x=srcX(r),sy=yAt(source);
      const route:Point[]=[[x,sy+33],[x,sy+46],[bus,sy+46],[bus,y],[874,y]];
      g.path(route,P.gold,1.5,.46*summing);
      packet(g,route,progress,P.gold,summing,5);
    }
    g.line([bus,y,877,y],P.gold,2,.62*shard,true);
    empty(g,952,y,106,66,.4+.6*alloc);
    cell(g,952,y,106,66,P.gold,shard);
    label(g,sums[r]+'.',952,y,37,P.white,shard);
    // Each shard owns one column in all four destination buffers. The vertical
    // fan-out stays in the gutter between buffers, away from any tensor value.
    g.line([1019,y,1122,y],P.green,1.8,.55*gather);
    g.line([1122,y,1165,y],P.green,2,.68*gather,true);
    g.dot(1122,y,4,P.green,.75*gather);
    for(const j of ranks){
      const bus=branchX[j],destY=yAt(r),sourceY=yAt(j);
      const path:Point[]=[[1021,sourceY],[bus,sourceY],[bus,destY],[1163,destY]];
      const written=on(b,'copy'+j,21);
      const signal=on(b,'gather',29,j*4)*(1-on(b,'copy'+j,35));
      g.path(path,P.green,1.6,signal*.43);
      packet(g,path,on(b,'gather',90,j*14+r*2),P.lightCyan,gather,4.8);
      const x=dstX(j);
      empty(g,x,destY,101,66,.33+.60*u*(1-written));
      cell(g,x,destY,101,66,P.green,written);
      label(g,sums[j]+'.',x,destY,37,P.white,written);
    }
  }
  // The two actual calls give the centre buffer a producer and then a consumer.
  label(g,'reduce_scatter_tensor',579,761,27,P.lightCyan,rs,'center','mono');
  label(g,'all_gather_into_tensor',1439,747,27,P.green,gather,'center','mono');
  const identity=proof*leaving(async);
  label(g,'All-Reduce = Reduce-Scatter + All-Gather',961,820,38,P.green,identity);
  g.path([[1411,821],[1421,831],[1444,805]],P.green,4,identity);

  // A Work handle splits the host timeline from the collective; wait joins them again.
  label(g,'async_op=True',244,827,25,P.gold,async,'left','mono');
  label(g,'Work',620,827,27,P.white,handle);
  const fork:Point=[693,825],join:Point=[1400,825];
  for(const [y,ink,start,end] of [[798,P.green,'handle','wait'],[835,P.lightCyan,'overlap','wait']] as const){
    const path:Point[]=[fork,[746,y],[1347,y],join];
    g.path(path,ink,2.4,handle*.69);
    packet(g,path,span(b,start,end),ink,handle,6);
  }
  label(g,'GPU',851,758,20,P.green,handle);
  label(g,'Python',851,874,20,P.lightCyan,on(b,'overlap'));
  label(g,'work.wait()',1440,825,26,P.white,on(b,'wait'),'left','mono');
};
