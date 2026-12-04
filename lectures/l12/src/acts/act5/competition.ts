import {Clock, Stage, P, anchor, bracket, credit, ease, glass, ink, lead, mix, on, signal, solid,
  travel, until, type Point} from './drawing';

// Competition files, prediction field and official metric:
// https://github.com/openai/mle-bench/tree/main/mlebench/competitions/aerial-cactus-identification
export function kaggle(g: Stage, b: Clock) {
  const data=on(b,'data'), validate=on(b,'validation'), artifact=on(b,'artifact');
  const metric=on(b,'metric'), ranks=on(b,'rank'), spread=on(b,'spread',41);
  ink(g,'MLE-bench',217,144,49,1,'left');
  anchor(g,'75 场真实 Kaggle 竞赛','75 Kaggle Competitions',1700,148,32,
    on(b,'seventyFive')*until(b,'validation'),'right');

  glass(g,[218,217,394,410],P.blue);
  ink(g,'Aerial Cactus',248,266,38,1,'left');
  ink(g,'Identification',248,316,38,1,'left');
  g.line([245,356,584,356],P.blue,1.7);
  for (const [i,file] of ['train/','test/','train.csv'].entries()) {
    const y=410+70*i;
    solid(g,[249,y-6,13,13],i===2?P.gold:P.cyan,mix(.4,1,data));
    ink(g,file,290,y,28,mix(.58,1,data),'left',P.white,'sample');
  }
  ink(g,'75',224,690,57,on(b,'seventyFive'),'left',P.lightCyan,'number');
  ink(g,'competitions',329,694,32,on(b,'seventyFive'),'left');

  glass(g,[724,217,430,169],P.cyan);
  ink(g,'Training script',756,261,38,1,'left');
  ink(g,'fit(X, y)',757,335,31,on(b,'script'),'left',P.white,'sample');
  const read: Point[]=[[625,311],[709,311]];
  lead(g,read,P.lightCyan,mix(.45,1,data));
  signal(g,read,travel(b,'data','features'),P.cyan);
  const down: Point[]=[[939,399],[939,447]];
  lead(g,down,P.gold,mix(.5,1,validate));
  signal(g,down,travel(b,'script','validation'),P.gold);
  glass(g,[790,460,298,69],P.gold,mix(.48,1,validate));
  ink(g,'Validation',939,495,31,mix(.54,1,validate));
  const retry: Point[]=[[775,495],[667,495],[667,360],[708,360]];
  lead(g,retry,P.gold,mix(.40,1,validate));
  signal(g,retry,travel(b,'validation','submit'),P.gold);
  lead(g,[[939,542],[939,575]],P.green,mix(.42,1,on(b,'submit')));
  glass(g,[720,587,438,138],P.green,mix(.5,1,artifact));
  ink(g,'submission.csv',753,629,30,mix(.6,1,artifact),'left',P.white,'sample');
  ink(g,'id,has_cactus',755,684,25,artifact,'left',P.lightCyan,'sample');

  const submit: Point[]=[[1171,647],[1216,647],[1216,314],[1250,314]];
  lead(g,submit,P.green,mix(.38,1,artifact));
  signal(g,submit,travel(b,'submit','metric'),P.green);
  glass(g,[1264,217,435,170],P.green);
  ink(g,'Kaggle metric',1296,262,36,1,'left');
  ink(g,'ROC AUC',1482,337,37,on(b,'rules'),'center',P.green);
  bracket(g,1313,1651,409,-11,metric,P.green);

  ink(g,'MLE-bench rank',1268,468,34,mix(.52,1,ranks),'left');
  ink(g,'Model X',1268,586,32,mix(.38,1,on(b,'model')),'left');
  const upper=mix(587,527,spread), lower=mix(587,671,spread);
  g.line([1462,587,1507,587],P.white,1.8,ranks);
  g.path([[1507,587],[1529,upper],[1571,upper]],P.cyan,2.5,on(b,'harness'),true);
  g.path([[1507,587],[1529,lower],[1571,lower]],P.gold,2.5,on(b,'harness'),true);
  // Score values and exact ranks are unpublished. Only order and separation are drawn.
  g.line([1677,694,1677,501],P.axis,2,ranks,true,true);
  for (const [y,label,color] of [[upper,'A',P.cyan],[lower,'B',P.gold]] as const) {
    solid(g,[1666,y-5,22,10],color,spread);
    // The names enter after the two guides have physically separated.
    ink(g,label,1604,y,25,ease((spread-.40)/.60),'center',color);
  }
  anchor(g,'端到端写代码训模型提交','Code, Train & Submit',718,779,31,
    on(b,'script')*until(b,'harness'));
  anchor(g,'脚手架差异再次主宰排名','Scaffolds Spread Same LM',1698,779,31,
    on(b,'harness'),'right');
  credit(g,'Chan et al., 2024 · MLE-bench',on(b,'mle'));
}
