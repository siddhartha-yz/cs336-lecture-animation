import {type Bounds, type Stage} from '../../stage';
import {P, cell, matrix} from './ink';

// Small exact outer products. The prefix seen in the causal mask, the
// operands on the two execution paths, and their state use the same numbers.
const keys=[[1,0,1],[0,1,0],[1,1,0],[0,0,1],[1,0,0],[0,1,1],[1,0,1],[0,1,0],[0,0,1]];
const values=[[1,0,0,1],[0,1,0,1],[0,0,1,0],[1,0,1,0],[0,1,1,0],[1,1,0,0],[0,1,0,0],[0,0,1,1],[0,0,0,1]];
export const rankOne=(j:number,r:number,c:number)=>keys[j%keys.length][r]*values[j%values.length][c];
const sums:number[][]=[Array(12).fill(0)];
for(let j=0;j<keys.length;j++)
  sums.push(sums[j].map((v,i)=>v+rankOne(j,Math.floor(i/4),i%4)));
export const prefix=(n:number,r:number,c:number)=>
  Math.floor(n/keys.length)*sums[keys.length][r*4+c]+sums[n%keys.length][r*4+c];
export const stateBox:Bounds=[1382,419,256,192];

// White cell boundaries stay legible at zero. The bright part of each cell
// is proportional to its value on a common scale, even on different paths.
export function tile(g:Stage,box:Bounds,kind:'outer'|'state',n:number,ink:string,a=1){
  if(a<=0)return;
  matrix(g,box,3,4,ink,a,.19);
  for(let r=0;r<3;r++)for(let c=0;c<4;c++){
    const v=kind==='outer'?rankOne(n,r,c):prefix(n,r,c);
    if(v) cell(g,box,3,4,r,c,ink,(kind==='outer'?.94:Math.min(.99,.37+.18*v))*a);
  }
}
export function vectors(g:Stage,x:number,y:number,j:number,a:number){
  matrix(g,[x,y,24,75],3,1,P.lightCyan,a,.17);
  matrix(g,[x+57,y+26,100,25],1,4,P.green,a,.17);
  for(let r=0;r<3;r++) if(keys[j%keys.length][r])cell(g,[x,y,24,75],3,1,r,0,P.lightCyan,.87*a);
  for(let c=0;c<4;c++) if(values[j%values.length][c])cell(g,[x+57,y+26,100,25],1,4,0,c,P.green,.87*a);
}
