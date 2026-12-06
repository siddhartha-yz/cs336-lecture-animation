import {mix} from '../../stage';
import {PALETTE as P} from '../../theme/palette';
import {between, cite, folio, headings, latin, span, trace, type Painter, type Point} from './drawing';

export const lineAndPage: Painter = (g, b) => {
  headings(g, b, [
    ['rules', '规则精准落到每行每页', 'Line & Page Level Rules'],
    ['strip', '标点行长句数清掉导航栏', 'Strip Menus & Boilerplate'],
    ['english', '英语置信门槛高达 0.99', 'English Confidence ≥ 0.99'],
  ]);
  const a = b.fade('rules'), strip = b.fade('strip', .8), remove = b.fade('discard', .9);
  latin(g, 'Crawl page', 450, 235, 39, a);
  folio(g, 240, 301, 417, 415, P.blue, a, []);
  const menu = 'Menu   /   Links';
  latin(g, menu, 294, 374, 30, a * (1 - .78 * strip), 'left');
  trace(g, [[608, 359], [624, 381]], strip, P.coral);
  trace(g, [[608, 381], [624, 359]], strip, P.coral);
  [260, 219, 267].forEach((length, i) => {
    const y = 445 + 48 * i;
    g.line([278, y, 278 + length, y], P.white, 2.8, a);
    g.dot(288 + length, y - 1, 4.5, P.gold, b.fade('stop'), true);
  });
  latin(g, 'Terms of use', 294, 609, 30, a * (1 - .78 * remove), 'left');
  trace(g, [[608, 598], [624, 620]], b.fade('legal'), P.coral);
  trace(g, [[608, 620], [624, 598]], b.fade('legal'), P.coral);
  latin(g, 'Placeholder text', 294, 672, 26, b.fade('placeholder') * .84, 'left');
  trace(g, [[608, 661], [624, 683]], b.fade('placeholder'), P.coral);
  trace(g, [[608, 683], [624, 661]], b.fade('placeholder'), P.coral);
  trace(g, [[238, 301], [214, 301], [214, 716], [238, 716]], remove, P.coral);

  // A side feed connects the page to the four nested decisions without crossing any type.
  const levels = b.fade('levels');
  g.line([685, 505, 740, 505], P.lightCyan, 2, levels);
  g.line([740, 243, 740, 704], P.lightCyan, 2, levels);
  const rows = [
    {y: 198, h: 88, color: P.lightCyan, cue: 'line'},
    {y: 313, h: 207, color: P.blue, cue: 'length'},
    {y: 548, h: 80, color: P.coral, cue: 'discard'},
    {y: 657, h: 95, color: P.green, cue: 'english'},
  ];
  rows.forEach(({y, h, color, cue}) => {
    const t = b.fade(cue, .7), inlet = y + h / 2;
    g.line([740, inlet, 796, inlet], color, 2, a * (.32 + .68 * t), true);
    g.glass([818, y, 862, h], color, a * (.30 + .70 * t));
  });
  latin(g, 'Line ending', 850, 242, 33, a, 'left');
  latin(g, 'Terminal punctuation', 1628, 242, 30, b.fade('line'), 'right');
  latin(g, 'Length test', 850, 352, 31, a, 'left');
  latin(g, 'Words / line', 1255, 352, 28, b.fade('length'));
  latin(g, 'Sentences / page', 1516, 352, 28, b.fade('length'));
  g.line([850, 390, 1644, 390], P.gloss, 1.4, b.fade('length'));
  latin(g, 'T5 paper', 850, 428, 29, b.fade('paper'), 'left');
  g.tex('\\ge 3', 1255, 428, 32, 'formula', {color: P.white, a: b.fade('words')});
  g.tex('\\ge 5', 1516, 428, 32, 'formula', {color: P.white, a: b.fade('sentences')});
  latin(g, 'Course code', 850, 486, 29, b.fade('notes'), 'left');
  g.tex('\\ge 5', 1255, 486, 32, 'formula', {color: P.white, a: b.fade('swap')});
  g.tex('\\ge 3', 1516, 486, 32, 'formula', {color: P.white, a: b.fade('swap')});
  latin(g, 'Drop whole page', 850, 588, 31, a, 'left');
  latin(g, 'Bad words · Boilerplate', 1628, 588, 29, remove, 'right');
  latin(g, 'English confidence', 850, 705, 33, a, 'left');
  g.tex('\\ge 0.99', 1503, 705, 44, 'formula', {color: P.white, a: b.fade('confidence')});
  span(g, 1330, 1662, 783, 12, b.fade('confidence'));
  cite(g, 'Raffel et al., 2019 · C4', a);
};

export const braceCost: Painter = (g, b) => {
  headings(g, b, [
    ['rule', '删花括号本意清前端脚本', 'Drop “{” to Strip JS'],
    ['loss', '花括号规则也排除了源代码', 'Silently Wiped Out Code'],
    ['audit', '成品审计揭露大量专利文献', 'Audit Reveals Patent Bulk'],
  ]);
  const a = b.fade('rule'), brace = b.fade('brace');
  g.glass([243, 206, 820, 88], P.coral, a);
  latin(g, 'Drop any page containing “{”', 653, 250, 38, a);
  const script = b.fade('script'), source = b.fade('source');
  const rows = [419, 639];
  rows.forEach((y, i) => {
    const highlight = i === 0 ? script : source;
    const ink = i === 0 ? P.lightCyan : P.green;
    folio(g, 250, y - 68, 201, 135, ink, a, []);
    latin(g, '{', 299, y, 52, a * (.46 + .54 * highlight));
    [0, 1].forEach(j => g.line([338, y - 13 + 30 * j, 413 - 14 * j, y - 13 + 30 * j], ink, 2.6, a));
    latin(g, i === 0 ? 'JavaScript' : 'Source code', 350, y + 108, 29, a);
    trace(g, [[478, y], [626, y], [677, mix(y, 532, .45)]], b.fade(i === 0 ? 'intent' : 'loss'), ink, 1, true);
  });
  // The lens magnifies a character, but the blade acts on the entire page.
  const lens: Point[] = Array.from({length: 61}, (_, i) => {
    const theta = 2 * Math.PI * i / 60;
    return [796 + 90 * Math.cos(theta), 533 + 90 * Math.sin(theta)];
  });
  trace(g, lens, b.fade('delete', .85), P.coral, a, false, 3);
  g.line([860, 597, 924, 661], P.coral, 7, brace);
  latin(g, '{', 796, 530, 101, brace);
  g.line([926, 390, 926, 545], P.axis, 2, a, false, false, true);
  const blade = mix(397, 526, between(b, 'loss', 'sweep'));
  g.data([910, blade - 12, 32, 24], P.coral, .88 * brace);
  trace(g, [[950, 530], [1006, 530]], b.fade('sweep'), P.coral, 1, false, 3);
  g.path([[1006, 513], [1006, 547]], P.coral, 4, b.fade('sweep'), true);

  const audit = b.fade('audit'), surviving = b.fade('surviving');
  g.glass([1125, 206, 557, 544], P.blue, a * (.21 + .79 * audit));
  latin(g, 'C4 · Surviving domains', 1403, 264, 37, a * (.45 + .55 * audit));
  g.line([1163, 320, 1644, 320], P.gloss, 1.5, audit);
  // Two documented domain families. These specimen strips encode identity, never an invented share.
  [400, 594].forEach((y, i) => {
    const light = b.fade(i === 0 ? 'wiki' : 'patents');
    const ink = i === 0 ? P.lightCyan : P.purple;
    g.glass([1167, y - 33, 470, 119], ink, audit * (.30 + .70 * light));
    latin(g, i === 0 ? 'Wikipedia' : 'Patents', 1203, y + 26, 36, light, 'left');
    if (i === 0) {
      folio(g, 1509, y - 12, 94, 76, ink, surviving);
    } else {
      const x = 1557, cy = y + 25;
      g.rect([x - 29, cy - 22, 56, 44], ink, 2, light);
      g.line([x - 48, cy + 1, x + 46, cy + 1], ink, 1.4, light);
      g.line([x, cy - 37, x, cy + 37], ink, 1.4, light);
      g.dot(x, cy, 6, P.white, light);
    }
  });
  span(g, 1167, 1637, 717, 11, surviving);
  cite(g, 'Dodge et al., 2021', a);
};
