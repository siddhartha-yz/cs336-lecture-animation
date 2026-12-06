// Coordinate system shared by the seven drawing surfaces. All sizes are in 1080p pixels.
import {Clock, Stage, mix, type TextRole} from './stage';
import {measureTex} from './tex';
import {PALETTE as P} from './theme/palette';

export function label(g: Stage, anchor: string, quantity: string) {
  g.text(anchor, 270, 130, 43, 'anchor', {align:'left'});
  g.text(quantity, 1640, 132, 34, 'formula', {align:'right', color:P.gold});
}
export const focus = (b: Clock) => b.fade('focus', .7);
export const ink = (active: boolean, t: number) => active ? 1 : mix(.82,.20,t);
export type Bar = readonly [name:string, value:number, display:string, color:string];
// Common origin and scale: readers can compare lengths, including tiny nonzero values.
export function bars(g: Stage, b: Clock, data: readonly Bar[], active: number) {
  const max = Math.max(...data.map(d => d[1])), t = focus(b);
  data.forEach(([name,value,display,color], i) => {
    const y = 236 + 405*i/(data.length-1), a = ink(i===active,t);
    g.text(name, 466,y+25,30,'anchor',{align:'right'});
    g.line([500,y+51,1570,y+51],P.axis,1);
    if (value>0) g.data([500,y,1070*value/max,50],color,a);
    g.text(display, 1596,y+25,32,'number',{align:'left',color:i===active?P.gold:P.white});
  });
}
export type Lane = readonly [name:string, blocks:readonly string[], color:string];
// A row is one named tensor, link, resource or operator; cells denote discrete partitions, not durations.
export function lanes(g: Stage, b: Clock, data: readonly Lane[], active: number) {
  const t=focus(b);
  data.forEach(([name,blocks,color],i) => {
    const y = 230+390*i/(data.length-1), step=1152/blocks.length, a=ink(i===active,t);
    g.text(name,450,y+38,30,'anchor',{align:'right'});
    blocks.forEach((text,j) => {
      const x=490+j*step;
      g.glass([x,y,step-7,76],color,a);
      g.text(text,x+(step-7)/2,y+38,32,'formula',{a:mix(.72,1,a)});
    });
  });
}
export function cells(g: Stage, rows: number, cols: number, x: number, y: number,
    width: number, height: number, paint: (r:number,c:number)=>readonly [string,number]) {
  const dx=width/cols, dy=height/rows, gap=Math.min(8, dx/8, dy/8);
  for(let r=0;r<rows;r++) for(let c=0;c<cols;c++) {
    const [color,alpha]=paint(r,c);
    g.data([x+c*dx,y+r*dy,dx-gap,dy-gap],color,alpha);
  }
}

export function approxTextWidth(value: string, size: number): number {
  let w = 0;
  for (const ch of value) {
    if (/\p{Script=Han}|[\u3000-\u303F\uFF00-\uFFEF]/u.test(ch)) w += 1.02;
    else if (ch === ' ') w += 0.34;
    else if (ch === '·' || ch === '•' || ch === ':' || ch === '|') w += 0.42;
    else if (/[A-ZMW@]/.test(ch)) w += 0.72;
    else w += 0.56;
  }
  return w * size;
}

export type TexWithGlossOpts = {
  texSize?: number;
  align?: 'left' | 'center' | 'right';
  glossColor?: string;
  texColor?: string;
  a?: number;
  rise?: number;
  write?: number;
  gap?: number;
  glossRole?: TextRole;
  texRole?: TextRole;
  weight?: 400 | 700;
  order?: 'gloss-first' | 'tex-first';
};

// Lay out a Chinese gloss alongside a LaTeX formula with exact measureTex bounds and guaranteed clearance.
export function texWithGloss(
  g: Stage,
  gloss: string,
  latex: string,
  x: number,
  y: number,
  size: number,
  opts: TexWithGlossOpts = {},
): number {
  const {
    texSize = size,
    align = 'center',
    glossColor = P.gloss,
    texColor = P.white,
    a = 1,
    rise = 1,
    write = 1,
    gap = Math.max(12, Math.round(size * 0.42)),
    glossRole = 'anchor',
    texRole = 'formula',
    weight = 400,
    order = 'gloss-first',
  } = opts;
  const gw = approxTextWidth(gloss, size);
  const tw = measureTex(latex, texSize).width;
  const total = gw + gap + tw;
  if (a <= 0) return total;

  if (order === 'gloss-first') {
    if (align === 'left') {
      g.text(gloss, x, y, size, glossRole, {color: glossColor, a, align: 'left', rise, weight});
      g.tex(latex, x + gw + gap, y, texSize, texRole, {color: texColor, a, align: 'left', write});
    } else if (align === 'right') {
      g.tex(latex, x, y, texSize, texRole, {color: texColor, a, align: 'right', write});
      g.text(gloss, x - tw - gap, y, size, glossRole, {color: glossColor, a, align: 'right', rise, weight});
    } else {
      const splitX = x - total * 0.5 + gw;
      g.text(gloss, splitX, y, size, glossRole, {color: glossColor, a, align: 'right', rise, weight});
      g.tex(latex, splitX + gap, y, texSize, texRole, {color: texColor, a, align: 'left', write});
    }
  } else {
    if (align === 'left') {
      g.tex(latex, x, y, texSize, texRole, {color: texColor, a, align: 'left', write});
      g.text(gloss, x + tw + gap, y, size, glossRole, {color: glossColor, a, align: 'left', rise, weight});
    } else if (align === 'right') {
      g.text(gloss, x, y, size, glossRole, {color: glossColor, a, align: 'right', rise, weight});
      g.tex(latex, x - gw - gap, y, texSize, texRole, {color: texColor, a, align: 'right', write});
    } else {
      const splitX = x - total * 0.5 + tw;
      g.tex(latex, splitX, y, texSize, texRole, {color: texColor, a, align: 'right', write});
      g.text(gloss, splitX + gap, y, size, glossRole, {color: glossColor, a, align: 'left', rise, weight});
    }
  }
  return total;
}

export type TexRowItem =
  | {kind: 'text'; value: string; size?: number; color?: string; role?: TextRole; rise?: number; weight?: 400 | 700}
  | {kind: 'tex'; latex: string; size?: number; color?: string; role?: TextRole; write?: number};

export function texRow(
  g: Stage,
  items: readonly TexRowItem[],
  x: number,
  y: number,
  size: number,
  {align = 'center', a = 1, gap = Math.max(12, Math.round(size * 0.4))}: {align?: 'left' | 'center' | 'right'; a?: number; gap?: number} = {},
): number {
  const widths = items.map(it =>
    it.kind === 'tex' ? measureTex(it.latex, it.size ?? size).width : approxTextWidth(it.value, it.size ?? size),
  );
  const total = widths.reduce((acc, w) => acc + w, 0) + Math.max(0, items.length - 1) * gap;
  if (a <= 0 || items.length === 0) return total;
  let cur = align === 'left' ? x : align === 'right' ? x - total : x - total * 0.5;
  for (let i = 0; i < items.length; i++) {
    const it = items[i];
    if (it.kind === 'tex') {
      g.tex(it.latex, cur, y, it.size ?? size, it.role ?? 'formula', {
        color: it.color ?? P.white,
        a,
        align: 'left',
        write: it.write ?? 1,
      });
    } else {
      g.text(it.value, cur, y, it.size ?? size, it.role ?? 'anchor', {
        color: it.color ?? P.white,
        a,
        align: 'left',
        rise: it.rise ?? 1,
        weight: it.weight ?? 400,
      });
    }
    cur += widths[i] + gap;
  }
  return total;
}
