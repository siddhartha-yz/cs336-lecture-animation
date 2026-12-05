import {mix, Stage, type Clock} from '../../stage';
import {caption, dog, formula, heading, palette as P} from './geometry';

// Paint over only the discarded pixels. Both backends composite the same opaque
// rectangles, so a crop passing through a printed line really cuts its glyphs.
export function mask(g: Stage, x: number, y: number, w: number, h: number) {
  if (w > 0 && h > 0) g.items.push({kind: 'rect', box: [x,y,w,h], fill: P.bg, st: 0, a: 1});
}

export const squareCrop = (g: Stage, b: Clock) => {
  const resize = b.fade('resize', 1.5), crop = b.fade('crop', 1.4);
  const half = mix(147, 112, resize), long = half*2.12;
  const left = 555, right = 1360, y = 498;
  heading(g, ['短边缩放 · Resize Short Edge', '居中硬裁 · Center Crop to Square', '边缘代价 · Lost Outer Context'],
    crop, b.fade('document'));

  // Use one uniform scale for both axes before the crop moves the long edges.
  const landscape = .55+.45*b.fade('wide'), document = .55+.45*b.fade('tall');
  const visible = mix(long, half, crop);
  g.rect([left-long, y-half, 2*long, 2*half], P.cyan, 2, landscape, true);
  const ridge = [[-2.1,.65],[-1.45,-.17],[-1.09,.1],[-.67,-.48],[-.30,-.13],
    [.23,-.40],[.65,-.11],[1.2,-.61],[2.1,.30]];
  g.path(ridge.map(([u,v]) => [left+u*half, y+v*half]), P.blue, 3, landscape*.77, true);
  g.dot(left-1.61*half, y-.57*half, half*.13, P.gold, landscape, true);
  dog(g, left, y+.32*half, half/112, false, P.white, landscape);
  mask(g, left-long-3, y-half-3, long-visible+3, 2*half+6);
  mask(g, left+visible, y-half-3, long-visible+3, 2*half+6);
  g.rect([left-visible, y-half, 2*visible, 2*half], P.cyan, 2, landscape, true);

  g.rect([right-half, y-long, 2*half, 2*long], P.purple, 2, document, true);
  // Scale the page and its ink together, then cut it in screen coordinates.
  const page = new Stage(), foreground = new Stage();
  page.camera(half/112, 0, 0, [right,y]);
  const title = ['Learning', 'Transferable', 'Visual', 'Models', 'From', 'Natural', 'Language', 'Supervision'];
  const offsets = [-1.66,-1,-.59,-.19,.21,.61,1,1.66];
  title.forEach((word, i) =>
    formula(page, word, right, y+offsets[i]*112, 26, document));
  mask(foreground, right-half-3, y-long-3, 2*half+6, long-visible+3);
  mask(foreground, right-half-3, y+visible, 2*half+6, long-visible+3);
  foreground.rect([right-half, y-visible, 2*half, 2*visible], P.purple, 2, document, true);

  for (const sign of [-1,1]) {
    const x = left+sign*visible, cutY = y+sign*visible;
    g.line([x,y-half-12,x,y+half+12], P.coral, 3, crop, false, true);
    foreground.line([right-half-12,cutY,right+half+12,cutY], P.coral, 3, crop, false, true);
  }
  // The original tall page remains as a registration outline for the lost text.
  g.rect([right-half-22, y-long-22, 2*half+44, 2*long+44], P.gloss, 1.5, .38*crop, true, true);
  caption(g, '评测预处理', 962, 340, 28, b.fade('evaluation'));
  formula(g, 'bicubic', 962, 423, 35, resize);
  formula(g, '336 / 224 px', 962, 501, 38, b.fade('pixels'), P.gold);
  formula(g, 'ImageNet', left, 748, 35, b.fade('animal'));
  caption(g, '文档', right, 820, 30, b.fade('document'));
  return [g.pose, page.pose, foreground.pose];
};
