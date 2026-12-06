import {P, bits, between, focus, label, mix, node, on, packet, span, term, arrow, type Draw, type Point} from './ink';

// Each colored tier is a representation, not a TFLOP/s measurement or an
// estimate of what fraction of Dally's curve is due to process technology.
// Its subdivisions show how many operands fit in the same 32 bits.
export const ladder:Draw=(g,b)=>{
  const gen=['P100','V100','A100','H100','B200'];
  const rows=[1,2,3,3,4], gens=['p100','v100','a100','h100','b200'];
  const tierInk=[P.lightCyan,P.cyan,P.green,P.gold];
  const levels=['FP32','FP16 / BF16','INT8 / FP8','FP4'];
  const cues=['fp32','bf16','fp8','fp4'];
  const chart=on(b,'chart',65), decomp=on(b,'precision',55);
  term(g,'数值精度','Operand precision',194,132,39,P.white);
  label(g,'>1000×',1698,121,69,P.gold,on(b,'leap',30),'right');
  term(g,'峰值算力','Dally · peak compute',1698,191,26,P.white,on(b,'leap',30),'right');
  // Derive the packing gain separately: 1000× is the whole historical
  // curve; four-bit packing alone gives eight slots in the space of one.
  const depth=cues.reduce((v,key,k)=>b.frame>=b.row.cues[key]?k:v,0);
  label(g,`32 / ${32/2**depth} = ${2**depth}`,194,218,38,tierInk[depth],decomp,'left');
  const base=691,h=96,w=183;
  levels.forEach((s,k)=>{
    label(g,s,385,base-50-k*h,30,tierInk[k],focus(Math.max(decomp,on(b,cues[k]))),'right');
  });
  gen.forEach((s,i)=>{
    const x=445+i*263, height=rows[i]*h;
    const born=on(b,gens[i],31);
    g.rect([x,base-height,w,height],P.axis,1.4,.56*(1-decomp),true,true);
    // The lightly etched staircase exists before the speaker names each GPU.
    for(let k=0;k<rows[i];k++){
      const y=base-(k+1)*h, bit=on(b,cues[k],19), a=(.18+.82*born)*(1-decomp+decomp*focus(bit));
      g.data([x,y+4,w,h-8],tierInk[k],a*.90);
      for(let j=1;j<2**k;j++)
        g.line([x+w*j/2**k,y+6,x+w*j/2**k,y+h-6],P.white,1.45,a*decomp);
    }
    g.line([x,base+11,x+w,base+11],P.axis,4+4*on(b,'process'),.75,false,true);
    label(g,s,x+w/2,base+57,37,P.white,focus(Math.max(chart*.76,born)));
    // V100 has FP16 Tensor Cores. BF16 is introduced on the A100.
    const top=['FP32','FP16','BF16 / INT8','FP8','FP4'][i];
    label(g,top,x+w/2,base-height-36,27,tierInk[rows[i]-1],born);
  });
  term(g,'制程','Process',385,base+12,24,P.white,on(b,'process'),'right');
};

export const ledger:Draw=(g,b)=>{
  const intro=on(b,'bits',40);
  term(g,'访存','HBM traffic',205,136,40);
  const pack=on(b,'silicon',39),bytes=on(b,'bus',35),vector=on(b,'vector',35);
  if(vector<1){
    const x=609,w=211,alpha=(1-vector)*intro;
    g.data([x,111,w,30],P.cyan,.88*alpha);
    g.line([x+w/2,111,x+w/2,141],P.white,2,pack*alpha);
    label(g,bytes>.5?'2 B + 2 B':pack>.5?'16 + 16 bit':'32 bit',x+w/2,180,27,P.lightCyan,alpha);
  }
  label(g,'yᵢ = f(xᵢ)',725,139,43,P.lightCyan,vector);
  g.dot(1070,137,9,P.gold,focus(on(b,'flop')),true);
  label(g,'1 FLOP',1103,137,34,P.gold,1,'left');
  term(g,'算术强度','FLOP / byte',1360,136,30,P.green);
  const formats=['FP32','BF16','FP8'], ns=[4,2,1], xs=465, dx=59, gap=82;
  const compress=[1,on(b,'bf16',28),on(b,'fp8',27)];
  const show=[.88+.12*on(b,'vector',32),focus(compress[1]),focus(compress[2])];
  for(let i=0;i<3;i++){
    const y=262+i*181, n=ns[i], a=show[i], u=compress[i];
    const read=i?u:on(b,'read',16), write=i?u:on(b,'write',16);
    const count=i?n:4;
    label(g,formats[i],203,y+36,42,P.white,a,'left');
    label(g,(32/2**i)+' bit',205,y+91,27,P.lightCyan,a,'left');
    // Same byte scale in every row; folding starts at the preceding width.
    const wUnit=i?dx*mix(2,1,u):dx;
    const xr=xs+count*wUnit+gap;
    bits(g,xs,y,count*wUnit,65,count,P.orange,i?a:a*(.72+.28*read),3);
    bits(g,xr,y,count*wUnit,65,count,P.coral,i?a:a*(.72+.28*write),3);
    label(g,'+',xr-gap/2,y+31,33,P.white,a);
    label(g,'Read '+count+' B',xs+count*wUnit/2,y+100,26,P.orange,a);
    label(g,'Write '+count+' B',xr+count*wUnit/2,y+100,26,P.coral,a);
    const counted=i?u:on(b,'eight');
    label(g,'= '+(2*count)+' B',1082,y+33,39,P.white,a*focus(counted),'left');
    const inv=i?u:on(b,'ai');
    const width=78*(2**i);
    g.rect([1360,y+49,width,20],P.green,1.3,.35,true);
    if(inv>0)g.data([1360,y+49,width*inv,20],P.green,.92*inv);
    label(g,['0.125','0.25','0.50'][i],1360,y+2,37,P.green,focus(inv),'left');
    label(g,(2**i)+'×',1360,y+103,28,P.green,i?u:on(b,'ai'),'left');
  }
  term(g,'等带宽','Fixed bandwidth',1360,823,25,P.white,on(b,'halve'));
  // Early in the shot the highlighted read/write paths already describe one element.
  span(g,xs,223,8*dx+gap,P.lightCyan,intro*(1-on(b,'vector')));
};

// The two operands narrow independently. The wide register belongs to the
// feedback path of the dot product, not to its output conversion.
export const accumulator:Draw=(g,b)=>{
  const cast=on(b,'cast',64), mul=on(b,'product',36), sums=on(b,'sum',38);
  const wide=on(b,'wide',29), out=on(b,'emit',35),protect=on(b,'protect',40);
  const ink=P.lightCyan;
  term(g,'混合精度','Mixed precision',179,132,39);
  label(g,'Cᵢⱼ = Σₖ Aᵢₖ Bₖⱼ',1707,132,48,P.white,focus(on(b,'trace')),'right');
  const x=181,ys=[321,541], w=325;
  label(g,'FP32',x,211,30,ink,focus(on(b,'input')),'left');
  ys.forEach((y,i)=>{
    label(g,i?'Bₖⱼ':'Aᵢₖ',x,y-54,40,ink,1,'left');
    bits(g,x,y,w,49,32,ink,.89,1.4);
    const xn=617,wn=mix(136,94,cast);
    g.path([[x+w+23,y-13],[563,y-13],[588,y+8]],P.blue,2,focus(cast));
    g.path([[x+w+23,y+62],[563,y+62],[588,y+41]],P.blue,2,focus(cast));
    const fp8=on(b,'fp8',17);
    bits(g,xn,y+8,wn,32,8,ink,focus(cast),1.5);
    for(let j=0;j<8;j++){
      const bx=xn+(j+.5)*wn/8;
      g.line([bx,y+8,bx,y+40],P.white,1,cast*(1-fp8));
    }
    g.path([[xn+wn+20,y+24],[773,y+24],[812,455+(i?18:-18)]],ink,2,focus(mul));
  });
  label(g,'Downcast',565,699,32,P.lightCyan,cast);
  label(g,'BF16 / FP8',665,229,30,ink,on(b,'narrow'));
  g.glass([837,389,125,130],P.cyan,focus(on(b,'core')));
  label(g,'×',899,452,70,P.white);
  const productPath:Point[]=[[985,454],[1080,454]];
  arrow(g,...productPath[0],...productPath[1],ink,focus(mul));
  const width=345;
  g.glass([1112,366,width,177],P.gold,focus(sums));
  label(g,'s ← s + aₖ bₖ',1112+width/2,422,39,P.white,focus(sums));
  bits(g,1140,486,width-56,26,32,P.gold,focus(Math.max(.55*on(b,'accum'),wide)),.9);
  // A second outline follows the feedback register, not the output cast.
  g.rect([1103,357,width+18,195],P.gold,1.3,protect,true);
  term(g,'累加','Accumulator',1282,293,34,P.gold,focus(sums),'center');
  const loop:Point[]=[[1376,577],[1376,644],[1180,644],[1180,577]];
  g.path(loop,P.gold,3,focus(sums),true);
  arrow(g,1180,605,1180,577,P.gold,focus(sums));
  label(g,'FP32',1284,698,46,P.gold,wide);
  const run=between(b,'sum','drift');
  if(run>0&&run<1){
    packet(g,loop,(run*7)%1,P.gold,sums,7);
    packet(g,productPath,(run*7+.42)%1,ink,sums,5);
  }
  const xOut=1570;
  g.path([[1490,454],[1517,454],[1517,340],[xOut-24,340]],P.blue,2,focus(out));
  g.path([[1517,454],[1517,570],[xOut-24,570]],P.blue,2,focus(out));
  node(g,xOut,300,164,80,'FP32',P.cyan,focus(out),35);
  node(g,xOut,530,164,80,'BF16',P.cyan,focus(out),35);
};

export const sensitivity:Draw=(g,b)=>{
  const dense=on(b,'dense'),soft=on(b,'softmax'),norm=on(b,'norm'),keep=on(b,'keep');
  const first=on(b,'first'),last=on(b,'last'),loss=on(b,'loss');
  term(g,'算子精度','Operator precision',187,126,38);
  const ly=254, h=96;
  node(g,186,ly,205,h,'Embedding',P.coral,focus(first),32);
  const stackX=486,dx=39,count=20;
  arrow(g,415,ly+h/2,461,ly+h/2,P.white,.75);
  for(let i=0;i<count;i++){
    const x=stackX+i*dx;
    g.data([x,ly+3,24,h-6],P.green,focus(dense)*(.80+.18*(i%4)/3));
  }
  arrow(g,stackX+count*dx+8,ly+h/2,1320,ly+h/2,P.white,.75);
  node(g,1343,ly,145,h,'Head',P.coral,focus(last),32);
  arrow(g,1511,ly+h/2,1555,ly+h/2,P.coral,focus(loss));
  node(g,1578,ly,153,h,'CE loss',P.coral,focus(loss),30);
  label(g,'L₁',498,211,27,P.white); label(g,'Lₙ',1239,211,27,P.white);
  term(g,'首层','First',288,409,27,P.coral,first,'center');
  term(g,'末层','Last',1416,409,27,P.coral,last,'center');
  // A local slice of the decoder, not twenty claims about its depth.
  const mid=stackX+9*dx*between(b,'decide','dense');
  g.rect([mid-6,ly-11,36,h+22],P.white,2,.90,true);
  g.path([[mid+12,ly+h+29],[mid+12,442],[530,492]],P.axis,1.7,1,true);
  const ops:[string,string,number][]=[['Norm',P.gold,norm],['QKV',P.green,dense],['Softmax',P.gold,soft],['Norm',P.gold,norm],['MLP',P.green,dense]];
  const start=285,dxOp=282,w=204,y=527;
  ops.forEach(([name,ink,u],i)=>{
    const x=start+i*dxOp, a=focus(u);
    node(g,x,y,w,100,name,ink,a,36);
    label(g,ink===P.green?'FP8':'FP32',x+w/2,y+147,30,ink,ink===P.green?dense:keep);
    // These are selected operators, not a literal softmax-to-Norm dataflow.
    if(i===1||i===2)label(g,'…',x+(w+dxOp)/2,y+49,30,P.white,.80);
    else if(i<ops.length-1)arrow(g,x+w+21,y+50,x+dxOp-22,y+50,P.white,.65);
  });
  const response=on(b,'sensitivity'), logits=on(b,'logits');
  term(g,'损失敏感度','Loss sensitivity',516,795,28,P.coral,response);
  g.tex('\\delta L \\approx (p - y)^\\top \\delta z',1240,791,38,'formula',{color:P.white,a:logits,write:logits});
};
