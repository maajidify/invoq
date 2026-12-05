import {execFileSync} from 'node:child_process';
import {build} from 'esbuild';
import {readFileSync,writeFileSync} from 'node:fs';
const result=await build({entryPoints:['frontend/App.tsx'],bundle:true,loader:{'.webp':'dataurl','.png':'dataurl'},minify:true,write:false,format:'esm',jsx:'automatic',define:{'process.env.NODE_ENV':'"production"'}});
const css=execFileSync('tailwindcss',['-i','frontend/styles.css','--minify'],{encoding:'utf8'});
const template=readFileSync('frontend/page.html','utf8');
const fonts = [
  ['Instrument Serif','instrument-serif/files/instrument-serif-latin-400-normal.woff2','normal','400'],
  ['Instrument Serif','instrument-serif/files/instrument-serif-latin-400-italic.woff2','italic','400'],
  ['DM Sans','../@fontsource-variable/dm-sans/files/dm-sans-latin-wght-normal.woff2','normal','100 1000']
].map(([family,file,style,weight]) => {
  const data = readFileSync('node_modules/@fontsource/'+file).toString('base64');
  return `@font-face{font-family:"${family}";src:url(data:font/woff2;base64,${data}) format("woff2");font-style:${style};font-weight:${weight};font-display:swap}`;
}).join('');
writeFileSync('index.html',template.replace('/* BUILD_CSS */',()=>fonts+css).replace('/* BUILD_JS */',()=>result.outputFiles[0].text.replace(/<\/script/gi,'<\\/script')));
