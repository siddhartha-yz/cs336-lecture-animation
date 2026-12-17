const fs = require('node:fs');
const {resolve, join} = require('node:path');
const {ensureFlag} = require('./local-browser.cjs');
const root = resolve(__dirname,'..');
const deps = join(root,'node_modules');
const cli = join(deps,'@remotion/cli/remotion-cli.js');
async function run() {
  const args = ensureFlag(process.argv.slice(2));
  // Remotion 4.0.534's CLI clears the *existing* webpack cache even with
  // --bundle-cache=false. A worktree may borrow node_modules from another lecture.
  // Give the same CLI an isolated, uncached Remotion bundle in that case.
  if (['render','still','compositions'].includes(args[0]) &&
      args[1]==='src/index.ts' && fs.lstatSync(deps).isSymbolicLink()) {
    const parent = join(root,'build');
    fs.mkdirSync(parent,{recursive:true});
    const outDir = fs.mkdtempSync(join(parent,'bundle-'));
    process.on('exit',()=>fs.rmSync(outDir,{recursive:true,force:true}));
    args[1] = await require('@remotion/bundler').bundle({
      entryPoint:join(root,args[1]),outDir,enableCaching:false,symlinkPublicDir:true,
    });
  }
  process.argv = [process.argv[0],cli,...args];
  require(cli);
}
run().catch(err=>{console.error(err);process.exitCode=1;});
