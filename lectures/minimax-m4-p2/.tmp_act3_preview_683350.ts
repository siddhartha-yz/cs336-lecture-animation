
import fs from "node:fs";
import path from "node:path";
import {createCanvas, GlobalFonts, Path2D} from "@napi-rs/canvas";
(globalThis as any).Path2D = Path2D;
import {actCuts, actRows} from "./src/acts";
import {fontFaces} from "./src/fonts.mjs";
import {posesFor} from "./src/story";
import {paint} from "./src/draw";
for (const [fam, file] of fontFaces) {
  const full = path.join(process.cwd(), "public/fonts", file);
  if (fs.existsSync(full)) GlobalFonts.registerFromPath(full, fam);
}
const cut = actCuts[2], table = actRows[2];
const picks: [number, number][] = [[0, 1227], [1, 1937], [4, 1750], [5, 1990], [7, 1764], [10, 1498]];
const canvas = createCanvas(1920, 1080);
const ctx = canvas.getContext("2d");
for (const [si, fr] of picks) {
  const shot = cut.scenes[si];
  const ps = posesFor(shot, fr, table, true, 3);
  paint(ctx as any, ps, 1920, 1080);
  fs.writeFileSync("/home/yang-zhi/cs336-lecture-animation/local/tmp/act3_preview/s" + String(si+1).padStart(2,"0") + "_f" + fr + ".png", canvas.toBuffer("image/png"));
}
console.log("RENDERED_OK");
