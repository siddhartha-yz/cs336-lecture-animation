import {mix, type Stage} from '../../stage';
import {PALETTE as P} from '../../theme/palette';
import {between, brackets, fork, ink, node, PAGE_H, PAGE_W, solid, term, until, webPage,
  type Painter} from './geometry';

const sampleX = 969, sampleY = 440;

function needle(g: Stage, x: number, tip: number, down: boolean, a: number) {
  const sign = down ? 1 : -1;
  g.path([[x-9,tip-sign*12],[x,tip],[x+9,tip-sign*12]],P.gold,3.5,a,true);
  g.dot(x,tip,4,P.gold,a,true);
}

export const twoReaders: Painter = (g,b) => {
  const teacher = b.fade('teacher',.6), sample = b.fade('sample',.58);
  const distilled = b.fade('faster',.7), ensemble = b.fade('both',.66);
  const dclm = b.fade('dclm',.74);
  const origin = b.fade('teacherOrigin');
  const pair = b.fade('contrast');
  const top = mix(1,.40,pair), bottom = mix(1,.42,origin*(1-pair));
  // The teacher sees only a FineWeb sample. Its judgments are the training input for the fast reader.
  node(g,[247,173,432,145],P.purple,'Nemotron-340B-Instruct','teacher',teacher*top,34);
  g.line([679,246,770,246],P.purple,2.5,b.fade('score')*top,true,true);
  node(g,[773,173,349,145],P.purple,'FineWeb sample','educational judgments',sample*top,36);
  const education = b.fade('education');
  term(g,'教育价值','Educational value',773,124,29,education*top,'left',education);
  g.line([1122,246,1251,246],P.purple,2.5,b.fade('judgments')*mix(.48,1,b.fade('distill'))*top,true,true);
  node(g,[1255,173,397,145],P.cyan,'Small classifier','distilled from judgments',distilled,37);

  const pool = mix(.44,1,distilled);
  for (let i=0;i<5;i++) {
    solid(g,[655+60*i,490,47,64],P.cyan,pool*.40);
    solid(g,[1340+60*i,490,47,64],P.cyan,pool*.40);
  }
  webPage(g,sampleX,sampleY,P.cyan,pool);
  ink(g,'样页',sampleX+PAGE_W-7,sampleY+PAGE_H+45,24,pool,{align:'right',rise:b.intro()});
  const position = between(b,'faster','other');
  const tip = mix(681,sampleX+PAGE_W/2,position);
  g.path([[1454,318],[1454,366],[tip,366],[tip,sampleY-20]],P.cyan,2.5,distilled,true);
  needle(g,tip,sampleY-12,true,distilled);

  node(g,[247,620,365,140],P.blue,'DCLM','positive / negative examples',dclm*bottom,40);
  const lowY = sampleY+PAGE_H+14;
  g.path([[612,690],[tip,690],[tip,lowY+7]],P.blue,2.5,dclm*bottom,true);
  needle(g,tip,lowY,false,dclm);
  const onPage = b.fade('crawl',.65);
  term(g,'全文池','Document pool',1652,622,27,onPage,'right',onPage);
  const both = Math.max(ensemble,b.fade('ensemble')*until(b,'teacher'));
  term(g,'分类器组合','Ensemble',1652,744,33,both,'right',both);
};

function task(g: Stage, label: string, lines: readonly [string,string], a: number) {
  ink(g,label,958,569,31,a,{align:'left',rise:a});
  ink(g,lines[0],958,631,32,a,{align:'left'});
  ink(g,lines[1],958,681,32,a,{align:'left'});
}

export const derivedTasks: Painter = (g,b) => {
  const move = between(b,'third','keep');
  const x = mix(sampleX,250,move), y = mix(sampleY,375,move);
  webPage(g,x,y);
  term(g,'样页','Source page',x,y-52,29,move,'left',move);
  const low = b.fade('low',.68), high = b.fade('high',.68);
  const rephrase = b.fade('rephrase',.55), derived = b.fade('questions',.38);
  const lowLight = mix(1,.20,high), highLight = mix(1,.65,b.fade('synthetic'));
  const enter = b.fade('pretrain',.8);
  fork(g,[590,419],[931,230],P.cyan,low*lowLight);
  fork(g,[590,501],[931,630],P.cyan,high*highLight);
  ink(g,'low score',754,208,29,low*lowLight);
  ink(g,'high score',754,661,29,high*highLight);
  const options = b.fade('keep')*until(b,'low');
  fork(g,[590,419],[738,297],P.green,options);
  fork(g,[590,501],[738,614],P.coral,options*b.fade('discard'));
  ink(g,'keep',810,297,31,options,{color:P.green});
  ink(g,'discard',810,614,31,options*b.fade('discard'),{color:P.coral});
  g.glass([931,128,468,196],P.purple,rephrase*lowLight);
  const write = b.fade('clear',.55)*lowLight;
  term(g,'改写','Rephrase',958,168,31,rephrase*lowLight,'left',rephrase);
  ink(g,'The March crawl archive',958,228,32,write,{align:'left'});
  ink(g,'is available.',958,278,32,write,{align:'left'});

  g.glass([931,530,468,196],P.purple,derived*highLight);
  term(g,'生成任务','Generate tasks',931,784,28,derived*highLight,'left',derived);
  task(g,'问答 · QA',['Which crawl is available?','The March 2018 crawl.'],derived*until(b,'summary',13)*highLight);
  const summary = b.fade('summary',.23)*until(b,'extract',14)*highLight;
  task(g,'摘要 · Summary',['March 2018 crawl','archive released.'],summary);
  const extract = b.fade('extract',.36)*highLight;
  task(g,'要点 · Extraction',['archive  →  March 2018','status  →  available'],extract);

  const train = b.fade('synthetic',.74);
  fork(g,[1399,230],[1492,423],P.purple,train*.50);
  fork(g,[1399,630],[1492,490],P.purple,train);
  node(g,[1494,375,190,163],P.blue,'Pretraining','input',train,30);
  brackets(g,1480,362,218,189,enter);
  const provenance = b.fade('original',.65)*until(b,'pretrain');
  brackets(g,x-16,y-16,PAGE_W+32,PAGE_H+32,provenance);
};
