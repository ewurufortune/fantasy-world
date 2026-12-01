import * as FileSystem from 'expo-file-system/legacy';
import {hydrateMembership} from '../purchases/membership';
const path=FileSystem.documentDirectory+'industry-campaign-v2.json';
export async function loadCampaign(){const info=await FileSystem.getInfoAsync(path);return info.exists?hydrateMembership(JSON.parse(await FileSystem.readAsStringAsync(path))):null;}
export async function saveCampaign(value:unknown){await FileSystem.writeAsStringAsync(path,JSON.stringify(await hydrateMembership(value)));}
