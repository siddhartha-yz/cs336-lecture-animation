import {heading, leave, on, P, text, type Scene} from './ink';

// Decimal GB. The linked ZeRO accounting counts BF16 parameters and gradients
// and the FP32 master/m/v state. Layer buffers and activations are transient.
const parameters = 70, devices = 64, weights = 2*parameters, staticGB = 16*parameters;
const methods = [
  {name:'DDP', formula:'16P', gb:staticGB, wire:'2P', color:P.coral, cue:'ddp', valueCue:'ddpValue', traffic:'ddpWire'},
  {name:'ZeRO-2', formula:'2P + 14P/W', gb:weights+(staticGB-weights)/devices,
    wire:'2P', color:P.orange, cue:'zero2', valueCue:'divide', traffic:'sameWire'},
  {name:'ZeRO-3 / FSDP', formula:'16P/W', gb:staticGB/devices,
    wire:'3P', color:P.green, cue:'fsdp', valueCue:'fit', traffic:'wire'},
].map(m => ({...m, label:m.gb.toLocaleString('en-US',{maximumFractionDigits:1})}));

export const ledger: Scene = (g,b) => {
  heading(g,b,'单卡静态账本','70B on 64 × H100');
  g.paper([189,194,1542,652]);
  const baseline=553, scale=.214, limitY=baseline-80*scale;
  text(g,'W = 64',238,251,35,P.bg,1,'left');
  text(g,'HBM',238,343,28,P.bg,1,'left');
  text(g,'16 B / param',238,402,24,P.bg,on(b,'bytes'),'left');
  text(g,'80 GB',238,limitY-25,27,P.bg,1,'left');
  g.line([369,baseline,1664,baseline],P.axis,1.6);
  const replicated=on(b,'ddp',44), opening=leave(replicated);
  let stackTop=baseline;
  for (const [gb,color] of [[weights,P.cyan],[weights,P.green],[12*parameters,P.magenta]] as const) {
    const h=gb*scale;
    g.data([490,stackTop-h,182,h],color,.94*(1-replicated));
    stackTop-=h;
  }
  text(g,'2P + 2P + 12P',1102,361,38,P.bg,opening);
  text(g,'70B × 16 B = 1,120 GB',1102,433,35,P.bg,on(b,'model')*opening);
  for (const [i,m] of methods.entries()) {
    const x=581+i*441, grow=on(b,m.cue,76);
    text(g,m.name,x,254,35,P.bg);
    const h=m.gb*scale*(i===0?1:grow);
    if (h>0) g.data([x-91,baseline-h,182,h],m.color,.98*(i===0?replicated:1));
    text(g,m.label,x,647,42,P.bg,on(b,m.valueCue));
    text(g,m.formula,x,599,28,P.bg,grow);
    text(g,m.wire,x,739,42,P.bg,on(b,m.traffic,27));
  }
  text(g,'140 + 980 / 64',1022,456,28,P.bg,on(b,'divide'));
  // At full scale 17.5 GB is only a few pixels. Show the fraction of a
  // physical 80 GB card alongside the common-scale per-device comparison.
  const fit=on(b,'fit',32), capacity=80, gaugeW=268;
  text(g,'17.5 / 80 GB',1463,335,27,P.bg,fit);
  g.rect([1463-gaugeW/2,369,gaugeW,27],P.bg,1.6,fit);
  g.data([1463-gaugeW/2,369,gaugeW*(staticGB/devices)/capacity,27],P.green,fit);
  g.line([326,limitY,1664,limitY],P.bg,1.8,.85,false,false,true);
  text(g,'GB / GPU',238,647,29,P.bg,1,'left');
  g.line([238,694,1680,694],P.axis,1.2);
  text(g,'Traffic / step',238,739,29,P.bg,1,'left');
  g.text('Rajbhandari et al., 2020 · ZeRO     /     Zhao et al., 2023 · PyTorch FSDP',
    1686,810,20,'source',{align:'right',color:P.bg,font:'serif'});
};
