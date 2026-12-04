import {Stage, Clock, P, anchor, before, bracket, clamp, ease, glass, ink, mix, on,
  pin, tile, travel, wire} from './geometry';

const requests=[
  {name:'A',n:3,start:0,color:P.cyan,cue:'three'},
  {name:'B',n:9,start:3,color:P.gold,cue:'nine'},
  {name:'C',n:5,start:12,color:P.green,cue:'five'},
] as const;

export function raggedAttention(g:Stage,b:Clock) {
  const standard=on(b,'standard'), ragged=on(b,'ragged',50), select=on(b,'select');
  const attention=on(b,'attention'), isolate=on(b,'boundary',54);
  const left=1139, top=241, pitch=26, side=17*pitch;
  anchor(g,'三长参差实时批次','Ragged Lengths: 3, 9, 5',214,132,31,ragged*before(b,'small'));
  anchor(g,'注意力严守请求边界','Attention Splits by Request',1702,132,33,attention,'right');
  ink(g,'Token rows',218,215,30,1,P.lightCyan,'left');
  ink(g,'Attention',927,214,30,.5+.5*attention);
  g.rect([left-9,top-9,side+18,side+18],P.lightCyan,1.8,.53+.47*select,true);
  const uniform=standard*before(b,'attention',33);
  // The dense batched operator asks for three equal row extents. The ragged
  // suffixes show the positions it would have to pad before the gate selects a request.
  for(const [i,req] of requests.entries()){
    const yy=324+i*97;
    for(let j=0;j<9;j++){
      const xx=left+18+j*46;
      g.rect([xx,yy,35,35],P.lightCyan,1.3,uniform*.64,true,true);
      tile(g,[xx,yy,35,35],req.color,uniform*(j<req.n?1:1-ragged));
    }
  }
  requests.forEach(({name,n,start,color,cue},i)=>{
    const y=top+(start+n/2)*pitch, count=on(b,cue,30), x=369;
    ink(g,'Req '+name,322,y,28,1,P.white,'right');
    // The common GPU extent is a guide. Its unused slots disappear when the actual lengths arrive.
    for(let j=0;j<9;j++){
      const xx=x+43*j;
      g.rect([xx,y-19,35,38],P.lightCyan,1.2,(.3+.24*standard)*(j<n?1:1-ragged),true,true);
      if(j<n)tile(g,[xx,y-19,35,38],color,.43+.57*count);
    }
    ink(g,String(n),x+(n*43-8)/2,y+58,27,count,color);
    const gateX=871, gate=on(b,'attention',52);
    const from=x+mix(9,n,ragged)*43+13, target=left+start*pitch-17;
    g.line([from,y,gateX-21,y],color,2,.4+.6*select,false,true);
    g.line([gateX+21,y,target,y],color,2,.32+.68*isolate,true,true);
    for(const dx of [-9,9]){
      const xx=gateX+dx;
      g.line([xx,y-32,xx,y-7],color,3.3,.55+.45*gate,false,true);
      g.line([xx,y+7,xx,y+32],color,3.3,.55+.45*gate,false,true);
    }
    const lit=[on(b,'small',38),on(b,'large',38),on(b,'each',26)][i];
    const sx=left+start*pitch, sy=top+start*pitch;
    g.rect([sx,sy,n*pitch,n*pitch],color,2,attention,true);
    for(let r=0;r<n;r++)for(let c=0;c<n;c++){
      const xx=sx+c*pitch+3, yy=sy+r*pitch+3;
      // The upper triangle is masked. Separately framed squares still have n × n positions.
      g.rect([xx,yy,pitch-6,pitch-6],color,1.05,attention*(.28+.38*count),true);
      if(c<=r){
        const sweep=ease(lit*1.6-r/Math.max(2,n));
        tile(g,[xx,yy,pitch-6,pitch-6],color,attention*(.25+.49*lit+.26*sweep));
      }
    }
    ink(g,n+' × '+n,1684,y,29,lit,color,'right');
  });
  const common=on(b,'tensor')*before(b,'ragged');
  bracket(g,369,748,726,-8,P.lightCyan,common);
  ink(g,'Equal sequence length',558,774,28,on(b,'length')*common,P.lightCyan);
  bracket(g,left-9,left+side+9,734,-9,P.lightCyan,.6+.4*attention);
  anchor(g,'独立计算各自方阵','3×3, 9×9 & 5×5 Matrices',1694,801,32,on(b,'small'),'right');
}

export function packedProjection(g:Stage,b:Clock) {
  const mlp=on(b,'mlp'), weight=on(b,'shared'), independent=on(b,'independent',62);
  const flatten=travel(b,'flatten','pack'), packed=on(b,'pack',59), shape=on(b,'shape',37);
  const flight=travel(b,'send','fused'), multiply=on(b,'fused',59);
  const targetX=753,w=238, top=265, pitch=23;
  anchor(g,'拍扁拼接零填充','Pack 3 + 9 + 5 = 17 Rows',213,127,32,packed*before(b,'fused'));
  anchor(g,'单次融合前馈矩阵乘','One 17×H MLP MatMul',1705,127,34,shape,'right');

  const sources=[239,351,575], srcX=350, srcW=223, srcPitch=19;
  for(const [i,req] of requests.entries()){
    const {n,color,start,name,cue}=req, srcTop=sources[i];
    const mid=srcTop+((n-1)*srcPitch+15)/2, count=on(b,cue,15);
    ink(g,'Req '+name,309,mid-15,27,1,P.white,'right');
    ink(g,String(n),309,mid+21,25,.7+.3*count,color,'right');
    for(let j=0;j<n;j++){
      const k=start+j, srcY=srcTop+j*srcPitch, dstY=top+k*pitch;
      // All seventeen rows keep their identities while both row spacing and feature width change.
      const u=ease(clamp(flatten*1.28-.28*k/16));
      const x=mix(srcX,targetX,u),y=mix(srcY,dstY,u),width=mix(srcW,w,u);
      g.rect([srcX,srcY,srcW,15],color,1.15,.43*.9*u,true);
      tile(g,[x,y,width,15],color,1-packed);
      tile(g,[x,y,width,15],P.green,packed);
      for(let c=1;c<6;c++)g.line([x+c*width/6,y+2,x+c*width/6,y+13],P.bg,1.25,.63);
      tile(g,[targetX-15,dstY,8,15],color,packed);
      const out=ease(multiply*1.3-.3*k/16);
      g.rect([1471,dstY,217,15],P.green,1.1,.33+.36*weight,true);
      tile(g,[1471,dstY,217*out,15],P.green,out);
      for(let c=1;c<5;c++)g.line([1471+c*217/5,dstY+2,1471+c*217/5,dstY+13],P.bg,1,.7*out);
    }
    if(i===1){
      const row=on(b,'row')*before(b,'flatten');
      g.rect([srcX-5,srcTop+4*srcPitch-3,srcW+10,21],P.white,1.5,row,true);
    }
    // The three inlet gates open into the same packing column.
    for(const sign of [-1,1]){
      const xx=616+sign*7;
      g.line([xx,mid-21-14*flatten,xx,mid-3-23*flatten],color,2.6,1-flatten,false,true);
      g.line([xx,mid+3+23*flatten,xx,mid+21+14*flatten],color,2.6,1-flatten,false,true);
    }
  }
  bracket(g,targetX,targetX+w,239,7,P.green,.46+.54*shape);
  ink(g,'H',targetX+w/2,201,32,.64+.36*shape,P.lightCyan);
  ink(g,'3 + 9 + 5 = 17',targetX+w/2,716,38,shape,P.gold);
  ink(g,'H = Shared Model Width',targetX+w/2,765,25,shape);
  ink(g,'W',1233,326,44,weight,P.gold);
  glass(g,[1140,373,186,168],P.blue,.83+.17*weight);
  for(let r=0;r<5;r++)for(let c=0;c<5;c++){
    const xx=1154+32*c, yy=389+28*r;
    const hit=ease((independent*5.6-c)/1.6);
    tile(g,[xx,yy,27,21],(r+2*c)%3===0?P.lightCyan:P.blue,.48+.52*hit);
  }
  wire(g,[[1008,457],[1116,457]],P.gold,1,.50+.50*independent,true);
  wire(g,[[1351,457],[1448,457]],P.green,1,.45+.55*weight,true);
  // The bright packet passes only along the exposed bus on either side of W.
  pin(g,mix(1011,1110,flight),457,P.gold,Math.sin(Math.PI*flight),6);
  pin(g,mix(1357,1443,multiply),457,P.green,Math.sin(Math.PI*multiply),6);
  ink(g,'Shared MLP',1233,593,30,mlp);
  bracket(g,1471,1688,704,-9,P.green,.52+.48*multiply);
  anchor(g,'零浪费吃满非注意算力','Zero Padding Waste',1694,794,30,multiply,'right',P.green);
}
