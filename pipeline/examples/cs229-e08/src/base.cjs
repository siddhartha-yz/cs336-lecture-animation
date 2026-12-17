const { createCanvas, loadImage } = require('@napi-rs/canvas'),
  { mathjax } = require('mathjax-full/js/mathjax.js'),
  { TeX } = require('mathjax-full/js/input/tex.js'),
  { SVG } = require('mathjax-full/js/output/svg.js'),
  { liteAdaptor } = require('mathjax-full/js/adaptors/liteAdaptor.js'),
  { RegisterHTMLHandler } = require('mathjax-full/js/handlers/html.js'),
  { AllPackages } = require('mathjax-full/js/input/tex/AllPackages.js');
const ad = liteAdaptor();
RegisterHTMLHandler(ad);
const doc = mathjax.document('', {
  InputJax: new TeX({ packages: AllPackages }),
  OutputJax: new SVG({ fontCache: 'none' }),
});
const render = (s) => ad.outerHTML(ad.firstChild(doc.convert(s, { display: true })));
module.exports = { render, createCanvas, loadImage };
