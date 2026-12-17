const { once } = require('node:events');
const { cv, c, start } = require('./src/pen.cjs');
const gate = require('./src/gate.cjs');
const edge = require('./src/edge.cjs');

// Half-open frame ranges on each original 60 fps shot clock. No speed changes.
const cuts = {
  preview: [
    [gate, 56 * 60, 62 * 60], // split
    [gate, 70 * 60, 74 * 60], // merge
    [edge, 17 * 60, 27 * 60], // edge, row, column
  ],
  full: [
    [gate, 0, 4608],
    [edge, 0, 4500],
  ],
};

async function run(cut) {
  for (const scene of new Set(cut.map(([s]) => s))) await scene.init();
  for (const [scene, first, end] of cut) {
    for (let frame = first; frame < end; frame++) {
      start();
      c.save();
      scene.draw(frame / 60);
      c.restore();
      if (!process.stdout.write(cv.data())) await once(process.stdout, 'drain');
    }
  }
}

run(cuts[process.argv[2]]).catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
