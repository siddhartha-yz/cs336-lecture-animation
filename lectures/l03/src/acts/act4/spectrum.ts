import {Clock,Stage,P,TAU,arc,brace,bracket,clamp,dim,disc,ease,mix,needle,on,span,sub,term,text,type Pt} from './ink';

const pairColors=[P.cyan,P.green,P.gold,P.purple];
export function blocks(g:Stage,b:Clock){
  const width=on(b,'width'),split=on(b,'slice',92),pairs=on(b,'pairs',70);
  const planes=on(b,'separate'),finish=on(b,'block',38);
  const vx=232,vy=224,ch=62, mx=636,my=224,size=62;
  term(g,'相邻坐标对','Coordinate pairs',174,112,34,P.white);
  text(g,'d = 64, 128',1662,115,32,P.white,width,'right');
  text(g,'x[0:8]',vx+87,169,35,P.white);
  text(g,'R(m)[0:8, 0:8]',mx+4*size,169,36,P.lightCyan);
  const pick=3.85*clamp((b.frame-b.row.cues.pairs)/(b.row.cues.block-b.row.cues.pairs));
  const reached=(k:number)=>k===0?1:k===4?0:ease((pick-k+.05)/.10);
  const selected=pairColors.map((_,k)=>reached(k)-reached(k+1));
  for(let i=0;i<8;i++){
    const k=i>>1,color=pairColors[k],y=vy+i*ch+4*(k-1.5)*split;
    g.glass([vx,y,174,ch-4],color,.35+.65*split);
    text(g,'x'+sub(i),vx+87,y+(ch-4)/2,33,P.white);
    for(let j=0;j<8;j++){
      const x=mx+j*size,y=my+i*size,v=j>>1,diag=k===v;
      if(diag){
        const active=dim(planes)*(.76+.24*split);
        g.data([x,y,size-1,size-1],color,active);
        const entry=i%2===j%2?'c':i%2===0?'−s':'s';
        const ink=k===2?P.bg:P.white;
        text(g,entry+sub(k),x+size/2,y+size/2,26,ink,active);
      }else{
        text(g,'0',x+size/2,y+size/2,25,P.white,.16+.14*finish);
      }
    }
  }
  bracket(g,mx-16,my-5,12,8*size+10,P.white);
  bracket(g,mx+8*size+16,my-5,-12,8*size+10,P.white);
  const X=1480,Y=436,R=136;
  disc(g,X,Y,R);
  for(let cursor=0;cursor<4;cursor++){
    const focus=selected[cursor];if(focus<=0)continue;
    const i=cursor*2, color=pairColors[cursor];
    // The product is a direct sum: a selected coordinate pair addresses just
    // one 2×2 tile. Its two rows never connect to an off-diagonal cell.
    g.rect([mx+i*size-4,my+i*size-4,2*size+7,2*size+7],P.white,3,split*focus,true);
    const lineY=vy+(i+1)*ch+4*(cursor-1.5)*split;
    bracket(g,vx+194,lineY-ch,-13,2*ch-4,color,split*focus);
    g.line([vx+203,lineY,mx-45,lineY],color,2.2,split*focus,true,true);
    const initial=Math.PI/6,phase=(1+4*span(b,'separate','block'))*10000**(-2*cursor/64);
    needle(g,X,Y,R,initial,color,focus*.32,2,true);
    needle(g,X,Y,R,initial+phase,color,focus,5);
    arc(g,X,Y,R*.48,initial,initial+phase,color,focus,3);
    g.tex(`(x_{${i}}, x_{${i+1}})`,X,221,36,'formula',{color,a:planes*clamp(2*focus-1)});
    g.tex(`c_{${cursor}} = \\cos(m\\theta_{${cursor}})`,X,635,32,'formula',{color:P.white,a:planes*clamp(2*focus-1)});
    g.tex(`s_{${cursor}} = \\sin(m\\theta_{${cursor}})`,X,698,32,'formula',{color:P.white,a:planes*clamp(2*focus-1)});
  }
  text(g,'d / 2',vx+88,797,36,P.white,pairs);
  term(g,'分块对角','Block diagonal',mx+4*size,797,30,P.lightCyan,dim(finish),'center');
}

const d=64, indices=[0,6,12,19,25,d/2-1];
const rates=indices.map(k=>10000**(-2*k/d));
const dialColors=[P.gold,P.gold,P.lightCyan,P.lightCyan,P.purple,P.purple];
const X=(j:number)=>260+280*j,Y=437,R=85;
const plotW=196,plotH=38,signalY=684;
// Sampling the actual sinusoid (rather than interpolating displayed digits)
// makes the very slow phase visible as a nearly flat track on the same scale.
function sample(rate:number){
  return Array.from({length:181},(_,i):Pt=>[plotW*i/180, -plotH*Math.sin(100*i/180*rate)]);
}
const profiles=rates.map(sample), matching=sample(TAU/16);
function signal(g:Stage,j:number,points:Pt[],pos:number,angle:number,color:string,a:number){
  const sx=X(j)-plotW/2;
  g.line([sx,signalY,sx+plotW,signalY],P.axis,1.4,a,false,true);
  g.path(points.map(([x,y])=>[sx+x,signalY+y]),color,2.2,a,true);
  g.dot(sx+plotW*pos/100,signalY-plotH*Math.sin(angle),4.5,color,a,true);
}
function positionRail(g:Stage,pos:number,a=1,first=1){
  const l=770,h=1610,y=139;
  text(g,'m',l-45,y,37,P.white,a);
  g.line([l,y,h,y],P.axis,2,a,false,true);
  for(const n of [first,25,50,75,100]){
    const x=mix(l,h,(n-first)/(100-first));
    g.line([x,y-6,x,y+8],P.white,1.5,a);
    text(g,String(n),x,y+39,24,P.white,a);
  }
  g.dot(mix(l,h,clamp((pos-first)/(100-first))),y,7,P.gold,a,true);
}
function spectrumFormula(g:Stage,a:number){
  g.tex(`\\theta_k = 10000^{\\textcolor{${P.gold}}{-2k/d}}`,370,124,42,'formula',{color:P.white,a});
}
export function spectrum(g:Stage,b:Clock){
  const loop=span(b,'unison','alias'),unique=on(b,'spectrum',50);
  // First compare one common frequency at m=0 and m=16. Return all
  // hands to zero before changing the basis so the transition has no jump.
  const decay=1-on(b,'clocks',50);
  const pos=100*span(b,'spectrum','long');
  const normal=on(b,'clocks',55);
  g.tex('\\Delta\\varphi = 2\\pi',192,129,44,'formula',{color:P.white,a:1-normal,align:'left'});
  spectrumFormula(g,normal);
  positionRail(g,pos,normal,0);
  term(g,'同频','Same frequency',812,137,34,P.white,1-normal);
  text(g,'d = 64',679,128,27,P.white,normal,'right');
  for(let j=0;j<6;j++){
    const x=X(j),rate=rates[j],color=dialColors[j];
    const angle=TAU*loop+pos*rate;
    disc(g,x,Y,R);
    needle(g,x,Y,R,angle,color,1,4.5);
    arc(g,x,Y,R*.65,angle-Math.min(.53,rate)*unique,angle,color,.74,3);
    text(g,'k = '+indices[j],x,575,29,P.white);
    signal(g,j,matching,16*loop,TAU*loop,color,1-normal);
    signal(g,j,profiles[j],pos,pos*rate,color,normal);
    g.dot(x+R,Y,4,P.white,decay,true);
    if(j===5){
      const far=on(b,'long',27);
      needle(g,x,Y,R,10000*rate,P.purple,.62*far,2.4,true);
      text(g,'m = 10 000',x,283,25,P.purple,far);
    }
  }
  const high=on(b,'fast'),low=on(b,'slow');
  term(g,'高频近邻','Local order',X(0)-92,795,29,P.gold,dim(high)*normal);
  term(g,'低频长程','Long range',X(5)+85,795,29,P.purple,dim(low)*normal,'right');
  text(g,'m = 0, 16',960,796,34,P.green,on(b,'alias')*(1-normal));
}

export function partial(g:Stage,b:Clock){
  const back=on(b,'black',30);if(!back)return;
  const gemma=on(b,'gemma'),observe=on(b,'observe'),cutoff=on(b,'cutoff',40);
  const bypass=on(b,'identity',92),semantic=on(b,'semantic');
  const pos=1+99*clamp((b.frame-b.row.cues.black)/(b.row.frames-b.row.cues.black-25));
  text(g,'Gemma 4',174,111,46,P.white,gemma,'left');
  term(g,'比例旋转','p-RoPE',174,180,35,P.cyan,on(b,'partial'),'left');
  positionRail(g,pos,back);
  const focus=observe*(1-cutoff);
  for(let j=0;j<6;j++){
    const x=X(j),tail=j>=4,a=back*(tail?1:1-.82*focus);
    const orbit=a*(tail?1-bypass:1),col=tail?P.purple:j<2?P.gold:P.cyan;
    const angle=pos*rates[j];
    disc(g,x,Y,R,orbit);
    needle(g,x,Y,R,angle,col,orbit,4.6);
    if(!tail)needle(g,x,Y,R,angle,P.cyan,orbit*cutoff,4.6);
    text(g,'k = '+indices[j],x,575,29,P.white,a*(1-cutoff));
    const slot=['0','…','r − 2','r − 1','r','d/2 − 1'][j];
    text(g,slot==='…'?slot:'k = '+slot,x,575,29,P.white,a*cutoff);
    signal(g,j,profiles[j],pos,angle,col,orbit);
    if(tail){
      const left=x-88,right=x+88;
      for(const [i,ofs] of [-30,30].entries()){
        const y=Y+ofs,w=bypass*(right-left);
        g.line([left,y,left+w,y],P.green,4,bypass,true,true);
        g.dot(left,y,5,P.green,bypass,true);
        text(g,(j===4?['x[2r]','x[2r + 1]']:['x[d − 2]','x[d − 1]'])[i],x,y-23,26,P.green,bypass);
      }
      g.tex('I_2',x,signalY,35,'formula',{color:P.green,a:bypass});
    }
  }
  const border=(X(3)+X(4))/2;
  g.line([border,291,border,mix(291,757,cutoff)],P.gold,3.2,cutoff,false,true);
  g.tex('r = d_{\\text{rot}} / 2',border,257,28,'formula',{color:P.gold,a:cutoff});
  brace(g,X(0)-88,X(3)+88,754,-19,P.cyan,cutoff);
  brace(g,X(4)-88,X(5)+88,754,-19,P.green,bypass);
  g.tex('k < r \\;\\cdot\\; R(m\\theta_k)',(X(0)+X(3))/2,812,31,'formula',{color:P.cyan,a:cutoff});
  term(g,'语义直通','Identity', (X(4)+X(5))/2,812,31,P.green,semantic,'center');
}
