import {useEffect,useMemo,useRef,useState} from 'react';
import {Image,Pressable,ScrollView,StyleSheet,View} from 'react-native';
import {LinearGradient} from '../../RoundedLinearGradient';
import Text from '../../CampaignText';
import {cachedPose,requestPose,type Pose} from '../../PortraitCache';
import type {Appearance} from '../../character-types';
import {celebLook} from '../celeb-look.mjs';
import {PlaceArt} from '../PlaceArt';
import {usePlayerAppearance} from '../ep1/kit';
import {F} from '../vice/theme';
import {STAR} from '../../../strategy/classic-data/star.js';
import crowdSheet from '../arrival-crowd.json';

// The court as one scene (Fortune, December 2026: "the courts should be an actual scene... all the characters are
// standing in that scene"). The hall is painted across the full width of its 16:9 stage, wider than the phone, so it
// scrolls sideways. Everyone at court this week stands on the hall floor: the ruler in the middle on the dais, the
// rest either side of them, you just inside the doors on the left. The cast are drawn from the game's own Rive rig
// in their own look (PortraitCache poses, rendered once and cached). Everyone else is one of our own rig silhouettes,
// a cutout, never an invented person. Tap anyone to act on them.
const ATLAS=require('../../../assets/arrivals/crowd.png');
const STANDING=crowdSheet.people.filter(p=>p.pose==='stand');
const norm=(name:string)=>String(name||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]/g,'');
const LOOKS=new Map<string,any>((STAR as any).celebrities.filter((c:any)=>c.look&&Object.keys(c.look).length).map((c:any)=>[norm(c.name),c.look]));
const hash=(text:string)=>{let h=2166136261;for(const ch of text){h^=ch.charCodeAt(0);h=Math.imul(h,16777619);}return (h>>>0)/4294967296;};
/** Standing poses for the court: hands on hips, arms folded, at rest. Picked per person so the floor doesn't look pasted. */
const POSES:Pose[]=[{action:38,at:.42},{action:39,at:.42},{action:1,at:.35}];
const YOU_POSE:Pose={action:39,at:.42};
// The pose pictures are 484x770 with the figure in the middle, feet near the bottom; this is how much of the frame's
// height the figure fills and where its feet are, so a silhouette can stand at the same size on the same floor.
const FRAME=484/770,BODY=.47,FEET=.30;

const lookOf=(name:string):Appearance|null=>{const l=LOOKS.get(norm(name));return l?celebLook(l) as Appearance:null;};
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

/** A full-length cutout: one of our rig silhouettes, black with a thin warm edge like a card cut from the torchlight,
 * standing at the same height as the rig figures. */
function Silhouette({name,height}:{name:string;height:number}){
 const q=STANDING[Math.floor(hash(name)*STANDING.length)],body=height*BODY,k=body/q.h,edge=Math.max(1.2,height*.004);
 const layer=(dx:number,dy:number,tint:string,key:string)=><Image key={key} source={ATLAS} tintColor={tint} style={{position:'absolute',left:-q.x*k+dx,top:-q.y*k+dy,width:crowdSheet.width*k,height:crowdSheet.height*k}}/>;
 return <View style={{width:height*FRAME,height,alignItems:'center',justifyContent:'flex-end',paddingBottom:height*FEET}}>
  <View style={{width:q.w*k+edge*2,height:q.h*k+edge,overflow:'hidden'}}>
   {[[-1,0],[1,0],[0,-1],[-1,-1],[1,-1]].map(([x,y],i)=>layer(edge+x*edge,edge+y*edge,'#E8B96A',`e${i}`))}
   {layer(edge,edge,'#0b0704','body')}
  </View>
 </View>;
}

function Figure({name,look,pose,height,cutout}:{name:string;look:Appearance|null;pose:Pose;height:number;cutout?:boolean}){
 const uri=usePose(cutout?null:look,pose),w=height*FRAME;
 if(uri)return <Image source={{uri}} resizeMode="contain" style={{width:w,height}}/>;
 // While a rig pose renders (the first time only), its silhouette holds the spot.
 return <Silhouette name={name} height={height}/>;
}

export type CourtPerson={name:string;role:string;cutout?:boolean;ruler?:boolean;champion?:boolean;carries?:string;org?:{name:string};swayed?:boolean};

export function CourtStage({room,height,viewWidth,people,you,youOnThrone,throneTitle,onPick}:{
 room:string;height:number;viewWidth:number;people:CourtPerson[];you:string;youOnThrone:boolean;throneTitle:string;onPick:(name:string)=>void;
}){
 const me=usePlayerAppearance()||null;
 const ruler=people.find(p=>p.ruler),rest=people.filter(p=>!p.ruler);
 // The middle of the hall is the throne. The rest alternate either side of it, nearest first, one name plate apart so
 // no two plates overlap; you stand inside the doors at the far left, facing the throne.
 const tall=height*.78,floor=height*.82,step=Math.max(138,tall*FRAME*.5);
 const left=Math.floor(rest.length/2)+1,right=Math.ceil(rest.length/2);
 const width=Math.max(viewWidth,Math.round(height*16/9),Math.round(2*left*step+step*1.3));
 const mid=width/2;
 const spots=rest.map((p,i)=>{const side=i%2?-1:1,ring=Math.floor(i/2)+1;return {p,x:mid+side*ring*step};});
 const youX=mid-left*step;
 const scroll=useRef<any>(null);
 const looks=useMemo(()=>new Map(people.map(p=>[p.name,lookOf(p.name)])),[people.map(p=>p.name).join('|')]);// eslint-disable-line react-hooks/exhaustive-deps
 const dais={w:tall*FRAME*.8,h:height*.05};
 // Each spot is a column whose top is the figure's frame, placed so the feet land on the floor (or the dais); the
 // name plate hangs just under the feet.
 // The pose frame is wider than the person in it, so each spot is only as wide as one step: a tap lands on the person
 // you see, never on a neighbour's empty frame. The figure overflows its spot either side.
 const hit=step*.92;
 const place=(x:number,top:boolean)=>({position:'absolute' as const,left:x-hit/2,top:floor-(top?dais.h:0)-tall*(1-FEET),width:hit,alignItems:'center' as const,overflow:'visible' as const});
 return <ScrollView ref={scroll} horizontal showsHorizontalScrollIndicator={false} style={{height,flexGrow:0}}
  onLayout={()=>scroll.current?.scrollTo({x:Math.max(0,mid-viewWidth/2),animated:false})}
  contentContainerStyle={{width,height}}>
  <PlaceArt room={room} width={width} height={height}/>
  <LinearGradient colors={['#120b0600','#120b0633','#120b06cc']} locations={[0,.55,1]} style={StyleSheet.absoluteFill} pointerEvents="none"/>
  {/* The dais the throne stands on. */}
  <View pointerEvents="none" style={{position:'absolute',left:mid-dais.w/2,top:floor-dais.h,width:dais.w,height:dais.h,borderTopLeftRadius:8,borderTopRightRadius:8,overflow:'hidden'}}>
   <LinearGradient colors={['#8a1c14','#5a0f0a']} style={StyleSheet.absoluteFill}/>
   <View style={{position:'absolute',left:0,right:0,top:0,height:3,backgroundColor:'#C9A24A'}}/>
  </View>
  {youOnThrone?<View style={place(mid,true)}>
   <View pointerEvents="none" style={{alignItems:'center',width:hit,overflow:'visible'}}><Figure name={you} look={me} pose={YOU_POSE} height={tall}/></View>
   <Plate pull={tall*FEET-4} name={you} role={throneTitle} kind="throne"/>
  </View>:ruler?<Pressable accessibilityRole="button" accessibilityLabel={`${ruler.name}, ${ruler.role}`} onPress={()=>onPick(ruler.name)} style={({pressed})=>[place(mid,true),{opacity:pressed?.8:1}]}>
   <View pointerEvents="none" style={{alignItems:'center',width:hit,overflow:'visible'}}><Figure name={ruler.name} look={looks.get(ruler.name)||null} pose={POSES[0]} height={tall} cutout={ruler.cutout||!looks.get(ruler.name)}/></View>
   <Plate pull={tall*FEET-4} name={ruler.name} role={ruler.role} kind="throne"/>
  </Pressable>:null}
  {spots.map(({p,x},i)=><Pressable key={p.name} accessibilityRole="button" accessibilityLabel={`${p.name}, ${p.role}`} onPress={()=>onPick(p.name)} style={({pressed})=>[place(x,false),{zIndex:10-i,opacity:pressed?.8:1}]}>
   <View pointerEvents="none" style={{alignItems:'center',width:hit,overflow:'visible'}}><Figure name={p.name} look={looks.get(p.name)||null} pose={POSES[Math.floor(hash(p.name)*POSES.length)]} height={tall} cutout={p.cutout||!looks.get(p.name)}/></View>
   <Plate pull={tall*FEET-4} name={p.name} role={p.champion?'Champion':p.role} tag={p.carries?`carries ${p.carries}`:p.org&&p.swayed?`${p.org.name} is with you`:p.org?`speaks for ${p.org.name}`:undefined} good={!!(p.org&&p.swayed)}/>
  </Pressable>)}
  {!youOnThrone?<View pointerEvents="none" style={[place(youX,false),{zIndex:20}]}>
   <View pointerEvents="none" style={{alignItems:'center',width:hit,overflow:'visible'}}><Figure name={you} look={me} pose={YOU_POSE} height={tall}/></View>
   <Plate pull={tall*FEET-4} name="You" role={you} kind="you"/>
  </View>:null}
 </ScrollView>;
}

function Plate({name,role,tag,kind,good,pull}:{name:string;role:string;tag?:string;kind?:'throne'|'you';good?:boolean;pull:number}){
 return <View style={[s.plate,{marginTop:-pull},kind==='throne'&&s.plateThrone,kind==='you'&&s.plateYou]}>
  {kind==='throne'?<Text style={s.kicker}>ON THE THRONE</Text>:null}
  <Text numberOfLines={1} style={s.name}>{name}</Text>
  <Text numberOfLines={1} style={s.role}>{role}</Text>
  {tag?<Text numberOfLines={1} style={[s.tag,good&&{color:'#9fe0a0'}]}>{tag}</Text>:null}
 </View>;
}

const s=StyleSheet.create({
 plate:{maxWidth:132,paddingHorizontal:8,paddingVertical:4,borderRadius:10,backgroundColor:'#120b06d9',borderWidth:1,borderColor:'#ffffff2a',alignItems:'center'},
 plateThrone:{borderColor:'#C9A24A',backgroundColor:'#3a0d08e6'},
 plateYou:{borderColor:'#ffd36b'},
 kicker:{fontSize:8,fontFamily:F.caps,letterSpacing:1.2,color:'#ffd36b'},
 name:{fontSize:12,fontFamily:F.caps,color:'#fff',textAlign:'center'},
 role:{fontSize:9,fontFamily:F.body,color:'#ffd9a8',textAlign:'center'},
 tag:{fontSize:9,fontFamily:F.semi,color:'#ffd36b',textAlign:'center'},
});
