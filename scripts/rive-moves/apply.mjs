// Adds the generated story moves, the toast glass and the actionFinished event to a Rive export.
// Run once after each export from the Rive editor (the editor's source file does not contain these moves):
//   node scripts/rive-moves/apply.mjs assets/character/episodes.riv
// It refuses to run twice on the same file. Preview the result with scripts/rive-moves/preview/shoot.cjs.
import fs from 'node:fs';import {load,patch,compose} from './patch.mjs';import {BONES,MOVES,PROPS,HIDDEN} from './moves.mjs';
const path=process.argv[2]??'assets/character/episodes.riv',out=process.argv[3]??path;
const F=load(path);const base=F.comp.length;
const reset=F.anims.find(a=>a.name==='Story - Reset');
const resolve=id=>typeof id==='string'?base+(+id.slice(1)):id;
const restVal=(id,key)=>reset.keyed.find(x=>x.id==id)?.props.find(p=>p.key==key)?.frames[0].v??0;
// Every keyframe repeats each bone the move touches, so holds stay explicit; props switch without easing.
function tracksFor(m){const names=new Set(m.keys.flatMap(([,k])=>Object.keys(k)));const tracks={};
 for(const [rel,key,val] of HIDDEN)(tracks[base+rel]??={})[key]=[[0,val,0]];
 for(const n of names){const [id0,key]=BONES[n];const id=resolve(id0);let last=restVal(id,key);const fr=[];
  const stepped=key==121||(key==18&&(typeof id0==='string'||n.startsWith('phone')));
  for(const [f,k] of m.keys){if(n in k)last=k[n];fr.push([f,last,stepped?0:2]);}
  if(fr[0][0]!==0)fr.unshift([0,restVal(id,key),2]);(tracks[id]??={})[key]=fr;}
 return tracks;}
const moves=MOVES.map(m=>({id:m.id,anim:compose(F,{name:'Story - '+m.name,dur:m.dur,tracks:tracksFor(m)})}));
fs.writeFileSync(out,patch(F,moves,{components:PROPS,hideInOtherAnims:HIDDEN}));
console.log(`Added ${moves.length} story moves (${moves.map(m=>m.id).join(', ')}), the toast glass and the actionFinished event to ${out}.`);
