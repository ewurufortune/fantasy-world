import {playerPortraitFrame} from './strategy/player-portrait-frame.mjs';
import {createContext,useContext,useEffect,useState,type ReactNode} from 'react';
import {ActivityIndicator,Image,View} from 'react-native';
import Character from './Character';
import {PortraitRenderer,requestPortrait} from './PortraitCache';
import {portraits} from './strategy/portraits';
import type {Appearance} from './character-types';
const PlayerPortrait=createContext<{appearance?:Appearance;uri:string|null;failed:boolean}>({uri:null,failed:false});
export function CampaignPortraitProvider({appearance,children}:{appearance?:Appearance;children:ReactNode}){
 const [portrait,setPortrait]=useState<{appearance?:Appearance;uri:string|null;failed:boolean}>({uri:null,failed:false});
 useEffect(()=>{let alive=true;if(appearance)requestPortrait(appearance).then(uri=>{if(alive)setPortrait({appearance,uri,failed:false});}).catch(()=>{if(alive)setPortrait({appearance,uri:null,failed:true});});return()=>{alive=false;};},[appearance]);
 const current=portrait.appearance===appearance?portrait:{appearance,uri:null,failed:false};
 return <PlayerPortrait.Provider value={current}>{children}<PortraitRenderer/></PlayerPortrait.Provider>;
}
export default function CampaignPortrait({character,style}:{character:any;style?:any}){
 const player=useContext(PlayerPortrait);
 const [customUri,setCustomUri]=useState<string|null>(null);
 useEffect(()=>{let live=true;setCustomUri(null);if(character.id!=='ivan'&&character.appearance)requestPortrait(character.appearance).then(uri=>{if(live)setCustomUri(uri);}).catch(()=>{});return()=>{live=false;};},[character.id,character.appearance]);
 const [size,setSize]=useState({width:126,height:126});
 const crop=playerPortraitFrame(size.width,size.height);
 if(character.id!=='ivan'&&!customUri)return <Image source={portraits[character.portraitKey||character.id]} resizeMode="contain" style={style}/>;
 const uri=character.id==='ivan'?player.uri:customUri;
 if(uri)return <View accessibilityLabel={`${character.name}'s avatar`} onLayout={e=>{const {width,height}=e.nativeEvent.layout;setSize({width,height});}} style={[style,{alignItems:'center',justifyContent:'center'}]}><View style={{width:crop.frameWidth,height:crop.frameHeight,overflow:'hidden'}}><Image source={{uri}} resizeMode="contain" style={{position:'absolute',width:crop.imageWidth,height:crop.imageHeight,left:crop.left,top:crop.top}}/></View></View>;
 return <View accessibilityLabel={`${character.name}'s avatar`} style={[style,{overflow:'hidden',alignItems:'center',justifyContent:'center'}]}>{player.failed&&player.appearance?<Character appearance={player.appearance} action={{id:1,sequence:0}} style={{width:'100%',height:'100%'}}/>:<ActivityIndicator color="#86549b"/>}</View>;
}
export function useCampaignAppearance(){return useContext(PlayerPortrait).appearance;}
/** Full-body cached snapshot of the player, or null while it is being captured. */
export function usePlayerSnapshot(){return useContext(PlayerPortrait).uri||null;}
