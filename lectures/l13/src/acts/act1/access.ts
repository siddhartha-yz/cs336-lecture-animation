import {Clock, Stage, P, bracket, drawRoute, ink, legends, lock, mix, on, packet,
  phase, travel, until, type Ink, type Point} from './drawing';

export function walls(g:Stage,b:Clock) {
  const a=on(b,'opening'), app=on(b,'dynamic'), url=on(b,'url'), auth=on(b,'auth');
  ink(g,'Public crawler',168,115,45,a,'left');
  ink(g,'Reachable content',1748,116,36,on(b,'barriers'),'right');
  const left=168,middle=923,right=1752;
  g.glass([left,179,755,86],P.blue,a);
  ink(g,'1. Dynamic Deep-Web Apps',545,223,37,a);
  g.glass([1007,179,745,86],P.orange,a);
  ink(g,'2. Auth & Paywalls',1380,223,38,a);
  const footing=742;
  // A URL is one incoming address. Different actions in the application lead
  // to different states without adding an independently crawlable document.
  g.path([[left,293],[left,footing],[middle,footing],[middle,293]],P.blue,2,a,true);
  ink(g,'Discord',208,335,35,on(b,'discord'),'left');
  g.glass([204,413,169,77],P.cyan,a);
  ink(g,'URL',289,452,36,a);
  const input:Point[]=[[375,452],[449,452],[486,452]];
  g.path(input,P.cyan,2.6,a,true);
  packet(g,input,phase(b,'crawler',98),P.gold,on(b,'crawler'));
  const actions=[
    {name:'Buttons',y:318,cue:'buttons'},
    {name:'Forms',y:446,cue:'forms'},
    {name:'Scripts',y:574,cue:'scripts'},
  ] as const;
  for(const [i,s] of actions.entries()){
    const show=on(b,s.cue,20), y=s.y;
    const p:Point[]=[[486,452],[513,452],[558,y+27],[596,y+27]];
    g.path(p,P.lightCyan,2.5,a*mix(.55,1,show),true);
    g.glass([602,y-8,250,70],P.blue,a*mix(.56,1,app));
    ink(g,s.name,727,y+27,32,a*mix(.81,1,show));
    packet(g,p,phase(b,'buttons',126,.23*i),P.gold,show);
  }
  g.dot(486,452,8,P.gold,url,true);
  const split=on(b,'content');
  g.path([[471,421],[486,409],[501,421]],P.gold,2.6,split,true);
  ink(g,'Static HTML',213,678,28,on(b,'html')*until(b,'dynamic'),'left');
  ink(g,'Interactive state',213,678,29,app,'left');
  ink(g,'Deep Web',879,677,29,on(b,'deep'),'right');
  g.path([[1007,293],[1007,footing],[right,footing],[right,293]],P.orange,2,a,true);
  // The lock sits in a masonry cross-section; the destination shelves are
  // individually labelled so a paywalled article is distinguishable from a login.
  const barrier=mix(1,.82,auth);
  for(let r=0;r<7;r++){
    const y=316+54*r, offset=(r%2)*20;
    g.data([1071,y,75+offset,36],P.orange,.84*a*barrier);
    g.data([1166+offset,y,89-offset,36],P.coral,.84*a*barrier);
  }
  const nameplate=on(b,'second');
  g.glass([1300,311,403,110],P.orange,a);
  lock(g,1363,359,.71,P.gold,a,mix(.12,1,auth));
  ink(g,'Private access',1433,367,28,a,'left');
  const shelves=[['Facebook / X','facebook'],['LinkedIn','linkedin'],['NYT','times']];
  for(const [i,[name,cue]] of shelves.entries()){
    const y=478+i*76;
    g.line([1305,y+38,1698,y+38],P.orange,2,a,false,true);
    ink(g,name,1330,y,30,on(b,cue,18),'left');
  }
  ink(g,'Platform owners',1698,698,28,on(b,'owners'),'right');
  const shift=travel(b,'second','paywall');
  bracket(g,mix(168,1007,shift),mix(923,1752,shift),766,a);
  // A small stop on the service side, outside the neighbouring label shelves.
  g.line([973,452,1038,452],P.gold,2.5,nameplate,true);
  legends(g,b,[
    ['first','动态应用隐藏于深网中 · Dynamic Apps in Deep Web'],
    ['url','网址不再完整代表内容 · URL ≠ Full Content Spec'],
    ['second','登录付费墙仅限平台自用 · Walled Gardens & Paywalls'],
  ]);
}

function portal(g:Stage,l:number,r:number,top:number,bottom:number,color:Ink,a:number,close:number) {
  const y=474, gap=mix(40,4,close);
  g.path([[l,y-gap],[l,top],[r,top],[r,bottom],[l,bottom],[l,y+gap]],color,3,a,true);
  g.data([l-7,y-gap-20,14,20],color,.88*a);
  g.data([l-7,y+gap,14,20],color,.88*a);
}

export function gates(g:Stage,b:Clock) {
  const a=on(b,'opening'), first=on(b,'first'), second=on(b,'second'), third=on(b,'third');
  ink(g,'Access to a public page',169,113,45,a,'left');
  const rings=[
    {title:'Norms',label:'robots.txt',l:859,r:1750,top:171,bottom:746,c:P.blue,start:first},
    {title:'Technical',label:'Bot defenses',l:964,r:1650,top:259,bottom:660,c:P.gold,start:second},
    {title:'Legal',label:'Copyright licenses',l:1071,r:1548,top:346,bottom:576,c:P.orange,start:third},
  ];
  for(const ring of rings){
    const outline=on(b,'layers');
    const strength=a*mix(.28+.26*outline,1,ring.start);
    portal(g,ring.l,ring.r,ring.top,ring.bottom,ring.c,strength,ring.start);
    ink(g,ring.title,(ring.l+ring.r)/2,ring.top+39,31,a);
    ink(g,ring.label,(ring.l+ring.r)/2,ring.bottom-36,26,ring.start);
  }
  g.glass([1158,424,303,83],P.blue,a);
  ink(g,'Public page',1309,465,33,a);
  const inlet:Point[]=[[797,474],[835,474],[859,474]];
  drawRoute(g,inlet,travel(b,'public','fetch'),P.lightCyan,a);
  packet(g,inlet,phase(b,'fetch',114),P.gold,on(b,'fetch'));
  // The left opening is a cutaway of whichever gate the bracket is measuring.
  // Its contents retire before the next specimen is set into the same opening.
  const x=169,w=613;
  g.path([[x+47,171],[x,171],[x,746],[x+w,746],[x+w,171],[x+w-47,171]],P.lightCyan,2,a,true);
  const norm=a*until(b,'second'), tech=second*until(b,'third');
  ink(g,'/robots.txt',x+39,239,39,on(b,'robots')*norm,'left',P.white,'sample','mono');
  ink(g,'HTTP',x+39,239,41,a*until(b,'robots'),'left');
  ink(g,'Public web',x+39,352,43,a*until(b,'first'),'left');
  ink(g,'No login wall',x+39,447,35,on(b,'login')*until(b,'first'),'left');
  const botRows=[['OAI-SearchBot','listing'],['ClaudeBot','claude']];
  for(const [i,[name,cue]] of botRows.entries()){
    const y=325+i*167;
    g.glass([x+38,y,w-76,127],P.blue,first*norm);
    ink(g,'User-agent:',x+66,y+39,26,on(b,'robots')*norm,'left',P.white,'sample','mono');
    ink(g,name,x+278,y+39,26,on(b,cue,18)*norm,'left',P.white,'sample','mono');
    ink(g,'Disallow:',x+66,y+91,27,on(b,'robots')*norm,'left',P.white,'sample','mono');
    ink(g,'/',x+278,y+91,27,on(b,i?'claude':'disallow',18)*norm,'left',P.white,'sample','mono');
  }
  ink(g,'Voluntary convention',x+40,687,31,on(b,'voluntary')*norm,'left');

  ink(g,'Cloudflare',x+39,239,42,on(b,'cloud',15)*tech,'left');
  for(const [i,[label,cue]] of [['CAPTCHA','captcha'],['IP Block','blocks'],['Rate Limit','limit']].entries()){
    const y=354+110*i, active=on(b,cue,15)*tech;
    ink(g,label,x+40,y,32,tech,'left');
    g.line([x+272,y,x+546,y],P.gold,2.2,tech);
    const xx=x+295+i*95;
    g.data([xx,y-15,22,30],P.gold,.88*active);
  }
  ink(g,'Technical defenses',x+40,687,31,tech,'left');

  ink(g,'Terms of Service',x+39,239,40,third,'left');
  const lawRows=[['Automated scraping','forbid'],['Copyright licenses','copyright']];
  for(const [i,[label,cue]] of lawRows.entries()){
    const y=339+i*154, put=on(b,cue);
    g.glass([x+38,y,w-76,101],P.orange,third);
    ink(g,label,x+73,y+51,31,put,'left');
    if(i===0){
      drawRoute(g,[[x+496,y+35],[x+529,y+68]],put,P.orange,put,3.3);
      drawRoute(g,[[x+529,y+35],[x+496,y+68]],put,P.orange,put,3.3);
    }else{
      ink(g,'?',x+514,y+51,38,put,'center',P.gold);
    }
  }
  ink(g,'Terms over access and use',x+40,687,29,on(b,'terms'),'left');
  const focus=travel(b,'second','cloud')+travel(b,'third','terms');
  const radius=445-110*focus;
  bracket(g,1306-radius,1306+radius,772,a);
  legends(g,b,[
    ['first','首道礼仪防线 robots.txt · Voluntary robots.txt Norms'],
    ['second','技术拦截人机验证与限速 · CAPTCHA, IP & Rate Limits'],
    ['third','服务条款与底层版权许可 · Terms of Service & Rights'],
  ]);
}
