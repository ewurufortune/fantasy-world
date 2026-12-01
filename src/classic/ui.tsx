import {useEffect,useRef,useState,type ReactNode} from 'react';
import {Animated,Platform,Pressable,ScrollView,StyleSheet,View} from 'react-native';
import Text from '../CampaignText';
import TextInput from '../LocalizedTextInput';
import {GameButton} from '../GameUI';
import {GlossyIcon,type GlossyIconName} from '../GlossyIcon';
import Cover from '../MusicCover';
import {tapHaptic} from '../haptics';
import * as Classic from '../../strategy/classic.js';
import {Ionicons} from '@expo/vector-icons';
import * as RD from '../../strategy/classic-review-dates.js';
import {weekLabel} from '../../strategy/classic-dates.js';

// Shared Classic pieces: formatting, list cards, chips and the purple/gold styles.
export const C:any=Classic;
export const clone=(value:any)=>JSON.parse(JSON.stringify(value));
export const num=(n:number)=>Math.round(n||0).toLocaleString('en-US');
// Fantasy World counts money in gold (the name `usd` is the template's).
export const usd=(n:number)=>`${n<0?'-':''}${num(Math.abs(n))} gold`;
export const short=(n:number)=>{const a=Math.abs(n||0);return a>=1e9?`${(n/1e9).toFixed(1)}B`:a>=1e6?`${(n/1e6).toFixed(1)}M`:a>=1e3?`${(n/1e3).toFixed(1)}K`:num(n);};
export const dateLabel=(iso:string)=>new Date(iso).toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'});
export const idle={id:0,sequence:0};
export type Route={name:string;id?:string};
export type Act=(change:(s:any)=>any,ok?:string)=>any;
export type P={game:any;act:Act;go:(r:Route)=>void;back:()=>void;setToast:(t:string)=>void};

// ---------- shared pieces ----------
export function Stat({icon,label,value}:{icon:GlossyIconName;label:string;value:string}){return <View accessible accessibilityLabel={`${label} ${value}`} style={s.stat}><GlossyIcon name={icon} size={20}/><View><Text style={s.statLabel}>{label}</Text><Text style={s.statValue}>{value}</Text></View></View>;}
export function Chip({label,active,onPress}:{label:string;active:boolean;onPress:()=>void}){return <Pressable accessibilityRole="button" accessibilityState={{selected:active}} onPress={()=>{tapHaptic('selection');onPress();}} style={[s.chip,active&&s.chipActive]}><Text style={[s.chipText,active&&{color:'#784c27'}]}>{label}</Text></Pressable>;}
// A small back arrow that sits inside a screen's own first row, so headerless screens need no extra row.
export function BackArrow({onPress,color='#553765'}:{onPress?:()=>void;color?:string}){if(!onPress)return null;return <Pressable accessibilityRole="button" accessibilityLabel="Back" hitSlop={10} onPress={()=>{tapHaptic();onPress();}} style={({pressed})=>({width:30,height:30,alignItems:'center',justifyContent:'center',marginLeft:-4,opacity:pressed?.5:1})}><Ionicons name="chevron-back" size={26} color={color}/></Pressable>;}
export function Chips({items,value,onChange}:{items:{id:string;label:string}[];value:string;onChange:(id:string)=>void}){return <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{flexGrow:0,flexShrink:0}} contentContainerStyle={{gap:6,paddingVertical:2}}>{items.map(i=><Chip key={i.id} label={i.label} active={value===i.id} onPress={()=>onChange(i.id)}/>)}</ScrollView>;}
export function Section({title,children,right}:{title:string;children:ReactNode;right?:ReactNode}){return <View style={{gap:7}}><View style={[s.row,{justifyContent:'space-between'}]}><Text style={s.heading}>{title}</Text>{right}</View>{children}</View>;}
export function Card({title,detail,meta,onPress,left,disabled,right}:{title:string;detail?:string;meta?:string;onPress?:()=>void;left?:ReactNode;disabled?:boolean;right?:ReactNode}){
 if(!onPress)return <View accessible={!right} accessibilityLabel={[title,detail,meta].filter(Boolean).join('. ')} style={[s.listCard,{opacity:disabled?.55:1}]}>
  {left}
  <View style={{flex:1,gap:2}}><Text style={s.cardTitle}>{title}</Text>{detail?<Text style={s.caption}>{detail}</Text>:null}{meta?<Text style={[s.caption,{fontWeight:'800',color:'#7b5a8e'}]}>{meta}</Text>:null}</View>
  {right}
 </View>;
 return <Pressable accessibilityRole="button" accessibilityState={{disabled:!!disabled}} accessibilityLabel={[title,detail,meta].filter(Boolean).join('. ')} disabled={disabled} onPress={()=>{tapHaptic();onPress();}} style={({pressed})=>[s.listCard,{opacity:disabled?.55:1,transform:[{scale:pressed?.98:1}]}]}>
  {left}
  <View style={{flex:1,gap:2}}><Text style={s.cardTitle}>{title}</Text>{detail?<Text style={s.caption}>{detail}</Text>:null}{meta?<Text style={[s.caption,{fontWeight:'800',color:'#7b5a8e'}]}>{meta}</Text>:null}</View>
  {right??(!disabled?<Text style={s.chevron}>›</Text>:null)}
 </Pressable>;
}
export function Field({label,value,onChange,numeric,placeholder}:{label:string;value:string;onChange:(v:string)=>void;numeric?:boolean;placeholder?:string}){return <View style={{gap:4}}><Text style={s.caption}>{label}</Text><TextInput accessibilityLabel={label} placeholder={placeholder} placeholderTextColor="#9a83a4" value={value} onChangeText={onChange} keyboardType={numeric?'number-pad':'default'} style={s.input}/></View>;}
export function Stepper({label,value,min,max,step=1,onChange,format=(v:number)=>String(v)}:{label:string;value:number;min:number;max:number;step?:number;onChange:(v:number)=>void;format?:(v:number)=>string}){
 return <View style={[s.row,{justifyContent:'space-between'}]}><Text style={s.caption}>{label}</Text><View style={s.row}><GameButton compact label="−" disabled={value<=min} onPress={()=>onChange(Math.max(min,value-step))}/><Text style={[s.statValue,{minWidth:52,textAlign:'center'}]}>{format(value)}</Text><GameButton compact label="+" disabled={value>=max} onPress={()=>onChange(Math.min(max,value+step))}/></View></View>;
}
export const Empty=({text}:{text:string})=><Text style={[s.caption,{textAlign:'center',padding:14}]}>{text}</Text>;
// A screen whose song, album, video or tour is gone still gets its back arrow, so it never traps you.
export const Missing=({text,back}:{text:string;back:()=>void})=><View style={{gap:4}}><View style={{flexDirection:'row',alignItems:'center',paddingVertical:4}}><BackArrow onPress={back}/></View><Empty text={text}/></View>;
export function PackageRow({game,p,onPress}:{game:any;p:any;onPress?:()=>void}){
 const lastWeek=p.weeklySales?.length?p.weeklySales[p.weeklySales.length-1]:0;
 const chart=p.type==='Studio Recording'?'Hot 100':p.type==='Album'?'Billboard 200':null;
 const pos=chart&&p.isReleased&&p.currentPosition<=(p.type==='Album'?200:100)?`#${p.currentPosition} ${chart} · `:'';
 const detail=p.isReleased?(p.type==='Promotional Tours'?`${p.venues.filter((v:any)=>v.hasHappened).length}/${p.venues.length} shows · ${usd(p.totalSales)} gross${p.isFinished?' · finished':''}`:`${pos}${short(lastWeek)} last week · ${short(p.totalSales)} total`):p.type==='Album'?`${p.childPackageIds.length} songs · unreleased`:p.type==='Promotional Tours'?`${p.venues.length} venues · $${p.ticketPrice} tickets`:`Unreleased · ${p.collaborators.length} collaborator${p.collaborators.length===1?'':'s'}`;
 return <Card title={p.name} detail={detail} meta={!p.isReleased&&Number.isInteger(p.releaseOn)?`🗓 Comes out ${weekLabel(game,p.releaseOn)}${C.launchLift(p)>0?` · 📣 +${C.launchLift(p)}% release week`:''}`:!p.isReleased&&C.launchLift(p)>0?`📣 +${C.launchLift(p)}% ${p.type==='Promotional Tours'?'ticket demand':'release-week sales'} from promo`:p.criticScore&&!RD.reviewOut(game,p,'metacritic')?'Metascore: awaiting reviews':p.criticScore?`${p.type==='Album'?'Metascore':'Critics'} ${p.criticScore} · Users ${(p.audienceScore/10).toFixed(1)}`:undefined} left={<Cover item={{id:p.id,name:p.name,kind:p.type==='Album'?'album':'track'}} size={48}/>} onPress={onPress}/>;
}
export const detailRoute=(p:any)=>({name:p.type==='Album'?'album':p.type==='Video Shoots'?'video':p.type==='Promotional Tours'?'tour':'track',id:p.id});

// A segmented switcher for two to four views (Hot 100 / Billboard 200, a site's filters): a recessed track with
// a raised thumb that slides to the chosen segment. Tones match the screen it sits on.
const TONES={
 plum:{track:'#efe4f3',edge:'#dccbe6',thumb:'#553765',thumbEdge:'#e3c27e',on:'#fff4d8',off:'#7d5f8c'},
 ivory:{track:'#f1ebe3',edge:'#e2d8cc',thumb:'#2a1f2e',thumbEdge:'#b8893a',on:'#f6e3b4',off:'#857788'},
 noir:{track:'#1f1d1b',edge:'#302c28',thumb:'#f1ebe1',thumbEdge:'#f1ebe1',on:'#121110',off:'#9d958b'},
 ink:{track:'#eceef2',edge:'#d9dce3',thumb:'#111111',thumbEdge:'#111111',on:'#ffffff',off:'#4b5160'},
};
export function SegmentedTabs({items,value,onChange,tone='plum',style}:{items:{id:string;label:string}[];value:string;onChange:(id:string)=>void;tone?:keyof typeof TONES;style?:any}){
 const c=TONES[tone],[width,setWidth]=useState(0),index=Math.max(0,items.findIndex(i=>i.id===value)),segment=width?(width-6)/items.length:0;
 const x=useRef(new Animated.Value(index)).current;
 useEffect(()=>{Animated.spring(x,{toValue:index,useNativeDriver:true,speed:22,bounciness:5}).start();},[index]);
 return <View accessibilityRole="tablist" onLayout={e=>setWidth(e.nativeEvent.layout.width)} style={[seg.track,{backgroundColor:c.track,borderColor:c.edge},style]}>
  {segment?<Animated.View pointerEvents="none" style={[seg.thumb,{width:segment,backgroundColor:c.thumb,borderColor:c.thumbEdge,transform:[{translateX:x.interpolate({inputRange:[0,Math.max(1,items.length-1)],outputRange:[0,segment*Math.max(1,items.length-1)]})}]}]}/>:null}
  {items.map(i=>{const on=i.id===value;return <Pressable key={i.id} accessibilityRole="tab" accessibilityState={{selected:on}} accessibilityLabel={i.label} onPress={()=>{if(on)return;tapHaptic('selection');onChange(i.id);}} style={seg.segment}>
   <Text numberOfLines={1} style={[seg.label,{color:on?c.on:c.off}]}>{i.label}</Text>
  </Pressable>;})}
 </View>;
}
const seg=StyleSheet.create({
 track:{flexDirection:'row',height:40,borderRadius:20,padding:3,borderWidth:1},
 thumb:{position:'absolute',top:3,left:3,bottom:3,borderRadius:17,borderWidth:1,shadowColor:'#1d0f24',shadowOpacity:.22,shadowRadius:4,shadowOffset:{width:0,height:2},elevation:3},
 segment:{flex:1,alignItems:'center',justifyContent:'center',paddingHorizontal:6},
 label:{fontSize:12.5,fontWeight:'800',letterSpacing:.3},
});

export const s=StyleSheet.create({
 root:{flex:1,paddingTop:Platform.OS==='web'?8:48,paddingBottom:Platform.OS==='web'?0:20},frame:{flex:1,width:'100%',maxWidth:760,alignSelf:'center'},
 loading:{flex:1,alignItems:'center',justifyContent:'center',gap:20},
 header:{flexDirection:'row',alignItems:'center',gap:8,paddingHorizontal:8,paddingVertical:7},brand:{fontSize:15,fontWeight:'900',color:'#553663'},date:{fontSize:9,letterSpacing:.3,fontWeight:'800',color:'#937aa0'},
 energyPill:{flexDirection:'row',alignItems:'center',gap:4,backgroundColor:'#fffbff',borderWidth:1,borderColor:'#d1b3df',paddingVertical:4,paddingHorizontal:8,borderRadius:14},
 stat:{flexShrink:0,minWidth:96,flexDirection:'row',alignItems:'center',gap:5,backgroundColor:'#fffbff',borderWidth:1,borderColor:'#d1b3df',paddingVertical:5,paddingHorizontal:7,borderRadius:12},
 statLabel:{fontSize:8,fontWeight:'800',color:'#937aa0',letterSpacing:.3},statValue:{fontSize:13,fontWeight:'900',color:'#604275'},
 error:{marginHorizontal:12,marginBottom:6,padding:9,borderRadius:12,backgroundColor:'#ffe7ec',borderWidth:1,borderColor:'#e3a7b5'},errorText:{color:'#923d52',fontSize:12,fontWeight:'700'},
 result:{marginHorizontal:12,marginBottom:6,padding:10,borderRadius:14,backgroundColor:'#fff6dd',borderWidth:1,borderColor:'#e2c27f',gap:2},resultTitle:{fontSize:13,fontWeight:'900',color:'#7a5320'},resultBody:{fontSize:12,lineHeight:17,color:'#6d5638'},
 content:{flex:1,paddingHorizontal:12,minHeight:0},
 heading:{fontSize:17,fontWeight:'900',color:'#553765'},body:{fontSize:14,lineHeight:21,color:'#65516e'},caption:{fontSize:11,color:'#887391',lineHeight:16},
 row:{flexDirection:'row',alignItems:'center',gap:9},
 list:{gap:10,paddingBottom:16},
 listCard:{flexDirection:'row',alignItems:'center',padding:11,gap:10,backgroundColor:'#fffaff',borderWidth:1,borderColor:'#dbc4e5',borderRadius:16},
 cardTitle:{fontSize:14,fontWeight:'800',color:'#59406a',lineHeight:19},chevron:{fontSize:24,color:'#b395c4'},
 place:{padding:12,borderRadius:19,backgroundColor:'#fffaff',borderWidth:1.5,borderColor:'#c5a4d4',gap:8},
 profile:{flexDirection:'row',gap:12,padding:12,borderRadius:19,backgroundColor:'#fffaff',borderWidth:1.5,borderColor:'#c5a4d4',alignItems:'center'},
 avatar:{width:96,height:136,borderRadius:14,overflow:'hidden',backgroundColor:'#efe0f6'},
 bar:{height:6,backgroundColor:'#eee5f0',borderRadius:3,overflow:'hidden'},barFill:{height:6,backgroundColor:'#a274c0',borderRadius:3},
 input:{borderWidth:1,borderColor:'#cbb0db',borderRadius:12,paddingHorizontal:12,paddingVertical:9,backgroundColor:'#fff',color:'#4f3a5c',fontSize:14},
 chip:{paddingHorizontal:12,paddingVertical:8,borderRadius:16,backgroundColor:'#f7eefb',borderWidth:1,borderColor:'#cbb0db'},chipActive:{backgroundColor:'#fff0ce',borderColor:'#d7b06e'},chipText:{fontSize:12,fontWeight:'800',color:'#745187'},
 app:{width:82,alignItems:'center',gap:5,paddingVertical:10,borderRadius:18,backgroundColor:'#fffaff',borderWidth:1,borderColor:'#dbc4e5'},appName:{fontSize:11,fontWeight:'800',color:'#59406a'},
 chartFrame:{flex:1,borderRadius:14,overflow:'hidden',backgroundColor:'#fff'},
 tabs:{height:64,flexDirection:'row',padding:6,borderTopWidth:1,borderTopColor:'#b99acb',gap:4},tab:{flex:1,alignItems:'center',paddingVertical:4,borderRadius:14,gap:2},tabActive:{backgroundColor:'#fff0ce',borderWidth:1,borderColor:'#d7b06e'},tabBadge:{position:'absolute',top:-4,right:-9,minWidth:17,height:17,borderRadius:9,paddingHorizontal:4,backgroundColor:'#FF3B30',alignItems:'center',justifyContent:'center',borderWidth:1.5,borderColor:'#fff'},tabBadgeText:{fontSize:10,fontWeight:'900',color:'#fff'},tabText:{fontSize:10,fontWeight:'900',color:'#745187'},
 modalShade:{flex:1,backgroundColor:'#24112a99',justifyContent:'flex-end'},
 sheet:{margin:12,padding:16,gap:12,borderRadius:22,backgroundColor:'#fffaff',borderWidth:1.5,borderColor:'#c5a4d4'},
});
