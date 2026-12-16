import {useEffect,useRef,useState,type ReactNode} from 'react';
import {Animated,Easing,Image,Pressable,ScrollView,StyleSheet,View,useWindowDimensions} from 'react-native';
import {useFonts} from 'expo-font';
import Text from '../CampaignText';
import TextInput from '../LocalizedTextInput';
import {GameButton} from '../GameUI';
import {LinearGradient} from '../RoundedLinearGradient';
import MusicCover from '../MusicCover';
import {Avatar} from './ep1/kit';
import {tapHaptic} from '../haptics';
import * as Imprint from '../../strategy/classic-imprint.js';
import {WeekLabel} from '../../strategy/classic-dates.js';
import {usd,short,type P} from './ui';
import {usePremium} from '../purchases/premium-access';
import {imprintLocked,premiumAccess} from '../../strategy/classic-premium.js';

// Your own label, distributed by Universal Records: found it, scout unsigned artists, sign them, fund their singles.
// Opened from the Record Label page and from Universal Records on the map. The look is an atelier on Universal's
// fourth floor: ivory paper, gold leaf, a gallery wall of signed artists and painted scenes (scripts/imprint-art).
const IM:any=Imprint;
const ART={
 atelier:require('../../assets/imprint/atelier.webp'),auditions:require('../../assets/imprint/auditions.webp'),frame:require('../../assets/imprint/frame.png'),
 street:require('../../assets/imprint/push-street.webp'),radio:require('../../assets/imprint/push-radio.webp'),full:require('../../assets/imprint/push-full.webp'),
};
const RECORDS:Record<string,any>={
 rose:require('../../assets/imprint/record-rose.png'),violet:require('../../assets/imprint/record-violet.png'),teal:require('../../assets/imprint/record-teal.png'),
 ember:require('../../assets/imprint/record-ember.png'),ink:require('../../assets/imprint/record-ink.png'),
};
const INK_ID=(color:string)=>(IM.INKS.find((i:any)=>i.color===color)||IM.INKS[0]).id;
const PAPER='#f8f1e4',PARCHMENT='#efe3cc',BROWN='#3a2418',MUTED='#8a6f58',GOLD='#b8913a',RULE='#d9c39a';
const pct=(n:number)=>`${Math.round(n*100)}%`;
const plural=(n:number,w:string)=>`${n} ${w}${n===1?'':'s'}`;
const money=(n:number)=>Math.abs(n)>=100000?`$${short(n).replace('.0','')}`:usd(n);
const oddsWord=(p:number)=>p<=0?'Already said no':p>=.9?'Almost certainly yes':p>=.7?'Likely yes':p>=.5?'Could go either way':'A long shot';
const CROWN=require('../../assets/ui/social/crown.png');
/** True while founding your own label still needs Premium (a label already founded never is). */
function useImprintLocked(game:any){const [member]=usePremium();return imprintLocked(game,member||premiumAccess());}
const ROMAN=['I','II','III','IV','V','VI','VII','VIII','IX','X'];

type Fonts={display:any;serif:any;italic:any;bold:any;num:any};
function useAtelierFonts():Fonts{
 const [ok]=useFonts({ImprintDisplay:require('../../assets/fonts/branding/Italiana-Regular.ttf'),ImprintSerif:require('../../assets/fonts/forbes/SourceSerif4-Regular.ttf'),
  ImprintSerifBold:require('../../assets/fonts/forbes/SourceSerif4-Bold.ttf'),ImprintHead:require('../../assets/fonts/forbes/PlayfairDisplay-Bold.ttf')});
 return ok?{display:{fontFamily:'ImprintDisplay'},serif:{fontFamily:'ImprintSerif'},italic:{fontFamily:'ImprintSerif',fontStyle:'italic'},bold:{fontFamily:'ImprintSerifBold'},num:{fontFamily:'ImprintHead'}}
  :{display:{fontFamily:'Georgia'},serif:{fontFamily:'Georgia'},italic:{fontFamily:'Georgia',fontStyle:'italic'},bold:{fontFamily:'Georgia',fontWeight:'700'},num:{fontFamily:'Georgia',fontWeight:'700'}};
}

// ---------- small ornaments ----------
function Kicker({children,color=GOLD,style}:{children:string;color?:string;style?:any}){return <Text style={[x.kicker,{color},style]}>{children.toUpperCase()}</Text>;}
function Flourish({color=GOLD}:{color?:string}){
 return <View style={x.flourish} accessible={false}><View style={[x.flourishLine,{backgroundColor:color}]}/><View style={[x.diamond,{borderColor:color}]}/><View style={[x.flourishLine,{backgroundColor:color}]}/></View>;
}
function Title({f,n,children,right}:{f:Fonts;n?:number;children:string;right?:ReactNode}){
 return <View style={x.titleRow}>
  <View style={{flex:1,flexDirection:'row',alignItems:'baseline',gap:10}}>
   {n?<Text style={[f.display,x.numeral]}>{ROMAN[n-1]}.</Text>:null}
   <Text style={[f.display,x.title]}>{children}</Text>
  </View>
  {right}
 </View>;
}
function Ledger({f,label,value,strong}:{f:Fonts;label:string;value:string;strong?:boolean}){
 return <View style={x.ledgerRow} accessible accessibilityLabel={`${label} ${value}`}>
  <Text style={[f.italic,x.ledgerLabel]}>{label}</Text>
  <View style={x.leader}/>
  <Text style={[strong?f.bold:f.serif,x.ledgerValue]}>{value}</Text>
 </View>;
}
/** A record in the label's colour that turns slowly. The name sits on its paper label. */
function Record({ink,size,name,f,spin=true}:{ink:string;size:number;name?:string|null;f:Fonts;spin?:boolean}){
 const turn=useRef(new Animated.Value(0)).current;
 useEffect(()=>{if(!spin)return;const a=Animated.loop(Animated.timing(turn,{toValue:1,duration:24000,easing:Easing.linear,useNativeDriver:true}));a.start();return()=>a.stop();},[spin,turn]);
 const rotate=turn.interpolate({inputRange:[0,1],outputRange:['0deg','360deg']}),label=size*.43;
 return <View style={{width:size,height:size,alignItems:'center',justifyContent:'center'}} accessible={false}>
  <Animated.Image source={RECORDS[ink]||RECORDS.rose} style={{position:'absolute',width:size,height:size,transform:[{rotate}]}}/>
  {name?<View style={{position:'absolute',left:(size-label*.74)/2,width:label*.74,top:size/2-label*.36,height:label*.3,alignItems:'center',justifyContent:'flex-end'}}>
   <Text numberOfLines={2} adjustsFontSizeToFit style={[f.display,{color:'#fffaf0',fontSize:Math.max(10,size*.058),lineHeight:Math.max(12,size*.064),textAlign:'center',textShadowColor:'#0006',textShadowRadius:4}]}>{name}</Text>
  </View>:null}
  {name?<Text style={{position:'absolute',top:size/2+label*.12,width:label*.7,left:(size-label*.7)/2,textAlign:'center',color:'#fffaf0cc',fontSize:Math.max(7,size*.026),fontWeight:'800',letterSpacing:1.5}}>33⅓ RPM</Text>:null}
 </View>;
}
function Seal({color,on,label,onPress}:{color:string;on:boolean;label:string;onPress:()=>void}){
 return <Pressable accessibilityRole="radio" accessibilityState={{checked:on}} accessibilityLabel={label} onPress={()=>{tapHaptic('selection');onPress();}} style={{alignItems:'center',gap:4}}>
  <View style={[x.seal,{backgroundColor:color},on&&x.sealOn]}><View style={x.sealRing}/>{on?<View style={x.sealDot}/>:null}</View>
 </Pressable>;
}

// ---------- before you have one ----------
// Without Premium the whole founding screen stays open to look at (the art, the terms, picking a name and a colour) and
// only the last button changes: it opens the Premium store instead of founding the label.
function Found({game,act,setToast,v,f,locked,onPremium}:Pick<P,'game'|'act'|'setToast'>&{v:any;f:Fonts;locked:boolean;onPremium?:()=>void}){
 const [name,setName]=useState(''),[ink,setInk]=useState('rose');
 const block=v.foundBlock||(!name.trim()?'Give your label a name.':'');
 const inkName=(IM.INKS.find((i:any)=>i.id===ink)||IM.INKS[0]).name;
 return <View style={{gap:22}}>
  <View style={x.heroFrame}>
   <Image source={ART.atelier} style={x.heroArt} resizeMode="cover" accessibilityLabel="A record, a signed contract and a fountain pen on a desk by an arched window"/>
   <LinearGradient colors={['#00000000','#140a07cc','#140a07f2']} locations={[0,.55,1]} style={x.heroShade}>
    {locked?<View style={x.premiumPill}><Image source={CROWN} accessible={false} style={{width:11,height:11}}/><Text style={x.premiumPillText}>PREMIUM</Text></View>:<Kicker>Your own label</Kicker>}
    <Text style={[f.display,x.heroTitle]}>{name.trim()||'Start an imprint'}</Text>
    <Text style={[f.italic,x.heroSub]}>An office on {IM.DISTRIBUTOR}’ fourth floor. They press, ship and stream every record; you choose the artists, pay their advances, fund their singles and keep your split.</Text>
   </LinearGradient>
  </View>

  <View style={x.certificate}>
   <View style={x.certificateInner}>
    <Kicker style={{textAlign:'center'}} color={MUTED}>The terms</Kicker>
    <View style={x.termsRow}>
     <View style={x.termBig}><Text style={[f.display,x.bigNum]}>{ROMAN[IM.FOUND.fame-1]}</Text><Text style={[f.italic,x.bigLabel]}>Renown level needed</Text></View>
     <View style={x.vRule}/>
     <View style={x.termBig}><Text style={[f.num,x.bigNum,{fontSize:28}]}>{usd(IM.FOUND.cost)}</Text><Text style={[f.italic,x.bigLabel]}>Lawyers, the office and the distribution deal</Text></View>
    </View>
    <Flourish/>
    <Text style={[f.serif,x.fine]}>Each artist you sign costs {usd(IM.UPKEEP)} a week for studio time, a vocal coach and a stylist. You can sign up to {IM.ROSTER_MAX}.</Text>
   </View>
  </View>

  <View style={{gap:14}}>
   <Title f={f} n={1}>The name</Title>
   <View style={{alignItems:'center',paddingVertical:4}}><Record ink={ink} size={220} name={name.trim()||null} f={f}/></View>
   <TextInput value={name} onChangeText={setName} maxLength={28} placeholder="The name on every record" placeholderTextColor="#b9a58c" style={[f.display,x.input]} accessibilityLabel="Label name"/>
   <Text style={[f.italic,x.suggestLead]}>Or take one of these</Text>
   <View style={x.suggestions}>
    {IM.nameSuggestions(game).map((n:string)=><Pressable key={n} accessibilityRole="button" accessibilityLabel={`Use ${n}`} onPress={()=>{tapHaptic('selection');setName(n);}} hitSlop={4}>
     <Text style={[f.italic,x.suggestion,name===n&&{color:BROWN,textDecorationLine:'underline'}]}>{n}</Text>
    </Pressable>)}
   </View>
  </View>

  <View style={{gap:14}}>
   <Title f={f} n={2} right={<Text style={[f.italic,x.note]}>{inkName}</Text>}>The colour</Title>
   <View style={x.seals}>{IM.INKS.map((i:any)=><Seal key={i.id} color={i.color} label={i.name} on={ink===i.id} onPress={()=>setInk(i.id)}/>)}</View>
  </View>

  {locked?<View style={{gap:10,alignItems:'stretch'}}>
   <Text style={[f.italic,x.fine]}>Founding your own label is part of Premium. Once it’s founded it stays yours. You’ll also need Renown level {ROMAN[IM.FOUND.fame-1]} and {usd(IM.FOUND.cost)} to found it.</Text>
   <Pressable accessibilityRole="button" accessibilityLabel="Your own label is a Premium feature. Unlock with Premium" onPress={()=>{tapHaptic();onPremium?.();}} style={({pressed})=>[x.premiumCta,pressed&&{transform:[{scale:.98}],opacity:.92}]}>
    <LinearGradient colors={['#8f5fa6','#6a3c85','#4a2660']} start={{x:0,y:0}} end={{x:1,y:1}} style={x.premiumCtaFill}>
     <Image source={CROWN} accessible={false} style={{width:18,height:18}}/>
     <Text style={x.premiumCtaText}>Unlock with Premium</Text>
    </LinearGradient>
   </Pressable>
  </View>:<View style={{gap:10,alignItems:'stretch'}}>
   {block?<Text style={[f.italic,x.block]}>{block}</Text>:null}
   <GameButton selected disabled={!!block} label={`Found ${name.trim()||'your label'} · ${usd(IM.FOUND.cost)}`} onPress={()=>{const r=act(g=>IM.foundImprint(g,{name,ink}));if(r)setToast(r.text);}}/>
  </View>}
 </View>;
}

// ---------- the gallery wall ----------
const FRAME_W=118,FRAME_H=FRAME_W*1.25;
function Portrait({a,on,onPress,f}:{a?:any;on?:boolean;onPress?:()=>void;f:Fonts}){
 // The frame's opening is 69% of its width, starting 15.5% in, with an arched top.
 const openW=FRAME_W*.69,openL=FRAME_W*.155,openT=FRAME_H*.12,openH=FRAME_H*.76;
 return <Pressable accessibilityRole={a?'button':undefined} accessibilityState={a?{selected:!!on}:undefined} accessibilityLabel={a?`${a.name}${a.best?`, peak number ${a.best}`:''}`:'An empty frame'} disabled={!a} onPress={()=>{tapHaptic('selection');onPress?.();}}
  style={({pressed})=>[{width:FRAME_W,alignItems:'center',gap:8,transform:[{translateY:on?-4:0},{scale:pressed?.97:1}]}]}>
  <View style={{width:FRAME_W,height:FRAME_H}}>
   <View style={{position:'absolute',left:openL,top:openT,width:openW,height:openH,borderTopLeftRadius:openW/2,borderTopRightRadius:openW/2,overflow:'hidden',backgroundColor:a?'#3a1622':'#2a1a14',alignItems:'center',justifyContent:'flex-end'}}>
    <LinearGradient colors={a?['#5c2333','#2a0e17']:['#3a2a20','#1d120d']} style={StyleSheet.absoluteFill}/>
    {a?<Avatar name={a.name} celebId={a.celebId} size={openW} square/>:<Text style={[f.display,{color:'#b8913a99',fontSize:34,marginBottom:openH*.32}]}>+</Text>}
   </View>
   <Image source={ART.frame} style={{position:'absolute',width:FRAME_W,height:FRAME_H}} resizeMode="contain" accessible={false}/>
   {a?.best?<View style={x.ribbon}><Text style={x.ribbonText}>№ {a.best}</Text></View>:null}
  </View>
  <View style={[x.plaque,!a&&{opacity:.5}]}><Text numberOfLines={1} style={[f.bold,x.plaqueText]}>{a?a.name:'Open'}</Text></View>
 </Pressable>;
}

function Folio({game,act,setToast,a,ink,label,f}:Pick<P,'game'|'act'|'setToast'>&{a:any;ink:string;label:string;f:Fonts}){
 const [open,setOpen]=useState(false),[push,setPush]=useState('street'),[produce,setProduce]=useState(false),[drop,setDrop]=useState(false);
 useEffect(()=>{setOpen(false);setDrop(false);},[a.npcId]);
 const fc=open?IM.pushForecast(game,a.npcId,push,produce):null;
 const status=a.pending?'A single is coming out next week.':a.wait?`Ready for another single in ${plural(a.wait,'week')}.`:'Ready for a new single.';
 const read=a.talentName==='Raw'?'Your A&R called them raw, so every single makes them better.':a.talentName==='Rare'?'Your A&R called them a rare talent.':'Your A&R called them ready now.';
 return <View style={x.folio}>
  <View style={{gap:2}}>
   <Text style={[f.display,x.folioName]}>{a.name}</Text>
   <Text style={[f.italic,x.note]}>{a.genre} · {short(a.fans)} fans{a.grown>0?` · up ${a.grown}% since signing`:''}</Text>
  </View>
  <View style={x.figures}>
   {[['You keep',pct(a.cut)],['Releases',String(a.releases)],['Advance',money(a.advance)],['Earned for you',money(a.earned)]].map(([k,val],i)=><View key={k} style={[x.figure,i%2===1&&x.figureRight]}>
    <Text style={x.figureLabel}>{k.toUpperCase()}</Text><Text style={[f.num,x.figureValue]}>{val}</Text>
   </View>)}
  </View>
  <Text style={[f.italic,x.note]}>Signed {WeekLabel(game,a.signedWeek)} on the {a.splitName.toLowerCase()} split. {read} {status}</Text>
  {open?<View style={{gap:14}}>
   <Text style={[f.display,x.subTitle]}>What goes behind the single?</Text>
   <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{gap:12,paddingRight:4}} style={{marginHorizontal:-2}}>
    {Object.entries(IM.PUSHES).map(([id,p]:any)=>{const on=push===id;return <Pressable key={id} accessibilityRole="radio" accessibilityState={{checked:on}} accessibilityLabel={`${p.name}, ${usd(p.cost)}. ${p.about}`} onPress={()=>{tapHaptic('selection');setPush(id);}} style={[x.tile,on&&{borderColor:GOLD,backgroundColor:'#fffaf0'}]}>
     <View style={x.tileArt}><Image source={(ART as any)[id]} style={{position:'absolute',left:0,top:0,width:'100%',height:'100%'}} resizeMode="cover"/>{on?<View style={x.tileCheck}><Text style={x.tileCheckText}>✓</Text></View>:null}</View>
     <View style={{padding:10,gap:3}}>
      <View style={{flexDirection:'row',justifyContent:'space-between',alignItems:'baseline',gap:6}}><Text style={[f.bold,x.tileTitle]} numberOfLines={1}>{p.name}</Text></View>
      <Text style={[f.num,x.tilePrice]}>{usd(p.cost)}</Text>
      <Text style={[f.serif,x.tileAbout]}>{p.about}</Text>
     </View>
    </Pressable>;})}
   </ScrollView>
   <Pressable accessibilityRole="switch" accessibilityState={{checked:produce}} accessibilityLabel={`Produce it yourself, ${IM.PRODUCE_ENERGY} energy`} onPress={()=>{tapHaptic('selection');setProduce(!produce);}} style={x.produce}>
    <View style={{flex:1,gap:2}}>
     <Text style={[f.bold,{color:BROWN,fontSize:15}]}>Produce it yourself</Text>
     <Text style={[f.serif,x.tileAbout]}>A day in the studio with {a.name}. The record gets better, and the song becomes your producer credit too. {IM.PRODUCE_ENERGY} energy.</Text>
    </View>
    <View style={[x.switch,produce&&{backgroundColor:ink,borderColor:ink}]}><View style={[x.knob,produce&&{transform:[{translateX:18}]}]}/></View>
   </Pressable>
   {fc?.odds?<View style={x.forecast}><Text style={[f.display,x.forecastTitle]}>{fc.odds}</Text><Text style={[f.italic,x.note]}>It comes out next week on {label}. A bigger budget makes a better record and gets more people to hear it.</Text></View>:null}
   {fc?.error?<Text accessibilityRole="alert" style={[f.italic,x.alert]}>{fc.error}</Text>:null}
   <View style={x.buttons}>
    <GameButton compact label="Not now" onPress={()=>setOpen(false)}/>
    <GameButton compact selected disabled={!!fc?.error} label={`Fund it · ${usd(IM.PUSHES[push].cost)}`} onPress={()=>{const r=act(g=>IM.fundSingle(g,a.npcId,push,{produce}));if(r){setToast(r.text);setOpen(false);}}}/>
   </View>
  </View>:drop?<View style={{gap:10}}>
   <Text style={[f.serif,x.body]}>Let {a.name} go? You keep your share of the songs already out, but the advance isn’t coming back.</Text>
   <View style={x.buttons}>
    <GameButton compact label="Keep them" onPress={()=>setDrop(false)}/>
    <GameButton compact selected label="Let them go" onPress={()=>{const r=act(g=>IM.dropArtist(g,a.npcId));if(r)setToast(r.text);}}/>
   </View>
  </View>:<View style={x.buttons}>
   <GameButton compact label="Let go" onPress={()=>setDrop(true)}/>
   <GameButton compact selected disabled={a.pending||a.wait>0} label="Fund a single" onPress={()=>setOpen(true)}/>
  </View>}
 </View>;
}

// ---------- the A&R's files ----------
function Dossier({game,act,setToast,p,ink,full,width,f,i}:Pick<P,'game'|'act'|'setToast'>&{p:any;ink:string;full:boolean;width:number;f:Fonts;i:number}){
 const firstOpen=Object.keys(IM.SPLITS).find(id=>p.odds[id]>0)||'friendly';
 const [split,setSplit]=useState(p.odds.standard>0?'standard':firstOpen);
 const block=IM.signBlock(game,p.id,split),cut=IM.SPLITS[split].cut;
 const stamp=p.talent==='rare'?'#a3242f':p.talent==='raw'?'#6b5a2e':'#2c5a6b';
 return <View style={[x.dossier,{width}]}>
  <View style={{flexDirection:'row',gap:14,alignItems:'flex-start'}}>
   <View style={[x.polaroid,{transform:[{rotate:i%2?'3deg':'-3deg'}]}]}><Avatar name={p.name} celebId={p.celebId} size={78} square/></View>
   <View style={{flex:1,gap:3,paddingTop:2}}>
    <Text style={[f.display,x.dossierName]} numberOfLines={2}>{p.name}</Text>
    <Text style={[f.italic,x.note]}>{p.genre} · {p.age} · {short(p.fans)} fans</Text>
    <View style={[x.stamp,{borderColor:stamp,transform:[{rotate:'-6deg'}]}]}><Text style={[x.stampText,{color:stamp}]}>{IM.TALENT[p.talent].name.toUpperCase()}</Text></View>
   </View>
  </View>
  <Text style={[f.italic,x.quote]}>“{p.note}”</Text>
  <Text style={[f.serif,x.note]}>{p.read}</Text>
  <Ledger f={f} label="Advance they want" value={usd(p.ask)} strong/>
  <View style={{gap:8}}>
   <Text style={x.figureLabel}>YOUR OFFER</Text>
   <View style={x.segments}>
    {Object.entries(IM.SPLITS).map(([id,sp]:any)=>{const on=split===id,dead=p.odds[id]<=0;return <Pressable key={id} disabled={dead} accessibilityRole="radio" accessibilityState={{checked:on,disabled:dead}} accessibilityLabel={`${sp.name}, you keep ${pct(sp.cut)}. ${oddsWord(p.odds[id])}`} onPress={()=>{tapHaptic('selection');setSplit(id);}}
     style={[x.segment,on&&{backgroundColor:ink,borderColor:ink},dead&&{opacity:.4}]}>
     <Text style={[f.num,x.segmentPct,on&&{color:'#fff'}]}>{pct(sp.cut)}</Text>
     <Text style={[x.segmentOdds,on&&{color:'#ffffffd9'}]} numberOfLines={2}>{oddsWord(p.odds[id])}</Text>
    </Pressable>;})}
   </View>
   <View style={x.splitBar} accessible accessibilityLabel={`You keep ${pct(cut)}, the artist keeps ${pct(1-cut)}`}>
    <View style={{flex:cut,backgroundColor:ink}}/><View style={{flex:1-cut,backgroundColor:PARCHMENT}}/>
   </View>
   <View style={{flexDirection:'row',justifyContent:'space-between'}}><Text style={[f.italic,x.note]}>You keep {pct(cut)}</Text><Text style={[f.italic,x.note]}>{p.name.split(' ')[0]} keeps {pct(1-cut)}</Text></View>
   <Text style={[f.serif,x.note]}>{IM.SPLITS[split].about}</Text>
  </View>
  {block&&!full?<Text style={[f.italic,x.block]}>{block}</Text>:null}
  <GameButton compact selected disabled={!!block} label={`Offer the deal · ${usd(p.ask)}`} onPress={()=>{const r=act(g=>IM.signArtist(g,p.id,split));if(r)setToast(r.text);}}/>
 </View>;
}

// ---------- your label ----------
function Label({game,act,setToast,v,f}:Pick<P,'game'|'act'|'setToast'>&{v:any;f:Fonts}){
 const {width}=useWindowDimensions();
 const ink=v.ink,full=v.artists.length>=IM.ROSTER_MAX;
 const [sel,setSel]=useState<number|null>(v.artists[0]?.npcId??null);
 const chosen=v.artists.find((a:any)=>a.npcId===sel)||v.artists[0]||null;
 const sheet=Math.min(340,Math.max(260,width-72));
 return <View style={{gap:26}}>
  <LinearGradient colors={[ink,'#1d0f16']} start={{x:0,y:0}} end={{x:1,y:1}} style={x.labelHero}>
   <View style={x.heroRecord} pointerEvents="none"><Record ink={INK_ID(ink)} size={230} f={f}/></View>
   <View style={{gap:4,maxWidth:'72%'}}>
    <Kicker color="#f0d692">{`Distributed by ${IM.DISTRIBUTOR}`}</Kicker>
    <Text style={[f.display,x.labelName]} numberOfLines={2} adjustsFontSizeToFit>{v.name}</Text>
    <Text style={[f.italic,{color:'#ffffffcc',fontSize:14}]}>Est. {WeekLabel(game,v.foundedWeek)}</Text>
   </View>
   <View style={x.heroStats}>
    {[[`${v.artists.length}/${IM.ROSTER_MAX}`,'Artists'],[String(v.charted),'Charted'],[v.best?`№ ${v.best}`:'—','Best peak'],[`$${short(v.earned)}`,'Earned']].map(([val,k],i)=><View key={k} style={[x.heroStat,i>0&&x.heroStatRule]}>
     <Text style={[f.num,x.heroStatValue]} numberOfLines={1} adjustsFontSizeToFit>{val}</Text><Text style={x.heroStatLabel}>{k.toUpperCase()}</Text>
    </View>)}
   </View>
  </LinearGradient>

  <View style={x.ledger}>
   <Ledger f={f} label="Put into the label" value={money(v.spent)}/>
   <Ledger f={f} label="Earned from releases" value={money(v.earned)}/>
   <Ledger f={f} label="Roster each week" value={v.artists.length?usd(v.upkeep):'Nothing yet'}/>
   <Text style={[f.italic,x.fineLeft]}>Counting the founding costs, advances and every single you’ve funded.</Text>
  </View>

  <View style={{gap:14}}>
   <Title f={f} n={1} right={<Text style={[f.italic,x.note]}>{v.artists.length} of {IM.ROSTER_MAX} signed</Text>}>The roster</Title>
   <View style={x.wall}>
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{gap:14,paddingHorizontal:14,paddingTop:16,paddingBottom:12}}>
     {Array.from({length:IM.ROSTER_MAX},(_,i)=>{const a=v.artists[i];return <Portrait key={a?.npcId??`empty${i}`} a={a} on={!!a&&chosen?.npcId===a.npcId} onPress={()=>a&&setSel(a.npcId)} f={f}/>;})}
    </ScrollView>
   </View>
   {chosen?<Folio game={game} act={act} setToast={setToast} a={chosen} ink={ink} label={v.name} f={f}/>
    :<Text style={[f.italic,x.note,{textAlign:'center'}]}>The frames are empty. Sign someone from the auditions below, fund a single, and their chart runs count for {v.name}.</Text>}
  </View>

  <View style={{gap:14}}>
   <Title f={f} n={2}>The auditions</Title>
   <View style={x.banner}>
    <Image source={ART.auditions} style={{position:'absolute',left:0,top:0,width:'100%',height:'100%'}} resizeMode="cover" accessible={false}/>
    <LinearGradient colors={['#00000000','#140a07d9']} style={x.bannerShade}>
     <Text style={[f.italic,{color:'#fff4dd',fontSize:15}]}>{v.prospects.length?`${plural(v.prospects.length,'unsigned artist')} your A&R wants you to hear.`:'Your A&R has nobody new right now.'}</Text>
     <Text style={[x.kicker,{color:'#f0d692'}]}>{v.nextScout?`NEW NAMES IN ${plural(v.nextScout,'WEEK')}`:'NEW NAMES NEXT WEEK'}</Text>
    </LinearGradient>
   </View>
   {full?<Text style={[f.italic,x.block]}>Your roster is full. Let someone go to sign anyone new.</Text>:null}
   {v.prospects.length?<ScrollView horizontal showsHorizontalScrollIndicator={false} snapToInterval={sheet+14} decelerationRate="fast" contentContainerStyle={{gap:14,paddingRight:14,paddingVertical:4}}>
    {v.prospects.map((p:any,i:number)=><Dossier key={`${p.id}`} game={game} act={act} setToast={setToast} p={p} ink={ink} full={full} width={sheet} f={f} i={i}/>)}
   </ScrollView>:null}
   <View style={x.scout}>
    <Text style={[f.serif,x.body]}>Send your A&R to this week’s showcases for a fresh list.</Text>
    <Text style={[f.italic,x.note]}>It costs {usd(IM.SCOUT.cost)} and {IM.SCOUT.energy} energy. Unsigned C-list artists start listening once one of your releases charts or you reach B-list yourself.</Text>
    <GameButton compact disabled={v.scoutedThisWeek} label={v.scoutedThisWeek?'Your A&R brought this list in this week':`Send your A&R · ${usd(IM.SCOUT.cost)}`} onPress={()=>{const r=act(g=>IM.scoutAgain(g));if(r)setToast(r.text);}}/>
   </View>
  </View>

  {v.releases.length?<View style={{gap:14}}>
   <Title f={f} n={3} right={<Text style={[f.italic,x.note]}>{plural(v.releases.length,'record')}</Text>}>The catalogue</Title>
   <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{paddingTop:8}}>
    {v.releases.map((r:any)=>{const how=r.funded?({street:'street team',radio:'radio and video',full:'full campaign'} as any)[r.funded]:'';const where=r.position?`No. ${r.position} on the ${r.chart}`:r.peak?`Peaked at No. ${r.peak}`:r.live?'Out now':'Its run is over';
     return <View key={r.packageId} style={x.slot} accessible accessibilityLabel={`${r.song} by ${r.artist}. ${where}. Earned ${usd(r.earned)}`}>
      <View style={x.sleeveArt}>
       <MusicCover item={{id:r.packageId,name:r.song,kind:r.type==='Album'?'album':'track'}} size={100}/>
       {r.position||r.peak?<View style={[x.tag,{backgroundColor:r.position?ink:'#5b4a3a'}]}><Text style={x.tagText}>№ {r.position||r.peak}</Text></View>:null}
      </View>
      <LinearGradient colors={['#9a6a42','#5a3420','#2e180c']} style={x.shelf}/>
      <View style={{alignSelf:'stretch',paddingHorizontal:9,gap:1,paddingTop:8}}>
       <Text style={[f.bold,{color:BROWN,fontSize:13}]} numberOfLines={1}>{r.song}</Text>
       <Text style={[f.italic,x.small]} numberOfLines={1}>{r.artist}{how?` · ${how}`:''}</Text>
       <Text style={[f.italic,x.small,r.position&&{color:ink}]} numberOfLines={1}>{where}</Text>
       <Text style={[f.bold,{color:'#2f6b3a',fontSize:13}]}>{usd(r.earned)}</Text>
      </View>
     </View>;})}
   </ScrollView>
  </View>:null}

  {v.past.length?<View style={{gap:8}}>
   <Flourish color={RULE}/>
   <Kicker color={MUTED} style={{textAlign:'center'}}>Formerly with the label</Kicker>
   {v.past.slice(0,8).map((a:any,i:number)=><Text key={i} style={[f.italic,x.note,{textAlign:'center'}]}>{a.name} · {WeekLabel(game,a.signedWeek)} to {WeekLabel(game,a.leftWeek)} · earned you {usd(a.earned)}{a.best?` · best peak No. ${a.best}`:''}</Text>)}
  </View>:null}
 </View>;
}

export function ImprintScreen(props:P&{onPremium?:()=>void}){
 const {game,act,setToast,onPremium}=props,v=IM.imprintView(game),f=useAtelierFonts(),locked=useImprintLocked(game);
 return <ScrollView style={{backgroundColor:PAPER}} contentContainerStyle={{padding:16,paddingBottom:40}}>
  {v.isFounded?<Label game={game} act={act} setToast={setToast} v={v} f={f}/>:<Found game={game} act={act} setToast={setToast} v={v} f={f} locked={locked} onPremium={onPremium}/>}
 </ScrollView>;
}

/** The small card on the Record Label page that opens the label screen. */
export function ImprintCard({game,onOpen}:{game:any;onOpen:()=>void}){
 const v=IM.imprintView(game),ink=v.isFounded?v.ink:'#e2558f',locked=useImprintLocked(game);
 const detail=locked?`Run a label of your own, distributed by ${IM.DISTRIBUTOR}. Part of Premium: tap to see what you’d get.`:v.isFounded?`${plural(v.artists.length,'artist')} signed · ${v.charted?`${v.charted} chart ${v.charted===1?'entry':'entries'}`:'no chart entries yet'} · ${usd(v.earned)} earned`
  :v.foundBlock?`Run a label of your own, distributed by ${IM.DISTRIBUTOR}. ${v.foundBlock}`:`Run a label of your own, distributed by ${IM.DISTRIBUTOR}. You can found it now for ${usd(IM.FOUND.cost)}.`;
 return <Pressable accessibilityRole="button" accessibilityLabel={v.isFounded?`Open ${v.name}`:`Start your own label${locked?', Premium':''}`} onPress={onOpen} style={({pressed})=>[x.mini,{borderColor:ink+'cc'},pressed&&{opacity:.85}]}>
  <Image source={RECORDS[INK_ID(ink)]||RECORDS.rose} style={{width:46,height:46}} accessible={false}/>
  <View style={{flex:1,gap:2}}>
   <View style={{flexDirection:'row',alignItems:'center',gap:8,flexWrap:'wrap'}}>
    <Text style={x.miniTitle}>{v.isFounded?v.name:'Start your own label'}</Text>
    {locked?<View style={[x.premiumPill,{marginTop:0}]}><Image source={CROWN} accessible={false} style={{width:10,height:10}}/><Text style={x.premiumPillText}>PREMIUM</Text></View>:null}
   </View>
   <Text style={x.miniDetail}>{detail}</Text>
  </View>
  <Text style={[x.miniArrow,{color:ink}]}>›</Text>
 </Pressable>;
}

const x=StyleSheet.create({
 premiumPill:{flexDirection:'row',alignItems:'center',alignSelf:'flex-start',gap:4,paddingHorizontal:8,paddingVertical:3,borderRadius:10,backgroundColor:'#5b3270',borderWidth:1,borderColor:'#e8c374'},
 premiumPillText:{color:'#e8c374',fontSize:10,fontWeight:'900',letterSpacing:1.2},
 premiumCta:{borderRadius:18,overflow:'hidden',borderWidth:1.5,borderColor:'#e8c374'},
 premiumCtaFill:{flexDirection:'row',justifyContent:'center',alignItems:'center',gap:8,paddingVertical:15},
 premiumCtaText:{fontSize:17,fontWeight:'900',color:'#fff'},
 kicker:{fontSize:10.5,fontWeight:'800',letterSpacing:2.2},
 flourish:{flexDirection:'row',alignItems:'center',gap:10,alignSelf:'center',width:'60%'},
 flourishLine:{flex:1,height:StyleSheet.hairlineWidth*2,opacity:.7},
 diamond:{width:8,height:8,borderWidth:1.2,transform:[{rotate:'45deg'}]},
 titleRow:{flexDirection:'row',alignItems:'baseline',gap:8,borderBottomWidth:1,borderBottomColor:RULE,paddingBottom:8},
 numeral:{fontSize:22,color:GOLD},
 title:{fontSize:28,color:BROWN,flexShrink:1},
 subTitle:{fontSize:22,color:BROWN},
 note:{fontSize:13.5,lineHeight:19,color:MUTED},
 small:{fontSize:12,lineHeight:16,color:MUTED},
 body:{fontSize:15,lineHeight:21,color:BROWN},
 block:{fontSize:14,lineHeight:20,color:'#8a3b2c',textAlign:'center'},
 alert:{fontSize:14,lineHeight:20,color:'#8a3b2c'},
 // founding
 heroFrame:{borderRadius:22,overflow:'hidden',backgroundColor:'#140a07',aspectRatio:.86,borderWidth:1,borderColor:'#c9a55a'},
 heroArt:{position:'absolute',left:0,right:0,top:0,height:'78%',width:'100%'},
 heroShade:{position:'absolute',left:0,right:0,bottom:0,top:'36%',justifyContent:'flex-end',padding:20,gap:6},
 heroTitle:{fontSize:40,lineHeight:44,color:'#fff8e8'},
 heroSub:{fontSize:15,lineHeight:21,color:'#f3e4c8'},
 certificate:{borderWidth:1.5,borderColor:GOLD,padding:5,borderRadius:4,backgroundColor:'#fffaf0'},
 certificateInner:{borderWidth:StyleSheet.hairlineWidth*2,borderColor:GOLD,padding:18,gap:16,borderRadius:2},
 termsRow:{flexDirection:'row',alignItems:'stretch'},
 termBig:{flex:1,alignItems:'center',gap:4,paddingHorizontal:6},
 vRule:{width:1,backgroundColor:RULE},
 bigNum:{fontSize:34,color:BROWN},
 bigLabel:{fontSize:12.5,lineHeight:17,color:MUTED,textAlign:'center'},
 fine:{fontSize:13.5,lineHeight:19,color:MUTED,textAlign:'center'},
 fineLeft:{fontSize:12.5,lineHeight:17,color:MUTED,marginTop:4},
 input:{fontSize:26,color:BROWN,textAlign:'center',paddingVertical:8,borderBottomWidth:1.5,borderBottomColor:GOLD},
 suggestLead:{fontSize:13,color:MUTED,textAlign:'center'},
 suggestions:{flexDirection:'row',flexWrap:'wrap',justifyContent:'center',columnGap:16,rowGap:4},
 suggestion:{fontSize:16,lineHeight:24,color:'#7a5a40'},
 seals:{flexDirection:'row',justifyContent:'center',gap:16},
 seal:{width:44,height:44,borderRadius:22,alignItems:'center',justifyContent:'center',shadowColor:'#3a1a10',shadowOpacity:.35,shadowRadius:3,shadowOffset:{width:0,height:2},elevation:3},
 sealOn:{borderWidth:3,borderColor:GOLD,transform:[{scale:1.08}]},
 sealRing:{position:'absolute',width:30,height:30,borderRadius:15,borderWidth:1.5,borderColor:'#ffffff55'},
 sealDot:{width:8,height:8,borderRadius:4,backgroundColor:'#fff8e8'},
 // label
 labelHero:{borderRadius:22,padding:20,paddingBottom:16,gap:18,overflow:'hidden',minHeight:230},
 heroRecord:{position:'absolute',right:-78,top:-22,opacity:.95},
 labelName:{fontSize:36,lineHeight:40,color:'#fff8e8'},
 heroStats:{flexDirection:'row',marginTop:'auto',borderTopWidth:StyleSheet.hairlineWidth*2,borderTopColor:'#f0d69266',paddingTop:12},
 heroStat:{flex:1,alignItems:'center',gap:2,paddingHorizontal:4},
 heroStatRule:{borderLeftWidth:StyleSheet.hairlineWidth*2,borderLeftColor:'#f0d69266'},
 heroStatValue:{fontSize:19,color:'#fff8e8'},
 heroStatLabel:{fontSize:9.5,fontWeight:'800',letterSpacing:1.4,color:'#f0d692cc'},
 ledger:{gap:8,paddingHorizontal:4},
 ledgerRow:{flexDirection:'row',alignItems:'flex-end',gap:6},
 ledgerLabel:{fontSize:15,color:BROWN},
 leader:{flex:1,borderBottomWidth:1.5,borderStyle:'dotted',borderBottomColor:'#c8b08a',marginBottom:5},
 ledgerValue:{fontSize:15,color:BROWN},
 wall:{borderRadius:18,backgroundColor:'#4a1c26',borderWidth:1,borderColor:'#2a0e15',overflow:'hidden'},
 plaque:{paddingHorizontal:10,paddingVertical:3,borderRadius:3,backgroundColor:'#d6b46a',borderWidth:1,borderColor:'#8d6026',maxWidth:FRAME_W},
 plaqueText:{fontSize:11,color:'#3a2410'},
 ribbon:{position:'absolute',right:2,top:FRAME_H*.18,backgroundColor:'#a3242f',paddingHorizontal:6,paddingVertical:2,borderRadius:2,borderWidth:1,borderColor:'#f0d692'},
 ribbonText:{fontSize:10,fontWeight:'900',color:'#fff4dd'},
 folio:{gap:12,padding:16,borderRadius:6,backgroundColor:'#fffaf0',borderWidth:1,borderColor:RULE},
 folioName:{fontSize:30,lineHeight:34,color:BROWN},
 figures:{flexDirection:'row',flexWrap:'wrap',borderTopWidth:1,borderTopColor:RULE},
 figure:{width:'50%',paddingVertical:10,paddingRight:8,borderBottomWidth:1,borderBottomColor:RULE,gap:2},
 figureRight:{paddingLeft:12,borderLeftWidth:1,borderLeftColor:RULE},
 figureLabel:{fontSize:10,fontWeight:'800',letterSpacing:1.5,color:MUTED},
 figureValue:{fontSize:21,color:BROWN},
 buttons:{flexDirection:'row',gap:10,flexWrap:'wrap'},
 tile:{width:220,borderRadius:10,borderWidth:1.5,borderColor:RULE,backgroundColor:'#fbf5ea',overflow:'hidden'},
 tileArt:{width:'100%',aspectRatio:1.5,backgroundColor:'#2a1a14'},
 tileCheck:{position:'absolute',right:8,top:8,width:26,height:26,borderRadius:13,backgroundColor:GOLD,alignItems:'center',justifyContent:'center',borderWidth:2,borderColor:'#fff4dd'},
 tileCheckText:{color:'#fff',fontWeight:'900',fontSize:14},
 tileTitle:{fontSize:14,color:BROWN,flexShrink:1},
 tilePrice:{fontSize:19,color:BROWN},
 tileAbout:{fontSize:12.5,lineHeight:17,color:MUTED},
 produce:{flexDirection:'row',alignItems:'center',gap:12,paddingVertical:12,borderTopWidth:1,borderBottomWidth:1,borderColor:RULE},
 switch:{width:46,height:28,borderRadius:14,borderWidth:1.5,borderColor:'#c8b08a',backgroundColor:PARCHMENT,padding:2},
 knob:{width:21,height:21,borderRadius:11,backgroundColor:'#fff',shadowColor:'#000',shadowOpacity:.2,shadowRadius:2,shadowOffset:{width:0,height:1},elevation:2},
 forecast:{paddingLeft:12,borderLeftWidth:3,borderLeftColor:GOLD,gap:4},
 forecastTitle:{fontSize:20,color:'#2f6b3a'},
 // A&R files
 banner:{height:150,borderRadius:16,overflow:'hidden',backgroundColor:'#2a150b'},
 bannerShade:{position:'absolute',left:0,right:0,top:0,bottom:0,justifyContent:'flex-end',padding:14,gap:4},
 dossier:{padding:16,gap:12,borderRadius:4,backgroundColor:'#fffaf0',borderWidth:1,borderColor:RULE,shadowColor:'#3a2418',shadowOpacity:.12,shadowRadius:8,shadowOffset:{width:0,height:4},elevation:2},
 polaroid:{padding:6,paddingBottom:16,backgroundColor:'#fff',shadowColor:'#3a2418',shadowOpacity:.25,shadowRadius:4,shadowOffset:{width:0,height:2},elevation:3},
 dossierName:{fontSize:26,lineHeight:30,color:BROWN},
 stamp:{alignSelf:'flex-start',borderWidth:2,paddingHorizontal:7,paddingVertical:2,borderRadius:3,marginTop:4},
 stampText:{fontSize:11,fontWeight:'900',letterSpacing:1.8},
 quote:{fontSize:16,lineHeight:23,color:BROWN},
 segments:{flexDirection:'row',gap:8},
 segment:{flex:1,alignItems:'center',paddingVertical:8,paddingHorizontal:4,borderRadius:8,borderWidth:1.5,borderColor:RULE,backgroundColor:'#fbf5ea',gap:2},
 segmentPct:{fontSize:19,color:BROWN},
 segmentOdds:{fontSize:10.5,lineHeight:13,fontWeight:'700',color:MUTED,textAlign:'center'},
 splitBar:{flexDirection:'row',height:8,borderRadius:4,overflow:'hidden',borderWidth:1,borderColor:RULE},
 scout:{gap:8,paddingTop:4},
 // catalogue
 slot:{width:124,alignItems:'center'},
 sleeveArt:{shadowColor:'#1a0c06',shadowOpacity:.4,shadowRadius:5,shadowOffset:{width:2,height:3},elevation:4},
 tag:{position:'absolute',top:-6,right:-6,paddingHorizontal:6,paddingVertical:2,borderRadius:3,borderWidth:1,borderColor:'#f0d692'},
 tagText:{fontSize:11,fontWeight:'900',color:'#fff'},
 shelf:{alignSelf:'stretch',height:12,marginTop:-1},
 // record label page card
 mini:{flexDirection:'row',alignItems:'center',gap:12,padding:12,borderRadius:18,backgroundColor:'#fff',borderWidth:1.5},
 miniTitle:{fontSize:16,fontWeight:'900',color:'#3b1f48'},
 miniDetail:{fontSize:12,lineHeight:16,color:'#6d5379'},
 miniArrow:{fontSize:28,fontWeight:'900'},
});
