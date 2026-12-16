import {StyleSheet,View} from 'react-native';
import {Ionicons} from '@expo/vector-icons';
import Text from '../../CampaignText';
import {F} from '../vice/theme';
import {Count,Pop,useStagger,useTyped,type FrameProps} from './Chrome';

// Fantasy World's frames. The template's frames were phone screens (TikToks, stories, X posts, a stream with chat,
// the evening news). The Realms have none of those, so every moment plays in one of three frames of their own:
//  · CrowdFrame: the deed itself before the crowd, as a bard would see it from the back of the room. Onlookers count
//    up, the loudest of them shout, and coin is thrown. (Was: live streams, stories, fan cams.)
//  · BoardFrame: a notice nailed to the Bards' Board, with the picture painted on it, the nods it got and the
//    replies scrawled underneath. (Was: X, Instagram and TikTok posts.)
//  · HeraldFrame: a proclamation cried by the King's Heralds or printed in a broadsheet, on a scroll. (Was: the news,
//    TV, magazines, paparazzi, the carpet, the security camera.)
//  · LetterFrame: a sealed letter, for anything that used to be a text thread.
// The words come from the plans unchanged; only the chrome around them is the Realms'.

/** The folk who shout loudest from the crowd and scrawl under notices, when a plan doesn't name its own. */
const FOLK=['Nob of the Pony','Wren the barmaid','Hal the smith','Maera of Novigrad','Corin of the Guard','Mat Heathertoes','Rose of Staddle','Tom Pickthorn','Old Willa','Daisy of Combe'];
const INK='#24180F',SOFT='#6B5A45',PARCH='#F4ECD8',EDGE='#C9A24A',WAX='#8a2b1d';
/** Strips handles and app talk off a name, so "@bardsboard" reads "Bards' Board". */
const clean=(n:string)=>String(n||'').replace(/^@/,'');
function Seal({name,size=34}:{name:string;size?:number}){
 return <View style={[r.seal,{width:size,height:size,borderRadius:size/2}]}><Text style={[r.sealText,{fontSize:size*.42}]}>{(clean(name).replace(/^The /,'').trim()[0]||'?').toUpperCase()}</Text></View>;
}

// ---------- the deed before the crowd ----------
export function CrowdFrame({name,caption,tag,title,comments,commenters,views,likes,reacting,started,children}:FrameProps){
 const shown=useStagger(Math.min(3,comments.length),started,900);
 const who=commenters?.length?commenters:FOLK;
 const head=tag||title||'A deed before the crowd';
 return <View style={r.crowdBox}>
  {children}
  <View pointerEvents="none" style={r.crowdShadeTop}/>
  <View pointerEvents="none" style={r.crowdShadeBottom}/>
  <View pointerEvents="none" style={r.crowdTop}>
   <View style={r.plate}><Text style={r.plateText} numberOfLines={1}>⚔ {head}</Text></View>
   <View style={r.count}><Ionicons name="people" size={13} color="#E9C46A"/><Count from={Math.max(1,views*.35)} to={views} go={started} style={r.countText}/></View>
  </View>
  <View pointerEvents="none" style={r.crowdBottom}>
   {comments.slice(0,shown).map((t,i)=><Pop key={i} style={r.shout}><Text style={r.shoutWho}>{clean(who[i%who.length])}</Text><Text style={r.shoutText}>{t}</Text></Pop>)}
   {caption?<Text style={r.crowdCaption} numberOfLines={2}>{caption}</Text>:null}
   <View style={r.crowdFoot}>
    <Text style={r.crowdName} numberOfLines={1}>{clean(name)}</Text>
    {reacting?<View style={r.tribute}><Text style={r.coin}>●</Text><Count from={0} to={Math.max(1,likes*.02)} go={reacting} style={r.tributeText}/><Text style={r.tributeText}> gold thrown</Text></View>:<Text style={r.crowdSub}>onlookers</Text>}
   </View>
  </View>
 </View>;
}

// ---------- a notice on the Bards' Board ----------
export function BoardFrame({name,caption,comments,commenters,likes,replies,reacting,started,children}:FrameProps){
 const typed=useTyped(caption,started),shown=useStagger(Math.min(2,comments.length),reacting,520);
 const who=commenters?.length?commenters:FOLK;
 return <View style={r.board}>
  <View style={r.nail}/>
  <View style={r.boardHead}><Seal name={name}/><View style={{flex:1}}><Text style={r.boardName} numberOfLines={1}>{clean(name)}</Text><Text style={r.boardWhere}>pinned to the Bards’ Board</Text></View><Text style={r.quill}>✒</Text></View>
  <Text style={r.boardText}>{typed||' '}</Text>
  {children?<View style={r.painting}>{children}</View>:null}
  <View style={r.boardStats}>
   <View style={r.stat}><Ionicons name="hand-left" size={14} color={SOFT}/><Count from={0} to={likes} go={reacting} style={r.statText}/><Text style={r.statText}>nods</Text></View>
   <View style={r.stat}><Ionicons name="create" size={14} color={SOFT}/><Count from={0} to={replies} go={reacting} style={r.statText}/><Text style={r.statText}>scrawled replies</Text></View>
  </View>
  {comments.slice(0,shown).map((t,i)=><Pop key={i} style={r.reply}><Text style={r.replyText}>{t}</Text><Text style={r.replyWho}>— {clean(who[i%who.length])}</Text></Pop>)}
 </View>;
}

// ---------- a herald's proclamation ----------
export function HeraldFrame({title,sub,from,lines,caption,reacting,children}:FrameProps){
 const shown=useStagger(Math.min(3,lines.length),reacting,520);
 const headline=title||caption;
 return <View style={r.scroll}>
  <View style={r.rod}/>
  <Text style={r.hear}>HEAR YE · HEAR YE</Text>
  {from?<Text style={r.from} numberOfLines={1}>{clean(from)}</Text>:null}
  <View style={r.framed}>{children}</View>
  {headline?<Text style={r.headline}>{headline}</Text>:null}
  {sub?<Text style={r.sub}>{sub}</Text>:null}
  {lines.slice(0,shown).map((t,i)=><Pop key={i} style={r.line}><Text style={r.lineMark}>✦</Text><Text style={r.lineText}>{t}</Text></Pop>)}
  <View style={[r.rod,{marginTop:'auto'}]}/>
 </View>;
}

// ---------- a sealed letter ----------
export function LetterFrame({from,lines,reacting}:FrameProps){
 const shown=useStagger(lines.length,true,700);
 return <View style={r.letter}>
  <View style={r.letterHead}><Seal name={from||'?'} size={40}/><View style={{flex:1}}><Text style={r.letterFrom}>{clean(from)||'A letter'}</Text><Text style={r.boardWhere}>by raven</Text></View></View>
  {lines.slice(0,shown).map((t,i)=>{const me=/^me:\s*/i.test(t),text=t.replace(/^(me|them):\s*/i,'');
   return <Pop key={i} style={me?r.mine:r.theirs}><Text style={[r.letterText,me&&{fontStyle:'italic',color:SOFT}]}>{me?`You wrote back: ${text}`:text}</Text></Pop>;})}
  {reacting?null:null}
 </View>;
}

const shadow={shadowColor:'#000',shadowOpacity:.45,shadowRadius:18,shadowOffset:{width:0,height:10},elevation:12};
const r=StyleSheet.create({
 seal:{backgroundColor:WAX,borderWidth:2,borderColor:EDGE,alignItems:'center',justifyContent:'center'},
 sealText:{fontFamily:F.display,color:'#F6E7C1'},
 // the crowd
 crowdBox:{flex:1,borderRadius:12,overflow:'hidden',backgroundColor:'#1A120C',borderWidth:4,borderColor:'#6B4A2A',...shadow},
 crowdShadeTop:{position:'absolute',left:0,right:0,top:0,height:80,backgroundColor:'rgba(26,18,12,.45)'},
 crowdShadeBottom:{position:'absolute',left:0,right:0,bottom:0,height:'42%',backgroundColor:'rgba(26,18,12,.38)'},
 crowdTop:{position:'absolute',top:10,left:10,right:10,flexDirection:'row',alignItems:'center',gap:8},
 plate:{flex:1,backgroundColor:'rgba(26,18,12,.8)',borderWidth:1,borderColor:EDGE,borderRadius:4,paddingHorizontal:9,paddingVertical:5},
 plateText:{fontFamily:F.display,fontSize:11.5,color:'#F6E7C1',letterSpacing:.4},
 count:{flexDirection:'row',alignItems:'center',gap:4,backgroundColor:'rgba(26,18,12,.8)',borderRadius:4,paddingHorizontal:8,paddingVertical:5,borderWidth:1,borderColor:'rgba(201,162,74,.5)'},
 countText:{fontFamily:F.caps,fontSize:12,color:'#F6E7C1'},
 crowdBottom:{position:'absolute',left:10,right:10,bottom:10,gap:5},
 shout:{alignSelf:'flex-start',maxWidth:'92%',backgroundColor:'rgba(244,236,216,.94)',borderRadius:4,borderLeftWidth:3,borderLeftColor:WAX,paddingHorizontal:9,paddingVertical:5},
 shoutWho:{fontFamily:F.caps,fontSize:10,color:WAX},
 shoutText:{fontFamily:F.body,fontSize:12.5,color:INK},
 crowdCaption:{fontFamily:F.semi,fontSize:13,lineHeight:17,color:'#F6E7C1',textShadowColor:'rgba(0,0,0,.7)',textShadowRadius:3,marginTop:2},
 crowdFoot:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',gap:8},
 crowdName:{flexShrink:1,fontFamily:F.display,fontSize:14,color:'#F6E7C1',textShadowColor:'rgba(0,0,0,.7)',textShadowRadius:3},
 crowdSub:{fontFamily:F.mono,fontSize:10.5,letterSpacing:1,color:'rgba(246,231,193,.75)'},
 tribute:{flexDirection:'row',alignItems:'center',backgroundColor:'rgba(26,18,12,.8)',borderRadius:4,paddingHorizontal:7,paddingVertical:3},
 coin:{color:'#E9C46A',fontSize:10,marginRight:4},
 tributeText:{fontFamily:F.caps,fontSize:11.5,color:'#E9C46A'},
 // the board
 board:{backgroundColor:PARCH,borderRadius:4,padding:14,paddingTop:16,gap:10,borderWidth:1,borderColor:'#CDBB95',...shadow},
 nail:{position:'absolute',top:5,alignSelf:'center',width:9,height:9,borderRadius:5,backgroundColor:'#5a4a3a',borderWidth:1,borderColor:'#2a2018'},
 boardHead:{flexDirection:'row',alignItems:'center',gap:10},
 boardName:{fontFamily:F.caps,fontSize:15,color:INK},
 boardWhere:{fontFamily:F.body,fontSize:12,fontStyle:'italic',color:SOFT},
 quill:{fontSize:18,color:SOFT},
 boardText:{fontFamily:F.semi,fontSize:16,lineHeight:22,color:INK,minHeight:44},
 painting:{width:'100%',aspectRatio:4/3,borderRadius:2,overflow:'hidden',borderWidth:4,borderColor:'#8a6a3a'},
 boardStats:{flexDirection:'row',gap:16,paddingHorizontal:2},
 stat:{flexDirection:'row',alignItems:'center',gap:4},
 statText:{fontFamily:F.semi,fontSize:12.5,color:SOFT},
 reply:{borderTopWidth:1,borderTopColor:'rgba(60,38,16,.18)',borderStyle:'dashed',paddingTop:7,gap:1},
 replyText:{fontFamily:F.body,fontSize:14,fontStyle:'italic',color:INK},
 replyWho:{fontFamily:F.caps,fontSize:11.5,color:SOFT,alignSelf:'flex-end'},
 // the herald's scroll
 scroll:{flex:1,backgroundColor:PARCH,paddingHorizontal:16,paddingVertical:8,gap:7,borderLeftWidth:1,borderRightWidth:1,borderColor:'#CDBB95',...shadow},
 rod:{height:10,marginHorizontal:-22,borderRadius:5,backgroundColor:'#6B4A2A',borderWidth:1,borderColor:'#3a2612'},
 hear:{fontFamily:F.mono,fontSize:10.5,letterSpacing:2,color:WAX,textAlign:'center',marginTop:4},
 from:{fontFamily:F.display,fontSize:13,color:INK,textAlign:'center'},
 framed:{flex:1,minHeight:120,borderRadius:2,overflow:'hidden',borderWidth:4,borderColor:'#8a6a3a'},
 headline:{fontFamily:F.display,fontSize:17,lineHeight:22,color:INK,textAlign:'center'},
 sub:{fontFamily:F.body,fontSize:13,fontStyle:'italic',color:SOFT,textAlign:'center'},
 line:{flexDirection:'row',gap:6,alignItems:'flex-start'},
 lineMark:{fontSize:11,lineHeight:18,color:WAX},
 lineText:{flex:1,fontFamily:F.semi,fontSize:13,lineHeight:18,color:INK},
 // the letter
 letter:{flex:1,backgroundColor:PARCH,borderRadius:4,padding:18,gap:12,borderWidth:1,borderColor:'#CDBB95',...shadow},
 letterHead:{flexDirection:'row',alignItems:'center',gap:12,paddingBottom:10,borderBottomWidth:1,borderBottomColor:'rgba(60,38,16,.18)'},
 letterFrom:{fontFamily:F.display,fontSize:16,color:INK},
 theirs:{},mine:{paddingLeft:16},
 letterText:{fontFamily:F.body,fontSize:15,lineHeight:21,color:INK},
});
