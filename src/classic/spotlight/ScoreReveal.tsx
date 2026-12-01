import {useEffect,useRef,useState} from 'react';
import {StyleSheet,View} from 'react-native';
import {useFonts} from 'expo-font';
import Text from '../../CampaignText';
import Cover from '../../MusicCover';
import {sound} from '../../audio';
import {GOLD,Screen,clamp,easeOut,span,useContentWidth,useTimeline} from './shared';

// The two review reveals that play after Next Week, the week critics publish (strategy/classic-review-reveals.js):
// Metacritic's coloured Metascore square counting up with critic quotes, and Pitchfork's 0.0 to 10.0 score ring with
// the Best New Music stamp when it is earned. Both follow the release-day screen: a drumroll, the number, then the detail.

const MC_COLORS:Record<string,string>={good:'#00ce7a',mixed:'#ffbd3f',bad:'#ff6874',tbd:'#3a3a3a'};
const RED='#ff3530';

/** Plays `name` once when `on` first turns true (not in previews, which pass `at`). */
function useCue(on:boolean,name:Parameters<typeof sound>[0],at?:number){
 const done=useRef(false);
 useEffect(()=>{if(at!=null)return;if(on&&!done.current){done.current=true;sound(name);}if(!on)done.current=false;},[on]);
}

// ---------- Metacritic ----------
const MC_DURATION=7600;
export function MetacriticReveal({data:d,onClose,at}:{data:any;onClose?:()=>void;at?:number}){
 const [replay,setReplay]=useState(0),width=useContentWidth(20);
 const t=useTimeline(MC_DURATION,replay,at);
 // 0 to .14 the album, .14 to .5 the square counts up, .5 the verdict, then the split, quotes and user score.
 const count=easeOut(span(t,.14,.5)),shown=Math.round(d.score*count),landed=t>=.5;
 const tone=landed?d.tone:shown>=61?'good':shown>=40?'mixed':shown>0?'bad':'tbd',color=MC_COLORS[tone];
 const pop=landed?1+.12*Math.sin(Math.PI*clamp((t-.5)/.06)):1,box=Math.min(170,width*.46);
 useCue(landed,'reward',at);
 const total=d.split.total||1,splitIn=easeOut(span(t,.56,.68));
 const tag=d.mustHear?'MUST-HEAR':d.careerBest?'YOUR BEST-REVIEWED ALBUM':d.first?'YOUR FIRST METASCORE':null;
 return <Screen eyebrow="METASCORE" onClose={onClose} onReplay={()=>setReplay(r=>r+1)} colors={['#0b0b0b','#151515','#0b0b0b']} eyebrowColor="#ffbd3f">
  <View style={{flex:1,paddingHorizontal:20,paddingBottom:24,gap:18}}>
   <View style={[st.head,{opacity:easeOut(span(t,0,.1))}]}>
    <Cover item={{id:d.album.id,name:d.album.name,kind:'album'}} size={58}/>
    <View style={{flex:1}}><Text translate={false} numberOfLines={1} style={st.title}>{d.album.name}</Text><Text translate={false} style={st.sub}>{d.album.artist}{d.album.date?` · ${d.album.date}`:''}</Text></View>
   </View>
   <View style={{alignItems:'center',gap:10}}>
    <Text style={[st.small,{opacity:t<.5?1:0}]}>{t<.14?'THE REVIEWS ARE IN':`COUNTING ${d.criticCount} CRITIC REVIEWS`}</Text>
    <View style={{width:box,height:box,borderRadius:box*.16,backgroundColor:color,alignItems:'center',justifyContent:'center',transform:[{scale:pop*(.85+.15*easeOut(span(t,.08,.16)))}],shadowColor:color,shadowOpacity:landed?.6:.2,shadowRadius:30,shadowOffset:{width:0,height:0}}}>
     <Text translate={false} accessibilityLabel={`Metascore ${d.score}`} style={{fontSize:box*.5,fontWeight:'900',color:tone==='tbd'?'#ddd':'#0d0d0d',letterSpacing:-2,fontVariant:['tabular-nums']}}>{t<.14?'tbd':shown}</Text>
    </View>
    <Text style={[st.verdict,{opacity:easeOut(span(t,.5,.56))}]}>{d.verdict}</Text>
    {tag?<View style={[st.tag,{opacity:easeOut(span(t,.54,.6)),transform:[{scale:1.4-.4*easeOut(span(t,.54,.6))}]}]}><Text style={st.tagText}>{tag}</Text></View>:null}
   </View>
   {d.split.total?<View style={{opacity:easeOut(span(t,.55,.6))}}>
    <View style={st.splitBar}>{(['positive','mixed','negative'] as const).map(k=>d.split[k]?<View key={k} style={{flex:d.split[k]/total*splitIn+.0001,backgroundColor:k==='positive'?MC_COLORS.good:k==='mixed'?MC_COLORS.mixed:MC_COLORS.bad}}/>:null)}<View style={{flex:1-splitIn+.0001}}/></View>
    <View style={{flexDirection:'row',justifyContent:'space-between',marginTop:6}}>
     <Text style={st.faint}>{d.split.positive} positive</Text><Text style={st.faint}>{d.split.mixed} mixed</Text><Text style={st.faint}>{d.split.negative} negative</Text>
    </View>
   </View>:null}
   <View style={{gap:10}}>{d.quotes.map((q:any,i:number)=>{const k=easeOut(span(t,.66+i*.07,.74+i*.07));
    return <View key={q.outlet} style={[st.quote,{opacity:k,transform:[{translateX:(1-k)*40}]}]}>
     <View style={{width:36,height:36,borderRadius:6,backgroundColor:MC_COLORS[q.tone]||MC_COLORS.tbd,alignItems:'center',justifyContent:'center'}}><Text translate={false} style={{fontWeight:'900',color:'#0d0d0d',fontSize:16}}>{q.score}</Text></View>
     <View style={{flex:1}}>
      <Text translate={false} style={st.outlet}>{q.outlet} <Text style={st.faint}>{q.shown}</Text></Text>
      <Text numberOfLines={3} style={st.quoteText}>“{q.quote}”</Text>
     </View>
    </View>;})}</View>
   <View style={[st.user,{opacity:easeOut(span(t,.9,.97))}]}>
    <View style={{width:44,height:44,borderRadius:22,borderWidth:3,borderColor:MC_COLORS[d.userTone]||MC_COLORS.tbd,alignItems:'center',justifyContent:'center'}}><Text translate={false} style={{color:'#fff',fontWeight:'900',fontSize:14}}>{d.userScore}</Text></View>
    <Text style={[st.sub,{flex:1}]}>User score{d.userRatings?` from ${d.userRatings.toLocaleString('en-US')} ratings`:''}</Text>
   </View>
  </View>
 </Screen>;
}

// ---------- Pitchfork ----------
const PF_DURATION=7000;
function usePitchforkType(){
 const [ready]=useFonts({PitchforkDisplay:require('../../../assets/fonts/pitchfork/LibreCaslonDisplay-Regular.ttf'),PitchforkSerif:require('../../../assets/fonts/forbes/SourceSerif4-Regular.ttf'),PitchforkSerifBold:require('../../../assets/fonts/forbes/SourceSerif4-Bold.ttf')});
 const f=(name:string,weight:'400'|'700')=>ready?{fontFamily:name}:{fontFamily:'Georgia',fontWeight:weight};
 return {display:f('PitchforkDisplay','400'),serif:f('PitchforkSerif','400'),bold:f('PitchforkSerifBold','700')};
}
export function PitchforkReveal({data:d,onClose,at}:{data:any;onClose?:()=>void;at?:number}){
 const [replay,setReplay]=useState(0),width=useContentWidth(20),type=usePitchforkType();
 const t=useTimeline(PF_DURATION,replay,at);
 // The ring draws in, the score rolls from 0.0, and on landing a Best New Music pick turns the ring red and stamps.
 const count=easeOut(span(t,.16,.52)),value=d.score*count,landed=t>=.52,red=landed&&(d.bnm||d.bnr);
 const ring=Math.min(190,width*.52),ink=red?RED:'#111';
 const stamp=d.bnm||d.bnr?easeOut(span(t,.58,.66)):0;
 useCue(landed,'reward',at);
 return <Screen eyebrow={d.reissue?'REISSUE REVIEW':'ALBUM REVIEW'} onClose={onClose} onReplay={()=>setReplay(r=>r+1)} colors={['#ffffff','#f6f4f0','#ffffff']} eyebrowColor={RED} light>
  <View style={{flex:1,paddingHorizontal:20,paddingBottom:24,gap:16}}>
   <Text translate={false} style={[type.display,{fontSize:40,color:'#111',textAlign:'center',opacity:easeOut(span(t,0,.08))}]}>Pitchfork</Text>
   <View style={[st.head,{opacity:easeOut(span(t,.04,.14))}]}>
    <Cover item={{id:d.album.id,name:d.album.name,kind:'album'}} size={58}/>
    <View style={{flex:1}}>
     <Text translate={false} numberOfLines={1} style={[type.bold,{fontSize:20,color:'#111'}]}>{d.album.artist}</Text>
     <Text translate={false} numberOfLines={2} style={[type.serif,{fontSize:18,color:'#111',fontStyle:'italic'}]}>{d.album.name}</Text>
     <Text style={st.pfMeta}>{d.genre} · {d.label}</Text>
    </View>
   </View>
   <View style={{alignItems:'center',justifyContent:'center',height:ring+24}}>
    <View style={{width:ring,height:ring,borderRadius:ring/2,borderWidth:Math.max(3,ring/28),borderColor:ink,alignItems:'center',justifyContent:'center',backgroundColor:'#fff',
     opacity:easeOut(span(t,.1,.2)),transform:[{scale:(.7+.3*easeOut(span(t,.1,.22)))*(landed?1+.08*Math.sin(Math.PI*clamp((t-.52)/.06)):1)},{rotate:`${(1-easeOut(span(t,.1,.3)))*-90}deg`}]}}>
     <Text translate={false} accessibilityLabel={`Score ${d.score.toFixed(1)}`} style={[type.bold,{fontSize:ring*.36,color:ink,letterSpacing:-1,fontVariant:['tabular-nums']}]}>{value.toFixed(1)}</Text>
    </View>
    {stamp>0?<View style={[st.stamp,{opacity:stamp,transform:[{rotate:'-8deg'},{scale:1.6-.6*stamp}]}]}><Text style={st.stampText}>{d.bnr?'BEST NEW REISSUE':'BEST NEW MUSIC'}</Text></View>:null}
   </View>
   {d.careerBest&&!d.bnm&&!d.bnr?<Text style={[st.pfFlag,{opacity:easeOut(span(t,.58,.64))}]}>YOUR HIGHEST PITCHFORK SCORE</Text>:null}
   <Text style={[type.serif,{fontSize:17,lineHeight:24,color:'#111',opacity:easeOut(span(t,.64,.74))}]}>{d.dek}</Text>
   <View style={{borderLeftWidth:3,borderLeftColor:RED,paddingLeft:12,opacity:easeOut(span(t,.76,.86))}}>
    <Text numberOfLines={4} style={[type.serif,{fontSize:15,lineHeight:22,color:'#333'}]}>{d.pull}</Text>
   </View>
   <Text style={[st.pfMeta,{opacity:easeOut(span(t,.86,.94))}]}>By {d.author}</Text>
  </View>
 </Screen>;
}

const st=StyleSheet.create({
 head:{flexDirection:'row',alignItems:'center',gap:12},
 title:{fontSize:24,fontWeight:'900',color:'#fff'},sub:{fontSize:13,color:'#b5b5b5'},
 small:{fontSize:11,fontWeight:'900',letterSpacing:3,color:'#9b9b9b'},
 verdict:{fontSize:22,fontWeight:'800',color:'#fff'},
 tag:{paddingHorizontal:12,paddingVertical:5,borderRadius:4,backgroundColor:GOLD},tagText:{fontSize:11,fontWeight:'900',letterSpacing:2,color:'#111'},
 splitBar:{flexDirection:'row',height:8,borderRadius:4,overflow:'hidden',backgroundColor:'#262626',gap:2},
 faint:{fontSize:12,color:'#7b7b7b'},
 quote:{flexDirection:'row',gap:12,alignItems:'flex-start',backgroundColor:'#181818',borderRadius:10,padding:12},
 outlet:{fontSize:14,fontWeight:'800',color:'#fff'},quoteText:{fontSize:13,lineHeight:19,color:'#cfcfcf',marginTop:3},
 user:{flexDirection:'row',alignItems:'center',gap:12,marginTop:'auto'},
 pfMeta:{fontSize:12,fontWeight:'700',letterSpacing:.6,color:'#6f6f6f',textTransform:'uppercase'},
 stamp:{position:'absolute',bottom:4,borderWidth:2,borderColor:RED,backgroundColor:'#fff',paddingHorizontal:14,paddingVertical:6},
 stampText:{fontSize:15,fontWeight:'900',letterSpacing:3,color:RED},
 pfFlag:{fontSize:12,fontWeight:'900',letterSpacing:2,color:RED,textAlign:'center'},
});
