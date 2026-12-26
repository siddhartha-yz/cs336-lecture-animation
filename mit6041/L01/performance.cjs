// Replacement scenes from the two L01 performance cuts. Source time is in seconds.
module.exports = function performance(c, paintTex, seconds) {
const pi=Math.PI, P=String.raw, coral='#ff6572',sky='#68deff',gray='#a3bed0'
const cut=x=>Math.min(1,Math.max(0,x)),mod=(a,m)=>((a%m)+m)%m
function seg(x,y,u,v,k,w=5,p=1){if(p<=0)return;c.strokeStyle=k;c.lineWidth=w;c.beginPath();c.moveTo(x,y);c.lineTo(lerp(x,u,p),lerp(y,v,p));c.stroke()}
function box(x,y,w,h,col,r=0){c.fillStyle=col;c.beginPath();c.roundRect(x,y,w,h,r);c.fill()}
function math(s,x,y,size=60,color=white,write=1){
 if(write>0)paintTex(c,{latex:s,x,y,size,align:'center',color,write,a:cut(8*write)})
}
function words(s,x,y,n,col=white,p=1){
 if(p<=0)return
 c.save(); c.font=n+'px Latin';const w=c.measureText(s).width+16
 c.beginPath();c.rect(x-w/2,y-n,w*p,n*2);c.clip()
 text(s,x,y,n,col);c.restore()
}
function ramp(u){u=cut(u);return u*u*(3-2*u)}
function mixColor(a,b,z){return '#'+[1,3,5].map(i=>Math.round(lerp(parseInt(a.slice(i,i+2),16),parseInt(b.slice(i,i+2),16),cut(z))).toString(16).padStart(2,'0')).join('')}
const black='#101220',white='#fff',gold='#ffd43b',ochre='#d5840e',cyan='#19b5fe',mint='#32dbab',red='#f35e66',ivory='#fff9e5',ink='#172b44';
let t;
const lerp=(a,b,p)=>a+(b-a)*p,sp=(s,d=.65)=>{let a=Math.min(1,Math.max(0,(t-s)/d));return a*a*(3-2*a)};
function at(x,y,r,s,fn){c.save();c.translate(x,y);c.rotate(r);c.scale(s,s);fn();c.restore()}
function show(a,fn){if(a<=0)return;c.save();c.globalAlpha*=a;fn();c.restore()}
function shape(d,k,w=0,edge){let p=new Path2D(d);if(k){c.fillStyle=k;c.fill(p)}if(w){c.lineWidth=w;c.strokeStyle=edge;c.stroke(p)}}
function line(d,col,w=6){shape(d,null,w,col)}
function el(x,y,w,h,col,sw=0,st=black){c.beginPath();c.ellipse(x,y,w,h,0,0,Math.PI*2);if(col){c.fillStyle=col;c.fill()}if(sw){c.strokeStyle=st;c.lineWidth=sw;c.stroke()}}
function text(s,x,y,f,color,font='Latin'){c.textAlign='center';c.textBaseline='middle';c.font=f+'px "'+font+'"';c.fillStyle=color;c.fillText(s,x,y)}
function blink(list){let f=1;for(let v of list)f-=.96*(sp(v,.085)-sp(v+.085,.115));return f}
function eye(x,y,dx,dy,b,rx=31,ry=42){
 el(x,y,rx,b*ry,white,4);if(b<.32)return;
 el(x+dx,y+dy*b,rx*.49,ry*.58*b,black);el(x+dx-4,y+(dy-10)*b,4,5*b,white)
}
function pencil(x,y,r,s=1){
 at(x,y,r,s,()=>{
  shape('M0 0L34 -13H177V13H34Z','#ebbc86',3,black);shape('M0 0L12 -5V5Z',black);
  shape('M34 -13H158V13H34L39 0Z',gold);shape('M36 5H158V13H34Z','#ec9226');shape('M158 -13H172V13H158Z','#ccdae4');
  shape('M172 -13H188Q195 -13 195 -6V6Q195 13 188 13H172Z',red)
 })
}
function coin(point,look){
 const b=blink([29.4,37,48,58.4,91.2,105,108.1,112.7,115.95]);
 at(348,448+9*point,.04+.055*point,1,()=>{
  line('M-94 107Q-169 188 -75 199',gold,17);el(-75,199,19,19,gold);
  el(-15,2,158,176,ochre,5,'#ffda49');
  for(let j=-6;j<=6;j++){let a=j*.213;let x=-15-157*Math.cos(a),y=174*Math.sin(a);line('M'+x+' '+y+'h20','#8d510d',3)}
  el(5,0,159,176,gold,5,'#ffe781');el(5,0,144,160,null,4,ochre);
  c.save();c.setLineDash([3,12]);el(5,0,135,151,null,4,'#e29812');c.restore();
  // The rims and bridge move with the instructor's head.
  line('M-121 -25L-59 -10M42 -8Q52 -15 62 -8',black,8);
  for(let [x,w] of [[-6,53],[108,46]]){el(x,-7,w,53,'#fff2b8',7);eye(x+4,-7,11,look,b,28,36)}
  line('M-44 -77Q-20 -98 8 -89M94 -81Q116 -91 135 -73',black,9);
  line('M15 68Q50 '+(100-18*point)+' 84 58',black,8)
 });
 const x=555+24*point,y=562-61*point;
 line('M449 563Q485 645 '+x+' '+y,gold,18);
 const u=sp(114.1,1.45),ang=3.05+6.4*u;
 const tx=lerp(591,990+69*Math.cos(ang),point),ty=lerp(293,316+161*sp(112.15,.85)+61*Math.sin(ang)*sp(114,.2),point);
 line('M'+(x-(tx-x)*.2)+' '+(y-(ty-y)*.2)+'L'+tx+' '+ty,'#ffc589',11);
 el(tx,ty,10,10,red);el(x,y,23,23,gold,4);
}
function student(x,y,angle,s,dx,dy,surprise,write,mirror=false){
 const b=blink([27.6,34,52.9,79.2,85.3,97,108.77,113.78,119.9,138.6,144.5,160,174.8,201.4,221.6,242,264.3,275.6,285,307.7,313.4,321.76,327.22,331.74])
 at(x,y,angle,s,()=>{
  if(mirror)c.scale(-1,1)
  // Die in three-quarter view. Pips track the planes, eyes track the speaker.
  shape('M-124 -95Q-124 -106 -109 -113L-25 -158Q-12 -164 3 -161L150 -131Q166 -126 166 -110L166 66Q166 80 153 89L80 139Q67 148 51 145L-112 116Q-126 112 -126 98Z','#047ac0',5,'#99eaff');
  shape('M-121 -104L-23 -157Q-13 -162 3 -159L150 -129Q159 -126 158 -121L64 -68Z','#63dcff');
  shape('M-124 -92Q-124 -107 -109 -104L51 -76Q67 -74 67 -56V126Q67 146 48 142L-110 114Q-126 111 -126 98Z',cyan,4,'#c9f5ff');
  line('M66 -68L158 -119','#c9f5ff',4)
  for(const [u,v] of [[92,-31],[116,7],[141,45]])el(u,v,10,15,white)
  for(const [u,v] of [[-43,-119],[73,-118]])el(u,v,18,9,white)
  eye(-81,-4,dx,dy,b,30,41+Math.max(0,surprise)*4);eye(-9,6,dx,dy,b,34,44+Math.max(0,surprise)*5)
  line('M-113 -59Q-89 '+(-73-27*surprise)+' -67 -52 M-39 -51Q-9 '+(-66-34*surprise)+' 15 -36',black,8)
  if(surprise<0)line('M-80 78Q-57 46 -24 79',black,7);else if(surprise>.32)el(-53,72,10,6+10*surprise,black)
  else line('M-78 61Q-58 85 -30 65',black,7)
 });
 if(write!=null && t<200){
  const k=write*94,u=1255+k,v=692+4*Math.sin(write*25);
  line('M'+(x-73)+' '+(y+99)+' Q'+(x-115)+' '+(y+207)+' '+(u+27)+' '+(v-54),cyan,16);
  if(k>0)line('M1255 692l'+k+' 0','#216bb1',5)
  pencil(u,v,-1.18,.74);el(u+23,v-54,23,22,cyan,4)
  line('M'+(x+101)+' '+(y+73)+' q50 92 -23 119',cyan,17);el(x+75,y+191,23,21,cyan,4)
 }
}
function sheet(x,y,theta){
 at(x,y,theta,1,()=>{
  for(const [r,color] of [[-.073,'#56b4ce'],[.052,'#b6e1e9'],[0,ivory]]){
   at(0,0,r,1,()=>shape('M-211 -264L192 -259Q220 -4 218 227Q206 258 176 266L-198 260Q-220 -13 -211 -264Z',color,4,ink))
  }
  shape('M218 222Q210 254 171 267L180 221Z','#ead5ae',3,ink)
  for(let j=0;j<7;j++){let u=-160+50*j;el(u,-236,8,8,ink);line('M'+u+' -236q-2 -50 15 -48','#bcc8d6',6)}
  line('M-160 -193H165','#deb49f',3);
  el(25,0,117,162,null,5,ink);
  text('Ω',-137,-5,68,ink,'DejaVu Serif');
  text('𝐻',25,-77,76,'#0078b7','DejaVu Serif');text('𝑇',25,77,76,'#b46300','DejaVu Serif')
  let p=sp(114.1,1.45);if(p>0){c.beginPath();c.ellipse(25,72,69,61,-.12,3.05,p*6.4+3.05);c.lineWidth=6;c.strokeStyle=red;c.stroke()}
 })
}
function lesson(){
 const p=sp(110.78,.82),w=sp(114.38,1.46),focus=sp(109.92,.42);
 sheet(965,405,-.042);
 at(1460,704,-.055,1,()=>{
  shape('M-231 -48Q-142 -63 -12 -38Q68 -50 185 -49L246 76Q111 73 1 95Q-133 72 -264 71Z',cyan);
  shape('M-229 -58Q-131 -83 -12 -50Q54 -68 177 -67L240 62Q104 60 1 81Q-143 58 -260 57Z',ivory);
  line('M-12 -50L1 77','#9cb7cc',5);
  for(let j=0;j<3;j++){line('M-191 '+(j*24-30)+'l115 7','#9cb7cc',3);line('M29 '+(j*24-26)+'l124 -9','#9cb7cc',3)}

 })
 student(1521-16*w,453+14*w,-.085-.105*w,1.09,-12+6*w,-1+13*w,0,w)
 coin(p,-3+focus*4+sp(112.15,.8)*8)
}
function book(x,y,col,number,rot,extra){
 at(x,y,rot,1,()=>{
  shape('M-186 -142Q-186 -156 -168 -156H170Q189 -156 189 -136V140Q189 162 163 162H-163Q-186 162 -186 136Z',col);
  shape('M-171 115H180Q162 133 180 151H-165Q-193 142 -171 115Z',ivory,4,ink);
  line('M-138 134H166','#bfaf94',3);
  shape('M-170 -152H-134V111H-174Q-184 111 -184 127V-140Z',ink);
  line('M-128 -145V102','#ffffff',3);
  text(number,22,-26,84,black);
  shape('M95 130h42v75l-21 -17 -21 17Z',red)
  if(extra>0)at(12,-146,-.12*extra,1,()=>{
   c.save();c.beginPath();c.rect(-185,-340,377,21+340);c.clip();
   c.translate(0,225*(1-extra));shape('M-140 -201H122L143 -176V10H-140Z',ivory,4,ink)
   shape('M122 -201V-176H143Z','#ceb789');text('?',0,-95,165,ink);c.restore()
  })
 })
}
function visitor(){
 const go=sp(310.45,2.65),extra=sp(318.65,1.22),back=sp(329,2.28),p=go-back;
 const surprise=0,orient=sp(309.83,.33)-sp(328.7,.28);
 const x=lerp(812,1102,p)+148*(1-sp(303.67,1.36)),y=501-58*Math.sin(p*Math.PI);
 show(sp(303.86,.68),()=>book(416,490,cyan,'6.041',-.08,0));
 show(sp(306.48,.68),()=>book(1496,490,mint,'6.431',.067,extra));
 const mirror=orient>.5;
 c.save();c.translate(x,y);c.scale(1-.86*Math.sin(orient*Math.PI),1+.04*Math.sin(orient*Math.PI));c.translate(-x,-y);
 student(x,y,(.1+surprise*.12)*(mirror?1:-1),.88,-12,6-17*extra*orient,surprise,0,mirror)
 if(!mirror){c.translate(2*x,0);c.scale(-1,1)}
 {
  line('M'+(x+67)+' '+(y+80)+'q61 17 54 72',cyan,16)
  pencil(x+126,y+177,-1.36,.85);el(x+134,y+133,21,21,cyan,4)
  line('M'+(x-88)+' '+(y+53)+'q-50 82 -11 109',cyan,16);el(x-95,y+161,20,20,cyan,4)
 }
 c.restore()
}
// All time stamps are on the MIT source clock, 22 s before the master.
function toss(s,d){let q=sp(s,d);return 4*q*(1-q)}
function beside(x,y,s,p=0,gaze=0){at(x,y,0,s,()=>{c.translate(-348,-448);coin(p,gaze)})}
function pupil(x,y,s,mood=0,turn=false,dy=1,tilt=0,dx=-11){
 student(x,y,tilt,s,dx,dy,mood,null,turn)
}
function fan(x,y,s,angle,fade=1){
 show(fade,()=>at(x,y,angle,s,()=>{
  for(let j=-1;j<=1;j++)at(j*88,14*Math.abs(j),j*.21,1,()=>{
   box(-105,-144,210,288,black,14);box(-100,-139,200,278,ivory,11)
   for(let [u,v,r] of [[-72,-105,13],[0,0,42],[72,105,13]]){
    if(j<0)el(u,v,r,r,ink)
    else if(j>0)at(u,v,0,r/40,()=>shape('M0 40C-6 28 -72 -7 -38 -36Q-18 -50 0 -25Q23 -52 41 -34C73 -6 8 30 0 40Z',red))
    else shape('M'+u+' '+(v-r*1.4)+'l'+r+' '+r*1.4+'l-'+r+' '+r*1.4+'l-'+r+' -'+r*1.4+'Z',red)
   }
  })
 }))
}
function mini(x,y,s,col,mouth,flip=false){
 at(x,y,0,s,()=>{
  if(flip)c.scale(-1,1)
  box(-48,-46,96,96,col,16)
  for(let u of [-20,18]){
   el(u,-10,11,15,white);el(u+4,-10,6,9,black)
  }
  line('M-17 20Q0 '+(20+mouth*23)+' 17 20',ink,6)
 })
}
function welcome(){
 let staff=sp(43.35,1.83),a=sp(22.16,.76),intro=1-staff
 const scale=.83+.11*sp(23,1.5)
 const reveal=sp(25.85,1.1),shift=sp(31.7,1.5),go=sp(40.8,1.55)
 // A coin, a hand of cards and a die introduce the experiment without a title slide.
 show(a*intro,()=>beside(lerp(380,306,reveal),455,scale,0,-4))
 show(a*intro,()=>pupil(lerp(1500,1565,reveal),456-45*toss(24,1.3),scale*1.13,0,false,-3,-.09+.15*sp(24,1)))
 fan(960,431-259*reveal,.94-.55*reveal,-.12*(1-reveal),a*intro)
 show(intro,()=>{
  math('6.041',735,420,103,cyan,sp(26.49,.81))
  math('6.431',1185,420,103,mint,sp(27.54,.83))
  words('John Tsitsiklis',960,637,69,white,sp(31.9,1.42))
  seg(825,696,1095,696,gold,4,sp(33.35,.87))
 })
 const head=sp(49.7,1.2),desk=sp(54.45,.56),slide=sp(55.01,1.14),joke=sp(60.34,.76)
 for(let j=0;j<3;j++){
  const appear=sp(44.33+.28*j,.6),a=appear*(1-desk)
  show(a,()=>beside(249+j*199,405+28*(1-appear),.395,0,0))
  show(sp(46.94+j*.34,.66)*(1-desk),()=>mini(1260+j*188,406,1.54,mint,1,true))
 }
 show(1-desk,()=>{
  words('Recitation instructors',464,570,53,sky,sp(45,.95))
  words('TAs',1450,570,59,mint,sp(47.4,.61))
 })
 show(sp(47.34,.76),()=>{
  const xx=960-380*slide
  mini(xx,410-52*head,1.5+1.1*head,gold,1-sp(57,.56))
  words('Head TA',xx,580,48,gold,sp(49.76,.67))
  words('Uzoma',xx,665,70,white,sp(50.5,.71))
 })
 show(desk,()=>{
  seg(760,360,1110,360,white,4,sp(56.15,.72))
  show(sp(56.37,.59)*(1-joke),()=>pupil(1340,366,.88,sp(56.84,.5),false,2,.12*sp(56.5,.6)))
  if(joke>0){c.save();c.setLineDash([14,17]);show(joke,()=>line('M1222 269L1316 221L1486 251L1486 440L1400 494L1222 467Z',gray,4));c.restore()}
 })
}
function marker(x,y,scale,idx){
 at(x,y,-.09,scale,()=>{
  box(-165,-212,330,424,ivory,9);box(-164,-211,328,60,[cyan,mint,gold][idx%3],7)
  for(let i=0;i<5;i++)seg(-140,-107+i*60,139,-107+i*60,'#66869a',3)
  for(let i=0;i<5;i++)seg(-140+i*70,-107,-140+i*70,133,'#66869a',3)
  for(const [i,j,k] of [[0,1,cyan],[2,2,red],[1,0,gold],[3,3,mint]])box(-134+70*i,-101+j*60,58,48,k,3)
 })
}
function lectures(){
 const entry=sp(74.19,.91),split=sp(80.16,1.56),take=sp(83.19,1.6),review=sp(89.2,1.5),flip=sp(102.54,2.87)
 const each=1-sp(78.2,1.3)
 show(each,()=>{
  words('Lectures',960,309,86,sky,entry)
  words('Twice a week',960,478,68,white,sp(76.11,.95))
 })
 show(sp(77.72,1.17)*(1-flip),()=>{
  const x=960-393*split
  at(x,438,-.06,1,()=>{
   box(-255,-268,510,536,'#0b5776',14)
   box(-241,-252,482,504,'#011b34',10)
   for(let i of [-1,1])for(let j of [-1,1])el(228*i,239*j,6,6,white)
   line('M-160 2H-68L115 -124M-68 2L115 125',white,7)
   el(115,-124,15,15,cyan);el(115,125,15,15,gold)
   math('H',171,-124,63,sky);math('T',171,125,63,gold)
  })
  show(split,()=>at(960+357*split,438,.04,1,()=>{
   box(-241,-263,482,526,ivory,6)
   line('M-152 -105H-74L72 -174M-74 -105L72 -33',ink,5)
   math('H',120,-174,51,'#0072bd');math('T',120,-33,51,'#ac4800')
   for(let j=0;j<4;j++)seg(-170,65+j*47,170,65+j*47,'#9db4c8',2)
   if(take>0)line('M-165 52h'+(200*take),ink,5)
   show(sp(82.64,.44)*(1-sp(85,.51)),()=>pencil(-165+200*take,52,-.84,1))
   show(review,()=>{c.beginPath();c.ellipse(2,-106,192,118,0,0,review*2*pi);c.strokeStyle=red;c.lineWidth=6;c.stroke()})
  }))
 })
 show(flip,()=>sheet(lerp(1317,965,flip),438-33*flip,.04-.082*flip))
}
function tutorial(){
 const group=sp(118.81,1.4),active=sp(123,1.13),alone=sp(132.21,1.7),think=sp(139.62,.81)-sp(147.4,1.5),solve=sp(153.75,2.5)
 const open=sp(117.29,1.35)
 show(1-alone,()=>{
  show(group,()=>beside(286,385,.82,0,4))
  fan(1560,405,.77,-.14,group)
 })
 const x=979+104*(1-open),y=301+98*(1-open)
 at(960,635,0,1,()=>{
  shape('M-390 -100Q-168 -138 0 -81Q160 -136 375 -94L454 133Q195 87 0 144Q-239 83 -446 126Z',cyan)
  shape('M-390 -118Q-168 -159 0 -105Q160 -153 375 -111L443 112Q195 67 0 122Q-239 63 -440 106Z',ivory)
  line('M0 -105V120','#a88963',5)
  for(let j=0;j<4;j++)for(let side of [-1,1])seg(62*side,-54+43*j,side*(318+10*j),-64+43*j,'#9eb2c3',3)
  seg(-310,-73,-147,-62,ink,6,active)
  seg(75,8,258,-4,ink,6,solve)
 })
 const pen=sp(122.74,1.1),lift=.56*(sp(126.23,.6)-sp(139.81,.73)),q=sp(148,1.66)
 const u=650+163*active-140*lift+222*q+183*solve,v=560-49*(1-pen)-32*lift+83*q-12*solve
 line('M'+(x+108)+' '+(y+60)+' Q'+(x+204)+' 512 '+(u+30)+' '+(v-72),cyan,18)
 pupil(x,y+12*think,.99+.08*alone,0,false,7,-.04*think+q*.1,lerp(-10,9,q))
 pencil(u,v,-1.48+.27*q,.74);el(u+30,v-70,25,25,cyan,4)

}
function schedule(){
 const collect=sp(174.67,1.44),sort=sp(179.71,2.33)
 show(1-sort,()=>mini(1530,353,2.5,gold,1,true))
 show(1-collect,()=>pupil(414,418,1,0,true,5,-.04))
 for(let j=0;j<3;j++){
  const x=lerp(858+72*j+174*collect,432+j*528,sort),y=lerp(417+40*j,330,sort)
  show(sp(167.16+.54*j,.66),()=>marker(x,y,.92-.3*sort,j))
  for(let i=-1;i<2;i++)show(sp(181.89+.28*j+.13*i,.8),()=>mini(x+104*i,653,.84,[cyan,mint,gold][j],1))
 }
}
function branching(){
 const shift=sp(211.5,1.36),crowd=sp(234.8,1.45),unhappy=sp(237.05,.57)
 const X=505-198*shift
 show(1-sp(234.24,.5),()=>{
  pupil(X,388,.69,0,true)
  function branch(u,v,x,y,beg,end,pct,mood,emphasis){
   const later=u>700
   const a=sp(beg,1.1),cl=mood?mint:coral
   const trace=mood?0:sp(later?226.2:222.3,1.26)
   const dest=x-68
   seg(u,v,dest,y,cl,6,a)
   seg(u,v,dest,y,gold,8,trace)
   const yy=(v+y)/2+(mood?-91:94)
   math(pct,(u+dest)/2,yy,64,mixColor(cl,gold,trace),sp(beg+(later?1.1:1.7),1.05))
   math(mood?'H':'U',x,y,77+6*emphasis,cl,sp(end,.81))
  }
  const half=X+507
  branch(X+156,390,half,185,186.1,190.18,'90\\%',true,0)
  branch(X+156,390,half,565,192.4,195.06,'10\\%',false,sp(198.69,.58))
  const resub=sp(201.24,1.45),pass=sp(205.27,1.64)
  show(resub*(1-shift),()=>{
   marker(1285+138*pass,565-70*pass,.45+.08*toss(208,1.9),0)
   words('Resubmit',1379,758,49,white,sp(201.42,1.14))
   show(pass,()=>mini(1602,441,1.6,gold,1,true))
  })
  branch(half+62,563,half+659,292,212.5,215.18,'90\\%',true,0)
  branch(half+62,563,half+659,704,217.2,219.66,'10\\%',false,0)
 })
 const eqx=lerp(686,1414,crowd),eqy=lerp(787,342,crowd)
 show(1-sp(240.33,1.34),()=>math(P`10\%\times 10\%=1\%`,eqx,eqy,75,gold,sp(229.72,1.85)))
 if(crowd>0){
  const zoom=sp(241.76,2.21)
  for(let j=0;j<100;j++){
   const ix=j%10,iy=Math.floor(j/10),hot=j===67,x=326+ix*68,y=131+iy*68
   const a=sp(235.27+.078*iy+.022*ix,.64)
   show(a,()=>{
    if(!hot||unhappy<1)mini(x,y,.51,mint,1)
    if(hot)show(unhappy,()=>{
     const u=lerp(x,1425,zoom)
     pupil(u,lerp(y,466,zoom),.19+.98*zoom,-1,false,2,.02+.17*sp(245.44,.86))
    })
   })
  }
  show(1-zoom,()=>math('100',1344,545,85,white,sp(235.9,.65)))
 }
}
function integrity(){
 const work=sp(266.67,2),solo=sp(269.54,2.46),no=sp(272.43,.85)-sp(276.35,.68)
 const practice=sp(288,2.8)
 const peer=sp(256.95,1.1)*(1-sp(265.2,1.48))
 const x=960+226*peer
 show(peer,()=>beside(379,409,.76,0,5))
 show(1-work,()=>at(960-100*peer,584,.04,.76,()=>book(0,0,cyan,'6.041',0,0)))
 show(1-sp(256.51,.8),()=>{
  words('Collaboration',534,211,67,sky,sp(252.37,1.24))
  words('Academic honesty',1364,211,67,mint,sp(255.24,1.27))
 })
 show(sp(256.55,1.24),()=>pupil(x,294,.84,0,false,6,-.07))
 show(work,()=>{
  box(651,476,618,290,ivory,5)
  if(solo)seg(700,547,700+368*solo,547,ink,6)

  const move=sp(285.82,1.23),A=sp(288,.82),B=sp(289.06,.8),D=sp(290.14,.93)
  const r=sp(288.82,.24),s=sp(289.86,.28)
  const u=700+368*(solo-move)+338*(A+B+D-r-s),v=547+58*move+55*(r+s)
  const hx=u+87,hy=v-66
  line('M'+(x+83)+' 370Q'+(hx+130)+' 405 '+hx+' '+hy,cyan,16)
  for(const [i,p] of [A,B,D].entries())if(p>0)seg(700,605+55*i,700+338*p,605+55*i,ink,5)
  pencil(u,v,-.65,1.22)
  el(u+87,v-66,28,28,cyan,4)
  show(no,()=>{
   seg(1343,516,1516,708,coral,15,no)
   seg(1343,708,1516,516,coral,15,no)
  })
 })
}
function sequence(list){
 // Centre the short dissolves on topic boundaries; no competing motion in a hold.
 for(let j=0;j<list.length;j++){
  const [start,painter]=list[j],end=list[j+1]?.[0]
  const visible=(j?sp(start-.26,.52):sp(start,.38))*(end?1-sp(end-.26,.52):1)
  show(visible,painter)
 }
}
function intro(){
 sequence([[22,welcome],[63.66,()=>{const q=sp(64.07,2.49);beside(457+213*q,430,.93,0,3);pupil(1470-131*q,440,1.08,0);show(sp(69.42,.92),()=>marker(982,573,.54,1))}],[74.48,lectures],[106.9,lesson],[117.2,tutorial],[163.27,schedule],[185.71,branching],[248.8,integrity],[299,visitor]])
}
// Source seconds. Positions are shared between rolls, coordinate plane, tree, and target.
const Xcol='#24bbff',Ycol='#20dea3',champ='#ffde46',pink='#ff86c7'
const blueSet=['#059bcf','#1671d1','#32c6ff','#0765a2'],greenSet=['#0db787','#18d9aa','#0b997a','#5ae6bb']
function tetra(x,y,r,yaw,pitch,roll,palette,labels=1){
 // A regular tetrahedron; one vertex above the centroid of the opposite face.
 const vs=[[0,1,0],...[0,1,2].map(i=>[Math.sqrt(8)/3*Math.cos(i*2*pi/3),-1/3,Math.sqrt(8)/3*Math.sin(i*2*pi/3)])]
 const turn=(a,b,theta)=>[a*Math.cos(theta)-b*Math.sin(theta),b*Math.cos(theta)+a*Math.sin(theta)]
 const V=vs.map(([u,v,w])=>{
  ;[u,w]=turn(u,w,yaw);[v,w]=turn(v,w,pitch);[u,v]=turn(u,v,roll)
  return [x+r*u,y-r*v,w]
 })
 let tris=V.map((_,i)=>({points:V.filter((_,j)=>i!==j),index:i,depth:-V[i][2]}))
 for(let {points:pts,index,depth} of tris.sort((a,b)=>a.depth-b.depth)){
  if(depth<0)continue
  let color=mixColor(palette[index],"#ffffff",.15*(1-depth))
  let d=pts.map(([a,b],j)=>(j?'L':'M')+a+' '+b).join('')+'Z'
  shape(d,color,4,white)
  const cx=pts.reduce((s,p)=>s+p[0],0)/3,cy=pts.reduce((s,p)=>s+p[1],0)/3
  // Foreshorten the number with its face instead of floating it on top.
  if(depth>.12)show(labels*cut((depth-.12)*6),()=>{
   const p=pts[1],q=pts[2],h=pts[0]
   const a=(q[0]-p[0])/1.63,b=(q[1]-p[1])/1.63
   const u=((q[0]+p[0])/2-h[0])/Math.SQRT2,v=((q[1]+p[1])/2-h[1])/Math.SQRT2
   const sign=a*v-b*u>0?1:-1
   c.save();c.transform(a*sign,b*sign,u,v,cx,cy)
   math(String([4,3,1,2][index]),0,0,.46,white)
   c.restore()
  })
 }
}
function pair(x,y,size,first,second,a=1){
 show(a,()=>{
  const left=String(first),right=String(second)
  math('(',x-size*.98,y,size,white)
  math(left,x-size*.47,y,size,Xcol);math(',',x,y+size*.31,size,white)
  math(right,x+size*.45,y,size,Ycol);math(')',x+size*.98,y,size,white)
 })
}
function brace(x,y,w,col,a){
 if(!a)return
 at(x,y,0,1,()=>{
  const h=w*.5
  show(a,()=>line('M-'+h+' 0 q0 26 34 26 H-40 Q-5 26 0 52 Q5 26 40 26 H'+(h-34)+' q34 0 34 -26',col,4))
 })
}
// Physical objects take over from the introductory characters.
function coinFace(){
 el(432,432,156,188,ochre,4,gold)
 for(let i=-6;i<=6;i++){
  const a=i*.212,x=432-156*Math.cos(a),y=432+188*Math.sin(a)
  seg(x,y,x+21,y,'#a97112',3)
 }
 el(454,432,156,188,gold,4,'#ffe168')
 el(454,432,141,171,null,4,ochre)
 c.save();c.setLineDash([3,11]);el(454,432,129,157,null,4,ochre);c.restore()
 math('H',454,436,142,ink)
}
function dieFace(x,k){
 at(x,442,-.07,k,()=>{
  // Affine bases are shared by adjacent faces, including the pip positions.
  function face(x,y,a,b,d,e,col,pips){
   c.save();c.transform(a,b,d,e,x,y)
   box(0,0,200,200,col,8)
   c.strokeStyle='#c6f3ff';c.lineWidth=3;c.strokeRect(0,0,200,200)
   for(const [u,v] of pips)el(u,v,17,17,'#ffffff')
   c.restore()
  }
  face(-154,-95,.98,.20,.56,-.38,sky,[[52,52],[148,148]])
  face(42,-55,.56,-.38,0,1.08,'#057bb9',[[48,48],[100,100],[152,152]])
  face(-154,-95,.98,.20,0,1.08,cyan,[[100,100]])
 })
}
function rolls(){
 const pick=sp(929.13,1.6),change=sp(935.68,1.47),split=sp(949.88,2.25)
 const unify=sp(959.52,1.52),board=sp(982.45,2.69)
 if(pick<1){
  show(sp(925.68,.55)*(1-pick),()=>coinFace())
  fan(960,443,.97,-.08,sp(926.21,.6)*(1-pick))
 }
 const x=lerp(1480,960,pick)-354*split
 show(sp(927.15,.58)*(1-change),()=>dieFace(x,1.02+.36*pick))
 const spin=sp(938.51,2.27),test=sp(943.03,1.16)
 for(let j=0;j<2;j++){
  const p=sp([974.93,977.08][j],1.42)
  const base=lerp(x,x+708*split,j)
  const xx=lerp(base,1225+j*351,board),yy=lerp(447-68*unify,259,board)
  const height=(toss(943.03,1.16)*.6+toss([974.93,977.08][j],1.42))*129
  const size=lerp(234-60*split,107,board)
  const angle=.49+spin*1.83+test*(2*pi-1.08)+p*(2*pi+(j?1.13:-.08))
  show(change*(j?sp(951.45,1.07):1),()=>{
   const pitch=.42+test*2*pi+p*2*pi
   const yaw=j?angle+1.1:angle
   tetra(xx-62*Math.sin(p*2*pi),yy-height,size,yaw,pitch,(test+p)*2*pi,j?greenSet:blueSet,1-sp(947.23,1.47))
  })
  show(split,()=>words(j?'Second roll':'First roll',xx,lerp(706-125*unify,423,board),56-7*board,j?Ycol:Xcol,sp(j?951.6:950.4,.74)))
 }
 show(1-sp(949.81,.72),()=>{
  show(1-sp(942.94,.78),()=>words('Tetrahedron',960,779,62,white,sp(939.49,.92)))
  for(let i=0;i<4;i++)math(''+(i+1),750+140*i,751,76,champ,sp([944.98,945.34,945.6,946.13][i],.6))
 })
 show(1-sp(982.38,.69),()=>{
  brace(960,651,1066,champ,unify)
  words('One experiment',960,783,66,champ,sp(960.05,1.34))
 })
 if(board>0)show(sp(984.04,1.05),()=>matrix(568,424,151))
}
function matrix(x,y,n){
 const iX=sp(993.03,.64)-sp(1001.93,1),iY=sp(995.23,.72)-sp(1001.93,1)
 const p=sp(997,.85),q=sp(1010.03,.86)
 const shift=sp(1055.93,1.98),both=sp(1031.47,2)-sp(1044.38,.97)
 const path=sp(1120.12,.75)-sp(1140.5,1.45)
 const hold1=toss(1035.8,1.43)+.64*toss(1001,1.85)+toss(1133.77,2.36)
 const hold2=toss(1037.34,1.71)+.64*toss(1014.05,1.31)
 const all=sp(1049.85,.67)-sp(1052.66,1)+sp(1150.41,.45)-sp(1151.82,.91)+sp(1203.28,1)
 const left=x-2*n,top=y-2*n,second=sp(1104.27,.79)-sp(1116.02,.78)
 const merge=sp(1206.2,4.84)
 for(let i=1;i<=4;i++)for(let j=1;j<=4;j++){
  const cx=x+n*(i-2.5),cy=y+n*(2.5-j)
  const right=i===2&&j===3,other=i===3&&j===2
  const inFocus=right?hold1:other?hold2:0
  let col=mixColor('#0c405c','#156d9c',all)
  if(i===2)col=mixColor(col,Xcol,.69*iX)
  if(j===3)col=mixColor(col,Ycol,.62*iY)
  if(i===1)col=mixColor(col,Xcol,.48*second)
  if(right)col=mixColor(col,champ,p*(1-.29*shift*(1-path)))
  if(other)col=mixColor(col,pink,q*(.72+.28*both-.47*shift))
  col=mixColor(col,'#136c9d',merge)
  box(cx-n/2,cy-n/2,n+.6,n+.6,col)
  if(inFocus>0)show(inFocus,()=>{c.strokeStyle=white;c.lineWidth=7;c.strokeRect(cx-n/2+5,cy-n/2+5,n-10,n-10)})
  if(right||other)show(1-merge,()=>math(right?'2,3':'3,2',cx,cy,61,right?black:mixColor(black,'#ffffff',shift),sp(right?997.1:1010.1,2.59)))
 }
 for(let k=0;k<5;k++){
  const a=left+k*n,b=top+k*n
  show(k===0||k===4?1:1-merge,()=>{
   seg(a,top,a,top+4*n,'#bddcec',3)
   seg(left,b,left+4*n,b,'#bddcec',3)
  })
  if(k<4)show(1-merge,()=>{
   math(String(k+1),a+n/2,y+2*n+44,54,Xcol)
   math(String(4-k),x-2*n-51,b+n/2,54,Ycol)
  })
 }
 show(1-merge,()=>{
  words('First roll',x,y+2*n+109,48,Xcol)
  words('Second roll',x-144,top-64,48,Ycol)
 })
}
function table(){
 const move=sp(1056.5,2.12),go=sp(1186.16,2.34),end=sp(1206.2,4.84)
 const x=568-137*move+137*go+302*end,y=424+14*end,n=151
 matrix(x,y,n)
 if(t<1060)show(1-move,()=>{
  const r=sp(1003.14,1.57)
  for(let i=0;i<2;i++){
   const u=1225+i*351,pp=sp(i?995.72:993.14,.81)
   tetra(u,259,107,.49+1.83+2*pi-1.08+2*pi+(i?2.23:-.08),.42,0,i?greenSet:blueSet,0)
   words(i?'Second roll':'First roll',u,423,49,i?Ycol:Xcol)
   math(i?'3':'2',u,526,79,i?Ycol:Xcol,pp)
   math(i?'2':'3',u,629,79,i?Ycol:Xcol,sp(i?1014.78:1013.08,.68))
  }
  seg(1120,479,1120,569,champ,6,r)
  seg(1120,591,1120,672,pink,6,sp(1012.4,.8))
  math(P`4\times4=16`,1398,777,82,white,sp(1049.86,1.88))
 })
 if(t>=1056&&t<1189)show(1-go,()=>tree(x,y,n))
 show(go*(1-end),()=>{
  pair(1353,347,112,2,3)
  words('Finite set',1353,519,64,white,sp(1198.41,1.24))
  math(P`4\times 4=16`,1353,682,79,champ,sp(1203.22,1.31))
 })
}
function tree(x,y,n){
 const phase=sp(1063.94,1.65),begin=sp(1083.5,1.16)
 const a=895,b=1232,e=1590,cy=445
 const focus=sp(1104.29,.58)-sp(1115.61,.75),selected=sp(1120.64,.62)
 const path1=sp(1121.2,.86),path2=sp(1122.12,.75)
 const pulse=toss(1124.24,1.02),leaves=sp(1139.52,1.47)-sp(1151.73,.84)
 const firstResult=sp(1157.91,.72)-sp(1162.06,.86)
 const unite=sp(1164.73,1.54)
 const first=sp(1179.01,.59)-sp(1180.84,.62),second=sp(1181.27,.61)-sp(1183.29,.71)
 // Condense the two projections before unfolding all branches.
 show((1-begin)*phase,()=>{
  const xp=1118,xq=1598,step=sp(1068.77,1.8)
  words('First roll',xp,307,56,Xcol)
  words('Second roll',xq,307,56,Ycol)
  math('2',xp,444,94,Xcol);math('3',xq,444,94,Ycol)
  seg(xp+70,444,xq-85,444,gray,4,step)
  show(step,()=>shape('M1514 444l-27 -12v24Z',gray))
  show(sp(1072.28,1.56),()=>{brace(1358,532,670,gold,1);pair(1358,684,78,2,3)})
 })
 for(let i=0;i<4;i++){
  const y1=149+196*i,draw=sp(1084+i*.28,1.43),op=i===0?1:1-.62*focus
  show(op,()=>{
   seg(a,cy,b,y1,Xcol,5,draw)
   if(i===1){
    seg(a,cy,b,y1,champ,10+6*pulse,path1)
    show(first,()=>seg(a,cy,b,y1,Xcol,14))
   }
   show(draw,()=>el(b,y1,13,13,i===1&&selected>.5?champ:Xcol))
   math(''+(i+1),b-28,y1-49,49,Xcol,sp(1098.39+i*.35,.54))
   for(let j=0;j<4;j++){
    const Y=y1+43*(j-1.5),p=sp(1086.66+.23*i+.21*j,1.34)
    const chosen=i===1&&j===2
    seg(b,y1,e,Y,Ycol,4,p)
    if(chosen){
     seg(b,y1,e,Y,champ,10+6*pulse,path2)
     show(second,()=>seg(b,y1,e,Y,Ycol,14))
    }
    const rad=9+5*leaves
    show(p,()=>el(e,Y,rad,rad,chosen&&path2>.7?champ:Ycol))
    if(i===0)math('1,'+(j+1),e+93,Y,38,white,sp(1112.85+j*.54,.64))
    if(chosen){
     // The leaf and its cell share the same fill. A moving copy would cross other outcomes.
     const match=sp(1130.59,1.07)-sp(1136.18,1.18)
     show(match,()=>box(e+55.5,Y-75.5,151,151,champ))
     math('2,3',e+131,Y,71-10*match,match<.44?champ:'#000000',sp(1127.6,1.94))
    }
   }
  })
 }
 show(begin,()=>el(a,cy,14,14,white))
 show(firstResult,()=>{words('Result',1114,446,50,Xcol);seg(1125,408,1199,365,Xcol,4,firstResult)})
 show(unite,()=>words('Outcome',1745,473,51,champ))
}
function dart(x,y,k){
 at(x,y,-.76,k,()=>{
  shape('M0 0L102 -7V7Z',white)
  box(89,-13,113,26,gold,9)
  for(let j=0;j<7;j++)seg(105+j*11,-12,105+j*11,12,'#996131',3)
  box(202,-6,150,12,white,3)
  shape('M290 0L338 -47H422L383 0L422 47H338Z',red)
  shape('M290 0L338 -47H422L383 0Z','#ff9480')
  seg(296,0,400,0,ivory,4)
 })
}
function target(){
 const move=sp(1237.73,2.31),edge=604,ux=870-288*move,uy=438
 const left=ux-edge/2,base=uy+edge/2,top=uy-edge/2
 const px=left+.58*edge,py=base-.318*edge
 const impact=sp(1222.59,.62),uncertain=sp(1228.48,1.42)
 const cover=sp(1234.46,2.88),point=sp(1242.73,1.27),clear=sp(1266.59,1.96)
 box(left,top,edge,edge,'#136c9d')
 if(cover>0){
  c.save();c.beginPath();c.rect(left,top,edge,edge);c.clip()
  el(px,py,620*cover,620*cover,'#136780')
  c.restore()
 }
 c.strokeStyle=white;c.lineWidth=4;c.strokeRect(left,top,edge,edge)
 const axis=sp(1211.08,1.61)
 show(axis,()=>{
  seg(left,base,left+edge+91,base,Xcol,5);seg(left,base,left,top-74,Ycol,5)
  math('x',left+edge+128,base,62,Xcol);math('y',left-46,top-65,54,Ycol)
  math('1',left+edge,base+58,53);math('1',left-58,top,53);math('0',left-43,base+39,48)
 })
 const arrival=sp(1214.31,1.31)
 show(arrival*(1-uncertain),()=>{
  const x=lerp(1466,px,impact),y=lerp(535,py,impact)-164*toss(1222.59,.62)
  dart(x,y,1-.22*impact)
 })
 show(impact*(1-uncertain),()=>el(px,py,10,10,champ))
 const coord=sp(1243.74,1.35)
 if(point>0)show(point*(1-clear),()=>{
  c.save();c.setLineDash([12,10]);seg(px,py,px,base,white,4,coord);seg(px,py,left,py,white,4,coord);c.restore()
  el(px,py,13,13,champ)
  math(P`(\textcolor{#96eaff}{x},\textcolor{#72ffca}{y})`,px+100,py-71,65,white,coord)
 })
 const xy=P`(\textcolor{#24bbff}{x},\textcolor{#20dea3}{y})`
 math(P`\Omega=\{`+xy,1386,322,74,white,sp(1240.62,3.54))
 math(P`\mid 0\leq \textcolor{#24bbff}{x},\textcolor{#20dea3}{y}\leq 1\}`,1386,469,71,white,sp(1246.43,1.87))
 show(1-clear,()=>words('Infinite set',1386,681,66,champ,sp(1256.82,1.16)))
}
function experiment(){
 if(t<926.29)show(1-sp(925.58,.71),()=>{
  el(491,451,185,251,null,4,gray);el(1330,451,397,280,null,4,gray)
  math('H',491,355,74,Xcol);math('T',491,548,74,gold)
  for(let j=0;j<3;j++){
   const y=293+159*j,Y=j?548:355
   math(j?'T':'H',1140,y,70,j?gold:Xcol)
   line('M1063 '+y+' C896 '+y+' 832 '+Y+' 616 '+Y,j?gold:Xcol,4)
   if(j)math(j===1?P`+\,\text{raining}`:P`+\,\text{not raining}`,j===1?1364:1420,y,56,gray)
  }
 })
 if(t<985.18)rolls()
 else if(t<1211.04)table()
 else target()
}

t=seconds
c.fillStyle='#000';c.fillRect(0,0,1920,1080);c.lineCap='round';c.lineJoin='round'
c.save()
if(t<341)intro();else experiment()
c.restore()
}
