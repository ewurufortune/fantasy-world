// Startup smoke test: Metro turns every strategy module into CommonJS, so with an import cycle a module can run
// before the one it imports has finished loading. Anything it calls at load time from that module is then
// undefined, and the app dies on launch with "undefined is not a function". Node's own ESM loader hides this, so
// this test loads each strategy module the way Metro does (Babel's CommonJS transform), each one as the entry point
// of a fresh load, which covers every order the app could reach them in.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';

const require=createRequire(import.meta.url);
const babel=require('@babel/core');
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../strategy');
const compiled=new Map();
function compile(file){
 if(!compiled.has(file))compiled.set(file,babel.transformSync(fs.readFileSync(file,'utf8'),{filename:file,configFile:false,babelrc:false,
  plugins:['@babel/plugin-transform-modules-commonjs']}).code);
 return compiled.get(file);
}
function load(entry){
 const cache=new Map();
 const req=(from,spec)=>{
  if(!spec.startsWith('.'))return require(spec);
  let file=path.resolve(path.dirname(from),spec);
  if(!fs.existsSync(file)&&fs.existsSync(file+'.js'))file+='.js';
  if(!file.endsWith('.js'))return require(file);
  if(cache.has(file))return cache.get(file).exports;
  const module={exports:{}};cache.set(file,module);
  new Function('require','module','exports','__filename','__dirname',compile(file))(s=>req(file,s),module,module.exports,file,path.dirname(file));
  return module.exports;
 };
 return req(path.join(root,'x.js'),'./'+entry);
}
// app.js is the browser page's UI (it reads window.location); the app never bundles it.
const entries=fs.readdirSync(root).filter(f=>f.endsWith('.js')&&f!=='app.js');
test('every strategy module loads as the entry point, as Metro bundles it',()=>{
 const failed=[];
 for(const entry of entries){try{load(entry);}catch(e){failed.push(`${entry}: ${e.message}`);}}
 assert.deepEqual(failed,[]);
});
