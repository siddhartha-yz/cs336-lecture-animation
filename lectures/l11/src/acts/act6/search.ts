import {Clock, Stage, P, curve, ease, ellipse, elapsed, enter, inscription, mix,
  packet, point, span, tau, type, until, type Color} from './geometry';

function dial(g:Stage,x:number,y:number,value:number,color:Color,a:number) {
  const lo=.74*Math.PI,travel=1.52*Math.PI;
  curve(g,t=>[x+29*Math.cos(lo+travel*t),y+29*Math.sin(lo+travel*t)],color,a,2.6);
  for(let j=0;j<=6;j++){
    const z=lo+travel*j/6,cs=Math.cos(z),sn=Math.sin(z);
    g.line([x+31*cs,y+31*sn,x+36*cs,y+36*sn],color,1.6,a);
  }
  const z=lo+travel*value;
  g.line([x,y,x+24*Math.cos(z),y+24*Math.sin(z)],P.white,3,a);
  point(g,x,y,4.4,color,a);
}

export function knobs(g:Stage,b:Clock) {
  const a=enter(b,'open'),tune=enter(b,'tune',45),split=enter(b,'separate',52);
  const attach=enter(b,'mix'),per=span(b,'propose','tailored'),bill=span(b,'dread','budget');
  type(g,'Transformer',235,168,36,a,P.white,'left');
  type(g,'LR',822,179,30,enter(b,'rate'));
  type(g,'WD',953,179,30,enter(b,'decay'));
  const names=['Embedding','Attention','MLP','Norm'];
  const left=242,w=360;
  for(let i=0;i<4;i++){
    const y=231+i*125,mat=i===1||i===2,col=mat?P.cyan:P.purple;
    g.glass([left,y,w,87],col,a);
    // A row has a different tensor shape before it acquires an optimizer.
    for(let r=0;r<(i===3?1:3);r++)for(let c=0;c<(i===0?3:5);c++){
      const yy=i===3?y+40:y+19+r*19;
      g.data([left+23+c*16,yy,11,i===3?10:12],col,.85*a);
    }
    type(g,names[i],left+143,y+44,29,a,P.white,'left');
    if(i<3)g.line([left+76,y+88,left+76,y+123],P.white,1.7,a,true,true);
    g.line([left+w+2,y+44,637,y+44],col,2.4,a);
    type(g,mat?'Muon':'AdamW',706,y+44,26,enter(b,mat?'muon':'adam'));
    const lr=mix(.45,mat?.70:.28,split)+per*(i-1.5)*.09;
    const wd=mix(.5,mat?.31:.66,split)-per*(i-1.5)*.10;
    dial(g,822,y+44,lr,col,a);
    dial(g,953,y+44,wd,col,a);
    const lead=enter(b,'jeremy')*(.45+.55*per);
    g.path([[1000,y+44],[1051,y+44],[1087,415+(i-1.5)*35],[1125,415+(i-1.5)*35]],col,2,lead,true);
    packet(g,[1001,y+44],[1049,y+44],elapsed(b,'tune')/160+i*.23,col,tune,4.6);
  }
  const x=1125,y=243,w2=553,h=348,thought=enter(b,'jeremy',48);
  const pair=a*until(b,'jeremy');
  g.rect([x,y,w2,h],P.blue,2,pair,true);
  // The two control banks occupy the same inspection window as Bernstein's proposal.
  for(const [i,name] of ['AdamW','Muon'].entries()){
    const cy=342+139*i,col=i?P.cyan:P.purple;
    type(g,name,1163,cy,32,pair*enter(b,i?'muon':'adam'),P.white,'left');
    g.line([1340,cy,1621,cy],col,2.8,pair,false,true);
    for(let j=0;j<=6;j++)g.line([1340+46*j,cy-9,1340+46*j,cy+9],col,1.6,pair);
    point(g,1480+(i?76:-76)*split,cy,9,col,pair);
  }
  g.glass([x,y,w2,h],P.purple,thought);
  type(g,'Jeremy Bernstein',1402,298,36,thought);
  type(g,'Every Layer Type Gets',1402,384,32,enter(b,'propose'));
  type(g,'Its Own Tailored Optimizer',1402,446,32,enter(b,'layer'));
  for(let i=0;i<4;i++){
    const xx=x+72+i*130;
    g.line([xx-31,535,xx+31,535],P.white,1.6,thought,false,true);
    point(g,xx+mix(0,(i-1.5)*14,per),535,7,P.purple,thought);
  }
  const budget=enter(b,'personally'),joke=enter(b,'dread');
  g.line([1125,743,1678,743],P.coral,2.1,budget,false,true);
  for(let j=0;j<15;j++)
    g.data([1126+j*37.5,718,29,18],P.coral,.87*ease(15*bill-j));
  type(g,'Elegant Theory',1125,632,29,budget,P.white,'left');
  type(g,'Scary Tuning Budget!',1125,684,29,joke,P.white,'left');
  type(g,'Muon LR / WD     ·     AdamW LR / WD',239,765,29,attach,P.white,'left');
  inscription(g,b,['ask','jeremy','personally'],[
    '混用优化器须分拆调参 · Separate Knobs per Optimizer',
    '极限构想每层专属优化器 · Bernstein: Per-Layer Optimizers',
    '理论优雅但调参负担重 · Elegant vs Tuning Cost'],220,88,36);
}

// Each coarse site in the 4 × 4 grid becomes a complete 4 × 4 search
// over the other two knobs. This is a Cartesian product with 4⁴ sites.
function productGrid(g:Stage,b:Clock,a:number) {
  const two=span(b,'levels','dims'),four=span(b,'dims','power');
  const x=1117,y=286,pitch=130;
  for(let r=0;r<4;r++)for(let c=0;c<4;c++){
    const cx=x+c*pitch,cy=y+r*pitch;
    const birth=r===0?1:two;
    const cyNow=mix(y,cy,two),side=mix(19,98,four);
    const fill=r===0?P.lightCyan:P.blue;
    g.data([cx-side/2,cyNow-side/2,side,side],fill,.85*a*birth*(1-four));
    g.data([cx-side/2,cyNow-side/2,side,side],P.coral,.88*a*birth*four);
    for(let j=1;j<4;j++){
      const d=(j/4-.5)*side;
      g.line([cx+d,cyNow-side/2,cx+d,cyNow+side/2],P.white,1.45,a*four);
      g.line([cx-side/2,cyNow+d,cx+side/2,cyNow+d],P.white,1.45,a*four);
    }
  }
  g.path([[1043,219],[1043,201],[1590,201],[1590,219]],P.coral,2,a,true);
  g.path([[1043,727],[1043,746],[1590,746],[1590,727]],P.coral,2,a,true);
  type(g,'m',1315,157,38,a*until(b,'levels'));
  type(g,'m → m²',1315,157,38,enter(b,'levels')*until(b,'dims'));
  type(g,'m → m² → m⁴',1315,157,38,enter(b,'dims'));
  type(g,'Combinatorial Explosion',1318,792,32,enter(b,'explode'),P.coral);
}

export function grid(g:Stage,b:Clock) {
  const a=enter(b,'open'),couple=enter(b,'interact'),dense=enter(b,'dense',64);
  const late=enter(b,'practice',45),x=284,top=269,ww=539,hh=238;
  type(g,'Batch',x,208,33,a,P.white,'left');
  g.line([x,top-18,x,top+hh+18],P.white,2,a,false,true);
  g.line([x,top+hh+18,x+ww+38,top+hh+18],P.white,2,a,true,true);
  type(g,'LR',x+ww+44,567,31,a,P.white,'right');
  for(let j=0;j<5;j++)for(let i=0;i<7;i++){
    const px=x+45+77*i,py=top+21+j*48;
    ellipse(g,px,py,6,6,P.gold,a*(1-dense),1.7);
    const spread=ease((dense-.044*(i+j))/.50);
    point(g,px,py,8,P.gold,spread);
  }
  const sweep=span(b,'practice','batch'),coupling=span(b,'interact','coupled');
  const cursorX=x+45+77*mix(1+1.32*coupling,5,sweep);
  const cursorY=top+21+48*mix(3-.7*coupling,1,span(b,'rate','oneD'));
  g.line([cursorX,top-10,cursorX,top+hh-2],P.gold,2,couple);
  g.line([x+19,cursorY,x+ww+17,cursorY],P.gold,2,couple);
  for(let k=0;k<2;k++){
    const yy=641+k*91,color=k?P.purple:P.lightCyan,scan=enter(b,k?'schedule':'decayOnly',42);
    type(g,k?'Warmup':'Weight Decay',221,yy,27,a,P.white,'left');
    g.line([437,yy,864,yy],color,2.5,a,false,true);
    for(let j=0;j<7;j++){
      const xx=449+j*66;
      g.line([xx,yy-9,xx,yy+9],color,2,a);
    }
    const t=mix(.23,.70,scan);
    point(g,449+396*t,yy,9,color,mix(.54,1,couple)*a);
  }
  type(g,'(η, B)',569,162,37,late,P.gold);
  const controls=a*until(b,'explode',27);
  for(let i=0;i<4;i++){
    const y=263+136*i,x=1152;
    type(g,['LR','Batch','Decay','Warmup'][i],x-34,y,26,controls,P.white,'right');
    g.line([x,y,1632,y],P.lightCyan,2,controls,false,true);
    for(let j=0;j<4;j++)g.line([x+160*j,y-12,x+160*j,y+12],P.white,1.6,controls);
    const v=[.23,.72,.36,.59][i]+[.24,-.22,.22,-.27][i]*coupling;
    point(g,x+480*v,y,9,i<2?P.gold:P.lightCyan,controls);
  }
  productGrid(g,b,enter(b,'explode',42));
  inscription(g,b,['explode','dense','oneD'],[
    '多维联合网格指数爆炸 · Combinatorial Explosion mᵏ',
    '密集网格聚焦学习率批量 · Dense Grid on LR & Batch',
    '其余参数辅以一维核查 · 1D Checks on Decay/Warmup'],220,87,36);
}
