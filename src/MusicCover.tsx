import {Image,View,Platform} from 'react-native';
import Text from './CampaignText';
import {coverDesign} from './music-cover-design.mjs';
import {catalogCovers} from './music-cover-assets';

// Covers the player chose from their photos, by release id. Classic mode fills this from the open save, so every
// screen that draws a cover from just an id and a name (charts, plaques, spotlights) still shows the player's photo.
let customCovers=new Map<string,string>();
export function setCustomCovers(next:Map<string,string>){customCovers=next;}
export const customCoverFor=(id:unknown)=>id==null?undefined:customCovers.get(String(id));

export default function MusicCover({item,large=false,size:customSize}:{item:any;large?:boolean;size?:number}){
 const size=customSize??(large?160:70),radius=Math.min(12,size*.17);
 const cover=item.cover||customCoverFor(item.id);
 if(cover)return <Image accessibilityLabel={`${item.name||'Untitled'} cover`} source={{uri:cover}} resizeMode="cover" style={{width:size,height:size,borderRadius:radius}}/>;
 const art=coverDesign(item),f=art.layout;
 const top=[2,3,6].includes(f),darkText=f>=20||[1,4,7,9,12,13,14,15,17,18,19].includes(f);
 const fontSize=Math.max(4,size*(f===10?.06:.073))*art.fontScale;
 const fontFamily=art.font==='serif'?Platform.select({ios:'Georgia',android:'serif',default:'Georgia'}):art.font==='mono'?Platform.select({ios:'Menlo',android:'monospace',default:'monospace'}):undefined;
 return <View accessible accessibilityLabel={`${item.name||item.title||'Untitled'} cover`} style={{width:size,height:size,borderRadius:radius,overflow:'hidden',backgroundColor:art.colors[0]}}>
  <Image accessible={false} source={catalogCovers[art.index]} style={{width:size,height:size}}/>
  <Text translate={false} numberOfLines={f===10?1:2} style={{position:'absolute',left:size*.065,right:size*.065,...(top?{top:size*.045}:f===10?{top:size*.46}:{bottom:size*.045}),color:darkText?art.colors[1]:f===0?art.colors[0]:'#fff5df',fontSize,fontFamily,fontStyle:art.italic?'italic':'normal',fontWeight:art.weight as '400'|'600'|'900',letterSpacing:size*.001,lineHeight:fontSize*1.2,textAlign:f===10?'center':'left'}}>{String(item.name||item.title||'Untitled').toUpperCase()}</Text>
 </View>;
}
