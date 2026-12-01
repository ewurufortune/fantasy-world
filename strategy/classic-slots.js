// Classic save slots. Each slot keeps its own career; a small index remembers each slot's summary and the slot
// played last, so the picker never has to open every save. The storage backend is platform specific (a file per
// key on phones, localStorage on the web) and only needs read, write and remove of raw strings by key.
import {levelFor,tierAt,gradeAt,currentXp,TIER_NAMES} from './classic-star.js';

export const CLASSIC_SLOTS=5;
const INDEX_VERSION=1;
const slotKey=n=>{if(!Number.isInteger(n)||n<0||n>=CLASSIC_SLOTS)throw Error('That save slot does not exist.');return `slot:${n}`;};

/** What the slot picker shows for a save. Reads only; never changes the game. */
export function slotSummary(game,savedAt=Date.now()){
 const stats=['fame','celebrity','starQuality'];
 const avg=stats.reduce((t,id)=>t+levelFor(currentXp(game?.star,id)),0)/stats.length,lv=Math.round(avg),grade=gradeAt(lv);
 return {
  name:String(game?.playerIdentity?.profile?.stageName||game?.playerIdentity?.profile?.name||game?.player?.name||'Your career'),
  week:(Number(game?.week)||0)+1,date:game?.date||null,money:Number(game?.player?.money)||0,
  grade,tier:tierAt(lv),city:typeof game?.star?.city==='string'?game.star.city:null,tierName:TIER_NAMES[grade]||'Unknown',ended:game?.status&&game.status!=='active'||false,savedAt,
 };
}

function parse(raw){if(!raw)return null;try{return JSON.parse(raw);}catch{return null;}}

export function createClassicSlots(backend){
 let ready=null;
 async function readIndex(){const v=parse(await backend.read('index'));return v&&v.version===INDEX_VERSION&&v.slots&&typeof v.slots==='object'?v:{version:INDEX_VERSION,last:null,slots:{}};}
 const writeIndex=index=>backend.write('index',JSON.stringify(index));
 // The single save from before slots becomes slot 1, so nobody loses their career. It runs once per app session.
 async function migrate(){
  const legacy=await backend.read('legacy');if(!legacy)return;
  const index=await readIndex();
  if(!await backend.read(slotKey(0))){
   const game=parse(legacy);
   await backend.write(slotKey(0),legacy);
   if(game)index.slots[0]=slotSummary(game,Date.now());
   if(index.last==null)index.last=0;
   await writeIndex(index);
  }
  await backend.remove('legacy');
 }
 const init=()=>ready||(ready=migrate().catch(e=>{ready=null;throw e;}));
 return {
  async list(){
   await init();const index=await readIndex();let changed=false;
   const slots=[];
   for(let n=0;n<CLASSIC_SLOTS;n++){
    let summary=index.slots[n]||null;
    if(!summary){const game=parse(await backend.read(slotKey(n)));if(game){summary=index.slots[n]=slotSummary(game,0);changed=true;}}
    else if(!await backend.read(slotKey(n))){delete index.slots[n];summary=null;changed=true;}
    slots.push({index:n,occupied:!!summary,last:index.last===n&&!!summary,...(summary||{})});
   }
   if(changed)await writeIndex(index);
   return slots;
  },
  async load(n){await init();return parse(await backend.read(slotKey(n)));},
  // raw: the game already turned into JSON, when the caller has it, so a 1-2 MB save isn't serialised twice.
  async save(n,game,raw=JSON.stringify(game)){
   const key=slotKey(n);await init();
   await backend.write(key,raw);
   const index=await readIndex();index.slots[n]=slotSummary(game);index.last=n;await writeIndex(index);
  },
  async remove(n){
   const key=slotKey(n);await init();
   await backend.remove(key);
   const index=await readIndex();delete index.slots[n];if(index.last===n)index.last=null;await writeIndex(index);
  },
 };
}
