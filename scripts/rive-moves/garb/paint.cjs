// Paints the garb pictures in assets/character/garb from the base pictures in the character file and writes
// layout.json (where each prop sits in its reference picture). Painters: paint-page.js; garments: items.mjs.
//   node scripts/rive-moves/garb/paint.cjs assets/character/episodes.riv
// ONLY=<regex> repaints just the matching pictures. Needs Playwright and Python with Pillow (WebP in and out).
const {chromium}=require('playwright');const fs=require('fs');const path=require('path');const os=require('os');const {execFileSync}=require('child_process');
const repo=path.resolve(__dirname,'../../..');const out=path.join(repo,'assets/character/garb');
const BOX={torso:[-30,-10,270,430],torsoF:[-30,-10,270,430],skirt:[-80,4,330,380],cloak:[-110,40,420,720],pelvis:[-6,-6,176,147]};
// WebP <-> PNG through Pillow: lossy colour at quality 90 with exact, lossless alpha so outlines stay crisp.
const webp=(src,dst)=>execFileSync('python3',['-I','-c','import sys;from PIL import Image;i=Image.open(sys.argv[1]);i.save(sys.argv[2],"WEBP",quality=90,method=6,exact=True,alpha_quality=100) if sys.argv[2].endswith(".webp") else i.save(sys.argv[2])',src,dst]);
(async()=>{
 fs.mkdirSync(out,{recursive:true});
 const {parse,tname,pname,str}=await import(path.join(repo,'scripts/rive-moves/riv.mjs'));
 const {load}=await import(path.join(repo,'scripts/rive-moves/patch.mjs'));const {rig}=await import(path.join(repo,'scripts/rive-moves/rig.mjs'));
 const {PIC,ITEMS,GARMENTS,BOOTS}=await import(path.join(__dirname,'items.mjs'));
 const riv=process.argv[2]||path.join(repo,'assets/character/episodes.riv');
 const buf=fs.readFileSync(riv);const O=parse(buf).objects;
 const name=o=>{const q=o.props.find(q=>q.t===1&&pname(q.key)==='name');return q?str(buf,q.v):'';};
 const P=(o,k)=>o.props.find(q=>q.key===k)?.v;
 const bytes={};let last=null;for(const o of O){const t=tname(o.type);if(t==='ImageAsset')last=[name(o),P(o,208)];else if(t==='FileAssetContents'&&last){const q=o.props.find(q=>q.t===1);(bytes[last[0]]??=[]).push([last[1],buf.subarray(q.v.off,q.v.off+q.v.len)]);last=null;}}
 const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'garb-'));
 const src=(n,w)=>{const list=bytes[n];if(!list)throw Error(`No ${n} picture in this file.`);const b=(w?list.find(x=>x[0]===w):list[0])?.[1];
  const f=path.join(tmp,n.replace(/\W+/g,'_')+(w||''));
  if(b.toString('latin1',8,12)==='WEBP'){fs.writeFileSync(f+'.webp',b);webp(f+'.webp',f+'.png');}else fs.writeFileSync(f+'.png',b);
  return 'data:image/png;base64,'+fs.readFileSync(f+'.png').toString('base64');};
 // Where the pelvis sits on the torso picture (rest pose).
 const F=load(riv);const R=rig(F);const assets=[];F.r.objects.forEach((o,i)=>{const t=tname(o.type);if(/Asset$/.test(t)&&t!=='ManifestAsset')assets.push(i);});
 const comp=F.comp;const T=c=>tname(F.r.objects[comp[c]].type);const assetOf=c=>F.r.objects[assets[F.P(F.r.objects[comp[c]],206)]];
 const findImg=(asset,w)=>comp.findIndex((oi,ci)=>T(ci)==='Image'&&name(assetOf(ci))===asset&&(!w||F.P(assetOf(ci),208)===w));
 const inv=m=>{const d=m[0]*m[3]-m[1]*m[2];return [m[3]/d,-m[1]/d,-m[2]/d,m[0]/d,(m[2]*m[5]-m[3]*m[4])/d,(m[1]*m[4]-m[0]*m[5])/d];};
 const ap=(m,[x,y])=>[m[0]*x+m[2]*y+m[4],m[1]*x+m[3]*y+m[5]];
 const corner=(id,ref)=>{const r=c=>{const o=F.r.objects[comp[c]],a=assetOf(c);return {m:R.world(c),w:F.P(a,208),h:F.P(a,207),ox:F.P(o,380)??.5,oy:F.P(o,381)??.5};};
  const a=r(id),b=r(ref);const p=ap(inv(b.m),ap(a.m,[-a.ox*a.w,-a.oy*a.h]));return [p[0]+b.ox*b.w,p[1]+b.oy*b.h];};
 const pelvisAt=corner(findImg('Pelvis',164),findImg('Torso',209));
 const refs={torso:src('Torso',209),torsoF:src('Torso Female'),buff:src(PIC.buff.asset),pelvis:src('Pelvis',164)};
 const garment=Object.fromEntries(GARMENTS.map(g=>[g.id,g])),boot=Object.fromEntries(BOOTS.map(b=>[b.id,b]));
 const b=await chromium.launch();const p=await b.newPage();
 await p.setContent('<html><body></body></html>');await p.addScriptTag({path:path.join(__dirname,'paint-page.js')});await p.evaluate(at=>window.setup(at),pelvisAt);
 const only=process.env.ONLY&&new RegExp(process.env.ONLY);const lf=path.join(out,'layout.json');
 const layout=fs.existsSync(lf)?JSON.parse(fs.readFileSync(lf)):{};
 const save=(art,data,half)=>{const f=path.join(tmp,art+'.png');fs.writeFileSync(f,Buffer.from(data.split(',')[1],'base64'));
  if(half)execFileSync('python3',['-I','-c','import sys;from PIL import Image;i=Image.open(sys.argv[1]);i.resize((i.width//2,i.height//2),Image.LANCZOS).save(sys.argv[1])',f]);
  webp(f,path.join(out,art+'.webp'));};
 let n=0;
 for(const it of ITEMS){const art=it.art;if(only&&!only.test(art))continue;
  if(it.kind==='copy')continue;
  const [,kind,id,part]=art.match(/^(garb|boots)-(.*)-([^-]+)$/);
  // Feet are plain pictures (no mesh), drawn at their pixel size, so they are saved at the base picture's size.
  if(kind==='boots'){save(art,await p.evaluate(a=>window.paintBoot(...a),[src(PIC[part].asset),part,boot[id]]),/Boot$/.test(part));n++;continue;}
  if(it.kind==='limb'){save(art,await p.evaluate(a=>window.paintLimb(...a),[src(PIC[part].asset),part,garment[id]]));n++;continue;}
  // Styled sleeves: painted in the forearm's or upper arm's own picture pixels.
  if(/Sleeve$|Upper$/.test(part)){const [data,box]=await p.evaluate(a=>window.paintSleeve(...a),[part,garment[id],src(PIC[it.ref].asset)]);
   save(art,data);layout[art]={x0:box[0],y0:box[1],w:box[2],h:box[3],S:2};n++;continue;}
  const box=BOX[part];save(art,await p.evaluate(a=>window.paintProp(...a),[box,part,garment[id],refs]));layout[art]={x0:box[0],y0:box[1],w:box[2],h:box[3],S:2};n++;}
 fs.writeFileSync(lf,JSON.stringify(layout,null,1)+'\n');
 await b.close();console.log(`Painted ${n} garb pictures into ${out}.`);
})().catch(e=>{console.error(e);process.exit(1);});
