// The scale measures code *positions*. The separate register below it counts
// assigned characters; Unicode 15.1's 149,813 is not its last code point.
import {Clock,Stage,ease,mix} from '../stage';
import {PALETTE as P} from '../theme/palette';
import {L,R,id,label,letter,move} from './bench';

const sample=['a','é','谢','😀'];
const bytes=sample.map(s=>Array.from(new TextEncoder().encode(s)));
const colors=[P.cyan,P.purple,P.green,P.gold];
const centers=[365,753,1141,1529];
const hex=(n:number)=>n.toString(16).toUpperCase().padStart(2,'0');
const t=(b:Clock,k:string,n:number)=>move(b.frame-b.row.cues[k],n);
function characters(g:Stage,a=1){
  label(g,'字符',L,121,a);
  for(const [i,s] of sample.entries()){
    const x=centers[i],c=colors[i];
    // Explicit text presentation; the bundled monochrome face supplies the emoji.
    g.text(s,x,206,87,'sample',{font:i===3?'symbol':i===2?'serif':'mono',a});
    g.line([x-62,270,x+62,270],c,4,a,false,true);
  }
}
export function unicodeLimit(g:Stage,b:Clock){
  const enter=b.intro(.27);characters(g,enter);
  const a=enter*(1-move(b.frame-(b.row.frames-31),30));
  if(a<=0)return;
  const y=523,start=L,end=R-110,scale=(n:number)=>start+n/150000*(end-start);
  label(g,'码点',L,420,a);
  g.line([start,y,end,y],P.white,2,a*.8,false,true);
  g.line([end,y,R,y],P.axis,2,a,true,true,true);
  for(let i=0;i<=30;i++){
    const x=scale(i*5000),major=i%10===0;
    g.line([x,y-(major?12:5),x,y+(major?17:7)],major?P.white:P.axis,2,a,false,true);
    if(major)id(g,(i*5000).toLocaleString('en-US'),x,y+54,32,a);
  }
  for(const [i,s] of sample.entries()){
    const n=s.codePointAt(0)!,x=centers[i],dest=scale(n),c=colors[i];
    const p=ease((b.frame-b.row.cues.point-i*12)/34);
    id(g,'U+'+hex(n).padStart(4,'0'),x,329,36,a*(.2+.8*p),c);
    const yy=mix(373,499,p),xx=mix(x,dest,p);
    g.path([[x,365],[x,380],[xx,yy]],c,2,a*(.20+.60*p),true);
    g.line([xx,yy,xx,yy+23],c,2.5,a*p,false,true);
    g.dot(xx,yy+23,6,c,a*p,true);
  }
  // Read one actual point in decimal on the ruler as the narrator asks
  // whether the code point itself could be the token ID.
  const probe=t(b,'why',16)*(1-t(b,'count',15));
  const cp=sample[2].codePointAt(0)!,pin=scale(cp),readoutY=y+88;
  g.line([pin,y+7,pin,readoutY-27],colors[2],2.5,a*probe,false,true);
  id(g,cp,pin,readoutY,36,a*probe,colors[2]);
  const count=t(b,'count',30), change=t(b,'update',35);
  label(g,'Unicode 15.1',L,681,a,P.white,'left',36);
  label(g,'已收字符',L+230,683,a,P.white,'left',29);
  g.text('|V| = 149,813',R-111,679,47,'number',{align:'right',font:'math',color:P.gold,a:a*(.18+.82*count)});
  const unit=(end-start)/30;
  for(let i=0;i<30;i++){
    const w=(i===29?unit*(4813/5000):unit)-4;
    g.data([start+unit*i,749,w,31],P.lightCyan,a*(.17+.83*count));
  }
  const cx=scale(149813);
  g.line([cx,735,cx,801],P.gold,3,a,false,true);
  if(change>0){
    const reach=(.6+.4*Math.sin((b.frame-b.row.cues.update)*Math.PI/38))*change;
    for(let j=0;j<2;j++)g.rect([cx+9+j*42,749,35,31],P.gold,2,a*change*(.30+.46*reach),true,true);
    g.line([cx+3,764,cx+100,764],P.gold,2,a*.83,true,true,true);
    g.path([[cx+18+66*reach,744],[cx+26+66*reach,755],[cx+26+66*reach,783]],P.gold,2.5,a*change,true);
  }
}

// Byte values are addressed in hexadecimal, with 16 rows and 16 columns.
// An illuminated register is the actual byte, not a decorative tile.
export function byteBank(g:Stage,x:number,y:number,w:number,h:number,lit:Map<number,string>,a:number){
  const dx=w/16,dy=h/16;
  for(let n=0;n<256;n++){
    const col=lit.get(n),xx=x+n%16*dx,yy=y+Math.floor(n/16)*dy;
    if(col)g.data([xx+1,yy+1,dx-2,dy-2],col,a);
    else g.rect([xx+1,yy+1,dx-2,dy-2],P.lightCyan,1,a*.40,true);
  }
}
export function utfTradeoff(g:Stage,b:Clock){
  characters(g);
  const a=move(b.frame,25);
  if(a===0)return;
  const spread=t(b,'expand',48),bank=t(b,'byteCount',26),att=t(b,'attention',22);
  const active=new Map<number,string>();
  // Six extra positions actually enter the mixed sequence; the same widths
  // build the rows AND columns of the attention square.
  const inserts=[[],[5],[25,41],[56,74,90]];
  const units:{ink:string;share:number}[]=[];
  for(const [i,bs] of bytes.entries()){
    const c=colors[i],cx=centers[i],q=move(spread-i*.09,.73);
    const pitch=65;
    bs.forEach((v,j)=>{
      const xx=cx+(j-(bs.length-1)/2)*pitch*q, yy=303;
      const alpha=a*(.18+.82*q);
      // Byte-rate disclosure: one input has exactly one, two, three or four bytes.
      if(q>.01||j===0){
        g.glass([xx-29,yy,58,48],c,alpha);
        id(g,hex(v),xx,yy+23,31,a*move(q-.66,.34));
      }
      if(bank>.1)active.set(v,c);
    });
    id(g,bs.length+' B',cx,388,32,a*(.26+.74*q),c);
    units.push({ink:c,share:1});
    for(const delay of inserts[i]){
      const q=move(b.frame-b.row.cues.long-delay,13);
      if(q>.001)units.push({ink:c,share:q});
    }
  }
  label(g,'字节词表',L,469,a,P.white,'left',31);
  id(g,'256',562,468,38,a*(.3+.7*bank),P.lightCyan);
  byteBank(g,L,520,320,269,active,a);
  id(g,'00',L+13,820,24,a);id(g,'FF',556,820,24,a);
  const x=651,w=50,n=units.length;
  label(g,'序列长度',x,471,a);
  g.text('N = '+n,x,569,57,'formula',{font:'math',align:'left',a});
  let span=0;
  const offsets=units.map(({share,ink})=>{
    const offset=span;span+=share;
    g.data([x+offset*w,649,(w-4)*share,52],ink,a);
    return offset;
  });
  g.path([[x,720],[x,733],[x+span*w-4,733],[x+span*w-4,720]],P.white,2,a,true);
  const cap=t(b,'context',20);
  label(g,'上下文',x,798,a*cap,P.white,'left',31);
  label(g,'注意力',1298,471,a);
  const cell=24.8,gx=1340,base=789;
  for(let r=0;r<n;r++)for(let j=0;j<n;j++){
    const edge=r===n-1||j===n-1;
    g.data([gx+offsets[j]*cell,base-(offsets[r]+units[r].share)*cell,(cell-2.3)*units[j].share,(cell-2.3)*units[r].share],edge?P.gold:units[j].ink,
      a*(edge?.82:.45+.39*att));
  }
  g.text(n+' × '+n+' = '+n*n,1459,833,35,'formula',{font:'math',a,color:att>.1?P.gold:P.white});
}
