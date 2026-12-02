import {type Painter, type Point, P, cue, mix, label, term, code, span, bracket, arrow, travel, along} from './ink';

export const placeRows: Painter = (g,b) => {
  const sep=cue(b,'split',46), placed=cue(b,'place',52), pad=cue(b,'pad',36);
  const colors=[P.cyan,P.lightCyan,P.blue,P.cyan], n=6, block=8;
  term(g,'一行一块','Row → Block',183,135,33,P.white);
  term(g,'片上空间','SM / SRAM',1068,135,33,P.gold);
  label(g,'M × N',488,184,32,P.lightCyan,1,'center');
  term(g,'可行调度','One placement',1678,185,23,P.white,1,'right');
  for(let r=0;r<4;r++){
    const y=267+88*r+sep*r*17, ty=267+r*105, c=colors[r];
    const selected=cue(b,'couple',24)*(1-sep), a=r===1?1:1-.82*selected;
    label(g,'Row '+r,183,y,34,P.white,a);
    for(let j=0;j<n;j++)g.data([304+j*76,y-22,73,44],c,a);
    // Rows are the scheduling unit, not a permanent row-number-to-SM binding.
    const smX=1056, smY=ty-42;
    const sm=.32+.68*cue(b,'separate',42);
    g.rect([smX,smY,658,84],P.gold,2,sm,true);
    label(g,'Block '+r,smX+22,ty,28,P.white,sm);
    const base=smX+143, pr=cue(b,'place',56,r*4);
    g.line([784,y,1029,ty],c,2,.2+.8*pr,true,true);
    for(let j=0;j<n;j++){
      const px=mix(304+j*76,base+j*51,pr), py=mix(y,ty,pr);
      if(pr>0)g.data([px,py-19,mix(73,48,pr),38],c,Math.min(1,pr*5));
    }
    for(let j=n;j<block;j++) g.rect([base+j*51,ty-19,48,38],P.gold,1.8,pad,true,true);
    label(g,'SM '+r,smX+604,ty,25,P.gold,placed,'center');
    travel(g,[[780,y],[1032,ty]],cue(b,'within',55,r*8),P.gold,a,5);
  }
  span(g,305,757,696,-15,P.lightCyan,1);
  label(g,'N',529,740,33,P.lightCyan,1,'center');
  span(g,1199,1605,696,-15,P.gold,.25+.75*pad);
  code(g,'BLOCK_SIZE = next_power_of_2(N)',1402,749,25,P.gold,pad,'center');
  code(g,'grid = (M,)',186,807,28,P.white,cue(b,'grid'));
};

export const stride: Painter = (g,b) => {
  // The cropped view keeps unit column stride but skips the fourth element
  // of its backing allocation on every row.
  const st=cue(b,'stride',36), pid=cue(b,'pid',26), jump=cue(b,'jump',160), fan=cue(b,'fan',66);
  term(g,'非连续切片','Strided view',178,122,33,P.lightCyan);
  code(g,'x = base[:, :3]',178,181,26,P.white);
  const mx=282, my=246, cw=87, rh=52;
  for(let r=0;r<4;r++){
    label(g,''+r,243,my+r*rh+18,25,r===2?P.gold:P.white,.75, 'right');
    for(let c=0;c<4;c++){
      const x=mx+cw*c, y=my+rh*r, a=r===2?1:mix(.59,.18,pid);
      if(c===3) g.rect([x,y,73,39],P.axis,1.5,.65,true,true);
      else {
        g.glass([x,y,73,39],r===2?P.cyan:P.blue,a);
        label(g,String(4*r+c),x+36.5,y+19.5,25,P.white,a,'center');
      }
    }
  }
  bracket(g,mx-12,my-12,3*cw+10,4*rh+10);
  label(g,'N = 3',408,486,30,P.lightCyan,1,'center');
  const fx=795;
  code(g,'x_row_stride = x.stride(0)',fx,162,31,P.white,.55+.45*st);
  code(g,'y_row_stride = y.stride(0)',fx,218,28,P.white,.35+.65*st);
  label(g,'x.stride(0) = 4',fx,284,39,P.gold,st);
  code(g,'row_idx = tl.program_id(0)',fx,352,28,P.lightCyan,pid);
  label(g,'→ 2',fx+486,352,37,P.gold,pid);
  code(g,'x_start_ptr = x_ptr + 2 * x_row_stride',fx,413,28,P.white,cue(b,'jump'));
  code(g,'col_offsets = tl.arange(0, BLOCK_SIZE)',fx,470,26,P.lightCyan,cue(b,'fan'));

  const x=186, pitch=97, h=65, y=649, center=(i:number)=>x+(i+.49)*pitch;
  term(g,'物理地址','HBM',x-26,533,29,P.white);
  for(let i=0;i<16;i++){
    const xi=x+pitch*i, row=i>>2, col=i%4;
    if(col===3) g.rect([xi,y,pitch-4,h],P.white,1.3,.48,true,true);
    else {
      const a=row===2?1:mix(.57,.24,pid);
      g.glass([xi,y,pitch-4,h],row===2?P.cyan:P.blue,a);
      label(g,String(i),center(i),y+h/2,31,P.white,a,'center');
    }
    if(i%4===0){
      g.line([xi-2,y-15,xi-2,y-5],P.white,2,.58);
    }
  }
  const arc:Point[]=Array.from({length:45},(_,k)=>{
    const u=k/44;return [mix(center(0),center(8),u),632-104*4*u*(1-u)];
  });
  const a=cue(b,'jump',24), dot=along(arc,jump);
  g.path(arc,P.gold,2.8,a,true);
  arrow(g,center(8)-12,625,center(8),635,P.gold,a);
  g.dot(dot[0],dot[1],7,P.gold,a,true);
  label(g,'x_ptr',center(0),770,30,P.white,cue(b,'base'),'center');
  label(g,'+ 2 × 4',center(4),588,34,P.gold,a,'center');
  const px=center(8);
  for(let c=0;c<4;c++){
    const to=center(8+c), points:Point[]=[[px,801],[px,784],[to,752],[to,727]];
    g.path(points,c===3?P.orange:P.lightCyan,2,fan*(c===3?.62:1),true,c===3);
    travel(g,points,cue(b,'fan',75,c*6),P.gold,1,5);
  }
  code(g,'x_start_ptr + col_offsets',px+44,824,26,P.lightCyan,fan);
};
