import {useEffect,useRef,useState,type ReactNode} from 'react';
import {Animated,Platform,Pressable,ScrollView,StyleSheet,View,useWindowDimensions} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import Text from '../../CampaignText';
import {tapHaptic} from '../../haptics';
import {Avatar,Ionicons,fmt} from './kit';
import type {P} from '../ui';
import {LinearGradient} from '../../RoundedLinearGradient';
import {TikTokPicture} from './TikTokPicture';
import {PoseRenderer} from '../../PortraitCache';
import {POST_SHOTS,coverShot,postShots} from './post-shots';
import type {TikTokShot} from './tiktok-shots';
import * as Star from '../../../strategy/classic-star.js';
import * as Socials from '../../../strategy/classic-socials.js';

// The pieces both social apps share for posting as an action (strategy/classic-socials.js): picking what kind of post
// it is, what it can bring, the card after you post, and the deals screen (Partnerships on Instagram, Creator deals on
// TikTok). Each app passes its own look, so Instagram stays dark and TikTok stays white.
const ST:any=Star,SO:any=Socials;
export type SocialApp='instagram'|'tiktok';
export type Theme={bg:string;card:string;chip:string;ink:string;muted:string;line:string;accent:string;good:string;warn:string;sheet:string;selected:string};
export const THEMES:Record<SocialApp,Theme>={
 instagram:{bg:'#0C1014',card:'#1A1E23',chip:'#262A2F',ink:'#F5F5F5',muted:'#A8A8A8',line:'#2B3036',accent:'#0095F6',good:'#4CD964',warn:'#FFB547',sheet:'#1A1E23',selected:'rgba(0,149,246,.14)'},
 tiktok:{bg:'#FFFFFF',card:'#F8F8F8',chip:'#EFEFF0',ink:'#161823',muted:'rgba(22,24,35,.55)',line:'rgba(22,24,35,.12)',accent:'#FE2C55',good:'#00A86B',warn:'#E8890C',sheet:'#FFFFFF',selected:'rgba(254,44,85,.08)'},
};
export type PostTypeInfo={id:string;app:SocialApp;name:string;icon:string;blurb:string;stat:string;statName:string;statIcon:string;song:boolean;gifts:boolean;caption:string;cats:string[]|null;
 energy:number;xp:number;wait:number;locked:string;leads:{id:string;name:string;series:boolean;tilted:boolean}[];tilted:boolean};
export const postTypesFor=(game:any,app:SocialApp):PostTypeInfo[]=>SO.postTypes(game,app);
/** The first kind of post you can make right now. */
export const firstOpen=(list:PostTypeInfo[])=>(list.find(t=>!t.wait&&!t.locked)||list[0])?.id||'';
const cityName=(game:any)=>ST.cityOf(game)?.name||'';

/** "What are you posting?": every kind of post as an illustration of you doing it, two to a row. The city you're in
 *  marks the kinds it's known for; a kind you posted this week, or one that needs a song you don't have, is greyed out. */
export function PostTypeGrid({game,types,onPick,app,name}:{game:any;types:PostTypeInfo[];onPick:(t:PostTypeInfo)=>void;app:SocialApp;name:string}){
 const th=THEMES[app],city=cityName(game);
 // Each card is sized in pixels from the grid's measured width. Every layer inside a card is absolutely positioned, so a
 // card has no content height of its own, and on iOS a '48%' width with aspectRatio left the cards at zero height: the
 // screen showed the title and nothing under it.
 const {width:screen}=useWindowDimensions(),[gridW,setGridW]=useState(0);
 const cardW=Math.max(120,Math.floor(((gridW||screen)-32-10)/2)),cardH=Math.round(cardW/.8);
 return <View style={ps.grid} onLayout={e=>{const w=Math.round(e.nativeEvent.layout.width);if(w&&w!==gridW)setGridW(w);}}>
  {types.map(t=>{const off=!!t.wait||!!t.locked,art=coverShot(t.id);
   return <Pressable key={t.id} accessibilityRole="button" accessibilityLabel={`${t.name}. ${off?(t.wait?'Posted this week':t.locked):`+${t.xp} XP, ${t.energy} energy`}`} accessibilityState={{disabled:off}} disabled={off}
    onPress={()=>{tapHaptic('selection');onPick(t);}} style={({pressed})=>[ps.gridCard,{width:cardW,height:cardH,backgroundColor:th.card,transform:[{scale:pressed?.97:1}]}]}>
    {art?<TikTokPicture template={art} look={null} song="" name={name} stickers={false} small/>:null}
    <LinearGradient colors={['rgba(0,0,0,0)','rgba(0,0,0,.78)']} style={ps.gridShade}/>
    {t.tilted&&!off&&city?<View style={ps.gridCity}><Ionicons name="location" size={10} color="#fff"/><Text style={ps.gridCityText}>Big in {city}</Text></View>:null}
    {t.song?<View style={ps.gridSong}><Ionicons name="musical-note" size={11} color="#fff"/></View>:null}
    <View style={ps.gridBody}>
     <Text numberOfLines={2} style={ps.gridName}>{t.name}</Text>
     <Text numberOfLines={1} style={ps.gridMeta}>+{t.xp} {t.statName} · ⚡{t.energy}</Text>
    </View>
    {off?<View style={ps.gridOff}><View style={ps.gridOffPill}><Text style={ps.gridOffText}>{t.wait?'Again next week':'Needs a song'}</Text></View></View>:null}
   </Pressable>;})}
 </View>;
}
/** The pictures you can post for a kind of post, as a strip to pick from, with your own photo at the end. */
export function ShotStrip({type,tier,value,photo,onPick,onPhoto,app,name,tall}:{type:string;tier:number;value:string|null;photo:string|null;onPick:(s:TikTokShot)=>void;onPhoto:()=>void;app:SocialApp;name:string;tall?:boolean}){
 const th=THEMES[app],list=postShots(type,tier),w=tall?72:84,h=tall?128:105;
 return <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{gap:8,paddingHorizontal:16}}>
  {list.map(x=>{const on=!photo&&value===x.id;return <Pressable key={x.id} accessibilityRole="radio" accessibilityState={{checked:on}} accessibilityLabel="Picture" onPress={()=>{tapHaptic('selection');onPick(x);}}
   style={[ps.shot,{width:w,height:h,borderColor:on?th.accent:'transparent',backgroundColor:th.card}]}>
   <View style={[StyleSheet.absoluteFill,{borderRadius:6,overflow:'hidden'}]}><TikTokPicture template={x} look={null} song="" name={name} stickers={false} small/></View>
   {on?<View style={[ps.shotTick,{backgroundColor:th.accent}]}><Ionicons name="checkmark" size={12} color="#fff"/></View>:null}
  </Pressable>;})}
  <Pressable accessibilityRole="button" accessibilityLabel="Use your own photo" onPress={onPhoto} style={[ps.shot,ps.shotPhoto,{width:w,height:h,borderColor:photo?th.accent:th.line,backgroundColor:th.card}]}>
   <Ionicons name="images-outline" size={22} color={th.muted}/><Text style={[ps.shotPhotoText,{color:th.muted}]}>Your photo</Text>
  </Pressable>
 </ScrollView>;
}

/** What the picked kind of post is, what it can bring, and what it costs. */
export function PostTypeDetail({game,type,app}:{game:any;type:PostTypeInfo|undefined;app:SocialApp}){
 const th=THEMES[app];if(!type)return null;
 const focus=SO.cityFocus(ST.cityOf(game)?.id);
 return <View style={[ps.detail,{backgroundColor:th.card,borderColor:th.line}]}>
  <Text style={[ps.detailBlurb,{color:th.ink}]}>{type.blurb}</Text>
  <Text style={[ps.label,{color:th.muted}]}>Can bring</Text>
  <View style={ps.chips}>
   {type.leads.map(l=><View key={l.id} style={[ps.chip,{backgroundColor:th.chip,borderColor:l.tilted?th.accent:'transparent'}]}>
    {l.tilted?<Ionicons name="location" size={11} color={th.accent}/>:null}
    <Text style={[ps.chipText,{color:th.ink}]}>{l.name}</Text>
    {l.series?<Text style={[ps.chipText,{color:th.muted}]}>· weekly pay</Text>:null}
   </View>)}
  </View>
  {type.tilted&&focus?<Text style={[ps.cityLine,{color:th.muted}]}><Text style={{color:th.accent,fontWeight:'700'}}>{cityName(game)}</Text> is known for {focus.toLowerCase()}. Marked offers come more often here.</Text>:null}
  <View style={[ps.metaRow,{borderTopColor:th.line}]}>
   <Meta icon="star-outline" text={`+${type.xp} ${type.statName} XP`} th={th}/>
   <Meta icon="flash-outline" text={`${type.energy} energy`} th={th}/>
   {type.gifts?<Meta icon="gift-outline" text="Fans send gifts" th={th}/>:null}
  </View>
 </View>;
}
function Meta({icon,text,th}:{icon:string;text:string;th:Theme}){return <View style={ps.meta}><Ionicons name={icon as any} size={14} color={th.muted}/><Text style={[ps.metaText,{color:th.muted}]}>{text}</Text></View>;}

/** Whoever sent an offer, for the message banner. */
function sender(offer:any){const who=ST.callerOf(offer)||{};return {name:(who.star?who.name:who.first||who.name)||'Someone',celebId:who.id||null};}

/** The card after a post: the picture you posted, what it gave you, and the deals it counted for. Any message the post
 *  brings arrives afterwards on its own, as a notification (DmBanner), the way a DM would. */
export function PostedCard({result,app,picture,onDone,children}:{result:any;app:SocialApp;picture?:ReactNode;onDone:()=>void;children?:ReactNode}){
 const th=THEMES[app],statName=ST.STAR.stats.find((x:any)=>x.id===result.stat)?.name||'',ups=Object.entries(result.levelUps||{});
 return <View style={[ps.posted,{backgroundColor:th.sheet}]}>
  {picture?<View style={ps.postedPic}>
   <View style={[ps.postedFrame,{borderColor:th.line}]}>{picture}</View>
   <View style={[ps.postedBadge,{backgroundColor:th.accent,borderColor:th.sheet}]}><Ionicons name={result.viral?'flame':'checkmark'} size={18} color="#fff"/></View>
  </View>:<View style={[ps.check,{backgroundColor:th.accent}]}><Ionicons name={result.viral?'flame':'checkmark'} size={26} color="#fff"/></View>}
  <Text style={[ps.postedTitle,{color:th.ink}]}>{result.viral?'Your post is taking off':'Posted'}</Text>
  <Text style={[ps.postedSub,{color:th.muted}]}>{result.title} · +{result.xp} {statName} XP · {result.energy} energy</Text>
  {ups.map(([k,v])=><Text key={k} style={[ps.levelUp,{color:th.good}]}>{ST.STAR.stats.find((x:any)=>x.id===k)?.name} reached level {String(v)}</Text>)}
  {children}
  {result.gifts?<View style={[ps.note,{backgroundColor:th.card,borderColor:th.line}]}><Ionicons name="gift" size={18} color={th.accent}/><Text style={[ps.noteText,{color:th.ink}]}>Your fans sent <Text style={{fontWeight:'800'}}>${fmt(result.gifts)}</Text> in gifts during the live.</Text></View>:null}
  {result.kept?.length?<View style={{alignSelf:'stretch',gap:4}}>{result.kept.map((k:string)=><View key={k} style={ps.kept}><Ionicons name="checkmark-circle" size={16} color={th.good}/><Text numberOfLines={2} style={[ps.keptText,{color:th.ink}]}>Counts for {k}</Text></View>)}</View>:null}
  <Pressable accessibilityRole="button" onPress={onDone} style={({pressed})=>[ps.cta,{backgroundColor:th.accent,marginTop:6,opacity:pressed?.85:1}]}><Text style={[ps.btnText,{color:'#fff'}]}>Done</Text></Pressable>
 </View>;
}

/** A message notification dropping in from the top of the screen, a moment after you post: who wrote and their first
 *  line. Tap it to open the conversation; it slides away by itself after a few seconds. */
export function DmBanner({offer,app,onOpen,onClose,hold}:{offer:any;app:SocialApp;onOpen:(key:number)=>void;onClose:()=>void;hold?:boolean}){
 const insets=useSafeAreaInsets(),y=useRef(new Animated.Value(-140)).current,dark=app==='instagram';
 const who=sender(offer),line=(offer.said||[])[0]||offer.blurb||'';
 useEffect(()=>{
  Animated.spring(y,{toValue:0,useNativeDriver:Platform.OS!=='web',friction:9}).start();
  tapHaptic('selection');
  if(hold)return;
  const t=setTimeout(()=>Animated.timing(y,{toValue:-160,duration:260,useNativeDriver:Platform.OS!=='web'}).start(()=>onClose()),6000);
  return ()=>clearTimeout(t);
 },[offer?.key]);
 return <Animated.View pointerEvents="box-none" style={[ps.bannerWrap,{top:insets.top+6,transform:[{translateY:y}]}]}>
  <Pressable accessibilityRole="button" accessibilityLabel={`New message from ${who.name}: ${line}`} onPress={()=>onOpen(offer.key)}
   style={({pressed})=>[ps.banner,{backgroundColor:dark?'rgba(38,42,47,.97)':'rgba(255,255,255,.98)',opacity:pressed?.9:1}]}>
   <Avatar name={who.name} celebId={who.celebId} size={38}/>
   <View style={{flex:1}}>
    <View style={{flexDirection:'row',alignItems:'center',gap:6}}>
     <Text translate={false} numberOfLines={1} style={[ps.bannerName,{color:dark?'#F5F5F5':'#161823',flexShrink:1}]}>{who.name}</Text>
     <Text style={[ps.bannerWhen,{color:dark?'#A8A8A8':'rgba(22,24,35,.5)'}]}>now</Text>
    </View>
    <Text numberOfLines={2} style={[ps.bannerText,{color:dark?'#D8D8D8':'rgba(22,24,35,.75)'}]}>{line}</Text>
   </View>
   <View style={[ps.bannerDot,{backgroundColor:THEMES[app].accent}]}/>
  </Pressable>
 </Animated.View>;
}

/** The deals row on a profile: what's owed this week, and what the deals bring in. */
export function DealsRow({game,app,onPress}:{game:any;app:SocialApp;onPress:()=>void}){
 const th=THEMES[app],d=SO.deals(game),title=app==='instagram'?'Partnerships':'Creator deals';
 const sub=d.active.length?`${d.owed?`${d.owed} to do this week`:'All done this week'} · $${fmt(d.weekly)} a week`:'Brand deals, podcasts and paid series';
 return <Pressable accessibilityRole="button" accessibilityLabel={`${title}. ${sub}`} onPress={onPress} style={({pressed})=>[ps.row,{backgroundColor:th.card,opacity:pressed?.85:1}]}>
  <View style={[ps.rowIcon,{backgroundColor:th.chip}]}><Ionicons name="briefcase-outline" size={18} color={th.ink}/></View>
  <View style={{flex:1}}><Text style={[ps.rowTitle,{color:th.ink}]}>{title}</Text><Text numberOfLines={1} style={[ps.rowSub,{color:d.owed?th.accent:th.muted}]}>{sub}</Text></View>
  <Ionicons name="chevron-forward" size={18} color={th.muted}/>
 </Pressable>;
}

// What each kind of deal looks like on its poster, and how you'd get one (for the empty screen).
const DEAL_ART:Record<string,{type:string;i:number}>={'podcast-deal':{type:'tt.storytime',i:2},'ambassador-contract':{type:'ig.carpet',i:2},'sponsored-package':{type:'ig.product',i:0},'creator-fund':{type:'tt.dance',i:0},'tiktok-shop':{type:'tt.haul',i:0}};
const KINDS=[
 {opp:'podcast-deal',name:'Your own podcast',sub:'An episode a week',how:'Storytimes and podcast guest spots lead here'},
 {opp:'ambassador-contract',name:'Ambassador contracts',sub:'A post a week for one house',how:'Fit checks and product posts catch a brand’s eye'},
 {opp:'sponsored-package',name:'Paid post runs',sub:'Three posts in three weeks',how:'Product posts and sponsored posts lead here'},
 {opp:'creator-fund',name:'The Creator Fund',sub:'Paid for your TikTok views',how:'Lives and storytimes get TikTok’s attention'},
 {opp:'tiktok-shop',name:'TikTok Shop',sub:'A haul a week, a cut of sales',how:'Hauls that sell out lead here'},
];
const artFor=(opp:string)=>{const a=DEAL_ART[opp];return a?POST_SHOTS[a.type]?.[a.i]:undefined;};
const needOf=(deal:any)=>deal.owe==='episode'?deal.energy||15:deal.owe==='igPost'?SO.IG_POST_ENERGY:10;

/** Your deals: this week's to-do list on top, then each contract as a poster with its weeks, then the ones that ended. */
export function SocialDeals({game,act,back,id}:P&{id:string}){
 const app:SocialApp=id==='tiktok'?'tiktok':'instagram',th=THEMES[app],insets=useSafeAreaInsets();
 const d=SO.deals(game),[note,setNote]=useState<{text:string;good:boolean}|null>(null);
 const title=app==='instagram'?'Partnerships':'Creator deals',me=game.player?.name||'';
 const earned=d.active.reduce((t:number,x:any)=>t+(x.paid||0),0)+d.past.reduce((t:number,x:any)=>t+(x.paid||0),0);
 const doneCount=d.active.filter((x:any)=>x.done).length;
 const run=(deal:any)=>{
  const r=act((g:any)=>SO.deliver(g,deal.id));if(!r)return;tapHaptic('action');
  setNote({good:true,text:r.kind==='episode'?`Episode ${r.episode} is up. +${r.xp} XP. It pays when the week ends.`:`Posted for ${deal.brand||deal.title}. It pays when the week ends.`});
 };
 return <View style={{flex:1,backgroundColor:th.bg,paddingTop:insets.top}}>
  {/* Takes the pictures of you on the posters (cached after the first time). */}
  <PoseRenderer/>
  <View style={[ps.head,{borderBottomColor:th.line}]}>
   <Pressable accessibilityRole="button" accessibilityLabel="Back" hitSlop={10} onPress={back}><Ionicons name="chevron-back" size={28} color={th.ink}/></Pressable>
   <Text style={[ps.headTitle,{color:th.ink}]}>{title}</Text>
   <View style={{width:28}}/>
  </View>
  <ScrollView contentContainerStyle={{paddingBottom:40+insets.bottom}}>
   {d.active.length?<>
    <View style={ps.hero}>
     <Text style={[ps.heroLabel,{color:th.muted}]}>Coming in every week</Text>
     <Text style={[ps.heroMoney,{color:th.ink}]}>${fmt(d.weekly)}</Text>
     <View style={ps.heroStats}>
      <HeroStat th={th} value={`$${fmt(earned)}`} label="Earned so far"/>
      <View style={[ps.heroRule,{backgroundColor:th.line}]}/>
      <HeroStat th={th} value={String(d.active.length)} label={d.active.length===1?'Contract':'Contracts'}/>
      <View style={[ps.heroRule,{backgroundColor:th.line}]}/>
      <HeroStat th={th} value={`${doneCount}/${d.active.length}`} label="Done this week"/>
     </View>
    </View>

    <Text style={[ps.section,{color:th.ink}]}>This week</Text>
    {note?<Pressable onPress={()=>setNote(null)} style={[ps.note,{backgroundColor:th.selected,borderColor:'transparent',marginHorizontal:16,marginBottom:10,alignSelf:'auto'}]}><Ionicons name="checkmark-circle" size={18} color={th.good}/><Text style={[ps.noteText,{color:th.ink}]}>{note.text}</Text></Pressable>:null}
    <View style={[ps.todo,{backgroundColor:th.card}]}>
     {d.active.map((x:any,i:number)=><Todo key={x.id} deal={x} th={th} first={i===0} energy={game.energy.current} onRun={()=>run(x)}/>)}
    </View>

    <Text style={[ps.section,{color:th.ink}]}>Your contracts</Text>
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{paddingHorizontal:16,gap:12}}>
     {d.active.map((x:any)=><Poster key={x.id} deal={x} th={th} name={me}/>)}
    </ScrollView>
   </>:<>
    <View style={ps.hero}>
     <Text style={[ps.heroMoney,{color:th.ink,fontSize:30}]}>Deals that pay every week</Text>
     <Text style={[ps.emptyText,{color:th.muted,textAlign:'left',marginTop:6}]}>Keep posting. Brands, networks and the app itself reach out in your messages. Say yes and the deal lands here.</Text>
    </View>
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{paddingHorizontal:16,gap:12}}>
     {KINDS.map(k=>{const art=artFor(k.opp);return <View key={k.opp} style={[ps.poster,{backgroundColor:th.card}]}>
      {art?<TikTokPicture template={art} look={null} song="" name={me} stickers={false} small/>:null}
      <LinearGradient colors={['rgba(0,0,0,0)','rgba(0,0,0,.82)']} style={ps.posterShade}/>
      <View style={ps.posterBody}>
       <Text style={ps.posterTitle}>{k.name}</Text>
       <Text style={ps.posterSub}>{k.sub}</Text>
       <Text style={ps.posterHow}>{k.how}</Text>
      </View>
     </View>;})}
    </ScrollView>
   </>}
   <Text style={[ps.fine,{color:th.muted}]}>Deals pay when the week ends, for every week you kept your end. Miss a week and it pays less or nothing. Miss two in a row and the deal ends, in public.</Text>
   {d.past.length?<>
    <Text style={[ps.section,{color:th.ink}]}>Ended</Text>
    <View style={{paddingHorizontal:16}}>
     {d.past.map((x:any)=><View key={x.id} style={[ps.pastRow,{borderBottomColor:th.line}]}>
      <Ionicons name={x.how==='done'?'checkmark-circle-outline':'close-circle-outline'} size={18} color={x.how==='done'?th.good:th.warn}/>
      <View style={{flex:1}}><Text numberOfLines={1} style={[ps.pastTitle,{color:th.ink}]}>{x.title}</Text><Text style={[ps.rowSub,{color:th.muted}]}>{x.how==='done'?'Completed':'Ended early'} · {x.weeks} week{x.weeks===1?'':'s'}</Text></View>
      <Text style={[ps.pastPaid,{color:th.ink}]}>${fmt(x.paid)}</Text>
     </View>)}
    </View>
   </>:null}
  </ScrollView>
 </View>;
}
function HeroStat({th,value,label}:{th:Theme;value:string;label:string}){return <View style={{flex:1}}><Text style={[ps.heroStat,{color:th.ink}]}>{value}</Text><Text style={[ps.heroStatLabel,{color:th.muted}]}>{label}</Text></View>;}
/** One line of this week's to-do list: tick it off by doing what the deal asks. */
function Todo({deal,th,first,energy,onRun}:{deal:any;th:Theme;first:boolean;energy:number;onRun:()=>void}){
 const need=needOf(deal),low=energy<need;
 return <View style={[ps.todoRow,!first&&{borderTopWidth:StyleSheet.hairlineWidth,borderTopColor:th.line}]}>
  <View style={[ps.tick,deal.done?{backgroundColor:th.good,borderColor:th.good}:{borderColor:deal.lastChance?th.warn:th.muted}]}>{deal.done?<Ionicons name="checkmark" size={14} color="#fff"/>:null}</View>
  <View style={{flex:1}}>
   <Text numberOfLines={1} style={[ps.todoTitle,{color:deal.done?th.muted:th.ink},deal.done&&{textDecorationLine:'line-through'}]}>{deal.oweLabel}</Text>
   <Text numberOfLines={1} style={[ps.rowSub,{color:deal.lastChance?th.warn:th.muted,fontWeight:deal.lastChance?'700':'400'}]}>{deal.lastChance?'Last chance: miss it and the deal ends':`${deal.title}`}</Text>
  </View>
  {deal.done?<Text style={[ps.todoDone,{color:th.good}]}>Done</Text>
   :<Pressable accessibilityRole="button" accessibilityLabel={`${deal.oweLabel} for ${deal.title}, ${need} energy`} disabled={low} onPress={onRun}
     style={({pressed})=>[ps.pill,{backgroundColor:th.accent,opacity:low?.45:pressed?.85:1}]}>
    <Ionicons name="flash" size={12} color="#fff"/><Text style={ps.pillText}>{need}</Text>
   </Pressable>}
 </View>;
}
/** A contract as a poster: the illustration of what it asks of you, what it pays, and its weeks so far. */
function Poster({deal,th,name}:{deal:any;th:Theme;name:string}){
 const art=artFor(deal.opp),weeks=Math.max(1,deal.weeks),cur=Math.min(deal.week,weeks);
 return <View style={[ps.poster,{backgroundColor:th.card}]}>
  {art?<TikTokPicture template={art} look={null} song="" name={name} stickers={false} small/>:null}
  <LinearGradient colors={['rgba(0,0,0,0)','rgba(0,0,0,.85)']} style={ps.posterShade}/>
  {deal.lastChance?<View style={[ps.posterFlag,{backgroundColor:th.warn}]}><Text style={ps.posterFlagText}>Last chance</Text></View>:deal.done?<View style={[ps.posterFlag,{backgroundColor:'rgba(0,0,0,.55)'}]}><Ionicons name="checkmark" size={11} color="#fff"/><Text style={ps.posterFlagText}>This week</Text></View>:null}
  <View style={ps.posterBody}>
   <Text numberOfLines={2} style={ps.posterTitle}>{deal.title}</Text>
   <Text style={ps.posterSub}>{deal.views?'Up to ':''}${fmt(deal.views?deal.weekly*2:deal.weekly)} a week · ${fmt(deal.paid)} so far</Text>
   <View style={ps.weeks}>{Array.from({length:Math.min(weeks,26)},(_,i)=>{const w=i+1;return <View key={i} style={[ps.week,{backgroundColor:w<cur?'#fff':w===cur?(deal.done?'#fff':th.accent):'rgba(255,255,255,.25)'}]}/>;})}</View>
   <Text style={ps.posterWeek}>Week {cur} of {weeks}</Text>
  </View>
 </View>;
}

const ps=StyleSheet.create({
 grid:{flexDirection:'row',flexWrap:'wrap',gap:10,paddingHorizontal:16},
 gridCard:{borderRadius:16,overflow:'hidden'},
 gridShade:{position:'absolute',left:0,right:0,bottom:0,height:'55%'},
 gridBody:{position:'absolute',left:12,right:12,bottom:11,gap:2},
 gridName:{color:'#fff',fontSize:15,fontWeight:'800',lineHeight:18},
 gridMeta:{color:'rgba(255,255,255,.82)',fontSize:12,fontWeight:'600'},
 gridCity:{position:'absolute',top:8,left:8,flexDirection:'row',alignItems:'center',gap:3,backgroundColor:'rgba(0,0,0,.45)',borderRadius:999,paddingHorizontal:7,paddingVertical:3},
 gridCityText:{color:'#fff',fontSize:10,fontWeight:'700'},
 gridSong:{position:'absolute',top:8,right:8,width:22,height:22,borderRadius:11,backgroundColor:'rgba(0,0,0,.45)',alignItems:'center',justifyContent:'center'},
 gridOff:{position:'absolute',left:0,right:0,top:0,bottom:0,backgroundColor:'rgba(0,0,0,.55)',alignItems:'center',justifyContent:'center'},
 gridOffPill:{backgroundColor:'rgba(255,255,255,.16)',borderRadius:999,paddingHorizontal:10,paddingVertical:5},
 gridOffText:{color:'#fff',fontSize:12,fontWeight:'700'},
 shot:{borderRadius:8,borderWidth:2,padding:0,overflow:'visible'},
 shotTick:{position:'absolute',top:5,right:5,width:20,height:20,borderRadius:10,alignItems:'center',justifyContent:'center'},
 shotPhoto:{alignItems:'center',justifyContent:'center',gap:4,borderStyle:'dashed'},
 shotPhotoText:{fontSize:11,fontWeight:'600'},
 detail:{borderRadius:14,borderWidth:1,padding:14,gap:8,alignSelf:'stretch'},
 detailBlurb:{fontSize:15,fontWeight:'600'},
 label:{fontSize:11,fontWeight:'700',letterSpacing:.6,textTransform:'uppercase',marginTop:4},
 chips:{flexDirection:'row',flexWrap:'wrap',gap:6},
 chip:{flexDirection:'row',alignItems:'center',gap:4,paddingHorizontal:10,paddingVertical:6,borderRadius:999,borderWidth:1},
 chipText:{fontSize:12,fontWeight:'600'},
 cityLine:{fontSize:12,lineHeight:17},
 metaRow:{flexDirection:'row',flexWrap:'wrap',gap:14,borderTopWidth:StyleSheet.hairlineWidth,paddingTop:10,marginTop:2},
 meta:{flexDirection:'row',alignItems:'center',gap:4},
 metaText:{fontSize:12,fontWeight:'600'},
 posted:{width:'100%',maxWidth:400,borderRadius:20,padding:20,alignItems:'center',gap:10},
 check:{width:52,height:52,borderRadius:26,alignItems:'center',justifyContent:'center'},
 postedTitle:{fontSize:20,fontWeight:'800'},
 postedSub:{fontSize:13,textAlign:'center'},
 levelUp:{fontSize:13,fontWeight:'700'},
 note:{flexDirection:'row',alignItems:'center',gap:10,borderRadius:12,borderWidth:1,padding:12,alignSelf:'stretch'},
 noteText:{flex:1,fontSize:13,lineHeight:18},
 postedPic:{alignItems:'center',marginBottom:4},
 postedFrame:{width:150,height:188,borderRadius:12,overflow:'hidden',borderWidth:StyleSheet.hairlineWidth,backgroundColor:'#000'},
 postedBadge:{position:'absolute',bottom:-12,width:34,height:34,borderRadius:17,borderWidth:3,alignItems:'center',justifyContent:'center'},
 bannerWrap:{position:'absolute',left:8,right:8,zIndex:50},
 banner:{flexDirection:'row',alignItems:'center',gap:10,borderRadius:18,padding:12,shadowColor:'#000',shadowOpacity:.25,shadowRadius:16,shadowOffset:{width:0,height:6},elevation:8},
 bannerName:{fontSize:14,fontWeight:'700'},
 bannerWhen:{fontSize:12},
 bannerText:{fontSize:13,lineHeight:17,marginTop:1},
 bannerDot:{width:8,height:8,borderRadius:4},
 tag:{flexDirection:'row',alignItems:'center',gap:4,paddingHorizontal:8,paddingVertical:4,borderRadius:6},
 tagText:{fontSize:12,fontWeight:'700'},
 quiet:{fontSize:13,textAlign:'center',lineHeight:18,paddingHorizontal:8},
 kept:{flexDirection:'row',alignItems:'center',gap:6},
 keptText:{fontSize:13,fontWeight:'600',flex:1},
 postedButtons:{flexDirection:'row',gap:8,alignSelf:'stretch',marginTop:4},
 btn:{flex:1,height:46,borderRadius:10,alignItems:'center',justifyContent:'center',paddingHorizontal:14},
 btnText:{fontSize:15,fontWeight:'700'},
 cta:{height:46,borderRadius:10,alignItems:'center',justifyContent:'center',paddingHorizontal:14,alignSelf:'stretch'},
 row:{flexDirection:'row',alignItems:'center',gap:12,borderRadius:12,padding:12,marginHorizontal:16,marginTop:10},
 rowIcon:{width:36,height:36,borderRadius:18,alignItems:'center',justifyContent:'center'},
 rowTitle:{fontSize:15,fontWeight:'700'},
 rowSub:{fontSize:12,marginTop:1},
 head:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',paddingHorizontal:12,height:52,borderBottomWidth:StyleSheet.hairlineWidth},
 headTitle:{fontSize:17,fontWeight:'800'},
 hero:{paddingHorizontal:20,paddingTop:22,paddingBottom:8},
 heroLabel:{fontSize:13,fontWeight:'600'},
 heroMoney:{fontSize:44,fontWeight:'800',letterSpacing:-1,marginTop:2},
 heroStats:{flexDirection:'row',alignItems:'center',marginTop:16,gap:14},
 heroRule:{width:StyleSheet.hairlineWidth,alignSelf:'stretch'},
 heroStat:{fontSize:17,fontWeight:'800'},
 heroStatLabel:{fontSize:12,marginTop:2},
 section:{fontSize:17,fontWeight:'800',marginTop:26,marginBottom:10,paddingHorizontal:16},
 todo:{marginHorizontal:16,borderRadius:16,paddingHorizontal:14},
 todoRow:{flexDirection:'row',alignItems:'center',gap:12,paddingVertical:13},
 tick:{width:22,height:22,borderRadius:11,borderWidth:2,alignItems:'center',justifyContent:'center'},
 todoTitle:{fontSize:15,fontWeight:'700'},
 todoDone:{fontSize:13,fontWeight:'700'},
 pill:{flexDirection:'row',alignItems:'center',gap:3,height:32,borderRadius:16,paddingHorizontal:14},
 pillText:{color:'#fff',fontSize:13,fontWeight:'800'},
 poster:{width:220,height:300,borderRadius:18,overflow:'hidden'},
 posterShade:{position:'absolute',left:0,right:0,bottom:0,height:'62%'},
 posterBody:{position:'absolute',left:14,right:14,bottom:14,gap:4},
 posterTitle:{color:'#fff',fontSize:17,fontWeight:'800',lineHeight:21},
 posterSub:{color:'rgba(255,255,255,.85)',fontSize:12,fontWeight:'600'},
 posterHow:{color:'rgba(255,255,255,.7)',fontSize:12,lineHeight:16,marginTop:2},
 posterFlag:{position:'absolute',top:10,left:10,flexDirection:'row',alignItems:'center',gap:3,borderRadius:999,paddingHorizontal:8,paddingVertical:3},
 posterFlagText:{color:'#fff',fontSize:11,fontWeight:'800'},
 weeks:{flexDirection:'row',gap:2,marginTop:8},
 week:{flex:1,height:4,borderRadius:2},
 posterWeek:{color:'rgba(255,255,255,.7)',fontSize:11,fontWeight:'600',marginTop:3},
 emptyText:{fontSize:14,lineHeight:20},
 fine:{fontSize:12,lineHeight:17,paddingHorizontal:20,marginTop:22},
 pastRow:{flexDirection:'row',alignItems:'center',gap:10,paddingVertical:10,borderBottomWidth:StyleSheet.hairlineWidth},
 pastTitle:{fontSize:14,fontWeight:'600'},
 pastPaid:{fontSize:14,fontWeight:'700'},
});
