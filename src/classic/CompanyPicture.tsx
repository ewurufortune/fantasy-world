import {useEffect,useMemo,useState} from 'react';
import {Image,StyleSheet,View} from 'react-native';
import {LinearGradient} from 'expo-linear-gradient';
import {cachedPose,requestPose,PoseRenderer,type Pose} from '../PortraitCache';
export {PoseRenderer};
import type {Appearance} from '../character-types';
import {defaultAppearance} from '../character.mjs';
import {celebLook} from './celeb-look.mjs';
import {PlaceArt} from './PlaceArt';
import * as Star from '../../strategy/classic-star.js';

// The Feats' company picture (Fortune, December 2026): you and the people you chose, standing together in front of
// the feat's place. Everyone is drawn from the game's own Rive rig in their own garb (PortraitCache poses, rendered
// once and cached), never an invented face.
const ST:any=Star;
/** Hands on hips for you; the company mixes a few standing poses so they don't look pasted. */
const YOU_POSE:Pose={action:39,at:.42};
const THEIR_POSES:Pose[]=[{action:38,at:.42},{action:39,at:.42},{action:1,at:.35},{action:38,at:.42}];
// The pose pictures are 484x770 with the figure in the middle; this is how much of the frame the figure fills.
const FRAME=484/770;

function usePose(look:Appearance|null,pose:Pose){
 const key=JSON.stringify(pose);
 const [uri,setUri]=useState<string|null>(()=>look?cachedPose(look,pose):null);
 useEffect(()=>{
  if(!look){setUri(null);return;}
  let live=true;const ready=cachedPose(look,pose);setUri(ready);
  if(!ready)requestPose(look,pose).then(u=>{if(live)setUri(u);}).catch(()=>{});
  return ()=>{live=false;};
 },[look,key]);// eslint-disable-line react-hooks/exhaustive-deps
 return uri;
}
const lookOf=(id:string):Appearance|null=>{
 try{const c=ST.celebrity(id);return c?.look&&Object.keys(c.look).length?celebLook(c.look) as Appearance:null;}catch{return null;}
};

function Figure({look,pose,height,left,z}:{look:Appearance|null;pose:Pose;height:number;left:number;z:number}){
 const uri=usePose(look,pose),w=height*FRAME;
 return <View pointerEvents="none" style={{position:'absolute',bottom:height*.06,left:left-w/2,width:w,height,zIndex:z}}>
  {uri?<Image source={{uri}} resizeMode="contain" style={{width:w,height}}/>:null}
 </View>;
}

/** You in the middle (mount one PoseRenderer on the screen, outside any scroll view, to draw the poses), your company either side of you, in front of the room.
 * Everyone is drawn at one size from one bottom line. The pose frames are all the same 484x770 box with the feet at the same
 * height inside it, so equal frames put every pair of feet on the same ground line; a bigger frame for you would lift
 * your feet above theirs (Fortune, December 2026: the player stood higher than the company in the tourney picture). */
export function CompanyPicture({room,width,height,you,company,focus=.5,square=false}:{room:string;width:number;height:number;you?:Appearance|null;company:string[];focus?:number;square?:boolean}){
 const shown=company.slice(0,4),looks=useMemo(()=>shown.map(lookOf),[shown.join(',')]);// eslint-disable-line react-hooks/exhaustive-deps
 const me=(you||defaultAppearance) as Appearance;
 const tall=height*.96,step=width*.16;
 // Alternate left and right of you: first company member on your right, the next on your left, then further out.
 const spots=looks.map((_,i)=>{const side=i%2?-1:1,ring=Math.floor(i/2)+1;return width/2+side*ring*step;});
 return <View style={{width,height,overflow:'hidden',borderRadius:square?0:18,backgroundColor:'#2a1d12'}}>
  <PlaceArt room={room} width={width} height={height} focus={focus}/>
  <LinearGradient colors={['transparent','rgba(20,12,6,.25)','rgba(20,12,6,.6)']} locations={[0,.6,1]} style={StyleSheet.absoluteFill}/>
  {looks.map((look,i)=><Figure key={shown[i]} look={look} pose={THEIR_POSES[i%THEIR_POSES.length]} height={tall} left={spots[i]} z={1+(i<2?2:0)}/>)}
  <Figure look={me} pose={YOU_POSE} height={tall} left={width/2} z={5}/>
 </View>;
}
