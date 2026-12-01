import * as FileSystem from 'expo-file-system/legacy';
import {Platform} from 'react-native';
import {validLanguage} from '../localization/index.mjs';
export const DEFAULT_SETTINGS={effectsVolume:1,musicVolume:.3,playMode:'simple' as 'simple'|'complex',tutorial:false,languageChosen:false,language:'en',billboardStyle:'classic' as 'classic'|'modern',flashingLights:true,sceneSounds:true};
const key='faction-settings-v1',path=FileSystem.documentDirectory+key+'.json';
export async function loadSettings(){
 const raw=Platform.OS==='web'?globalThis.localStorage?.getItem(key):(await FileSystem.getInfoAsync(path)).exists?await FileSystem.readAsStringAsync(path):null;
 const saved=raw?JSON.parse(raw):{};
 return {...DEFAULT_SETTINGS,effectsVolume:typeof saved.effectsVolume==='number'?Math.max(0,Math.min(1,saved.effectsVolume)):1,musicVolume:typeof saved.musicVolume==='number'?Math.max(0,Math.min(1,saved.musicVolume)):.3,playMode:saved.playMode==='complex'?'complex' as const:'simple' as const,tutorial:saved.tutorial===true,languageChosen:saved.languageChosen===true||(saved.languageChosen===undefined&&['en','pt-BR','fr'].includes(saved.language)),language:validLanguage(saved.language),billboardStyle:saved.billboardStyle==='modern'?'modern' as const:'classic' as const,flashingLights:saved.flashingLights!==false,sceneSounds:saved.sceneSounds!==false};
}
export async function saveSettings(value:typeof DEFAULT_SETTINGS){
 if(Platform.OS==='web')globalThis.localStorage.setItem(key,JSON.stringify(value));
 else await FileSystem.writeAsStringAsync(path,JSON.stringify(value));
}
