// Every picture the per-city room dressing points at (src/classic/places/city-dress.ts and city-dress/*.ts) exists,
// is a PNG of the size its entry says, and dresses a room that exists.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync,existsSync} from 'node:fs';
import {dirname,join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';

const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const places=join(root,'src/classic/places');
const files=[join(places,'city-dress.ts'),...(existsSync(join(places,'city-dress'))?readdirSync(join(places,'city-dress')).filter(f=>f.endsWith('.ts')).map(f=>join(places,'city-dress',f)):[])];
const rooms=new Set([...readFileSync(join(root,'src/location-assets.ts'),'utf8').match(/export type LocationId = ([^;]+);/)[1].matchAll(/"([^"]+)"/g)].map(m=>m[1]));
// Art ships as WebP (scripts/webp-assets.py); PNG is still accepted for new art that hasn't been converted yet.
const webpSize=b=>{const c=b.toString('latin1',12,16);if(c==='VP8X')return [1+b.readUIntLE(24,3),1+b.readUIntLE(27,3)];if(c==='VP8L'){const n=b.readUInt32LE(21);return [1+(n&16383),1+((n>>14)&16383)];}return [b.readUInt16LE(26)&16383,b.readUInt16LE(28)&16383];};
const pngSize=p=>{const b=readFileSync(p);if(b.toString('latin1',8,12)==='WEBP')return webpSize(b);assert.equal(b.toString('latin1',1,4),'PNG',`${p} is not a PNG or WebP`);return [b.readUInt32BE(16),b.readUInt32BE(20)];};
// Strip comments so the example in city-dress.ts's header isn't read as an entry.
const code=f=>readFileSync(f,'utf8').replace(/\/\*[\s\S]*?\*\//g,'').replace(/(^|[^:])\/\/.*$/gm,'$1');

test('every city-dress picture exists',()=>{
 let n=0;
 for(const f of files){
  for(const m of code(f).matchAll(/require\('([^']+)'\)/g)){
   const p=resolve(dirname(f),m[1]);
   assert.ok(existsSync(p),`${f.slice(root.length+1)} points at a missing file: ${m[1]}`);
   n++;
  }
 }
 assert.ok(n>0,'no city-dress pictures found');
});

test('city-dress props match their PNG sizes and sit in the room',()=>{
 for(const f of files){
  for(const m of code(f).matchAll(/require\('([^']+)'\),x:(-?\d+),y:(-?\d+),width:(\d+),height:(\d+)/g)){
   const [w,h]=pngSize(resolve(dirname(f),m[1]));
   const [x,y,W,H]=m.slice(2).map(Number);
   assert.deepEqual([w,h],[W,H],`${m[1]} is ${w}x${h} but its entry says ${W}x${H}`);
   assert.ok(x>=0&&y>=0&&x+W<=1920&&y+H<=1080,`${m[1]} falls outside the 1920x1080 room`);
  }
 }
});

test('city-dress entries name real rooms',()=>{
 for(const f of files.filter(f=>f.includes('/city-dress/'))){
  for(const m of code(f).matchAll(/^ ['"]?([a-z-]+)['"]?:\{(?:props|swap)/gm))assert.ok(rooms.has(m[1]),`${f.slice(root.length+1)} dresses an unknown room: ${m[1]}`);
 }
});
