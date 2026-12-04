import type {Stage} from '../../stage';
import {P, brackets, code, focus, glass, label, mix, on, read, shuttle, solid, source, span, term, wire, type Painter, type Point} from './ink';

function selectedLanguage(g: Stage, a: number) {
  glass(g,[1250,507,376,103],P.blue,a);
  label(g,'D (en)',1438,559,43,a,'center');
}

export const ccnetLanguages: Painter = (g,b) => {
  const english = on(b,'english',54), urdu = on(b,'urdu',38);
  const pipeline = on(b,'pipeline',60), norm = on(b,'normalize',45);
  const merged = on(b,'normalize',84,25), classify = on(b,'fastText',62);
  const select = on(b,'target',80);
  label(g,'CCNet',272,147,51);
  term(g,'段落去重','Paragraph deduplication',277,216,33,focus(pipeline));
  const rows = ['significant coverage','Terms of use','TERMS OF USE','reliable sources'];
  const colors = [P.blue,P.cyan,P.cyan,P.blue];
  for (const [i,sample] of rows.entries()) {
    const y = 289+i*94;
    // The address of every paragraph is fixed. The duplicate's contents travel
    // to their canonical row while the old address remains an empty outline.
    g.rect([274,y,493,72],P.blue,2,.65,true);
    const duplicate = i===2;
    const yInk = duplicate ? y-94*merged : y;
    const alpha = duplicate ? 1-merged : i===1 ? 1 : focus(1-merged);
    const folding=on(b,'normalize',24,12)*(1-on(b,'normalize',27,101));
    const letters = duplicate ? alpha*(1-on(b,'normalize',44,17)) : i===1 ? 1-folding : alpha;
    glass(g,[274,yInk,493,72],colors[i],alpha);
    if(i===1 || duplicate) {
      code(g,sample,302,yInk+36,28,(1-norm)*letters);
      code(g,'terms of use',302,yInk+36,28,norm*letters);
    } else {
      label(g,sample,302,yInk+36,36,alpha);
    }
  }
  brackets(g,251,360,538,206,on(b,'repeated',28)*(1-merged));
  term(g,'语种','Language',865,216,35,focus(english));
  label(g,'fastText',865,660,36,classify);
  const toUrdu = urdu*(1-select);
  const yNeedle = mix(325,449,toUrdu);
  for (const [i,name] of ['English','Urdu'].entries()) {
    const y=325+124*i, a=focus(i?toUrdu:1-toUrdu);
    label(g,name,924,y,40,a);
    code(g,i?'ur':'en',1174,y,26,a,'right');
    g.line([902,y+48,1210,y+48],P.axis,1);
  }
  solid(g,[864,yNeedle-13,22,26],P.green);
  // Only material identified as English enters this set. The Urdu needle
  // illustrated a different selectable target before this pass.
  const port: Point = [1211,325], outlet: Point = [1438,486];
  wire(g,port,outlet,P.green,select,select);
  shuttle(g,port,outlet,select,P.green);
  selectedLanguage(g,select);
  g.rect([1250,693,376,85],P.gold,2,focus(on(b,'question')),true,true);
  label(g,'quality',1250,653,32,focus(on(b,'question')));
  const pass = span(b,'right','fewer');
  shuttle(g,[777,325],[853,325],pass,P.green);
};

const tokens = ['a','page','need','never','have','appeared','in','Wikipedia'];
const tokenX = (i: number) => 271+172*i;

export const wikiReference: Painter = (g,b) => {
  const wiki = on(b,'wiki',36), train = on(b,'train',65), five = read(b,'five');
  const docs = on(b,'document',57), rank = span(b,'score','web');
  const compare = on(b,'bert',58)*(1-on(b,'resemblance',28)), better = read(b,'better');
  // Wikipedia trains KenLM. The moving window below belongs to the NEW text.
  glass(g,[270,158,404,98],P.cyan);
  term(g,'百科参照','Wikipedia reference',274,107,30,wiki);
  label(g,'Wikipedia',472,207,48,1,'center');
  wire(g,[674,207],[873,207],P.cyan,focus(wiki),on(b,'reference',75));
  shuttle(g,[674,207],[873,207],train,P.cyan);
  glass(g,[874,158,359,98],P.blue,focus(train));
  label(g,'KenLM',1054,207,48,focus(train),'center');
  term(g,'五元模型','Five-gram model',1270,207,31,five);
  const tape = on(b,'train',49);
  // A short stretch of the signed narration is the scored string here.
  // Four context words and one prediction advance together at each word.
  const cursor = on(b,'appeared',27)+on(b,'in',11)+on(b,'wikiWord',19);
  for (const [i,word] of tokens.entries()) {
    const active = Math.min(1,Math.max(0,i-cursor+1),Math.max(0,cursor+5-i));
    const a = tape*focus(active);
    glass(g,[tokenX(i),344,151,91],P.cyan,a);
    const size=word==='Wikipedia'?25:word==='appeared'?28:32;
    label(g,word,tokenX(i)+75.5,389,size,a,'center');
  }
  const windowX = tokenX(cursor);
  // The top and bottom hooks run in the tape margins. Even mid-step the
  // moving window never strokes through the word it is passing.
  for (const [x,direction] of [[windowX-11,1],[windowX+4*172+162,-1]]) {
    g.path([[x,333],[x,319],[x+22*direction,319]],P.gold,3,five,true);
    g.path([[x,446],[x,460],[x+22*direction,460]],P.gold,3,five,true);
  }
  g.path([[windowX,482],[windowX,500],[windowX+3*172+151,500],[windowX+3*172+151,482]],P.cyan,2,five,true);
  solid(g,[windowX+4*172+35,493,82,14],P.gold,five);
  const conditional=five*(1-on(b,'document',34,-28));
  g.line([604,501,604,561],P.cyan,2,conditional,false,true);
  glass(g,[490,563,659,94],P.blue,conditional);
  label(g,'P (w₅ | w₁, w₂, w₃, w₄)',819,610,44,conditional,'center');
  const rankInk = docs*(1-on(b,'bert',28,-34)+on(b,'resemblance',44,34));
  label(g,'document',293,550,30,rankInk);
  label(g,'KenLM · perplexity',1115,550,32,rankInk);
  const order = [2,0,1];
  for (const [i,dest] of order.entries()) {
    const y=609+68*i, toY=609+68*dest;
    const a=rankInk*focus(1-rank+rank*(dest===0?1:0));
    label(g,['d₁','d₂','d₃'][i],327,y,37,a);
    const start: Point=[413,y], end: Point=[1049,toY];
    wire(g,start,end,dest===0?P.green:P.blue,a,rank);
    shuttle(g,start,end,rank,P.gold,rankInk);
    solid(g,[mix(413,1049,rank)-16,mix(y,toY,rank*rank*(3-2*rank))-8,32,16],
      dest===0?P.green:P.blue,a);
    if(dest===0) shuttle(g,start,end,span(b,'resemblance','guide'),P.green,rankInk);
  }
  for (const [i,name] of ['d₂','d₃','d₁'].entries())
    label(g,name,1107,609+68*i,36,rankInk*rank*focus(i===0?1:0));
  label(g,'lower',1240,609,33,rankInk*rank);
  label(g,'higher',1240,745,33,rankInk*rank);
  selectedLanguage(g,1-on(b,'train',49));

  label(g,'BERT',280,655,47,compare);
  glass(g,[500,598,407,116],P.green,compare);
  label(g,'CCNet',703,656,50,compare,'center');
  label(g,'>',994,656,68,better*compare,'center',P.gold);
  glass(g,[1083,598,501,116],P.cyan,compare);
  label(g,'Wikipedia',1333,656,50,compare,'center');
  source(g,'Wenzek et al., 2019',1584,776,compare);
};
