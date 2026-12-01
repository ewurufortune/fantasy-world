import {useState,type ReactNode} from 'react';
import {Image,Linking,Platform,Pressable,StyleSheet,View} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import {manipulateAsync,SaveFormat} from 'expo-image-manipulator';
import Text from '../CampaignText';
import MusicCover from '../MusicCover';
import {tapHaptic} from '../haptics';

// Optional cover art from the player's own photos for songs, albums, music videos and tours.
// The picked photo is cropped, shrunk and kept inside the save as a small JPEG, so it survives restarts,
// app updates and save copies. Without one, the game's own generated cover is used as before.

export type CoverShape='square'|'wide';
const SHAPE={square:{aspect:[1,1] as [number,number],width:480},wide:{aspect:[16,9] as [number,number],width:640}};
export const coverShapeOf=(type:string):CoverShape=>type==='Video Shoots'||type==='Promotional Tours'?'wide':'square';

const DENIED='Photo access is off for this app. Turn it on in Settings to pick a cover, or keep the default cover.';

async function launch(aspect:[number,number]){
 return ImagePicker.launchImageLibraryAsync({mediaTypes:['images'],allowsEditing:true,aspect,quality:1});
}

/** Opens the photo library and returns the chosen cover as a data URI, or null if the player backed out. Throws a friendly message on failure. */
export async function pickCover(shape:CoverShape):Promise<string|null>{
 const {aspect,width}=SHAPE[shape];
 let result:ImagePicker.ImagePickerResult;
 try{result=await launch(aspect);}
 catch{
  // The system picker normally needs no permission. If this device insists, ask once and try again.
  const perm=await ImagePicker.requestMediaLibraryPermissionsAsync().catch(()=>null);
  if(!perm?.granted)throw Error(DENIED);
  result=await launch(aspect);
 }
 if(result.canceled||!result.assets?.[0])return null;
 const asset=result.assets[0],want=aspect[0]/aspect[1];
 let w=asset.width,h=asset.height;if(w/h>want)w=Math.round(h*want);else h=Math.round(w/want);
 const image=await manipulateAsync(asset.uri,[{crop:{originX:Math.round((asset.width-w)/2),originY:Math.round((asset.height-h)/2),width:w,height:h}},{resize:{width,height:Math.round(width/want)}}],{format:SaveFormat.JPEG,compress:.62,base64:true});
 if(!image.base64)throw Error('Could not read that photo. Please choose another.');
 return `data:image/jpeg;base64,${image.base64}`;
}

const canOpenSettings=Platform.OS!=='web';

/** "Cover art · optional": a preview with buttons to choose a photo or go back to the game's cover. */
export function CoverChoice({value,onChange,item,shape='square',label='COVER ART',hint,fallback}:{fallback?:ReactNode;value?:string|null;onChange:(uri:string|null)=>void;item:{id:string;name:string;kind?:'album'|'track'};shape?:CoverShape;label?:string;hint?:string}){
 const [error,setError]=useState(''),[busy,setBusy]=useState(false);
 const wide=shape==='wide',pw=wide?112:72,ph=wide?63:72;
 async function choose(){
  if(busy)return;tapHaptic();setError('');setBusy(true);
  try{const uri=await pickCover(shape);if(uri)onChange(uri);}
  catch(e:any){setError(String(e?.message||'Could not open your photos. Please try again.'));}
  finally{setBusy(false);}
 }
 return <View style={c.card}>
  <View style={c.row}>
   <View style={{width:pw,height:ph,borderRadius:8,overflow:'hidden',backgroundColor:'#e7ecf4',alignItems:'center',justifyContent:'center'}}>
    {value?<Image accessibilityLabel="Your cover" source={{uri:value}} resizeMode="cover" style={{width:pw,height:ph}}/>:fallback??<MusicCover item={{...item,name:item.name||'Untitled'}} size={Math.max(pw,ph)}/>}
   </View>
   <View style={{flex:1,gap:3}}>
    <Text style={c.kicker}>{label} · OPTIONAL</Text>
    <Text style={c.body}>{value?'Using your photo.':hint||'Pick one from your photos, or keep the game\'s cover.'}</Text>
    <View style={[c.row,{gap:8,marginTop:4,flexWrap:'wrap'}]}>
     <Pressable accessibilityRole="button" accessibilityLabel="Choose a cover from your photos" disabled={busy} onPress={choose} style={({pressed})=>[c.button,(pressed||busy)&&{opacity:.6}]}><Text style={c.buttonText}>{busy?'Opening…':value?'Change photo':'Choose from photos'}</Text></Pressable>
     {value?<Pressable accessibilityRole="button" accessibilityLabel="Use the default cover" onPress={()=>{tapHaptic();setError('');onChange(null);}} style={({pressed})=>[c.plain,pressed&&{opacity:.6}]}><Text style={c.plainText}>Use default</Text></Pressable>:null}
    </View>
   </View>
  </View>
  {error?<Text accessibilityRole="alert" style={c.error}>{error}{error===DENIED&&canOpenSettings?<Text style={c.link} onPress={()=>void Linking.openSettings().catch(()=>{})}> Open Settings</Text>:null}</Text>:null}
 </View>;
}

const c=StyleSheet.create({
 card:{padding:12,borderRadius:15,borderWidth:1,borderColor:'#d7e0ed',backgroundColor:'#ffffff',gap:8},
 row:{flexDirection:'row',alignItems:'center',gap:12},
 kicker:{fontSize:9,fontWeight:'800',letterSpacing:1.5,color:'#4678b6'},
 body:{fontSize:12,lineHeight:17,color:'#3f5571'},
 button:{backgroundColor:'#0756d8',paddingHorizontal:12,paddingVertical:8,borderRadius:10},
 buttonText:{color:'#fff',fontSize:12,fontWeight:'800'},
 plain:{paddingHorizontal:10,paddingVertical:8,borderRadius:10,borderWidth:1,borderColor:'#d7e0ed'},
 plainText:{color:'#17375e',fontSize:12,fontWeight:'700'},
 error:{fontSize:12,lineHeight:17,color:'#8d253f'},
 link:{color:'#0756d8',fontWeight:'800'},
});
