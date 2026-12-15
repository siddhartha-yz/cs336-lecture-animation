import {mathjax} from 'mathjax-full/js/mathjax.js';
import {TeX} from 'mathjax-full/js/input/tex.js';
import {SVG} from 'mathjax-full/js/output/svg.js';
import {liteAdaptor} from 'mathjax-full/js/adaptors/liteAdaptor.js';
import {RegisterHTMLHandler} from 'mathjax-full/js/handlers/html.js';
import {AllPackages} from 'mathjax-full/js/input/tex/AllPackages.js';
import {clamp, ease, type Tex} from './stage';
import {drawWetInkGlint, resolvePaperInkColor} from './paper-texture';

type Mat = [number, number, number, number, number, number];
type ClipRect = [number, number, number, number];
type PathGeom = {perimeter: number; minX: number; minY: number; maxX: number; maxY: number};

export type TexGlyph = {
  d: string;
  m: Mat;
  cx: number;
  cy: number;
  perimeter: number;
  isBar: boolean;
  rx: number;
  ry: number;
  rw: number;
  rh: number;
  color?: string;
  clip?: ClipRect;
  path2d?: Path2D;
};

export type CompiledTex = {
  glyphs: TexGlyph[];
  vbX: number;
  vbY: number;
  vbW: number;
  vbH: number;
};

const ID: Mat = [1, 0, 0, 1, 0, 0];
const HAN_RE = /\p{Script=Han}/u;

const adaptor = liteAdaptor();
RegisterHTMLHandler(adaptor);
const texDoc = mathjax.document('', {
  InputJax: new TeX({
    packages: AllPackages.filter((pkg: string) => pkg !== 'noundefined'),
    formatError: (_jax: unknown, err: Error) => {
      throw err;
    },
  }),
  OutputJax: new SVG({fontCache: 'local'}),
});

const compiledCache = new Map<string, CompiledTex>();
const pathGeomCache = new Map<string, PathGeom>();

function mul(a: Mat, b: Mat): Mat {
  return [
    a[0] * b[0] + a[2] * b[1],
    a[1] * b[0] + a[3] * b[1],
    a[0] * b[2] + a[2] * b[3],
    a[1] * b[2] + a[3] * b[3],
    a[0] * b[4] + a[2] * b[5] + a[4],
    a[1] * b[4] + a[3] * b[5] + a[5],
  ];
}

function applyMat(m: Mat, x: number, y: number): [number, number] {
  return [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]];
}

function parseTransform(attr: string | null | undefined): Mat {
  if (!attr) return ID;
  let m: Mat = ID;
  const re = /(translate|scale|matrix|rotate)\s*\(([^)]+)\)/g;
  let hit: RegExpExecArray | null;
  while ((hit = re.exec(attr)) !== null) {
    const fn = hit[1];
    const nums = hit[2].trim().split(/[\s,]+/).map(Number);
    if (fn === 'translate') {
      m = mul(m, [1, 0, 0, 1, nums[0] || 0, nums[1] || 0]);
    } else if (fn === 'scale') {
      const sx = Number.isFinite(nums[0]) ? nums[0] : 1;
      const sy = nums.length > 1 && Number.isFinite(nums[1]) ? nums[1] : sx;
      m = mul(m, [sx, 0, 0, sy, 0, 0]);
    } else if (fn === 'matrix' && nums.length >= 6) {
      m = mul(m, [nums[0], nums[1], nums[2], nums[3], nums[4], nums[5]]);
    } else if (fn === 'rotate') {
      const rad = ((nums[0] || 0) * Math.PI) / 180;
      const c = Math.cos(rad);
      const s = Math.sin(rad);
      if (nums.length >= 3) {
        const cx = nums[1] || 0;
        const cy = nums[2] || 0;
        m = mul(m, [1, 0, 0, 1, cx, cy]);
        m = mul(m, [c, s, -s, c, 0, 0]);
        m = mul(m, [1, 0, 0, 1, -cx, -cy]);
      } else {
        m = mul(m, [c, s, -s, c, 0, 0]);
      }
    }
  }
  return m;
}

function measurePathGeom(d: string): PathGeom {
  const hit = pathGeomCache.get(d);
  if (hit) return hit;

  const tokens = d.match(/[MmLlHhVvCcSsQqTtZz]|[-+]?(?:\d*\.\d+|\d+\.?)(?:[eE][-+]?\d+)?/g) ?? [];
  let i = 0;
  let cmd = '';
  let cx = 0;
  let cy = 0;
  let sx = 0;
  let sy = 0;
  let lastCtrlX = 0;
  let lastCtrlY = 0;
  let lastCmd = '';
  let perimeter = 0;
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;

  const touch = (x: number, y: number) => {
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
  };
  const nextNum = () => Number(tokens[i++] ?? 0);
  const isCmd = (tok: string | undefined) => !!tok && /^[A-Za-z]$/.test(tok);

  while (i < tokens.length) {
    if (isCmd(tokens[i])) {
      cmd = tokens[i++];
    } else if (!cmd) {
      break;
    }

    if (cmd === 'M' || cmd === 'm') {
      const rel = cmd === 'm';
      const nx = (rel ? cx : 0) + nextNum();
      const ny = (rel ? cy : 0) + nextNum();
      cx = sx = nx;
      cy = sy = ny;
      touch(cx, cy);
      lastCmd = cmd;
      // Subsequent implicit pairs behave as L/l per SVG path specification.
      cmd = rel ? 'l' : 'L';
    } else if (cmd === 'L' || cmd === 'l') {
      const rel = cmd === 'l';
      const nx = (rel ? cx : 0) + nextNum();
      const ny = (rel ? cy : 0) + nextNum();
      perimeter += Math.hypot(nx - cx, ny - cy);
      cx = nx;
      cy = ny;
      touch(cx, cy);
      lastCmd = cmd;
    } else if (cmd === 'H' || cmd === 'h') {
      const rel = cmd === 'h';
      const nx = (rel ? cx : 0) + nextNum();
      perimeter += Math.abs(nx - cx);
      cx = nx;
      touch(cx, cy);
      lastCmd = cmd;
    } else if (cmd === 'V' || cmd === 'v') {
      const rel = cmd === 'v';
      const ny = (rel ? cy : 0) + nextNum();
      perimeter += Math.abs(ny - cy);
      cy = ny;
      touch(cx, cy);
      lastCmd = cmd;
    } else if (cmd === 'C' || cmd === 'c') {
      const rel = cmd === 'c';
      const bx = rel ? cx : 0;
      const by = rel ? cy : 0;
      const x1 = bx + nextNum();
      const y1 = by + nextNum();
      const x2 = bx + nextNum();
      const y2 = by + nextNum();
      const x3 = bx + nextNum();
      const y3 = by + nextNum();
      let px = cx;
      let py = cy;
      for (let k = 1; k <= 8; k++) {
        const t = k / 8;
        const u = 1 - t;
        const qx = u * u * u * cx + 3 * u * u * t * x1 + 3 * u * t * t * x2 + t * t * t * x3;
        const qy = u * u * u * cy + 3 * u * u * t * y1 + 3 * u * t * t * y2 + t * t * t * y3;
        perimeter += Math.hypot(qx - px, qy - py);
        touch(qx, qy);
        px = qx;
        py = qy;
      }
      lastCtrlX = x2;
      lastCtrlY = y2;
      cx = x3;
      cy = y3;
      lastCmd = cmd;
    } else if (cmd === 'S' || cmd === 's') {
      const rel = cmd === 's';
      const bx = rel ? cx : 0;
      const by = rel ? cy : 0;
      const hasPrev = lastCmd === 'C' || lastCmd === 'c' || lastCmd === 'S' || lastCmd === 's';
      const x1 = hasPrev ? 2 * cx - lastCtrlX : cx;
      const y1 = hasPrev ? 2 * cy - lastCtrlY : cy;
      const x2 = bx + nextNum();
      const y2 = by + nextNum();
      const x3 = bx + nextNum();
      const y3 = by + nextNum();
      let px = cx;
      let py = cy;
      for (let k = 1; k <= 8; k++) {
        const t = k / 8;
        const u = 1 - t;
        const qx = u * u * u * cx + 3 * u * u * t * x1 + 3 * u * t * t * x2 + t * t * t * x3;
        const qy = u * u * u * cy + 3 * u * u * t * y1 + 3 * u * t * t * y2 + t * t * t * y3;
        perimeter += Math.hypot(qx - px, qy - py);
        touch(qx, qy);
        px = qx;
        py = qy;
      }
      lastCtrlX = x2;
      lastCtrlY = y2;
      cx = x3;
      cy = y3;
      lastCmd = cmd;
    } else if (cmd === 'Q' || cmd === 'q') {
      const rel = cmd === 'q';
      const bx = rel ? cx : 0;
      const by = rel ? cy : 0;
      const x1 = bx + nextNum();
      const y1 = by + nextNum();
      const x2 = bx + nextNum();
      const y2 = by + nextNum();
      let px = cx;
      let py = cy;
      for (let k = 1; k <= 8; k++) {
        const t = k / 8;
        const u = 1 - t;
        const qx = u * u * cx + 2 * u * t * x1 + t * t * x2;
        const qy = u * u * cy + 2 * u * t * y1 + t * t * y2;
        perimeter += Math.hypot(qx - px, qy - py);
        touch(qx, qy);
        px = qx;
        py = qy;
      }
      lastCtrlX = x1;
      lastCtrlY = y1;
      cx = x2;
      cy = y2;
      lastCmd = cmd;
    } else if (cmd === 'T' || cmd === 't') {
      const rel = cmd === 't';
      const bx = rel ? cx : 0;
      const by = rel ? cy : 0;
      const hasPrev = lastCmd === 'Q' || lastCmd === 'q' || lastCmd === 'T' || lastCmd === 't';
      const x1 = hasPrev ? 2 * cx - lastCtrlX : cx;
      const y1 = hasPrev ? 2 * cy - lastCtrlY : cy;
      const x2 = bx + nextNum();
      const y2 = by + nextNum();
      let px = cx;
      let py = cy;
      for (let k = 1; k <= 8; k++) {
        const t = k / 8;
        const u = 1 - t;
        const qx = u * u * cx + 2 * u * t * x1 + t * t * x2;
        const qy = u * u * cy + 2 * u * t * y1 + t * t * y2;
        perimeter += Math.hypot(qx - px, qy - py);
        touch(qx, qy);
        px = qx;
        py = qy;
      }
      lastCtrlX = x1;
      lastCtrlY = y1;
      cx = x2;
      cy = y2;
      lastCmd = cmd;
    } else if (cmd === 'Z' || cmd === 'z') {
      perimeter += Math.hypot(sx - cx, sy - cy);
      cx = sx;
      cy = sy;
      lastCmd = cmd;
      cmd = '';
    } else {
      break;
    }
  }

  if (!Number.isFinite(minX)) {
    minX = minY = maxX = maxY = 0;
  }
  const geom: PathGeom = {perimeter, minX, minY, maxX, maxY};
  if (pathGeomCache.size >= 4096) pathGeomCache.clear();
  pathGeomCache.set(d, geom);
  return geom;
}

type AnyNode = Parameters<typeof adaptor.kind>[0];

function getAttr(node: AnyNode, name: string): string | null {
  if (!adaptor.hasAttribute(node as never, name)) return null;
  return adaptor.getAttribute(node as never, name);
}

function parseOptNum(node: AnyNode, name: string): number | null {
  const raw = getAttr(node, name);
  if (raw === null) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const val = Number(trimmed);
  return Number.isFinite(val) ? val : null;
}

/**
 * Apply SVG 1.1 nested `<svg>` viewport transform (`x`, `y`, `width`, `height`,
 * `viewBox`, `preserveAspectRatio`) and viewport clipping (`overflow !== 'visible'`).
 * MathJax emits nested `<svg>` elements for stretchy vertical/horizontal extenders
 * (`\begin{cases}`, `\middle|`, `\big|`, `\underbrace`, `\xrightarrow`, tall matrices)
 * scaled to 1.5× length and trimmed by the nested viewport clip rect.
 */
function applyNestedSvgViewport(
  node: AnyNode,
  baseMat: Mat,
  parentClip?: ClipRect,
): {mat: Mat; clip?: ClipRect} {
  const nx = parseOptNum(node, 'x') ?? 0;
  const ny = parseOptNum(node, 'y') ?? 0;
  let mat = nx !== 0 || ny !== 0 ? mul(baseMat, [1, 0, 0, 1, nx, ny]) : baseMat;
  let clip = parentClip;

  const nw = parseOptNum(node, 'width');
  const nh = parseOptNum(node, 'height');
  if (nw !== null && nw > 0 && nh !== null && nh > 0) {
    if (getAttr(node, 'overflow') !== 'visible') {
      const corners: [number, number][] = [
        applyMat(mat, 0, 0),
        applyMat(mat, nw, 0),
        applyMat(mat, 0, nh),
        applyMat(mat, nw, nh),
      ];
      let cx0 = Infinity;
      let cy0 = Infinity;
      let cx1 = -Infinity;
      let cy1 = -Infinity;
      for (const [px, py] of corners) {
        if (px < cx0) cx0 = px;
        if (px > cx1) cx1 = px;
        if (py < cy0) cy0 = py;
        if (py > cy1) cy1 = py;
      }
      clip = clip
        ? [Math.max(clip[0], cx0), Math.max(clip[1], cy0), Math.min(clip[2], cx1), Math.min(clip[3], cy1)]
        : [cx0, cy0, cx1, cy1];
    }

    const vbRaw = getAttr(node, 'viewBox');
    if (vbRaw) {
      const vb = vbRaw.trim().split(/[\s,]+/).map(Number);
      if (vb.length === 4 && vb.every(Number.isFinite) && vb[2] > 0 && vb[3] > 0) {
        const [vx, vy, vw, vh] = vb;
        let sx = nw / vw;
        let sy = nh / vh;
        let tx = 0;
        let ty = 0;
        const parTokens = (getAttr(node, 'preserveAspectRatio') ?? 'xMidYMid meet').trim().split(/\s+/);
        const startIdx = parTokens[0] === 'defer' ? 1 : 0;
        const align = parTokens[startIdx] ?? 'xMidYMid';
        const meetOrSlice = parTokens[startIdx + 1] ?? 'meet';
        if (align !== 'none') {
          const s = meetOrSlice === 'slice' ? Math.max(sx, sy) : Math.min(sx, sy);
          sx = s;
          sy = s;
          const extraX = nw - vw * sx;
          const extraY = nh - vh * sy;
          if (align.startsWith('xMid')) tx = extraX * 0.5;
          else if (align.startsWith('xMax')) tx = extraX;
          if (align.includes('YMid')) ty = extraY * 0.5;
          else if (align.includes('YMax')) ty = extraY;
        }
        // translate(tx, ty) * scale(sx, sy) * translate(-vx, -vy)
        mat = mul(mat, [sx, 0, 0, sy, tx - vx * sx, ty - vy * sy]);
      }
    }
  }

  return {mat, clip};
}

function findSvgNode(node: AnyNode): AnyNode | null {
  if (adaptor.kind(node) === 'svg') return node;
  for (const ch of adaptor.childNodes(node as never) ?? []) {
    if (adaptor.kind(ch) === '#text') continue;
    const found = findSvgNode(ch);
    if (found) return found;
  }
  return null;
}

export function compileTex(latex: string): CompiledTex {
  const cached = compiledCache.get(latex);
  if (cached) return cached;

  const trimmed = latex.trim();
  if (!trimmed) {
    throw new Error('Empty LaTeX expression');
  }
  if (HAN_RE.test(trimmed)) {
    throw new Error(`LaTeX must not contain CJK characters (place Chinese text in adjacent g.text): ${latex}`);
  }

  const root = texDoc.convert(trimmed, {display: true}) as AnyNode;
  const svg = findSvgNode(root);
  if (!svg) {
    throw new Error(`MathJax did not produce an <svg> element for: ${latex}`);
  }

  const defs = new Map<string, string>();
  const glyphs: TexGlyph[] = [];
  let gMinX = Infinity;
  let gMinY = Infinity;
  let gMaxX = -Infinity;
  let gMaxY = -Infinity;

  const recordBounds = (m: Mat, x0: number, y0: number, x1: number, y1: number, clip?: ClipRect) => {
    const corners: [number, number][] = [
      applyMat(m, x0, y0),
      applyMat(m, x1, y0),
      applyMat(m, x0, y1),
      applyMat(m, x1, y1),
    ];
    let lx0 = Infinity;
    let ly0 = Infinity;
    let lx1 = -Infinity;
    let ly1 = -Infinity;
    for (const [px, py] of corners) {
      if (px < lx0) lx0 = px;
      if (px > lx1) lx1 = px;
      if (py < ly0) ly0 = py;
      if (py > ly1) ly1 = py;
    }
    let effectiveClip: ClipRect | undefined;
    if (clip) {
      const overflows = lx0 < clip[0] - 0.5 || ly0 < clip[1] - 0.5 || lx1 > clip[2] + 0.5 || ly1 > clip[3] + 0.5;
      lx0 = Math.max(lx0, clip[0]);
      ly0 = Math.max(ly0, clip[1]);
      lx1 = Math.min(lx1, clip[2]);
      ly1 = Math.min(ly1, clip[3]);
      if (lx1 <= lx0 || ly1 <= ly0) {
        return {cx: (lx0 + lx1) * 0.5, cy: (ly0 + ly1) * 0.5, empty: true, clip: undefined};
      }
      if (overflows) effectiveClip = clip;
    }
    if (lx0 < gMinX) gMinX = lx0;
    if (ly0 < gMinY) gMinY = ly0;
    if (lx1 > gMaxX) gMaxX = lx1;
    if (ly1 > gMaxY) gMaxY = ly1;
    return {cx: (lx0 + lx1) * 0.5, cy: (ly0 + ly1) * 0.5, empty: false, clip: effectiveClip};
  };

  const collectDefs = (node: AnyNode) => {
    const tag = adaptor.kind(node);
    if (tag === '#text') return;
    if (tag === 'path') {
      const id = getAttr(node, 'id');
      const d = getAttr(node, 'd');
      if (id && d) defs.set(id, d);
    }
    for (const ch of adaptor.childNodes(node as never) ?? []) collectDefs(ch);
  };

  const extractColor = (node: AnyNode): string | undefined => {
    const fill = getAttr(node, 'fill')?.trim();
    if (fill && fill !== 'currentColor' && fill !== 'none') return fill;
    const style = getAttr(node, 'style');
    if (style) {
      const mCol = /(?:^|;)\s*color\s*:\s*([^;]+)/i.exec(style);
      const val = mCol?.[1]?.trim();
      if (val && val !== 'currentColor' && val !== 'inherit') return val;
    }
    return undefined;
  };

  const walk = (node: AnyNode, parentMat: Mat, parentColor?: string, parentClip?: ClipRect) => {
    const tag = adaptor.kind(node);
    if (tag === '#text' || tag === 'title' || tag === 'desc' || tag === 'metadata') return;
    if (tag === 'defs') {
      collectDefs(node);
      return;
    }
    const mmlNode = getAttr(node, 'data-mml-node');
    if (mmlNode === 'merror' || getAttr(node, 'data-mjx-error')) {
      throw new Error(`MathJax LaTeX error (${getAttr(node, 'data-mjx-error') ?? 'merror'}): ${latex}`);
    }
    if (tag === 'text') {
      throw new Error(`Unsupported fallback <text> glyph in LaTeX (use standard TeX commands): ${latex}`);
    }

    const localMat = parseTransform(getAttr(node, 'transform'));
    let curMat = mul(parentMat, localMat);
    let curClip = parentClip;
    if (tag === 'svg' && node !== svg) {
      const vp = applyNestedSvgViewport(node, curMat, curClip);
      curMat = vp.mat;
      curClip = vp.clip;
    }
    const curColor = extractColor(node) ?? parentColor;

    if (tag === 'use') {
      const rawHref = getAttr(node, 'xlink:href') ?? getAttr(node, 'href') ?? '';
      const id = rawHref.startsWith('#') ? rawHref.slice(1) : rawHref;
      const d = defs.get(id);
      if (d) {
        const ux = Number(getAttr(node, 'x') ?? 0);
        const uy = Number(getAttr(node, 'y') ?? 0);
        const useMat = ux || uy ? mul(curMat, [1, 0, 0, 1, ux, uy]) : curMat;
        const geom = measurePathGeom(d);
        const {cx, cy, empty, clip} = recordBounds(useMat, geom.minX, geom.minY, geom.maxX, geom.maxY, curClip);
        if (!empty) {
          glyphs.push({
            d,
            m: useMat,
            cx,
            cy,
            perimeter: Math.max(1, geom.perimeter),
            isBar: false,
            rx: 0,
            ry: 0,
            rw: 0,
            rh: 0,
            color: curColor,
            clip,
          });
        }
      }
      return;
    }

    if (tag === 'path') {
      const d = getAttr(node, 'd');
      if (d) {
        const geom = measurePathGeom(d);
        const {cx, cy, empty, clip} = recordBounds(curMat, geom.minX, geom.minY, geom.maxX, geom.maxY, curClip);
        if (!empty) {
          glyphs.push({
            d,
            m: curMat,
            cx,
            cy,
            perimeter: Math.max(1, geom.perimeter),
            isBar: false,
            rx: 0,
            ry: 0,
            rw: 0,
            rh: 0,
            color: curColor,
            clip,
          });
        }
      }
      return;
    }

    if (tag === 'rect') {
      if (getAttr(node, 'data-background') === 'true') return;
      const rx = Number(getAttr(node, 'x') ?? 0);
      const ry = Number(getAttr(node, 'y') ?? 0);
      const rw = Number(getAttr(node, 'width') ?? 0);
      const rh = Number(getAttr(node, 'height') ?? 0);
      if (rw > 0 && rh > 0) {
        const {cx, cy, empty, clip} = recordBounds(curMat, rx, ry, rx + rw, ry + rh, curClip);
        if (!empty) {
          glyphs.push({
            d: '',
            m: curMat,
            cx,
            cy,
            perimeter: 2 * (rw + rh),
            isBar: true,
            rx,
            ry,
            rw,
            rh,
            color: curColor,
            clip,
          });
        }
      }
      return;
    }

    for (const ch of adaptor.childNodes(node as never) ?? []) {
      walk(ch, curMat, curColor, curClip);
    }
  };

  walk(svg, ID, undefined, undefined);

  if (glyphs.length === 0) {
    throw new Error(`LaTeX rendered zero vector glyphs: ${latex}`);
  }

  // Sort left-to-right by transformed column, then top-to-bottom within a column (strictly transitive).
  glyphs.sort((a, b) => {
    const colA = Math.floor(a.cx / 60);
    const colB = Math.floor(b.cx / 60);
    if (colA !== colB) return colA - colB;
    if (a.cy !== b.cy) return a.cy - b.cy;
    return a.cx - b.cx;
  });

  const vbParts = (getAttr(svg, 'viewBox') ?? '').trim().split(/[\s,]+/).map(Number);
  let vbX = vbParts.length === 4 && Number.isFinite(vbParts[0]) ? vbParts[0] : gMinX;
  let vbY = vbParts.length === 4 && Number.isFinite(vbParts[1]) ? vbParts[1] : gMinY;
  let vbX2 = vbParts.length === 4 && Number.isFinite(vbParts[2]) ? vbX + vbParts[2] : gMaxX;
  let vbY2 = vbParts.length === 4 && Number.isFinite(vbParts[3]) ? vbY + vbParts[3] : gMaxY;

  if (Number.isFinite(gMinX)) {
    vbX = Math.min(vbX, gMinX);
    vbY = Math.min(vbY, gMinY);
    vbX2 = Math.max(vbX2, gMaxX);
    vbY2 = Math.max(vbY2, gMaxY);
  }

  const compiled: CompiledTex = {
    glyphs,
    vbX,
    vbY,
    vbW: Math.max(1, vbX2 - vbX),
    vbH: Math.max(1, vbY2 - vbY),
  };

  if (compiledCache.size >= 2048) compiledCache.clear();
  compiledCache.set(latex, compiled);
  return compiled;
}

export function measureTex(
  latex: string,
  size: number,
): {width: number; height: number; minX: number; minY: number; maxX: number; maxY: number} {
  const c = compileTex(latex);
  const emScale = size / 1000;
  const width = c.vbW * emScale;
  const height = c.vbH * emScale;
  return {
    width,
    height,
    minX: -width * 0.5,
    minY: -height * 0.5,
    maxX: width * 0.5,
    maxY: height * 0.5,
  };
}

export function texBounds(
  latex: string,
  x: number,
  y: number,
  size: number,
  align: 'left' | 'center' | 'right' = 'center',
): [number, number, number, number] {
  const m = measureTex(latex, size);
  const left = align === 'left' ? x : align === 'right' ? x - m.width : x - m.width * 0.5;
  return [left, y - m.height * 0.5, left + m.width, y + m.height * 0.5];
}

function getPath2D(gl: TexGlyph): Path2D {
  if (!gl.path2d) {
    if (typeof Path2D === 'undefined') {
      throw new Error('Path2D is not available on globalThis; register Canvas Path2D before calling paintTex.');
    }
    gl.path2d = new Path2D(gl.d);
  }
  return gl.path2d;
}

function resolvePaperInk(ink: string, fountain: boolean): string {
  return resolvePaperInkColor(ink, fountain);
}

interface ScreenGlyph {
  ink: string;
  path: Path2D;
  clip?: ClipRect;
}

const screenGlyphCache = new Map<string, ScreenGlyph[]>();

/**
 * Bake each compiled formula glyph into its OWN 1x positive-scale screen-space Path2D.
 *
 * Why per-glyph Path2D in 1x positive screen space:
 * 1. @napi-rs/canvas / Skia clips Canvas2D `shadowBlur` to each glyph's tight local bbox
 *    whenever the CTM has a tiny scale (~0.03) or negative Y-flip (`scale(1, -1)`), causing
 *    hard rectangular sticker boxes behind glowing formulas. Pre-transforming glyphs into 1x
 *    positive screen space via `new Path2D()` + `addPath` eliminates those clipping boxes (0 cliffs).
 * 2. @napi-rs/canvas `Path2D.addPath(other, matrix)` connects consecutive paths on a non-empty
 *    target `Path2D` with stray diagonal hairlines/wedges, so EVERY glyph MUST receive its own
 *    fresh empty `new Path2D()` before calling `addPath` (0 stray pixels vs reference).
 * 3. For glyphs clipped by a nested `<svg>` viewport (e.g. MathJax 1.5x stretchy extenders),
 *    we intersect the screen-space Path2D with the viewport rect via Skia `Path2D.op(..., 1)`
 *    when available so `shadowBlur` glows smoothly in all directions without hard clip edges,
 *    falling back to Canvas2D `clip()` otherwise.
 */
function getScreenGlyphs(
  latex: string,
  compiled: CompiledTex,
  size: number,
  align: 'left' | 'center' | 'right',
  baseColor: string,
  fountain: boolean,
): ScreenGlyph[] {
  const key = `${latex}\0${size}\0${align}\0${baseColor}\0${fountain ? 1 : 0}`;
  const hit = screenGlyphCache.get(key);
  if (hit) return hit;

  if (typeof Path2D === 'undefined') {
    throw new Error('Path2D is not available on globalThis; register Canvas Path2D before calling paintTex.');
  }

  const emScale = size / 1000;
  const alignFactor = align === 'left' ? 0 : align === 'right' ? 1 : 0.5;
  const anchorX = compiled.vbX + compiled.vbW * alignFactor;
  const anchorY = compiled.vbY + compiled.vbH * 0.5;

  const baked: ScreenGlyph[] = [];
  for (const gl of compiled.glyphs) {
    const ink = resolvePaperInk(gl.color ?? baseColor, fountain);
    const path = new Path2D();
    const [m0, m1, m2, m3, m4, m5] = gl.m;
    if (gl.isBar) {
      const x0 = gl.rx;
      const y0 = gl.ry;
      const x1 = gl.rx + gl.rw;
      const y1 = gl.ry + gl.rh;
      const [p0x, p0y] = applyMat(gl.m, x0, y0);
      const [p1x, p1y] = applyMat(gl.m, x1, y0);
      const [p2x, p2y] = applyMat(gl.m, x1, y1);
      const [p3x, p3y] = applyMat(gl.m, x0, y1);
      path.moveTo((p0x - anchorX) * emScale, (p0y - anchorY) * emScale);
      path.lineTo((p1x - anchorX) * emScale, (p1y - anchorY) * emScale);
      path.lineTo((p2x - anchorX) * emScale, (p2y - anchorY) * emScale);
      path.lineTo((p3x - anchorX) * emScale, (p3y - anchorY) * emScale);
      path.closePath();
    } else {
      path.addPath(getPath2D(gl), {
        a: emScale * m0,
        b: emScale * m1,
        c: emScale * m2,
        d: emScale * m3,
        e: (m4 - anchorX) * emScale,
        f: (m5 - anchorY) * emScale,
      });
    }
    let outPath = path;
    let clip: ClipRect | undefined;
    if (gl.clip) {
      const cx0 = (gl.clip[0] - anchorX) * emScale;
      const cy0 = (gl.clip[1] - anchorY) * emScale;
      const cw = (gl.clip[2] - gl.clip[0]) * emScale;
      const ch = (gl.clip[3] - gl.clip[1]) * emScale;
      const skiaPath = path as Path2D & {op?: (other: Path2D, op: number) => Path2D};
      if (typeof skiaPath.op === 'function') {
        const clipPath = new Path2D();
        clipPath.rect(cx0, cy0, cw, ch);
        outPath = skiaPath.op(clipPath, 1 /* SkPathOp::Intersect */);
      } else {
        clip = [cx0, cy0, cw, ch];
      }
    }
    baked.push({ink, path: outPath, clip});
  }

  if (screenGlyphCache.size >= 2048) screenGlyphCache.clear();
  screenGlyphCache.set(key, baked);
  return baked;
}

export function paintTex(g: CanvasRenderingContext2D, m: Tex, onPaper = false): void {
  const alpha = g.globalAlpha * clamp(m.a);
  const write = clamp(m.write);
  if (alpha <= 0 || write <= 0 || !m.latex) return;

  const fountain = m.ink === 'fountain' || onPaper;
  const compiled = compileTex(m.latex);

  if (write >= 1) {
    const glyphs = getScreenGlyphs(m.latex, compiled, m.size, m.align, m.color, fountain);
    g.save();
    if (fountain) g.globalCompositeOperation = 'multiply';
    g.translate(m.x, m.y);
    g.globalAlpha = alpha;
    const hasGlow = Boolean(m.glow && m.glow > 0 && !fountain);
    let lastInk = '';
    if (hasGlow) g.shadowBlur = m.glow!;
    for (const {ink, path, clip} of glyphs) {
      if (ink !== lastInk) {
        g.fillStyle = ink;
        if (hasGlow) g.shadowColor = ink;
        lastInk = ink;
      }
      if (clip) {
        g.save();
        g.beginPath();
        g.rect(clip[0], clip[1], clip[2], clip[3]);
        g.clip();
        g.fill(path);
        g.restore();
      } else {
        g.fill(path);
      }
    }
    if (hasGlow) g.shadowBlur = 0;
    g.restore();
    return;
  }

  const emScale = m.size / 1000;
  const alignFactor = m.align === 'left' ? 0 : m.align === 'right' ? 1 : 0.5;
  const anchorX = compiled.vbX + compiled.vbW * alignFactor;
  const anchorY = compiled.vbY + compiled.vbH * 0.5;

  g.save();
  if (fountain) g.globalCompositeOperation = 'multiply';
  g.translate(m.x, m.y);
  g.scale(emScale, emScale);
  g.translate(-anchorX, -anchorY);

  // 3Blue1Brown / Manim Write (with fountain-pen wet-ink sheen when on archival paper)
  const n = compiled.glyphs.length;
  const lag = Math.min(0.66, Math.max(0, (n - 1) * 0.05));
  const span = Math.max(1e-4, 1 - lag);
  let activeTip: {x: number; y: number; ink: string; k: number} | null = null;

  for (let i = 0; i < n; i++) {
    const start = n > 1 ? (lag * i) / (n - 1) : 0;
    const u = clamp((write - start) / span);
    if (u <= 0) continue;

    const gl = compiled.glyphs[i];
    const ink = resolvePaperInk(gl.color ?? m.color, fountain);
    g.save();
    if (gl.clip) {
      g.beginPath();
      g.rect(gl.clip[0], gl.clip[1], gl.clip[2] - gl.clip[0], gl.clip[3] - gl.clip[1]);
      g.clip();
    }
    g.transform(gl.m[0], gl.m[1], gl.m[2], gl.m[3], gl.m[4], gl.m[5]);

    if (gl.isBar) {
      const barT = ease(u);
      g.globalAlpha = alpha;
      g.fillStyle = ink;
      g.fillRect(gl.rx, gl.ry, gl.rw * barT, gl.rh);
      if (fountain && u > 0.05 && u < 0.92) {
        const [bx, by] = applyMat(gl.m, gl.rx + gl.rw * barT, gl.ry + gl.rh * 0.5);
        activeTip = {
          x: m.x + (bx - anchorX) * emScale,
          y: m.y + (by - anchorY) * emScale,
          ink,
          k: Math.sin(u * Math.PI) * alpha,
        };
      }
    } else {
      const p2d = getPath2D(gl);
      const det = Math.abs(gl.m[0] * gl.m[3] - gl.m[1] * gl.m[2]);
      const glyphScale = Math.sqrt(Math.max(1e-8, det));

      const strokeFade = u <= 0.50 ? 1 : 1 - ease(clamp((u - 0.50) / 0.35));
      if (strokeFade > 0) {
        const strokeT = ease(clamp(u / 0.58));
        g.globalAlpha = alpha * strokeFade;
        g.strokeStyle = ink;
        g.lineWidth = (fountain ? 1.95 : 1.65) / Math.max(1e-4, emScale * glyphScale);
        g.lineCap = 'round';
        g.lineJoin = 'round';
        g.setLineDash([gl.perimeter * strokeT, gl.perimeter + 10]);
        g.stroke(p2d);
        g.setLineDash([]);
      }

      if (u > 0.42) {
        const fillT = ease(clamp((u - 0.42) / 0.58));
        g.globalAlpha = alpha * fillT;
        g.fillStyle = ink;
        g.fill(p2d);
      }

      if (fountain && u > 0.06 && u < 0.78) {
        activeTip = {
          x: m.x + (gl.cx - anchorX) * emScale,
          y: m.y + (gl.cy - anchorY) * emScale,
          ink,
          k: Math.sin(clamp((u - 0.06) / 0.72) * Math.PI) * alpha,
        };
      }
    }

    g.setLineDash([]);
    g.restore();
  }

  g.restore();

  // Fleeting wet-ink specular glint at the moving fountain-pen frontier (screen space)
  if (fountain && activeTip && write < 0.98) {
    const endFade = clamp((0.98 - write) / 0.12);
    drawWetInkGlint(g, activeTip.x, activeTip.y, activeTip.ink, activeTip.k * endFade, Math.max(5.5, m.size * 0.16));
  }
}
