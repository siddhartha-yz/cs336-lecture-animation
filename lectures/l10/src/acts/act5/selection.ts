import {Clock, Stage, P, anchor, before, bracket, glass, ink, mix, on, pulse,
  source, span, tile, type Point} from './geometry';

// Pool along positions; the little component strokes travel with their own
// summaries. Their dot products with the same query determine the selected blocks.
const groups=6,m=4,start=236,dx=59;
const features=Array.from({length:groups*m},(_,i)=>[
  ((3*i+i%5+1)%11)/10,((5*i+i%3+2)%9)/8,((2*i+i%7+3)%13)/12,
]);
const pooled=Array.from({length:groups},(_,j)=>
  [0,1,2].map(c=>features.slice(j*m,(j+1)*m).reduce((v,row)=>v+row[c]/m,0)));
const scores=pooled.map(([a,b,c])=>a+.25*b+.8*c);
const chosen=new Set(scores.map((_,i)=>i).sort((i,j)=>scores[j]-scores[i]).slice(0,2));
const wordX=(i:number)=>start+i*dx;
const center=(j:number)=>wordX(j*m)+111;

export function compressSelect(g:Stage,b:Clock){
  const csa=on(b,'csa'),dsa=on(b,'dsa'),hca=on(b,'hca');
  const merge=span(b,'merge','pooled'), index=on(b,'indexer'), score=on(b,'score',41);
  const select=on(b,'select',37),blocks=on(b,'blocks',38), heavy=on(b,'heavier',44);
  ink(g,'DeepSeek',231,111,41,1,P.white,'left');
  ink(g,'Sequence positions',231,168,28,on(b,'axis')*before(b,'position'),P.white,'left');
  ink(g,'CSA',879,111,38,csa,P.lightCyan);
  ink(g,'DSA',1146,111,38,dsa,P.gold);
  ink(g,'HCA',1423,111,38,hca,P.purple);
  const centers:number[]=[];
  for(let j=0;j<groups;j++){
    const cx=center(j), selected=chosen.has(j), active=selected?1:1-.81*select;
    centers.push(cx);
    for(let k=0;k<m;k++){
      const i=j*m+k,xx=wordX(i),port=cx+(k-1.5)*14;
      tile(g,[xx,229,46,43],j%2?P.blue:P.cyan);
      for(let c=0;c<3;c++){
        const px=xx+10+c*12;
        g.line([px,263,px,260-20*features[i][c]],P.bg,2);
      }
      const wire:Point[]=[[xx+23,274],[xx+23,293],[port,331],[port,352]];
      g.path(wire,P.lightCyan,1.7,mix(.22,1,csa),true);
      pulse(g,wire,merge,P.gold,1,5);
    }
    bracket(g,wordX(j*m),wordX((j+1)*m-1)+46,209,8,P.lightCyan,on(b,'group'));
    g.rect([cx-57,354,114,48],P.lightCyan,1.4,.8,true);
    tile(g,[cx-57,354,114,48],P.cyan,merge*active);
    for(let c=0;c<3;c++){
      const xx=cx-33+33*c;
      g.line([xx,391,xx,379-pooled[j][c]*22],P.bg,3,merge*active);
    }
    const sw=122*scores[j]/Math.max(...scores);
    g.rect([cx-61,446,122,21],P.axis,1.4,index,true);
    tile(g,[cx-61,446,sw*score,21],P.blue,index*active*(selected?1-select:1));
    if(selected)tile(g,[cx-61,446,sw*score,21],P.gold,index*select);
    if(selected){
      g.rect([cx-62,348,124,60],P.gold,2.2,select,true);
      g.line([cx,471,cx,523],P.gold,2.2,select,false,true);
      pulse(g,[[cx,471],[cx,523]],blocks,P.gold);
    }
  }
  const picked=centers.filter((_,i)=>chosen.has(i));
  g.line([Math.min(...picked),523,Math.max(...picked),523],P.gold,2.5,blocks,false,true);
  const pass:Point[]=[[1317,523],[1317,555],[1371,555]];
  g.path(pass,P.gold,2.5,blocks,true);
  g.line([1341,555,1371,555],P.gold,2.5,blocks,true);
  ink(g,'q · k',230,500,24,index,P.gold,'left');
  const probe=span(b,'fast','score'),xx=mix(center(0),center(5),probe);
  g.line([xx,432,xx,478],P.gold,2,Math.sin(Math.PI*probe));
  ink(g,'Top-K',1195,566,27,select,P.gold);
  glass(g,[1393,522,298,67],P.gold,blocks);
  ink(g,'Full attention',1542,556,30,blocks);
  // HCA is the heavier positional compression branch. It has its own tap on
  // the source positions instead of incorrectly pooling the indexer's winners.
  const branch:Point[]=[[231,249],[207,249],[207,650],[402,650]];
  const branchInk=mix(mix(.22,.65,hca),1,heavy);
  g.path(branch,P.purple,2.3,branchInk,true);
  pulse(g,branch,span(b,'heavier','tiers'),P.purple);
  ink(g,'HCA',313,610,33,hca,P.purple,'left');
  for (let j=0;j<2;j++){
    const x=331+j*178;
    g.line([402,650,x+71.5,650],P.purple,2,branchInk);
    g.line([x+71.5,650,x+71.5,667],P.purple,2,branchInk);
    g.rect([x,671,143,48],P.purple,1.4,branchInk,true);
    tile(g,[x,671,143,48],P.purple,mix(.46*hca,1,heavy));
    for(let k=0;k<3;k++)g.line([x+26+k*45,680,x+26+k*45,710],P.white,1.2,heavy);
  }
  bracket(g,331,652,745,-10,P.purple,branchInk);
  ink(g,'Heavier compression',493,786,25,heavy);
  // A magnified index query reads the same key components as the upper bank.
  // Travel continuously between its discrete addresses. Score and operand
  // heights interpolate together because the query-key dot product is linear.
  const detail=dsa*before(b,'beyond',32), address=probe*(groups-1);
  const i=Math.floor(address), next=Math.min(i+1,groups-1), u=address-i;
  ink(g,'DSA indexer',978,624,30,detail,P.gold,'left');
  ink(g,'q',1000,712,31,detail);
  ink(g,'·',1194,712,37,detail);
  ink(g,'k',1255,712,31,detail);
  for(let c=0;c<3;c++){
    const q=[1,.25,.8][c],k=mix(pooled[i][c],pooled[next][c],u);
    tile(g,[1053+c*36,740-62*q,29,62*q],P.cyan,detail);
    tile(g,[1305+c*36,740-62*k,29,62*k],P.blue,detail);
  }
  g.line([1438,711,1498,711],P.gold,2,detail,true,true);
  g.rect([1521,698,140,27],P.axis,1.4,detail,true);
  tile(g,[1521,698,140*mix(scores[i],scores[next],u)/Math.max(...scores),27],P.gold,detail);
  const diffuse=on(b,'diffusion',31), settle=span(b,'parallel','generate');
  ink(g,'Autoregressive KV',977,629,30,on(b,'beyond')*before(b,'diffusion'),P.white,'left');
  ink(g,'Diffusion LM',977,629,30,diffuse,P.green,'left');
  const tokenWords=['KV','cache','lives','in','HBM'];
  for(let j=0;j<tokenWords.length;j++){
    const x=981+139*j, y=678;
    glass(g,[x,y,124,61],P.green,diffuse);
    // All positions denoise on the same clock. The waveform loses amplitude
    // while the five recovered tokens become legible in their fixed slots.
    const noise:Point[]=Array.from({length:27},(_,k)=>{
      const u=k/26,phase=.036*(b.frame-b.row.cues.diffusion);
      return [x+12+100*u,y+30+(1-settle)*(10*Math.sin(35*u+phase+j)+4*Math.sin(73*u-.6*phase))];
    });
    g.path(noise,P.green,1.8,diffuse*(1-settle),true);
    ink(g,tokenWords[j],x+62,y+30,24,span(b,'generate','tokens'),P.white,'center','sample');
    g.line([x,750,x+124,750],P.green,2,on(b,'together',9));
  }
  anchor(g,'每 m 词元压缩成块 · CSA: Compress m → 1',223,164,27,
    on(b,'group')*before(b,'diffusion'),'left');
  anchor(g,'轻量索引极速挑块 · DSA Fast Sparse Indexer',1682,168,28,index,'right');
  anchor(g,'扩散模型非自回归 · Diffusion Parallel Path',1682,796,29,diffuse*on(b,'parallel'),'right');
  source(g,'DeepSeek-V4 Preview',csa);
}
