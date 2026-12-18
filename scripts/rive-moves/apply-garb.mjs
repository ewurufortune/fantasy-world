// Adds Fantasy World's medieval garb (garb/items.mjs) to the character: twelve garments (tunics, doublet, robes,
// gugels, surcoat, kirtle, houppelande, jerkin) on the `garb` setting and riding boots or turnshoes on `garbBoots`.
// Same method as Top Rope's apply-accessories.mjs (wrestling-life-sim): limb pieces copy a base limb picture's mesh,
// skin and bone binding with a new picture painted on the same outline, so they follow every pose and the width
// sliders; the torso, pelvis and skirt are fixed pictures placed in the torso and pelvis pictures' pixels
// (garb/layout.json from garb/paint.cjs). Each sits in nodes whose opacity is bound to its setting.
//
// It only appends components, pictures, converters and view model properties, so no existing id changes, and it
// refuses to run twice. Paint first, then:
//   node scripts/rive-moves/garb/paint.cjs assets/character/episodes.riv
//   node scripts/rive-moves/apply-garb.mjs assets/character/episodes.riv
import fs from 'node:fs';
import {parse,tname,pname,str} from './riv.mjs';
import {load} from './patch.mjs';
import {rig} from './rig.mjs';
import {PIC,SETTINGS,ITEMS} from './garb/items.mjs';

const defs=JSON.parse(fs.readFileSync(new URL('./defs.json',import.meta.url)));
const typeKey=n=>+Object.entries(defs.types).find(([,t])=>t.name===n)[0];
const vu=n=>{const o=[];do{let b=n%128;n=Math.floor(n/128);if(n)b|=128;o.push(b);}while(n);return Buffer.from(o);};
const FT={CoreUintType:0,CoreIdType:0,CoreBoolType:0,CoreIntType:0,CoreStringType:1,CoreBytesType:1,CoreDoubleType:2,CoreColorType:3};
function enc(ft,type,props){const parts=[vu(typeof type==='string'?typeKey(type):type)];
 for(const [k,v] of props){if(v===undefined)continue;const t=ft[k]??FT[defs.props[k].type];parts.push(vu(k));
  if(t===0)parts.push(vu(v));else if(t===1){const b=Buffer.isBuffer(v)?v:Buffer.from(v);parts.push(vu(b.length),b);}
  else if(t===2){const b=Buffer.alloc(4);b.writeFloatLE(v);parts.push(b);}else{const b=Buffer.alloc(4);b.writeUInt32LE(v);parts.push(b);}}
 parts.push(vu(0));return Buffer.concat(parts);}
const raw=(buf,q)=>q.t===1?buf.subarray(q.v.off,q.v.off+q.v.len):q.v;
const reenc=(ft,buf,o,set)=>enc(ft,o.type,[...o.props.filter(q=>!(q.key in set)).map(q=>[q.key,raw(buf,q)]),...Object.entries(set).map(([k,v])=>[+k,v])]);
const K={name:4,parentId:5,x:13,y:14,rotation:15,scaleX:16,scaleY:17,opacity:18,assetName:203,assetUid:204,assetH:207,assetW:208,bytes:212,
 imageAsset:206,boneId:95,drawableId:119,placement:120,drawTargetId:121,propertyKey:586,converterId:660,sourcePathIds:588,vmName:557,
 vmPropId:554,vmValue:575,rmType:713,rmFlags:715,minIn:716,maxIn:717,minOut:718,maxOut:719,converterName:662};
const mul=(m,n)=>[m[0]*n[0]+m[2]*n[1],m[1]*n[0]+m[3]*n[1],m[0]*n[2]+m[2]*n[3],m[1]*n[2]+m[3]*n[3],m[0]*n[4]+m[2]*n[5]+m[4],m[1]*n[4]+m[3]*n[5]+m[5]];
const inv=m=>{const d=m[0]*m[3]-m[1]*m[2];return [m[3]/d,-m[1]/d,-m[2]/d,m[0]/d,(m[2]*m[5]-m[3]*m[4])/d,(m[1]*m[4]-m[0]*m[5])/d];};

// Picture size from a WebP header (lossless, extended or simple lossy).
function webpSize(b,file){const c=b.toString('latin1',12,16);
 if(b.toString('latin1',8,12)!=='WEBP')throw Error(`${file} is not a WebP.`);
 if(c==='VP8L'){const n=b.readUInt32LE(21);return [1+(n&16383),1+((n>>14)&16383)];}
 if(c==='VP8X')return [1+b.readUIntLE(24,3),1+b.readUIntLE(27,3)];
 if(c==='VP8 ')return [b.readUInt16LE(26)&16383,b.readUInt16LE(28)&16383];
 throw Error(`${file}: unknown WebP chunk ${c}.`);}
export function applyGarb(path,dirs){
 const buf=fs.readFileSync(path);const f=parse(buf);const O=f.objects;const R=rig(load(path));
 const layout=JSON.parse(fs.readFileSync(`${dirs.garb}/layout.json`));
 const P=(o,k)=>o.props.find(q=>q.key===k)?.v;
 const name=o=>{const q=o.props.find(q=>q.t===1&&pname(q.key)==='name');return q?str(buf,q.v):'';};
 if(O.some(o=>tname(o.type)==='Node'&&name(o).startsWith('Garb - ')))throw Error('The garb is already in this file.');
 // View model, converters, assets (as in apply-parts.mjs).
 const vms=[];let vmIdx=-1;const vmEnd=[];
 O.forEach((o,i)=>{const t=tname(o.type);if(t==='ViewModel'){vms.push([]);vmIdx++;}else if(/^ViewModelProperty/.test(t)&&vmIdx>=0){vms[vmIdx].push(name(o));vmEnd[vmIdx]=i;}});
 const vm=vms.findIndex(v=>v.includes('torsoStyle')&&v.includes('storyAction'));if(vm<0)throw Error('No character view model in this file.');
 const props=Object.keys(SETTINGS);const propIndex={};props.forEach((s,k)=>propIndex[s]=vms[vm].length+k);
 const path_=s=>{const i=s in propIndex?propIndex[s]:vms[vm].indexOf(s);if(i<0)throw Error(`No view model property ${s}.`);return Buffer.from([vm,i]);};
 const converters=[];let lastConverterObj=-1;
 O.forEach((o,i)=>{const t=tname(o.type);if(/^DataConverter/.test(t)&&!/Item$|Interpolator/.test(t))converters.push(i);
  if(/^(DataConverter|FormulaToken)/.test(t)||(lastConverterObj>=0&&i===lastConverterObj+1&&t==='DataBindContext'))lastConverterObj=i;});
 const assets=[];let lastAssetObj=-1;
 O.forEach((o,i)=>{const t=tname(o.type);if(/Asset$/.test(t)&&t!=='ManifestAsset')assets.push(i);if(/Asset$|^FileAssetContents$/.test(t)&&tname(O[i].type)!=='ManifestAsset')lastAssetObj=i;});
 const assetTemplate=O[assets.find(i=>tname(O[i].type)==='ImageAsset')];
 const ai=O.findIndex(o=>tname(o.type)==='Artboard');const la=O.findIndex((o,i)=>i>ai&&/^(LinearAnimation|Artboard)$/.test(tname(o.type)));
 const comp=[];for(let i=ai;i<la;i++)if(tname(O[i].type)!=='DataBindContext')comp.push(i);
 const kids={};comp.forEach((oi,ci)=>{const p=P(O[oi],K.parentId);if(p!==undefined&&ci)(kids[p]=kids[p]||[]).push(ci);});
 const T=c=>tname(O[comp[c]].type);
 const assetName=c=>name(O[assets[P(O[comp[c]],K.imageAsset)]]);const assetW=c=>P(O[assets[P(O[comp[c]],K.imageAsset)]],K.assetW);
 const ancestors=c=>{const a=[];let p=P(O[comp[c]],K.parentId);while(p!==undefined&&p!==0&&a.length<40){a.push(p);p=P(O[comp[p]],K.parentId);}return a;};
 const boneNamed=n=>{const c=comp.findIndex((oi,ci)=>/Bone$/.test(T(ci))&&name(O[oi])===n);if(c<0)throw Error(`No bone ${n}.`);return c;};
 const pics={};
 const pic=key=>{if(key in pics)return pics[key];const s=PIC[key];if(!s)throw Error(`No picture ${key} in items.mjs.`);
  const bone=s.under?boneNamed(s.under):null;
  const c=comp.findIndex((oi,ci)=>T(ci)==='Image'&&assetName(ci)===s.asset&&(!s.w||assetW(ci)===s.w)&&(bone===null||ancestors(ci).includes(bone)));
  if(c<0)throw Error(`No ${s.asset} picture${s.under?' under '+s.under:''}.`);return pics[key]=c;};
 // The picture a limb part draws over: the latest part already on that limb (apply-parts.mjs chains them), or the
 // earlier of the base picture and its brown twin.
 const top={};
 const limbTop=key=>{if(key in top)return top[key];const s=PIC[key],base=pic(key),bone=boneNamed(s.under);
  const brown=comp.findIndex((oi,ci)=>T(ci)==='Image'&&assetName(ci).toLowerCase()===`${s.under} - brown`.toLowerCase()&&ancestors(ci).includes(bone));
  let t=brown>=0?Math.min(base,brown):base;const limb=s.under.replace(/^(.)_(.)/,(m,a,b)=>`${a}_${b.toUpperCase()}`);
  comp.forEach((oi,ci)=>{if(T(ci)==='Image'&&new RegExp(`^Part - .*-${limb}(-light|-brown)?$`).test(assetName(ci))&&ancestors(ci).includes(bone))t=ci;});
  return top[key]=t;};
 const newComps=[];const newConverters=[];const newAssets=[];let nextId=comp.length;let nextAsset=assets.length;
 const convs=new Map();
 const conv=(minIn,maxIn,minOut,maxOut)=>{const k=[minIn,maxIn,minOut,maxOut].join();if(convs.has(k))return convs.get(k);
  const id=converters.length+newConverters.length;newConverters.push(enc(f.ft,'DataConverterRangeMapper',[[K.converterName,`Garb - ${k}`],[K.rmType,1],[K.rmFlags,3],[K.minIn,minIn],[K.maxIn,maxIn],[K.minOut,minOut],[K.maxOut,maxOut]]));
  convs.set(k,id);return id;};
 // Opacity bindings that make a node visible only while setting is within [lo, hi].
 const gates=(setting,on)=>{const lo=Math.min(...on),hi=Math.max(...on);if(hi-lo+1!==on.length)throw Error(`${setting}: values must be consecutive.`);
  const g=[];if(lo>0)g.push([setting,conv(lo-1,lo,0,1)]);g.push([setting,conv(hi,hi+1,1,0)]);return g;};
 const assetCache=new Map();
 const addAsset=(file,label)=>{if(assetCache.has(file))return assetCache.get(file);const bytes=fs.readFileSync(file);
  const [aw,ah]=webpSize(bytes,file);
  newAssets.push(reenc(f.ft,buf,assetTemplate,{[K.assetName]:label,[K.assetUid]:9300000+nextAsset,[K.assetW]:aw,[K.assetH]:ah}));
  newAssets.push(enc(f.ft,'FileAssetContents',[[K.bytes,bytes]]));assetCache.set(file,nextAsset);return nextAsset++;};
 // Wrapper nodes: the outer one carries the draw rule; one nested node per gate. Returns the innermost node.
 const wrap=(item,parent,target,place,rules=true)=>{
  const g=[...gates(item.setting,item.on),...(item.and||[]).flatMap(([s,on])=>gates(s,on))];
  let holder=parent;
  g.forEach(([s,c],i)=>{const id=nextId++;newComps.push(enc(f.ft,'Node',[[K.name,i?`Garb gate - ${item.art}`:`Garb - ${item.art}`],[K.parentId,holder]]));
   newComps.push(enc(f.ft,'DataBindContext',[[K.propertyKey,K.opacity],[K.converterId,c],[K.sourcePathIds,path_(s)]]));
   if(!i&&rules){const rules=nextId++;newComps.push(enc(f.ft,'DrawRules',[[K.parentId,id],[K.drawTargetId,rules+1]]));
    nextId++;newComps.push(enc(f.ft,'DrawTarget',[[K.parentId,rules],[K.drawableId,target],[K.placement,place]]));}
   holder=id;});
  return holder;};
 const subtree=root=>{const out=[root];for(let i=0;i<out.length;i++)out.push(...(kids[out[i]]||[]));return out.sort((a,b)=>a-b);};
 const artId={};let count=0;const patched=new Map();// (kept for the shared writer below; garb moves no existing picture)
 for(const item of ITEMS){
  // copy: another copy of an existing picture (no new art) shown by its settings, e.g. the plate on the feminine torso.
  if(item.kind==='copy'){const src=pic(item.src);const holder=wrap(item,P(O[comp[src]],K.parentId),pic(item.over),item.place??0);
   // Leave out the picture's own draw rules: they still point at its original place in the draw order.
   const ids=subtree(src).filter(c=>!/^Draw(Rules|Target)$/.test(T(c)));const map=new Map(ids.map(c=>[c,nextId++]));
   for(const c of ids){const o=O[comp[c]];const set={[K.parentId]:c===src?holder:map.get(P(o,K.parentId))};if(c===src)set[K.opacity]=1;newComps.push(reenc(f.ft,buf,o,set));}
   count++;continue;}
  const file=`${dirs.garb}/${item.art}.webp`;
  if(item.kind==='limb'){
   // overArt: next to a garb piece added earlier in this run (leg armour chained behind the skirt).
   const src=pic(item.src);const target=item.overArt?artId[item.overArt]:item.over?pic(item.over):limbTop(item.src);if(target===undefined)throw Error(`${item.art}: ${item.overArt} must come first.`);
   // lift: copy this many of the picture's parent nodes too, shown, when one of them is the picture's own off switch
   // (the formal shoe's group is hidden unless that shoe is chosen).
   let parent=P(O[comp[src]],K.parentId);const chain=[];for(let k=0;k<(item.lift||0);k++){chain.unshift(parent);parent=P(O[comp[parent]],K.parentId);}
   let holder=wrap(item,parent,target,item.over||item.overArt?item.place??0:0);
   for(const c of chain){const id=nextId++;newComps.push(reenc(f.ft,buf,O[comp[c]],{[K.parentId]:holder,[K.opacity]:1}));holder=id;}
   const asset=addAsset(file,`Garb - ${item.art}`);
   const ids=subtree(src);const map=new Map(ids.map(c=>[c,nextId++]));
   for(const c of ids){const o=O[comp[c]];const set={[K.parentId]:c===src?holder:map.get(P(o,K.parentId))};
    if(c===src){set[K.imageAsset]=asset;set[K.opacity]=1;}
    newComps.push(reenc(f.ft,buf,o,set));}
   if(!item.over)top[item.src]=map.get(src);
   artId[item.art]=map.get(src);
  }else{
   const ref=pic(item.ref),L=layout[item.art];if(!L)throw Error(`No layout for ${item.art}; run garb/paint.cjs.`);
   const parent=item.parent?boneNamed(item.parent):P(O[comp[ref]],K.parentId);
   const ro=O[comp[ref]],ra=O[assets[P(ro,K.imageAsset)]];const rw=P(ra,K.assetW),rh=P(ra,K.assetH),ox=P(ro,380)??0.5,oy=P(ro,381)??0.5;
   // Art centre in the reference picture's local space, then into the parent's space.
   const cx=L.x0+L.w/2-ox*rw,cy=L.y0+L.h/2-oy*rh,s=1/L.S;
   const m=mul(inv(R.world(parent)),mul(R.world(ref),[s,0,0,s,cx,cy]));
   const sx=Math.hypot(m[0],m[1]),rot=Math.atan2(m[1],m[0]),sy=(m[0]*m[3]-m[1]*m[2])/sx;
   // overArt: draw over a garb limb piece added earlier in this run (a sleeve over its own garment's arm).
   const target=item.overArt?artId[item.overArt]:pic(item.over);if(target===undefined)throw Error(`${item.art}: ${item.overArt} must come first.`);
   const holder=wrap(item,parent,target,item.place??0);
   const asset=addAsset(file,`Garb - ${item.art}`);
   artId[item.art]=nextId++;newComps.push(enc(f.ft,'Image',[[K.name,`Garb - ${item.art}`],[K.parentId,holder],[K.x,m[4]],[K.y,m[5]],[K.rotation,rot],[K.scaleX,sx],[K.scaleY,sy],[K.imageAsset,asset]]));
  }
  count++;
 }
 const newProps=props.map(s=>enc(f.ft,'ViewModelPropertyNumber',[[K.vmName,s]]));
 const instAfter=new Map();let inInst=false,lastVal=-1,parent;
 const flush=()=>{if(lastVal>=0)instAfter.set(lastVal,props.map(s=>enc(f.ft,'ViewModelInstanceNumber',[[K.parentId,parent],[K.vmPropId,propIndex[s]],[K.vmValue,0]])));lastVal=-1;};
 O.forEach((o,i)=>{const t=tname(o.type);
  if(t==='ViewModelInstance'){flush();inInst=P(o,566)===vm;}
  else if(inInst&&/^ViewModelInstance/.test(t)){lastVal=i;parent=P(o,K.parentId);}
  else if(inInst){flush();inInst=false;}});
 flush();
 const parts=[buf.subarray(0,O[0].start)];
 O.forEach((o,i)=>{if(i===la)parts.push(...newComps);
  parts.push(patched.get(i)??buf.subarray(o.start,o.end));
  if(i===lastAssetObj)parts.push(...newAssets);
  if(i===vmEnd[vm])parts.push(...newProps);
  if(i===lastConverterObj)parts.push(...newConverters);
  if(instAfter.has(i))parts.push(...instAfter.get(i));});
 return {out:Buffer.concat(parts),count};
}

if(import.meta.url===`file://${process.argv[1]}`){
 const p=process.argv[2]??'assets/character/episodes.riv',out=process.argv[3]??p;
 const root=new URL('../../assets/character/',import.meta.url).pathname;
 const {out:bytes,count}=applyGarb(p,{garb:process.env.GARB_DIR||root+'garb'});
 fs.writeFileSync(out,bytes);
 console.log(`Added ${count} garb pieces (${Object.keys(SETTINGS).join(', ')}) in ${out}.`);
}
