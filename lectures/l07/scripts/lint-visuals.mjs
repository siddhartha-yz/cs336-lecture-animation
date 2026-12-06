// Static gates run on source (no browser, audio files or model needed).
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import ts from 'typescript';
import {actNumbers,actPath,read,root} from './project.mjs';

const expected={
  bg:'#000000',paper:'#F2F1EC',white:'#FFFFFF',axis:'#666666',gloss:'#B0B8C4',
  cyan:'#19B5FE',blue:'#29ABCA',lightCyan:'#58C4DD',gold:'#FFD43B',yellow:'#FFFF00',
  green:'#2EC492',orange:'#F25C3B',coral:'#E84C5C',magenta:'#DF5296',pink:'#F462C0',purple:'#B87BFF',
};
const palette=path.join(root,'src/theme/palette.ts');
export function checkPalette(){
  const s=fs.readFileSync(palette,'utf8'),items=Object.fromEntries(
    [...s.matchAll(/\b(\w+)\s*:\s*['"](#[0-9a-f]{6})['"]/gi)].map(m=>[m[1],m[2]]));
  assert.deepEqual(items,expected,'The sixteen palette entries are locked');
  assert.match(s,/Object\.freeze\(/);
  assert.match(s,/export const PAPER_EDGE\s*=\s*['"]#C8C6BE['"]/);
  assert.equal((s.match(/#[0-9a-f]{3,8}\b/gi)??[]).length,17,'Only the 16 swatches and paper edge are allowed');
}
function walk(dir){return fs.readdirSync(dir,{withFileTypes:true}).flatMap(d=>
  d.isDirectory()?walk(path.join(dir,d.name)):[path.join(dir,d.name)]);}
export function lintSource(dir){
  const errors=[],warnings=[];
  for(const f of walk(dir).filter(f=>/\.(?:[mc]?[jt]sx?|css)$/.test(f)&&f!==palette)){
    if(f.endsWith('.css')){
      const css=fs.readFileSync(f,'utf8').replace(/\/\*[\s\S]*?\*\//g,'');
      if(/#[\da-f]{3,8}\b|(?:rgba?|hsla?|oklch|oklab|color-mix)\s*\(|(?:linear|radial|conic)-gradient|box-shadow\s*:|backdrop-filter\s*:/i.test(css))
        errors.push(path.relative(root,f)+': CSS bypasses the scene palette or material rules');
      continue;
    }
    const source=ts.createSourceFile(f,fs.readFileSync(f,'utf8'),ts.ScriptTarget.Latest,true);
    const loc=n=>path.relative(root,f)+':'+(1+source.getLineAndCharacterOfPosition(n.getStart()).line);
    const violation=(n,msg)=>errors.push(loc(n)+' '+msg);
    function visit(n){
      if(ts.isStringLiteralLike(n)||ts.isTemplateLiteralToken(n)){
        if(/#(?:[\da-f]{8}|[\da-f]{6}|[\da-f]{4}|[\da-f]{3})\b|(?:rgba?|hsla?|oklch|oklab|color-mix)\s*\(|slate-|zinc-|gray-[89]00|(?:linear|radial|conic)-gradient/i.test(n.text))
          violation(n,'Use the locked palette, not a CSS color.');
        if(/className/.test(n.parent.getText(source).slice(0,32))&&/\b(?:rounded|shadow)(?:-|\b)/.test(n.text))violation(n,'Slide-style decoration');
      }
      const name=n.name?.getText(source)?.replace(/['"]/g,'');
      if(['boxShadow','backdropFilter','box-shadow','backdrop-filter'].includes(name))violation(n,'Slide-style decoration');
      if(name==='fontSize'&&/\b(?:interpolate|lerp|mix)\s*\(/.test(n.initializer?.getText(source)??''))violation(n,'Scale via transform, not fontSize');
      if(name==='borderRadius'||name==='border-radius'||(name==='rx'&&ts.isJsxAttribute(n)&&n.parent.parent.tagName?.getText(source)==='rect')){
        if(Number(n.initializer?.getText(source).replace(/[{}'"px]/g,''))>=4)violation(n,'Rounded panel');
      }
      if(ts.isBinaryExpression(n)){
        const expr=n.getText(source).replace(/\s/g,'');
        if(/^\w+\.a>=0?\.45\b/.test(expr)||/^Math\.abs\([^)]*sumA[^)]*\)>=9(?:\.0)?\b/i.test(expr))
          violation(n,'Legacy hard-cut threshold: use adjacent-frame per-mark deltas.');
      }
      if(ts.isCallExpression(n)){
        const fn=n.expression.getText(source);
        if(/(?:^|\.)(?:prism|IsoCube|Badge|TakeawayBanner|SlideTitle)$/i.test(fn))violation(n,'Unsupported slide or 3D object');
        if(/(?:^|\.)Write$/.test(fn)&&/\p{Script=Han}/u.test(n.getText(source)))violation(n,'Do not stroke-write Chinese');
        if(/^Math\.(round|floor)$/.test(fn)){
          const arg=n.arguments[0]?.getText(source)??'';
          if(/(?:\.[xy]|\.box\[\d\]|\.dots\[\d\])\s*\/\s*24\b/.test(arg))violation(n,'Legacy 24px hard-cut grid');
          // Integer counters and array indices are legal. Inspect the destination
          // as well as the argument so e.g. const x=Math.floor(t*width) is caught.
          let dest='',integer=false;
          for(let p=n.parent;p&&!ts.isSourceFile(p);p=p.parent){
            if(ts.isElementAccessExpression(p)){integer=true;break;}
            if(ts.isCallExpression(p)&&/\.text$|^String$/.test(p.expression.getText(source))){integer=true;break;}
            if(ts.isCallExpression(p)&&/\.(?:dot|line|path|camera|rect|glass|data)$/.test(p.expression.getText(source)))dest='position';
            if(ts.isVariableDeclaration(p)||ts.isPropertyAssignment(p)||ts.isParameter(p)){dest||=p.name.getText(source);break;}
            if(ts.isStatement(p))break;
          }
          const discreteGrid=/^\s*(?:i|j|idx|index|rank|slot)\s*\/\s*(?:\d+|[A-Za-z_$][\w$]*)\s*$/.test(arg);
          if(!integer&&!discreteGrid&&!/(?:index|idx|count|frame|slot|rank|batch|digit|number|readout|value)/i.test(dest)&&
            (/(?:^[xy]$|[XY]$|pos|coord|cursor|scan|probe|sweep|pointer|focus|offset|slide|travel)/i.test(dest)||
             /\b(?:mix|lerp|interpolate|ease)\s*\(/.test(arg)))warnings.push(loc(n)+' smooth motion snapped to an integer: '+n.getText(source));
        }
      }
      ts.forEachChild(n,visit);
    }
    visit(source);
  }
  if(warnings.length)console.warn(warnings.map(s=>'warning: '+s).join('\n'));
  assert.equal(errors.length,0,errors.join('\n'));
}
export function checkStructure(){
  for(const file of ['stage.ts','draw.ts','captions.ts','timeline.ts','edits.mjs','hard-cuts.ts','story.ts','Root.tsx','Scene.tsx','index.ts','acts/index.ts'])
    assert.ok(fs.statSync(path.join(root,'src',file)).isFile(),'Missing '+file);
  assert.deepEqual(fs.readdirSync(path.join(root,'src/acts'),{withFileTypes:true}).filter(d=>d.isDirectory()).map(d=>d.name).sort(),
    actNumbers.map(k=>'act'+k),'Expected seven isolated Act directories');
  let frame=0,lastPaper=-Infinity;
  for(const k of actNumbers){
    const p=actPath(k),cut=read(p);
    assert.ok(fs.statSync(path.join(path.dirname(p),'index.ts')).isFile());
    assert.equal(cut.scenes.length,12);assert.equal(cut.act,k);assert.equal(cut.fps,60);
    for(const s of cut.scenes){
      if(s.paper){
        assert.ok(s.paper.source&&s.paper.ref,s.id+': paper needs a source and reference');
        assert.ok(frame-lastPaper>=18000,s.id+': paper cards must be at least 18,000f apart');lastPaper=frame;
      }
      const end=s.captions.at(-1)?.[1];
      assert.ok(Number.isInteger(end)&&s.frames-(s.black_tail??0)-end<=60,s.id+': subtitle tail gap > 60f');
      frame+=s.frames; // locked master: never count optional study time toward paper spacing.
    }
  }
}
export function lintProject(){
  checkPalette();checkStructure();lintSource(path.join(root,'src'));
  console.log('lint:visuals passed: 16+1 palette, seven Acts, motion, captions and cross-Act paper spacing.');
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)lintProject();
