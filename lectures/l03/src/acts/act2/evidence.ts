import {Stage,Clock,P,F,mix,clamp,term,txt,weight,credit,bar,block,tile,bracket,trace} from './ink';
import {LN,RMS,RUNS} from './measurements';

export function benchmark(g:Stage,b:Clock) {
  const paper=F(b,'paper',37),table=F(b,'control',60),swap=F(b,'swap',64);
  const speed=F(b,'speed',33),quality=F(b,'loss',34),down=F(b,'sglue',52);
  const px=186,py=166,pw=925,ph=556;
  g.camera(1+.021*F(b,'win',260),0,0,[1000,475]);
  g.paper([px,py,pw,ph],paper);
  if(paper>0){
    const ink=(str:string,x:number,y:number,sz:number,a=1,align:'left'|'center'|'right'='center')=>
      txt(g,str,x,y,sz,P.bg,a*paper,align,'sample');
    ink('Transformer ablations',px+45,py+68,46,1,'left');
    ink('T5',px+45,py+128,28,.80,'left');
    ink('223M parameters',px+pw-44,py+128,28,F(b,'params'),'right');
    const cols=[px+46,px+441,px+619,px+793],hy=py+201;
    g.line([px+40,hy-37,px+pw-41,hy-37],P.bg,2,paper);
    g.line([px+40,hy+29,px+pw-41,hy+29],P.bg,1.2,paper*table);
    ['Model','Step/s','Final loss','SGLUE'].forEach((s,i)=>ink(s,cols[i],hy,26,table,i?'center':'left'));
    RUNS.forEach((r,i)=>{
      const y=hy+72+i*58,main=i<2;
      const a=table*(main?1:mix(.58,.20,swap));
      if(i===1)g.items.push({kind:'rect',box:[px+40,y-22,pw-81,44],fill:P.gold,st:0,a:swap*.45*paper});
      ink(r.name,cols[0],y,27,a,'left');
      ink(r.step.toFixed(2),cols[1],y,28,a*(i===1?speed:1));
      ink(r.loss.toFixed(3),cols[2],y,28,a*(i===1?quality:1));
      ink(r.sglue.toFixed(2),cols[3],y,28,a*(i===1?down:1));
    });
    g.line([px+40,py+479,px+pw-41,py+479],P.bg,1.3,paper*table);
    // The classroom date is 2020; the cited paper/table was published in 2021.
    credit(g,'Narang et al., 2021',px+pw-40,py+519,paper,P.bg);
  }
  const x1=1302,x2=1550,base=664;
  const pairs=[
    {x:x1,cap:4,ln:LN.step,rms:RMS.step,show:speed,label:'Step/s',up:true},
    {x:x2,cap:2,ln:LN.loss,rms:RMS.loss,show:quality,label:'Loss',up:false},
  ];
  term(g,'两亿参数','T5 ablation',1210,193,34,.55+.45*table);
  for(const v of pairs){
    const lh=268*v.ln/v.cap,rh=268*v.rms/v.cap,s=v.show;
    g.line([v.x-80,base,v.x+106,base],P.axis,2,paper,false,true);
    g.rect([v.x-53,base-lh,52,lh],P.gold,2,(.22+.78*table)*paper,true);
    bar(g,v.x+14,base-rh*s,52,rh*s,P.green,s);
    txt(g,v.label,v.x+7,base+43,28,P.white,paper);
    const pct=100*(v.rms/v.ln-1);
    txt(g,(pct>0?'+':'−')+Math.abs(pct).toFixed(2)+'%',v.x+12,base-Math.max(lh,rh)-50,42,
      v.up?P.green:P.lightCyan,s,'center','number');
  }
  g.rect([1226,778,23,17],P.gold,2,table);txt(g,'LayerNorm',1263,787,24,P.white,table,'left');
  bar(g,1484,778,23,17,P.green,swap);txt(g,'RMSNorm',1521,787,24,P.white,swap,'left');
}

const indices=['Q','K','V','O','1','2'];
export function projections(g:Stage,b:Clock) {
  const left=221,pitch=247,y=310,w=145,h=176;
  const old=F(b,'old'),remove=F(b,'disable',53),drop=F(b,'disable',98);
  const traffic=F(b,'traffic',80);
  term(g,'线性投影','Linear projections',left,145,42);
  bracket(g,left,left+3*pitch+191,225,14,P.cyan,.85);
  bracket(g,left+4*pitch,left+5*pitch+191,225,14,P.green,.85);
  txt(g,'Attention',left+451,199,28,P.lightCyan);
  txt(g,'FFN',left+4.5*pitch+96,199,28,P.green);
  const highlights=['q','k','v','o','ffn','ffn'].map((k,i)=>F(b,k,27,i===5?16:0));
  for(let i=0;i<6;i++){
    const x=left+i*pitch;
    const a=(.70+.30*highlights[i])*(.25+.75*F(b,'network',38,i*19));
    weight(g,indices[i],x+w/2,y-38,a);
    tile(g,x,y,w,h,5,6,P.cyan,a,true);
    const plusX=x+w+10,bx=x+w+29;
    // An affine addend is a vector (one column), not another dense matrix.
    txt(g,'+',plusX,y+h/2,24,P.white,(1-remove)*(.52+.48*old));
    const biasA=(.46+.54*old)*a;
    if(drop<1)tile(g,bx,y-24*drop,21,h,1,6,P.orange,biasA*(1-drop));
    const point=F(b,'drop',39)*(1-F(b,'old',32));
    g.rect([bx-3,y-3,27,h+6],P.gold,2,point,true,true);
    g.rect([bx,y,21,h],P.gold,2,4*remove*(1-remove),true,true);
    txt(g,'b',bx+9,y+h+26,25,P.orange,biasA*(1-remove));
  }
  const formula=1-F(b,'modern',40);
  if(formula>0)txt(g,'y = xW + b',left,628,57,P.white,formula,'left');
  const code=F(b,'modern',40);
  g.text('nn.Linear(d_in, d_out, bias=False)',left,629,39,'sample',
    {font:'mono',align:'left',color:P.green,a:code*remove});
  txt(g,'PaLM · LLaMA',left,704,30,P.lightCyan,code,'left');
  // Count the six separate bias-vector inputs, not the model's total bandwidth.
  const meterX=1260,base=693,unit=56;
  term(g,'偏置读取','Bias reads',meterX,571,28);
  for(let i=0;i<6;i++){
    const x=meterX+i*unit;
    g.rect([x,base-42,unit-7,42],P.orange,1.7,.42,true);
    bar(g,x,base-42,unit-7,42,P.orange,(1-clamp(traffic*6-i))*old);
  }
  txt(g,(6-Math.round(6*traffic))+' vectors',meterX+3*unit,base+48,34,traffic>.995?P.green:P.orange,.28+.72*old);
  term(g,'偏置漂移','Bias drift',left,792,29,F(b,'drift'),'left',P.gold);
  if(F(b,'drift')>0){
    txt(g,'b ≡ 0',left+418,792,29,P.green,F(b,'lean'),'left');
  }
}

// The colored cells are observed normalization choices, not 24 independent
// loss measurements. Families and variants are named so each cell is identifiable.
// CS336 2026, lecture 3, dense-architecture inventory and norm taxonomy.
const models:[string,boolean][][]=[
  [['GPT-2',false],['GPT-3',false],['GPT-J',false],['BLOOM',false]],
  [['PaLM',true],['Chinchilla',true],['LLaMA',true],['LLaMA 2',true]],
  [['Mistral 7B',true],['Llama 3',true],['Gemma 2',true],['OLMo 2',true]],
  [['Qwen 2',true],['Qwen 2.5',true],['DeepSeek 67B',true],['Yi 34B',true]],
  [['Marin 8B',true],['OLMo 3',true],['Qwen 3',true],['Gemma 3',true]],
  [['Command R+',false],['Llama 4',true],['Gemma 4',true],['Ministral 3',true]],
];
export function empiricism(g:Stage,b:Clock) {
  const prove=F(b,'prove',52),evidence=F(b,'evidence',62,27);
  const lhs=1-F(b,'evidence',33);
  term(g,'先验推导','First principles',211,166,36,lhs);
  term(g,'消融实测','T5 ablations',211,166,36,evidence,'left',P.white,evidence);
  g.rect([208,230,590,426],P.axis,2,1,true);
  txt(g,'ΔLoss = 0 ?',503,351,65,P.white,(.76+.24*prove)*lhs);
  const symbols=[['− μ','mean'],['+ β','beta'],['+ b','bias']];
  symbols.forEach(([v,k],i)=>{
    const x=262+i*164;
    g.rect([x,482,141,79],P.gold,2,F(b,k)*lhs,true,true);
    txt(g,v,x+70.5,522,36,P.white,F(b,k)*lhs);
  });
  if(evidence>0){
    // Replace the unproved equality with two real endpoints from each ablation.
    const x1=300,x2=568,yy=(v:number)=>580-(v-1.8)*420;
    const a=evidence, end=F(b,'runs',145);
    txt(g,'Validation loss',260,276,28,P.white,a,'left');
    RUNS.forEach((r,i)=>{
      const c=[P.gold,P.green,P.lightCyan,P.purple][i],alpha=a*(i<2?1:.73);
      g.dot(x1,yy(r.early),5.8,c,alpha,true);
      trace(g,[[x1,yy(r.early)],[x2,yy(r.loss)]],end,c,2.1,alpha,5.8);
      const y=[551,592,511,460][i];
      g.path([[x2+8,yy(r.loss)],[x2+40,y],[x2+53,y]],c,1.4,alpha*end);
      txt(g,['LayerNorm','RMSNorm','Rezero','Fixup'][i],x2+62,y,21,c,alpha*end,'left');
    });
    txt(g,'65,536',x1,630,21,P.white,a);txt(g,'524,288',x2,630,21,P.white,a);
    txt(g,'steps',434,630,21,P.white,a);
  }
  const x0=896,y0=238,cw=193,ch=59,dx=202,dy=74;
  term(g,'模型架构','Model families',x0,166,36);
  models.forEach((row,j)=>row.forEach(([name,rms],i)=>{
    const a=.21+.79*F(b,'evidence',38,(j*4+i)*6);
    block(g,[x0+i*dx,y0+j*dy,cw,ch],name,rms?P.green:P.lightCyan,a,25);
  }));
  const key=(x:number,c:string,name:string)=>{
    bar(g,x,710,25,16,c,.82);txt(g,name,x+39,719,25,P.white,.85,'left');
  };
  key(x0,P.lightCyan,'LayerNorm');key(x0+255,P.green,'RMSNorm');
  term(g,'无益即删','Strip zero-gain ops',x0,807,36,F(b,'strip',39),'left',P.gold);
}
