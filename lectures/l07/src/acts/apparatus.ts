// Small shared vocabulary for the seven editable blocking diagrams.
import {Stage,type Clock,ease} from '../stage';
import {PALETTE as P} from '../theme/palette';
export const ranks=[P.cyan,P.green,P.gold,P.purple] as const;
export function anchor(g:Stage,b:Clock){
  const [zh,...en]=b.row.title.split(' · ');
  g.text(zh,250,125,56,'anchor',{align:'left'});
  if(g.bilingual)g.text(en.join(' · '),254,189,31,'gloss',{align:'left',color:P.lightCyan,font:'math'});
}
export const travel=(b:Clock)=>ease((b.frame-b.row.cues.focus)/Math.max(1,b.row.cues.settle-b.row.cues.focus));
