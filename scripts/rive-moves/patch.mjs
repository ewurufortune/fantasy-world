// Patches episodes.riv: appends story animations, Story Actions states/transitions, and an actionFinished event.
import fs from 'node:fs';import {parse,tname,str} from './riv.mjs';
const defs=JSON.parse(fs.readFileSync(new URL('./defs.json',import.meta.url)));
const typeKey=n=>+Object.entries(defs.types).find(([,t])=>t.name===n)[0];
function vu(n){const o=[];do{let b=n%128;n=Math.floor(n/128);if(n)b|=128;o.push(b);}while(n);return Buffer.from(o);}
const FT={CoreUintType:0,CoreIdType:0,CoreBoolType:0,CoreStringType:1,CoreDoubleType:2,CoreColorType:3};
function enc(type,props){const parts=[vu(typeof type==='string'?typeKey(type):type)];
 for(const [k,v] of props){if(v===undefined)continue;const t=FT[defs.props[k].type];parts.push(vu(k));
  if(t===0)parts.push(vu(v));else if(t===1){const b=Buffer.from(v);parts.push(vu(b.length),b);}else if(t===2){const b=Buffer.alloc(4);b.writeFloatLE(v);parts.push(b);}else{const b=Buffer.alloc(4);b.writeUInt32LE(v);parts.push(b);}}
 parts.push(vu(0));return Buffer.concat(parts);}
function reenc(buf,o,changes){const props=o.props.map(q=>[q.key,q.t===1?str(buf,q.v):q.v]);
 for(const [k,v] of Object.entries(changes)){const i=props.findIndex(p=>p[0]==k);if(i>=0)props[i][1]=v;else props.push([+k,v]);}
 return enc(o.type,props);}
export function load(path){const buf=fs.readFileSync(path);const r=parse(buf);
 const P=(o,k)=>o.props.find(q=>q.key===k)?.v;
 const ai=r.objects.findIndex(o=>tname(o.type)==='Artboard');const la=r.objects.findIndex(o=>tname(o.type)==='LinearAnimation');
 const comp=[];for(let i=ai;i<la;i++)if(tname(r.objects[i].type)!=='DataBindContext')comp.push(i);
 const anims=[];let cur,ko,kp;
 for(let i=la;i<r.objects.length;i++){const o=r.objects[i],t=tname(o.type);
  if(t==='LinearAnimation'){cur={i,name:P(o,55)?str(buf,P(o,55)):"",dur:P(o,57)??60,loop:P(o,59)??0,keyed:[]};anims.push(cur);}
  else if(t==='KeyedObject'){ko={id:P(o,51),props:[]};cur.keyed.push(ko);}
  else if(t==='KeyedProperty'){kp={key:P(o,53),frames:[]};ko.props.push(kp);}
  else if(t.startsWith('KeyFrame')){kp.frames.push({type:t,f:P(o,67)??0,v:P(o,70)??P(o,122)??0,interp:P(o,68)??0,interpolator:P(o,69)});}
  else if(t==='StateMachine'){cur.endIndex=i;break;}}
 // The ease generated keys use: the artboard's plain cubic ease (default curve), else its first one. Never a fixed id:
 // a new export renumbers components, and a key whose interpolator id isn't an interpolator makes the runtime drop
 // the whole animation (every generated move then silently stood still, December 2026).
 const eases=comp.map((i,id)=>[id,r.objects[i]]).filter(([,o])=>tname(o.type)==='CubicEaseInterpolator');
 const ease=(eases.find(([,o])=>![63,64,65,66].some(k=>P(o,k)!==undefined))??eases[0])?.[0];
 return {buf,r,P,ai,la,comp,anims,ease};}
export function animBytes(a,ease){const out=[enc('LinearAnimation',[[55,a.name],[57,a.dur],[59,a.loop||undefined]])];
 const cubic=f=>(f.interp??2)===2&&ease!==undefined;
 for(const ko of a.keyed){out.push(enc('KeyedObject',[[51,ko.id]]));
  for(const kp of ko.props){out.push(enc('KeyedProperty',[[53,kp.key]]));
   for(const f of kp.frames){if(f.type==='KeyFrameId')out.push(enc('KeyFrameId',[[67,f.f||undefined],[122,f.v]]));
    else out.push(enc('KeyFrameDouble',[[67,f.f||undefined],[68,cubic(f)?2:(f.interp===0?0:1)],[69,cubic(f)?(f.interpolator??ease):undefined],[70,f.v]]));}}}
 return Buffer.concat(out);}
// The Story Actions layer: by name, or (newer exports drop layer names) the layer that plays Story - Reset.
export function storyLayer(F){const {buf,r,P}=F;const objs=r.objects;
 const byName=objs.findIndex(o=>tname(o.type)==='StateMachineLayer'&&o.props.some(q=>q.t===1&&str(buf,q.v)==='Story Actions'));if(byName>=0)return byName;
 const reset=F.anims.findIndex(a=>a.name==='Story - Reset');let layer=-1;
 for(let i=0;i<objs.length;i++){const t=tname(objs[i].type);if(t==='StateMachineLayer')layer=i;else if(t==='AnimationState'&&P(objs[i],149)===reset&&layer>=0)return layer;}
 throw Error('No Story Actions layer in this file.');}
// moves: [{id, anim:{name,dur,loop,keyed}, exit:true}]
export function patch(F,moves,{eventName='actionFinished',components=[],hideInOtherAnims=[],keyInOtherAnims=[],setup=[],reuseEvent=false}={}){
 const {buf,r,P}=F;const ins=new Map();const add=(i,b)=>{if(!ins.has(i))ins.set(i,[]);ins.get(i).push(b);};const repl=new Map();
 // setup [{id,props:{key:value}}]: change an existing component's own (setup) values, e.g. where a prop sits in the hand.
 for(const {id,props} of setup)repl.set(F.comp[id],reenc(buf,r.objects[F.comp[id]],props));
 if(F.anims.some(a=>moves.some(m=>m.anim.name===a.name)))throw Error('Moves already applied to this file.');
 // event component appended to the end of the artboard's components
 // extra components (props) get ids from the end of the artboard, then the event
 const base=F.comp.length;components.forEach(c=>add(F.la,enc(c.type,c.props.map(([k,v])=>[k,typeof v==='string'&&v.startsWith('@')?base+(+v.slice(1)):v]))));
 // A file that already has the event (a later batch of moves): its new states fire the existing one.
 const existing=reuseEvent?F.comp.findIndex(i=>tname(r.objects[i].type)==='Event'&&str(buf,P(r.objects[i],4))===eventName):-1;
 if(reuseEvent&&existing<0)throw Error(`No ${eventName} event in this file to reuse.`);
 const eventId=existing>=0?existing:base+components.length;if(existing<0)add(F.la,enc('Event',[[4,eventName],[5,0]]));

 const firstAnim=F.anims.length;moves.forEach((m,k)=>{m.animIndex=firstAnim+k;});
 add(F.anims.at(-1).endIndex,Buffer.concat(moves.map(m=>animBytes(m.anim,F.ease))));
 const objs=r.objects;const L=storyLayer(F);
 const L2=objs.findIndex((o,i)=>i>L&&tname(o.type)==='StateMachineLayer');
 const stateTypes=new Set(['AnyState','ExitState','EntryState','AnimationState','BlendStateDirect','BlendState1D']);
 let states=0,exitIdx=-1;const existingExits=[];const actionIdsUsed=new Set();
 for(let i=L+1;i<L2;i++){const t=tname(objs[i].type);if(stateTypes.has(t)){states++;if(t==='ExitState')exitIdx=i;}
  if(t==='StateTransition'&&P(objs[i],160)===100&&P(objs[i],151)===3)existingExits.push(i);
  if(t==='TransitionValueNumberComparator')actionIdsUsed.add(P(objs[i],652)??0);}
 // keep added props hidden in the existing Story Actions animations so an interrupted move cannot leave them visible
 // (an animation that already keys that object keeps its own keys)
 const storyAnims=new Set();for(let i=L+1;i<L2;i++)if(tname(objs[i].type)==='AnimationState'&&P(objs[i],149)!==undefined)storyAnims.add(P(objs[i],149));
 for(const ai of storyAnims)for(const [rel,key,val] of hideInOtherAnims)if(!F.anims[ai].keyed.some(k=>k.id===base+rel))add(F.anims[ai].i+1,Buffer.concat([enc('KeyedObject',[[51,base+rel]]),enc('KeyedProperty',[[53,key]]),enc('KeyFrameDouble',[[70,val]])]));
 // keyInOtherAnims [{id,key,value(animName)}]: key a property of an existing component in every existing Story Actions
 // animation that doesn't key it yet, so one that a new move changes (the hand's flip) is put back by whatever plays next.
 for(const ai of storyAnims){const an=F.anims[ai];
  for(const {id,key,value} of keyInOtherAnims){const v=value(an.name);if(v===undefined)continue;
   const ko=an.keyed.find(k=>k.id===id);if(ko?.props.some(p=>p.key===key))continue;
   const prop=Buffer.concat([enc('KeyedProperty',[[53,key]]),enc('KeyFrameDouble',[[70,v]])]);
   if(!ko){add(an.i+1,Buffer.concat([enc('KeyedObject',[[51,id]]),prop]));continue;}
   let at=-1;for(let i=an.i+1;i<objs.length;i++){const t=tname(objs[i].type);if(t==='LinearAnimation'||t==='StateMachine')break;if(t==='KeyedObject'&&P(objs[i],51)===id){at=i;break;}}
   if(at<0)throw Error(`${an.name}: keyed object ${id} not found`);add(at+1,prop);}}
 // template: last any-state transition block with number + trigger condition
 let tStart=-1;for(let i=exitIdx-1;i>L;i--)if(tname(objs[i].type)==='StateTransition'){tStart=i;break;}
 const tmpl=objs.slice(tStart,exitIdx);
 const exitTmpl=objs[existingExits[0]];
 const fire=()=>enc('StateMachineFireEvent',[[392,eventId],[393,0]]);
 if(existing<0)for(const i of existingExits)add(i+1,fire());
 const newTransitions=[],newStates=[];
 moves.forEach((m,k)=>{if(actionIdsUsed.has(m.id))throw Error(`storyAction ${m.id} already used`);
  const stateId=states+k;
  for(const o of tmpl){const t=tname(o.type);
   if(t==='StateTransition')newTransitions.push(reenc(buf,o,{151:stateId}));
   else if(t==='TransitionValueNumberComparator')newTransitions.push(reenc(buf,o,{652:m.id}));
   else newTransitions.push(buf.subarray(o.start,o.end));}
  newStates.push(enc('AnimationState',[[149,m.animIndex]]));
  if(m.exit!==false){newStates.push(reenc(buf,exitTmpl,{}));newStates.push(fire());}
 });
 add(exitIdx,Buffer.concat(newTransitions));add(L2,Buffer.concat(newStates));
 const parts=[buf.subarray(0,r.headerEnd)];
 objs.forEach((o,i)=>{if(ins.has(i))parts.push(...ins.get(i));parts.push(repl.get(i)??buf.subarray(o.start,o.end));});
 if(ins.has(objs.length))parts.push(...ins.get(objs.length));
 return Buffer.concat(parts);}
// Build a full-body animation: Reset values for every bone/part, with overrides.
export function compose(F,{name,dur,loop=0,tracks={},from=null}){
 const reset=F.anims.find(a=>a.name==='Story - Reset');
 const keyed=reset.keyed.map(ko=>({id:ko.id,props:ko.props.map(kp=>({key:kp.key,frames:[{...kp.frames[0],f:0,interp:kp.frames[0].type==='KeyFrameId'?0:2}]}))}));
 for(const [id,props] of Object.entries(tracks)){let ko=keyed.find(k=>k.id==id);if(!ko){ko={id:+id,props:[]};keyed.push(ko);}
  for(const [key,frames] of Object.entries(props)){const isId=key==121;let kp=ko.props.find(p=>p.key==key);if(!kp){kp={key:+key,frames:[]};ko.props.push(kp);}
   kp.frames=frames.map(([f,v,interp])=>({type:isId?'KeyFrameId':'KeyFrameDouble',f,v,interp:isId?0:(interp??2)}));}}
 return {name,dur,loop,keyed};}
