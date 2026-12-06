import {code, enter, four, heading, inFlight, leave, mix, on, P, ranks, span, text,
  type Ink, type Scene, type Stage} from './ink';

type Listing = {lines: string[]; label: string};
const ddp: Listing = {
  label:'DDP',
  lines:['param = nn.Parameter(full_weight)', 'optimizer = AdamW([param])', '',
    'x = F.gelu(x @ param)', 'loss = x.square().mean()', 'loss.backward()',
    'dist.all_reduce(param.grad, op=ReduceOp.AVG)', 'optimizer.step()'],
};
const init: Listing = {
  label:'init',
  lines:['shards = nn.ParameterList()', 'for _ in range(4):',
    '    shard = nn.Parameter(torch.randn(', '        (D // W, D), device=device))',
    '    shards.append(shard)', 'optimizer = AdamW(shards)'],
};
// A manual per-layer backward pass saves x_in and z for GELU. It gathers
// weights for dx, never retains them in autograd's forward matmul graph.
const forward: Listing = {
  label:'forward  /  layer i',
  lines:['saved = []', 'with torch.no_grad():', '    for param_shard in shards:',
    '        W_full = x.new_empty((D, D))', '        all_gather_into_tensor(W_full, param_shard)',
    '        z = x @ W_full', '        saved.append((x, z))', '        x = F.gelu(z)', '        del W_full'],
};
const backward: Listing = {
  label:'backward  /  layer i',
  lines:['dy = 2 * x / x.numel()', 'for param_shard, (x_in, z) in zip(',
    '        reversed(shards), reversed(saved)):', '    W_full = x_in.new_empty((D, D))',
    '    all_gather_into_tensor(W_full, param_shard)', '    dz = torch.ops.aten.gelu_backward(dy, z)',
    '    dy = dz @ W_full.T', '    del W_full', '    dW = x_in.T @ dz'],
};
const update: Listing = {
  label:'backward  /  AdamW',
  lines:['    param_shard.grad = torch.empty_like(param_shard)', '    reduce_scatter_tensor(',
    '        param_shard.grad, dW, op=ReduceOp.AVG)', '    del dW', '', 'optimizer.step()'],
};

function listing(g: Stage, block: Listing, a: number, cursor: number, ink: Ink) {
  const x=240, firstY=328, leading=49;
  text(g,block.label,x,257,34,ink,a,'left','mono');
  for (const [i,line] of block.lines.entries()) {
    code(g,line,x,firstY+leading*i,28,a);
  }
  const y=firstY+cursor*leading;
  g.path([[x-45,y-8],[x-33,y],[x-45,y+8]],ink,3,a,true);
}

export const loop: Scene = (g,b) => {
  heading(g,b,'手写分片循环','FSDP');
  const setup=on(b,'init',32), fwd=on(b,'forward',31);
  const back=on(b,'backward',31), scatter=on(b,'reduce',30), step=on(b,'step',30);
  const quarter=on(b,'quarter',58), gather=span(b,'gather','materialized');
  const discard=on(b,'discard',40), regather=on(b,'regather',52), derive=span(b,'derive','reduce');
  const forwardLine=2+2*on(b,'gather',28)+3*on(b,'multiply',48)+on(b,'discard',26);
  const backwardLine=4*on(b,'regather',32)+4*derive;
  listing(g,ddp,leave(setup),6*on(b,'rewrite',48),P.lightCyan);
  listing(g,init,enter(setup)*leave(fwd),3*on(b,'allocate',48)+2*on(b,'adam',24),P.purple);
  listing(g,forward,enter(fwd)*leave(back),forwardLine,P.lightCyan);
  listing(g,backward,enter(back)*leave(scatter),backwardLine,P.gold);
  listing(g,update,enter(scatter),1+on(b,'grad',26)+3*step,P.green);

  const x=1364,y=306,size=260;
  text(g,'cuda:2',x+size/2,244,33,P.gold,1,'center','mono');
  const live=gather*(1-discard)+regather*leave(derive);
  const collect=span(b,'reduce','grad'), fullGradient=enter(derive)*(1-collect);
  for (const j of four) {
    const s=y+j*size/4;
    g.rect([x,s,size,size/4],P.lightCyan,1.6,.65,true,true);
    const a=(1-quarter)*(1-live)+live;
    g.data([x,s,size,size/4],ranks[j],.90*a);
    g.data([x,s,size,size/4],P.green,.90*fullGradient);
  }
  text(g,'param [1024, 1024]',x+size/2,606,24,P.lightCyan,leave(setup),'center','mono');
  text(g,'W_full [1024, 1024]',x+size/2,606,24,P.lightCyan,enter(setup)*leave(derive),'center','mono');
  text(g,'dW [1024, 1024]',x+size/2,606,24,P.green,enter(derive),'center','mono');
  const localY=659, gradY=770, h=size/4;
  g.data([x,localY,size,h],P.gold,.88*quarter);
  text(g,'param_shard',x-28,localY+h/2,24,P.gold,quarter,'right','mono');
  g.rect([x,gradY,size,h],P.green,2,scatter,true,true);
  g.data([x,gradY,size,h],P.green,.87*collect);
  text(g,'param_shard.grad',x-28,gradY+h/2,24,P.green,scatter,'right','mono');
  const port=x+size+24, channel=port+41, sourceY=y+size*.625, destinationY=gradY+h/2;
  g.path([[port,sourceY],[channel,sourceY],[channel,destinationY],[port,destinationY]],P.green,2,scatter*(1-step));
  g.dot(channel,mix(sourceY,destinationY,collect),7,P.green,inFlight(collect));
  g.line([246,791,1102,791],P.axis,1.5,.65,false,true);
  const status=enter(setup);
  code(g,'D = 1024',241,830,25,status,P.lightCyan);
  code(g,'W = 4',515,830,25,status,P.lightCyan);
  g.tex('\\frac{D^2}{W}',860,828,25,'formula',{color:P.gold,a:quarter,align:'left'});
  g.rect([x-5,localY-5,size+10,h+10],P.gold,2,step);
};
