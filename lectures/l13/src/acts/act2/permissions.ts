import {Clock,Stage,P,before,caliper,curve,ease,enter,ink,legend,mix,pulse,seed,through} from './engraving';

export function passages(g:Stage,b:Clock) {
  const a=enter(b,'open'),paths=enter(b,'paths'),license=enter(b,'license'),fair=enter(b,'fair');
  const open=enter(b,'commonsYear'),paid=enter(b,'paid');
  // A single work reaches a fork. A license has an issuer and a scope. Only
  // its left branch opens a second fork for voluntary grants and paid deals.
  g.glass([676,169,568,82],P.orange,a);
  ink(g,'Copyrighted work',960,210,41,a);
  g.path([[960,251],[960,280],[599,280],[599,311]],P.lightCyan,3,a,true);
  g.path([[960,280],[1477,280],[1477,353]],P.purple,2.4,a,true,true);
  const waiting=enter(b,'web')*before(b,'paths');
  seed(g,960,260+20*through(b,'web','wait'),7,P.gold,waiting);
  const l=license*paths,r=fair*paths;
  g.glass([401,311,396,74],P.cyan,a*mix(.56,1,l));
  ink(g,'Modern web',599,348,36,enter(b,'web')*before(b,'license'));
  ink(g,'Licenses',599,348,39,l);
  g.rect([1279,353,397,180],P.purple,2.5,a*mix(.62,1,r),true,true);
  ink(g,'Public domain',1477,443,34,enter(b,'wait')*before(b,'fair'));
  ink(g,'Fair use',1477,410,39,r);
  ink(g,'§ 107',1477,477,34,r);
  // A contract has only the span the rights holder grants.
  caliper(g,1279,1676,561,r);
  ink(g,'Statutory exception',1477,616,29,r);
  const contract=enter(b,'contract');
  ink(g,'Rights holder',250,211,29,contract*before(b,'commonsYear'),P.white,'left');
  ink(g,'Specified uses',1666,211,29,enter(b,'scope')*before(b,'commonsYear'),P.white,'right');
  // The double rail and suspension cables are the two ways a licensed work
  // travels. Names sit below the deck rather than on the cable paths.
  g.path([[401,348],[246,348],[246,641],[320,641]],P.gold,2.5,a*mix(.6,1,paid),true);
  g.line([246,487,319,487],P.green,2.8,a,false,true);
  const left=320,right=1120;
  const awaiting=enter(b,'wait')*before(b,'paths');
  ink(g,'Wait decades for expiry?',720,555,34,awaiting);
  seed(g,mix(328,1095,through(b,'web','paths')),638,7,P.gold,enter(b,'web')*before(b,'paths'));
  g.line([left,487,right,487],P.green,4,a*mix(.60,1,open),false,true);
  curve(g,u=>[mix(left,right,u),408+58*4*u*(1-u)],P.green,2.7,a*mix(.64,1,open));
  for(let i=0;i<=10;i++){
    const u=i/10,x=mix(left,right,u),y=408+58*4*u*(1-u);
    g.line([x,y,x,487],P.green,i===0||i===10?3.2:1.6,a*mix(.58,1,open));
  }
  const reuse=enter(b,'free');
  pulse(g,b,'bridge',176,0,u=>[mix(left,right,u),487],P.gold,open);
  pulse(g,b,'free',176,.47,u=>[mix(left,right,u),487],P.green,reuse);
  ink(g,'Creative Commons',320,538,34,enter(b,'commons'),P.white,'left');
  ink(g,'2001',right,538,34,open,P.white,'right','number');
  const platforms=[['Wikipedia','wiki',320],['OpenCourseWare','mit',553],['Khan Academy','khan',855]] as const;
  for(const [name,cue,x] of platforms)ink(g,name,x,592,27,enter(b,cue),P.white,'left');
  g.line([320,638,1120,638],P.gold,2.6,a*mix(.48,1,paid),false,true);
  g.line([320,647,1120,647],P.gold,1.8,a*mix(.48,1,paid),false,true);
  pulse(g,b,'paid',119,.12,u=>[mix(left,right,u),643],P.gold,paid);
  ink(g,'Paid deals',320,698,35,paid,P.white,'left');
  for(const [name,cue,x] of [['Reddit','reddit',548],['Shutterstock','shutter',710],['Stack Overflow','stack',935]] as const)
    ink(g,name,x,698,26,enter(b,cue,15),P.white,'left');
  const widening=through(b,'labs','stack');
  caliper(g,320,mix(1120,1170,widening),747,a);
  // Before either route is spoken the colored deck waits as an unissued grant.
  legend(g,b,[['paths','许可与合理使用双轨并行 · License vs Fair Use Paths'],['commonsYear','知识共享架起开放桥梁 · Creative Commons Bridge'],['paid','巨头亦签付费商业授权 · Paid Platform Licensing Deals']]);
}

function statute(g:Stage,b:Clock,a:number) {
  if(a<=0)return;
  const paper=[212,155,1496,572] as const;
  g.paper([...paper],a);
  ink(g,'§ 107',313,265,83,a,P.bg,'left');
  ink(g,'Limitations on exclusive rights: Fair use',660,269,43,a,P.bg,'left');
  g.line([298,349,1618,349],P.bg,1,a*.75);
  ink(g,'“the purpose and character of the use”',340,440,52,a,P.bg,'left');
  ink(g,'“the nature of the copyrighted work”',340,552,52,a,P.bg,'left');
  ink(g,'17 U.S.C. § 107',1649,681,18,a,P.bg,'right','source');
  // The statute is already readable. A marginal rule locates its two clauses
  // as the voice moves from fair use to the numbered section.
  const ruled=enter(b,'fair')*a,reach=through(b,'section','law');
  g.path([[310,409],[302,409],[302,469+111*reach],[310,469+111*reach]],P.bg,1.5,ruled);
  // The ruler is outside the paper. Neither the initial nor the source is tinted.
  caliper(g,242,1678,750,a);
}

export function fourFactors(g:Stage,b:Clock) {
  const a=enter(b,'open',19);
  const elapsed=b.frame-b.row.cues.crucial;
  const paper=a*(1-ease(elapsed/31));
  statute(g,b,paper);
  const scale=ease((elapsed-15)/36);
  if(scale>0){
    const settled=enter(b,'holistic',76),weigh=enter(b,'weigh',40);
    // A compound balance: the two small beams are themselves suspended from
    // the ends of the large one. Each pan therefore changes the whole system.
    const lift=17*enter(b,'mechanical',54)-29*weigh+12*settled
      +4*enter(b,'education',57)+4*enter(b,'transform',47)-8*enter(b,'commercial',64)
      +6*enter(b,'nature',48)-10*enter(b,'amount',51)+2*enter(b,'market',57)+2*enter(b,'potential',38);
    const top=258;
    g.path([[875,208],[960,151],[1045,208],[875,208]],P.gold,2.7,scale,true);
    g.line([960,208,960,top],P.gold,3.8,scale,false,true);
    g.line([568,top+lift,1352,top-lift],P.lightCyan,5,scale,false,true);
    seed(g,960,top,11,P.gold,scale);
    const colors=[P.cyan,P.purple,P.green,P.orange];
    const terms=['Purpose & Character','Nature of Work','Amount & Substantiality','Market Effect'];
    const cues=['purpose','nature','amount','market'];
    for(let pair=0;pair<2;pair++){
      const mid=568+784*pair,dy=pair?-lift:lift,hinge=top+dy+76;
      const swing=(pair?1:-1)*(9*(1-settled)+8*enter(b,pair?'amount':'purpose')-8*enter(b,pair?'market':'nature'));
      g.line([mid,top+dy,mid,hinge],P.lightCyan,2.6,scale);
      g.line([mid-190,hinge-swing,mid+190,hinge+swing],P.lightCyan,3.1,scale,false,true);
      seed(g,mid,hinge,7,P.gold,scale);
      for(let side=0;side<2;side++){
        const i=2*pair+side,x=mid+(side?190:-190),hook=hinge+(side?swing:-swing);
        const y=hook+139,q=enter(b,cues[i]),c=colors[i];
        g.path([[x-131,y],[x,hook],[x+131,y]],c,2.1,scale,true);
        g.path([[x-143,y],[x-115,y+32],[x+115,y+32],[x+143,y]],c,2.9,scale,true);
        g.glass([x-142,y-6,284,12],c,scale);
        // As the corresponding factor is named, a weight descends onto its pan.
        const yy=y-26-25*(1-q);
        g.data([x-41,yy-12,82,22],c,.87*q);
        ink(g,terms[i],x,y+85,27,scale);
      }
    }
    const span=through(b,'three','holistic');
    caliper(g,mix(346,212,span),mix(1469,1708,span),667,scale);
    ink(g,'Four factors',960,726,37,scale*before(b,'three'));
    ink(g,'Holistic Weighing — Not a 3-of-4 Switch',960,726,37,enter(b,'three')*scale);
  }
  legend(g,b,[['open','版权法第 107 条四要素 · 17 U.S.C. § 107 Four Factors'],['mechanical','综合权衡非机械打勾器 · Holistic, Not Mechanical'],['factors','目的性质取量市场全盘权衡 · Purpose / Nature / Amount / Market']]);
}
