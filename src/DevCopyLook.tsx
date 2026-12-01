import Text from './CampaignText';
import TextInput from './LocalizedTextInput';
import {useEffect,useState} from 'react';
import {Clipboard,Platform,Pressable,View} from 'react-native';
import {defaultAppearance} from './character.mjs';
import type {Appearance} from './character-types';

/** Exports editor values, not the converted Rive sleeve values. */
export default function DevCopyLook({appearance}:{appearance:Appearance}){
 const [copied,setCopied]=useState(false);
 const [fallback,setFallback]=useState('');
 useEffect(()=>{setCopied(false);setFallback('');},[appearance]);
 if(!__DEV__)return null;
 async function copy(){
  const value=JSON.stringify({format:'essential-popstar-look',version:1,appearance:{...defaultAppearance,...appearance,musicMode:0,talkMode:0}},null,2);
  try{
   if(Platform.OS==='web')await navigator.clipboard.writeText(value);
   else Clipboard.setString(value);
   setCopied(true);setFallback('');
  }catch{setCopied(false);setFallback(value);}
 }
 return <View style={{gap:6}}>
  <Pressable accessibilityRole="button" accessibilityLabel="Copy character look for development" onPress={copy} style={{alignSelf:'flex-start',paddingHorizontal:12,paddingVertical:8,borderRadius:12,backgroundColor:'#f8efff',borderWidth:1,borderColor:'#b99bcb'}}>
   <Text style={{fontSize:12,fontWeight:'800',color:'#6a4082'}}>{copied?'Copied!':'DEV · Copy look'}</Text>
  </Pressable>
  {!!fallback&&<><Text style={{fontSize:12,color:'#6a4082'}}>Select and copy your look below.</Text><TextInput accessibilityLabel="Character look to copy" multiline selectTextOnFocus value={fallback} style={{height:90,padding:8,backgroundColor:'#fff',color:'#392444',borderRadius:8,fontSize:11}}/></>}
 </View>;
}
