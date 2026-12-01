import {Pressable,ScrollView,StyleSheet,View,useWindowDimensions} from 'react-native';
import {useFonts} from 'expo-font';
import Text from '../../CampaignText';
import {Art,Ionicons,Tap,pkgById} from './kit';
import * as Pitchfork from '../../../strategy/classic-pitchfork.js';
import type {P} from '../ui';

// Pitchfork in the Browser: a white editorial page with a serif wordmark, big album covers,
// the 0.0 to 10.0 score in a ring, and red Best New Music marks. Reviews come from strategy/classic-pitchfork.js.
const PF:any=Pitchfork;
const INK='#111',GREY='#6f6f6f',RULE='#e6e6e6',RED='#ff3530',PAPER='#fff';
const MONTHS=['January','February','March','April','May','June','July','August','September','October','November','December'];
const longDate=(iso:string)=>{const d=new Date(iso);return `${MONTHS[d.getUTCMonth()]} ${d.getUTCDate()}, ${d.getUTCFullYear()}`;};

function useType(){
 const [ready]=useFonts({
  PitchforkDisplay:require('../../../assets/fonts/pitchfork/LibreCaslonDisplay-Regular.ttf'),
  PitchforkSerif:require('../../../assets/fonts/forbes/SourceSerif4-Regular.ttf'),
  PitchforkSerifBold:require('../../../assets/fonts/forbes/SourceSerif4-Bold.ttf'),
 });
 const f=(name:string,weight:'400'|'700')=>ready?{fontFamily:name}:{fontFamily:'Georgia',fontWeight:weight};
 return {display:f('PitchforkDisplay','400'),serif:f('PitchforkSerif','400'),bold:f('PitchforkSerifBold','700')};
}
type T=ReturnType<typeof useType>;

const cover=(game:any,r:any,size:number)=>{const p=pkgById(game,r.id);return <Art item={{id:r.id,name:r.name,kind:'album',cover:p?.cover}} width={size}/>;};

/** The score ring. Best New Music and Best New Reissue get the red ring. */
function Score({r,size,t}:{r:any;size:number;t:T}){
 const red=r.bnm||r.bnr;
 return <View accessible accessibilityLabel={`Score ${r.score.toFixed(1)}`} style={{width:size,height:size,borderRadius:size/2,borderWidth:Math.max(1.5,size/26),borderColor:red?RED:INK,backgroundColor:PAPER,alignItems:'center',justifyContent:'center'}}>
  <Text translate={false} style={[t.bold,{color:red?RED:INK,fontSize:size*.36,letterSpacing:-.3}]}>{r.score.toFixed(1)}</Text>
 </View>;
}
function Mark({r,t}:{r:any;t:T}){
 if(!r.bnm&&!r.bnr)return null;
 return <View style={{flexDirection:'row',alignItems:'center',gap:5}}><View style={{width:7,height:7,borderRadius:4,backgroundColor:RED}}/><Text style={s.mark}>{r.bnr?'Best new reissue':'Best new music'}</Text></View>;
}

function Masthead({back,t,onNav}:{back:()=>void;t:T;onNav?:(id:string)=>void}){
 const nav:[string,string][]=[['Reviews','latest'],['Best New Music','bnm'],['Lists','year'],['Reissues','reissues']];
 return <View style={s.masthead}>
  <View style={s.mastRow}>
   <Pressable accessibilityLabel="Back" onPress={back} hitSlop={10} style={s.mastSide}><Ionicons name="chevron-back" size={24} color={INK}/></Pressable>
   <Text translate={false} style={[t.display,s.wordmark]}>Pitchfork</Text>
   <View style={s.mastSide}><Ionicons name="search" size={20} color={INK}/></View>
  </View>
  {onNav?<ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.navRow}>{nav.map(([label,id])=><Text key={id} style={s.navItem} onPress={()=>onNav(id)}>{label}</Text>)}</ScrollView>:null}
 </View>;
}
function SectionHead({title,t,onMore}:{title:string;t:T;onMore?:()=>void}){
 return <View style={s.sectionHead}><Text style={[t.display,s.sectionTitle]}>{title}</Text>{onMore?<Text style={s.more} onPress={onMore}>See all</Text>:null}</View>;
}
function Byline({r,t}:{r:any;t:T}){
 return <Text style={[s.meta]}><Text style={s.metaStrong}>{r.genre}</Text>{'  ·  '}By {r.author}</Text>;
}

export function PitchforkHome({game,go,back}:P){
 const t=useType(),{width}=useWindowDimensions(),w=Math.min(width,640),pad=16,col=(w-pad*2-16)/2;
 const h=PF.home(game);
 const open=(id:string)=>go({name:'pfReview',id});
 return <View style={{flex:1,backgroundColor:PAPER}}>
  <Masthead back={back} t={t} onNav={id=>go({name:'pfList',id})}/>
  <ScrollView contentContainerStyle={{paddingBottom:40,alignSelf:'center',width:w}}>
   {h.lead?<Tap label={`${h.lead.artist}, ${h.lead.name}`} onPress={()=>open(h.lead.id)} style={{paddingHorizontal:pad,paddingTop:20}}>
    <View>{cover(game,h.lead,w-pad*2)}<View style={{position:'absolute',right:12,bottom:-28}}><Score r={h.lead} size={64} t={t}/></View></View>
    <View style={{marginTop:16,gap:6}}>
     <Mark r={h.lead} t={t}/>
     <Text translate={false} style={[t.bold,s.leadArtist]}>{h.lead.artist}</Text>
     <Text translate={false} style={[t.serif,s.leadAlbum]}>{h.lead.name}</Text>
     <Text style={[t.serif,s.leadDek]}>{h.lead.dek}</Text>
     <Byline r={h.lead} t={t}/>
    </View>
   </Tap>:<View style={{padding:pad,paddingTop:40}}><Text style={[t.display,{fontSize:28,color:INK}]}>No reviews yet</Text><Text style={[t.serif,s.leadDek]}>Albums are reviewed here about a week after they come out.</Text></View>}

   {h.you.length?<Tap label="Your reviews" onPress={()=>go({name:'pfList',id:'artist:player'})} style={s.youCard}>
    <View style={{flex:1}}><Text style={s.kicker}>Your page</Text><Text translate={false} style={[t.display,{fontSize:24,color:'#fff',marginTop:4}]}>{game.player.name}</Text><Text style={[s.meta,{color:'#bbb',marginTop:4}]}>{h.you.length} {h.you.length===1?'review':'reviews'}{h.you.some((r:any)=>r.bnm||r.bnr)?'  ·  Best New Music':''}</Text></View>
    <Score r={h.you[0]} size={52} t={t}/>
   </Tap>:null}
   {h.awaiting?.length?<View style={s.awaiting}>{h.awaiting.map((a:any)=><Text key={a.id} style={[t.serif,{color:INK,fontSize:15}]}><Text translate={false} style={t.bold}>{a.name}</Text>{` · ${a.reissue?'Reissue review':'Review'} ${a.dueIn<=1?'coming next week':`in about ${a.dueIn} weeks`}`}</Text>)}</View>:null}

   {h.bnm.length?<View style={s.section}>
    <SectionHead title="Best New Music" t={t} onMore={()=>go({name:'pfList',id:'bnm'})}/>
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{paddingHorizontal:pad,gap:16}}>{h.bnm.map((r:any)=><Tap key={r.id} label={`${r.artist}, ${r.name}`} onPress={()=>open(r.id)} style={{width:180}}>
     {cover(game,r,180)}
     <View style={{flexDirection:'row',alignItems:'flex-start',gap:10,marginTop:10}}>
      <View style={{flex:1}}><Text translate={false} numberOfLines={1} style={[t.bold,s.cardArtist]}>{r.artist}</Text><Text translate={false} numberOfLines={2} style={[t.serif,s.cardAlbum]}>{r.name}</Text></View>
      <Score r={r} size={36} t={t}/>
     </View>
    </Tap>)}</ScrollView>
   </View>:null}

   {h.latest.length?<View style={s.section}>
    <SectionHead title="Album Reviews" t={t} onMore={()=>go({name:'pfList',id:'latest'})}/>
    <View style={{flexDirection:'row',flexWrap:'wrap',paddingHorizontal:pad,gap:16}}>{h.latest.map((r:any)=><Tap key={r.id} label={`${r.artist}, ${r.name}`} onPress={()=>open(r.id)} style={{width:col,marginBottom:12}}>
     <View>{cover(game,r,col)}<View style={{position:'absolute',right:8,bottom:-18}}><Score r={r} size={42} t={t}/></View></View>
     <View style={{marginTop:14,gap:2}}>
      <Mark r={r} t={t}/>
      <Text translate={false} numberOfLines={1} style={[t.bold,s.cardArtist]}>{r.artist}</Text>
      <Text translate={false} numberOfLines={2} style={[t.serif,s.cardAlbum]}>{r.name}</Text>
      <Text numberOfLines={1} style={s.meta}>{r.genre}</Text>
     </View>
    </Tap>)}</View>
   </View>:null}

   {h.tracks.length?<View style={s.section}>
    <SectionHead title="Best New Tracks" t={t}/>
    {h.tracks.map((tr:any,i:number)=><Tap key={tr.id} label={`${tr.artist}, ${tr.name}`} style={[s.trackRow,i===0&&{borderTopWidth:0}]}>
     <Art item={{id:tr.id,name:tr.name,kind:'track',cover:pkgById(game,tr.id)?.cover}} width={72}/>
     <View style={{flex:1,gap:3}}>
      <Text style={s.mark}>Best new track</Text>
      <Text translate={false} numberOfLines={1} style={[t.bold,s.cardArtist]}>{tr.artist}</Text>
      <Text translate={false} numberOfLines={1} style={[t.serif,s.cardAlbum]}>“{tr.name}”</Text>
      <Text numberOfLines={2} style={[t.serif,s.trackDek]}>{tr.dek}</Text>
     </View>
    </Tap>)}
   </View>:null}

   <View style={s.section}>
    <SectionHead title="Lists & Guides" t={t}/>
    {([['year','The 20 Best Albums of the Past Year','Our critics rank the records that mattered most.'],['bnm','Every Best New Music Pick','The albums we loved most, newest first.'],['reissues','Reissues','Deluxe editions and second looks at records worth revisiting.']] as const).map(([id,title,sub])=><Tap key={id} label={title} onPress={()=>go({name:'pfList',id})} style={s.feature}>
     <Text style={s.kicker}>{id==='reissues'?'Reviews':'Lists'}</Text>
     <Text style={[t.display,s.featureTitle]}>{title}</Text>
     <Text style={[t.serif,s.trackDek]}>{sub}</Text>
    </Tap>)}
   </View>

   <View style={s.footer}><Text translate={false} style={[t.display,{fontSize:30,color:'#fff'}]}>Pitchfork</Text><Text style={[s.meta,{color:'#999',marginTop:8}]}>The most trusted voice in music.</Text></View>
  </ScrollView>
 </View>;
}

export function PitchforkReview({game,go,back,id}:P&{id:string}){
 const t=useType(),{width}=useWindowDimensions(),w=Math.min(width,640);
 const r=PF.reviewOf(game,id);
 if(!r)return <View style={{flex:1,backgroundColor:PAPER}}><Masthead back={back} t={t}/><Text style={[t.serif,{padding:16,color:GREY}]}>Review not found.</Text></View>;
 const more=PF.list(game,`artist:${r.artistId}`).rows.filter((x:any)=>x.id!==r.id).slice(0,4);
 const size=Math.min(w-64,320);
 return <View style={{flex:1,backgroundColor:PAPER}}>
  <Masthead back={back} t={t}/>
  <ScrollView contentContainerStyle={{paddingBottom:48,alignSelf:'center',width:w}}>
   <View style={{alignItems:'center',paddingTop:24,paddingHorizontal:16}}>
    <Text style={s.kicker}>{r.reissue?'Reissue':'Album'}</Text>
    <Pressable onPress={()=>go({name:'pfList',id:`artist:${r.artistId}`})}><Text translate={false} style={[t.bold,s.reviewArtist]}>{r.artist}</Text></Pressable>
    <Text translate={false} style={[t.display,s.reviewAlbum]}>{r.name}</Text>
    {r.features.length?<Text translate={false} style={[s.meta,{marginTop:4}]}>feat. {r.features.join(', ')}</Text>:null}
    <View style={{marginTop:20,shadowColor:'#000',shadowOpacity:.18,shadowRadius:14,shadowOffset:{width:0,height:6},elevation:6}}>{cover(game,r,size)}</View>
    <View style={{marginTop:24,alignItems:'center',gap:10}}><Score r={r} size={88} t={t}/><Mark r={r} t={t}/></View>
   </View>
   <View style={s.factBox}>
    {[['Genre',r.genre],['Label',r.label],['Released',String(r.year)],['Reviewed',longDate(r.date)]].map(([k,v])=><View key={k} style={s.fact}><Text style={s.factKey}>{k}</Text><Text translate={k==='Genre'} style={[t.serif,s.factValue]}>{v}</Text></View>)}
   </View>
   <View style={{paddingHorizontal:20}}>
    <Text style={[t.serif,s.dek]}>{r.dek}</Text>
    <Text style={[s.meta,{marginBottom:18}]}>By <Text style={s.metaStrong}>{r.author}</Text></Text>
    {r.body.map((p:string,i:number)=><Text key={i} style={[t.serif,s.body]}>{p}</Text>)}
   </View>
   {more.length?<View style={s.section}>
    <SectionHead title={`More from ${r.artist}`} t={t}/>
    {more.map((x:any)=><ListRow key={x.id} r={x} game={game} t={t} onPress={()=>go({name:'pfReview',id:x.id})}/>)}
   </View>:null}
  </ScrollView>
 </View>;
}

function ListRow({r,game,t,rank,onPress}:{r:any;game:any;t:T;rank?:number;onPress:()=>void}){
 return <Tap label={`${r.artist}, ${r.name}`} onPress={onPress} style={s.listRow}>
  {rank!=null?<Text translate={false} style={[t.display,s.rank]}>{rank}</Text>:null}
  {cover(game,r,76)}
  <View style={{flex:1,gap:2}}>
   <Mark r={r} t={t}/>
   <Text translate={false} numberOfLines={1} style={[t.bold,s.cardArtist]}>{r.artist}</Text>
   <Text translate={false} numberOfLines={2} style={[t.serif,s.cardAlbum]}>{r.name}</Text>
   <Text numberOfLines={1} style={s.meta}>{r.genre}  ·  {r.year}</Text>
  </View>
  <Score r={r} size={44} t={t}/>
 </Tap>;
}

export function PitchforkList({game,go,back,id}:P&{id:string}){
 const t=useType(),{width}=useWindowDimensions(),w=Math.min(width,640);
 const l=PF.list(game,id);
 return <View style={{flex:1,backgroundColor:PAPER}}>
  <Masthead back={back} t={t}/>
  <ScrollView contentContainerStyle={{paddingBottom:48,alignSelf:'center',width:w}}>
   <View style={{paddingHorizontal:16,paddingTop:24,paddingBottom:8}}>
    <Text style={s.kicker}>{l.isPlayer?'Your page':l.kicker}</Text>
    <Text translate={!l.artist} style={[t.display,s.listTitle]}>{l.title}</Text>
    {l.artist&&l.rows.length?<Text style={[s.meta,{marginTop:8}]}>{l.rows.length} {l.rows.length===1?'review':'reviews'}  ·  Average {l.avg.toFixed(1)}{l.bnmCount?`  ·  ${l.bnmCount} Best New Music`:''}</Text>:null}
   </View>
   {l.rows.length?l.rows.map((r:any,i:number)=><ListRow key={r.id} r={r} game={game} t={t} rank={l.ranked?i+1:undefined} onPress={()=>go({name:'pfReview',id:r.id})}/>)
    :<Text style={[t.serif,{paddingHorizontal:16,paddingTop:12,color:GREY,fontSize:16}]}>{l.isPlayer?'Release an album and Pitchfork will review it here.':'Nothing here yet.'}</Text>}
  </ScrollView>
 </View>;
}

const s=StyleSheet.create({
 awaiting:{marginHorizontal:16,marginTop:16,padding:14,borderWidth:1,borderColor:RULE,gap:6},
 masthead:{backgroundColor:PAPER,borderBottomWidth:1,borderBottomColor:INK},
 mastRow:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',paddingHorizontal:12,paddingTop:10,paddingBottom:6},
 mastSide:{width:36,height:36,alignItems:'center',justifyContent:'center'},
 wordmark:{fontSize:34,color:INK,letterSpacing:-.5},
 navRow:{paddingHorizontal:16,gap:22,paddingBottom:10,paddingTop:2},
 navItem:{fontSize:12,fontWeight:'700',letterSpacing:1.2,textTransform:'uppercase',color:INK},
 section:{marginTop:36,borderTopWidth:1,borderTopColor:INK,paddingTop:14},
 sectionHead:{flexDirection:'row',alignItems:'baseline',justifyContent:'space-between',paddingHorizontal:16,marginBottom:16},
 sectionTitle:{fontSize:26,color:INK},
 more:{fontSize:12,fontWeight:'700',letterSpacing:1,textTransform:'uppercase',color:INK,textDecorationLine:'underline'},
 mark:{fontSize:11,fontWeight:'800',letterSpacing:1.1,textTransform:'uppercase',color:RED},
 kicker:{fontSize:11,fontWeight:'800',letterSpacing:1.4,textTransform:'uppercase',color:RED},
 leadArtist:{fontSize:26,color:INK,lineHeight:30},
 leadAlbum:{fontSize:22,color:INK,fontStyle:'italic',lineHeight:28},
 leadDek:{fontSize:17,lineHeight:25,color:'#333',marginTop:4},
 cardArtist:{fontSize:15,color:INK},
 cardAlbum:{fontSize:15,color:INK,fontStyle:'italic',lineHeight:20},
 meta:{fontSize:12,color:GREY,letterSpacing:.3},
 metaStrong:{color:INK,fontWeight:'700'},
 youCard:{marginHorizontal:16,marginTop:40,backgroundColor:INK,padding:18,flexDirection:'row',alignItems:'center',gap:14},
 trackRow:{flexDirection:'row',gap:14,paddingHorizontal:16,paddingVertical:14,borderTopWidth:StyleSheet.hairlineWidth,borderTopColor:RULE,alignItems:'flex-start'},
 trackDek:{fontSize:14,lineHeight:20,color:'#444'},
 feature:{marginHorizontal:16,paddingVertical:16,borderBottomWidth:StyleSheet.hairlineWidth,borderBottomColor:RULE,gap:6},
 featureTitle:{fontSize:24,lineHeight:28,color:INK},
 footer:{backgroundColor:INK,marginTop:40,padding:28,alignItems:'center'},
 reviewArtist:{fontSize:22,color:INK,marginTop:10,textAlign:'center'},
 reviewAlbum:{fontSize:36,lineHeight:42,color:INK,textAlign:'center',marginTop:4},
 factBox:{marginHorizontal:20,marginTop:28,marginBottom:24,borderTopWidth:1,borderBottomWidth:1,borderColor:INK,flexDirection:'row',flexWrap:'wrap',paddingVertical:10},
 fact:{width:'50%',paddingVertical:6,paddingRight:8},
 factKey:{fontSize:10,fontWeight:'800',letterSpacing:1.2,textTransform:'uppercase',color:GREY},
 factValue:{fontSize:15,color:INK,marginTop:2},
 dek:{fontSize:21,lineHeight:30,color:INK,marginBottom:12},
 body:{fontSize:17,lineHeight:28,color:'#222',marginBottom:16},
 listTitle:{fontSize:34,lineHeight:40,color:INK,marginTop:6},
 listRow:{flexDirection:'row',alignItems:'center',gap:12,paddingHorizontal:16,paddingVertical:14,borderBottomWidth:StyleSheet.hairlineWidth,borderBottomColor:RULE},
 rank:{fontSize:28,color:INK,width:34,textAlign:'center'},
});
