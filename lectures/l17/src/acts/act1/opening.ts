import {mix} from '../../stage';
import {arrow, caption, curve, ellipse, formula, heading, icon, palette as P, trace} from './geometry';
import type {Medium, Painter, XY} from './geometry';

const media: Medium[] = ['text','image','audio','video'];
const names = ['文本','图像','音频','视频'];
const colors = [P.purple,P.cyan,P.green,P.blue];

export const railway: Painter = (g,b) => {
  const turn=b.fade('switch',1.8), full=b.fade('omni',2.4), scope=b.fade('textScope',1.5);
  heading(g,['收官之课 · Final Lecture 17','文本通才 · Text-to-Text Scope','多模态全景 · Multimodal Overview'],
    b.fade('textScope'),b.fade('panorama'));
  const x0=248, junction=935, y=470;
  // The sixteen sleepers persist while the switch blade changes route.
  g.line([x0,y-9,junction,y-9],P.cyan,3,.88,false,true);
  g.line([x0,y+9,junction,y+9],P.cyan,3,.88,false,true);
  for(let i=0;i<16;i++){
    const x=x0+i*40;
    g.line([x,y-20,x,y+20],P.lightCyan,4,.78,false,true);
    if(i===0||i===15) formula(g,String(i+1),x,y+56,28);
  }
  caption(g,'CS336',455,322,47);
  const opening=b.fade('station',1.2);
  ellipse(g,junction,y,35,35,P.gold,opening,3);
  formula(g,'17',junction,y-78,58,opening,P.gold);
  const old=(t:number)=>curve([junction+32,y],[1090,y-20],[1160,243],[1310,243],t);
  trace(g,old,P.gloss,3,b.fade('plan')*(1-.57*turn),1,true);
  g.line([1310,243,1610,243],P.gloss,3,b.fade('plan')*(1-.57*turn),false,true,true);
  caption(g,'强化学习',1490,197,30,b.fade('plan')*(1-.45*turn));
  media.forEach((kind,i)=>{
    const ey=390+i*112;
    const rail=(t:number)=>curve([junction+45,y+9],[1105,y+12],[1235,ey],[1498,ey],t);
    trace(g,rail,colors[i],3,full*.9,full);
    icon(g,kind,1556,ey,32,colors[i],full);
    caption(g,names[i],1660,ey,27,full);
    const light=b.fade('frontier',2.5+i*.3);
    g.dot(...rail(light),6,P.white,full*Math.sin(light*Math.PI),true);
  });
  const angle=mix(-.43,.27,turn);
  g.line([junction,y,junction+97*Math.cos(angle),y+97*Math.sin(angle)],P.gold,7,opening,false,true);
  g.dot(junction,y,9,P.gold,opening,true);
  // Examples attach to the same text rail, in the order spoken.
  const samples=['languages','{ code }','poetry','DNA'];
  const keys=['languages','code','verse','dna'];
  g.path([[330,554],[330,610],[778,610]],P.cyan,2,scope*.65,true);
  samples.forEach((v,i)=>{
    const x=330+i*147, a=b.fade(keys[i]);
    g.line([x,610,x,643],P.cyan,2,a);
    formula(g,v,x,684,30,a);
  });
};

export const omniHub: Painter = (g,b) => {
  const star=b.fade('star',1.15), inFlow=b.fade('inputs',2),outFlow=b.fade('outputs',2);
  const examples=b.fade('photo'), ask=b.fade('answer'), draw=b.fade('draw'), sound=b.fade('sound');
  const focus=b.fade('focus',1.8);
  heading(g,['全模态愿景 · Omni-Model North Star','任意输入输出 · Any-to-Any Modalities','本讲重心 · Focus on Vision Input'],
    b.fade('inputs'),focus);
  const cx=960,cy=495;
  media.forEach((kind,i)=>{
    const y=248+161*i, color=colors[i];
    const inExample=(i===1||i===3)?examples*(1-sound):i===2?sound:0;
    const outExample=i===0?ask*(1-draw):i===1?draw:0;
    const active=i===1||i===3;
    const li=mix(1,active?1:.33,focus),ri=mix(1,.32,focus);
    const left=(t:number)=>curve([502,y],[678,y],[738,cy],[864,cy],t);
    const right=(t:number)=>curve([1056,cy],[1182,cy],[1242,y],[1418,y],t);
    trace(g,left,color,2.5,.36*li);
    trace(g,right,color,2.5,.36*ri);
    trace(g,left,color,4,(.56*inFlow+.38*inExample)*li,inFlow);
    trace(g,right,color,4,(.56*outFlow+.38*outExample)*ri,outFlow);
    const stimulus=i===2?b.fade('sound',1.25):i===3?b.fade('video',1.1):b.fade('photo',1.1);
    g.dot(...left(stimulus),7,P.white,Math.sin(Math.PI*stimulus)*inExample,true);
    const response=i===0?b.fade('answer',.95):b.fade('picture',.95);
    g.dot(...right(response),7,P.gold,Math.sin(Math.PI*response)*outExample,true);
    icon(g,kind,436,y,39,color,li);
    icon(g,kind,1484,y,39,color,ri);
    caption(g,names[i],305,y,32,li);
    caption(g,names[i],1615,y,32,ri);
  });
  const points:XY[]=Array.from({length:9},(_,i)=>{
    const a=-Math.PI/2+i*Math.PI/4, r=i%2===0?83:23;
    return [cx+r*Math.cos(a),cy+r*Math.sin(a)];
  });
  g.path(points,P.gold,4,.4+.6*star,true);
  g.dot(cx,cy,10,P.gold,.45+.55*star,true);
  formula(g,'Omni-Model',cx,cy+145,40,star);
  caption(g,'输入',435,170,28,inFlow);
  caption(g,'输出',1485,170,28,outFlow);
};

export const pixelMicroscope: Painter = (g,b) => {
  const seq=b.fade('sequence'), ids=b.fade('ids'), vector=b.fade('vectors');
  const meaning=b.fade('subword',1.2), extract=b.fade('pixel',1.3), empty=b.fade('isolated');
  heading(g,['引擎不变 · Transformers Scale Best','连续词元 · Discrete & Continuous','孤立像素 · Single Pixel Lacks Meaning'],
    b.fade('sequence'),b.fade('pixel'));
  const branch=(x:number,y:number,label:string,t:number)=>{
    g.glass([x-107,y-43,214,86],P.purple,.65+.35*seq);
    formula(g,label,x,y,42);
    g.line([x,y+44,x,y+89],P.purple,2,t);
  };
  branch(399,274,'trans',ids); branch(655,274,'form',vector);
  formula(g,'ID',399,405,36,ids);
  // On the continuous side the signed components grow from a shared zero.
  g.line([577,406,735,406],P.gloss,1.5,vector);
  [22,-20,31,13,-16,25].forEach((h,i)=>{
    const dy=h*vector;
    g.data([583+25*i,406-Math.max(dy,0),16,Math.abs(dy)],P.purple,.88*vector);
  });
  arrow(g,[806,274],[1066,274],P.purple,b.fade('engine'));
  g.glass([1090,225,450,98],P.purple,.84);
  formula(g,'Transformer',1315,274,45);
  const cy=621, left=258, top=512, cell=31;
  // A ridge and a sun are visible at image scale; their local sample is only a color.
  for(let r=0;r<7;r++) for(let c=0;c<12;c++){
    const ridge=4.7-2.8*Math.exp(-((c-4)**2)/5)-1.8*Math.exp(-((c-9)**2)/4);
    const ink=c===9&&r===1?P.gold:r>=ridge?P.blue:P.cyan;
    g.data([left+c*cell,top+r*cell,cell-1,cell-1],ink,r>=ridge?.81:.27);
  }
  const sx=left+9.5*cell,sy=top+1.5*cell;
  g.rect([sx-20,sy-20,40,40],P.white,3,extract,true);
  const ex=mix(sx,875,extract),ey=mix(sy,cy,extract),width=mix(cell,72,extract);
  g.line([sx+23,sy,ex-width/2-20,ey],P.gloss,2,extract);
  g.data([ex-width/2,ey-width/2,width,width],P.gold,.91*extract);
  formula(g,'(R, G, B)',875,722,34,extract);
  const center:XY=[1400,611];
  [48,88,140].forEach(r=>ellipse(g,...center,r,r,P.gloss,.4,1.5));
  for(let j=0;j<6;j++){
    const a=j*Math.PI/3;
    g.line([center[0],center[1],center[0]+140*Math.cos(a),center[1]+140*Math.sin(a)],P.axis,1.5,.7);
  }
  const radar:XY[]=Array.from({length:7},(_,i)=>{
    const r=[91,119,66,103,84,108][i%6], a=i*Math.PI/3;
    return [center[0]+r*Math.cos(a),center[1]+r*Math.sin(a)];
  });
  g.path(radar,P.purple,4,meaning*(1-empty),true);
  g.dot(...center,6,P.gold,empty,true);
  caption(g,'语义',1400,803,30);
};
