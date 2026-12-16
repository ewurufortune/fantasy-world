import {Image,View,type ViewStyle} from 'react-native';
import {locationAssets,type LocationId} from '../location-assets';

// A place's painted room as one still picture: the scene's layers (drawn on a 1920 x 1080 stage, front layer first in
// location-assets.ts) stacked back to front and scaled to cover the box, centred. Used for the Feats tab's cards and
// the planner's headers, so they show the real rooms of the Realms instead of new art.
const STAGE_W=1920,STAGE_H=1080;
export function PlaceArt({room,width,height,focus=.5,style}:{room:string;width:number;height:number;focus?:number;style?:ViewStyle}){
 const layers=(locationAssets as any)[room as LocationId] as {x:number;y:number;width:number;height:number;source:any}[]|undefined;
 const k=Math.max(width/STAGE_W,height/STAGE_H),dx=(width-STAGE_W*k)*focus,dy=(height-STAGE_H*k)/2;
 return <View accessible={false} pointerEvents="none" style={[{width,height,overflow:'hidden',backgroundColor:'#2a1d12'},style]}>
  {(layers||[]).slice().reverse().map((l,i)=><Image key={i} source={l.source} resizeMode="stretch"
   style={{position:'absolute',left:dx+l.x*k,top:dy+l.y*k,width:l.width*k,height:l.height*k}}/>)}
 </View>;
}
