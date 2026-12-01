import {memo,useMemo} from 'react';
import {StyleSheet,View} from 'react-native';
import Text from '../../CampaignText';
import type {Appearance} from '../../character-types';
import {generateRandomCharacter} from '../../random-character.mjs';
import {Snap,dressed,fromTile} from '../places/snap';
import {Ionicons,PlayerFaceProvider,seed} from './kit';
import {type Overlay,type TikTokShot} from './tiktok-shots';

// A TikTok video's picture: one of the illustrated templates (tiktok-shots.ts), drawn with the poster's look, with the
// sticker creators put on top. `look` is whose video it is (null: yours, from the screen's PlayerFaceProvider).

const seeded=(n:number)=>()=>((n=Math.imul(n^n>>>15,2246822507)+1|0)>>>0)/4294967296;
/** Another creator for a duet, the same one each time for a key. */
export function creatorLook(key:string):Appearance{return generateRandomCharacter(seeded(Math.floor(seed(key)*1e9)+1)) as any;}
const fill=(t:string,song:string,name:string)=>t.replace(/\{song\}/g,song).replace(/\{name\}/g,name);
const tag=(song:string)=>'#'+song.replace(/[^A-Za-z0-9]/g,'')+'Challenge';

export const TikTokPicture=memo(function TikTokPicture({template,look,song,name,home='starter',city,stickers=true,small,partner}:{template:TikTokShot;look?:Appearance|null;partner?:Appearance|null;song:string;name:string;home?:string;city?:string;stickers?:boolean;small?:boolean}){
 const shot=useMemo(()=>dressed(fromTile(template.shot,home,template.id),city),[template,home,city]);
 const o=template.overlay;
 const me=<Snap shot={shot} frame={shot.frame||'full'}/>;
 const own=look?<PlayerFaceProvider name={name} appearance={look}>{me}</PlayerFaceProvider>:me;
 if(o?.kind==='duet'){
  const other=partner||creatorLook(template.id+song);
  return <View style={StyleSheet.absoluteFill}>
   <View style={k.duet}>
    <View style={k.half}><PlayerFaceProvider name="creator" appearance={other}><Snap shot={{...shot,spot:shot.spot&&{...shot.spot,flip:!shot.spot.flip}}} frame={shot.frame||'full'}/></PlayerFaceProvider></View>
    <View style={k.half}>{own}</View>
   </View>
   {stickers?<Sticker o={o} song={song} name={name} small={small}/>:null}
  </View>;
 }
 return <View style={StyleSheet.absoluteFill}>{own}{stickers&&o?<Sticker o={o} song={song} name={name} small={small}/>:null}</View>;
});

function Sticker({o,song,name,small}:{o:Overlay;song:string;name:string;small?:boolean}){
 const z=small?.55:1,text=o.text?fill(o.text,song,name):'';
 switch(o.kind){
  case 'text':return <View pointerEvents="none" style={[k.textWrap,{top:small?'52%':'54%'}]}><Text style={[k.textBox,{fontSize:15*z,paddingHorizontal:8*z,paddingVertical:4*z}]}>{text}</Text></View>;
  case 'pov':return <View pointerEvents="none" style={[k.textWrap,{top:small?'50%':'52%'}]}><Text style={[k.pov,{fontSize:20*z,lineHeight:24*z}]}>{text}</Text></View>;
  case 'duet':return text?<View pointerEvents="none" style={[k.textWrap,{top:small?'56%':'58%'}]}><Text style={[k.textBox,{fontSize:13*z,paddingHorizontal:8*z,paddingVertical:3*z}]}>{text}</Text></View>:null;
  case 'challenge':return <View pointerEvents="none" style={[k.banner,{top:small?'18%':'14%',paddingHorizontal:10*z,paddingVertical:5*z}]}><Ionicons name="trophy" size={13*z} color="#FFD84D"/><Text numberOfLines={1} style={[k.bannerText,{fontSize:13*z}]}>{tag(song)}</Text></View>;
  case 'effect':return <View pointerEvents="none" style={StyleSheet.absoluteFill}>
   <View style={[k.effectTint]}/>
   {['10%,12%','78%,18%','18%,62%','82%,55%','50%,8%'].map((p,i)=>{const [l,t]=p.split(',');return <Text key={i} style={{position:'absolute',left:l as any,top:t as any,fontSize:(i%2?18:24)*z,color:'#fff'}}>✦</Text>;})}
   <View style={[k.effectChip,{bottom:small?'72%':'24%',paddingHorizontal:9*z,paddingVertical:4*z}]}><Ionicons name="sparkles" size={12*z} color="#fff"/><Text numberOfLines={1} style={[k.effectText,{fontSize:12*z}]}>{song} effect</Text></View>
  </View>;
  case 'ad':return <View pointerEvents="none" style={[k.adChip,{top:small?'6%':'12%',paddingHorizontal:7*z,paddingVertical:2*z}]}><Text style={[k.adText,{fontSize:11*z}]}>Sponsored</Text></View>;
  case 'snippet':return <View pointerEvents="none" style={[k.snippet,{top:small?'50%':'52%',padding:8*z,gap:4*z}]}>
   <Text style={[k.snipTitle,{fontSize:11*z}]}>UNRELEASED</Text>
   <View style={{flexDirection:'row',gap:2*z,alignItems:'center'}}>{Array.from({length:14},(_,i)=><View key={i} style={{width:3*z,height:(4+Math.abs(Math.sin(i*1.7))*12)*z,backgroundColor:'#fff',borderRadius:2}}/>)}</View>
  </View>;
  case 'live':return <View pointerEvents="none" style={[k.live,{top:small?'6%':'12%',paddingHorizontal:7*z,paddingVertical:2*z}]}><Text style={[k.liveText,{fontSize:11*z}]}>LIVE</Text></View>;
 }
}

const k=StyleSheet.create({
 duet:{position:'absolute',left:0,right:0,top:0,bottom:0,flexDirection:'row'},
 half:{flex:1,overflow:'hidden',borderRightWidth:1,borderColor:'#000'},
 textWrap:{position:'absolute',left:12,right:12,alignItems:'center'},
 textBox:{backgroundColor:'#fff',color:'#161823',fontWeight:'800',borderRadius:6,overflow:'hidden',textAlign:'center'},
 pov:{color:'#fff',fontWeight:'900',textAlign:'center',textShadowColor:'#000',textShadowRadius:4,textShadowOffset:{width:0,height:1}},
 banner:{position:'absolute',alignSelf:'center',left:'12%',right:'12%',flexDirection:'row',alignItems:'center',justifyContent:'center',gap:6,backgroundColor:'#FE2C55',borderRadius:20},
 bannerText:{color:'#fff',fontWeight:'900'},
 effectTint:{position:'absolute',left:0,right:0,top:0,bottom:0,backgroundColor:'rgba(255,120,220,.12)'},
 effectChip:{position:'absolute',alignSelf:'center',flexDirection:'row',alignItems:'center',gap:5,backgroundColor:'rgba(0,0,0,.45)',borderRadius:14},
 effectText:{color:'#fff',fontWeight:'700'},
 adChip:{position:'absolute',left:10,backgroundColor:'rgba(0,0,0,.45)',borderRadius:4},
 adText:{color:'#fff',fontWeight:'700'},
 snippet:{position:'absolute',alignSelf:'center',backgroundColor:'rgba(0,0,0,.55)',borderRadius:10,alignItems:'center'},
 snipTitle:{color:'#fff',fontWeight:'900',letterSpacing:1.5},
 live:{position:'absolute',left:10,backgroundColor:'#FE2C55',borderRadius:4},
 liveText:{color:'#fff',fontWeight:'900'},
});
