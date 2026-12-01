import {useEffect,useState} from 'react';
import {FlatList,Image,Pressable,StyleSheet,View} from 'react-native';
import Text from '../../CampaignText';
import {InsetView} from '../../SafeInsets';
import {tapHaptic} from '../../haptics';
import {Ionicons,fmt} from './kit';
import {C,Detail,Post,TopTabs} from './XApp';
import {PoseRenderer} from '../../PortraitCache';
import * as Reactions from '../../../strategy/classic-reaction-tweets.js';
import type {Act} from '../ui';

// How the public took something you did, shown the way you'd find out: X opens on the conversation. A search for the
// topic, the press breaking it, then fans, critics and gossip accounts piling in on both sides. The posts land on your
// real X timeline too, so you can like, reply and find them again later. The outcome (what you gained or lost) sits at
// the bottom, with anyone you could call to soften it.
const RX:any=Reactions;
const LOGO=require('../../../assets/apps/x-logo.png');
type Deal={head:string;title:string;small:string};
type Fixer={id:string;label:string};

export function XReaction({game,act,n,deal,fixers=[],onCall,onDone}:{game:any;act:Act;n:any;deal?:Deal;fixers?:Fixer[];onCall?:(f:Fixer)=>string|null;onDone:()=>void}){
 const [feed]=useState(()=>RX.reactionFeed(game,n));
 const [tab,setTab]=useState<'top'|'latest'>('top'),[detail,setDetail]=useState<string|null>(null),[said,setSaid]=useState<string|null>(null),[called,setCalled]=useState(false);
 // On your timeline once, when X opens. Likes and replies then work on them like any other post.
 useEffect(()=>{if(feed)act(g=>RX.postReactions(g,n));},[]);// eslint-disable-line react-hooks/exhaustive-deps
 if(!feed)return null;
 const live=(id:string)=>game.social?.tweets?.find((t:any)=>t.id===id);
 const posts=feed.posts.map((p:any)=>({week:game.week,...p,...(live(p.id)||{})}));
 const shown=tab==='top'?posts:[...posts].reverse();
 const total=posts.reduce((a:number,p:any)=>a+p.retweets+p.replies,0)*37+1200;
 const open={detail:setDetail,repost:()=>{},menu:()=>{}};
 const bad=feed.mood==='bad',good=feed.mood==='good';
 if(detail)return <View style={{flex:1,backgroundColor:C.bg}}><PoseRenderer/><Detail game={game} act={act} id={detail} open={open} onClose={()=>setDetail(null)}/></View>;
 return <View style={st.main}>
  <PoseRenderer/>
  <InsetView edges={['top']} style={{backgroundColor:C.bg}}>
   <View style={st.header}>
    <Pressable accessibilityRole="button" accessibilityLabel="Close X" hitSlop={8} onPress={()=>{tapHaptic();onDone();}} style={st.side}><Ionicons name="close" size={26} color={C.text}/></Pressable>
    <Image source={LOGO} style={st.logo} accessibilityLabel="X"/>
    <View style={st.side}/>
   </View>
   <View style={st.search}><Ionicons name="search" size={16} color={C.muted}/><Text translate={false} numberOfLines={1} style={st.searchText}>{feed.topic}</Text></View>
   <View style={st.trend}>
    <Text style={st.trendWhere}>Trending in Music · {bad?'🔻 going badly':good?'🔺 going well':'↕️ split'}</Text>
    <Text translate={false} style={st.trendTopic}>{feed.topic}</Text>
    <Text style={st.trendWhere}>{fmt(total)} posts</Text>
   </View>
   <TopTabs tabs={[['top','Top'],['latest','Latest']]} value={tab} onChange={setTab}/>
  </InsetView>
  <FlatList style={{flex:1}} data={shown} keyExtractor={(t:any)=>t.id} renderItem={({item})=><Post game={game} act={act} t={item} open={open}/>} contentContainerStyle={{paddingBottom:24}}/>
  <InsetView edges={['bottom']} style={st.panel}>
   {deal?<View style={{gap:2}}>
    <Text style={st.dealHead}>{deal.head.toUpperCase()}</Text>
    <Text style={st.dealTitle}>{deal.title}</Text>
    {deal.small?<Text style={[st.dealSmall,{color:/−|lost|dropped/.test(deal.small)?C.pink:C.green}]}>{deal.small}</Text>:null}
   </View>:null}
   {said?<Text style={st.said}>{said}</Text>:null}
   <View style={st.buttons}>
    {!called?fixers.map(f=><Pressable key={f.id} accessibilityRole="button" onPress={()=>{tapHaptic();const line=onCall?.(f);if(line){setSaid(line);setCalled(true);}}} style={({pressed})=>[st.ghost,pressed&&{opacity:.7}]}><Text style={st.ghostText}>{f.label}</Text></Pressable>):null}
    <Pressable accessibilityRole="button" onPress={()=>{tapHaptic();onDone();}} style={({pressed})=>[st.done,pressed&&{opacity:.8}]}><Text style={st.doneText}>Close X</Text></Pressable>
   </View>
  </InsetView>
 </View>;
}

const hair=StyleSheet.hairlineWidth;
const st=StyleSheet.create({
 main:{flex:1,backgroundColor:C.bg},
 header:{height:48,flexDirection:'row',alignItems:'center',justifyContent:'space-between',paddingHorizontal:12},
 side:{width:40},
 logo:{width:26,height:26},
 search:{flexDirection:'row',alignItems:'center',gap:8,marginHorizontal:16,marginBottom:6,height:38,borderRadius:20,paddingHorizontal:14,backgroundColor:C.field},
 searchText:{flex:1,color:C.text,fontSize:15},
 trend:{paddingHorizontal:16,paddingVertical:10},
 trendWhere:{color:C.muted,fontSize:13},
 trendTopic:{color:C.text,fontSize:20,fontWeight:'800',marginVertical:2},
 panel:{backgroundColor:C.raised,borderTopWidth:hair,borderTopColor:C.line,paddingHorizontal:16,paddingTop:12,gap:10},
 dealHead:{color:C.muted,fontSize:11,fontWeight:'800',letterSpacing:.6},
 dealTitle:{color:C.text,fontSize:16,fontWeight:'800'},
 dealSmall:{fontSize:13,fontWeight:'700'},
 said:{color:C.text,fontSize:14,fontStyle:'italic'},
 buttons:{flexDirection:'row',flexWrap:'wrap',gap:8,paddingBottom:10},
 ghost:{borderWidth:1,borderColor:'#536471',borderRadius:20,paddingHorizontal:14,paddingVertical:9},
 ghostText:{color:C.text,fontWeight:'700',fontSize:14},
 done:{flexGrow:1,backgroundColor:C.text,borderRadius:20,paddingHorizontal:18,paddingVertical:10,alignItems:'center'},
 doneText:{color:'#0F1419',fontWeight:'800',fontSize:15},
});
