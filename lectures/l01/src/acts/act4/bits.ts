import {Clock, Stage, ease, mix} from '../../stage';
import {PALETTE as P} from '../../theme/palette';
import {at, digits, hex, left, math, mono, right, term, under, utf8} from './bench';

// RFC 3629. Letters are writable wells; the lead and continuation tags are
// fixed metal. Both the chart and the hand-trace use these same eight slots.
const heads = ['0', '110', '1110', '11110'];
const template = (n: number, byte: number) => (byte === 0 ? heads[n-1] : '10').padEnd(8, 'x');
const capacities = heads.map((s,i) => 8-s.length+6*i);

function cell(g: Stage, x: number, y: number, p: number, h: number, value: string,
  control: boolean, a: number, ink: string = P.cyan, textA = a) {
  const box:[number,number,number,number]=[x+.8,y,p-1.6,h];
  if(control)g.data(box,P.gold,a);else g.glass(box,ink,a);
  mono(g,value,x+p/2,y+h/2,Math.min(31,p*1.02),textA,control?P.bg:P.white);
}

function wideEncoding(g: Stage, x: number, label: string, data: number[], a: number, zeros: number) {
  term(g,label,x,162,30,a);
  const start=x+177;
  data.forEach((n,i)=>{
    const xx=start+i*57,col=n===0?P.orange:P.lightCyan;
    g.glass([xx,137,51,50],col,a*(n===0?.38+.62*zeros:1));
    mono(g,hex(n),xx+25.5,162,27,a);
  });
}
const chartX=480, pitch=30, gap=23, firstY=337, rowH=100;
export function bitTemplates(g: Stage, b: Clock) {
  const a=b.intro(.28), table=at(b,'matrix',49), zero=at(b,'zeros',31);
  const compA=a*(1-.83*table);
  mono(g,"'a'",left+49,162,57,compA);
  wideEncoding(g,477,'UTF-16BE',[0,0x61],compA*(.18+.82*at(b,'sixteen')),zero);
  wideEncoding(g,1016,'UTF-32BE',[0,0,0,0x61],compA*(.18+.82*at(b,'thirtytwo')),zero);
  term(g,'变长位模板 · UTF-8', left,267,38,a);
  term(g,'有效载荷 · Payload',right,269,28,a*(.22+.78*table),P.lightCyan,'right');

  const leadCues=['ascii','lead2','lead3','lead4'];
  const payloadCues=['bits7','bits11','bits16','bits21'];
  const multi=b.frame>=b.row.cues.multi,cont=at(b,'continuation'),result=at(b,'bits7');
  for(let r=0;r<4;r++){
    const n=r+1,y=firstY+rowH*r, focus=at(b,leadCues[r],21);
    const background= r===0 && multi ? .20 : (n>1&&b.frame>=b.row.cues.ascii&&!multi) ? .18 : 1;
    const rowA=a*(.18+.82*table)*mix(background,1,result);
    mono(g,n+' B',left+53,y+25,38,rowA);
    for(let j=0;j<n;j++){
      const s=template(n,j),x=chartX+j*(8*pitch+gap);
      for(let k=0;k<8;k++){
        const fixed=s[k]!=='x';
        const f=j===0?focus:cont;
        const overview=table*(1-at(b,'ascii',20));
        const bright=fixed?.25+.75*Math.max(f,overview):
          .32+.68*Math.max(overview,focus*.83,at(b,payloadCues[r],18));
        cell(g,x+k*pitch,y,pitch,51,s[k],fixed,rowA*bright);
      }
    }
    const open=at(b,payloadCues[r],19);
    math(g,String(capacities[r])+' bits',right,y+26,38,rowA*(.18+.82*open),P.lightCyan,'right');
  }
  const keyY=794;
  g.data([chartX,keyY-15,26,30],P.gold,a*(.32+.68*table));
  term(g,'控制前缀 · Prefix',chartX+43,keyY,26,a*table,P.gold);
  g.glass([957,keyY-15,26,30],P.cyan,a*(.32+.68*table));
  term(g,'载荷位 · Payload bit',1000,keyY,26,a*table,P.lightCyan);
}

type Trace = {s:string; point:number; words:string[]; groups:string[]; bytes:number[]};
function trace(s:string):Trace {
  const point=s.codePointAt(0)!, bytes=utf8(s), words=bytes.map((_,i)=>template(bytes.length,i));
  const bits=point.toString(2).padStart(capacities[bytes.length-1],'0');
  let k=0;
  const groups=words.map(word=>{
    const n=word.length-word.indexOf('x'), value=bits.slice(k,k+n);k+=n;return value;
  });
  return {s,point,words,groups,bytes};
}
const earth=trace('🌍'),ni=trace('你');
const trackX=544, trackPitch=30, byteStep=287;

function traceRow(g:Stage,b:Clock,d:Trace,y:number,lower:boolean,a:number){
  const color=lower?P.green:P.lightCyan;
  const intro=lower?at(b,'ni'):at(b,'earth');
  const point=lower?intro:at(b,'codePoint'), dec=lower?intro:at(b,'decimalCP');
  const split=lower?at(b,'packNi',28):at(b,'binary',46);
  const spread=lower?at(b,'packNi',30):at(b,'split',50);
  const gx=trackX, unit=trackPitch;
  const header=y+8, slot=y+148, n=d.bytes.length;
  mono(g,d.s,left+75,y+128,106,a*(.50+.50*intro));
  mono(g,'U+'+hex(d.point,4),left+75,y+224,35,a*(.18+.82*point),color);
  mono(g,digits(d.point),left+75,y+275,34,a*(.16+.84*dec));

  term(g,lower?'三字节 · UTF-8':'二进制拆解 · UTF-8',left,header,31,a);
  const bitCount=d.groups.join('').length,rawX=gx+(n*byteStep-(byteStep-8*unit)-bitCount*unit)/2;
  let offset=0;
  d.words.forEach((word,j)=>{
    const x=gx+j*byteStep, start=word.indexOf('x'), value=d.groups[j];
    const dest=x+start*unit;
    // All bits start in one 21- or 16-bit register. Split it into contiguous
    // payload groups, then copy the groups right-to-left into writable wells.
    const origin=mix(rawX+offset*unit,dest,spread);
    const fly=lower?at(b,'packNi',24,(n-1-j)*9):at(b,'pour',31,(n-1-j)*20);
    for(let k=0;k<value.length;k++){
      const xx=origin+(k+.5)*unit;
      mono(g,value[k],xx,y+55,29,a*split,color);
    }
    if(spread>0)under(g,origin+2,origin+value.length*unit-2,y+85,color,a*spread);
    const cx=dest+value.length*unit/2;
    if(fly>0){
      g.line([cx,y+90,cx,slot-9],color,1.8,a*.55*spread,true);
      // Each packet occupies its own gutter and is gone before the digits land.
      if(fly<1)g.data([cx-13,mix(y+90,slot-14,fly)-3,26,6],color,a);
    }
    word.split('').forEach((tag,k)=>{
      const fixed=tag!=='x', arrived=fly>=.92;
      const highlight=lower?0:j===0?at(b,'lead')*(1-at(b,'six')):at(b,'six')*(1-at(b,'hex0'));
      // The waiting three-byte template is the comparison row. Its focus is
      // set by its row, not dimmed a second time inside each cell.
      const active=lower?1:at(b,'earth');
      const strength=(.19+.81*active)*(fixed?1:(arrived?.88+.12*highlight:lower?1:.68));
      cell(g,x+k*unit,slot,unit,54,fixed?tag:arrived?value[k-start]:'x',fixed,a*strength,color);
    });
    const hx=at(b,(lower?'niHex':'hex')+j,16),decimal=lower?hx:at(b,'dec'+j,16);
    const center=x+4*unit;
    g.line([center,slot+58,center,slot+81],color,2,a*(.20+.80*hx),false,true);
    mono(g,hex(d.bytes[j]),center,y+262,47,a*hx,color);
    mono(g,d.bytes[j],center,y+316,31,a*decimal);
    offset+=value.length;
  });
  math(g,capacities[n-1]+' bits',gx+4*unit,header,31,a*split,color);
}

export function earthWalkthrough(g:Stage,b:Clock){
  const a=b.intro(.28),second=at(b,'ni',37);
  const together=at(b,'niHex2',28);
  const upper=a*(1-.79*second*(1-.72*together));
  traceRow(g,b,earth,108,false,upper);
  traceRow(g,b,ni,501,true,a*(.17+.83*second));
}
