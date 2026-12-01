import * as FS from 'expo-file-system/legacy';
import * as StoreReview from 'expo-store-review';
import {Platform} from 'react-native';
// Asks for an App Store / Google Play rating once per install. Any failure is swallowed so gameplay never waits on it.
const key='ep2-review-prompt-v1',path=FS.documentDirectory+key+'.json';
async function alreadyAsked(){if(Platform.OS==='web')return true;return (await FS.getInfoAsync(path)).exists;}
async function markAsked(){await FS.writeAsStringAsync(path,JSON.stringify({askedAt:Date.now()}));}
let pending=false;
export function requestReviewOnce(){
 if(pending)return;pending=true;
 void (async()=>{try{if(await alreadyAsked()||!(await StoreReview.isAvailableAsync()))return;await markAsked();await StoreReview.requestReview();}catch{}finally{pending=false;}})();
}
