// Renders story actions from a Rive file to a PNG contact sheet in headless Chromium (WebGL draws the image meshes).
//   node scripts/rive-moves/preview/shoot.cjs assets/character/episodes.riv '[{"action":45,"times":[0.9],"look":"f","label":"Stage bow"}]' bow.png
// Job options: action, times (seconds), look ('f' or 'm' sample outfit), posture (1 seated), w, h, label.
const {chromium}=require('playwright');const http=require('http');const fs=require('fs');const path=require('path');
const repo=path.resolve(__dirname,'../../..');const [riv,jobsJson,outPng]=process.argv.slice(2);const jobs=JSON.parse(jobsJson);
const controls=require(path.join(repo,'src/controls.json'));const looks=require(path.join(repo,'strategy/assets/circle-appearances.json'));
const files={'/index.html':path.join(__dirname,'index.html'),'/canvas_advanced.mjs':path.join(repo,'node_modules/@rive-app/canvas-advanced/canvas_advanced.mjs'),'/adv.wasm':path.join(repo,'node_modules/@rive-app/canvas-advanced/rive.wasm'),'/episodes.riv':path.resolve(riv)};
const json={'/defaults.json':Object.fromEntries(controls.map(c=>[c.name,c.default])),'/looks.json':{f:looks.circle_leila,m:looks.circle_spotify_0}};
const srv=http.createServer((q,s)=>{const u=q.url.split('?')[0];if(json[u]){s.setHeader('Content-Type','application/json');return s.end(JSON.stringify(json[u]));}
 const f=files[u];if(!f){s.statusCode=404;return s.end();}
 s.setHeader('Content-Type',{'.html':'text/html','.mjs':'text/javascript','.wasm':'application/wasm'}[path.extname(f)]||'application/octet-stream');fs.createReadStream(f).pipe(s);}).listen(0,async()=>{
 const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-webgl','--ignore-gpu-blocklist']});const p=await b.newPage({viewport:{width:1300,height:900}});
 p.on('pageerror',e=>console.error('page error:',e.message));
 await p.goto(`http://localhost:${srv.address().port}/index.html`);await p.waitForFunction('window.ready',null,{timeout:120000});
 for(const j of jobs)await p.evaluate(([u,o])=>window.render(u,o),['episodes.riv',j]);
 await p.waitForTimeout(300);await p.screenshot({path:outPng,fullPage:true,timeout:120000});await b.close();srv.close();console.log('Wrote',outPng);});
