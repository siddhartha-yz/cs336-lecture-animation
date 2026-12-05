import {P, type Scene, type XY, on, arc, curve, cycle, ease, heading, ink, mix, span, stroke} from './kit';

export const powerWall: Scene = (g,b) => {
  const chapter = (1-ease((b.frame-212)/28))*b.intro();
  ink(g,'ACT 7',960,340,36,chapter*on(b,'act'),P.gold);
  ink(g,'The power wall',960,468,82,chapter);
  ink(g,'功耗墙与持久巨核',960,584,38,chapter,P.gloss);
  const intro=ease((b.frame-240)/34);
  heading(g,'The shared clock','持续预填充 · 全芯片共享频率',intro);
  const scope=on(b,'tuning');
  ink(g,'Operating clock  f',220,266,27,scope,P.gloss,'left');
  g.path([[218,309],[218,694],[1060,694]],P.axis,3,scope,true);
  ink(g,'Layer 1',219,746,25,scope,P.gloss,'left');
  ink(g,'Layer 68',1060,746,25,scope,P.gloss,'right');
  g.line([225,370,1058,370],P.axis,2,on(b,'prefill'),false,false,true);
  ink(g,'Boost clock',1048,320,25,on(b,'prefill'),P.gloss,'right');
  // Each stripe samples the same chip at a different point in the layer.
  for (const [i,col] of [P.coral,P.cyan,P.green].entries()) {
    const t=i===0?on(b,'qkv',120):i===1?on(b,'drift',125):on(b,'msa',78);
    const path=curve(u=>[228+814*u,i===0?609+6*(1-Math.exp(-8*u)):
      370+((i===1?163:214)*(1-Math.exp(-2.7*u)))+7*i*u]);
    stroke(g,path,t,col,5);
  }
  const controls=on(b,'loops');
  ink(g,'Prefill microbenchmarks',1412,235,25,on(b,'micro')*(1-controls),P.gloss);
  const shared=on(b,'shared');
  for (const [i,x] of [1295,1529].entries()) {
    const c=i===0?P.coral:P.cyan, a=on(b,i===0?'fast':'slow');
    const centerY=397, radius=120;
    g.path(arc(x,centerY,radius,0,2*Math.PI),P.axis,2,controls,true);
    const phase=cycle(b.frame,i===0?115:340)*Math.PI*2;
    g.path(arc(x,centerY,radius,phase,phase+1.13),c,5,a,true);
    ink(g,i===0?'Fast':'Slow',x,centerY,35,a,c);
    const sample=on(b,i===0?'spikes':'windows');
    const waveform=curve(t=>[x-53+106*t,centerY+70-(i===0?34*Math.exp(-((t-.55)**2)/.006):23*ease(t))]);
    stroke(g,waveform,sample,c,2);
    ink(g,i===0?'瞬时保护':'多窗累积',x,566,26,a,P.white);
    g.path([[x,607],[x,631],[1412,631],[1412,655]],c,2,shared,true);
  }
  g.glass([1175,666,474,74],P.blue,.78*shared);
  ink(g,'Shared frequency state',1412,703,30,shared);
  g.dot(228,609,6,P.coral,on(b,'layer'),true);
  ink(g,'QKV / O',312,823,29,on(b,'qkv'),P.coral);
  ink(g,'MSA2',563,823,29,on(b,'msa'),P.cyan);
  ink(g,'MoE grouped GEMM',872,823,29,on(b,'msa'),P.green);
  // The monitor is calibrated before the individual operators are identified.
  const sample=on(b,'wall')*(1-on(b,'qkv'));
  const sweep=span(b,'wall','qkv');
  g.line([mix(222,1050,sweep),390,mix(222,1050,sweep),677],P.blue,2,sample*.8);
  ink(g,'Latency is coupled across layers',625,815,27,sample*on(b,'isolated'),P.gloss);
};

export const ablation: Scene = (g,b) => {
  heading(g,'The cost passed downstream','跨算子功耗外部性 · 等时消融',b.intro());
  const matched=on(b,'matched'), faster=on(b,'gain',90);
  const x=293,w=385, gap=14, baseDown=897;
  for (const [i,y] of [309,611].entries()) {
    const a=i?matched:on(b,'baseline');
    const duration=i?mix(baseDown,baseDown/1.10,faster):baseDown;
    ink(g,i?'Duration-matched placeholder':'Baseline',x,y-53,32,a,P.white,'left');
    const start=x+w+gap, half=(duration-gap)/2;
    g.rect([x,y,w,82],P.axis,2,on(b,'coupling'),true);
    g.glass([x,y,w,82],i?P.blue:P.coral,on(b,i?'placeholder':'projection'));
    ink(g,i?'Low-power placeholder':'QKV / O projections',x+w/2,y+41,29,on(b,i?'placeholder':'projection'));
    for(const [j,c] of [P.cyan,P.green].entries()) {
      const left=start+j*(half+gap);
      const visible=i?on(b,j?'moe':'msa'):a;
      g.glass([left,y,half,82],c,visible);
      ink(g,j?'MoE':'MSA2',left+half/2,y+41,33,visible);
    }
    g.line([x,y+113,start+duration,y+113],P.axis,2,a,false,true);
    g.line([start+duration,y+94,start+duration,y+124],i?P.green:P.axis,3,a,false,true);
  }
  // A pulse makes the causal direction visible on the comparison tracks.
  const t=span(b,'upstream','successors');
  g.dot(mix(x+w,x+w+baseDown/1.10,t),720,6,P.gold,4*t*(1-t));
  ink(g,'Below power limit',969,478,26,on(b,'threshold'),P.green);
  ink(g,'Unchanged downstream',1407,478,26,on(b,'unchanged'),P.gloss);
  // These two endpoints are the same in both arms of the experiment.
  for(const edge of [x,x+w]) g.line([edge,465,edge,503],P.lightCyan,2,matched,false,false,true);
  ink(g,'同样时长',x+w/2,481,25,matched,P.lightCyan);
  const result=on(b,'gain');
  ink(g,'~10% faster',1310,766,48,result,P.green);
  ink(g,'下游算子原样运行',1310,828,26,on(b,'clock'),P.gloss);
  ink(g,'Cross-operator power externality',293,787,32,on(b,'externality'),P.gold,'left');
  ink(g,'收益超过跳过投影',293,787,29,on(b,'skip')*(1-on(b,'externality')),P.gloss,'left');
};

export const fork: Scene = (g,b) => {
  heading(g,'Which path minimizes latency?','主动限核，还是顺应硬件降频？',b.intro());
  const wall=on(b,'wall');
  g.glass([205,405,325,120],P.blue,wall);
  ink(g,'Power wall',367,465,38,wall);
  const junction: XY=[666,465];
  g.dot(...junction,7,P.gold,on(b,'reflex'),true);
  g.line([530,465,...junction],P.axis,3,wall,false,true);
  for(const [i,y] of [313,625].entries()){
    const color=i?P.green:P.coral, a=on(b,i?'accept':'cap');
    const path: XY[]=[junction,[813,y],[1280,y]];
    stroke(g,path,a,color,4);
    ink(g,i?'Accept throttling':'Hard resource cap',1042,y-53,32,a,color);
    ink(g,i?'降低单次运算能耗':'限制活跃单元 · 串行化',1042,y+58,25,on(b,i?'energy':'serial'),P.gloss);
    // Both dials remain unresolved. There is no clock hand during narration.
    const dial=arc(1520,y+25,105,Math.PI*1.08,Math.PI*1.92);
    stroke(g,dial,a,color,4);
    for(let j=0;j<7;j++){
      const angle=Math.PI*(1.08+.84*j/6);
      g.line([1520+93*Math.cos(angle),y+25+93*Math.sin(angle),
        1520+103*Math.cos(angle),y+25+103*Math.sin(angle)],color,2,a);
    }
    ink(g,'?',1520,y+18,52,on(b,'which'),P.gold);
    ink(g,'End-to-end',1520,y+79,25,a,P.gloss);
    g.line([1441,y+116,1599,y+116],P.gold,2,on(b,'wins'),false,true);
    if(i===0){
      // Opposing valve blades narrow the active channel.
      const valve=on(b,'boost');
      for(const sign of [-1,1]){
        g.path([[850,y+sign*33],[864,y+sign*8],[878,y+sign*33],[850,y+sign*33]],color,2,valve,true);
      }
    }
  }
  ink(g,'Shared clock',367,577,27,on(b,'clock'),P.lightCyan);
  ink(g,'~10% downstream',367,636,28,on(b,'loss'),P.white);
};

export const energy: Scene = (g,b) => {
  heading(g,'Energy per operation','自动降频与能效调优',b.intro());
  const a=on(b,'dynamic'), energy=on(b,'energy');
  const xy=(u:number,v:number): XY=>[220+540*u,690-342*v];
  g.path([[220,264],[220,690],[800,690]],P.axis,3,on(b,'physics'),true);
  stroke(g,curve(u=>xy(u,u**2.6)),a,P.coral);
  stroke(g,curve(u=>xy(u,u**1.6)),energy,P.green);
  ink(g,'P_dyn ∝ f^κ',367,255,33,a,P.coral);
  ink(g,'κ > 2',638,255,31,on(b,'exponent'),P.gloss);
  ink(g,'E_op ∝ f^(κ − 1)',465,755,34,energy,P.green);
  ink(g,'f_clk',815,742,25,a,P.gloss);
  const u=mix(.94,.54,on(b,'accept',105));
  g.dot(...xy(u,u**1.6),8,P.white,on(b,'accept'),true);
  ink(g,'E_op ∝ P_dyn / f_clk',461,822,27,energy,P.gloss);
  const x=920;
  ink(g,'Hard cap / serialization',x,281,32,on(b,'cap'),P.coral,'left');
  g.line([x,335,1700,335],P.coral,2,on(b,'cap'),false,true);
  ink(g,'+60% to +150% latency',x,397,42,on(b,'regression'),P.white,'left');
  g.line([x,439,1602,439],P.coral,2,on(b,'strict'),false,true);
  const items=[['Tile order','tile'],['Layout','layout'],['Reuse','reuse']];
  for(const [i,[t,c]] of items.entries()){
    const l=x+i*263,alpha=on(b,c);
    g.glass([l,522,235,84],P.green,alpha);
    ink(g,t,l+117.5,564,29,alpha);
  }
  ink(g,'O projection · less off-chip traffic',x,481,28,on(b,'traffic'),P.green,'left');
  ink(g,'~6% less prefill latency',x,675,41,on(b,'latency'),P.green,'left');
  ink(g,'过半收益来自下游提频',x,746,27,on(b,'half'),P.gloss,'left');
  ink(g,'通信关键路径 · 收紧计算流',x,815,25,on(b,'validate'),P.gloss,'left');
  ink(g,'ABBA',1545,815,30,on(b,'abba'),P.gold);
  stroke(g,[[856,608],[856,632],[890,632]],on(b,'boost'),P.green,3);
};
