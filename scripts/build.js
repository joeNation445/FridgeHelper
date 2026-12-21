import {build} from 'esbuild';
import {mkdir} from 'node:fs/promises';
await mkdir('public/assets',{recursive:true});
await build({
  entryPoints:['src/app.jsx'],
  bundle:true, minify:true, outfile:'public/assets/app.js',
  define:{'process.env.NODE_ENV':'"production"'},
  target:['chrome110','firefox115','safari16','edge110'],
  legalComments:'linked'
});
console.log('Built public/assets/app.js and CSS.');
