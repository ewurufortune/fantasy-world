import {useEffect,useMemo,useRef} from 'react';
import {Animated,Easing,StyleSheet,View} from 'react-native';
import Text from '../../CampaignText';
import {LinearGradient} from '../../RoundedLinearGradient';
import {SocialIcon} from '../../SocialChrome';
import {Avatar,Count,Pop,compact,useStagger,useTyped,type FrameProps} from './Chrome';

// Photo frames: one pose struck under the flash, then the picture as it ends up in the world. A magazine cover, a
// tabloid's paparazzi page, a breaking-news graphic, a text thread, a mugshot, a courtroom sketch and a billboard.
// Most paint their own backdrop behind a see-through Stage (children); the paparazzi page and the news inset use the
// room you were in, softened.

const BOLD='BrandBold',SIGN='BrandSignature';
const seeded=(text:string)=>{let v=0;for(const ch of text)v=(v*31+ch.charCodeAt(0))%9973;return ()=>(v=(v*16807+11)%9973)/9973;};
const today=()=>{const d=new Date();return `${d.getMonth()+1}.${d.getDate()}.${String(d.getFullYear()).slice(2)}`;};

/** Drops in with a little bounce once `go` turns on. */
function Stamp({go,delay=0,children,style,rotate='-8deg'}:{go:boolean;delay?:number;children:React.ReactNode;style?:any;rotate?:string}){
 const a=useRef(new Animated.Value(0)).current;
 useEffect(()=>{if(!go){a.setValue(0);return;}Animated.sequence([Animated.delay(delay),Animated.spring(a,{toValue:1,friction:5,tension:140,useNativeDriver:false})]).start();},[go]);
 return <Animated.View style={[style,{opacity:a.interpolate({inputRange:[0,.3,1],outputRange:[0,1,1]}),transform:[{rotate},{scale:a.interpolate({inputRange:[0,1],outputRange:[1.8,1]})}]}]}>{children}</Animated.View>;
}

// ---------- Magazine cover: masthead behind your head, cover lines landing once the shot is taken ----------
const COVER_PAPERS:[string,string][]=[['#ffd9e6','#ff8fb3'],['#d8ecff','#8ab8ff'],['#fff1c9','#ffc35c'],['#e6dcff','#a88bff'],['#d9fff0','#5fd4a8']];
export function MagazineChrome({name,title,sub,lines,reacting,variant,children}:FrameProps){
 const paper=COVER_PAPERS[title.length%COVER_PAPERS.length],ad=variant==='ad',swim=variant==='swim';
 const colors:[string,string]=swim?['#8fe3ff','#ffb98a']:ad?['#1c1a22','#3b3546']:paper;
 const ink=ad?'#fff':'#16101c';
 return <View style={m.cover}>
  <LinearGradient colors={colors} start={{x:.2,y:0}} end={{x:.8,y:1}} style={StyleSheet.absoluteFill}/>
  {swim?<View style={m.swimSea}/>:null}
  <View style={m.mastRow} pointerEvents="none"><Text style={[m.mast,{color:ad?'#fff':'#c4123f'}]} numberOfLines={1} adjustsFontSizeToFit>{title}</Text></View>
  <View style={StyleSheet.absoluteFill}>{children}</View>
  {!ad?<View pointerEvents="none" style={m.issue}><Text style={[m.issueText,{color:ink}]}>{sub}</Text></View>:null}
  {ad?<Stamp go={reacting} rotate="0deg" style={m.adFoot}><Text style={m.adBrand}>{sub}</Text><Text style={m.adLine}>{lines[0]||''}</Text></Stamp>
  :<>
   <View pointerEvents="none" style={m.lines}>{lines.slice(1,4).map((t,i)=><Stamp key={i} go={reacting} delay={180+i*170} rotate="0deg"><Text style={[m.line,{color:ink}]}>{t}</Text></Stamp>)}</View>
   <View pointerEvents="none" style={m.bottom}><Stamp go={reacting} delay={60} rotate="0deg"><Text style={[m.coverName,{color:ink}]} numberOfLines={1} adjustsFontSizeToFit>{name.toUpperCase()}</Text><Text style={[m.coverDek,{color:ink}]}>{lines[0]||''}</Text></Stamp></View>
   <Stamp go={reacting} delay={700} style={m.badge}><Text style={m.badgeText}>THE{'\n'}ISSUE</Text></Stamp>
  </>}
  <View pointerEvents="none" style={m.barcode}>{Array.from({length:18},(_,i)=><View key={i} style={{width:i%3?1:2,height:22,backgroundColor:ink,opacity:.8}}/>)}</View>
 </View>;
}

// ---------- Paparazzi: a long lens through a crowd, a flash, the tabloid strip ----------
export function PaparazziChrome({name,title,sub,lines,reacting,started,variant,children}:FrameProps){
 const best=variant==='bestdressed';
 return <View style={m.tab}>
  <View style={m.tabHead}><Text style={m.tabMast}>{best?'Best Dressed':'Spotted!'}</Text><Text style={m.tabDate}>{today()}</Text></View>
  <View style={m.tabPhoto}>
   {children}
   <View pointerEvents="none" style={m.lensTint}/>
   <LinearGradient pointerEvents="none" colors={['#00000055','transparent','transparent','#00000077']} locations={[0,.25,.7,1]} style={StyleSheet.absoluteFill}/>
   {started?<View pointerEvents="none" style={m.bloom}/>:null}
   {reacting?<Stamp go style={m.excl}><Text style={m.exclText}>{best?'10/10':'EXCLUSIVE'}</Text></Stamp>:null}
   <View pointerEvents="none" style={m.lensInfo}><Text style={m.lensText}>400mm  f/2.8  1/500</Text></View>
  </View>
  <View style={m.tabStrip}>
   <Text style={[m.tabHeadline,!reacting&&{color:'#ffffff55'}]} numberOfLines={2}>{reacting?title:'Photos just in…'}</Text>
   <Text style={m.tabSub} numberOfLines={2}>{reacting?sub:' '}</Text>
   {reacting&&lines[0]?<Pop><Text style={m.tabQuote}>{lines[0]}</Text></Pop>:null}
  </View>
 </View>;
}

// ---------- Breaking news: the network's graphic with your photo inset, the bar and the ticker ----------
// `from` names the station (the weekly showcase's WSVN 7News); the place actions' news stays PNN.
export function NewsChrome({title,sub,lines,reacting,started,children,from}:FrameProps){
 const net=from&&from.length<=14?from:'PNN';
 const ticker=useRef(new Animated.Value(0)).current;
 useEffect(()=>{if(!started)return;const l=Animated.loop(Animated.timing(ticker,{toValue:1,duration:12000,easing:Easing.linear,useNativeDriver:false}));l.start();return()=>l.stop();},[started]);
 const typed=useTyped(title,reacting,60);
 return <View style={m.news}>
  <LinearGradient colors={['#0a2a6b','#06163b']} style={StyleSheet.absoluteFill}/>
  <View pointerEvents="none" style={StyleSheet.absoluteFill}>{Array.from({length:7},(_,i)=><View key={i} style={[m.newsGrid,{top:`${i*16}%`}]}/>)}</View>
  <View style={m.newsTop}><Text style={m.newsNet}>{net}</Text><View style={m.newsLive}><Text style={m.newsLiveText}>LIVE</Text></View><View style={{flex:1}}/><Text style={m.newsClock}>{new Date().toTimeString().slice(0,5)}</Text></View>
  <View style={m.newsInset}><View style={{flex:1,overflow:'hidden'}}>{children}</View></View>
  <View style={m.newsLower}>
   <Stamp go={started} rotate="0deg" style={m.breaking}><Text style={m.breakingText}>BREAKING NEWS</Text></Stamp>
   <View style={m.newsHeadBar}><Text style={m.newsHead} numberOfLines={2}>{reacting?typed:title}</Text></View>
   <View style={m.newsSubBar}><Text style={m.newsSub} numberOfLines={1}>{sub}</Text></View>
   <View style={m.newsTicker}><View style={m.newsTickerTag}><Text style={m.newsTickerTagText}>{net.split(' ')[0]}</Text></View><View style={{flex:1,overflow:'hidden'}}><Animated.Text numberOfLines={1} style={[m.newsTickerText,{transform:[{translateX:ticker.interpolate({inputRange:[0,1],outputRange:[0,-760]})}]}]}>{[...lines,...lines].join('   ◆   ')}</Animated.Text></View></View>
  </View>
 </View>;
}

// ---------- Text thread: their messages land one at a time, typing dots first ----------
function Dots(){
 const a=useRef(new Animated.Value(0)).current;
 useEffect(()=>{const l=Animated.loop(Animated.timing(a,{toValue:3,duration:900,easing:Easing.linear,useNativeDriver:false}));l.start();return()=>l.stop();},[]);
 return <View style={[m.bubble,m.them,{flexDirection:'row',gap:4,paddingVertical:12}]}>{[0,1,2].map(i=><Animated.View key={i} style={[m.dot,{opacity:a.interpolate({inputRange:[0,i,i+.5,i+1,3],outputRange:[.3,.3,1,.3,.3],extrapolate:'clamp'})}]}/>)}</View>;
}
export function TextsChrome({from,lines,progress,reacting,started}:FrameProps){
 const msgs=useMemo(()=>lines.map(l=>{const me=/^me:/.test(l);return {me,text:l.replace(/^(me|them):\s*/,'')};}),[lines]);
 const shown=reacting?msgs.length:started?Math.min(msgs.length,Math.floor(progress*(msgs.length+.4))):0;
 const typing=started&&!reacting&&shown<msgs.length&&!msgs[shown].me;
 return <View style={m.phone}>
  <View style={m.msgHead}>
   <Text style={m.msgBack}>‹</Text>
   <View style={{alignItems:'center',flex:1}}><Avatar name={from} size={38}/><Text style={m.msgFrom} numberOfLines={1}>{from} ›</Text></View>
   <View style={{width:20}}/>
  </View>
  <View style={m.msgBody}>
   <Text style={m.msgDay}>Today {new Date().toTimeString().slice(0,5)}</Text>
   {msgs.slice(0,shown).map((x,i)=><Pop key={i} style={[m.bubble,x.me?m.me:m.them]}><Text style={[m.bubbleText,x.me&&{color:'#fff'}]}>{x.text}</Text>{reacting&&i===msgs.length-1?<View style={[m.tapback,x.me?{left:-10}:{right:-10}]}><Text style={{fontSize:12}}>{x.me?'‼️':'❤️'}</Text></View>:null}</Pop>)}
   {typing?<Dots/>:null}
   {reacting&&msgs[msgs.length-1]?.me?<Text style={m.read}>Read just now</Text>:null}
  </View>
  <View style={m.msgFoot}><View style={m.msgInput}><Text style={m.msgInputText}>iMessage</Text></View></View>
 </View>;
}

// ---------- Mugshot: the height chart, the placard, the flash ----------
export function MugshotChrome({name,title,lines,reacting,started,likes,children}:FrameProps){
 const marks=['6\'6"','6\'3"','6\'0"','5\'9"','5\'6"','5\'3"','5\'0"'];
 const booking=useMemo(()=>{const r=seeded(name);return String(Math.floor(1e6+r()*8.9e6));},[name]);
 return <View style={m.mug}>
  <View style={m.mugPhoto}>
   <LinearGradient colors={['#c9d0d8','#aeb7c2']} style={StyleSheet.absoluteFill}/>
   <View pointerEvents="none" style={StyleSheet.absoluteFill}>{marks.map((t,i)=><View key={t} style={[m.mugLine,{top:`${6+i*14}%`}]}><Text style={m.mugMark}>{t}</Text><View style={m.mugRule}/><Text style={m.mugMark}>{t}</Text></View>)}</View>
   <View style={StyleSheet.absoluteFill}>{children}</View>
   <View pointerEvents="none" style={m.placard}>
    <Text style={m.placardTop}>{title}</Text>
    <Text style={m.placardName} numberOfLines={1}>{name.toUpperCase()}</Text>
    <View style={{flexDirection:'row',justifyContent:'space-between'}}><Text style={m.placardSmall}>{booking}</Text><Text style={m.placardSmall}>{today()}</Text></View>
   </View>
   {started&&!reacting?<View pointerEvents="none" style={m.mugFlash}/>:null}
  </View>
  {reacting?<Pop style={m.mugPost}>
   <View style={{flexDirection:'row',alignItems:'center',gap:8}}><Avatar name="P" size={26}/><Text style={m.mugPostName}>Pop Base <Text style={m.mugPostHandle}>@popbase · now</Text></Text></View>
   <Text style={m.mugPostText}>{lines[0]}</Text>
   <View style={{flexDirection:'row',gap:18}}><View style={m.mugStat}><SocialIcon name="repost" size={15} color="#00ba7c"/><Count from={0} to={likes*.3} go style={m.mugStatText}/></View><View style={m.mugStat}><SocialIcon name="heart" size={15} color="#f91880"/><Count from={0} to={likes} go style={m.mugStatText}/></View></View>
  </Pop>:<View style={m.mugCaption}><Text style={m.mugCaptionText}>BOOKING PHOTO · DO NOT DISTRIBUTE</Text></View>}
 </View>;
}

// ---------- Courtroom sketch: pastel on paper, the bench and the jury drawn around you ----------
function Hatch({seed,area}:{seed:string;area:{left:string;top:string;width:string;height:string}}){
 const strokes=useMemo(()=>{const r=seeded(seed);return Array.from({length:16},()=>({x:r()*100,y:r()*100,w:20+r()*40,c:['#8a5a3c','#c27b5a','#5b6d8a','#a59a7a'][Math.floor(r()*4)]}));},[seed]);
 return <View pointerEvents="none" style={[{position:'absolute',overflow:'hidden'},area as any]}>{strokes.map((s,i)=><View key={i} style={{position:'absolute',left:`${s.x}%`,top:`${s.y}%`,width:s.w,height:2,borderRadius:1,backgroundColor:s.c,opacity:.35,transform:[{rotate:'-32deg'}]}}/>)}</View>;
}
export function SketchChrome({name,title,sub,reacting,children}:FrameProps){
 return <View style={m.sketch}>
  <View style={m.spiral}>{Array.from({length:12},(_,i)=><View key={i} style={m.ring}/>)}</View>
  <View style={m.sheet}>
   <View pointerEvents="none" style={m.bench}><View style={m.benchTop}/><View style={m.seal}><Text style={m.sealText}>⚖</Text></View></View>
   <View pointerEvents="none" style={m.judge}><View style={m.judgeHead}/><View style={m.judgeRobe}/></View>
   <View pointerEvents="none" style={m.jury}>{Array.from({length:8},(_,i)=><View key={i} style={[m.juror,{left:`${(i%4)*24+(i>3?10:0)}%`,top:i>3?34:6,backgroundColor:['#d9a68a','#8a6a5a','#e8c4a0','#6e4c3c'][i%4]}]}/>)}<View style={m.juryRail}/></View>
   <Hatch seed={title} area={{left:'0%',top:'0%',width:'100%',height:'40%'}}/>
   <View style={m.sketchFigure}>{children}</View>
   <View pointerEvents="none" style={m.paperWash}/>
   <Hatch seed={name} area={{left:'0%',top:'70%',width:'100%',height:'30%'}}/>
   <View pointerEvents="none" style={m.sketchFoot}>
    {reacting?<Stamp go rotate="0deg"><Text style={m.sketchCaption} numberOfLines={2}>{sub}</Text></Stamp>:<View/>}
    <Text style={m.signature}>{title}</Text>
   </View>
  </View>
 </View>;
}

// ---------- Billboard: your face over the city at dusk ----------
export function BillboardChrome({name,title,sub,lines,reacting,started,variant,children}:FrameProps){
 const square=variant==='square';
 const towers=useMemo(()=>{const r=seeded(title);return Array.from({length:9},(_,i)=>({x:i*11.5-3+r()*3,w:9+r()*7,h:28+r()*40,lit:Array.from({length:14},()=>r()>.55)}));},[title]);
 const shown=useStagger(Math.min(2,lines.length),reacting,600);
 return <View style={m.bill}>
  <LinearGradient colors={['#1d1446','#6a2c7a','#ff8a5c']} locations={[0,.55,1]} style={StyleSheet.absoluteFill}/>
  <View pointerEvents="none" style={StyleSheet.absoluteFill}>{towers.map((t,i)=><View key={i} style={[m.tower,{left:`${t.x}%`,width:`${t.w}%`,height:`${t.h}%`}]}><View style={m.windows}>{t.lit.map((on,j)=><View key={j} style={[m.window,on&&{backgroundColor:'#ffd98a'}]}/>)}</View></View>)}</View>
  {square?<View pointerEvents="none" style={StyleSheet.absoluteFill}>{[[4,30,22,18],[76,26,20,22],[6,56,18,14],[78,54,18,16]].map(([l,t,w,h],i)=><View key={i} style={[m.sideScreen,{left:`${l}%`,top:`${t}%`,width:`${w}%`,height:`${h}%`}]}><LinearGradient colors={['#ff3d7f','#7a5cff']} style={StyleSheet.absoluteFill}/><Text style={m.sideScreenText} numberOfLines={2}>{i%2?name.toUpperCase():title.toUpperCase()}</Text></View>)}</View>:null}
  <View style={m.board}>
   <View style={m.boardFace}>
    <LinearGradient colors={['#ff3d7f','#ffb03a']} start={{x:0,y:0}} end={{x:1,y:1}} style={StyleSheet.absoluteFill}/>
    <View style={m.boardFigure}>{children}</View>
    <View pointerEvents="none" style={m.boardText}><Text style={m.boardSong} numberOfLines={2} adjustsFontSizeToFit>{title.toUpperCase()}</Text><Text style={m.boardName}>{name}</Text><View style={m.boardOut}><Text style={m.boardOutText}>{sub}</Text></View></View>
    {started&&!reacting?<View pointerEvents="none" style={m.boardGlow}/>:null}
   </View>
   <View style={m.boardLights}>{[0,1,2,3].map(i=><View key={i} style={m.lamp}/>)}</View>
   <View style={m.boardLegs}><View style={m.leg}/><View style={m.leg}/></View>
  </View>
  <View pointerEvents="none" style={m.street}>{[0,1,2,3,4].map(i=><View key={i} style={[m.streak,{top:8+i*7,left:`${i*17}%`,backgroundColor:i%2?'#ff5a5a':'#fff3c4'}]}/>)}</View>
  <View pointerEvents="none" style={m.billPosts}>{lines.slice(0,shown).map((t,i)=><Pop key={i} style={m.billPost}><Text style={m.billPostText}><Text style={{fontWeight:'900'}}>{['nyc.daily','commuter.kai'][i%2]} </Text>{t}</Text></Pop>)}</View>
 </View>;
}

const shadow={shadowColor:'#000',shadowOpacity:.45,shadowRadius:18,shadowOffset:{width:0,height:10},elevation:12};
const m=StyleSheet.create({
 // Magazine
 cover:{flex:1,borderRadius:4,overflow:'hidden',...shadow},
 swimSea:{position:'absolute',left:0,right:0,bottom:0,height:'30%',backgroundColor:'#3fb6d9',opacity:.55},
 mastRow:{position:'absolute',top:10,left:12,right:12,alignItems:'center'},
 mast:{fontFamily:BOLD,fontSize:96,lineHeight:96,letterSpacing:6,textAlign:'center'},
 issue:{position:'absolute',top:100,right:14},
 issueText:{fontSize:9.5,fontWeight:'900',letterSpacing:1.4,textAlign:'right'},
 lines:{position:'absolute',left:14,top:'34%',width:'40%',gap:12},
 line:{fontFamily:BOLD,fontSize:19,lineHeight:20,letterSpacing:.6},
 bottom:{position:'absolute',left:14,right:14,bottom:42},
 coverName:{fontFamily:BOLD,fontSize:58,lineHeight:58,letterSpacing:2},
 coverDek:{fontSize:13,fontWeight:'800',marginTop:2},
 badge:{position:'absolute',right:14,top:'40%',width:64,height:64,borderRadius:32,backgroundColor:'#ffe14d',alignItems:'center',justifyContent:'center'},
 badgeText:{fontFamily:BOLD,fontSize:15,lineHeight:15,textAlign:'center',color:'#16101c'},
 barcode:{position:'absolute',right:14,bottom:12,flexDirection:'row',gap:1.5,backgroundColor:'#ffffffcc',padding:3},
 adFoot:{position:'absolute',left:0,right:0,bottom:34,alignItems:'center'},
 adBrand:{color:'#fff',fontFamily:BOLD,fontSize:44,letterSpacing:10},
 adLine:{color:'#ffffffcc',fontSize:12,fontWeight:'700',letterSpacing:3,textTransform:'uppercase'},
 // Paparazzi
 tab:{flex:1,backgroundColor:'#fff',borderRadius:4,overflow:'hidden',...shadow},
 tabHead:{flexDirection:'row',alignItems:'flex-end',justifyContent:'space-between',backgroundColor:'#e3122b',paddingHorizontal:12,paddingVertical:6},
 tabMast:{color:'#ffe14d',fontFamily:BOLD,fontSize:40,lineHeight:40,letterSpacing:2,fontStyle:'italic'},
 tabDate:{color:'#fff',fontSize:11,fontWeight:'900',marginBottom:5},
 tabPhoto:{flex:1,backgroundColor:'#111',overflow:'hidden'},
 lensTint:{position:'absolute',top:0,left:0,right:0,bottom:0,backgroundColor:'rgba(255,214,150,.08)'},
 bloom:{position:'absolute',top:'8%',right:'12%',width:70,height:70,borderRadius:35,backgroundColor:'#fff',opacity:.18},
 excl:{position:'absolute',top:12,right:10,backgroundColor:'#ffe14d',borderWidth:3,borderColor:'#e3122b',paddingHorizontal:9,paddingVertical:3},
 exclText:{color:'#e3122b',fontFamily:BOLD,fontSize:22,letterSpacing:1.5},
 lensInfo:{position:'absolute',left:10,top:10},
 lensText:{color:'#ffffffaa',fontSize:9.5,fontWeight:'800',letterSpacing:.8},
 tabStrip:{backgroundColor:'#111',paddingHorizontal:12,paddingVertical:10,gap:3,minHeight:96},
 tabHeadline:{color:'#ffe14d',fontFamily:BOLD,fontSize:27,lineHeight:28,letterSpacing:.8},
 tabSub:{color:'#fff',fontSize:12.5,fontWeight:'700'},
 tabQuote:{color:'#ff9db0',fontSize:12,fontStyle:'italic',marginTop:2},
 // News
 news:{flex:1,borderRadius:6,overflow:'hidden',borderWidth:2,borderColor:'#0f1d3d',...shadow},
 newsGrid:{position:'absolute',left:0,right:0,height:StyleSheet.hairlineWidth,backgroundColor:'rgba(120,170,255,.18)'},
 newsTop:{flexDirection:'row',alignItems:'center',gap:8,padding:10},
 newsNet:{color:'#fff',fontFamily:BOLD,fontSize:24,letterSpacing:2},
 newsLive:{backgroundColor:'#e3122b',paddingHorizontal:6,paddingVertical:1,borderRadius:2},
 newsLiveText:{color:'#fff',fontFamily:BOLD,fontSize:14,letterSpacing:1.5},
 newsClock:{color:'#cfe0ff',fontWeight:'800',fontSize:12,fontVariant:['tabular-nums']},
 newsInset:{flex:1,marginHorizontal:'9%',marginBottom:10,borderWidth:3,borderColor:'#fff',backgroundColor:'#000',transform:[{rotate:'-1.2deg'}]},
 newsLower:{},
 breaking:{alignSelf:'flex-start',backgroundColor:'#e3122b',paddingHorizontal:10,paddingVertical:3,marginLeft:10},
 breakingText:{color:'#fff',fontFamily:BOLD,fontSize:19,letterSpacing:2},
 newsHeadBar:{backgroundColor:'#fff',paddingHorizontal:12,paddingVertical:6,minHeight:56,justifyContent:'center'},
 newsHead:{color:'#0a1838',fontFamily:BOLD,fontSize:24,lineHeight:25,letterSpacing:.5},
 newsSubBar:{backgroundColor:'#0f2a5c',paddingHorizontal:12,paddingVertical:4},
 newsSub:{color:'#dbe7ff',fontSize:11.5,fontWeight:'800'},
 newsTicker:{flexDirection:'row',height:22,backgroundColor:'#ffcc00'},
 newsTickerTag:{backgroundColor:'#e3122b',paddingHorizontal:8,justifyContent:'center'},
 newsTickerTagText:{color:'#fff',fontFamily:BOLD,fontSize:14,letterSpacing:1},
 newsTickerText:{color:'#111',fontSize:11.5,fontWeight:'800',lineHeight:22,paddingLeft:8,width:1500},
 // Texts
 phone:{flex:1,borderRadius:28,overflow:'hidden',backgroundColor:'#fff',borderWidth:6,borderColor:'#141414',...shadow},
 msgHead:{flexDirection:'row',alignItems:'center',paddingHorizontal:12,paddingTop:14,paddingBottom:8,backgroundColor:'#f6f6f8',borderBottomWidth:StyleSheet.hairlineWidth,borderBottomColor:'#d6d6da'},
 msgBack:{color:'#0a84ff',fontSize:30,lineHeight:30,width:20},
 msgFrom:{color:'#111',fontSize:12,fontWeight:'600',marginTop:3},
 msgBody:{flex:1,paddingHorizontal:12,paddingTop:10,gap:6},
 msgDay:{alignSelf:'center',color:'#8e8e93',fontSize:11,fontWeight:'600',marginBottom:4},
 bubble:{maxWidth:'78%',borderRadius:18,paddingHorizontal:13,paddingVertical:8},
 them:{alignSelf:'flex-start',backgroundColor:'#e9e9eb',borderBottomLeftRadius:5},
 me:{alignSelf:'flex-end',backgroundColor:'#0a84ff',borderBottomRightRadius:5},
 bubbleText:{color:'#111',fontSize:14.5,lineHeight:19},
 dot:{width:7,height:7,borderRadius:4,backgroundColor:'#8e8e93'},
 tapback:{position:'absolute',top:-12,backgroundColor:'#e9e9eb',borderRadius:12,borderWidth:2,borderColor:'#fff',paddingHorizontal:4,paddingVertical:1},
 read:{alignSelf:'flex-end',color:'#8e8e93',fontSize:10.5,fontWeight:'600'},
 msgFoot:{padding:10},
 msgInput:{borderWidth:1,borderColor:'#d6d6da',borderRadius:18,paddingHorizontal:14,paddingVertical:8},
 msgInputText:{color:'#b0b0b5',fontSize:14},
 // Mugshot
 mug:{flex:1,backgroundColor:'#f2efe6',borderRadius:4,padding:10,gap:8,...shadow},
 mugPhoto:{flex:1,overflow:'hidden',borderWidth:1,borderColor:'#9a9488'},
 mugLine:{position:'absolute',left:0,right:0,flexDirection:'row',alignItems:'center',gap:6,paddingHorizontal:6},
 mugMark:{color:'#4a525c',fontSize:10,fontWeight:'900'},
 mugRule:{flex:1,height:1.5,backgroundColor:'#59626d'},
 placard:{position:'absolute',left:'22%',right:'22%',bottom:'6%',backgroundColor:'#16181b',borderWidth:2,borderColor:'#d8d8d8',paddingHorizontal:8,paddingVertical:5,gap:1},
 placardTop:{color:'#d8d8d8',fontSize:9,fontWeight:'900',letterSpacing:1.5,textAlign:'center'},
 placardName:{color:'#fff',fontFamily:BOLD,fontSize:22,letterSpacing:1.5,textAlign:'center'},
 placardSmall:{color:'#d8d8d8',fontSize:9.5,fontWeight:'800',fontVariant:['tabular-nums']},
 mugFlash:{position:'absolute',top:0,left:0,right:0,bottom:0,backgroundColor:'rgba(255,255,255,.06)'},
 mugCaption:{alignItems:'center',paddingVertical:4},
 mugCaptionText:{color:'#7a7466',fontSize:10,fontWeight:'900',letterSpacing:1.6},
 mugPost:{backgroundColor:'#000',borderRadius:12,padding:10,gap:6},
 mugPostName:{color:'#e7e9ea',fontWeight:'900',fontSize:13},
 mugPostHandle:{color:'#71767b',fontWeight:'400'},
 mugPostText:{color:'#e7e9ea',fontSize:13.5,lineHeight:18},
 mugStat:{flexDirection:'row',alignItems:'center',gap:5},
 mugStatText:{color:'#71767b',fontSize:12},
 // Sketch
 sketch:{flex:1,backgroundColor:'#efe6d2',borderRadius:6,overflow:'hidden',...shadow},
 spiral:{height:16,flexDirection:'row',justifyContent:'space-around',alignItems:'center',backgroundColor:'#d9cdb2'},
 ring:{width:8,height:14,borderRadius:4,borderWidth:2,borderColor:'#6b6b6b',marginTop:-6},
 sheet:{flex:1,margin:8,backgroundColor:'#f7f0df',overflow:'hidden'},
 bench:{position:'absolute',right:'4%',top:'10%',width:'38%',height:'34%'},
 benchTop:{position:'absolute',left:0,right:0,bottom:0,height:'62%',backgroundColor:'#9c6b4a',opacity:.55,borderTopWidth:4,borderTopColor:'#6e4630'},
 seal:{position:'absolute',left:'38%',bottom:'14%',width:30,height:30,borderRadius:15,borderWidth:2,borderColor:'#c9a14a',alignItems:'center',justifyContent:'center'},
 sealText:{color:'#8a6a2a',fontSize:15},
 judge:{position:'absolute',right:'14%',top:'2%',width:'16%',height:'20%',alignItems:'center'},
 judgeHead:{width:24,height:26,borderRadius:13,backgroundColor:'#d9a68a',opacity:.75},
 judgeRobe:{width:'100%',flex:1,backgroundColor:'#2b2b33',opacity:.6,borderTopLeftRadius:18,borderTopRightRadius:18},
 jury:{position:'absolute',left:'3%',top:'14%',width:'34%',height:'34%'},
 juror:{position:'absolute',width:20,height:22,borderRadius:11,opacity:.6},
 juryRail:{position:'absolute',left:0,right:0,top:'62%',height:'38%',backgroundColor:'#9c6b4a',opacity:.45,borderTopWidth:3,borderTopColor:'#6e4630'},
 sketchFigure:{position:'absolute',left:'18%',right:'18%',top:'6%',bottom:0},
 paperWash:{position:'absolute',top:0,left:0,right:0,bottom:0,backgroundColor:'rgba(247,240,223,.22)'},
 sketchFoot:{position:'absolute',left:10,right:10,bottom:8,flexDirection:'row',alignItems:'flex-end',justifyContent:'space-between',gap:8},
 sketchCaption:{color:'#3d3326',fontSize:12,fontWeight:'700',fontStyle:'italic',maxWidth:'70%',backgroundColor:'rgba(247,240,223,.8)',padding:3},
 signature:{color:'#5a4632',fontFamily:SIGN,fontSize:26},
 // Billboard
 bill:{flex:1,borderRadius:18,overflow:'hidden',...shadow},
 tower:{position:'absolute',bottom:'14%',backgroundColor:'#140f2c',padding:4},
 windows:{flexDirection:'row',flexWrap:'wrap',gap:4},
 window:{width:5,height:6,backgroundColor:'#2a2350'},
 sideScreen:{position:'absolute',borderWidth:2,borderColor:'#111',alignItems:'center',justifyContent:'center',overflow:'hidden'},
 sideScreenText:{color:'#fff',fontFamily:BOLD,fontSize:14,letterSpacing:1,textAlign:'center',paddingHorizontal:2},
 board:{position:'absolute',left:'14%',right:'14%',top:'9%',height:'54%',alignItems:'center'},
 boardFace:{width:'100%',flex:1,borderWidth:5,borderColor:'#1c1c22',overflow:'hidden',backgroundColor:'#000'},
 boardFigure:{position:'absolute',left:'38%',right:'-6%',top:0,bottom:0},
 boardText:{position:'absolute',left:10,top:10,bottom:10,width:'52%',justifyContent:'center',gap:2},
 boardSong:{color:'#fff',fontFamily:BOLD,fontSize:40,lineHeight:40,letterSpacing:1,textShadowColor:'#0006',textShadowRadius:6},
 boardName:{color:'#fff',fontSize:14,fontWeight:'900'},
 boardOut:{alignSelf:'flex-start',backgroundColor:'#111',paddingHorizontal:7,paddingVertical:2,marginTop:4},
 boardOutText:{color:'#fff',fontSize:10.5,fontWeight:'900',letterSpacing:1.2,textTransform:'uppercase'},
 boardGlow:{position:'absolute',top:0,left:0,right:0,bottom:0,backgroundColor:'rgba(255,255,255,.05)'},
 boardLights:{position:'absolute',top:-8,left:'10%',right:'10%',flexDirection:'row',justifyContent:'space-between'},
 lamp:{width:16,height:8,borderRadius:3,backgroundColor:'#2b2b33',borderBottomWidth:3,borderBottomColor:'#fff6c9'},
 boardLegs:{flexDirection:'row',justifyContent:'space-between',width:'60%',height:40},
 leg:{width:8,height:'100%',backgroundColor:'#1c1c22'},
 street:{position:'absolute',left:0,right:0,bottom:0,height:'14%',backgroundColor:'#0d0a1e'},
 streak:{position:'absolute',width:'30%',height:2,borderRadius:1,opacity:.8},
 billPosts:{position:'absolute',left:10,right:10,bottom:'16%',gap:6},
 billPost:{backgroundColor:'rgba(10,8,22,.82)',borderRadius:12,paddingHorizontal:10,paddingVertical:7},
 billPostText:{color:'#fff',fontSize:12.5},
});
export {compact};
