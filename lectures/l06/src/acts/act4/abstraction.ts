import {type Painter, type Ink, P, ease, mix, on, between, seen, label, code, math, source,
  tiles, bank, arrow, span} from './ink';

export const granularity: Painter = (g,b) => {
  const scalar=on(b,'scalar')*(1-on(b,'vector')), tensor=on(b,'tensor')*(1-on(b,'tileLoad'));
  const l=.20+.66*tensor, r=.20+.8*scalar;
  // The four-second chapter entry is superimposed on the first spoken shot.
  const chapter=1-ease((b.frame-212)/28);
  label(g,'第四幕 · From threads to tiles',960,78,26,P.gold,chapter,'center');
  label(g,'OpenAI Triton',960,161,68,P.white,seen(on(b,'origin')),'center');
  label(g,'块级编程 · Block-level programming',960,230,32,P.green,1,'center');

  const lx=215, ly=365, dx=23, dy=23;
  tiles(g,lx,ly,12,8,dx,dy,P.blue,l);
  g.rect([lx-8,ly-8,12*dx+14,8*dy+14],P.lightCyan,2,l,true);
  const sx=lx+4*dx, sy=ly+2*dy;
  g.rect([sx-2,sy-2,8*dx+2,4*dy+2],P.gold,2.5,.9,true);
  // Projection lines end at the selected patch; the whole tensor never moves.
  g.line([lx+12*dx+16,sy+1,711,321],P.lightCyan,1.5,.48);
  g.line([lx+12*dx+16,sy+4*dy,711,548],P.lightCyan,1.5,.48);
  label(g,'PyTorch',353,304,41,P.lightCyan,seen(tensor,.60),'center');
  label(g,'整张量 · Tensor',353,604,27,P.white,seen(tensor,.55),'center');

  g.glass([733,302,454,262],P.green);
  code(g,'Thread Block / Tile',960,345,29,P.white,1,'center');
  const load=on(b,'tileLoad');
  for(let i=0;i<8;i++)for(let j=0;j<4;j++)
    g.data([783+i*45,392+j*32,42,29],P.green,1-.80*load);
  g.line([1210,332,1490,413],P.gold,1.5,.45);
  g.line([1210,537,1490,487],P.gold,1.5,.45);
  g.data([1518,403,91,91],P.gold,r);
  g.rect([1506,391,115,115],P.gold,2,r,true);
  label(g,'CUDA',1564,304,41,P.gold,seen(scalar,.60),'center');
  label(g,'单线程 · Thread',1564,604,27,P.white,seen(scalar,.55),'center');

  bank(g,[599,698,722,44],16,P.blue,.9);
  code(g,'HBM',561,720,26,P.lightCyan,1,'right');
  const fly=between(b,'tileLoad','chip'), back=on(b,'store',43);
  // The eight-by-four patch is the same object in all three places: selected
  // inside a tensor, docked in HBM, then expanded inside the block program.
  const lift=fly*(1-back), computed=on(b,'chip',26);
  for(let i=0;i<8;i++)for(let j=0;j<4;j++){
    const box:[number,number,number,number]=[
      mix(904+i*14,783+i*45,lift),mix(707+j*7,392+j*32,lift),
      mix(12,42,lift),mix(5,29,lift)];
    g.data(box,P.lightCyan);
    if(computed>0)g.data(box,P.gold,computed);
  }
  code(g,'tl.load',814,625,24,P.lightCyan,load*(1-back),'right');
  code(g,'tl.store',1145,625,24,P.green,back);
  code(g,'@triton.jit',610,802,23,P.green,on(b,'python'));
  source(g,'Tillet et al., 2019',1160,802,on(b,'tillet'));
  source(g,'OpenAI, 2021',1357,802,on(b,'year'));
};

const rows=[
  ['Memory coalescing','DRAM', 'dram','cudaDram','autoDram'],
  ['Shared memory','SRAM', 'shared','cudaShared','autoShared'],
  ['Scheduling within SMs','Warps','warp','cudaWarp','autoWarp'],
  ['Scheduling across SMs','Block partitioning','across','both','both'],
] as const;

export const responsibilities: Painter = (g,b) => {
  code(g,'lecture_06.py',209,134,26,P.gloss,seen(on(b,'table'),.63));
  label(g,'分工 · Division of labor',209,199,43);
  label(g,'CUDA',1124,197,48,P.orange,1,'center');
  label(g,'Triton',1519,197,48,P.green,1,'center');
  const all=on(b,'both'), final=on(b,'tile');
  rows.forEach(([name,detail,enter,manual,auto],i)=>{
    const y=267+125*i, active=on(b,enter), next=i<3?on(b,rows[i+1][2]):0;
    const light=.2+.8*Math.max(active*(1-next),all*(i===3?1:.69));
    const c:Ink=i===3?P.gold:P.lightCyan;
    // Four different physical quantities occupy the first column of the original table.
    if(i===0){
      for(let j=0;j<4;j++){g.data([217+21*j,y+14,16,18],c,light);g.line([225+21*j,y+39,225+21*j,y+56],c,1.5,light);}
      span(g,224,288,y+58,-9,c,light);
    }else if(i===1){
      for(let j=0;j<3;j++)bank(g,[219,y+9+21*j,79,13],4,c,light);
    }else if(i===2){
      for(let j=0;j<4;j++){g.line([214,y+10+17*j,298,y+10+17*j],P.blue,2,light*.7);g.data([219+j*18,y+5+17*j,16,11],c,light);}
    }else{
      for(let j=0;j<2;j++){g.rect([211+49*j,y+10,41,54],c,2,light,true);tiles(g,216+49*j,y+18,2,2,15,19,c,light);}
    }
    label(g,name,343,y+19,36,P.white,seen(active,.58));
    code(g,detail,345,y+69,23,i===3?P.gold:P.lightCyan,light);
    g.line([208,y+99,1712,y+99],P.axis,1,.8,false,true);
    const ma=on(b,manual), au=on(b,auto);
    const mc=i===3?P.gold:P.orange, tc=i===3?P.gold:P.green;
    g.glass([953,y,342,85],mc,.2+.77*ma);
    g.glass([1322,y,390,85],tc,.2+.77*au);
    label(g,'Manual',1124,y+44,35,P.white,ma,'center');
    label(g,i===3?'Manual':'Automatic',i===3?1517:1488,y+44,35,P.white,au,'center');
    if(i<3)g.path([[1614,y+46],[1624,y+57],[1646,y+29]],P.green,4,au);
    if(i===3)g.rect([201,y-8,1522,102],P.gold,2,final,true);
  });
};

export const launcher: Painter = (g,b) => {
  const alloc=on(b,'allocate'), ptr=on(b,'pointers'), width=on(b,'width'), count=on(b,'ceil'), launch=on(b,'launch');
  label(g,'宿主 · Python host',203,132,40);
  code(g,'def triton_gelu(x):',202,222,31,P.green);
  code(g,'assert x.is_cuda',236,292,29,P.white,seen(on(b,'cuda')));
  code(g,'assert x.is_contiguous()',236,351,29,P.white,seen(on(b,'contiguous')));
  code(g,'y = torch.empty_like(x)',236,428,30,P.lightCyan,seen(alloc));
  // The indentation rail is the host function's scope. Its moving PC links each
  // assertion/allocation to the two buffers, then drops to the grid launch.
  const pcY=222+70*on(b,'cuda')+59*on(b,'contiguous')+77*alloc+
    144*on(b,'width')+95*launch;
  g.line([181,248,181,730],P.green,1.5,.45,false,true);
  g.data([177,pcY-11,8,22],P.gold);
  const x0=1138, w=560;
  label(g,'显存 · HBM',x0,132,39,P.lightCyan);
  span(g,x0,x0+w,219,13,P.lightCyan,seen(on(b,'elements')));
  math(g,'8,192',x0+w/2,179,35,P.lightCyan,on(b,'elements'));
  [0,1].forEach(i=>{
    const y=i?402:268, a=i?seen(alloc):1;
    code(g,i?'y':'x',x0+w+28,y+32,28,P.white,a);
    if(i===0)g.data([x0,y,w,64],P.blue);
    else g.rect([x0,y,w,64],P.lightCyan,2,a,true);
    for(let j=1;j<8;j++)g.line([x0+j*w/8,y+2,x0+j*w/8,y+62],i?P.lightCyan:P.white,2,width*a);
    code(g,i?'y_ptr':'x_ptr',966,y+32,25,P.gold,ptr,'right');
    arrow(g,991,y+32,x0-20,y+32,P.gold,ptr);
  });
  g.line([201,514,1699,514],P.axis,1.5);
  code(g,'triton.cdiv(8192, 1024)',204,572,35,P.white,seen(width));
  math(g,'= 8',760,572,49,P.gold,count);
  code(g,'triton_gelu_kernel[(num_blocks,)](',202,667,27,P.green,seen(launch));
  code(g,'    x, y, num_elements, BLOCK_SIZE=1024)',202,718,26,P.white,seen(on(b,'args')));
  label(g,'一维网格 · Launch grid',1013,572,34,P.gold,seen(count));
  for(let j=0;j<8;j++){
    const x=1014+j*87, a=seen(count);
    g.glass([x,645,75,82],P.green,a);
    code(g,String(j),x+37.5,686,29,P.white,a,'center');
  }
  const sweep=between(b,'grid','args');
  if(sweep>0 && sweep<1)g.line([1014+sweep*685,614,1014+sweep*685,625],P.gold,3);
  span(g,1014,1698,764,-12,P.gold,seen(count));
};
