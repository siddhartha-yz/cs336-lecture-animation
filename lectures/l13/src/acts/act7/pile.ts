import {mix, type Stage} from '../../stage';
import {PALETTE as P} from '../../theme/palette';
import {bracket, label, leaf, legend, pane, reveal, route, type Scene} from './drawing';

export const admission: Scene = (g,b) => {
  legend(g,b,'Common Pile   /   Admission by evidence',[
    ['invert','反转准入规则，默认拒收 · Invert Admission: Default No'],
    ['proof','只收已核实的公版或开放许可作品 · Only Verified Open Rights'],
    ['test','检验开放语料的潜力 · Testing the Open Frontier']
  ],'Common Pile Team, 2025');
  const flip=reveal(b,'invert',105), old=1-.82*flip;
  pane(g,[280,216,370,83],P.blue,'Scrape first',old,32);
  route(g,[[650,257],[1186,257]],reveal(b,'fair',92),P.gloss,old);
  pane(g,[1186,216,416,83],P.purple,'Appeal to fair use',old,32);
  // The pivot closes the direct route. Two evidence paths bypass the
  // closed gate only after each individual work has a verified basis.
  const angle=mix(0,-Math.PI/2,flip);
  g.line([532,405,948,405],P.gloss,2,.68,false,true);
  g.line([961,457,961+129*Math.cos(angle),457+129*Math.sin(angle)],P.gold,7,1,false,true);
  g.dot(961,457,11,P.gold,1,true);
  label(g,'Default = NO',961,502,34,flip);
  label(g,'Submitted works',421,473,30);
  for(let i=0;i<3;i++) leaf(g,306+i*74,338,51,75,i===1?P.green:P.gloss,.9);
  const proof=reveal(b,'proof');
  for(const [i,[name,key]] of [['Public domain','domain'],['Open license','license']].entries()) {
    const y=543+90*i, t=reveal(b,key,66);
    route(g,[[532,408],[631,408],[631,y+31],[731,y+31]],t,P.green,.26+.74*proof);
    pane(g,[732,y,360,62],P.green,name,.25+.75*t,29);
    route(g,[[1093,y+31],[1179,y+31],[1270,551],[1330,551]],t,P.green,.28+.72*t);
  }
  pane(g,[1330,494,276,114],P.green,'Admitted',.25+.75*proof,38);
  bracket(g,1342,644,252,proof);
  label(g,'Unverified',1465,362,29,reveal(b,'reject'));
  g.path([[975,405],[1377,405],[1377,386]],P.coral,2,reveal(b,'reject'),true);
};

// Small typographic silhouettes distinguish the eight kinds of source;
// tile area encodes membership, never a volume share.
function emblem(g:Stage,i:number,x:number,y:number,c:string,a:number) {
  switch(i) {
    case 0:
      g.path([[x-9,y-15],[x-26,y],[x-9,y+15]],c,3,a);
      g.path([[x+9,y-15],[x+26,y],[x+9,y+15]],c,3,a); break;
    case 1:
      g.path([[x-32,y-10],[x,y-26],[x+32,y-10],[x-32,y-10]],c,2,a);
      for(const d of [-21,0,21]) g.line([x+d,y-6,x+d,y+20],c,3,a);
      g.line([x-32,y+24,x+32,y+24],c,2,a); break;
    case 2:
      for(const d of [-23,0,23]) {
        g.line([x,y+17,x+d,y-16],c,2,a);
        g.dot(x+d,y-16,4,c,a);
      }
      g.dot(x,y+17,5,c,a); break;
    case 3: case 4:
      leaf(g,x-20,y-23,40,48,c,a);
      if(i===3) g.line([x-30,y-14,x-30,y+24],c,3,a);
      break;
    case 5:
      g.path([[x-26,y-17],[x+23,y-17],[x+23,y+9],[x-5,y+9],[x-17,y+22],[x-17,y+9],[x-26,y+9],[x-26,y-17]],c,2,a); break;
    case 6:
      g.path([[x-32,y-6],[x,y-23],[x+32,y-6],[x,y+9],[x-32,y-6]],c,2,a);
      g.path([[x-18,y+4],[x-18,y+18],[x,y+23],[x+18,y+18],[x+18,y+4]],c,2,a); break;
    case 7:
      for(const s of [-1,1]) g.path([[x,y-13],[x+26*s,y-22],[x+26*s,y+15],[x,y+24],[x,y-13]],c,2,a);
  }
}

export const collection: Scene = (g,b) => {
  legend(g,b,'Common Pile v0.1   /   Open text',[
    ['gov','政府记录、维基与论文 · Gov Records, Wikis & Papers'],
    ['bytes','逐项核验汇成 8 TB 语料 · 8 TB Strictly Vetted Text'],
    ['names','区分两个语料库 · Common Pile ≠ The Pile']
  ]);
  const sources=[
    ['The Stack v2 code','code'],['Government records','gov'],['Wikis','wiki'],['Open news','news'],
    ['CC academic papers','papers'],['Public forums','forum'],['Educational resources','edu'],['Public-domain books','books']
  ];
  const lock=reveal(b,'assemble',100);
  sources.forEach(([name,cue],i)=>{
    const col=i%4, isBottom=i>=4, t=reveal(b,cue,60);
    const x=254+col*351+(col-1.5)*10*(1-lock);
    const y=(isBottom?427:207)+(isBottom?10:-10)*(1-lock);
    const c=(col+Number(isBottom))%2?P.gold:P.lightCyan;
    g.glass([x,y,325,168],c,.18+.82*t);
    emblem(g,i,x+162.5,y+54,c,.4+.6*t);
    label(g,name,x+162.5,y+119,27,t);
  });
  bracket(g,256,630,1386,.45+.55*lock);
  label(g,'8 TB',598,679,49,reveal(b,'bytes'));
  label(g,'Strictly vetted open text',991,679,36,reveal(b,'bytes'));
  label(g,'Common Pile (2025) ≠ The Pile (2020)',1352,854,24,reveal(b,'names'));
};

export const laundering: Scene = (g,b) => {
  legend(g,b,'Open licenses   /   Inspect the underlying work',[
    ['laundering','提防伪贴开放标签洗白 · Beware License Laundering'],
    ['collection','合集许可不等于单件作品授权 · Collection ≠ Item Rights'],
    ['inspect','逐篇核验原始文档 · Audit Down to Every Work']
  ]);
  const l=reveal(b,'laundering'), sticker=reveal(b,'sticker',75), col=reveal(b,'collection');
  label(g,'License laundering',571,216,35,.3+.7*l);
  label(g,'Collection versus item',1331,216,35,.3+.7*col);
  g.line([954,204,954,701],P.axis,1.5,.8,false,true);
  // The sticker moves onto a document but does not repair its broken chain of title.
  leaf(g,345,286,190,239,P.gloss,1);
  const x=mix(658,578,sticker), y=mix(278,373,sticker);
  pane(g,[x,y,208,70],P.green,'CC-BY',.25+.75*sticker,31);
  route(g,[[x,y+35],[536,y+35]],sticker,P.green,sticker);
  label(g,'Uploader',398,596,31,reveal(b,'owner'));
  label(g,'Rights holder',730,596,31,reveal(b,'owner'));
  g.path([[398,632],[398,656],[538,656]],P.coral,2,l,true);
  g.path([[587,656],[730,656],[730,632]],P.coral,2,l,true);
  g.line([550,666,565,646],P.coral,3,l);
  g.line([562,666,577,646],P.coral,3,l);
  // Lift the outer card to expose the individual leaves in the archive.
  const open=reveal(b,'inspect',82);
  g.glass([1039,362,586,299],P.blue,.3+.7*col);
  for(let i=0;i<3;i++){
    const dx=1090+i*175;
    leaf(g,dx,454,107,137,P.gloss,.24+.76*open);
    g.data([dx+19,611,69,12],P.coral,open);
  }
  const lidY=mix(373,263,open);
  g.glass([1071,lidY,522,98],P.blue,reveal(b,'dolma'));
  label(g,'Hugging Face / Dolma',1332,lidY+31,30,reveal(b,'dolma'));
  label(g,'Permissive dataset card',1332,lidY+73,24,reveal(b,'cover'));
  bracket(g,1040,700,585,reveal(b,'reuse'));
};
