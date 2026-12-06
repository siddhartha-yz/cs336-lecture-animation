import {P, at, ease, focus, mix, node, ring, samples, swap, swish, term, text, tween,
  type Draw, type Stage} from './ink';

const tokens=['dog','bites','man'];
const colors=[P.cyan,P.gold,P.purple];
const vectors=[[-.8,.45,1.05],[.36,1.10,-.65],[1.00,-.80,.38]];
const columns=[1006,1306,1606];

// Three concrete vector fingerprints. The same pointwise operation is used
// in both rows; permuting words permutes outputs, not their coordinates.
function token(g:Stage,id:number,x:number,y:number,a:number,through:number) {
  const ink=colors[id],w=186,h=94;
  g.glass([x-w/2,y-h/2,w,h],ink,a);
  text(g,tokens[id],x,y-16,30,P.white,a,'center','sample','mono');
  vectors[id].forEach((z,i)=>{
    // W1=V=W2=I on these three channels.
    const val=mix(z,swish(z)*z,through),zero=x-49+i*48;
    g.line([zero,y+2,zero,y+38],P.white,1,.3*a);
    const L=30*val;
    g.data([zero+Math.min(0,L),y+17,Math.max(1,Math.abs(L)),9],ink,a*.9);
  });
}
function block(g:Stage,a:number,outer:number,rms:number,bias:number,glu:number) {
  const trunk=258,branch=549;
  text(g,'r',trunk,178,42,P.white,a);
  g.line([trunk,209,trunk,735],P.white,3.3,a,true,true);
  for(const [top,join,active,name] of [[244,433,rms,'Attention'],[478,705,glu,'SwiGLU']] as const){
    const ink=P.green;
    g.dot(trunk,top,5.8,P.white,a,true);
    g.line([trunk+2,top,branch-93,top],ink,2.7,a*focus(outer),true,true);
    node(g,[branch-89,top-25,178,50],'RMSNorm',ink,a*focus(rms),27);
    g.line([branch,top+25,branch,top+65],ink,2.8,a*focus(outer),true,true);
    node(g,[branch-94,top+68,188,59],name,ink,a*focus(active),31);
    g.path([[branch,top+127],[branch,join],[trunk+19,join]],ink,2.8,a*focus(active),true);
    g.dot(trunk,join,17,P.bg,a);ring(g,trunk,join,17,P.white,a,2);
    text(g,'+',trunk,join,26,P.white,a);
  }
  text(g,'b = 0',667,578,25,P.green,a*bias,'left');
}
export const positions:Draw=(g,b)=>{
  const outer=at(b,'outer',24),rms=at(b,'rms',28),bias=at(b,'bias',28),glu=at(b,'swi',32);
  const blind=at(b,'blind',48),through=at(b,'apply',60),permute=at(b,'same',117);
  const warn=at(b,'warn',24),next=at(b,'next',45),rotation=at(b,'rope',55);
  const on=1-tween(b,'rope',42,-43),left=1-.82*blind;
  term(g,'单层骨架','Transformer block',187,110,36,left);
  block(g,left,outer,rms,bias,glu);
  const labels:[string,string,number][]=[
    ['残差外置','Outer norm',outer],['均方根归一化','RMSNorm',rms],['无偏置','No bias',bias],['等参数门控','2/3 SwiGLU',glu],
  ];
  const defs=['r + f(N(r))','x / \\operatorname{RMS}(x)','b = 0',"3 d h' = 8 d^2"];
  if(blind<1){
    const hold=1-blind;
    for(let i=0;i<4;i++){
      const y=249+i*137,a=focus(labels[i][2])*hold;
      term(g,labels[i][0],labels[i][1],854,y,30,a,'left',P.white,focus(labels[i][2]));
      // A residual bypass, a normalized vector, a zero intercept and an
      // area pairing are the four actual parts being checked off.
      if(i===0){
        g.path([[1250,y],[1290,y],[1290,y-27],[1515,y-27],[1515,y]],P.white,1.9,a,true);
        g.line([1250,y,1613,y],P.green,2.5,a,true,true);
        node(g,[1344,y-18,62,36],'N',P.green,a,23);
        node(g,[1433,y-18,52,36],'f',P.green,a,25);
        g.dot(1515,y,5,P.white,a,true);
      }else if(i===1){
        const v=[.28,1.25,.71,1.65],n=Math.sqrt(v.reduce((q,z)=>q+z*z,0)/v.length);
        v.forEach((v,j)=>{
          for(const [x,val] of [[1280,v],[1488,v/n]]){
            g.data([x+j*27,y+17-28*val,18,28*val],P.green,a*.9);
          }
        });
        g.line([1404,y,1464,y],P.white,2,a,true,true);
      }else if(i===2){
        g.line([1262,y+19,1600,y+19],P.axis,1.5,a,false,true);
        g.line([1435,y+32,1435,y-36],P.axis,1.5,a,false,true);
        g.line([1320,y+39,1550,y-1],P.green,3,a,false,true);g.dot(1435,y+19,5,P.green,a,true);
      }else{
        for(let j=0;j<2;j++)g.data([1286,y-17+j*13,126,13],P.blue,a*.9);
        for(let j=0;j<3;j++)g.data([1494,y-23+j*13,84,13],P.green,a*.9);
        text(g,'=',1454,y,32,P.white,a);
      }
      g.tex(defs[i],1445,y+63,25,'formula',{color:P.green,a});
    }
  }
  if(blind&&on){
    const a=blind*on,[preF,postF]=swap(through);
    term(g,'逐词元运算','Token-wise F',882,123,34,a);
    text(g,'X',816,276,41,P.white,a*preF);
    text(g,'F(X)',810,276,35,P.white,a*postF);
    text(g,'P X',816,538,36,P.white,a*focus(permute)*preF);
    text(g,'F(PX)',810,538,35,P.white,a*postF);
    tokens.forEach((_,i)=>{
      token(g,i,columns[i],277,a,through);
      const to=2-i,travel=Math.sin(Math.PI*permute)*(i-1)*117;
      const x=mix(columns[i],columns[to],permute);
      token(g,i,x,538+travel,a*focus(through),through);
    });
    if(permute>.99)g.rect([893,473,829,131],P.gold,2.4,warn*a*(1-.65*next),true,true);
    g.tex('F(PX) = P F(X)',1306,744,46,'formula',{color:P.gold,a:a*warn});
    g.tex('F(x) = \\operatorname{SiLU}(x) \\odot x',1306,823,28,'formula',{color:P.white,a:a*through});
  }
  if(rotation){
    term(g,'第四幕','RoPE',916,164,44,rotation,'left',P.gold,rotation);
    const more=at(b,'relative',100),angle=.26+more*.91;
    const cx=1254,cy=491,r=187;
    ring(g,cx,cy,r,P.axis,rotation,1.5);
    g.line([cx-r-52,cy,cx+r+52,cy],P.axis,1.5,rotation,true,true);
    g.line([cx,cy+r+36,cx,cy-r-36],P.axis,1.5,rotation,true,true);
    const drawRay=(theta:number,color:string,name:string)=>{
      const dx=Math.cos(theta),dy=-Math.sin(theta),x=cx+r*dx,y=cy+r*dy;
      const labelRadius=r+64; // Clears the vertical axis tip as k crosses it.
      g.line([cx,cy,x,y],color,3.8,rotation,true,true);
      g.dot(x,y,6,color,rotation,true);
      g.tex(name,cx+labelRadius*dx,cy+labelRadius*dy,30,'formula',{color,a:rotation});
    };
    drawRay(angle,P.cyan,'q_i');drawRay(angle+.77,P.gold,'k_j');
    g.path(samples(t=>[cx+82*Math.cos(t),cy-82*Math.sin(t)],angle,angle+.77,25),P.green,4,more,true);
    g.tex('(j - i)\\theta',1311,768,46,'formula',{color:P.green,a:more});
  }
};
