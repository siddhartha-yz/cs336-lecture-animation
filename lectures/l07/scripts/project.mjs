import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';

export const root=fileURLToPath(new URL('../',import.meta.url));
export const repo=path.resolve(root,'../..');
export const intake=path.join(repo,'intake/l07');
export const read=p=>JSON.parse(fs.readFileSync(p,'utf8'));
export const write=(p,obj)=>fs.writeFileSync(p,JSON.stringify(obj,null,2)+'\n');
export const actPath=k=>path.join(root,'src/acts',`act${k}`,'cut.json');
export const masterPath=path.join(root,'src/data/cut.json');
export const actNumbers=[1,2,3,4,5,6,7];
export function actNumber(value){
  const k=Number(value); assert.ok(actNumbers.includes(k),'Specify Act 1..7'); return k;
}
export const clock=({id,kind,frames,holdFrames})=>({id,kind,frames,holdFrames});
export function assembled(){
  return actNumbers.flatMap(k=>read(actPath(k)).scenes);
}
