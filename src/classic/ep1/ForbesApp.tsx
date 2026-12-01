import {useRef} from 'react';
import {Pressable,ScrollView,StyleSheet,View} from 'react-native';
import {useFonts} from 'expo-font';
import Text from '../../CampaignText';
import {Avatar,Ionicons,playerAvatar} from './kit';
import {tapHaptic} from '../../haptics';
import * as Forbes from '../../../strategy/classic-forbes.js';
import type {P} from '../ui';

// Essential Popstar 2.5's Forbes list (PoppyAwards.Forbes), drawn the way forbes.com draws its rich lists:
// black wordmark, serif headlines, a ranked table, and a profile page for everyone on it, you included.
const F:any=Forbes;
const INK='#181716',GREY='#6b6b6b',RULE='#e3e3e3',YOU='#fff5d1',YOU_EDGE='#d4a017';
const MONTHS=['January','February','March','April','May','June','July','August','September','October','November','December'];

function useForbesType(){
 const [ready]=useFonts({
  ForbesDisplay:require('../../../assets/fonts/forbes/PlayfairDisplay-Black.ttf'),
  ForbesDisplayBold:require('../../../assets/fonts/forbes/PlayfairDisplay-Bold.ttf'),
  ForbesSerif:require('../../../assets/fonts/forbes/SourceSerif4-Regular.ttf'),
  ForbesSerifBold:require('../../../assets/fonts/forbes/SourceSerif4-Bold.ttf'),
 });
 const f=(name:string,weight:'400'|'700'|'900')=>ready?{fontFamily:name}:{fontFamily:'Georgia',fontWeight:weight};
 return {mark:f('ForbesDisplay','900'),head:f('ForbesDisplayBold','700'),body:f('ForbesSerif','400'),bold:f('ForbesSerifBold','700')};
}
type Type=ReturnType<typeof useForbesType>;
const dateOf=(game:any)=>new Date(game.date||Date.now());
const longDate=(d:Date)=>`${MONTHS[d.getUTCMonth()]} ${d.getUTCDate()}, ${d.getUTCFullYear()}`;
const initials=(name:string)=>name.replace(/[^\p{L}\p{N} ]/gu,'').split(' ').filter(Boolean).slice(0,2).map(w=>w[0].toUpperCase()).join('');
const TONES=['#2f3e46','#5c4b3b','#3d405b','#6d597a','#355c4d','#7a4e3b','#4a4e69','#594f4f','#3c4f63','#6b4f2a'];
const toneOf=(name:string)=>{let h=0;for(let i=0;i<name.length;i++)h=(h*31+name.charCodeAt(i))|0;return TONES[Math.abs(h)%TONES.length];};

// Everyone on the list is a Popstar 2 celebrity with a game avatar; you get your photo or your own character.
// Until yours is ready, a muted duotone tile with serif initials keeps the page sober.
function Face({c,game,size,t}:{c:any;game:any;size:number;t:Type}){
 const ring=c.you?{borderWidth:2,borderColor:YOU_EDGE}:{borderWidth:StyleSheet.hairlineWidth,borderColor:RULE};
 const initialsTile=<View accessible accessibilityLabel={c.name} style={{width:size,height:size,borderRadius:size/2,alignItems:'center',justifyContent:'center',backgroundColor:c.you?INK:toneOf(c.name),borderWidth:c.you?2:0,borderColor:YOU_EDGE}}>
  <Text translate={false} style={[t.head,{color:'#fff',fontSize:size*.38,letterSpacing:.5}]}>{initials(c.name)}</Text>
 </View>;
 return <Avatar name={c.name} uri={c.you?playerAvatar(game):null} size={size} style={[ring,{backgroundColor:'#efece6'}]} fallback={initialsTile}/>;
}

function Masthead({back,t,label}:{back:()=>void;t:Type;label?:string}){
 return <View style={fb.nav}>
  <Pressable accessibilityRole="button" accessibilityLabel="Back" hitSlop={10} onPress={()=>{tapHaptic();back();}} style={fb.navSide}><Ionicons name="chevron-back" size={26} color={INK}/></Pressable>
  <Text translate={false} style={[t.mark,fb.wordmark]}>Forbes</Text>
  <View style={[fb.navSide,{alignItems:'flex-end'}]}>{label?<Text style={fb.navLabel}>{label}</Text>:null}</View>
 </View>;
}

function Row({c,game,t,onPress}:{c:any;game:any;t:Type;onPress:()=>void}){
 return <Pressable accessibilityRole="button" accessibilityLabel={`Number ${c.rank}, ${c.name}, ${F.worthText(c.worth)}`} onPress={()=>{tapHaptic();onPress();}}
  style={({pressed})=>[fb.row,c.you&&fb.rowYou,pressed&&{backgroundColor:c.you?'#fbeab0':'#f6f6f4'}]}>
  <Text style={[t.head,fb.rank,c.rank>99&&{fontSize:15}]}>{c.rank}</Text>
  <Face c={c} game={game} size={42} t={t}/>
  <View style={fb.who}>
   <View style={{flexDirection:'row',alignItems:'center',gap:6}}>
    <Text numberOfLines={1} translate={false} style={[t.bold,fb.name,{flexShrink:1}]}>{c.name}</Text>
    {c.you?<View style={fb.youTag}><Text style={fb.youTagText}>YOU</Text></View>:null}
   </View>
   <Text numberOfLines={1} style={fb.source}>{(c.source||'Entertainment').toUpperCase()}</Text>
  </View>
  <Text style={[t.bold,fb.worth]}>{F.worthText(c.worth)}</Text>
 </Pressable>;
}

export function ForbesApp({game,back,go}:P){
 const t=useForbesType(),list=F.forbesList(game),w=list.worth,scroll=useRef<any>(null),youY=useRef(0),listY=useRef(0);
 const d=dateOf(game),me=[...list.rows,...list.near].find((c:any)=>c.you);
 const open=(c:any)=>go({name:'forbesProfile',id:c.you?'you':c.name});
 const above=list.above;
 return <View style={{flex:1,backgroundColor:'#fff'}}>
  <Masthead back={back} t={t} label={`${d.getUTCFullYear()} LISTS`}/>
  <ScrollView ref={scroll} contentContainerStyle={{paddingBottom:36}}>
   <View style={fb.hero}>
    <Text style={fb.eyebrow}>FORBES LISTS · CELEBRITIES</Text>
    <Text style={[t.head,fb.title]}>The World’s Richest Celebrities {d.getUTCFullYear()}</Text>
    <Text style={[t.body,fb.dek]}>Pop stars, moguls and screen icons, ranked by net worth. Who has turned fame into the biggest fortune?</Text>
    <View style={fb.byline}><Text style={fb.bylineText}>By <Text style={{fontWeight:'800',color:INK}}>Forbes Wealth Team</Text></Text><Text style={fb.bylineText}>Updated {longDate(d)}</Text></View>
   </View>

   <Pressable accessibilityRole="button" accessibilityLabel="Your profile" onPress={()=>go({name:'forbesProfile',id:'you'})} style={({pressed})=>[fb.callout,pressed&&{opacity:.85}]}>
    <View style={{flexDirection:'row',alignItems:'center',gap:12}}>
     <Face c={me||{name:game.player?.name||'You',you:true}} game={game} size={52} t={t}/>
     <View style={{flex:1}}>
      <Text style={fb.calloutLabel}>{list.ranked?'YOUR RANK':'NOT RANKED YET'}</Text>
      <Text style={[t.mark,fb.calloutRank]}>{list.ranked?`#${list.rank}`:'—'}</Text>
     </View>
     <View style={{alignItems:'flex-end'}}>
      <Text style={fb.calloutLabel}>NET WORTH</Text>
      <Text style={[t.mark,fb.calloutWorth]}>{F.worthText(w.total)}</Text>
     </View>
    </View>
    <Text style={[t.body,fb.calloutText]}>{list.summary}</Text>
    <View style={fb.calloutLinks}>
     <Text style={fb.link}>View your profile ›</Text>
     {list.ranked&&!list.onList?<Pressable accessibilityRole="button" hitSlop={8} onPress={()=>scroll.current?.scrollTo({y:listY.current+youY.current-80,animated:true})}><Text style={fb.link}>Jump to my rank ↓</Text></Pressable>
      :above?<Text style={fb.calloutMuted}>Next up: {above.name}</Text>:null}
    </View>
   </Pressable>

   <View onLayout={e=>{listY.current=e.nativeEvent.layout.y;}}>
    <View style={fb.thead}>
     <Text style={[fb.th,{width:40,textAlign:'center'}]}>RANK</Text>
     <Text style={[fb.th,{flex:1,marginLeft:54}]}>NAME</Text>
     <Text style={fb.th}>NET WORTH</Text>
    </View>
    {list.rows.map((c:any)=><View key={`${c.rank}-${c.name}`} onLayout={c.you?e=>{youY.current=e.nativeEvent.layout.y;}:undefined}><Row c={c} game={game} t={t} onPress={()=>open(c)}/></View>)}
    {list.near.length?<>
     <View style={fb.cut}><View style={fb.cutLine}/><Text style={fb.cutText}>{list.ranked?`THE TOP ${F.LIST_SIZE} STOPS HERE · CHASING THE LIST`:'BOTTOM OF THE LIST'}</Text><View style={fb.cutLine}/></View>
     <View onLayout={e=>{youY.current=e.nativeEvent.layout.y;}}>{list.near.map((c:any)=><Row key={`n${c.rank}-${c.name}`} c={c} game={game} t={t} onPress={()=>open(c)}/>)}</View>
    </>:null}
   </View>

   <View style={fb.method}>
    <Text style={fb.methodHead}>METHODOLOGY</Text>
    <Text style={[t.body,fb.methodText]}>Net worths are estimates as of {longDate(d)}. Yours counts your cash, your homes, your cars, jets and boats, everything else you own at what you paid, your stakes in companies at what they're worth today, and the value of your brand.</Text>
   </View>
  </ScrollView>
 </View>;
}

function Stat({label,value,t}:{label:string;value:string;t:Type}){
 return <View style={fb.stat}><Text style={fb.statLabel}>{label}</Text><Text translate={false} style={[t.bold,fb.statValue]}>{value}</Text></View>;
}

export function ForbesProfile({game,back,go,id}:P&{id:string}){
 const t=useForbesType(),pr=F.forbesProfile(game,id),d=dateOf(game);
 if(!pr)return <View style={{flex:1,backgroundColor:'#fff'}}><Masthead back={back} t={t}/><Text style={[t.body,{padding:20,color:INK}]}>This profile is no longer available.</Text></View>;
 const c=pr.person,me=game.player||{};
 const stats:[string,string][]=c.you
  ?[['Source of wealth','Music'],['Industry','Music'],['Age',me.age?String(me.age):'—'],['Citizenship',me.country||'—'],['Rank',pr.ranked?`#${c.rank}`:'—'],['Richer than',pr.ranked?`${pr.richerThan}% of the list`:'—']]
  :[['Source of wealth',c.source||'Entertainment'],['Industry',c.industry],['Rank',`#${c.rank}`],['Richer than',`${pr.richerThan}% of the list`]];
 const parts:[string,number][]=pr.worth?([['Cash',pr.worth.cash],['Homes',pr.worth.property],['Cars, jets & boats',pr.worth.vehicles],['Everything else',pr.worth.other],['Stakes in companies',pr.worth.stakes||0],['Your brand',pr.worth.brand]] as [string,number][]).filter(([,v])=>v>0):[];
 const partTotal=parts.reduce((s,[,v])=>s+v,0)||1;
 const vs=pr.vsYou;
 return <View style={{flex:1,backgroundColor:'#fff'}}>
  <Masthead back={back} t={t} label="PROFILE"/>
  <ScrollView contentContainerStyle={{paddingBottom:36}}>
   <View style={fb.profileTop}>
    <Face c={c} game={game} size={104} t={t}/>
    <Text style={[fb.eyebrow,{marginTop:16}]}>{c.you?'PROFILE · YOU':'PROFILE'}</Text>
    <Text translate={false} style={[t.head,fb.profileName]}>{c.name}</Text>
    <View style={[fb.rankBadge,c.you&&!pr.onList&&{backgroundColor:'#fff',borderWidth:1,borderColor:INK}]}>
     <Text style={[fb.rankBadgeText,c.you&&!pr.onList&&{color:INK}]}>{pr.onList?`#${c.rank} RICHEST CELEBRITY`:pr.ranked?`OUTSIDE THE TOP ${F.LIST_SIZE}`:'NOT ON THE LIST YET'}</Text>
    </View>
   </View>
   <View style={fb.worthBox}>
    <Text style={fb.statLabel}>REAL TIME NET WORTH</Text>
    <Text style={[t.mark,fb.worthBig]}>{F.worthText(c.worth)}</Text>
    <Text style={fb.asOf}>as of {longDate(d)}</Text>
   </View>
   <View style={fb.grid}>{stats.map(([k,v])=><Stat key={k} label={k.toUpperCase()} value={v} t={t}/>)}</View>

   {parts.length?<View style={fb.section}>
    <Text style={[t.head,fb.sectionTitle]}>What it’s made of</Text>
    {parts.map(([k,v])=><View key={k} style={{marginBottom:12}}>
     <View style={{flexDirection:'row',justifyContent:'space-between'}}><Text style={[t.body,fb.partName]}>{k}</Text><Text style={[t.bold,fb.partName]}>{F.worthText(v)}</Text></View>
     <View style={fb.bar}><View style={[fb.barFill,{width:`${Math.max(2,Math.round(100*v/partTotal))}%`}]}/></View>
    </View>)}
   </View>:null}

   <View style={fb.section}>
    <Text style={[t.head,fb.sectionTitle]}>About {c.you?'you':c.name.split(' ')[0]}</Text>
    <Text style={[t.body,fb.about]}>{pr.about}</Text>
    {vs!=null?<Text style={[t.body,fb.about,{marginTop:10}]}>{vs>0?`That’s ${F.worthText(vs)} more than you`+(game.player?.money>0||vs<c.worth?`, roughly ${Math.max(1,Math.round(c.worth/Math.max(1,c.worth-vs)))}× your net worth.`:'.'):vs<0?`You’re ${F.worthText(-vs)} richer.`:'You’re worth exactly the same.'}</Text>:null}
    {pr.above?<Text style={[t.body,fb.about,{marginTop:10}]}>{`${F.worthText(Math.max(0,pr.above.worth-c.worth)+1)} more would pass ${pr.above.you?'you':pr.above.name} at #${pr.above.rank}.`}</Text>:null}
   </View>

   <View style={fb.section}>
    <Text style={[t.head,fb.sectionTitle]}>Ranked nearby</Text>
    <View style={{borderTopWidth:2,borderColor:INK,marginHorizontal:-16}}>
     {pr.nearby.map((n:any)=><Row key={`${n.rank}-${n.name}`} c={n} game={game} t={t} onPress={()=>go({name:'forbesProfile',id:n.you?'you':n.name})}/>)}
    </View>
   </View>
  </ScrollView>
 </View>;
}

const fb=StyleSheet.create({
 nav:{height:52,flexDirection:'row',alignItems:'center',paddingHorizontal:8,borderBottomWidth:1,borderColor:INK,backgroundColor:'#fff'},
 navSide:{width:84,justifyContent:'center'},
 wordmark:{flex:1,textAlign:'center',fontSize:32,letterSpacing:-1,color:INK,lineHeight:38},
 navLabel:{fontSize:10,fontWeight:'800',letterSpacing:1.6,color:INK,paddingRight:8},
 hero:{paddingHorizontal:16,paddingTop:22,paddingBottom:18},
 eyebrow:{fontSize:11,fontWeight:'800',letterSpacing:1.8,color:'#1c5fc4'},
 title:{fontVariant:['lining-nums'],fontSize:32,lineHeight:38,color:INK,marginTop:8,letterSpacing:-.4},
 dek:{fontSize:17,lineHeight:25,color:'#333',marginTop:10},
 byline:{marginTop:14,paddingTop:10,borderTopWidth:1,borderColor:RULE,flexDirection:'row',justifyContent:'space-between',flexWrap:'wrap',gap:6},
 bylineText:{fontSize:12,color:GREY},
 callout:{marginHorizontal:16,marginBottom:22,padding:16,backgroundColor:YOU,borderLeftWidth:4,borderColor:YOU_EDGE,gap:10},
 calloutLabel:{fontSize:10,fontWeight:'800',letterSpacing:1.6,color:'#6a5a2a'},
 calloutRank:{fontVariant:['lining-nums'],fontSize:34,lineHeight:40,color:INK},
 calloutWorth:{fontVariant:['lining-nums'],fontSize:26,lineHeight:34,color:INK},
 calloutText:{fontSize:15,lineHeight:22,color:INK},
 calloutLinks:{flexDirection:'row',justifyContent:'space-between',alignItems:'center',flexWrap:'wrap',gap:8},
 calloutMuted:{fontSize:12,color:'#6a5a2a'},
 link:{fontSize:13,fontWeight:'800',color:'#1c5fc4'},
 thead:{flexDirection:'row',alignItems:'center',paddingHorizontal:16,paddingVertical:9,borderTopWidth:3,borderBottomWidth:1,borderColor:INK},
 th:{fontSize:10,fontWeight:'800',letterSpacing:1.4,color:INK},
 row:{flexDirection:'row',alignItems:'center',paddingVertical:12,paddingHorizontal:16,borderBottomWidth:1,borderColor:RULE,backgroundColor:'#fff'},
 rowYou:{backgroundColor:YOU,borderLeftWidth:4,borderLeftColor:YOU_EDGE,paddingLeft:12},
 rank:{width:40,fontSize:20,fontVariant:['lining-nums'],textAlign:'center',color:INK,marginRight:12},
 who:{flex:1,minWidth:0,marginLeft:12},
 name:{fontSize:17,color:INK},
 source:{fontSize:10.5,fontWeight:'700',letterSpacing:1,color:GREY,marginTop:3},
 worth:{marginLeft:10,fontSize:17,color:INK},
 youTag:{backgroundColor:INK,paddingHorizontal:5,paddingVertical:1.5},
 youTagText:{color:'#fff',fontSize:9,fontWeight:'900',letterSpacing:1.2},
 cut:{flexDirection:'row',alignItems:'center',gap:10,paddingHorizontal:16,paddingVertical:16},
 cutLine:{flex:1,height:1,backgroundColor:INK},
 cutText:{fontSize:9.5,fontWeight:'800',letterSpacing:1.4,color:INK,textAlign:'center',flexShrink:1},
 method:{marginHorizontal:16,marginTop:26,paddingTop:12,borderTopWidth:1,borderColor:INK},
 methodHead:{fontSize:10,fontWeight:'800',letterSpacing:1.6,color:INK,marginBottom:6},
 methodText:{fontSize:13,lineHeight:19,color:GREY},
 profileTop:{alignItems:'center',paddingHorizontal:16,paddingTop:26},
 profileName:{fontSize:36,lineHeight:42,color:INK,textAlign:'center',marginTop:6,letterSpacing:-.5},
 rankBadge:{marginTop:12,backgroundColor:INK,paddingHorizontal:12,paddingVertical:6},
 rankBadgeText:{color:'#fff',fontSize:11,fontWeight:'900',letterSpacing:1.5},
 worthBox:{marginHorizontal:16,marginTop:24,paddingVertical:18,borderTopWidth:3,borderBottomWidth:1,borderColor:INK,alignItems:'center'},
 worthBig:{fontVariant:['lining-nums'],fontSize:54,lineHeight:64,color:INK,marginTop:4},
 asOf:{fontSize:12,color:GREY},
 grid:{flexDirection:'row',flexWrap:'wrap',marginHorizontal:16},
 stat:{width:'50%',paddingVertical:14,paddingRight:10,borderBottomWidth:1,borderColor:RULE},
 statLabel:{fontSize:10,fontWeight:'800',letterSpacing:1.5,color:GREY},
 statValue:{fontSize:17,lineHeight:22,color:INK,marginTop:4},
 section:{marginHorizontal:16,marginTop:28},
 sectionTitle:{fontSize:22,color:INK,marginBottom:12},
 partName:{fontSize:15,color:INK},
 bar:{height:6,backgroundColor:'#efefef',marginTop:5},
 barFill:{height:6,backgroundColor:INK},
 about:{fontSize:17,lineHeight:26,color:'#262626'},
});
