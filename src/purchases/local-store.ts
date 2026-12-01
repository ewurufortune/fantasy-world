import * as FS from 'expo-file-system/legacy';
import {Platform} from 'react-native';
const key='ep2-purchases-v1',path=FS.documentDirectory+key+'.json';
export type Ledger={startedAt:number;delivered:Record<string,boolean>;pending:{id:string;amount:number}[]};
export async function readLedger():Promise<Ledger|null>{const raw=Platform.OS==='web'?localStorage.getItem(key):(await FS.getInfoAsync(path)).exists?await FS.readAsStringAsync(path):(await FS.getInfoAsync(path+'.tmp')).exists?await FS.readAsStringAsync(path+'.tmp'):null;return raw?JSON.parse(raw):null;}
export async function writeLedger(value:Ledger){const raw=JSON.stringify(value);if(Platform.OS==='web')localStorage.setItem(key,raw);else{const temp=path+'.tmp';await FS.writeAsStringAsync(temp,raw);await FS.moveAsync({from:temp,to:path});}}
