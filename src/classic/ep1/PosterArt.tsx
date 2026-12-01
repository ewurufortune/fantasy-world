import {Image,Platform,StyleSheet,View} from 'react-native';
import {LinearGradient} from 'expo-linear-gradient';
import Text from '../../CampaignText';
import {CAST_POSES} from '../cast-poses';
import {FIGURE_ASPECT,POSES,POSTER_H,POSTER_W,TEMPLATES,templateFor} from '../poster-templates.mjs';
import {SNAPSHOT,usePlayerPose} from './kit';

// An IMDb poster made from a template (poster-templates.mjs) with the film's own cast standing in its slots:
// roster actors from the baked pose bank, you from your own character. Only the cut-outs a poster uses are loaded,
// when it mounts; the same cut-out on several posters is decoded once.
type Pose=keyof typeof POSES;
type Member={you?:boolean;name:string;celebId?:string|null};
const GOLD='#F5C518';
const SERIF=Platform.select({ios:'Georgia',android:'serif',default:'Georgia'});

const hasArt=(c:Member)=>!!c.you||!!(c.celebId&&CAST_POSES[c.celebId]);
/** The cast a poster can draw, you first, then in billing order. */
export function drawableCast(cast:Member[]){return [...cast.filter(c=>c.you),...cast.filter(c=>!c.you&&hasArt(c))];}

// The rig's crop, in a 484×770 snapshot of your character (the bank's cut-outs are the same crop, baked).
const CROP={x:420,y:60,w:480,h:940};
function YouFigure({pose,w,h}:{pose:Pose;w:number;h:number}){
 const uri=usePlayerPose(POSES[pose]);
 if(!uri)return null;
 const k=w/(CROP.w*SNAPSHOT.scale);
 return <Image source={{uri}} resizeMode="stretch" style={{position:'absolute',width:SNAPSHOT.width*k,height:SNAPSHOT.height*k,left:-CROP.x*SNAPSHOT.scale*k,top:-(SNAPSHOT.top+CROP.y*SNAPSHOT.scale)*k}}/>;
}
function Figure({who,pose,w,h,tone}:{who:Member;pose:Pose;w:number;h:number;tone:'full'|'shade'|'silhouette'}){
 if(who.you)return <View style={{width:w,height:h,overflow:'hidden'}}>
  <YouFigure pose={pose} w={w} h={h}/>
  {/* Shading a snapshot needs its alpha, which only an Image tint has; your figures stay lit. */}
 </View>;
 const set=CAST_POSES[who.celebId!]||{},source=set[pose]??Object.values(set)[0];
 if(!source)return null;
 const fill={position:'absolute' as const,width:w,height:h};
 return <View style={{width:w,height:h}}>
  <Image source={source} resizeMode="stretch" style={[fill,tone==='silhouette'?{tintColor:'#050505'}:null]}/>
  {tone==='shade'?<Image source={source} resizeMode="stretch" style={[fill,{tintColor:'#000',opacity:.5}]}/>:null}
 </View>;
}

function Deco({kind,w,h,a,b}:{kind:string;w:number;h:number;a:string;b:string}){
 const u=w/POSTER_W;
 switch(kind){
  case 'glow':return <View style={{position:'absolute',left:w*.12,top:h*.2,width:w*.76,height:w*.76,borderRadius:w*.38,backgroundColor:a,opacity:.75}}/>;
  case 'burst':return <LinearGradient colors={['transparent',a,'transparent']} locations={[0,.5,1]} style={{position:'absolute',left:0,right:0,top:h*.18,height:h*.55,opacity:.9}}/>;
  case 'floor':return <View style={{position:'absolute',left:0,right:0,bottom:0,height:h*.2,backgroundColor:'rgba(0,0,0,.35)'}}/>;
  case 'split':return <View style={{position:'absolute',left:w*.5,top:-h*.2,width:w*1.2,height:h*1.4,backgroundColor:'rgba(0,0,0,.45)',borderLeftWidth:2*u,borderLeftColor:a,transform:[{rotate:'14deg'}]}}/>;
  case 'cone':return <LinearGradient colors={['rgba(255,255,255,.55)','rgba(255,255,255,0)']} style={{position:'absolute',left:w*.28,width:w*.44,top:0,height:h,transform:[{scaleX:1.6}]}}/>;
  case 'blinds':return <View style={StyleSheet.absoluteFill}>{Array.from({length:9},(_,i)=><View key={i} style={{position:'absolute',left:-w*.2,width:w*1.4,top:h*(.06+i*.1),height:3*u,backgroundColor:'rgba(255,255,255,.12)',transform:[{rotate:'-12deg'}]}}/>)}</View>;
  case 'stage':return <>
   <View style={{position:'absolute',left:0,right:0,bottom:0,height:h*.16,backgroundColor:'rgba(0,0,0,.45)'}}/>
   {[.15,.5,.85].map(x=><LinearGradient key={x} colors={['rgba(255,255,255,.35)','rgba(255,255,255,0)']} style={{position:'absolute',left:w*(x-.12),width:w*.24,top:0,height:h*.85}}/>)}
  </>;
  default:return null;
 }
}

/**
 * The poster for an IMDb title at any width (height is 1.48 × width). Text is left off below 70 points wide;
 * `inset` keeps text at the top clear of a corner ribbon.
 * Returns null when nobody in the cast can be drawn, so callers can keep their plain poster.
 */
export function TemplatePoster({t,width,tones,inset=0}:{t:any;width:number;tones:[string,string];inset?:number}){
 const cast=drawableCast(t.cast||[]),name=templateFor(t,cast.length);
 if(!name)return null;
 const tpl=(TEMPLATES as any)[name],h=width*POSTER_H/POSTER_W,u=width/POSTER_W,[a,b]=tones,words=width>=70;
 const lead=cast[0]?.name||'';
 const titleSize=Math.max(10,width*.12);
 const titleText=<Text numberOfLines={3} translate={false} style={{color:'#fff',fontWeight:'900',fontSize:titleSize,lineHeight:titleSize*1.1,textTransform:'uppercase',letterSpacing:.4,...(tpl.title==='left'?{fontFamily:SERIF,fontStyle:'italic',textTransform:'none',fontWeight:'700'}:{}),textShadowColor:'rgba(0,0,0,.6)',textShadowRadius:4}}>{t.title}</Text>;
 return <View style={StyleSheet.absoluteFill}>
  <Deco kind={tpl.deco} w={width} h={h} a={a} b={b}/>
  {tpl.slots.map((s:any,i:number)=>{
   const who=cast[s.who];if(!who)return null;
   const fh=s.h*u,fw=fh*FIGURE_ASPECT;
   return <View key={i} pointerEvents="none" style={{position:'absolute',left:s.x*u-fw/2,top:s.y*u-fh,transform:s.flip?[{scaleX:-1}]:undefined}}>
    <Figure who={who} pose={s.pose} w={fw} h={fh} tone={s.tone}/>
   </View>;
  })}
  {tpl.title!=='top'?<LinearGradient colors={['transparent','rgba(0,0,0,.85)']} style={{position:'absolute',left:0,right:0,bottom:0,height:h*.45}}/>:null}
  {words&&tpl.tagline?<Text numberOfLines={1} style={{position:'absolute',top:6*u,left:6+inset,right:6,textAlign:'center',color:'rgba(255,255,255,.85)',fontSize:Math.max(7,width*.055),fontWeight:'800',letterSpacing:1.2}}>{t.mine?'A TOUR DOCUMENTARY':lead.toUpperCase()}</Text>:null}
  {words&&tpl.deco==='laurels'?<Text numberOfLines={2} style={{position:'absolute',top:8*u,left:6,right:6,textAlign:'center',color:'#d6b45a',fontFamily:SERIF,fontSize:Math.max(7,width*.055)}}>OFFICIAL SELECTION{'\n'}FILM FESTIVAL</Text>:null}
  {words?<View style={[{position:'absolute',left:6,right:6},tpl.title==='top'?{top:7*u,left:6+inset}:tpl.title==='middle'?{top:h*.4}:tpl.title==='left'?{top:h*.16,right:width*.4}:{bottom:8}]}>
   {titleText}
   {t.mine?<Text style={{color:GOLD,fontSize:Math.max(8,width*.075),fontWeight:'800',marginTop:3}}>YOUR DOCUMENTARY</Text>:
    tpl.credits&&lead?<Text numberOfLines={1} style={{color:'rgba(255,255,255,.75)',fontSize:Math.max(6,width*.05),fontWeight:'700',marginTop:3,letterSpacing:.6}}>STARRING {cast.map(c=>c.name.toUpperCase()).join(' · ')}</Text>:null}
  </View>:null}
 </View>;
}

// Banner stills (the featured carousel and a title's backdrop): the cast in a row, cropped at the knees, leads in
// the middle. Returns null when nobody can be drawn.
const STILL_POSES:Pose[]=['hips','flirty','think'];
export function CastStill({t,width,height,offsetX=0}:{t:any;width:number;height:number;offsetX?:number}){
 const cast=drawableCast(t.cast||[]).slice(0,3);
 if(!cast.length||!width)return null;
 // Your documentaries are just you, so you stand in three poses, as on their posters.
 const people=cast.length===1&&cast[0].you?[cast[0],cast[0],cast[0]]:cast;
 const order=people.length===3?[1,0,2]:people.map((_,i)=>i);
 const fh=height*1.3,fw=fh*FIGURE_ASPECT,gap=Math.min(fw*.8,width/(people.length+1));
 const cx=width/2+offsetX;
 return <View pointerEvents="none" style={[StyleSheet.absoluteFill,{overflow:'hidden'}]}>
  {order.map((idx,slot)=>{
   const who=people[idx],x=cx+(slot-(order.length-1)/2)*gap,lead=idx===0,flip=x>cx+1;
   return <View key={slot} style={{position:'absolute',left:x-fw/2,top:height*(lead?.08:.14),transform:flip?[{scaleX:-1}]:undefined,zIndex:lead?2:1}}>
    <Figure who={who} pose={STILL_POSES[idx%3]} w={fw*(lead?1:.94)} h={fh*(lead?1:.94)} tone={lead?'full':'shade'}/>
   </View>;
  })}
  <LinearGradient colors={['transparent','rgba(0,0,0,.55)']} style={{position:'absolute',left:0,right:0,bottom:0,height:height*.4}}/>
 </View>;
}
