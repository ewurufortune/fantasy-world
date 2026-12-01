// Losslessly convert the PNGs embedded in a Rive export to WebP. Run after each export from the Rive editor:
//   npm i --no-save sharp && node scripts/compress-rive-images.mjs assets/character/episodes.riv
// Needs cwebp/dwebp (brew install webp). sharp's WebP encoder rewrites RGB under alpha 0, which changes how
// Rive draws filtered mesh edges, so conversion uses cwebp -exact and every channel is verified bit-exact.
// Embedded images are FileAssetContents.bytes (property 212): key varuint, length varuint, PNG bytes.
// The .riv format has no offsets or checksums, so an image is swapped by rewriting its length and bytes.
// The PNG cHRM chunks hold sRGB primaries, so dropping them changes nothing; images with other colour data stay PNG.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
const run=promisify(execFile);
import sharp from 'sharp';

const SIG=Buffer.from([0x89,0x50,0x4e,0x47,0x0d,0x0a,0x1a,0x0a]);
const WEBP=Buffer.from('WEBP');
function varuint(n){const out=[];do{let b=n%128;n=Math.floor(n/128);if(n)b|=128;out.push(b);}while(n);return Buffer.from(out);}
const SRGB_CHRM='00007a26000080840000fa00000080e8000075300000ea6000003a9800001770';
// Only plain sRGB images convert: no ICC/gamma chunks, and any cHRM must be the standard sRGB primaries.
function plainSrgb(png){let p=8;while(p<png.length){const len=png.readUInt32BE(p),type=png.toString('latin1',p+4,p+8);if(type==='iCCP'||type==='gAMA')return false;if(type==='cHRM'&&png.toString('hex',p+8,p+8+len)!==SRGB_CHRM)return false;p+=12+len;}return true;}
function findImages(buf){
 const images=[];let i=0;
 while((i=buf.indexOf(SIG,i))>=0){
  const end=buf.indexOf('IEND',i)+8,lv=varuint(end-i),key=varuint(212),lenStart=i-lv.length;
  if(!buf.subarray(lenStart,i).equals(lv)||!buf.subarray(lenStart-key.length,lenStart).equals(key))throw Error(`Unexpected image layout at byte ${i}.`);
  images.push({lenStart,start:i,end});i=end;
 }
 return images;
}
const temp=fs.mkdtempSync(path.join(os.tmpdir(),'rive-webp-'));
async function recompress(png,n){
 if(!plainSrgb(png))return null;
 const [pngPath,webpPath,pamPath]=['png','webp','pam'].map(ext=>path.join(temp,`${n}.${ext}`));
 fs.writeFileSync(pngPath,png);await run('cwebp',['-quiet','-lossless','-exact','-z','6',pngPath,'-o',webpPath]);
 const result=fs.readFileSync(webpPath);if(result.length>=png.length||!result.subarray(8,12).equals(WEBP))return null;
 await run('dwebp',['-quiet','-pam',webpPath,'-o',pamPath]);
 const pixels=await sharp(png).ensureAlpha().raw().toBuffer(),pam=fs.readFileSync(pamPath);
 if(!pam.subarray(pam.length-pixels.length).equals(pixels))throw Error('Converted pixels differ.');
 return result;
}
const file=process.argv[2];if(!file)throw Error('Usage: node scripts/compress-rive-images.mjs <file.riv>');
const buf=fs.readFileSync(file),images=findImages(buf),results=new Array(images.length),parts=[];let last=0,changed=0,next=0,done=0;
await Promise.all(Array.from({length:os.cpus().length},async()=>{while(next<images.length){const n=next++;results[n]=await recompress(buf.subarray(images[n].start,images[n].end),n);if(++done%100===0)console.log(`${done}/${images.length}`);}}));
images.forEach((img,n)=>{if(!results[n])return;parts.push(buf.subarray(last,img.lenStart),varuint(results[n].length),results[n]);last=img.end;changed++;});
parts.push(buf.subarray(last));
const out=Buffer.concat(parts);
if(findImages(out).length!==images.length-changed)throw Error('Image count changed.');
fs.writeFileSync(file,out);fs.rmSync(temp,{recursive:true,force:true});
console.log(`${changed}/${images.length} images converted to lossless WebP: ${(buf.length/1e6).toFixed(1)} MB → ${(out.length/1e6).toFixed(1)} MB`);
