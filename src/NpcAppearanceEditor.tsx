import Text from './CampaignText';
import {sound} from './audio';
import {tapHaptic} from './haptics';
import {assertNpcEditing} from './npc-editing.mjs';
import {useEffect,useState} from 'react';
import {ActivityIndicator,AppState,Modal,Image,Pressable,View} from 'react-native';
import {InsetView} from './SafeInsets';
import PlayerCustomization from './PlayerCustomization';
import {GameButton} from './GameUI';
import {readMembership} from './purchases/membership';
import looks from '../strategy/assets/circle-appearances.json';
import type {Appearance} from './character-types';
import {defaultAppearance} from './character.mjs';
export default function NpcAppearanceEditor({character,onSave}:{character:any;onSave:(appearance:Appearance)=>Promise<unknown>|void}){
 const [premium,setPremium]=useState(false),[open,setOpen]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState('');
 useEffect(()=>{let alive=true;const check=()=>void readMembership().then(value=>{if(alive)setPremium(!!value);});check();const sub=AppState.addEventListener('change',s=>{if(s==='active')check();});return()=>{alive=false;sub.remove();};},[]);
 if(!character||['ivan','player'].includes(character.id))return null;
 async function save(appearance:Appearance){setBusy(true);try{const membership=await readMembership();setPremium(!!membership);assertNpcEditing(character,membership);const result=await onSave(appearance);if(result===false)throw Error('Could not save this appearance. Please retry.');setOpen(false);}catch(e){setError(e instanceof Error?e.message:'Could not save.');}finally{setBusy(false);}}
 return <><Pressable accessibilityRole="button" accessibilityLabel="Edit appearance" accessibilityState={{disabled:!premium}} disabled={!premium} hitSlop={8} onPress={()=>{sound('menu-open');tapHaptic();setError('');setOpen(true);}} style={{alignSelf:'flex-end',flexDirection:'row',alignItems:'center',gap:5,paddingVertical:9,paddingHorizontal:4,opacity:premium?1:.5}}>{premium?null:<Image source={require('../assets/ui/social/crown.png')} style={{width:18,height:18}}/>}<Text style={{fontSize:12,color:'#795c86'}}>Edit appearance</Text></Pressable><Modal visible={open} animationType="slide" onRequestClose={()=>{if(!busy)setOpen(false);}}><InsetView style={{flex:1,backgroundColor:'#f1e3f8'}}><Text style={{fontSize:20,fontWeight:'800',textAlign:'center',padding:10}}>Edit {character.name}</Text>{error?<Text accessibilityRole="alert" style={{color:'#9b2347',padding:12}}>{error}</Text>:null}<View style={{flex:1}} pointerEvents={busy?'none':'auto'}><PlayerCustomization appearance={character.appearance||(looks as Record<string,Appearance>)[character.portraitKey]||defaultAppearance} onSave={a=>void save(a)} onCancel={()=>setOpen(false)}/></View>{busy&&<ActivityIndicator/>}</InsetView></Modal></>;
}
