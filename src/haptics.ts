import {Platform} from 'react-native';
// Quiet on web and on older installed builds without the native module.
// Feedback never delays or prevents the actual button action.
let lastTap=0;
export function tapHaptic(kind:'selection'|'action'='action'){
 if(Platform.OS==='web')return;
 const now=Date.now();if(now-lastTap<65)return;lastTap=now;
 try{
  const Haptics=require('expo-haptics') as typeof import('expo-haptics');
  void (kind==='selection'?Haptics.selectionAsync():Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)).catch(()=>{});
 }catch{/* The next native build enables feedback on older installations. */}
}
// Results: a firm buzz for wins, a double buzz for warnings and failures.
export function outcomeHaptic(kind:'success'|'warning'|'error'){
 if(Platform.OS==='web')return;
 try{
  const Haptics=require('expo-haptics') as typeof import('expo-haptics');
  const type={success:Haptics.NotificationFeedbackType.Success,warning:Haptics.NotificationFeedbackType.Warning,error:Haptics.NotificationFeedbackType.Error}[kind];
  void Haptics.notificationAsync(type).catch(()=>{});
 }catch{/* The next native build enables feedback on older installations. */}
}
// A level-up: a heavy thump as the title lands, then the success buzz.
export function celebrateHaptic(){
 if(Platform.OS==='web')return;
 try{
  const Haptics=require('expo-haptics') as typeof import('expo-haptics');
  void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy).catch(()=>{});
  setTimeout(()=>{void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(()=>{});},140);
 }catch{/* The next native build enables feedback on older installations. */}
}
// Deed scenes: one impact per hit (a sword strike, a hammer on the anvil).
let lastImpact=0;
export function impactHaptic(kind:'light'|'medium'|'heavy'='medium'){
 if(Platform.OS==='web')return;
 const now=Date.now();if(now-lastImpact<90)return;lastImpact=now;
 try{
  const Haptics=require('expo-haptics') as typeof import('expo-haptics');
  const style={light:Haptics.ImpactFeedbackStyle.Light,medium:Haptics.ImpactFeedbackStyle.Medium,heavy:Haptics.ImpactFeedbackStyle.Heavy}[kind];
  void Haptics.impactAsync(style).catch(()=>{});
 }catch{/* The next native build enables feedback on older installations. */}
}
