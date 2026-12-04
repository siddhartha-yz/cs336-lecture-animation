import {PALETTE as P} from '../../theme/palette';
import {between, folio, headings, latin, span, trace, type Painter} from './drawing';

export const ruleInstead: Painter = (g, b) => {
  headings(g, b, [
    ['routes', '跳过社交点赞与打分模型', 'No Upvotes, No Scoring LM'],
    ['raw', '面对浑浊的原始网页抓取', 'Raw Crawl Mostly Junk'],
    ['ask', 'C4 凭何雕琢出清洁语料？', 'How Did C4 Clean the Crawl?'],
  ]);
  const a = b.fade('routes'), ask = b.fade('ask', .7);
  // The full signed question is wider than the subtitle track at caption size.
  // The comma splits the subtitles. This independently sized plaque retains the whole question.
  g.rect([155, 149, 1610, 71], P.gold, 1.8, ask, true);
  g.text(b.row.prompt ?? '', 960, 184, 27, 'question', {a: ask});
  const top = 249, height = 229;
  const votes = b.fade('votes'), model = b.fade('model'), c4 = b.fade('c4');
  const noVotes = b.fade('noVotes', .75), noModel = b.fade('noModel', .75);
  g.glass([245, top, 398, height], P.blue, a * (1 - .77 * noVotes));
  g.glass([756, top, 408, height], P.green, a * (1 - .77 * noModel));
  const google = b.fade('google');
  g.rect([1277, top, 398, height], P.gold, 2.5, a * (.18 + .22 * google + .60 * c4), true);
  latin(g, 'Reddit upvotes', 444, 329, 35, votes);
  latin(g, 'Wikipedia 5-gram LM', 960, 329, 32, model);
  latin(g, 'Google T5 · 2019', 1476, 329, 32, b.fade('t5'));
  latin(g, 'C4', 1476, 414, 55, c4);

  const y = 409;
  for (let i = 0; i < 3; i++) {
    const x = 376 + 68 * i;
    g.path([[x - 18, y + 9], [x, y - 10], [x + 18, y + 9]], P.lightCyan, 3.2, votes * (1 - .72 * noVotes));
  }
  for (let i = 0; i < 5; i++) g.data([819 + 60 * i, y - 15, 42, 30], P.green, .86 * model * (1 - .72 * noModel));
  span(g, 819, 1101, 451, 10, model, 1 - .8 * noModel);

  const junk = b.fade('junk');
  folio(g, 254, 554, 112, 159, P.gloss, a * (.32 + .68 * junk), [.26, .93, .46, .76]);
  folio(g, 393, 578, 99, 135, P.blue, a * (.32 + .68 * junk), [.81, .34, .97]);
  latin(g, 'Raw Common Crawl', 387, 753, 30, b.fade('raw'));
  trace(g, [[525, 627], [844, 627]], between(b, 'raw', 'refuse'), P.gloss, 1, true, 2.6);
  // Disconnected terminals leave the relationship open until the next shot.
  trace(g, [[444, 499], [444, 523], [676, 523], [676, 567]], noVotes, P.blue, .7);
  trace(g, [[960, 499], [960, 544]], noModel, P.green, .7);
  g.text('?', 960, 639, 104, 'question', {color: P.gold, a: ask, font: 'math'});
  trace(g, [[1048, 627], [1476, 627], [1476, 501]], between(b, 'carve', 'snapshot'), P.gold, .88, true);
  latin(g, 'How did C4 clean Common Crawl with zero models & zero upvotes?',
    1110, 755, 29, b.fade('transparent', .8));
  // The master freezes this pose and paints its single centered timer at y=831 during the hold.
};
