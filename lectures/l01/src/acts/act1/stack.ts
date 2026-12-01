import {Clock, Stage, P, clamp, code, ease, glass, grid, head, label, leaving, mix, phase, span, trace, type Point} from './marks';

const tier = [
  {x:435,y:580,ink:P.cyan,year:'2016',name:'从零训练',en:'Training loop'},
  {x:535,y:382,ink:P.green,year:'2018',name:'预训练微调',en:'Fine-tuning'},
  {x:635,y:184,ink:P.gold,year:'2026',name:'提示接口',en:'Prompt API'},
];
const w=1045,h=144;
type StackState = {lights:number[]; ladder:number; loop:number; tuned:number; codeProgress:number; distance:number};
const topState:StackState={lights:[.16,.16,1],ladder:1,loop:1,tuned:1,codeProgress:1,distance:1};
const py=['def forward(self, ids):','    x = self.embed(ids)','    return self.head(self.blocks(x))'];
function stack(g:Stage,s:StackState,a=1,mode:'code'|'prompt'='code',failure=0, reply=0, topText=1, lidAlpha=a*s.lights[2]) {
  const yShift=8*(1-s.distance);
  tier.forEach(({x,y:base,ink,year,name,en},i)=>{
    const y=base+yShift, k=a*s.lights[i];
    glass(g,[x,y,w,h],ink,i===2?lidAlpha:k);
    label(g,year,x-35,y+56,57,ink,k,'right','number');
    g.line([x+330,y+24,x+330,y+h-24],ink,1.5,k);
    const generated=i===2&&s.codeProgress>.02&&mode==='code';
    label(g,generated?'零样本生成':i===2&&mode==='prompt'?'提示接口':name,x+28,y+49,37,P.white,i===2?k*topText:k);
    label(g,generated?'Zero-shot agent':en,x+29,y+98,28,P.white,i===2?k*topText:k);
    const cx=x+367;
    if(i===0){
      code(g,'loss = model(x, y)',cx,y+42,26,k);
      code(g,'loss.backward()',cx,y+99,26,k);
      for(let j=0;j<5;j++){
        const xx=x+745+j*45;
        g.data([xx,y+72,31,14+8*j],ink,k*.84);
        if(s.loop>0)g.dot(xx+15,y+53,3.5,ink,k*(.2+.8*clamp(1-Math.abs(s.loop*5-j))));
      }
    } else if(i===1){
      code(g,'BertModel.from_pretrained(…)',cx,y+48,25,k);
      code(g,'optimizer.step()',cx,y+97,25,k);
      grid(g,x+885,y+43,5,3,110,62,ink,k*(.26+.60*s.tuned));
    } else if(mode==='prompt'){
      code(g,'Count lowercase l in .DefaultCellStyle',cx,y+44,24,k*topText);
      if(failure>0) {
        code(g,'GPT-4: 3',cx,y+101,26,k*topText*failure,P.coral);
        code(g,'actual: 4',cx+230,y+101,26,k*topText*reply,P.white);
      }
    } else if(s.codeProgress<=.02) {
      code(g,'client.responses.create(…)',cx,y+72,27,k*topText);
    } else {
      const n=Math.ceil(s.codeProgress*py.join('').length);
      let seen=0;
      py.forEach((line,j)=>{code(g,line.slice(0,Math.max(0,n-seen)),cx,y+32+39*j,23,k*topText);seen+=line.length;});
    }
  });
  const stair:Point[]=[[243,702+yShift],[243,571+yShift],[343,571+yShift],[343,373+yShift],[443,373+yShift],[443,155+yShift],[593,155+yShift]];
  trace(g,stair,Math.max(.06,s.ladder),P.lightCyan,2,a*.63,4);
}
export function ladder(g:Stage,b:Clock){
  const t=phase(b,'tune',38), top=phase(b,'agentYear',38);
  const a=.35+.65*b.intro(.45);
  const st:StackState={lights:[mix(1,.16,t), .16+.84*t*(1-top), .16+.84*top],
    ladder:.24+.25*span(b,'ladder','train')+.27*t+.24*top, loop:span(b,'loop','tune'),tuned:span(b,'checkpoint','agentYear'),
    codeProgress:span(b,'agent','distance'),distance:phase(b,'distance',44)};
  head(g,'抽象阶梯 · Abstraction ladder',a);
  stack(g,st,a);
}

function innerStack(g:Stage,b:Clock,a:number){
  const layers=[
    {zh:'核函数',en:'Kernel',datum:'tl.load(ptr + offsets)',c:P.green},
    {zh:'梯度',en:'Gradient',datum:'loss.backward()',c:P.cyan},
    {zh:'注意力',en:'Attention',datum:'softmax(QKᵀ / √d)',c:P.green},
    {zh:'词元',en:'Tokens',datum:'st  |  raw  |  berry',c:P.cyan},
  ];
  const fan=phase(b,'stack',82);
  layers.forEach(({zh,en,datum,c},i)=>{
    const z=ease((a*1.8-i*.22)/.85),x=295+26*i,y=645-123*i;
    glass(g,[x,y,735,89],c,a*(.18+.82*z));
    label(g,zh+' · '+en,x+23,y+44,31,P.white,a*(.28+.72*z));
    code(g,datum,x+336,y+44,24,a*(.32+.68*z));
    const px=x+735,py=y+44,ex=1482,ey=645-i*125;
    trace(g,[[px,py],[1153,py],[1226,470],[ex,ey]],fan,c,2.6,a*.85,4);
    label(g,['Tiling','Optimizer','Heads','Vocabulary'][i],ex+15,ey,27,c,a*fan);
  });
  label(g,'设计空间 · Design space',1245,192,34,P.gold,a*fan);
}
export function leaks(g:Stage,b:Clock){
  const change=phase(b,'prompt',26),broken=phase(b,'leak',32),fail=phase(b,'fails',18);
  const tearFrame=b.frame-b.row.cues.tear;
  // Clear the lettering ahead of the word "tear"; the intact lid stays in place.
  const before=leaving(b,'tear',18),splitFrames=36;
  const after=ease((tearFrame-splitFrames)/40);
  if(before>0){
    const incoming=b.frame>=b.row.cues.prompt;
    stack(g,topState,before,incoming?'prompt':'code',fail,phase(b,'closed',18),incoming?change:leaving(b,'prompt'),1);
    const crack:Point[]=[[1480,184],[1462,175],[1444,204],[1416,177],[1395,201],[1377,184]];
    trace(g,crack,broken,P.coral,4,before,4);
    const channel:Point[]=[[1680,255],[1710,255],[1710,453],[1598,453],[1598,645],[1496,645]];
    trace(g,channel,span(b,'leak','wall'),P.coral,3,before,5);
    const pulse=span(b,'contrast','leak');
    if(pulse>0&&pulse<1)g.dot(mix(1760,1480,pulse),164+20*pulse,8,P.gold,before);
  }
  const narrow=phase(b,'oracle',35)*before;
  if(narrow>0){
    const squeeze=phase(b,'space',48);
    label(g,'设计空间 · Design space',435,798,28,P.gold,narrow);
    g.line([811,798,mix(1515,989,squeeze),798],P.gold,3,narrow,false,true);
    g.dot(mix(1515,989,squeeze),798,5,P.gold,narrow);
    label(g,'Prompt phrasing',mix(1535,1010,squeeze),798,24,P.white,narrow);
  }
  if(tearFrame>=0&&tearFrame<splitFrames){
    const {x,y,ink}=tier[2],half=w/2,split=ease(tearFrame/splitFrames);
    const lid=1-ease((tearFrame-18)/(splitFrames-18));
    for(const side of [-1,1])glass(g,[x+(side<0?0:half)+side*145*split,y-38*split,half,h],ink,lid);
  }
  if(after>0)innerStack(g,b,after);
  head(g,change<.5?'抽象阶梯 · Abstraction ladder':'有漏抽象 · Leaky abstractions',b.exit(.32));
}
