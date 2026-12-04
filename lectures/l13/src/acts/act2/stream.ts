import {Clock,Stage,P,before,caliper,ease,enter,ink,legend,lock,mix,seed,through,tick} from './engraving';

export function licenseClock(g:Stage,b:Clock) {
  const a=enter(b,'open'),ask=enter(b,'change'),acquired=enter(b,'acquired');
  const fresh=enter(b,'fresh'),closed=enter(b,'restricted');
  const gateX=958,top=224,deck=574;
  // Time runs left to right. A receipt stays with the acquisition on its own
  // side of the date. A subsequent platform-wide change never recolors it.
  g.glass([210,top,606,117],P.green,a);
  ink(g,'Historical posts',513,top+58,40,a);
  g.glass([1098,top,610,117],P.blue,a*(1-closed));
  g.glass([1098,top,610,117],P.orange,a*closed);
  ink(g,'Fresh new posts',1403,top+58,40,a);
  g.line([209,deck,1710,deck],P.lightCyan,2.7,a,true,true);
  g.line([209,deck+12,1710,deck+12],P.blue,1.7,a);
  const colors=[P.blue,P.cyan,P.green];
  // Each rung of a thread is a post with replies, fastened to one publication
  // time. The old threads have immutable x positions and colors.
  for(let i=0;i<5;i++){
    const x=255+i*144, y=420+(i%3)*26,c=colors[i%3];
    g.line([x,deck-4,x,y],c,2,a,false,true);
    g.glass([x-12,y-10,53,20],c,a);
    for(let j=1;j<=1+i%3;j++){
      const yy=y+j*27;
      g.path([[x,yy],[x+25,yy],[x+25,yy+6]],c,1.8,a);
      g.data([x+25,yy,41-4*j,10],c,.85*a);
    }
    seed(g,x,deck,5,P.green,a);
  }
  // The future half is a running conveyor. A batch fades at the edge before
  // its modulo phase wraps. No post teleports and no old post changes license.
  const elapsed=Math.max(0,b.frame-b.row.cues.living);
  for(let i=0;i<5;i++){
    const t=((elapsed/460+i/5+.06)%1),x=1084+t*597;
    const envelope=ease(t/.10)*ease((1-t)/.10),alpha=a*envelope*mix(.52,1,fresh);
    const y=434+(i%2)*41;
    g.line([x,deck-5,x,y+21],P.blue,2,alpha*(1-closed),false,true);
    g.line([x,deck-5,x,y+21],P.orange,2,alpha*closed,false,true);
    g.glass([x-25,y-13,50,25],P.blue,alpha*(1-closed));
    lock(g,x,y,P.orange,alpha*closed,7*(1-closed));
    const reply=alpha*enter(b,'stream');
    g.path([[x,y+44],[x+23,y+44],[x+23,y+52]],P.lightCyan,1.7,reply);
    g.data([x+23,y+48,29,9],P.cyan,.86*reply);
    seed(g,x,deck,5,P.blue,alpha*(1-closed));
    seed(g,x,deck,5,P.orange,alpha*closed);
  }
  const fall=through(b,'site','midway'),close=through(b,'shift','restricted');
  const tip=mix(416,494,fall)+64*close;
  g.glass([gateX-15,150,30,tip-150],P.gold,a);
  g.path([[gateX-15,tip],[gateX+15,tip],[gateX-15,tip+26],[gateX-15,tip]],P.gold,3,a,true);
  g.line([gateX,tip+34,gateX,deck+46],P.gold,2,a,false,true,true);
  ink(g,'License change?',gateX,102,35,enter(b,'student')*before(b,'change'));
  ink(g,'License Change Date',gateX,102,36,ask);
  const prior=enter(b,'prior');
  caliper(g,211,gateX-51,632,a);
  caliper(g,gateX+56,1708,632,a*mix(.41,1,close));
  ink(g,'Under prior license',551,691,33,prior);
  tick(g,779,691,P.green,enter(b,'grant'));
  ink(g,'New restrictions apply',1361,691,33,closed);
  const live=enter(b,'reddit');
  ink(g,'Reddit',212,171,32,live,P.white,'left');
  ink(g,'Every minute',1708,171,30,enter(b,'minute'),P.white,'right');
  const clear=enter(b,'close');
  g.line([1098,739,mix(1098,1708,through(b,'close','crawl')),739],P.orange,2.2,clear,false,true);
  g.line([1708,705,1708,753],P.orange,4.5,clear,false,true);
  ink(g,'Prior grant',551,388,26,acquired*before(b,'fresh'));
  legend(g,b,[['prior','旧条款下旧文仍循旧约 · Prior Snapshot Under Old Terms'],['living','活跃平台每刻生新内容 · New Posts Created Constantly'],['shift','改签条款拧紧未来水龙头 · New Terms Block Fresh Data']]);
}
