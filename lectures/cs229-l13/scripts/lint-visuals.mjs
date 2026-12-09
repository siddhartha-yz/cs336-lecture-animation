// CS229-L13 48-minute 7-Act palette, style & constitution static gate.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import ts from 'typescript';
import {fileURLToPath} from 'node:url';

const expected={
  bg:'#000000',paper:'#F2F1EC',white:'#FFFFFF',axis:'#666666',gloss:'#B0B8C4',
  cyan:'#19B5FE',blue:'#29ABCA',lightCyan:'#58C4DD',gold:'#FFD43B',yellow:'#FFFF00',
  green:'#2EC492',orange:'#F25C3B',coral:'#E84C5C',magenta:'#DF5296',pink:'#F462C0',purple:'#B87BFF',
};
const FILE='src/theme/palette.ts';
function checkPalette(){
  const swatches=fs.readFileSync(FILE,'utf8');
  const colors=[...swatches.matchAll(/\b([A-Za-z]+)\s*:\s*['"](#[\dA-Fa-f]{6})['"]/g)];
  assert.ok(swatches.includes('Object.freeze'),'锁定 src/theme/palette.ts 中的色板');
  assert.equal(colors.length,Object.keys(expected).length,'v2 色板项数');
  for(const [,name,hex] of colors)assert.equal(hex,expected[name],name+' 不在 v2 色板');
  assert.match(swatches,/const PAPER_EDGE\s*=\s*['"]#C8C6BE['"]/);
  assert.ok(fs.existsSync('VISUAL_CONSTITUTION_v2.md'),'工程根目录缺 VISUAL_CONSTITUTION_v2.md');
}

const walkFiles=dir=>fs.readdirSync(dir,{withFileTypes:true}).flatMap(entry=>
  entry.isDirectory()?walkFiles(path.join(dir,entry.name)):[path.join(dir,entry.name)]);
export function lintSource(dir,sharedOnly=false){
  const errors=[];
  for(const f of walkFiles(dir).filter(n=>/\.(?:[cm]?[tj]s|[tj]sx)$/.test(n)&&n!==FILE&&n!=='src/paper-texture.ts'&&n!=='src/paper-texture.ts'&&(!sharedOnly||!/^src\/acts\/act\d+\//.test(n)))){
    const source=ts.createSourceFile(f,fs.readFileSync(f,'utf8'),ts.ScriptTarget.Latest,true);
    const fail=(node,label)=>errors.push(`${f}:${1+source.getLineAndCharacterOfPosition(node.getStart()).line} ${label}`);
    function visit(n){
      if(ts.isStringLiteralLike(n)||ts.isTemplateLiteralToken(n)){
        const s=n.text;
        if(/#(?:[\dA-Fa-f]{8}|[\dA-Fa-f]{6}|[\dA-Fa-f]{4}|[\dA-Fa-f]{3})\b|rgba?\s*\(|(?:slate-|zinc-|gray-[89]00)|(?:linear|radial)-gradient/i.test(s))
          fail(n,'裸色值、灰色系或背景渐变');
        if(/className|tw\s/.test(n.parent?.getText(source).slice(0,24)??'')&&/\brounded(?:-|\b)|\bshadow(?:-|\b)/.test(s))
          fail(n,'PPT 圆角或浮层样式');
      }
      const name=n.name?.getText(source)?.replace(/['"]/g,'');
      if(['boxShadow','backdropFilter','box-shadow','backdrop-filter'].includes(name))fail(n,'PPT 浮层样式');
      if(name==='fontSize'&&/\b(?:interpolate|lerp|mix)\s*\(/.test((n.initializer??n.value)?.getText(source)??''))fail(n,'缩放用 transform，不插值 fontSize');
      const rectRadius=name==='rx'&&ts.isJsxAttribute(n)&&n.parent.parent.tagName?.getText(source)==='rect';
      if(rectRadius||['borderRadius','border-radius'].includes(name)){
        const v=(n.initializer??n.value)?.getText(source)?.replace(/[{}'"px]/g,'')??'';
        if(Number(v)>=4)fail(n,'正文圆角不得达到 4px');
      }
      if(ts.isCallExpression(n)){
        const fn=n.expression.getText(source);
        if(/(?:^|\.)(?:prism|IsoCube|Badge|TakeawayBanner|SlideTitle)$/i.test(fn))fail(n,'禁止等轴测模型和 PPT 控件');
        if(/(?:^|\.)Write$/.test(fn)&&/\p{Script=Han}/u.test(n.arguments.map(a=>a.getText(source)).join('')))fail(n,'禁止给汉字用 Write');
        if(/(?:^|\.)tex$/.test(fn)&&n.arguments.length>0&&/\p{Script=Han}/u.test(n.arguments[0].getText(source)))fail(n,'禁止在 g.tex() 中使用汉字（请拆分到 g.text() 或 texWithGloss）');
      }
      ts.forEachChild(n,visit);
    }
    visit(source);
  }
  assert.equal(errors.length,0,errors.join('\n'));
}

if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  checkPalette();
  const actIdx=process.argv.indexOf('--act');
  const actEq=process.argv.find(a=>a.startsWith('--act='))?.slice(6);
  const actArg=actEq??(actIdx>=0?process.argv[actIdx+1]:null);
  lintSource(actArg?`src/acts/act${Number(actArg)}`:'src',process.argv.includes('--shared'));
  console.log('lint:visuals: 0 errors (CS229-L13, 16+1 palette).');
}
