import {mix} from '../../stage';
import {mask} from './crop';
import {caption, curve, dog, ellipse, formula, heading, palette as P, trace, type Painter} from './geometry';

export const imageOnlyQuestion: Painter = (g, b) => {
  const paired = b.fade('pairing'), imageOnly = b.fade('imageOnly');
  const cropped = b.fade('crop'), perturbed = b.fade('perturb'), pull = b.fade('pull', .7);
  heading(g, ['纯图增强 · SimCLR View Augment', '摆脱配文 · Image-Only Learning', '高层语义 · Same Semantic Level'],
    imageOnly, b.fade('compare'));
  // Both branches hang from the same balance. The centre below stays free for the hold timer.
  g.path([[928,337],[960,280],[992,337],[928,337]], P.gold, 3, .8, true);
  g.line([461,280,1459,280], P.gloss, 3, .9, false, true);
  for (const x of [461,1459]) g.line([x,280,x,333], P.gloss, 2, .82, false, true);
  formula(g, '?', 960, 207, 66, .45+.55*b.fade('semantic'), P.gold);
  formula(g, 'SimCLR', 461, 380, 40, .35+.65*b.fade('simclr'));
  formula(g, 'CLIP', 1459, 380, 40, .45+.55*paired);

  g.rect([346,435,230,136], P.cyan, 2, 1, true);
  dog(g, 461, 506, .88, false, P.white);
  const branches = .25+.75*b.fade('source');
  for (const side of [-1,1]) {
    const x = 461+side*155, y = 694;
    const fork = (t: number) => curve([461,588],[461,616],[x,594],[x,621],t);
    trace(g, fork, P.cyan, 2.5, branches);
    const zoom = side < 0 ? mix(.65,1.32,cropped) : .67;
    dog(g, x, y+5, zoom, false, side < 0 ? P.white : P.lightCyan,
      branches, side > 0 ? -.31*perturbed : 0);
    if (side < 0) {
      mask(g,x-137,y-70,41,142);
      mask(g,x+96,y-70,41,142);
      mask(g,x-96,y-70,192,16);
      mask(g,x-96,y+54,192,18);
    }
    g.rect([x-96,y-54,192,108], P.cyan, 2, branches, true);
    const dotX = 461+side*mix(155,24,pull);
    g.line([x,y+71,dotX,800], P.cyan, 2, b.fade('views'), false, true);
    g.dot(dotX,800,9,P.cyan,b.fade('views'),true);
  }

  const clip = .28+.72*paired;
  g.rect([1184,459,209,154], P.cyan, 2, clip, true);
  dog(g, 1290, 539, .93, false, P.white, clip);
  g.glass([1485,459,219,154], P.purple, clip);
  formula(g, 'a photo', 1595, 506, 32, clip);
  formula(g, 'of a dog', 1595, 568, 32, clip);
  g.line([1414,536,1464,536], P.green, 3, paired, false, true);
  g.path([[1290,636],[1290,709],[1595,709],[1595,636]], P.green, 2, paired, true);
  g.dot(1442,709,8,P.green,paired,true);
};

export const whyTwoDogsDiffer: Painter = (g, b) => {
  const language = b.fade('language'), bridge = b.fade('bridge', 1.8);
  const cluster = b.fade('cluster', 1.7), rotate = b.fade('rotate');
  heading(g, ['增强局限 · Same Dog Only', '语义拱桥 · Language Bridges Breeds', '高层概念 · Shared Semantic Space'],
    language, b.fade('concept'));
  const left = mix(535,711,cluster), right = mix(1385,1209,cluster), y = 535;
  const gap = b.fade('gap')*(1-bridge);
  g.path([[971,317],[938,408],[965,429],[934,528],[972,548],[942,647],[964,680],[946,746]],
    P.coral, 3, gap*(.5+.5*b.fade('barrier')), true);
  for (const curly of [true,false]) {
    const x = curly ? left : right, ink = curly ? P.cyan : P.gold;
    ellipse(g,x,y,224,139,ink,.58-.36*cluster,2);
    dog(g,x,y,1.28,curly,ink);
    // Satellite views stay attached to their own source through every transformation.
    const views = b.fade('augment');
    for (const side of [-1,1]) {
      const vx = x+side*142, vy = y-side*64;
      dog(g,vx,vy,.47+.09*b.fade('crop'),curly,ink,views*.85,side*.44*rotate);
    }
    caption(g,curly ? '贵宾犬' : '金毛猎犬',x,786,34,b.fade(curly ? 'poodle' : 'retriever'));
  }
  const arch = (t: number) => curve([left,366],[left+100,206],[right-100,206],[right,366],t);
  trace(g,arch,P.purple,4,language,bridge);
  formula(g,'a photo of a dog',960,190,43,language,P.purple);
  ellipse(g,960,y,699,196,P.green,cluster*.82,3);
};
