import {type Stage, type Clock, P, on, between, heading, label, wire, current, mix} from './drawing';

function code(g: Stage, value: string, x: number, y: number, a: number) {
  g.text(value, x, y, 24, 'sample', {font: 'mono', color: P.bg, a, align: 'left'});
}
export function shardingPrograms(g: Stage, b: Clock) {
  heading(g, b);
  const page = b.exit(.4);
  g.paper([207, 225, 1506, 597], page);
  // On paper every line is real code or a source caption. Both columns
  // evaluate the same y = x Wᵀ; only the description of placement differs.
  const torch = on(b, 'pytorch'), jax = on(b, 'jax');
  const mesh = on(b, 'axes'), compiled = on(b, 'synth');
  label(g, 'PyTorch', 260, 282, 42, P.bg, page, 'left');
  label(g, 'JAX / Levanter', 1010, 282, 42, P.bg, page, 'left');
  g.line([959, 262, 959, 751], P.axis, 1.2, .64 * page);
  const left = [
    'dist.all_gather(parts, w_local)',
    'w = torch.cat(parts, dim=0)',
    'y = x @ w.T',
    'dist.reduce_scatter_tensor(',
    '    dw_local, dw.contiguous())',
  ];
  const right = [
    ["mesh = Mesh(devices, ('data', 'model'))", mesh],
    ['S = lambda *p: NamedSharding(mesh, P(*p))', mesh],
    ["w = jax.device_put(w, S('model', None))", mesh],
    ['f = jax.jit(lambda x, w: x @ w.T,', on(b, 'math')],
    ["            out_shardings=S('data', None))", mesh],
    ['y = f(x, w)', compiled],
  ] as const;
  left.forEach((s, i) => code(g, s, 267, 369 + i * 53, page * (.36 + .64 * torch)));
  right.forEach(([s, bright], i) => code(g, s, 1014, 351 + i * 48, page * (.32 + .68 * bright)));
  const cursor = between(b, 'call', 'gears');
  g.line([243, mix(353, 566, cursor), 243, mix(383, 596, cursor)], P.blue, 4, page * torch);
  // Colours in the mesh are the model shards. Rows replicate that placement
  // on the data axis. The compiler determines the actual collective schedule.
  label(g, 'All-Gather', 343, 723, 26, P.bg, page * torch);
  label(g, 'Reduce-Scatter', 781, 723, 26, P.bg, page * torch);
  for (let i = 0; i < 4; i++) {
    const x = 295 + i * 26, z = 729 + i * 26, y = 666;
    g.data([x, y - 13, 20, 26], P.blue, page * torch);
    g.data([z, y - 13, 20, 26], P.purple, page * torch);
  }
  wire(g, [427, 666], [683, 666], P.axis, page * torch, 2, true);
  current(g, [427, 666], [683, 666], b.frame, 122, P.blue, page * torch);
  for (let r = 0; r < 2; r++) for (let c = 0; c < 4; c++)
    g.data([1020 + 28 * c, 644 + 25 * r, 21, 18], [P.blue, P.green, P.orange, P.purple][c], page * (.24 + .76 * jax));
  wire(g, [1153, 665], [1271, 665], P.axis, page * mesh, 2, true);
  label(g, 'XLA / GSPMD', 1399, 667, 28, P.bg, page * on(b, 'xla'));
  wire(g, [1526, 665], [1590, 665], P.axis, page * compiled, 2, true);
  for (let i = 0; i < 4; i++) {
    const xx = 1615 + 20 * i;
    g.data([xx - 5, 647, 10, 10], [P.blue, P.green, P.orange, P.purple][i], page * compiled);
    wire(g, [xx, 661], [xx, 678], P.blue, page * compiled, 1.8);
  }
  wire(g, [1615, 678], [1675, 678], P.blue, page * compiled, 2.2);
  label(g, 'collectives', 1622, 719, 22, P.bg, page * compiled);
  g.text('Stanford CRFM · Levanter   /   Xu et al., 2021 · GSPMD', 1669, 782, 18, 'source',
    {color: P.axis, align: 'right', font: 'serif', a: page});
}
