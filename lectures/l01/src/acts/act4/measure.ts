import {Clock, Stage, mix} from '../../stage';
import {PALETTE as P} from '../../theme/palette';
import {fruit, raw} from '../../data/specimens';
import {age, at, byteEdges, charSizes, glyphs, hex, left, math, modernIds, mono, octets, offsets,
  right, term, under, utf8, visible, width} from './bench';

// Two excerpts from the actual Stanford executable lecture (238–244, 565–569).
// Only docstrings / inspect comments are omitted; the long signature is reflowed.
const code = [
  'class Tokenizer(ABC):',
  '    def encode(self, string: str) -> list[int]:',
  '        raise NotImplementedError',
  '    def decode(self, indices: list[int]) -> str:',
  '        raise NotImplementedError',
  'def get_compression_ratio(',
  '    string: str, indices: list[int]',
  ') -> float:',
  '    num_bytes = len(bytes(string, encoding="utf-8"))',
  '    num_tokens = len(indices)',
  '    return num_bytes / num_tokens',
];
const sourceY = [225, 271, 305, 359, 393, 477, 511, 545, 599, 633, 679];
const fruitBytes = utf8(raw(fruit)).length;
export function metrics(g: Stage, b: Clock) {
  const a = b.intro(.3), loop = at(b, 'roundtrip'), vocab = at(b, 'vocab'), density = at(b, 'ratio');
  g.paper([219, 146, 797, 638], a);
  code.forEach((s, i) => {
    const ink = i < 5 ? 1 - .43 * density : .52 + .48 * density;
    mono(g, s, 251, sourceY[i], 22.5, a * ink, P.bg, 'left');
  });
  // A marginal rule tracks the expression that is being evaluated.
  const selected = age(b,'shorter') >= 0 ? 10 : age(b,'tokens') >= 0 ? 9 : age(b,'bytes') >= 0 ? 8 :
    age(b,'ratio') >= 0 ? 5 : age(b,'return') >= 0 ? 3 : age(b,'roundtrip') >= 0 ? 1 : 0;
  g.line([237, sourceY[selected] - 13, 237, sourceY[selected] + 13], selected < 5 ? P.cyan : P.green, 4, a);
  g.text('Stanford CS336 · lecture_01.py', 984, 751, 21, 'source',
    {font: 'math', color: P.bg, align: 'right', a});

  const x = 1074, end = 1680;
  const loopA = a * (1 - .78 * vocab);
  term(g, '无损往返 · Round-trip', x, 151, 32, loopA);
  const u = 1192, v = 1530, mid = 235;
  g.path([[u, mid-29], [u, mid-47], [v, mid-47], [v, mid-29]], P.cyan, 2.8, loopA, true);
  g.path([[v, mid+29], [v, mid+47], [u, mid+47], [u, mid+29]], P.gold, 2.8, loopA, true);
  mono(g, 'strawberry', u, mid, 30, loopA);
  mono(g, '[301, 1831, 8396]', v, mid, 27, loopA * (.18 + .82 * at(b,'encode')));
  const go = at(b, 'string', 58), back = at(b, 'encode', 60);
  g.dot(mix(u, v, go), mid-47, 6.5, P.cyan, loopA * loop, true);
  g.dot(mix(v, u, back), mid+47, 6.5, P.gold, loopA * at(b,'encode',10), true);
  mono(g, 'decode(encode(s)) == s', 1375, 323, 27, loopA * at(b,'return'), P.lightCyan);

  const va = a * (.18 + .82 * vocab) * (1 - .76 * density);
  term(g, '词表大小 · Vocab size', x, 392, 32, va);
  const h = mix(29, 81, at(b, 'rows', 58));
  for (const [j, name] of ['Embedding', 'Output'].entries()) {
    const xx = x + 98 + 286 * j, y = 509 - h;
    for (let r = 0; r < 6; r++)
      g.data([xx, y + r*h/6, 153, h/6 - 2], P.purple, va * (r === 2 ? 1 : .78));
    g.path([[xx-8,y],[xx-20,y],[xx-20,509],[xx-8,509]],P.purple,2,va,true);
    math(g, 'V', xx-42, 509-h/2, 31, va, P.purple);
    term(g, name, xx + 76, 541, 26, va, P.white, 'center');
  }

  const ra = a * (.18 + .82 * density);
  term(g, '压缩比 · Compression ratio', x, 613, 32, ra);
  const short = at(b,'shorter',78);
  // Remove seven internal boundaries of the same ten-byte word. Area and
  // denominator always use the same L, including during the merge.
  const L = fruitBytes - Math.round((fruitBytes - fruit.length)*short);
  const num = at(b, 'bytes'), den = at(b, 'tokens');
  math(g, num > 0 ? fruitBytes+' B' : 'UTF-8 bytes', 1196, 674, 39, ra);
  g.line([1092,708,1300,708],P.gold,2.8,ra,false,true);
  math(g, den > 0 ? L+' tokens' : 'tokens', 1196, 747, 36, ra);
  const cell = 12.4, gx = 1430, gy = 776;
  for(let r=0;r<L;r++)for(let c=0;c<L;c++)
    g.data([gx+c*cell,gy-(r+1)*cell,cell-1.6,cell-1.6],P.gold,ra*.86);
  g.rect([gx,gy-fruitBytes*cell,fruitBytes*cell,fruitBytes*cell],P.gold,1.2,ra*.52,true,true);
  g.tex('L^2',1633,705,50,'formula',{color:P.gold,a:ra,align:'center'});
  mono(g, String(L*L), 1633, 757, 31, ra*at(b,'quadratic'), P.gold);
}

const byteColors = [P.cyan,P.purple,P.green,P.orange,P.blue,P.magenta,P.cyan,P.purple];
const cpEdges = offsets(charSizes);
export function liveSpecimen(g: Stage, b: Clock) {
  const a = b.intro(.32), bp = width / octets.length, tp = width / modernIds.length;
  const detail = at(b,'detail',30);
  term(g, '多语种标本 · UTF-8', left, 125, 34, a);
  const measured = at(b, 'byteCount', 21);
  math(g, '20 B', right, 129, 54, a*measured, P.gold, 'right');
  g.path([[left,177],[left,164],[right,164],[right,177]],P.gold,2,a*measured,true);
  // A code point sits over exactly its own byte interval. As the line opens,
  // one globe fans over four bytes without changing its glyph or its code point.
  const open = at(b, 'measure', 84);
  glyphs.forEach((s,i) => {
    const cx = left + (cpEdges[i]+charSizes[i]/2)*bp;
    const rawX = left + (i+.5)*60;
    const yy = 221;
    const phrase = i===7?'earth':i===10||i===11?'chinese':i===8||i===12?'punct':'hello';
    const focus = .30+.70*at(b,phrase,20);
    mono(g, s===' ' && open>.5 ? visible(s) : s, mix(rawX,cx,open), yy, 58, a*focus);
    under(g,left+cpEdges[i]*bp+3,left+cpEdges[i+1]*bp-3,279,
      charSizes[i]>1?P.gold:P.lightCyan,a*open*.84);
  });
  octets.forEach((n,i) => {
    const cx=left+(i+.5)*bp, arrive=at(b,'measure',38,i*1.6);
    g.data([cx-bp/2+2,308,bp-4,64],P.lightCyan,a*(.17+.83*arrive));
    mono(g,hex(n),cx,340,34,a*arrive,P.bg);
  });

  const enc=at(b,'model'), scale=at(b,'vocab');
  // One empty output register, not eight prescient partitions. Its side
  // stops also define where the moving token IDs will land.
  g.path([[left+12,486],[left-9,486],[left-9,567],[left+12,567]],P.lightCyan,2.4,a*enc,true);
  g.path([[right-12,486],[right+9,486],[right+9,567],[right-12,567]],P.lightCyan,2.4,a*enc,true);
  term(g, 'o200k_base', left, 593, 29,a*enc,P.lightCyan);
  g.tex('V \\approx 200{,}000',right,593,29,'formula',{color:P.white,a:a*scale,align:'right'});
  modernIds.forEach((id,i)=>{
    const x0=left+byteEdges[i]*bp,x1=left+byteEdges[i+1]*bp;
    const tx=left+i*tp;
    const t=at(b,'pack',36,i*2.5), col=byteColors[i];
    // Monotone boundary map, including the cut INSIDE the fourth UTF-8 byte run.
    const end0=mix(x0,tx,t),end1=mix(x1,tx+tp,t);
    const y=mix(384,494,t);
    if(t>0){
      g.path([[x0+3,378],[x0+3,389],[end0+3,y-6]],col,1.7,a*t*.7);
      g.path([[x1-3,378],[x1-3,389],[end1-3,y-6]],col,1.7,a*t*.7);
    }
    g.glass([end0+3,y,end1-end0-6,64],col,a*t*enc);
    mono(g,id,(end0+end1)/2,y+32,38,a*at(b,'eight',18,i*1.1));
  });
  // These two small type labels sit outside the fan of moving boundaries.
  math(g,'20 B / 8',left,654,57,a*at(b,'divide'),P.white,'left');
  math(g,'= 2.5 B/token',left+277,654,57,a*at(b,'rate'),P.gold,'left');
  if(detail>0){
    const hello=at(b,'leading'), ids=at(b,'ids'), num=at(b,'number');
    term(g,'前导空格 · Leading space',left,716,28,a*detail,P.white);
    [['hello',24912,P.cyan],['␣hello',40617,P.coral]].forEach(([s,id,col],i)=>{
      const x=left+i*236,alpha=a*hello;
      g.glass([x,750,214,65],String(col),alpha);
      mono(g,String(s),x+107,781,36,alpha);
      mono(g,String(id),x+107,850,28,a*ids,String(col));
    });
    const nx=1268;
    term(g,'数字 · Digits',nx,716,28,a*num);
    [['127',144],['7',65]].forEach(([v,w],i)=>{
      const x=nx+i*155;
      g.glass([x,750,Number(w),65],P.purple,a*num);
      mono(g,String(v),x+Number(w)/2,781,36,a*num);
    });
  }
}
