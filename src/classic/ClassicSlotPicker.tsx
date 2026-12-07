import {useEffect,useState} from 'react';
import {ActivityIndicator,Pressable,ScrollView,StyleSheet,View} from 'react-native';
import {checkPremium} from '../purchases/premium-access';
import {slotLocked} from '../../strategy/classic-premium.js';
import PremiumLock from '../purchases/PremiumLock';
import Text from '../CampaignText';
import {listClassicSlots,clearClassic} from './classic-store';
import {usd} from './ui';
import {weekLabel,WeekLabel} from '../../strategy/classic-dates.js';
type Slot=Awaited<ReturnType<typeof listClassicSlots>>[number];
// Classic save slots: tap a saved career to continue it, tap an empty slot (or Start New Game) to begin a new one.
// Deleting asks first, inside the sheet, so it works the same on phones and the web.
// Slot 1 is free. Slots 2 to 5 need Premium to start a new career; a career already saved there stays playable.
// Locked slots stay quiet (no crowns or Premium labels); the only upsell is one small text link, plus tapping a locked slot.
export default function ClassicSlotPicker({onContinue,onNew,onClose,onPremium}:{onContinue:(n:number)=>void;onNew:(n:number)=>void;onClose:()=>void;onPremium:()=>void}){
 const [slots,setSlots]=useState<Slot[]>([]),[busy,setBusy]=useState(true),[error,setError]=useState(''),[confirm,setConfirm]=useState<Slot|null>(null),[premium,setPremium]=useState(false),[lockOpen,setLockOpen]=useState(false);
 async function refresh(){setBusy(true);setError('');try{const [list,on]=await Promise.all([listClassicSlots(),checkPremium()]);setSlots(list);setPremium(on);}catch{setError('Could not read your Career Mode saves. Please retry.');}finally{setBusy(false);}}
 useEffect(()=>{void refresh();},[]);
 async function remove(slot:Slot){setBusy(true);try{await clearClassic(slot.index);setConfirm(null);await refresh();}catch{setError('Could not delete that save. Please retry.');setBusy(false);}}
 const locked=(x:Slot)=>!x.occupied&&slotLocked(x.index,premium),free=slots.find(x=>!x.occupied&&!locked(x)),anyLocked=slots.some(locked);
 if(lockOpen)return <PremiumLock title="More save slots" body="Slot 1 is free. Premium opens slots 2 to 5, so you can keep up to five Career Mode saves going at once." perks={['All 5 Career Mode save slots','+50 energy every week (150 instead of 100)','Tokyo, São Paulo, Sydney, London and Lagos','God Mode: 300 energy a week and double followers']} onPremium={()=>{setLockOpen(false);onPremium();}} onClose={()=>setLockOpen(false)}/>;
 if(confirm)return <View style={s.sheet}><Text style={s.title}>Delete this save?</Text><Text style={s.body}>{`Slot ${confirm.index+1}: ${confirm.name}, ${confirm.date?weekLabel({date:confirm.date,week:0},0,{year:true}):`week ${confirm.week}`}. This career will be gone for good.`}</Text>
  {error?<Text accessibilityRole="alert" style={s.error}>{error}</Text>:null}
  <View style={s.row}><Pressable accessibilityRole="button" disabled={busy} onPress={()=>setConfirm(null)} style={({pressed})=>[s.button,{opacity:pressed?.6:1}]}><Text style={s.buttonText}>Keep it</Text></Pressable>
   <Pressable accessibilityRole="button" disabled={busy} onPress={()=>void remove(confirm)} style={({pressed})=>[s.button,s.danger,{opacity:pressed||busy?.6:1}]}><Text style={[s.buttonText,{color:'#fff'}]}>Delete</Text></Pressable></View></View>;
 return <View style={s.sheet}><Text style={s.title}>Your saves</Text>{busy&&!slots.length?<ActivityIndicator color="#af86c1"/>:null}
  <ScrollView contentContainerStyle={{gap:10}}>{slots.map(slot=><Pressable key={slot.index} accessibilityRole="button" accessibilityLabel={`Slot ${slot.index+1}${slot.occupied?`: ${slot.name}`:locked(slot)?', locked':', empty'}`} disabled={busy} onPress={()=>slot.occupied?onContinue(slot.index):locked(slot)?setLockOpen(true):onNew(slot.index)} style={({pressed})=>[s.card,slot.last&&s.current,!slot.occupied&&s.empty,locked(slot)&&s.locked,{opacity:pressed?.7:busy?.6:1}]}>
   <View style={[s.badge,slot.occupied&&s.badgeFilled]}><Text translate={false} style={[s.badgeText,slot.occupied&&{color:'#fff'}]}>{String(slot.index+1)}</Text></View>
   <View style={{flex:1,gap:2}}>{slot.occupied?<>
    <Text style={s.meta} numberOfLines={1}>{`Slot ${slot.index+1}${slot.last?' · Last played':''}`}</Text>
    <Text translate={false} numberOfLines={1} style={s.name}>{slot.name}</Text>
    <Text style={s.meta} numberOfLines={1}>{slot.date?WeekLabel({date:slot.date,week:0},0,{year:true}):`Week ${slot.week}`}</Text>
    <Text style={s.meta} numberOfLines={1}>{`${slot.tierName}${slot.ended?' · Career ended':''} · ${usd(slot.money||0)}`}</Text>
   </>:locked(slot)?<><Text style={s.meta}>{`Slot ${slot.index+1}`}</Text><Text style={[s.name,s.lockedName]}>Locked</Text></>:<><Text style={s.meta}>{`Slot ${slot.index+1}`}</Text><Text style={[s.name,{color:'#F3F1EC'}]}>Start new game</Text></>}</View>
   {locked(slot)?null:slot.occupied?<Pressable accessibilityRole="button" accessibilityLabel={`Delete slot ${slot.index+1}`} disabled={busy} hitSlop={10} onPress={()=>setConfirm(slot)} style={({pressed})=>[s.small,{opacity:pressed?.5:1}]}><Text style={s.smallText}>Delete</Text></Pressable>:<Text translate={false} style={s.chevron}>›</Text>}
  </Pressable>)}</ScrollView>
  {error?<Text accessibilityRole="alert" style={s.error}>{error}</Text>:null}
  {error&&!slots.length?<Pressable accessibilityRole="button" disabled={busy} onPress={()=>void refresh()} style={({pressed})=>[s.button,s.primary,{opacity:pressed?.6:1}]}><Text style={[s.buttonText,{color:'#fff'}]}>Retry</Text></Pressable>:null}
  {slots.length?free?<Pressable accessibilityRole="button" disabled={busy} onPress={()=>onNew(free.index)} style={({pressed})=>[s.button,s.primary,{opacity:pressed?.6:1}]}><Text style={[s.buttonText,{color:'#fff'}]}>Start New Game</Text></Pressable>:anyLocked?<><Text style={[s.meta,{textAlign:'center'}]}>Slot 1 is in use. Delete it to start a new game.</Text><Pressable accessibilityRole="link" hitSlop={8} onPress={()=>setLockOpen(true)} style={({pressed})=>[s.link,{opacity:pressed?.5:1}]}><Text style={s.linkText}>Need more slots?</Text></Pressable></>:<Text style={[s.meta,{textAlign:'center'}]}>All slots are full. Delete a save to start a new game.</Text>:null}
  <Pressable accessibilityRole="button" disabled={busy&&!error} onPress={onClose} style={({pressed})=>[s.close,{opacity:pressed?.5:1}]}><Text style={s.closeText}>Cancel</Text></Pressable></View>;
}
const s=StyleSheet.create({sheet:{backgroundColor:'#191A1D',borderWidth:1,borderColor:'rgba(243,241,236,.10)',borderRadius:18,padding:16,gap:8,maxHeight:'90%',width:'100%',maxWidth:520,alignSelf:'center'},title:{fontSize:22,fontFamily:'GLSansHeavy',letterSpacing:-.5,color:'#F3F1EC',textAlign:'center',marginBottom:4},body:{fontSize:15,color:'#A9A6A0',textAlign:'center'},error:{color:'#FF8A7E',textAlign:'center'},card:{flexDirection:'row',alignItems:'center',gap:14,padding:14,borderRadius:12,backgroundColor:'#24252A',borderWidth:1,borderColor:'rgba(243,241,236,.16)'},current:{borderWidth:2,borderColor:'#3DDC97'},empty:{borderStyle:'solid',borderColor:'rgba(243,241,236,.28)',backgroundColor:'#24252A'},locked:{borderStyle:'solid',borderColor:'rgba(243,241,236,.10)',backgroundColor:'#1C1D21',opacity:.75},lockedName:{fontWeight:'600',color:'#8A8883'},link:{alignSelf:'center',paddingVertical:2},linkText:{fontSize:13,color:'#3DDC97',textDecorationLine:'underline'},badge:{width:42,height:42,borderRadius:21,alignItems:'center',justifyContent:'center',backgroundColor:'#2A2B30'},badgeFilled:{backgroundColor:'#FF4B3A'},badgeText:{fontSize:16,fontFamily:'GLMono',color:'#F3F1EC'},name:{fontSize:17,fontFamily:'GLSansBold',color:'#F3F1EC'},meta:{fontSize:14,color:'#A9A6A0'},chevron:{fontSize:26,color:'#A9A6A0',paddingHorizontal:4},small:{paddingVertical:6,paddingHorizontal:10,borderRadius:12,backgroundColor:'#2A2B30'},smallText:{fontSize:13,fontWeight:'700',color:'#FF8A7E'},row:{flexDirection:'row',gap:10,justifyContent:'center',marginTop:8},button:{paddingVertical:13,paddingHorizontal:20,borderRadius:12,backgroundColor:'#2A2B30',alignItems:'center'},buttonText:{fontSize:16,fontFamily:'GLSansBold',color:'#F3F1EC'},primary:{backgroundColor:'#FF4B3A',marginTop:4},danger:{backgroundColor:'#C23B4E'},close:{alignSelf:'center',paddingVertical:10,paddingHorizontal:24},closeText:{fontSize:16,fontWeight:'700',color:'#A9A6A0'}});
