import * as FileSystem from 'expo-file-system/legacy';
const path=FileSystem.documentDirectory+'story-mode-v2.json';
export async function loadStory(){const info=await FileSystem.getInfoAsync(path);return info.exists?JSON.parse(await FileSystem.readAsStringAsync(path)):null;}
export async function saveStory(value:unknown){await FileSystem.writeAsStringAsync(path,JSON.stringify(value));}
