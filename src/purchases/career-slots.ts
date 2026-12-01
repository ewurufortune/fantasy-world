import * as FS from 'expo-file-system/legacy';
import {Platform} from 'react-native';
import {loadCampaign,saveCampaign} from '../strategy/campaign-store';
import {readMembership} from './membership';
const slotKey=(n:number)=>{if(!Number.isInteger(n)||n<0||n>3)throw Error('Invalid career slot.');return `ep2-premium-slot-${n}`;};
async function read(n:number){const key=slotKey(n),path=FS.documentDirectory+key+'.json';const raw=Platform.OS==='web'?localStorage.getItem(key):(await FS.getInfoAsync(path)).exists?await FS.readAsStringAsync(path):null;return raw?JSON.parse(raw):null;}
async function write(n:number,value:any){const key=slotKey(n),raw=JSON.stringify(value);if(Platform.OS==='web')localStorage.setItem(key,raw);else{const path=FS.documentDirectory+key+'.json';await FS.writeAsStringAsync(path+'.tmp',raw);await FS.moveAsync({from:path+'.tmp',to:path});}}
const activeSlot=(game:any)=>Number.isInteger(game?.careerSlot)&&game.careerSlot>=0&&game.careerSlot<=3?game.careerSlot:0;
export async function careerSlots(){const current=await loadCampaign(),saved=await Promise.all([0,1,2,3].map(read));if(current)saved[activeSlot(current)]=current;return saved.map((g,n)=>({index:n,occupied:!!g,current:!!current&&activeSlot(current)===n,name:g?.playerIdentity?.profile?.stageName||g?.playerIdentity?.profile?.name||'Your career',day:g?.day||1}));}
export async function startCareerInSlot(n:number,game:any){slotKey(n);if(n>0&&!await readMembership())throw Error('This slot is locked.');const old=await loadCampaign();if(old)await write(activeSlot(old),old);await saveCampaign({...game,careerSlot:n});}
export async function openCareerSlot(n:number){slotKey(n);const old=await loadCampaign();if(old&&activeSlot(old)===n)return old;const saved=await read(n);if(!saved)throw Error('This slot is empty.');if(old)await write(activeSlot(old),old);await saveCampaign({...saved,careerSlot:n});return loadCampaign();}
