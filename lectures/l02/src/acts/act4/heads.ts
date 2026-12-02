import {Clock, Stage, P, clamp, ease, mix, u, between, heads, math, mono, anchor,
  brace, under, arrow, cell, outline, code, arriving, departing} from './ink';

const flatX=368,pitch=148,seam=flatX+4*pitch;
const rackX=694,step=133;
const rackY=(h:number)=>447+151*h;

// Memory offsets stay in their original order even as the shape changes.
function ruler(g:Stage,a:number){
  mono(g,'offset',flatX-32,357,25,P.white,a,'right');
  g.line([flatX,380,flatX+8*pitch,380],P.axis,1.6,a,false,true);
  for(let d=0;d<8;d++){
    const xx=flatX+(d+.5)*pitch;
    g.line([xx,372,xx,388],P.white,1.4,a,false,true);mono(g,String(d),xx,351,24,P.white,a);
  }
}
function indexRack(g:Stage,split:number,group:number,a=1,letters=1){
  for(let h=0;h<2;h++)for(let d=0;d<4;d++){
    const n=4*h+d,xx=mix(flatX+n*pitch,rackX+d*step,split);
    const yy=mix(485,rackY(h),ease(Math.min(1,1.75*split)));
    const w=mix(pitch,step,split)-3;
    cell(g,xx,yy,w,79,P.lightCyan,'',a);
    if(h)cell(g,xx,yy,w,79,P.gold,'',group*a);
    mono(g,String(n),xx+w/2,yy+39,36,P.bg,a*letters);
  }
  for(let h=0;h<2;h++)mono(g,'h = '+h,rackX-46,rackY(h)+40,28,heads[h],split*a*letters,'right');
}

export function unpack(g:Stage,b:Clock){
  const shape=u(b,'shape'),eight=u(b,'eight',24),group=u(b,'heads',50);
  const pat=u(b,'pattern',37),knife=u(b,'two',26),split=u(b,'unpack',77);
  const prod=u(b,'parentheses');
  anchor(g,'拆开注意力头','einops.rearrange',224,116,departing(prod));
  anchor(g,'圆括号分解','(heads hidden1)',224,116,arriving(prod));
  const ex='rearrange(x, "... (heads hidden1) -> ... heads hidden1", heads=2)';
  const k=code(g,ex,250,218,36,.25+.75*pat);
  for(const [t,col,p] of [['(heads hidden1)',P.lightCyan,u(b,'parentheses')],['heads=2',P.gold,knife]] as const){
    const a=k(t);under(g,a.l,a.r,249,col,p);
  }
  ruler(g,.56+.44*eight);
  const toCut=b.row.cues.unpack-b.frame;
  const letters=ease(toCut/15)+ease((b.frame-b.row.cues.unpack-78)/18);
  indexRack(g,split,group,1,letters);
  // The lower track crosses the old total_hidden caption as it swings down.
  // Clear flat-layout ink before the motion, not halfway through the crossing.
  const flat=ease(toCut/18),sharp=knife*flat;
  // A thin divider goes THROUGH THE GAP between offset 3 and offset 4.
  const tip=mix(403,577,knife);
  g.path([[seam-15,tip-54],[seam+15,tip-54],[seam,tip-19],[seam,tip]],P.white,3,sharp,true);
  brace(g,flatX,flatX+pitch*8-3,604,13,P.lightCyan,flat);
  mono(g,'total_hidden = 8',960,649,32,P.lightCyan,eight*flat);
  for(let h=0;h<2;h++){
    const x=flatX+4*h*pitch;
    brace(g,x,x+4*pitch-4,466,-12,heads[h],group*flat);
  }
  mono(g,'(2, 3, 8)',356,784,35,P.white,shape,'left');
  math(g,'8 / 2 = 4',952,784,47,P.gold,u(b,'divide',26));
  mono(g,'(2, 3, 2, 4)',1558,784,35,P.white,u(b,'result',25),'right');
}

export function project(g:Stage,b:Clock){
  const set=u(b,'pipeline',60),wOn=u(b,'weight',32),dot=u(b,'einsum',38);
  const col=between(b,'einsum','hidden2')*4,built=u(b,'hidden2',36);
  const merge=u(b,'together',48),bracket=u(b,'rhs',34),zip=u(b,'parentheses',83),result=u(b,'result',27);
  anchor(g,'多头投影','MHA projection',224,116,departing(wOn));
  anchor(g,'逐头独立投影','Per-head einsum',224,116,arriving(wOn)*departing(merge));
  anchor(g,'合回隐藏维','Repack (heads hidden2)',224,116,arriving(merge));
  const p=code(g,'einsum(x, w, "... hidden1, hidden1 hidden2 -> ... hidden2")',267,219,38,(.23+.77*dot)*departing(merge));
  for(const occ of [0,1]){
    const s=p('hidden1',occ);under(g,s.l,s.r,249,P.gold,dot*departing(merge));
  }
  const rep=code(g,'rearrange(x, "... heads hidden2 -> ... (heads hidden2)")',299,219,38,arriving(merge));
  const dest=rep('(heads hidden2)');under(g,dest.l,dest.r,249,P.green,bracket,bracket);
  if(set<1){ruler(g,1-set);indexRack(g,1,1,1-set);}
  const leftX=336,wx=829,outX=1263,small=69,smallH=60;
  const occupied=set*(1-merge);
  mono(g,'x[0, 0]',leftX+2*small,337,32,P.white,occupied);
  mono(g,'w  (4, 4)',wx+2*small,337,32,P.purple,wOn*occupied);
  mono(g,'y[0, 0]',outX+2*small,337,32,P.white,set*(1-zip));
  for(let h=0;h<2;h++){
    const yy=rackY(h);
    mono(g,'h = '+h,leftX-25,yy+30,26,heads[h],occupied,'right');
    for(let j=0;j<4;j++){
      cell(g,leftX+j*small,yy,small-3,smallH,heads[h],'1',occupied,27);
      const oldX=outX+j*small,flat=4*h+j,xx=mix(oldX,flatX+flat*pitch,zip);
      const y=mix(yy,485,zip),w=mix(small,pitch,zip)-3,ht=mix(smallH,79,zip);
      const got=Math.max(ease((col-j)/.82),built);
      outline(g,xx,y,w,ht,P.green,set);
      cell(g,xx,y,w,ht,P.green,'',got);
      // The strip changes shape; reprint digits only after it settles.
      const at=b.row.cues.parentheses,letters=ease((at-b.frame)/15)+ease((b.frame-at-83)/15);
      mono(g,'4',xx+w/2,y+ht/2,29,P.white,got*letters);
      // A thin head-colour edge preserves the provenance of each projected slot.
      g.line([xx+1,y-5,xx+w-1,y-5],heads[h],3,got,false,true);
    }
    arrow(g,639,yy+30,783,yy+30,heads[h],occupied*wOn);
    arrow(g,1133,yy+30,1229,yy+30,P.green,occupied*dot);
  }
  for(let i=0;i<4;i++)for(let j=0;j<4;j++){
    const current=clamp(1-Math.abs(col-(j+.5))*1.4);
    const ink=wOn*occupied*(1-.78*dot*(1-current)*(1-built));
    cell(g,wx+j*small,422+i*55,small-3,52,P.purple,'1',ink,24);
  }
  mono(g,'(2, 3, 2, 4)',365,782,32,P.white,built*(1-zip),'left');
  math(g,'1 + 1 + 1 + 1 = 4',1038,781,38,P.gold,dot*departing(merge));
  brace(g,flatX,flatX+8*pitch-3,606,12,P.green,zip);
  mono(g,'(2, 3, 8)',961,677,44,P.green,result);
}
