import {Clock,Stage,mix} from '../stage';
import {PALETTE as P} from '../theme/palette';
import {label,move} from './bench';

// V is a vocabulary size; L counts positions in a fixed piece of text.
// The two loads move against one another. No invented compression ratio.
export function balance(g:Stage,b:Clock,alpha=1){
  const a=b.intro(.26)*alpha;
  const cut=move(b.frame-b.row.cues.short,65), adjust=move(b.frame-b.row.cues.vocab,63);
  const swing=mix(.104,-.102,(cut+adjust)/2);
  const cx=960,cy=507,half=605,dx=Math.cos(swing)*half,dy=Math.sin(swing)*half;
  const left=cx-dx,right=cx+dx,leftY=cy-dy,rightY=cy+dy;
  label(g,'词表大小',319,158,a,P.lightCyan,'left',38);
  label(g,'序列长度',1601,158,a,P.gold,'right',38);
  const equation=(s:string,x:number,c:string,opacity:number)=>g.text(s,x,275,94,'formula',{font:'math',color:c,a:a*opacity});
  equation('256',mix(431,344,adjust),P.lightCyan,1);
  equation('→ V',565,P.lightCyan,adjust);
  equation('L',1441,P.gold,1);
  // Separate hanging weights below the moving beam; labels never sweep through it.
  g.line([left,leftY,right,rightY],P.white,7,a,false,true);
  g.path([[cx-79,706],[cx,cy+18],[cx+79,706]],P.lightCyan,4,a,true);
  g.line([cx-126,708,cx+126,708],P.lightCyan,4,a,false,true);
  g.dot(cx,cy,12,P.gold,a,true);
  [0,1].forEach(i=>{
    const x=i?right:left,y=i?rightY:leftY;
    const c=i?P.gold:P.lightCyan;
    const trayY=y+190;
    g.path([[x-101,trayY],[x,y+8],[x+101,trayY]],c,2,a*.82,true);
    g.line([x-114,trayY,x+114,trayY],c,4,a,false,true);
    if(!i){
      // A permanent 16-by-16 byte base, with a second layer of learnable slots.
      const bx=x-65,by=trayY-62;
      g.glass([bx,by,130,58],P.lightCyan,a);
      for(let j=1;j<16;j++){
        g.line([bx+j*130/16,by,bx+j*130/16,trayY-4],P.lightCyan,.85,a*.72);
        g.line([bx,by+j*58/16,bx+130,by+j*58/16],P.lightCyan,.85,a*.72);
      }
      for(let k=0;k<3;k++)g.rect([x-53+k*36,trayY-89,31,23],P.cyan,2,a*adjust,true,true);
    }else{
      // Preserve the ink span while pairs close; a shorter list has fewer cells.
      const n=10-Math.round(cut*6),pitch=18;
      for(let k=0;k<n;k++)g.data([x+(k-n/2)*pitch+1,trayY-43,pitch-3,37],P.gold,a);
    }
  });
  const q=move(b.frame-b.row.cues.ask,28);
  g.text('?',cx,355,93,'formula',{font:'math',a:a*q,color:P.gold});
}
