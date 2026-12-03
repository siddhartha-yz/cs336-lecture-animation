import {Stage, P, before, bracket, clamp, ease, ink, mix, move, on, term, type Painter} from './drawing';
import {finalHistories} from './scheduling';

const lengths = [3,9,5], names = ['A','B','C'], palette = [P.cyan,P.purple,P.green];
const xs = 282, ys = [282,468,654], narrow = 73;
const matrixX = 1174, matrixY = 242, cell = 28;

function attention(g: Stage, a: number) {
  ink(g,'K',matrixX+8.5*cell,matrixY-52,36,a);
  ink(g,'Q',matrixX-51,matrixY+8.5*cell,36,a);
  let offset=0;
  lengths.forEach((len,group) => {
    const x=matrixX+offset*cell, y=matrixY+offset*cell;
    g.rect([x,y,len*cell,len*cell],palette[group],1.6,a,true);
    for(let r=0;r<len;r++) for(let c=0;c<=r;c++) {
      g.data([x+c*cell+3,y+r*cell+3,cell-6,cell-6],palette[group],.86*a);
    }
    offset+=len;
  });
}

export const ragged: Painter = (g,b) => {
  const packView=move(b,'concat','attention'), dx=mix(141,narrow,packView);
  const start=on(b,'example',25), padding=on(b,'stack')*(1-packView);
  const align=move(b,'shapes','example'), incoming=before(b,'lengths',40);
  const lens=['three','nine','five'];
  term(g,'变长序列','Ragged sequences',184,115,b.intro()*before(b,'stack'));
  term(g,'填充','Padding',184,115,padding);
  ink(g,'QKᵀ',matrixX+8.5*cell,774,36,packView*b.exit());
  for(let r=0;r<3;r++) {
    const y=ys[r], fraction=on(b,lens[r],15);
    const labelAlpha=mix(.78,1,start), prior=finalHistories[r];
    const historyY=mix(prior.y,y,align);
    ink(g,names[r],mix(248,xs-59,align),historyY,38,labelAlpha,palette[r]);
    // Gather the previous requests by their left edges before measuring the new example.
    g.data([mix(prior.x,xs,align),historyY-20,prior.width,40],
      palette[r],.86*incoming);
    g.line([xs,y+42,xs+9*dx-12,y+42],P.axis,1.3,1-packView,false,true);
    for(let k=0;k<9;k++) {
      const x=xs+k*dx;
      if(k<lengths[r]) {
        g.data([x,y-28,dx-12,56],palette[r],.87*fraction);
      } else {
        g.rect([x,y-28,dx-12,56],P.coral,1.4,padding*.72,true,true);
      }
    }
    ink(g,String(lengths[r]),xs+lengths[r]*dx+24,y,32,
      fraction*before(b,'stack'),palette[r],'left');
  }
  const vec=on(b,'vector')*before(b,'concat');
  bracket(g,xs,xs+dx-12,ys[0]-56,10,P.lightCyan,vec);
  ink(g,'H',xs+(dx-12)/2,ys[0]-96,30,vec,P.lightCyan);
  const padWidth=on(b,'longest')*(1-packView);
  bracket(g,xs,xs+9*dx-12,ys[2]+81,-10,P.coral,padWidth);
  ink(g,'9',xs+(9*dx-12)/2,ys[2]+125,33,padWidth,P.coral);
  attention(g,ease((packView-.70)/.30));
  // A query in B can move left through B, only as far as B's first key.
  const stop=matrixX+3*cell+3, y=matrixY+7.5*cell;
  const query=on(b,'query'), scan=move(b,'query','other');
  const pen=mix(matrixX+7.5*cell,stop+10,scan);
  g.line([pen,y,matrixX+7.5*cell,y],P.gold,3,query,false,true);
  g.dot(pen,y,7,P.gold,query,true);
  g.line([stop-3,y-24,stop-3,y+24],P.coral,3,on(b,'read'),false,true);
};

export const projection: Painter = (g,b) => {
  const unfold=move(b,'selective','operations'), pack=move(b,'pack','seventeen');
  const weights=on(b,'feedforward',32), solve=move(b,'apply','all');
  const giveBack=move(b,'independent','intensity');
  const isolate=on(b,'projection')*before(b,'independent');
  const focus=on(b,'attention')*before(b,'feedforward');
  const readout=on(b,'seventeen')*b.exit();
  term(g,'选择性批处理','Selective batching',184,115,b.intro()*before(b,'feedforward'));
  term(g,'前馈投影','Projection',184,115,weights*b.exit());
  attention(g,1);
  ink(g,'QKᵀ',matrixX+8.5*cell,774,36,1);
  const highlightGroup=move(b,'boundary','histories');
  for(let r=0, base=0;r<3;base+=lengths[r],r++) {
    const c=palette[r], sourceX=xs+52*r;
    const separateY=218+base*23+r*42, packedY=258+base*23;
    const x=mix(sourceX,307,pack);
    const y=mix(separateY,packedY,pack);
    const groupLabel=ease((unfold-.86)/.14);
    ink(g,names[r],xs-59,ys[r],38,1-ease(2.4*unfold),c);
    ink(g,names[r]+'[1–'+lengths[r]+']',x-32,y+(lengths[r]-1)*11.5,28,groupLabel,c,'right');
    const count=on(b,['three','nine','five'][r],14)*before(b,['nine','five','seventeen'][r],9);
    g.path([[x-7,y-9],[x-12,y-9],[x-12,y+(lengths[r]-1)*23+9],[x-7,y+(lengths[r]-1)*23+9]],
      P.gold,2,count,true);
    const matrixStart=matrixX+base*cell, matrixTop=matrixY+base*cell;
    const pulse=clamp(1-Math.abs(highlightGroup*2-r));
    g.rect([matrixStart-4,matrixTop-4,lengths[r]*cell+8,lengths[r]*cell+8],
      P.gold,2,focus*pulse,true);
    for(let k=0;k<lengths[r];k++) {
      const index=base+k;
      const rowX=mix(xs+k*narrow,x,unfold), rowY=mix(ys[r],y+k*23,unfold);
      const w=mix(narrow-12,150,unfold), h=mix(56,16,unfold);
      const rowInk=index===7?1:mix(1,.18,isolate);
      g.data([rowX,rowY-h/2,w,h],c,.87*rowInk);
      const out=ease(17*solve-index);
      const outY=mix(packedY+k*23,separateY+k*23,giveBack);
      g.data([825+giveBack*r*15,outY-8,150,16],c,.87*out*rowInk);
    }
    // The two cuts travel with the rows on their way back to the requests.
    if(r>0) {
      g.line([x-6,y-12,x+156,y-12],P.white,1.4,pack*.65,false,true);
    }
    ink(g,names[r],1038,separateY+(lengths[r]-1)*11.5,30,giveBack,c);
  }
  ink(g,'3 + 9 + 5 = 17',398,778,34,readout,P.white);
  bracket(g,307,457,214,8,P.lightCyan,on(b,'width'));
  ink(g,'H',382,174,29,on(b,'width'),P.lightCyan);
  g.glass([564,402,167,104],P.blue,weights);
  ink(g,'W',611,454,43,weights);
  for(let r=0;r<3;r++) for(let c=0;c<3;c++)
    g.data([654+c*18,429+r*18,13,13],P.lightCyan,weights*(r===c?.89:.5));
  const i=mix(clamp(solve)*16,7,move(b,'all','projection')), readY=258+i*23;
  const wire=on(b,'apply')*(1-giveBack);
  g.path([[467,readY],[510,readY],[510,454],[564,454]],P.gold,2,wire,true);
  g.path([[731,454],[775,454],[775,readY],[815,readY]],P.gold,2,wire,true);
  g.dot(467,readY,6,P.gold,wire,true);
  g.dot(815,readY,6,P.gold,wire,true);
  // The reader moves continuously; the output gains exactly one row at a time.
  ink(g,'xW',895,174,32,weights,P.lightCyan);
  ink(g,'B[5]',648,562,30,isolate,P.gold);
};
