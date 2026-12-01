import * as FileSystem from 'expo-file-system/legacy';
const path=FileSystem.documentDirectory+'annual-profile.json';
export async function loadProfile(){const info=await FileSystem.getInfoAsync(path);return info.exists?JSON.parse(await FileSystem.readAsStringAsync(path)):null;}
export async function saveProfile(value:unknown){await FileSystem.writeAsStringAsync(path,JSON.stringify(value));}
