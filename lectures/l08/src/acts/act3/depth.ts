import {type Painter,type Point,Stage,at,bracket,clamp,during,ease,exchange,mix,P,pulse,term,txt} from './ink';

const layerY=(rank:number)=>612-134*rank;
const pipeX=(rank:number)=>265+347*rank;
const layerRange=(r:number)=>'L'+(8*r+1)+'–'+(8*r+8);
const eight=Array.from({length:8},(_,i)=>i);

export const depth:Painter=(g,b)=>{
  // The opening is inside the signed take. Its 32 rules become the 32 resident layers.
  const chapter=1-ease((b.frame-208)/32);
  const shards=at(b,'shards',38)*(1-at(b,'model',75));
  const cut=ease((b.frame-b.row.cues.model-36)/(b.row.cues.resident-b.row.cues.model-36));
  const forward=during(b,'focus','pipeline'),back=during(b,'pipeline','stages');
  const width=279,height=106;
  const xy=(r:number):Point=>[mix(1218,pipeX(r),cut),mix(617-109*r,layerY(r),cut)];
  term(g,'第三幕','Act III',306,279,30,chapter,'left',P.gold);
  g.text('流水线并行',301,386,83,'anchor',{align:'left',a:chapter,rise:b.intro(.52)});
  txt(g,'Pipeline parallelism',306,481,47,P.lightCyan,chapter,'left');
  const after=1-chapter;
  const [oldTitle,newTitle]=exchange(cut);
  term(g,'跨卡传输','Across the wire',259,119,39,after*oldTitle);
  term(g,'权重驻留','Stationary weights',259,119,39,newTitle);
  txt(g,'32 layers  /  4 GPUs',1655,119,33,P.lightCyan,cut,'right');

  // Only the FSDP comparison moves weight shards. In PP the travelling glyph is a boundary tensor.
  const compare=after*(1-at(b,'model',56));
  txt(g,'FSDP',302,330,55,P.white,compare,'left');
  txt(g,'W  /  ∇W',303,430,40,P.gold,compare,'left');
  for(let j=0;j<3;j++){
    const y=492+58*j;
    g.line([305,y,1167,y],P.axis,1.5,compare,true);
    const t=clamp((during(b,'shards','gathered')*1.5-.19*j));
    const u=clamp((during(b,'gathered','model')*1.5-.19*j));
    const x=mix(337,1084,t)-747*u;
    for(let k=0;k<4;k++)g.data([x+18*k,y-13,14,26],P.gold,compare*(.35+.65*shards));
  }
  // Three routed borders; the moving pulses stay outside the layer ink and labels.
  for(let r=0;r<3;r++){
    const [x,y]=xy(r),[X,Y]=xy(r+1),mid=(x+width+X)/2;
    const wire:Point[]=[[x+width,y+53],[mid,y+53],[mid,Y+53],[X,Y+53]];
    g.path(wire,P.lightCyan,2,.55*cut,true);
    pulse(g,wire,3*forward-r,P.green,cut,10);
    pulse(g,[...wire].reverse(),3*back-(2-r),P.orange,cut,10);
  }
  g.glass([1218,290,width,433],P.cyan,1-cut);
  for(let r=0;r<4;r++){
    const [x,y]=xy(r);
    g.glass([x,y,width,height],P.cyan,cut);
    const lit=ease((forward*3+.6-r)/.6)*(1-ease((back*3+r-2.5)/.6));
    for(const k of eight){
      g.data([x+17,y+11+(7-k)*11,mix(width-34,123,cut),5.4],P.lightCyan,.64+.36*lit);
    }
    const a=at(b,'model',35,100+5*r);
    txt(g,'Pipe '+r,x+160,y+34,29,P.white,a,'left');
    txt(g,layerRange(r),x+160,y+75,22,P.lightCyan,a,'left');
    if(r>0){
      const slice=at(b,'model',43,(3-r)*8),on=slice*(1-cut);
      g.line([1202,y+height+1,1202+(width+32)*slice,y+height+1],P.gold,3,on);
    }
  }
  term(g,'前传激活','Activations',269,811,29,at(b,'focus',24),'left',P.green);
  txt(g,'hₗ',714,811,38,P.green,at(b,'focus',24));
  term(g,'反传偏导','Partials',1010,811,29,at(b,'pipeline',36),'left',P.orange);
  txt(g,'∇hₗ',1396,811,38,P.orange,at(b,'pipeline',36));
};

function matrix(g:Stage,x:number,y:number,w:number,h:number,c:string,a:number) {
  g.glass([x,y,w,h],c,a);
  for(let j=1;j<8;j++)g.line([x+j*w/8,y+2,x+j*w/8,y+h-2],c,1,a*.8);
  for(let j=1;j<3;j++)g.line([x+2,y+j*h/3,x+w-2,y+j*h/3],c,1,a*.8);
}

export const p2p:Painter=(g,b)=>{
  const active=at(b,'focus',70),packet=during(b,'send','H'),rack=at(b,'slow',60);
  const upper=mix(.86,.20,active);
  term(g,'跨节点','Inter-node traffic',254,119,41);
  txt(g,'Node 0',365,249,30);txt(g,'Node 1',1140,249,30);
  // Two payload geometries on one pair of interfaces. The collective fans out; PP has one peer.
  for(const [j,y] of [366,611].entries()){
    const a=j?.64+.36*active:upper,c=j?P.lightCyan:P.gold;
    for(const x of [254,1029]) {
      g.glass([x,y-65,222,130],c,a);matrix(g,x+37,y-(j?12:37),148,j?24:74,c,a);
    }
    const yy=y+(j?0:-22);
    g.line([496,yy,1007,yy],c,j?3:2,a,true,true);
    if(!j){
      for(const d of [-1,1]){
        g.path([[667,yy],[717,yy],[766,yy+d*48],[877,yy+d*48]],c,1.6,a);
        g.dot(884,yy+d*48,4,c,a);
      }
    }
    const t=j?packet:clamp(b.frame/b.row.cues.weight);
    const x=mix(516,924,t);
    matrix(g,x,yy-(j?8:22),66,j?16:44,c,a);
  }
  txt(g,'FSDP  ·  H × 4H',751,259,32,P.gold,.65+.35*(1-active));
  term(g,'点对点','Point-to-point',751,505,31,.8+.2*active,'center',P.lightCyan);
  const shape=at(b,'send',30);
  for(const [i,part] of ['b','×','S','×','H'].entries()){
    const key=['b','b','S','S','H'][i];
    txt(g,part,751+(i-2)*47,699,44,i%2?P.white:P.lightCyan,shape*(i%2?.8:.33+.67*at(b,key,16)));
  }
  // A pair of local fabrics; their one inter-rack hop lights independently of their inner links.
  const rackX=1391,rackW=267;
  for(const [i,y] of [305,619].entries()){
    g.rect([rackX,y,rackW,91],P.lightCyan,2,.64,false);
    for(let k=0;k<4;k++)g.data([rackX+20+61*k,y+17,45,21],P.cyan,.5+.27*rack);
    g.line([rackX+43,y+57,rackX+226,y+57],P.cyan,1.6,.9);
    for(let k=0;k<4;k++)g.line([rackX+42+61*k,y+40,rackX+42+61*k,y+57],P.cyan,1.5,.9);
    txt(g,'Rack '+i,rackX+rackW/2,i?753:252,26);
  }
  const mid=rackX+rackW/2;
  g.line([mid,411,mid,600],P.gold,3,.35+.65*rack,true,true);
  pulse(g,[[mid,411],[mid,600]],during(b,'slow','speechEnd'),P.gold,1,9);
  txt(g,'PP',mid+38,508,37,P.gold,rack,'left');
  term(g,'跨柜链路','Cross-rack link',1518,811,26,.32+.68*rack,'center',P.gold);
};

export const widthHandoff:Painter=(g,b)=>{
  const rotate=during(b,'rotate','blade'),slice=during(b,'blade','four'),end=at(b,'four',54);
  g.camera(mix(1.055,1,ease(b.frame/b.row.cues.depth)),0,0,[960,447]);
  const center=961,x=425,w=center-x,top=249,step=13;
  const y=(row:number)=>top+row*step+(row>=8?15:0)+(row>=16?15:0)+(row>=24?15:0);
  const bottom=y(31)+8,bladeY=mix(top-15,bottom+14,slice);
  const title=1-at(b,'rotate',32);
  term(g,'沿深度切分','Pipeline parallelism',256,111,38,title);
  term(g,'沿宽度切分','Tensor parallelism',256,111,38,at(b,'blade',48));
  const [layers,act]=exchange(end);
  txt(g,'32 layers',1662,112,33,P.lightCyan,layers,'right');
  txt(g,'Act IV  /  Megatron',1662,112,33,P.gold,act,'right');
  for(let r=0;r<4;r++){
    const Y=y(8*r)-9;
    g.rect([x-14,Y,2*w+28,7*step+26],P.cyan,1.8,mix(.95,.2,rotate),true);
    txt(g,layerRange(3-r),x-83,Y+58,26,P.lightCyan,mix(1,.44,rotate),'right');
  }
  // Revisit the old boundary first: an activation may cross the wire, but its layer stays full width.
  const recall=at(b,'depth',34)*(1-at(b,'wide',36)),port=2*center-x+17,wireX=port+74;
  const wire:Point[]=[];
  for(let r=3;r>=0;r--){
    const yy=y(8*r)+49;
    g.line([port,yy,wireX,yy],P.green,2,recall);
    g.dot(wireX,yy,4,P.green,recall);
    wire.push([wireX,yy]);
  }
  g.path(wire,P.green,2,recall,true);
  pulse(g,wire,during(b,'depth','batch'),P.green,recall,9);
  txt(g,'hₗ',wireX+30,y(16)+49,30,P.green,recall,'left');
  const budget=at(b,'batch',24)*(1-at(b,'wide',22));
  txt(g,'M',x-32,778,30,P.lightCyan,budget,'right');
  for(let i=0;i<8;i++)g.data([x+31*i,768,24,20],P.cyan,budget);
  for(let i=0;i<32;i++){
    const Y=y(i),opened=ease((bladeY-Y)/30)*ease(slice/.1);
    const s=42*opened,l=x-s,R=center+s;
    const value=.53+.36*((7-i%8)/7);
    g.data([x,Y,2*w,7.5],P.cyan,value*(1-opened));
    g.data([l,Y,w,7.5],P.cyan,value*opened);
    g.data([R,Y,w,7.5],P.gold,value*opened);
    // Subdivisions reveal the column axis within every layer, not additional model layers.
    for(let k=1;k<4;k++){
      g.line([l+k*w/4,Y,l+k*w/4,Y+7.5],P.bg,2,.84);
      g.line([R+k*w/4,Y,R+k*w/4,Y+7.5],P.bg,2,.84);
    }
    g.line([center,Y,center,Y+7.5],P.bg,2,.84*(1-opened));
  }
  const a=at(b,'wide',32)*(1-ease((slice-.9)/.1)*.8);
  const angle=rotate*Math.PI/2,cy=top-58;
  g.line([center-50*Math.cos(angle),cy-50*Math.sin(angle),center+50*Math.cos(angle),cy+50*Math.sin(angle)],P.gold,3.4,a);
  g.line([center,cy+50,center,bladeY],P.gold,3.8,at(b,'blade',28)*(1-end*.75));
  g.dot(center,bladeY,8,P.gold,ease(slice/.06)*(1-ease((slice-.91)/.09)));
  const current=at(b,'wide',30)*(1-at(b,'rotate',36));
  bracket(g,x,center+w,765,P.lightCyan,current,-9);
  txt(g,'W',center,814,39,P.white,current);
  for(const [j,[l,r]] of [[x-42,center-42],[center+42,center+w+42]].entries()){
    bracket(g,l,r,765,j?P.gold:P.cyan,end,-9);
    txt(g,j?'W₂':'W₁',(l+r)/2,812,39,j?P.gold:P.cyan,end);
  }
};
