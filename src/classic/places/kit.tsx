import {useMemo,useRef,useState,type ReactNode} from 'react';
import {Animated,Pressable,ScrollView,StyleSheet,View,useWindowDimensions} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {Ionicons} from '@expo/vector-icons';
import Text from '../../CampaignText';
import {LinearGradient} from '../../RoundedLinearGradient';
import {tapHaptic} from '../../haptics';
import {sound} from '../../audio';
import * as Star from '../../../strategy/classic-star.js';
import * as Love from '../../../strategy/classic-love.js';
import * as Drama from '../../../strategy/classic-drama.js';
import * as Travel from '../../../strategy/classic-travel.js';
import {Avatar} from '../ep1/kit';
import {PlaceDrama} from '../DramaScreens';
import {PoseRenderer} from '../../PortraitCache';
import {usd,s as cs,type P} from '../ui';
import {ownsPlane,rideOf} from '../../../strategy/classic-arrival.js';
import {actionShot,Snap,type Shotlist} from './snap';
import {EntranceStill} from './entrance';
import {buildingName,type FrontWords} from './entrance-signs';
import {ShowContext} from './show-context';
import {planEntrance} from './entrance-plan';
import {STAT_NAME,shade,type PlaceTheme} from './theme';
import {F} from '../vice/theme';

// The building blocks every place screen is made from: the hero header, who's here, action tiles and tickets.
export const ST:any=Star,LV:any=Love,DR:any=Drama,TR:any=Travel;

/** What every place screen is handed by the map. */
export type PlaceProps={
 game:any;act:P['act'];setToast:(t:string)=>void;pl:string;
 run:(change:(g:any)=>any,pl:string,npc?:any)=>void;
 onClose:()=>void;onFly:(id:string,pl?:string)=>void;onMake:(route:string)=>void;
 /** Leaves this place for another one in the same city. */
 onGo:(pl:string)=>void;
};

const press=()=>{tapHaptic();sound('ui-click');};
/** Someone without a baked face: their initials on a wax seal in the place's colour (never a bright app-style disc). */
export function Seal({name,size,theme}:{name:string;size:number;theme:PlaceTheme}){
 const ini=String(name||'?').split(/\s+/).filter(w=>/^[A-ZÀ-Þ]/.test(w)).map(w=>w[0]).slice(0,2).join('')||'·';
 return <View accessible accessibilityLabel={name} style={{width:size,height:size,borderRadius:size/2,backgroundColor:theme.accent,borderWidth:2,borderColor:'#C9A24A',alignItems:'center',justifyContent:'center'}}>
  <Text style={{fontFamily:F.display,fontSize:size*.34,color:theme.accentInk}}>{ini}</Text>
 </View>;
}
const HUD_INK='#24180F';
const scale=(pressed:boolean)=>({transform:[{scale:pressed?.97:1}]});


// ---------- the frame: a full-bleed still of the entrance as you arrive, with the name, energy and cash on the picture ----------
/** How far the picture's dark fade runs past the art, so the name sits under the figures instead of over them. */
const FADE=96;
export function PlaceFrame({theme,p,game,onClose,title,subtitle,on,children}:{theme:PlaceTheme;p:any;game:any;onClose:()=>void;title?:string;subtitle?:string;on?:string;children:ReactNode}){
 const insets=useSafeAreaInsets(),t=theme,{width}=useWindowDimensions();
 const energy=game.energy?.current??0,max=game.energy?.max??100;
 // A new arrival each time you come in: the set-up and the crowd change from visit to visit; the ride is always your
 // primary one (classic-arrival.js rideOf), or none when you walk.
 const [visit]=useState(()=>Math.floor(Math.random()*1e9));
 const plan=useMemo(()=>planEntrance({place:p.id,base:ST.baseOf(p.id),city:ST.cityOf(game).id,home:ST.homeOf(game).id,rank:ST.gradeRank(ST.artistGrade(game)),
  ride:rideOf(game),plane:ownsPlane(game),width,top:insets.top,seed:visit,quiet:!!p.private}),[p.id,width,insets.top,visit]);
 // The picture scrolls at half speed behind the list and stretches when pulled down.
 const y=useRef(new Animated.Value(0)).current,H=plan.height;
 const drift=y.interpolate({inputRange:[-H,0,H],outputRange:[-H/2,0,H*.5],extrapolateRight:'clamp'});
 const stretch=y.interpolate({inputRange:[-H,0,1],outputRange:[2,1,1]});
 const bar=y.interpolate({inputRange:[H*.7,H*.95],outputRange:[0,1],extrapolate:'clamp'});
 const name=title||p.name;
 // The front's signs and the rooms' walls read the city's name for the place and this week's show there.
 const cityId=ST.cityOf(game).id,res=TR.residenceOf(game);
 const words=useMemo<FrontWords>(()=>({venue:p.name,event:on||undefined,headliner:p.id==='arena'?ST.eventAt(game,'arena')?.headliner||undefined:undefined,
  building:p.id==='home'?buildingName(res,cityId):undefined}),[p.name,p.id,on,cityId,res?.key,res?.name]);
 const show=useMemo(()=>({event:on||null,venue:p.name}),[on,p.name]);
 const blurb=ST.cityOf(game).places?.[p.id]?.blurb;
 const fade=t.dark?shade(t.bg,-.2):shade(t.accent,-.72);
 return <ShowContext.Provider value={show}><View style={{flex:1,backgroundColor:t.bg}}>
  <Animated.ScrollView contentContainerStyle={{paddingBottom:Math.max(28,insets.bottom+18)}} showsVerticalScrollIndicator={false} scrollEventThrottle={16}
   onScroll={Animated.event([{nativeEvent:{contentOffset:{y}}}],{useNativeDriver:true})}>
   <View style={{height:H+FADE}}>
    <Animated.View style={[k.heroArt,{height:H,backgroundColor:plan.sky,transform:[{translateY:drift},{scale:stretch}]}]}>
     <EntranceStill plan={plan} words={words}/>
     <LinearGradient pointerEvents="none" colors={['#00000066','#00000000']} style={[k.heroShade,{height:insets.top+40}]}/>
    </Animated.View>
    {/* The picture fades through the place's dark colour into the screen, and the name is written on that fade. */}
    <LinearGradient pointerEvents="none" colors={['#00000000',fade+'cc',fade+'eb',t.bg]} locations={[0,.45,.78,1]} style={[k.heroFade,{top:H-FADE*1.1}]}/>
    <View style={[k.heroWords,{bottom:FADE*.3}]}>
     {on?<View style={[k.ribbon,{backgroundColor:t.accent}]}><Text style={[k.ribbonText,{color:t.accentInk}]}>ON THIS WEEK · {on}</Text></View>:null}
     <Text style={k.name} numberOfLines={2}>{name}</Text>
     <Text style={k.tagline} numberOfLines={1}>{subtitle||blurb||t.tagline}</Text>
    </View>
    <View style={[k.hud,{top:Math.max(10,insets.top+6)}]}>
     <View style={k.hudPill}><Ionicons name="flash" size={12} color={HUD_INK}/><Text style={k.hudText}>{energy}/{max}</Text><View style={k.meter}><View style={[k.meterFill,{width:`${Math.max(0,Math.min(100,energy/max*100))}%`,backgroundColor:t.accent}]}/></View></View>
     <View style={k.hudPill}><Text style={k.hudText}>{usd(game.player?.money||0)}</Text></View>
    </View>
   </View>
   <View style={[k.sheet,{backgroundColor:t.bg}]}>
    {children}
   </View>
  </Animated.ScrollView>
  {/* Once the picture has scrolled away, the place's name stays at the top. */}
  <Animated.View pointerEvents="none" style={[k.bar,{paddingTop:insets.top,height:insets.top+50,backgroundColor:t.bg,borderBottomColor:t.cardEdge,opacity:bar}]}>
   <Text numberOfLines={1} style={[k.barText,{color:t.ink}]}>{name}</Text>
  </Animated.View>
  <Pressable accessibilityRole="button" accessibilityLabel="Back to the map" hitSlop={10} onPress={()=>{press();onClose();}} style={({pressed})=>[k.back,{top:Math.max(10,insets.top+6),opacity:pressed?.7:1}]}>
   <Ionicons name="chevron-back" size={20} color="#fff"/><Text style={k.backText}>Map</Text>
  </Pressable>
  <PoseRenderer/>
 </View></ShowContext.Provider>;
}

export function Section({theme,title,right,children}:{theme:PlaceTheme;title:string;right?:ReactNode;children:ReactNode}){
 return <View style={{gap:9}}>
  <View style={[cs.row,{justifyContent:'space-between'}]}>
   <Text style={[k.section,{color:theme.ink}]}>{title.toUpperCase()}</Text>
   {right}
  </View>
  {children}
 </View>;
}

// ---------- who's here: faces with a head count; tap one to see what you can do with them ----------
const tieMark=(game:any,id:string):[keyof typeof Ionicons.glyphMap,string]|null=>{const tie=game.star.circle[id]?.tie;return tie==='feud'?['flame','#ff5a4f']:game.star.partner===id?['heart','#ff4fa3']:tie&&tie!=='acquainted'?['people','#3fcf7a']:null;};
export function WhosHere({theme,game,people,pl,run,title}:{theme:PlaceTheme;game:any;people:any[];pl:string;run:PlaceProps['run'];title?:string}){
 const t=theme,[open,setOpen]=useState(false),[picked,setPicked]=useState<string|null>(null);
 if(!people.length)return null;
 const stack=people.slice(0,4),more=people.length-stack.length,sel=people.find(c=>c.id===picked);
 return <Section theme={t} title={title||t.peopleTitle} right={open?<Pressable accessibilityRole="button" onPress={()=>{setOpen(false);setPicked(null);}}><Text style={[k.link,{color:t.accent}]}>Hide</Text></Pressable>:null}>
  {!open?<Pressable accessibilityRole="button" accessibilityLabel={`${people.length} people here: ${people.map(c=>c.name).join(', ')}. Tap to see them.`} onPress={()=>{press();setOpen(true);}} style={({pressed})=>[k.crowd,{backgroundColor:t.card,borderColor:t.cardEdge},scale(pressed)]}>
   <View style={{flexDirection:'row'}}>
    {stack.map((c,i)=><View key={c.id} style={[k.stackFace,{marginLeft:i?-14:0,borderColor:t.card,zIndex:10-i}]}><Avatar name={c.name} celebId={c.id} size={46} fallback={<Seal name={c.name} size={46} theme={t}/>}/></View>)}
    {more>0?<View style={[k.stackFace,k.more,{marginLeft:-14,borderColor:t.card,backgroundColor:t.accent}]}><Text style={[k.moreText,{color:t.accentInk}]}>+{more}</Text></View>:null}
   </View>
   <View style={{flex:1}}>
    <Text style={[k.count,{color:t.ink}]}>{people.length}</Text>
    <Text style={[k.small,{color:t.soft}]}>{people.length===1?'person':'people'} here · tap to mingle</Text>
   </View>
   <Ionicons name="chevron-forward" size={20} color={t.soft}/>
  </Pressable>
  :<ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{gap:12,paddingVertical:4,paddingHorizontal:2}}>
   {people.map(c=>{const on=picked===c.id,mark=tieMark(game,c.id);return <Pressable key={c.id} accessibilityRole="button" accessibilityState={{selected:on}} accessibilityLabel={`${c.name}, ${c.grade}-list`} onPress={()=>{press();setPicked(on?null:c.id);}} style={({pressed})=>[{width:76,alignItems:'center',gap:4},scale(pressed)]}>
    <View style={[k.ring,{borderColor:on?t.accent:t.cardEdge}]}><Avatar name={c.name} celebId={c.id} size={62} fallback={<Seal name={c.name} size={62} theme={t}/>}/></View>
    <View style={[k.grade,{backgroundColor:t.accent}]}><Text style={[k.gradeText,{color:t.accentInk}]}>{c.grade}</Text></View>
    {mark?<View style={[k.mark,{backgroundColor:t.card}]}><Ionicons name={mark[0]} size={13} color={mark[1]}/></View>:null}
    <Text numberOfLines={2} style={[k.personName,{color:on?t.accent:t.ink}]}>{c.name}</Text>
   </Pressable>;})}
  </ScrollView>}
  {open&&sel?<PersonCard theme={t} game={game} c={sel} pl={pl} run={run}/>:null}
 </Section>;
}
function PersonCard({theme,game,c,pl,run}:{theme:PlaceTheme;game:any;c:any;pl:string;run:PlaceProps['run']}){
 const t=theme,social=ST.socialOptions(game,c.id),love=LV.loveOptions(game,c.id).filter((x:any)=>!x.locked);
 const tie=game.star.partner===c.id?'Dating':({friends:'Friends',feud:'Feud',acquainted:'You’ve met'} as any)[game.star.circle[c.id]?.tie]||'Haven’t met';
 return <View style={[k.person,{backgroundColor:t.card,borderColor:t.accent}]}>
  <View style={[cs.row,{gap:12}]}>
   <Avatar name={c.name} celebId={c.id} size={58} fallback={<Seal name={c.name} size={58} theme={t}/>}/>
   <View style={{flex:1,gap:2}}>
    <Text style={[k.tileTitle,{color:t.ink,fontSize:16}]}>{c.name}</Text>
    <Text style={[k.small,{color:t.soft}]}>{c.grade}-list · {(c.roles||[]).slice(0,3).join(', ')}</Text>
    <Text style={[k.small,{color:t.accent,fontFamily:F.caps}]}>{tie}</Text>
   </View>
  </View>
  <View style={k.miniGrid}>
   {social.map((x:any)=><MiniTile key={x.id} theme={t} label={x.name} x={x} onPress={()=>run(g=>ST.social(g,x.id,c.id,pl),pl,{id:c.id})}/>)}
   {love.map((x:any)=><MiniTile key={x.id} theme={t} label={x.name} x={x} onPress={()=>run(g=>LV.loveAction(g,x.id,c.id),pl,{id:c.id})}/>)}
  </View>
 </View>;
}
function MiniTile({theme,label,x,onPress}:{theme:PlaceTheme;label:string;x:{wait?:number;energy?:number;cost?:number};onPress:()=>void}){
 const t=theme,disabled=!!x.wait;
 return <Pressable accessibilityRole="button" accessibilityState={{disabled}} accessibilityLabel={`${label}${x.wait?`, again in ${x.wait} weeks`:`${x.energy?`, ${x.energy} energy`:''}${x.cost?`, ${usd(x.cost)}`:''}`}`} disabled={disabled} onPress={()=>{press();onPress();}} style={({pressed})=>[k.mini,{backgroundColor:t.dark?'#ffffff10':t.bg,borderColor:t.cardEdge,opacity:disabled?.45:1},scale(pressed)]}>
  <Text numberOfLines={2} style={[k.miniLabel,{color:t.ink}]}>{label}</Text>
  {x.wait?<Text style={[k.small,{color:t.soft,fontFamily:F.caps}]}>In {x.wait}w</Text>:<Cost theme={t} x={{energy:x.energy,cost:x.cost}} plain/>}
 </Pressable>;
}

// ---------- action tiles: a picture of you doing it, its name, and what it takes ----------
/** Energy, cost and pay in one quiet line. `plain` drops the chips' backgrounds (on pictures and small buttons). */
export function Cost({theme,x,plain,light}:{theme:PlaceTheme;x:{energy?:number;cost?:number;pay?:number;cash?:number};plain?:boolean;light?:boolean}){
 const t=theme,pay=x.pay||x.cash||0,dark=light||t.dark;
 const ink=light?'#ffffffe6':t.ink,red=dark?'#ff9aa4':'#b0303f',green=dark?'#7ff0ac':'#2c7a4b';
 const chip=(bg:string)=>plain?k.costPlain:[k.cost,{backgroundColor:bg}];
 return <View style={k.costs}>
  {x.energy?<View style={[chip(dark?'#ffffff14':'#00000008'),k.costRow]}><Ionicons name="flash" size={11} color={ink}/><Text style={[k.costText,{color:ink}]}>{x.energy}</Text></View>:null}
  {x.cost?<View style={chip('#ff5a6a22')}><Text style={[k.costText,{color:red}]}>−{usd(x.cost)}</Text></View>:null}
  {pay?<View style={chip('#3fcf7a22')}><Text style={[k.costText,{color:green}]}>+{usd(pay)}</Text></View>:null}
 </View>;
}
export function ActionTile({theme,x,shot,onPress,wide,width}:{theme:PlaceTheme;x:any;shot:Shotlist;onPress:()=>void;wide?:boolean;width?:number}){
 const t=theme,off=!!x.locked||!!x.wait;
 return <Pressable accessibilityRole="button" accessibilityState={{disabled:off}} accessibilityLabel={x.a11y||`${x.title}.${x.promo?` Promo for ${x.promo.name}: ${x.promo.effect}.`:''} +${x.xp} ${STAT_NAME[x.stat]}, ${x.energy} energy${x.cost?`, costs ${usd(x.cost)}`:''}${x.pay?`, pays ${usd(x.pay)}`:''}${x.locked?`. Locked: ${x.locked}`:x.wait?`. Again in ${x.wait} weeks`:''}`} disabled={off} onPress={()=>{press();onPress();}}
  style={({pressed})=>[k.tile,wide&&k.tileWide,width?{width}:null,{backgroundColor:t.hero[t.hero.length-1],borderColor:t.cardEdge},scale(pressed)]}>
  <View style={[StyleSheet.absoluteFill,off&&{opacity:.45}]}><Snap shot={shot} frame={shot.frame||(wide?'knees':'full')} frameX={wide&&shot.frameX==null?.7:undefined}/></View>
  <LinearGradient pointerEvents="none" colors={['#00000000','#00000000','#000000e0']} locations={[0,.38,1]} style={StyleSheet.absoluteFill}/>
  <View style={k.tileFoot}>
   <Text numberOfLines={wide?2:3} style={[k.tileTitle,wide&&k.tileTitleWide]}>{x.title}</Text>
   {x.note&&!off?<Text numberOfLines={1} style={[k.small,k.tileNote,{color:'#ffd08a',fontFamily:F.caps}]}>{x.note}</Text>:null}
   {x.promo&&!off?<Text numberOfLines={2} style={[k.small,k.tileNote,{color:x.promo.spent?'#ffffffa0':'#ffe08a',fontFamily:F.caps}]}>📜 {x.promo.spent?x.promo.effect:`${x.promo.effect} · “${x.promo.name}”`}</Text>:null}
   {x.locked?<View style={k.costRow}><Ionicons name="lock-closed" size={11} color="#ffffffb3"/><Text numberOfLines={2} style={[k.small,k.tileNote]}>{x.locked}</Text></View>
    :x.wait?<View style={k.costRow}><Ionicons name="time-outline" size={12} color="#ffffffb3"/><Text style={[k.small,k.tileNote]}>Again {x.wait===1?'next week':`in ${x.wait} weeks`}</Text></View>
    :<Cost theme={t} x={x} plain light/>}
  </View>
 </Pressable>;
}

/** The place's things to do as big picture tiles you swipe through: a picture, the title and what it costs. */
/** `part` splits the grid round who's here: 'feature' is the big landscape card alone, 'rest' everything else. */
export function ActionGrid({theme,moves,onDo,shot,title,feature,part}:{theme:PlaceTheme;moves:any[];onDo:(x:any)=>void;shot:(x:any)=>Shotlist;title?:string;feature?:(x:any)=>boolean;part?:'feature'|'rest'}){
<<<<<<< HEAD
 // Fantasy World: one list of deeds per place, no separate off-camera row.
=======
 // Fantasy World: the things to do away from the crowd get their own row under the deeds (strategy/stream-offcam.js).
 const off=moves.filter(x=>x.offStream);
 if(off.length){
  const on=moves.filter(x=>!x.offStream);
  return <>
   {on.length?<ActionGrid theme={theme} moves={on} onDo={onDo} shot={shot} title={title} feature={feature} part={part}/>:null}
   {part==='feature'?null:<OffCamera theme={theme} moves={off} onDo={onDo} shot={shot}/>}
  </>;
 }
>>>>>>> fw-deeds
 const t=theme,shown=moves,{width}=useWindowDimensions();
 // A tile is a little over half the screen wide, so the next one peeks in from the right.
 const tileW=Math.round(Math.min(300,width*.6));
 if(!shown.length)return null;
 const ready=shown.filter(x=>!x.locked&&!x.wait),rest=shown.filter(x=>x.locked||x.wait);
 let big=feature?ready.filter(feature):[],small=[...ready.filter(x=>!big.includes(x)),...rest];
 if(part==='feature')small=[];else if(part==='rest')big=[];
 if(!big.length&&!small.length)return null;
 return <Section theme={t} title={title||t.actionsTitle}>
  {big.length?<View style={k.grid}>
   {big.map(x=><ActionTile key={x.id} theme={t} x={x} shot={shot(x)} wide onPress={()=>onDo(x)}/>)}
  </View>:null}
  {small.length?<ScrollView horizontal showsHorizontalScrollIndicator={false} decelerationRate="fast" snapToInterval={tileW+12} snapToAlignment="start"
   style={k.rail} contentContainerStyle={k.railInner}>
   {small.map(x=><ActionTile key={x.id} theme={t} x={x} shot={shot(x)} width={tileW} onPress={()=>onDo(x)}/>)}
  </ScrollView>:null}
 </Section>;
}

<<<<<<< HEAD
=======
/** The quiet-hours row: no onlookers, no tribute; rest, training, your people, and a bigger next deed. */
function OffCamera({theme,moves,onDo,shot}:{theme:PlaceTheme;moves:any[];onDo:(x:any)=>void;shot:(x:any)=>Shotlist}){
 const t=theme,{width}=useWindowDimensions(),tileW=Math.round(Math.min(300,width*.6));
 const sorted=[...moves.filter(x=>!x.locked&&!x.wait),...moves.filter(x=>x.locked||x.wait)];
 return <Section theme={t} title="Away from the crowd" right={<Text style={[k.small,{color:t.soft,fontFamily:F.semi}]}>No onlookers</Text>}>
  <Text style={[k.small,{color:t.soft,marginTop:-4}]}>No bard is watching. Rest, train, see your people, and come back with stories: your next deed draws a bigger crowd.</Text>
  <ScrollView horizontal showsHorizontalScrollIndicator={false} decelerationRate="fast" snapToInterval={tileW+12} snapToAlignment="start"
   style={k.rail} contentContainerStyle={k.railInner}>
   {sorted.map(x=><ActionTile key={x.id} theme={t} x={x} shot={shot(x)} width={tileW} onPress={()=>onDo(x)}/>)}
  </ScrollView>
 </Section>;
}

>>>>>>> fw-deeds
// ---------- opportunities: tickets waiting for you here ----------
// Each ticket says how far off it is ("This week", "In 2 weeks"). A booking stays until you show up or it runs out;
// only an unanswered call can be passed on. No clash warnings: the
// player finds out a night is double-booked only when they show up for one.
export function OfferTicket({theme,o,onGo,onPass}:{theme:PlaceTheme;o:any;onGo?:()=>void;onPass?:()=>void}){
 const t=theme;
 const said=o.booked||o.story;
 return <View style={[k.ticket,o.clashed?{opacity:.65}:null]}>
  <LinearGradient colors={['#fff4c9','#ffd978']} start={{x:0,y:0}} end={{x:1,y:1}} style={k.ticketBody}>
   <View style={[cs.row,{gap:10}]}>
    <Avatar name={o.caller?.name||o.who?.name||o.from||'?'} celebId={o.caller?.id||o.who?.id} size={44} fallback={<Seal name={o.caller?.name||o.who?.name||o.from||'?'} size={44} theme={t}/>}/>
    <View style={{flex:1}}>
     <Text style={k.ticketHead}>{o.grade?`${o.grade}-TIER · `:''}{String(o.soon||'').toUpperCase()}{o.cityName?` · ${String(o.cityName).toUpperCase()}`:''}</Text>
     <Text style={k.ticketTitle}>{o.title}</Text>
     <Text style={k.ticketFrom}>{o.from}</Text>
    </View>
   </View>
   {o.clashed?<Text style={k.ticketWarn}>You were at {o.clashed} that night.</Text>:null}
  </LinearGradient>
  <View style={k.ticketStub}>
   {onGo?<Pressable accessibilityRole="button" onPress={()=>{press();onGo();}} style={({pressed})=>[k.stubBtn,{backgroundColor:t.accent},scale(pressed)]}><Text style={[k.stubText,{color:t.accentInk}]}>Show up</Text></Pressable>:null}
   {onPass&&!said?<Pressable accessibilityRole="button" onPress={()=>{tapHaptic();onPass();}} style={({pressed})=>[k.stubBtn,{backgroundColor:'#00000010'},scale(pressed)]}><Text style={[k.stubText,{color:'#6b4a12'}]}>Pass</Text></Pressable>:null}
  </View>
 </View>;
}
export function Opportunities({theme,game,act,pl,run,setToast}:{theme:PlaceTheme;game:any;act:P['act'];pl:string;run:PlaceProps['run'];setToast:(t:string)=>void}){
 const here=ST.offersAt(game,pl);
 if(!here.length)return null;
 return <Section theme={theme} title="Waiting for you here">
  {here.map((o:any)=><OfferTicket key={o.key} theme={theme} o={o} onGo={o.clashed?undefined:()=>run(g=>ST.showUp(g,o.key,pl),pl,o.who||o.caller)} onPass={()=>{const r=act(g=>ST.pass(g,o.key));if(r)setToast(r.text||'Passed.');}}/>)}
 </Section>;
}

// ---------- drama (feuds, cases, the cells) on a paper card that reads on any theme ----------
export function hasDrama(game:any,pl:string){
 const dr=game.star?.drama||{};
 // Hitting back at a rival lives on the beef strip (./beef) instead.
 return !!DR.barredFrom(game,pl)||pl==='court'||(pl==='police'&&!!(dr.jail||dr.service));
}
export function DramaPanel({theme,game,act,pl,setToast,title='The drama'}:{theme:PlaceTheme;game:any;act:P['act'];pl:string;setToast:(t:string)=>void;title?:string}){
 if(!hasDrama(game,pl))return null;
 return <Section theme={theme} title={title}>
  <View style={[k.paper,{borderColor:theme.cardEdge}]}><PlaceDrama game={game} act={act} pl={pl} setToast={setToast}/></View>
 </Section>;
}

// ---------- the actions every place shares: tap a tile, or pick guests for a party first ----------
export function useMoves(game:any,pl:string,run:PlaceProps['run']){
 const moves=ST.placeMoves(game,pl),[party,setParty]=useState<any>(null);
 const onDo=(x:any)=>{if(LV.isParty(x.id))setParty(x);else run(g=>ST.doMove(g,x.id,pl),pl);};
 const home=ST.homeOf(game).id,city=ST.cityOf(game).id,shot=(x:any)=>actionShot(x,pl,home,city);
 return {moves,onDo,shot,party,setParty};
}

/** The places you could live in a city, each with what it costs a week. Used when you land and from home. */
export function StayList({game,cityId,spend=0,label,onPick}:{game:any;cityId:string;spend?:number;label:string;onPick:(key:string)=>void}){
 const list=TR.stayOptions(game,cityId,spend),cur=TR.residenceOf(game),moving=cur.city!==cityId;
 const price=(o:any)=>o.kind==='owned'?`No rent · ${usd(o.upkeep)} a week running costs`:o.kind==='hotel'?`${usd(o.rate)} a week, paid on arrival and every Next Week`:`${usd(o.rate)} a week, a week up front`;
 return <View style={{gap:8,paddingBottom:8}}>
  {list.map((o:any)=>{const off=!!o.blocked||(o.current&&!moving);return <Pressable key={o.key} accessibilityRole="button" accessibilityState={{disabled:off,selected:o.current}} disabled={off} onPress={()=>{tapHaptic();onPick(o.key);}} style={({pressed})=>[cs.listCard,o.current&&cs.chipActive,{opacity:o.blocked?.5:1,transform:[{scale:pressed?.98:1}]}]}>
   <Text style={{fontSize:24}}>{o.icon}</Text>
   <View style={{flex:1,gap:2}}>
    <Text style={cs.cardTitle}>{o.name}</Text>
    <Text style={cs.caption}>{o.blurb}</Text>
    <Text style={[cs.caption,{fontFamily:F.caps,color:'#7b5a8e'}]}>{price(o)}</Text>
    {o.current?<Text style={[cs.caption,{fontFamily:F.caps,color:'#3f7a64'}]}>Where you live now</Text>:null}
    {o.blocked?<Text style={[cs.caption,{color:'#b0303f'}]}>{o.blocked}</Text>:null}
   </View>
   {off?null:<Text style={[cs.caption,{fontFamily:F.caps,color:'#7b5a8e'}]}>{label} ›</Text>}
  </Pressable>;})}
  {!list.some((o:any)=>o.kind==='owned')?<Text style={cs.caption}>🔑 Buy a house of your own in {ST.city(cityId).name} to live here without paying for a room.</Text>:null}
  {game.travel?.owed?<Text style={[cs.caption,{color:'#b0303f'}]}>You owe {usd(game.travel.owed)} in back rent. It's taken at Next Week once you have it.</Text>:null}
 </View>;
}

/** A big picture card that leads somewhere (the studio's bookings). */
export function Poster({colors,shot,title,detail,cta,onPress}:{colors:[string,string,...string[]];shot:Shotlist;title:string;detail:string;cta:string;onPress:()=>void}){
 return <Pressable accessibilityRole="button" accessibilityLabel={`${title}. ${detail}`} onPress={()=>{press();onPress();}} style={({pressed})=>[k.poster,{backgroundColor:colors[colors.length-1]},scale(pressed)]}>
  <View style={k.posterArt}><Snap shot={shot} frame="knees" frameX={.5}/></View>
  <LinearGradient pointerEvents="none" colors={[colors[colors.length-1],colors[colors.length-1]+'e6',colors[0]+'00']} locations={[0,.45,1]} start={{x:0,y:.5}} end={{x:1,y:.5}} style={StyleSheet.absoluteFill}/>
  <View style={k.posterWords}>
   <Text style={k.posterTitle}>{title}</Text>
   <Text style={k.posterDetail}>{detail}</Text>
   <View style={k.posterCta}><Text style={k.posterCtaText}>{cta}</Text><Ionicons name="chevron-forward" size={13} color="#fff"/></View>
  </View>
 </Pressable>;
}

export const k=StyleSheet.create({
 heroShade:{position:'absolute',left:0,right:0,top:0},
 heroArt:{position:'absolute',left:0,right:0,top:0},
 heroFade:{position:'absolute',left:0,right:0,bottom:0},
 heroWords:{position:'absolute',left:18,right:18,gap:4},
 sheet:{padding:14,paddingTop:4,gap:20},
 bar:{position:'absolute',left:0,right:0,top:0,alignItems:'center',justifyContent:'center',borderBottomWidth:StyleSheet.hairlineWidth},
 barText:{fontSize:16,fontFamily:F.display,maxWidth:'60%'},
 name:{fontSize:30,lineHeight:36,fontFamily:F.display,color:'#fff',textShadowColor:'#0009',textShadowRadius:10,textShadowOffset:{width:0,height:2}},
 tagline:{fontSize:13,lineHeight:18,fontFamily:F.semi,color:'#ffffffe0'},
 hud:{position:'absolute',right:12,alignItems:'flex-end',gap:6},
 hudPill:{flexDirection:'row',alignItems:'center',gap:6,paddingHorizontal:11,paddingVertical:6,borderRadius:14,backgroundColor:'#FBF5E6eb',borderWidth:1,borderColor:'#C9A24A',shadowColor:'#000',shadowOpacity:.15,shadowRadius:4,shadowOffset:{width:0,height:2},elevation:2},
 hudText:{fontSize:12,fontFamily:F.caps,color:HUD_INK},
 meter:{width:44,height:5,borderRadius:3,backgroundColor:'#00000018',overflow:'hidden'},
 meterFill:{height:5,borderRadius:3},
 ribbon:{alignSelf:'flex-start',paddingHorizontal:11,paddingVertical:6,borderRadius:10,maxWidth:'100%'},
 ribbonText:{fontSize:11,fontFamily:F.caps,letterSpacing:.4},
 back:{position:'absolute',left:12,flexDirection:'row',alignItems:'center',gap:2,paddingLeft:8,paddingRight:13,paddingVertical:8,borderRadius:18,backgroundColor:'#00000059',borderWidth:1,borderColor:'#ffffff40'},
 backText:{color:'#fff',fontFamily:F.caps,fontSize:13},
 section:{fontSize:12,fontFamily:F.caps,letterSpacing:1.1,opacity:.9},
 link:{fontSize:12,fontFamily:F.caps},
 small:{fontSize:11.5,lineHeight:15,fontFamily:F.body},
 crowd:{flexDirection:'row',alignItems:'center',gap:14,padding:12,borderRadius:20,borderWidth:1.5},
 stackFace:{width:52,height:52,borderRadius:26,borderWidth:3,overflow:'hidden',alignItems:'center',justifyContent:'center'},
 more:{},moreText:{fontSize:15,fontFamily:F.caps},
 count:{fontSize:26,lineHeight:30,fontFamily:F.display},
 ring:{width:70,height:70,borderRadius:35,borderWidth:3,alignItems:'center',justifyContent:'center',overflow:'hidden'},
 grade:{position:'absolute',top:52,minWidth:26,paddingHorizontal:6,paddingVertical:1,borderRadius:8,alignItems:'center'},
 gradeText:{fontSize:10,fontFamily:F.caps},
 mark:{position:'absolute',top:-2,right:2,width:22,height:22,borderRadius:11,alignItems:'center',justifyContent:'center'},
 personName:{fontSize:11,lineHeight:13,fontFamily:F.semi,textAlign:'center',marginTop:6},
 person:{padding:12,gap:12,borderRadius:20,borderWidth:2},
 miniGrid:{flexDirection:'row',flexWrap:'wrap',gap:8},
 mini:{width:'31%',flexGrow:1,minWidth:92,alignItems:'center',gap:4,paddingVertical:10,paddingHorizontal:6,borderRadius:14,borderWidth:1},
 miniLabel:{fontSize:11,lineHeight:13,fontFamily:F.caps,textAlign:'center'},
 grid:{flexDirection:'row',flexWrap:'wrap',justifyContent:'space-between',rowGap:10},
 rail:{marginHorizontal:-14},
 railInner:{paddingHorizontal:14,gap:12},
 tile:{width:'48.4%',aspectRatio:.84,borderRadius:22,borderWidth:1,overflow:'hidden',justifyContent:'flex-end'},
 tileWide:{width:'100%',aspectRatio:1.6},
 tileFoot:{padding:12,gap:6},
 tileTitle:{fontSize:16,lineHeight:20,fontFamily:F.caps,color:'#fff',textShadowColor:'#0008',textShadowRadius:4,textShadowOffset:{width:0,height:1}},
 tileTitleWide:{fontSize:19,lineHeight:23},
 tileNote:{color:'#ffffffb3',fontFamily:F.semi,flexShrink:1},
 costs:{flexDirection:'row',flexWrap:'wrap',alignItems:'center',gap:8},
 cost:{paddingHorizontal:7,paddingVertical:3,borderRadius:8},
 costPlain:{},
 costRow:{flexDirection:'row',alignItems:'center',gap:3},
 costText:{fontSize:11,fontFamily:F.caps},
 ticket:{flexDirection:'row',borderRadius:18,overflow:'hidden',shadowColor:'#000',shadowOpacity:.18,shadowRadius:6,shadowOffset:{width:0,height:3},elevation:3},
 ticketBody:{flex:1,padding:12},
 ticketHead:{fontSize:10,fontFamily:F.caps,color:'#8a5a00',letterSpacing:.6},
 ticketTitle:{fontSize:15,fontFamily:F.caps,color:'#3d2600',marginTop:1},
 ticketFrom:{fontSize:11,fontFamily:F.body,color:'#7a5a20',marginTop:1},
 ticketWarn:{fontSize:11,fontFamily:F.semi,color:'#b0303f',marginTop:6},
 ticketStub:{width:88,padding:8,gap:6,justifyContent:'center',backgroundColor:'#fff8e2',borderLeftWidth:2,borderStyle:'dashed',borderLeftColor:'#e2b95c'},
 stubBtn:{paddingVertical:9,borderRadius:12,alignItems:'center'},
 stubText:{fontSize:12,fontFamily:F.caps},
 paper:{padding:12,gap:8,borderRadius:18,backgroundColor:'#FBF5E6',borderWidth:1.5},
 poster:{height:132,borderRadius:20,overflow:'hidden'},
 posterArt:{position:'absolute',top:0,bottom:0,right:0,width:'58%'},
 posterWords:{flex:1,justifyContent:'center',gap:4,padding:16,paddingRight:'40%'},
 posterTitle:{fontSize:18,fontFamily:F.caps,color:'#fff'},
 posterDetail:{fontSize:12,lineHeight:16,fontFamily:F.semi,color:'#ffffffcc'},
 posterCta:{alignSelf:'flex-start',flexDirection:'row',alignItems:'center',gap:2,marginTop:4,paddingLeft:10,paddingRight:7,paddingVertical:5,borderRadius:12,backgroundColor:'#ffffff33'},
 posterCtaText:{fontSize:12,fontFamily:F.caps,color:'#fff'},
});
