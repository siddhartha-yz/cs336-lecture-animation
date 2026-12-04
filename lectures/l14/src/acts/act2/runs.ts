import {
  type Scene, type Point, Stage, P, between, bracket, ease, glass, head, ink, layer,
  mix, numberOn, packet, since, term, terms, until,
} from './ink';
import {pagePool} from './budget';
import {dclm, experiment, firstRepeat, focusPoint, fullTrace, minimum, resili} from './experiment';

export const epochTurn: Scene = (g, b) => {
  const old = 1 - since(b, 'setup', 54);
  layer(g, old, () => {
    term(g, '词元预算', 'Token budget', until(b, 'setup'));
    const read = between(b, 'long', 'exhaust') - between(b, 'reread', 'again') +
      between(b, 'again', 'outside');
    pagePool(g, {score: 1, cutoff: 1, keep: 1, same: 1, short: 1, long: 1, longRead: read});
  }, 1 - since(b, 'setup', 17));

  layer(g, since(b, 'setup', 65, 16), () => {
    term(g, '训练轮次', 'Epoch', since(b, 'setup', 30, 16) * until(b, 'early'));
    term(g, '评估损失', 'Eval loss', since(b, 'early'));
    // Down to the second observation, down to the observed minimum,
    // then back through the two remaining runs. Never fit a smooth minimum.
    const progress = (between(b, 'early', 'quickly') + between(b, 'another', 'help') +
      between(b, 'eventually', 'turned') + between(b, 'turned', 'up')) / 4;
    experiment(g, {
      model: numberOn(b, 'params'), warcs: numberOn(b, 'warcs'), credit: since(b, 'ryan'),
      blue: {opacity: since(b, 'dclm'), progress, epochs: numberOn(b, 'passSize'),
        reader: since(b, 'onePass') * until(b, 'up')},
    });
    focusPoint(g, minimum, since(b, 'help', 14) * until(b, 'turned'));
  }, since(b, 'setup', 25, 54));
};

export const broaderPool: Scene = (g, b) => {
  terms(g, b, ['宽池', 'Broader pool'], ['首轮容量', 'Tokens per pass'], 'pass');
  const seen = since(b, 'resili'), epochs = numberOn(b, 'passSize');
  const progress = (between(b, 'long', 'lower') + between(b, 'lower', 'best')) / 2;
  experiment(g, {
    model: 1, warcs: 1, blue: fullTrace,
    purple: {opacity: seen, progress, epochs, reader: since(b, 'long') * until(b, 'best')},
  });
  firstRepeat(g, between(b, 'passSize', 'later'), epochs * until(b, 'early'));

  const early = since(b, 'early', 18) * until(b, 'long', 20);
  focusPoint(g, dclm[0], early);
  focusPoint(g, resili[0], early);
  const [ex, ey] = dclm[0], ry = resili[0][1];
  g.path([[ex + 24, ry], [ex + 39, ry], [ex + 39, ey], [ex + 24, ey]], P.gold, 2, early);

  // Horizontal guides compare losses. Their origins retain the *different*
  // token counts of the best blue run and the farthest purple run.
  const [bx, by] = minimum, last = resili.at(-1)!;
  const late = since(b, 'best') * (1 - since(b, 'available', 48));
  focusPoint(g, minimum, late);
  focusPoint(g, last, late);
  g.line([bx + 22, by, 1712, by], P.blue, 1.8, late, false, false, true);
  g.line([last[0] + 22, last[1], 1712, last[1]], P.purple, 1.8, late, false, false, true);
  g.path([[1712, by], [1724, by], [1724, last[1]], [1712, last[1]]], P.gold, 2.5, late);
  head(g, mix(bx, dclm.at(-1)![0], between(b, 'finite', 'returns')), 716,
    since(b, 'finite') * until(b, 'available'), 32);
  focusPoint(g, minimum, since(b, 'available', 48));
};

function selectedPage(g: Stage, x: number, a: number, read: number, text: number, wordX = 77) {
  glass(g, [x, 249, 677, 398], P.blue, a);
  ink(g, 'Page', x + 50, 314, 33, text, P.white, 'left');
  g.line([x + 49, 370, x + 628, 370], P.blue, 1.5, a);
  ink(g, 'The quick brown fox', x + 49, 440, 46, text, P.white, 'left', 'sample');
  ink(g, 'jumps over the lazy dog.', x + 49, 517, 46, text, P.white, 'left', 'sample');
  head(g, x + wordX, 575, read, 54);
}

export const confidenceAndCost: Scene = (g, b) => {
  const lift = between(b, 'each', 'run'), ledger = since(b, 'each', 72, 24);
  const pages = since(b, 'recipe', 74);
  layer(g, 1 - since(b, 'each', 72), () => {
    experiment(g, {model: 1, warcs: 1, blue: fullTrace, purple: fullTrace});
  }, 1 - since(b, 'each', 21));
  layer(g, 1 - pages, () => terms(g, b, ['单次运行', 'Single run'], ['重复测量', 'Replicate'], 'repeat'));
  layer(g, (1 - pages) * ledger, () => {
    glass(g, [216, 233, 649, 438], P.blue);
    ink(g, 'DCLM', 262, 289, 44, 1, P.white, 'left');
    ink(g, 'd512 · 157M', 817, 289, 29, 1, P.white, 'right', 'number');
    ink(g, 'one training run', 540, 598, 39, since(b, 'run'));

    const repeat = since(b, 'repeat'), possible = .18 + .82 * repeat;
    const slots = [252, 489];
    slots.forEach((y, i) => {
      const imagined = since(b, i ? 'uncertainty' : 'repeat') * until(b, 'stable');
      g.rect([1132, y, 560, 155], P.blue, 2, .18 + .82 * imagined, true, true);
    });
    ink(g, 'unrun', 1412, 447, 30, repeat);
    const compare: Point[] = [[865, 450], [963, 450], [1041, 335], [1112, 335]];
    g.path(compare, P.blue, 1.8, possible, true, true);
    g.path([[963, 450], [1041, 566], [1112, 566]], P.blue, 1.8, possible, true, true);
    bracket(g, 1121, 241, 582, 414, since(b, 'cost') * until(b, 'experience'));
  }, since(b, 'each', 25, 72) * (1 - since(b, 'recipe', 24)));
  const [x, y] = minimum;
  const picked: Point = [mix(x, 540, lift), mix(y, 441, lift)];
  const spot = since(b, 'each') * (1 - pages);
  g.dot(...picked, mix(7.8, 27, lift), P.blue, spot, true);
  focusPoint(g, picked, 1 - pages, mix(18 + 6 * between(b, 'dot', 'interval'), 49, lift));

  layer(g, pages, () => {
    const copied = between(b, 'length', 'decision');
    const x2 = mix(913, 1027, copied);
    // Common shelf and identical type baselines survive the copy; the first
    // page never moves. Ink arrives once the second sheet clears the first.
    g.path([[216, 688], [216, 738], [1704, 738], [1704, 688]], P.blue, 2, 1, true);
    g.line([553, 647, 553, 738], P.blue, 2, .7);
    const select = since(b, 'examples');
    const word = 77 + 355 * (between(b, 'examples', 'teacher') - between(b, 'teacher', 'crawl'));
    selectedPage(g, 216, 1, select, since(b, 'recipe', 34, 24), word);
    bracket(g, 204, 237, 701, 422, select * until(b, 'length'));
    const route: Point[] = [[553, 738], [1365, 738]];
    packet(g, route, between(b, 'extend', 'length'), P.gold);
    g.line([1365, 647, 1365, 738], P.blue, 2, .70 * copied);
    const secondInk = ease((copied - .22) / .78);
    selectedPage(g, x2, copied, secondInk, secondInk);
  }, since(b, 'recipe', 28, 74));
};
