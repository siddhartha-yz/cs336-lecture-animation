import {Clock, Stage, P, anchor, between, bracket, glass, ink, on, pin, route, tile, until,
  type Point} from './apparatus';

function answerMatrix(g: Stage, b: Clock, a: number) {
  if (a<=0) return;
  // All possible letter/key pairs, not measured model predictions.
  const x=1213, y=290, dx=104, dy=83;
  ink(g,'Prediction',1350,193,30,a,P.lightCyan);
  ink(g,'Key',1112,241,26,a,P.gold);
  for(let i=0;i<4;i++){
    ink(g,'ABCD'[i],x+dx*i+40,y-49,30,a);
    ink(g,'ABCD'[i],1112,y+dy*i+33,30,a);
    for(let j=0;j<4;j++){
      const box:[number,number,number,number]=[x+dx*j,y+dy*i,80,66];
      if(i===j) {
        tile(g,box,P.green,a);
        g.path([[box[0]+24,box[1]+34],[box[0]+36,box[1]+45],[box[0]+56,box[1]+22]],P.white,2.8,a,true);
      } else {
        g.rect(box,P.blue,1.4,.76*a,true);
        g.line([box[0]+33,box[1]+33,box[0]+47,box[1]+33],P.lightCyan,1.5,a);
      }
    }
  }
  bracket(g,x,x+3*dx+80,654,14,a);
  ink(g,'letter = key',1409,713,37,a*on(b,'choice'),P.gold,'center','formula');
}

export function gradeLetter(g: Stage, b: Clock) {
  const choice = on(b,'choice'), hard = on(b,'hard'), scope = on(b,'scope');
  const open = on(b,'open'), grade = on(b,'grade'), single = on(b,'single'), chain = on(b,'chain');
  ink(g,'Multiple choice',228,147,49,.8+.2*on(b,'exam'),P.white,'left');
  const matrix=until(b,'grade',25);
  ink(g,'Answer key',1023,123,41,matrix,P.white,'left');
  answerMatrix(g,b,matrix);
  ink(g,'Answer extraction',1023,147,46,grade,P.white,'left');

  // A hard exam can still terminate in exactly one of four discrete slots.
  // The lower open-ended request has no such preprinted answer key.
  const x=236,y=228,w=624;
  g.rect([x,y,w,253],P.blue,2,1,true);
  ink(g,'Answer sheet',x+28,y+47,34,1,P.white,'left');
  ink(g,'A–D',x+w-28,y+47,29,choice,P.lightCyan,'right');
  g.line([x+27,y+85,x+w-27,y+85],P.blue,1.5);
  for(let i=0;i<4;i++){
    const cx=x+88+i*144;
    glass(g,[cx-46,342,92,89],P.cyan);
    ink(g,'ABCD'[i],cx,386,42);
  }
  bracket(g,x+40,x+w-38,453,8,scope);
  ink(g,'Multiple choice ≠ easy',x+10,529,32,hard,P.gold,'left');
  const input = on(b,'user');
  g.path([[245,707],[245,593],[775,593]],P.green,2.4,.65+.35*input,true);
  ink(g,'Open prompt',276,636,28,1,P.lightCyan,'left');
  ink(g,'How is accuracy graded?',276,690,32,input,P.white,'left','sample');
  const root:Point=[756,683];
  for(const end of [[854,618],[873,681],[844,746]] as Point[]){
    route(g,[root,end],P.green,between(b,'user','open'),open);
    pin(g,...end,5.5,P.green,open);
  }

  // The speaker's sampled letter is C. On the longer reply, an exact
  // single-letter parser and a final-answer parser have different outputs.
  const left=1023, right=1695;
  ink(g,'Single token',left,239,31,grade,P.white,'left');
  route(g,[[left+226,239],[1457,239]],P.lightCyan,on(b,'token',38),single);
  g.line([left+226,239,1457,239],P.blue,2.3,grade*(.7+.3*single),true,true);
  glass(g,[1480,198,215,84],P.blue,grade);
  ink(g,'C',1588,240,44,single,P.white,'center','sample');
  ink(g,'Chain of thought',left,337,31,grade,P.white,'left');
  glass(g,[left,385,right-left,95],P.cyan,grade);
  ink(g,'Rationale …',left+28,430,33,chain,P.white,'left','sample');
  ink(g,'Final answer: C',right-27,430,33,chain,P.white,'right','sample');
  const parser=on(b,'parser'), output=on(b,'extract',26);
  const fork:Point=[1360,517];
  g.line([1360,481,1360,517],P.cyan,2,grade*(.65+.35*chain),false,true);
  pin(g,...fork,5,P.cyan,chain);
  const ports=[1172,1543];
  for(const [i,cx] of ports.entries()){
    route(g,[fork,[cx,517],[cx,551]],i?P.green:P.orange,parser,grade*(.58+.42*chain));
    glass(g,[cx-149,570,298,74],i?P.green:P.orange,grade);
    ink(g,i?'Final-letter parser':'Exact-letter parser',cx,607,26,.92*grade);
    g.line([cx,646,cx,674],i?P.green:P.orange,2,parser,true,true);
    ink(g,i?'C':'No match',cx,708,i?41:29,output,i?P.green:P.orange,'center','sample');
  }
  bracket(g,left,right,757,13,parser);
  ink(g,'Compare with answer key',right,811,28,grade*until(b,'parser'),P.lightCyan,'right');
  anchor(g,b,'选择题限制的是题型 · MC Restricts Question Scope',232,813,'scope','open','left',31);
  anchor(g,b,'真实使用鲜见标准考卷 · Real Users Ask Open Prompts',229,812,'open','grade','left',31);
  anchor(g,b,'答案抽取细节敏感度高 · Sensitive to Answer Parsing',1695,821,'parser',undefined,'right',32);
}
