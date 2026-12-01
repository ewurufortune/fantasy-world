import {createContext,useCallback,useContext,useEffect,useMemo,useState,type ReactNode} from 'react';
import {Image,Platform,Pressable,StyleSheet,View} from 'react-native';
import {Ionicons,MaterialIcons} from '@expo/vector-icons';
import Text from '../../CampaignText';
import Cover,{customCoverFor} from '../../MusicCover';
import {tapHaptic} from '../../haptics';
import * as ImagePicker from 'expo-image-picker';
import {manipulateAsync,SaveFormat} from 'expo-image-manipulator';
import * as Apps from '../../../strategy/classic-apps.js';
import {STAR} from '../../../strategy/classic-data/star.js';
import {CELEBRITY_FACES} from '../celebrity-faces';
import {PortraitRenderer,requestPortrait,type PortraitPose} from '../../PortraitCache';
import type {Appearance} from '../../character-types';

// Shared pieces for the Essential Popstar 1 app screens: its avatars, images,
// number format and the black stack header its router drew over most apps.
export const A:any=Apps;
export {Ionicons,MaterialIcons};

export const IMG={
 apps:{
  amusic:require('../../../assets/apps/amusic.webp'),billboard:require('../../../assets/apps/billboard.webp'),ledger:require('../../../assets/apps/ledger.webp'),browser:require('../../../assets/apps/browser.webp'),forbes:require('../../../assets/apps/forbes.webp'),travel:require('../../../assets/apps/travel.webp'),imdb:require('../../../assets/apps/imdb.png'),
  instagram:require('../../../assets/apps/instagram.webp'),mail:require('../../../assets/apps/mail.webp'),messages:require('../../../assets/apps/messages.webp'),shopping:require('../../../assets/apps/shopping.webp'),brands:require('../../../assets/apps/brands.webp'),
  spotify:require('../../../assets/apps/spotify.webp'),ticketmaster:require('../../../assets/apps/ticketmaster.webp'),tiktok:require('../../../assets/apps/tiktok.webp'),
  x:require('../../../assets/apps/x.webp'),youtube:require('../../../assets/apps/youtube.png'),twitch:require('../../../assets/apps/twitch.webp'),kick:require('../../../assets/apps/kick.webp'),
 },
 aesthetics:[
  require('../../../assets/ep1/aesthetic_1.webp'),require('../../../assets/ep1/aesthetic_2.webp'),require('../../../assets/ep1/aesthetic_3.webp'),require('../../../assets/ep1/aesthetic_4.webp'),require('../../../assets/ep1/aesthetic_5.webp'),
  require('../../../assets/ep1/aesthetic_6.webp'),require('../../../assets/ep1/aesthetic_7.webp'),require('../../../assets/ep1/aesthetic_8.webp'),require('../../../assets/ep1/aesthetic_9.webp'),require('../../../assets/ep1/aesthetic_10.webp'),
 ],
 products:[
  require('../../../assets/ep1/product_1.webp'),require('../../../assets/ep1/product_2.webp'),require('../../../assets/ep1/product_3.webp'),require('../../../assets/ep1/product_4.webp'),
  require('../../../assets/ep1/product_5.webp'),require('../../../assets/ep1/product_6.webp'),require('../../../assets/ep1/product_7.webp'),
 ],
 playlists:[require('../../../assets/ep1/playlist_1.webp'),require('../../../assets/ep1/playlist_2.webp'),require('../../../assets/ep1/playlist_3.webp'),require('../../../assets/ep1/playlist_4.webp')],
 billboard:[require('../../../assets/ep1/billboard_1.webp'),require('../../../assets/ep1/billboard_2.webp'),require('../../../assets/ep1/billboard_3.webp')],
 browserLogo:require('../../../assets/ep1/browser_logo.webp'),
};

// A stable 0..1 number for a key, so "days ago", view counts and colours don't jump between renders.
export function seed(key:string|number){let h=2166136261;const s=String(key);for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619);}return ((h>>>0)%100000)/100000;}
export const pickSeed=<T=any,>(key:string|number,list:T[]):T=>list[Math.floor(seed(key)*list.length)%list.length];

// EP1's formatNumber: 1.2K, 3.4M, 1.1B.
export function fmt(n:number){const v=Math.round(n||0),a=Math.abs(v);if(a>=1e9)return `${(v/1e9).toFixed(1)}B`;if(a>=1e6)return `${(v/1e6).toFixed(1)}M`;if(a>=1e3)return `${(v/1e3).toFixed(1)}K`;return String(v);}
export const money=(n:number)=>`$${Math.round(n||0).toLocaleString('en-US')}`;
export const handleOf=(name:string)=>`@${String(name||'').toLowerCase().replace(/[^a-z0-9]/g,'')}`;

// CharacterImage: EP1 drew characters without a portrait as a coloured circle with initials.
const FALLBACK=['#FF6B6B','#4ECDC4','#FF9F1C','#2EC4B6','#E71D36','#011627','#FDCA40','#7B2CBF','#3A86FF','#8AC926','#6A0572','#FB5607','#3D348B','#F15BB5','#4CC9F0'];
function colorFor(name:string){let h=0;for(let i=0;i<name.length;i++)h=name.charCodeAt(i)+((h<<5)-h);return FALLBACK[Math.abs(h)%FALLBACK.length];}
function initials(name:string){const p=String(name||'?').trim().split(' ');return p.length===1?p[0].charAt(0).toUpperCase():(p[0].charAt(0)+p[p.length-1].charAt(0)).toUpperCase();}
// Every Popstar 2 celebrity has a face baked from the look the city scenes draw them with (scripts/build-celebrity-faces.mjs).
// Names are matched loosely so "Beyonce" finds "Beyoncé".
const norm=(name:string)=>String(name||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]/g,'');
const CELEB_BY_NAME=new Map<string,string>((STAR as any).celebrities.map((c:any)=>[norm(c.name),c.id]));
/** The baked face for a celebrity, by id or name, or null for anyone who isn't one. */
export function celebFace(name:string,celebId?:string|null):number|null{
 const id=celebId&&CELEBRITY_FACES[celebId]?celebId:CELEB_BY_NAME.get(norm(name));
 return id?CELEBRITY_FACES[id]??null:null;
}
const BACKDROPS=['#f3d9de','#d9e8f3','#e4dcf2','#d8efe4','#f5e6cf','#dfe3ea','#f0dbe9','#d6ecee'];
const backdropFor=(name:string)=>BACKDROPS[Math.floor(seed(norm(name))*BACKDROPS.length)%BACKDROPS.length];

// Your own face when you haven't picked a photo: a snapshot of your character, cropped like the celebrity faces.
// It's only rendered (once, then cached on disk) when a screen first shows you without a photo.
const PlayerFace=createContext<{name:string;uri:string|null;want:()=>void;appearance?:Appearance}>({name:'',uri:null,want:()=>{}});
/** Your character's look, for screens that picture you (the place screens' action photos). */
export const usePlayerAppearance=()=>useContext(PlayerFace).appearance;
export function PlayerFaceProvider({name,appearance,children}:{name:string;appearance?:Appearance;children:ReactNode}){
 const [wanted,setWanted]=useState(false);
 const [shot,setShot]=useState<{appearance?:Appearance;uri:string|null}>({uri:null});
 useEffect(()=>{let live=true;if(wanted&&appearance)requestPortrait(appearance).then(uri=>{if(live)setShot({appearance,uri});}).catch(()=>{});return()=>{live=false;};},[appearance,wanted]);
 const want=useCallback(()=>setWanted(true),[]);
 const value=useMemo(()=>({name,uri:shot.appearance===appearance?shot.uri:null,want,appearance}),[name,shot,appearance,want]);
 return <PlayerFace.Provider value={value}>{children}{wanted?<PortraitRenderer/>:null}</PlayerFace.Provider>;
}
// The snapshot is 484×770 of the 1200×1250 Rive viewport (contain, letterboxed); the face crop is (528,34,290,290) there.
const SNAP=484/1200,CROP={x:528*SNAP,y:(770-1250*SNAP)/2+34*SNAP,w:290*SNAP};
function SnapshotFace({uri,size}:{uri:string;size:number}){
 const k=size/CROP.w;
 return <Image source={{uri}} resizeMode="stretch" style={{position:'absolute',width:484*k,height:770*k,left:-CROP.x*k,top:-CROP.y*k}}/>;
}

/** Your character holding a pose, as a snapshot (484×770 of the Rive viewport, like the face's), or null until it's
 * rendered. Each pose renders once, the first time a screen asks for it, and is then cached on disk. */
export function usePlayerPose(pose:PortraitPose|null){
 const me=useContext(PlayerFace);
 const [shot,setShot]=useState<{key:string;uri:string}|null>(null);
 const key=pose&&me.appearance?`${pose.action}|${JSON.stringify(me.appearance)}`:'';
 useEffect(()=>{
  if(!pose||!me.appearance)return;
  let live=true;me.want();
  requestPortrait(me.appearance,pose).then(uri=>{if(live)setShot({key,uri});}).catch(()=>{});
  return()=>{live=false;};
 },[key]);
 return shot&&shot.key===key?shot.uri:null;
}
/** Where the Rive viewport (1200×1250, contained) sits in a 484×770 snapshot. */
export const SNAPSHOT={width:484,height:770,scale:SNAP,top:(770-1250*SNAP)/2};

/** A person's picture: their photo if they have one, their game avatar if they're a celebrity (or you), else EP1's initials. */
export function Avatar({name,uri,celebId,size=50,square=false,style,fallback}:{name:string;uri?:string|null;celebId?:string|null;size?:number;square?:boolean;style?:any;fallback?:ReactNode}){
 const me=useContext(PlayerFace);
 const r=square?0:size/2;
 const face=uri?null:celebFace(name,celebId),isMe=!uri&&!face&&!!name&&name===me.name,mine=isMe&&!!me.uri;
 useEffect(()=>{if(isMe)me.want();},[isMe,me.want]);
 if(uri)return <Image accessibilityLabel={name} source={{uri}} resizeMode="cover" style={[{width:size,height:size,borderRadius:r,overflow:'hidden'},style]}/>;
 if(face||mine)return <View accessible accessibilityLabel={name} style={[{width:size,height:size,borderRadius:r,overflow:'hidden',backgroundColor:backdropFor(name)},style]}>
  {face?<Image source={face} resizeMode="cover" style={{width:size,height:size}}/>:<SnapshotFace uri={me.uri!} size={size}/>}
 </View>;
 if(fallback)return <>{fallback}</>;
 return <View accessible accessibilityLabel={name} style={[{width:size,height:size,borderRadius:r,overflow:'hidden',backgroundColor:colorFor(name||'?'),alignItems:'center',justifyContent:'center'},style]}><Text translate={false} style={{color:'#fff',fontWeight:'bold',fontSize:size*.4}}>{initials(name)}</Text></View>;
}
export const playerAvatar=(game:any)=>game.player.avatarUri||null;

// Square or wide song art, cropped from Popstar 2's generated covers (or the photo a post was made with).
export function Art({item,width,height,radius=0,style}:{item:{id:string;name:string;kind?:'album'|'track';cover?:string};width:number;height?:number;radius?:number;style?:any}){
 const h=height??width,cover=item.cover||customCoverFor(item.id);
 if(cover)return <Image source={{uri:cover}} resizeMode="cover" style={[{width,height:h,borderRadius:radius},style]}/>;
 const size=Math.max(width,h)*1.14;
 return <View style={[{width,height:h,borderRadius:radius,overflow:'hidden',alignItems:'center',justifyContent:'center'},style]}><View style={{width:size,height:size,flexShrink:0}}><Cover item={item} size={size}/></View></View>;
}
export const songArt=(p:any)=>({id:p.id,name:p.name,kind:(p.type==='Album'?'album':'track') as 'album'|'track',cover:p.cover});

export function Tap({onPress,children,style,label,disabled}:{onPress?:()=>void;children:ReactNode;style?:any;label?:string;disabled?:boolean}){
 return <Pressable accessibilityRole="button" accessibilityLabel={label} disabled={disabled||!onPress} onPress={()=>{tapHaptic();onPress?.();}} style={({pressed})=>[style,pressed&&{opacity:.7}]}>{children}</Pressable>;
}

// The default stack header EP1's router drew: black bar, white back chevron and title.
export function StackHeader({title,onBack,light=false,right}:{title?:string;onBack:()=>void;light?:boolean;right?:ReactNode}){
 const tint=light?'#000':'#fff';
 return <View style={[h.bar,{backgroundColor:light?'#fff':'#000',borderBottomColor:light?'#d8d8d8':'#222'}]}>
  <Pressable accessibilityRole="button" accessibilityLabel="Back" onPress={()=>{tapHaptic();onBack();}} hitSlop={10} style={h.back}><Ionicons name="chevron-back" size={28} color={tint}/>{Platform.OS==='ios'?<Text style={{color:tint,fontSize:17}}>Back</Text>:null}</Pressable>
  {title?<Text numberOfLines={1} style={[h.title,{color:tint}]}>{title}</Text>:null}
  <View style={h.right}>{right}</View>
 </View>;
}
const h=StyleSheet.create({
 bar:{height:48,flexDirection:'row',alignItems:'center',justifyContent:'center',borderBottomWidth:StyleSheet.hairlineWidth},
 back:{position:'absolute',left:4,top:0,bottom:0,flexDirection:'row',alignItems:'center',zIndex:2},
 title:{fontSize:17,fontWeight:'600',maxWidth:'60%'},
 right:{position:'absolute',right:12,top:0,bottom:0,justifyContent:'center'},
});

// EP1's floating back pill for screens that hid the stack header.
export function BackPill({onBack,dark=true}:{onBack:()=>void;dark?:boolean}){
 return <Pressable accessibilityRole="button" accessibilityLabel="Back" onPress={()=>{tapHaptic();onBack();}} style={{position:'absolute',bottom:120,right:20,borderRadius:25,overflow:'hidden',backgroundColor:dark?'rgba(0,0,0,.55)':'rgba(255,255,255,.85)',flexDirection:'row',alignItems:'center',paddingHorizontal:16,paddingVertical:12,zIndex:20}}>
  <MaterialIcons name="arrow-back" size={20} color={dark?'#fff':'#000'}/><Text style={{color:dark?'#fff':'#000',marginLeft:8,fontSize:16,fontWeight:'600'}}>Back</Text>
 </Pressable>;
}

// EP1 let you pick a photo for posts, profiles and products. Saved small, inside the save, so it never goes missing.
export async function pickPhoto(aspect:[number,number],width=420):Promise<string|null>{
 const result=await ImagePicker.launchImageLibraryAsync({mediaTypes:['images'],allowsEditing:true,aspect,quality:1});
 if(result.canceled||!result.assets?.[0])return null;
 const asset=result.assets[0],want=aspect[0]/aspect[1];
 let w=asset.width,h=asset.height;if(w/h>want)w=Math.round(h*want);else h=Math.round(w/want);
 const image=await manipulateAsync(asset.uri,[{crop:{originX:Math.round((asset.width-w)/2),originY:Math.round((asset.height-h)/2),width:w,height:h}},{resize:{width,height:Math.round(width/want)}}],{format:SaveFormat.JPEG,compress:.6,base64:true});
 if(!image.base64)throw Error('Could not read that image. Please choose another.');
 return `data:image/jpeg;base64,${image.base64}`;
}

// Find any released package (yours or another artist's) by id.
export const pkgById=(game:any,id:string)=>[...game.packages.released,...game.npcPackages.released].find((p:any)=>p.id===id)||null;
export const totalSales=(game:any,id:string)=>(pkgById(game,id)?.weeklySales||[]).reduce((t:number,x:number)=>t+x,0);
