import {useEffect,useMemo,useRef} from 'react';
import {Animated,Easing,StyleSheet,View} from 'react-native';
import Text from '../../CampaignText';
import {LinearGradient} from '../../RoundedLinearGradient';
import {SocialIcon} from '../../SocialChrome';
import {Avatar,Count,Pop,compact,useStagger,useTyped,type FrameProps} from './Chrome';

// Frames where the character keeps moving inside: YouTube, a livestream, a fan's phone at a show, the studio's booth
// camera, a TV broadcast, a video podcast or radio show, the director's monitor on a film set, an ad, and the red carpet.
// Each takes the picture (a Stage) as children; the words come from the frame's plan, written the way the world
// would write them.

const BOLD='BrandBold',SIGN='BrandSignature';
const pad=(n:number)=>String(Math.floor(n)).padStart(2,'0');
const clock=(sec:number)=>`${Math.floor(sec/60)}:${pad(sec%60)}`;
const timecode=(sec:number)=>`00:${pad(sec/60)}:${pad(sec%60)}:${pad((sec*24)%24)}`;
const seeded=(text:string)=>{let v=0;for(const ch of text)v=(v*31+ch.charCodeAt(0))%9973;return ()=>(v=(v*16807+11)%9973)/9973;};

/** A dot that blinks while `on`. */
function Blink({on,style}:{on:boolean;style:any}){
 const a=useRef(new Animated.Value(1)).current;
 useEffect(()=>{if(!on){a.setValue(1);return;}const l=Animated.loop(Animated.sequence([Animated.timing(a,{toValue:.2,duration:500,useNativeDriver:false}),Animated.timing(a,{toValue:1,duration:500,useNativeDriver:false})]));l.start();return()=>l.stop();},[on]);
 return <Animated.View style={[style,{opacity:a}]}/>;
}
/** Slides in from `from` once `go` turns on. */
function Slide({go,from={x:0,y:20},delay=0,children,style}:{go:boolean;from?:{x:number;y:number};delay?:number;children:React.ReactNode;style?:any}){
 const a=useRef(new Animated.Value(0)).current;
 useEffect(()=>{if(!go){a.setValue(0);return;}Animated.timing(a,{toValue:1,duration:420,delay,easing:Easing.out(Easing.cubic),useNativeDriver:false}).start();},[go]);
 return <Animated.View style={[style,{opacity:a,transform:[{translateX:a.interpolate({inputRange:[0,1],outputRange:[from.x,0]})},{translateY:a.interpolate({inputRange:[0,1],outputRange:[from.y,0]})}]}]}>{children}</Animated.View>;
}
/** Bars of a waveform, filled up to `progress`. */
function Waveform({seed,progress,bars=48,color,dim,height=34}:{seed:string;progress:number;bars?:number;color:string;dim:string;height?:number}){
 const hs=useMemo(()=>{const r=seeded(seed);return Array.from({length:bars},(_,i)=>.18+.82*Math.abs(Math.sin(i*.55+r()*2))*(.55+r()*.45));},[seed,bars]);
 return <View style={{flexDirection:'row',alignItems:'center',height,gap:2}}>{hs.map((h,i)=><View key={i} style={{flex:1,height:height*h,borderRadius:2,backgroundColor:i/bars<=progress?color:dim}}/>)}</View>;
}
/** A level meter that jumps while `on`. */
function Meter({on,seed}:{on:boolean;seed:number}){
 const a=useRef(new Animated.Value(.1)).current;
 useEffect(()=>{
  if(!on){Animated.timing(a,{toValue:.08,duration:300,useNativeDriver:false}).start();return;}
  let alive=true,k=seed;const step=()=>{if(!alive)return;k=(k*16807+7)%9973;Animated.timing(a,{toValue:.45+(k%55)/100,duration:110,useNativeDriver:false}).start(step);};step();
  return()=>{alive=false;};
 },[on]);
 return <View style={v.meter}><LinearGradient colors={['#ff4d4d','#ffd23f','#3ee07a','#3ee07a']} locations={[0,.18,.42,1]} style={StyleSheet.absoluteFill}/><Animated.View style={[v.meterCover,{height:a.interpolate({inputRange:[0,1],outputRange:['100%','0%']})}]}/></View>;
}

// ---------- YouTube: the player on top, the title, channel and comments under it ----------
export function YouTubeChrome({name,title,sub,comments,views,likes,replies,progress,reacting,started,clip,variant,children}:FrameProps){
 const shown=useStagger(Math.min(2,comments.length),reacting,520);
 const premiere=variant==='premiere',trailer=variant==='trailer';
 const len=Math.max(clip,premiere||trailer?150:200);
 return <View style={v.yt}>
  <View style={v.ytPlayer}>
   {children}
   {premiere?<View pointerEvents="none" style={v.ytPremiere}><Text style={v.ytPremiereText}>PREMIERE</Text></View>:null}
   {trailer&&reacting?<Pop style={v.ytEndCard}><LinearGradient colors={['#000000ee','#170a26f2']} style={StyleSheet.absoluteFill}/><Text style={v.ytEndKicker}>A FILM ABOUT</Text><Text style={v.ytEndTitle}>{name.toUpperCase()}</Text><Text style={v.ytEndSub}>{sub}</Text></Pop>:null}
   <View pointerEvents="none" style={v.ytTime}><Text style={v.ytTimeText}>{clock(progress*clip)} / {clock(len)}</Text></View>
   <View pointerEvents="none" style={v.ytBar}><View style={[v.ytBarFill,{width:`${Math.max(1,progress*clip/len*100)}%`}]}/><View style={[v.ytKnob,{left:`${Math.max(1,progress*clip/len*100)}%`}]}/></View>
  </View>
  <View style={v.ytBody}>
   <Text style={v.ytTitle} numberOfLines={2}>{title}</Text>
   <View style={{flexDirection:'row',gap:4}}><Count from={views*(premiere?.002:.01)} to={views} go={reacting} style={v.ytMeta}/><Text style={v.ytMeta}>{premiere&&!reacting?'waiting':'views'} · {started?'just now':'premieres soon'}</Text></View>
   <View style={v.ytChannel}>
    <Avatar name={name} size={32}/>
    <View style={{flex:1}}><Text style={v.ytChannelName}>{name} <Text style={v.ytCheck}>✓</Text></Text><Text style={v.ytMeta}>{compact(views*.4)} subscribers</Text></View>
    <View style={[v.ytSub,reacting&&v.ytSubbed]}><Text style={[v.ytSubText,reacting&&{color:'#f1f1f1'}]}>{reacting?'Subscribed':'Subscribe'}</Text></View>
   </View>
   <View style={v.ytActions}>
    <View style={v.ytAction}><Text style={v.ytIcon}>👍</Text><Count from={likes*.02} to={likes} go={reacting} style={v.ytActionText}/></View>
    <View style={v.ytAction}><Text style={v.ytIcon}>💬</Text><Count from={0} to={replies} go={reacting} style={v.ytActionText}/></View>
    <View style={v.ytAction}><SocialIcon name="share" size={17} color="#f1f1f1"/><Text style={v.ytActionText}>Share</Text></View>
   </View>
   <View style={v.ytComments}>
    {comments.slice(0,shown).map((t,i)=><Pop key={i} style={v.ytComment}><Avatar name={['m','j','k'][i%3]} size={22}/><View style={{flex:1}}><Text style={v.ytCommentName}>@{['melodymaven','jaydenlistens','kiki.loops'][i%3]}</Text><Text style={v.ytCommentText}>{t}</Text></View></Pop>)}
   </View>
  </View>
 </View>;
}

// ---------- Livestream: LIVE badge, viewers climbing, chat scrolling up, hearts floating ----------
function Heart({delay,x,color}:{delay:number;x:number;color:string}){
 const a=useRef(new Animated.Value(0)).current;
 useEffect(()=>{const l=Animated.loop(Animated.sequence([Animated.delay(delay),Animated.timing(a,{toValue:1,duration:2400,easing:Easing.out(Easing.quad),useNativeDriver:false}),Animated.timing(a,{toValue:0,duration:0,useNativeDriver:false})]));l.start();return()=>l.stop();},[]);
 return <Animated.Text style={{position:'absolute',bottom:0,right:x,fontSize:22,color,opacity:a.interpolate({inputRange:[0,.15,.8,1],outputRange:[0,1,.9,0]}),transform:[{translateY:a.interpolate({inputRange:[0,1],outputRange:[0,-190]})},{translateX:a.interpolate({inputRange:[0,.3,.6,1],outputRange:[0,-10,8,-4]})},{scale:a.interpolate({inputRange:[0,.2,1],outputRange:[.4,1.1,.9]})}]}}>♥</Animated.Text>;
}
const CHATTERS=['lunaa.x','its_marcus','nightowl','popdaily','vibecheck','sara.h','jay.p','user8812','kiki.loops'];
export function LiveChrome({name,handle,caption,comments,views,progress,started,reacting,children,variant,source}:FrameProps){
 // Your own stream says where it's on: Twitch purple or YouTube red (stream-plans.ts sets `source`).
 const on=source?.platform==='youtube'?{name:'YouTube',color:'#FF0000'}:source?.platform==='twitch'?{name:'Twitch',color:'#9146FF'}:null;
 // A streamer's own stream (variant 'stream') has its chat written for exactly what they're doing; a singer's gets the fan lines.
 const chat=useMemo(()=>variant==='stream'?[...comments,'HIIII 👋','first!!']:[...comments,'HIIII 👋','omg it\'s actually live','first!!','say hi to me pls','the voice live is insane','sing the new one!!'],[comments,variant]);
 const shown=Math.min(chat.length,Math.floor(progress*chat.length*1.1));
 const watching=Math.max(12,Math.round(views*.004))*(.08+.92*progress)|0;
 return <View style={v.phone}>
  {children}
  <LinearGradient pointerEvents="none" colors={['#00000066','transparent']} style={v.liveTopShade}/>
  <LinearGradient pointerEvents="none" colors={['transparent','#000000aa']} style={v.liveBottomShade}/>
  <View pointerEvents="none" style={v.liveHead}>
   <Avatar name={name} size={32} ring/>
   <View style={{flex:1}}><Text style={v.liveName} numberOfLines={1}>{handle.replace(/^@/,'')}</Text><Text style={v.liveCaption} numberOfLines={1}>{caption}</Text></View>
   {on?<View style={[v.liveBadge,{backgroundColor:on.color}]}><Text style={v.liveBadgeText}>{on.name.toUpperCase()}</Text></View>:null}
   <View style={v.liveBadge}><Text style={v.liveBadgeText}>LIVE</Text></View>
   <View style={v.liveViewers}><Text style={v.liveViewersText}>👁 {compact(watching)}</Text></View>
  </View>
  <View pointerEvents="none" style={v.liveChat}>
   {chat.slice(Math.max(0,shown-5),shown).map((t,i,arr)=><Pop key={shown-arr.length+i} style={v.liveLine}><Text style={v.liveLineName}>{CHATTERS[(shown-arr.length+i)%CHATTERS.length]}</Text><Text style={v.liveLineText}>{t}</Text></Pop>)}
   {reacting?<Pop style={[v.liveLine,{backgroundColor:'rgba(255,45,85,.85)'}]}><Text style={[v.liveLineText,{fontWeight:'900'}]}>🎉 {compact(watching*6)} people joined this live</Text></Pop>:null}
  </View>
  {started?<View pointerEvents="none" style={v.liveHearts}>{[0,1,2,3,4,5].map(i=><Heart key={i} delay={i*420} x={(i%3)*10} color={['#ff3b5c','#ff8ad8','#ffd23f'][i%3]}/>)}</View>:null}
  <View pointerEvents="none" style={v.liveFoot}><View style={v.liveInput}><Text style={v.liveInputText}>Add comment…</Text></View><Text style={{fontSize:22}}>🎁</Text><SocialIcon name="heart" size={26} color="#ff3b5c"/></View>
 </View>;
}

// ---------- Fan-cam: a fan's phone held up over the crowd, shaking, screaming captions ----------
export function FanCamChrome({caption,comments,likes,progress,started,reacting,lines,children}:FrameProps){
 const shake=useRef(new Animated.Value(0)).current;
 useEffect(()=>{if(!started||reacting){shake.setValue(0);return;}const l=Animated.loop(Animated.sequence([Animated.timing(shake,{toValue:1,duration:170,useNativeDriver:false}),Animated.timing(shake,{toValue:-1,duration:230,useNativeDriver:false}),Animated.timing(shake,{toValue:.4,duration:190,useNativeDriver:false}),Animated.timing(shake,{toValue:0,duration:160,useNativeDriver:false})]));l.start();return()=>l.stop();},[started,reacting]);
 const screams=lines.length?lines:['I\'M SHAKING','THE VOCALS','I CAN\'T BREATHE'];
 const at=Math.min(screams.length-1,Math.floor(progress*screams.length*.999));
 return <View style={v.phone}>
  <Animated.View style={{flex:1,transform:[{scale:1.08},{translateX:shake.interpolate({inputRange:[-1,1],outputRange:[-3,3]})},{translateY:shake.interpolate({inputRange:[-1,1],outputRange:[2,-2]})},{rotate:shake.interpolate({inputRange:[-1,1],outputRange:['-.6deg','.6deg']})}]}}>{children}</Animated.View>
  <View pointerEvents="none" style={v.fcCorners}>{[[0,0],[1,0],[0,1],[1,1]].map(([x,y],i)=><View key={i} style={[v.fcCorner,{[x?'right':'left']:0,[y?'bottom':'top']:0,borderLeftWidth:x?0:2,borderRightWidth:x?2:0,borderTopWidth:y?0:2,borderBottomWidth:y?2:0}]}/>)}</View>
  <View pointerEvents="none" style={v.fcTop}><Blink on={started&&!reacting} style={v.recDot}/><Text style={v.fcRec}>{timecode(progress*20).slice(3,8)}</Text><View style={{flex:1}}/><Text style={v.fcSpec}>4K · 60</Text></View>
  {started&&!reacting?<View pointerEvents="none" style={v.fcScream}><Pop key={at}><Text style={[v.fcScreamText,{transform:[{rotate:at%2?'3deg':'-4deg'}]}]}>{screams[at]}</Text></Pop></View>:null}
  <View pointerEvents="none" style={v.fcZoom}><Text style={v.fcZoomText}>{reacting?'1×':'3×'}</Text></View>
  {reacting?<Slide go style={v.fcPost}><Text style={v.fcPostName}>@{['frontrowfiona','barricade.babe','sectionb_sam'][caption.length%3]}</Text><Text style={v.fcPostText} numberOfLines={2}>{caption}</Text><View style={{flexDirection:'row',gap:14,marginTop:4}}><View style={v.fcStat}><SocialIcon name="heart" size={16} color="#ff2d55"/><Count from={likes*.05} to={likes} go style={v.fcStatText}/></View><Text style={v.fcStatText} numberOfLines={1}>💬 {comments[0]}</Text></View></Slide>:null}
 </View>;
}

// ---------- Studio session cam: the booth glass, REC, timecode, the waveform and meters ----------
export function StudioChrome({title,sub,comments,progress,started,reacting,clip,children}:FrameProps){
 const live=started&&!reacting;
 return <View style={v.studio}>
  <View style={v.studioCam}>
   {children}
   <View pointerEvents="none" style={v.glass}>{[0,1,2].map(i=><View key={i} style={[v.glassStreak,{left:`${18+i*24}%`,width:i===1?34:16}]}/>)}</View>
   <View pointerEvents="none" style={v.studioTag}><Blink on={live} style={v.recDot}/><Text style={v.studioTagText}>{live?'REC':reacting?'STOP':'STBY'}</Text></View>
   <View pointerEvents="none" style={v.studioCamName}><Text style={v.studioCamText}>CAM 2 · BOOTH</Text></View>
   <View pointerEvents="none" style={v.studioTc}><Text style={v.studioTcText}>{timecode(progress*clip)}</Text></View>
   {reacting?<Pop style={v.talkback}><Text style={v.talkbackWho}>CONTROL ROOM</Text><Text style={v.talkbackText}>{comments[0]}</Text></Pop>:null}
  </View>
  <View style={v.console}>
   <View style={v.consoleHead}><Text style={v.consoleTrack} numberOfLines={1}>{title}</Text><Text style={v.consoleSub}>{sub}</Text></View>
   <View style={{flexDirection:'row',gap:10,alignItems:'center'}}>
    <View style={{flex:1,gap:6}}>
     <Waveform seed={title} progress={progress} color="#ff5fa8" dim="#3a2f4a"/>
     <Waveform seed={title+'b'} progress={progress} color="#7e7cff" dim="#2c2b44" height={18} bars={60}/>
    </View>
    <View style={{flexDirection:'row',gap:3}}><Meter on={live} seed={3}/><Meter on={live} seed={7}/></View>
   </View>
   <View style={v.transport}>
    <View style={[v.tBtn,live&&{backgroundColor:'#ff3b4f'}]}><View style={v.tRec}/></View>
    <View style={v.tBtn}><View style={v.tPlay}/></View>
    <View style={v.tBtn}><View style={v.tStop}/></View>
    <View style={{flex:1}}/>
    <Text style={v.consoleMeta}>96 BPM · 48 kHz</Text>
   </View>
  </View>
 </View>;
}

// ---------- TV: a broadcast with a channel bug, LIVE, a name strip and a ticker; also the arena's big screen ----------
export function TVChrome({name,title,sub,lines,comments,started,reacting,progress,variant,children}:FrameProps){
 const big=variant==='bigscreen',confessional=variant==='confessional',awards=variant==='awards';
 const shown=useStagger(Math.min(2,comments.length),reacting,560);
 const ticker=useRef(new Animated.Value(0)).current;
 useEffect(()=>{if(!started)return;const l=Animated.loop(Animated.timing(ticker,{toValue:1,duration:14000,easing:Easing.linear,useNativeDriver:false}));l.start();return()=>l.stop();},[started]);
 const tag=variant==='rehearsal'?'REHEARSAL':confessional?null:big?null:'LIVE';
 return <View style={v.tvWrap}>
  <View style={[v.tvSet,big&&v.bigSet]}>
   <View style={v.tvScreen}>
    {big?<Stands/>:null}
    {children}
    {big?<View pointerEvents="none" style={v.ledGrid}/>:null}
    {big?<View pointerEvents="none" style={v.bigTop}><Text style={v.bigTopText}>FAN CAM</Text></View>:null}
    {tag?<View pointerEvents="none" style={[v.tvLive,tag!=='LIVE'&&{backgroundColor:'#2d6cdf'}]}><Text style={v.tvLiveText}>{tag}</Text></View>:null}
    {!big&&!confessional?<View pointerEvents="none" style={v.tvBug}><Text style={v.tvBugText} numberOfLines={1}>{title}</Text></View>:null}
    <Slide go={started} delay={700} from={{x:-40,y:0}} style={[v.tvStrip,confessional&&v.confStrip,awards&&v.awardStrip,big&&v.bigStrip]}>
     <Text style={[v.tvStripName,awards&&{color:'#2a1d05'},(confessional||big)&&{color:'#1b1b1b'}]} numberOfLines={1}>{(big?(reacting?'WE SEE YOU, ':'')+name:name).toUpperCase()}</Text>
     <Text style={[v.tvStripSub,awards&&{color:'#4a3810'},confessional&&{color:'#444'},big&&{color:'#3a2f00'}]} numberOfLines={1}>{sub}</Text>
    </Slide>
    {!big&&!confessional&&lines.length?<View pointerEvents="none" style={v.tvTicker}>
     <View style={v.tvTickerTag}><Text style={v.tvTickerTagText}>{awards?'TONIGHT':'NEXT'}</Text></View>
     <View style={{flex:1,overflow:'hidden'}}><Animated.Text numberOfLines={1} style={[v.tvTickerText,{transform:[{translateX:ticker.interpolate({inputRange:[0,1],outputRange:[0,-700]})}]}]}>{[...lines,...lines].join('   •   ')}</Animated.Text></View>
    </View>:null}
    <View pointerEvents="none" style={v.tvScan}/>
   </View>
   <View style={v.tvChin}><Text style={v.tvBrand}>{big?'':'POPVISION'}</Text><View style={[v.tvLed,started&&{backgroundColor:'#ff3b3b'}]}/></View>
  </View>
  {!big?<View style={v.tvStand}><View style={v.tvNeck}/><View style={v.tvFoot}/></View>:null}
  <View style={v.trend}>
   <Text style={v.trendHead}>Trending · {big?title:'#'+(title||name).replace(/[^A-Za-z0-9]/g,'')}</Text>
   {comments.slice(0,shown).map((t,i)=><Pop key={i} style={v.trendRow}><Avatar name={['t','p','l'][i%3]} size={22}/><Text style={v.trendText} numberOfLines={2}><Text style={{fontWeight:'900'}}>{['tv.addict','popculturebae','lena'][i%3]} </Text>{t}</Text></Pop>)}
  </View>
 </View>;
}

/** The stadium behind you on the big screen: rows of seats and the crowd in them. */
function Stands(){
 const rows=useMemo(()=>{const r=seeded('stands');return Array.from({length:9},(_,i)=>Array.from({length:26},()=>['#c0392b','#f1c40f','#ecf0f1','#2c3e50','#e67e22','#8e44ad'][Math.floor(r()*6)]));},[]);
 return <View pointerEvents="none" style={StyleSheet.absoluteFill}>
  <LinearGradient colors={['#0b1630','#1d2b52']} style={StyleSheet.absoluteFill}/>
  {rows.map((row,i)=><View key={i} style={{position:'absolute',left:0,right:0,top:`${i*11.5}%`,height:'11.5%',flexDirection:'row',justifyContent:'space-around',alignItems:'flex-end',borderBottomWidth:2,borderBottomColor:'#0a1022',backgroundColor:i%2?'#26345e':'#2b3a68'}}>{row.map((c,j)=><View key={j} style={{width:'2.4%',aspectRatio:.8,borderTopLeftRadius:6,borderTopRightRadius:6,backgroundColor:c,opacity:.75}}/>)}</View>)}
 </View>;
}

// ---------- Video podcast and radio: ON AIR, mic arms, waveform; the player underneath ----------
export function PodcastChrome({name,title,sub,from,comments,progress,started,reacting,clip,variant,children}:FrameProps){
 const radio=variant==='radio';
 const shown=useStagger(Math.min(2,comments.length),reacting,560);
 const freq=useMemo(()=>{const m=title.match(/\d{2,3}(\.\d)?/);return m?m[0]:'88.1';},[title]);
 return <View style={v.pod}>
  <View style={v.podVideo}>
   {children}
   <View pointerEvents="none" style={[v.onAir,started&&!reacting&&v.onAirLit]}><Text style={[v.onAirText,started&&!reacting&&{color:'#fff'}]}>ON AIR</Text></View>
   <View pointerEvents="none" style={v.podWave}><Waveform seed={title} progress={progress} color="#ffffffdd" dim="#ffffff44" height={22} bars={40}/></View>
  </View>
  <View style={v.podBody}>
   <View style={{flexDirection:'row',gap:12,alignItems:'center'}}>
    <LinearGradient colors={radio?['#ffb347','#ff5e62']:['#6a5cff','#ff5fa8']} style={v.podArt}><Text style={v.podArtText} numberOfLines={2}>{radio?freq:title.split(' ').map(w=>w[0]).join('').slice(0,3)}</Text></LinearGradient>
    <View style={{flex:1}}>
     <Text style={v.podTitle} numberOfLines={2}>{sub}</Text>
     <Text style={v.podShow} numberOfLines={1}>{title}{from?` · with ${from}`:''}</Text>
    </View>
   </View>
   {radio?<View style={v.dial}>
    <View style={v.dialScale}>{Array.from({length:21},(_,i)=><View key={i} style={[v.dialTick,i%5===0&&{height:12}]}/>)}</View>
    <View style={[v.dialNeedle,{left:`${30+progress*6}%`}]}/>
    <Text style={v.dialText}>FM {freq} · Now: {name}</Text>
   </View>:<View style={{gap:4}}>
    <View style={v.podScrub}><View style={[v.podScrubFill,{width:`${4+progress*14}%`}]}/></View>
    <View style={{flexDirection:'row',justifyContent:'space-between'}}><Text style={v.podTime}>{clock(progress*clip+62)}</Text><Text style={v.podTime}>-58:12</Text></View>
   </View>}
   <View style={{gap:6}}>{comments.slice(0,shown).map((t,i)=><Pop key={i} style={v.podComment}><Text style={v.podCommentText}><Text style={{fontWeight:'900'}}>{['dani.listens','commute.queen','ollie'][i%3]} </Text>{t}</Text></Pop>)}</View>
  </View>
 </View>;
}

// ---------- Film set: the director's monitor with framing guides, a clapper at the start and CUT at the end ----------
function Clapper({take,scene}:{take:string;scene:string}){
 const a=useRef(new Animated.Value(0)).current,arm=useRef(new Animated.Value(0)).current;
 useEffect(()=>{Animated.sequence([Animated.timing(a,{toValue:1,duration:220,useNativeDriver:false}),Animated.delay(250),Animated.timing(arm,{toValue:1,duration:90,useNativeDriver:false}),Animated.delay(320),Animated.timing(a,{toValue:2,duration:260,useNativeDriver:false})]).start();},[]);
 return <Animated.View pointerEvents="none" style={[v.clap,{opacity:a.interpolate({inputRange:[0,.4,1.6,2],outputRange:[0,1,1,0]}),transform:[{translateY:a.interpolate({inputRange:[0,1,2],outputRange:[60,0,80]})}]}]}>
  <Animated.View style={[v.clapArm,{transform:[{translateX:-60},{rotate:arm.interpolate({inputRange:[0,1],outputRange:['-24deg','0deg']})},{translateX:60}]}]}>{[0,1,2,3,4].map(i=><View key={i} style={[v.clapStripe,{left:i*26}]}/>)}</Animated.View>
  <View style={v.clapBoard}><Text style={v.clapText}>SCENE {scene}</Text><Text style={v.clapText}>TAKE {take}</Text></View>
 </Animated.View>;
}
export function FilmSetChrome({name,title,sub,from,comments,progress,started,reacting,clip,variant,children}:FrameProps){
 const selftape=variant==='selftape';
 const take=String(2+(title.length%5)),scene=String(10+(sub.length%30));
 return <View style={v.film}>
  <View style={v.monitor}>
   <View style={v.monitorScreen}>
    {children}
    {!selftape?<><View pointerEvents="none" style={[v.letterbox,{top:0}]}/><View pointerEvents="none" style={[v.letterbox,{bottom:0}]}/></>:null}
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>{[1,2].map(i=><View key={'v'+i} style={[v.guideV,{left:`${i*33.3}%`}]}/>)}{[1,2].map(i=><View key={'h'+i} style={[v.guideH,{top:`${i*33.3}%`}]}/>)}<View style={v.safe}/></View>
    <View pointerEvents="none" style={v.monTop}><Blink on={started&&!reacting} style={v.recDot}/><Text style={v.monText}>{selftape?'SELF-TAPE':'A CAM'}  {timecode(progress*clip)}</Text><View style={{flex:1}}/><Text style={v.monText}>{selftape?'1080p':'35mm · T2.8'}</Text></View>
    {started&&!reacting?<Clapper take={take} scene={scene}/>:null}
    {reacting?<Pop style={v.cut}><Text style={v.cutText}>{selftape?'SENT ✓':'CUT!'}</Text></Pop>:null}
   </View>
  </View>
  <View style={v.slate}>
   <View style={v.slateRow}><Text style={v.slateKey}>PROD.</Text><Text style={v.slateVal} numberOfLines={1}>{title}</Text></View>
   <View style={[v.slateRow,{gap:16}]}>
    <View style={{flexDirection:'row',gap:6}}><Text style={v.slateKey}>SCENE</Text><Text style={v.slateVal}>{scene}</Text></View>
    <View style={{flexDirection:'row',gap:6}}><Text style={v.slateKey}>TAKE</Text><Text style={v.slateVal}>{take}</Text></View>
    <View style={{flexDirection:'row',gap:6,flex:1}}><Text style={v.slateKey}>CAST</Text><Text style={v.slateVal} numberOfLines={1}>{name}</Text></View>
   </View>
   <View style={v.slateRow}><Text style={v.slateKey}>{selftape?'FOR':'DIR.'}</Text><Text style={v.slateVal} numberOfLines={1}>{from||sub}</Text></View>
   {reacting?<Pop style={v.crew}><Text style={v.crewText}>“{comments[0]}”</Text></Pop>:null}
  </View>
 </View>;
}

// ---------- Commercial: the ad plays, then the brand's end card ----------
export function CommercialChrome({name,title,sub,views,progress,started,reacting,clip,children}:FrameProps){
 const left=Math.max(0,Math.ceil(clip*(1-progress)));
 return <View style={v.ad}>
  <View style={v.adVideo}>
   {children}
   <View pointerEvents="none" style={v.adBadge}><Text style={v.adBadgeText}>Ad · 0:{pad(left)}</Text></View>
   {reacting?<Slide go from={{x:0,y:0}} style={StyleSheet.absoluteFill}>
    <LinearGradient colors={['#ff4f6d','#ff9a3d']} start={{x:0,y:0}} end={{x:1,y:1}} style={v.endCard}>
     <Text style={v.endBrand}>{title}</Text>
     <Text style={v.endTag}>{sub}</Text>
     <Text style={v.endWith}>with {name}</Text>
    </LinearGradient>
   </Slide>:null}
   <View pointerEvents="none" style={v.adBar}><View style={[v.adBarFill,{width:`${progress*100}%`}]}/></View>
  </View>
  <View style={v.adFoot}>
   <LinearGradient colors={['#ff4f6d','#ff9a3d']} style={v.adLogo}><Text style={v.adLogoText}>{title[0]}</Text></LinearGradient>
   <View style={{flex:1}}><Text style={v.adFootTitle} numberOfLines={1}>{title}</Text><View style={{flexDirection:'row',gap:4}}><Text style={v.adFootMeta}>Sponsored ·</Text><Count from={views*.01} to={views} go={reacting} style={v.adFootMeta}/><Text style={v.adFootMeta}>views</Text></View></View>
   <View style={v.adCta}><Text style={v.adCtaText}>{started?'Learn more':'…'}</Text></View>
  </View>
 </View>;
}

// ---------- Red carpet: a storm of camera flashes, then the agency's photo with its caption ----------
function Flashes({on}:{on:boolean}){
 const spots=useMemo(()=>{const r=seeded('carpet');return Array.from({length:14},(_,i)=>({x:i%2?r()*.18:.82+r()*.18,y:.15+r()*.7,d:r()*1400,s:.6+r()*.8}));},[]);
 return <View pointerEvents="none" style={StyleSheet.absoluteFill}>{on?spots.map((p,i)=><Flash key={i} {...p}/>):null}</View>;
}
function Flash({x,y,d,s}:{x:number;y:number;d:number;s:number}){
 const a=useRef(new Animated.Value(0)).current;
 useEffect(()=>{const l=Animated.loop(Animated.sequence([Animated.delay(d),Animated.timing(a,{toValue:1,duration:50,useNativeDriver:false}),Animated.timing(a,{toValue:0,duration:260,useNativeDriver:false}),Animated.delay(700+d/2)]));l.start();return()=>l.stop();},[]);
 return <Animated.View style={{position:'absolute',left:`${x*100}%`,top:`${y*100}%`,width:46*s,height:46*s,marginLeft:-23*s,marginTop:-23*s,opacity:a}}>
  <View style={{position:'absolute',top:0,left:0,right:0,bottom:0,borderRadius:23*s,backgroundColor:'#fff',opacity:.35}}/>
  <View style={{position:'absolute',left:21*s,top:0,width:4*s,height:46*s,borderRadius:2,backgroundColor:'#fff'}}/>
  <View style={{position:'absolute',top:21*s,left:0,height:4*s,width:46*s,borderRadius:2,backgroundColor:'#fff'}}/>
 </Animated.View>;
}
export function CarpetChrome({name,title,from,started,reacting,variant,children}:FrameProps){
 const caption=`${name} ${variant==='runway'?'walks the runway at':'arrives at'} ${title}`;
 const typed=useTyped(caption,reacting,70);
 return <View style={v.carpet}>
  <View style={[v.carpetPhoto,reacting&&v.carpetPrinted]}>
   {children}
   <Flashes on={started&&!reacting}/>
   {reacting?<View pointerEvents="none" style={v.carpetWater}><Text style={v.carpetWaterText}>{from||'FLASHPOINT'}</Text></View>:null}
  </View>
  <View style={v.carpetCaption}>
   <Text style={v.carpetCredit}>{(from||'Flashpoint Images').toUpperCase()} · {reacting?'JUST NOW':'LIVE FROM THE CARPET'}</Text>
   <Text style={v.carpetText} numberOfLines={2}>{reacting?typed:'…'}</Text>
  </View>
 </View>;
}

const shadow={shadowColor:'#000',shadowOpacity:.45,shadowRadius:18,shadowOffset:{width:0,height:10},elevation:12};
const v=StyleSheet.create({
 phone:{flex:1,borderRadius:28,overflow:'hidden',backgroundColor:'#000',borderWidth:6,borderColor:'#141414',...shadow},
 recDot:{width:9,height:9,borderRadius:5,backgroundColor:'#ff3b3b'},
 meter:{width:7,height:56,borderRadius:2,overflow:'hidden',backgroundColor:'#222'},
 meterCover:{position:'absolute',top:0,left:0,right:0,backgroundColor:'#191321'},
 // YouTube
 yt:{flex:1,backgroundColor:'#0f0f0f',borderRadius:18,overflow:'hidden',...shadow},
 ytPlayer:{width:'100%',aspectRatio:16/9,backgroundColor:'#000',overflow:'hidden'},
 ytPremiere:{position:'absolute',top:10,left:10,backgroundColor:'#cc0000',borderRadius:4,paddingHorizontal:7,paddingVertical:3},
 ytPremiereText:{color:'#fff',fontWeight:'900',fontSize:10.5,letterSpacing:.8},
 ytTime:{position:'absolute',left:10,bottom:10,backgroundColor:'rgba(0,0,0,.6)',borderRadius:4,paddingHorizontal:5,paddingVertical:2},
 ytTimeText:{color:'#fff',fontSize:11,fontWeight:'700'},
 ytBar:{position:'absolute',left:0,right:0,bottom:0,height:3,backgroundColor:'rgba(255,255,255,.3)'},
 ytBarFill:{height:3,backgroundColor:'#ff0033'},
 ytKnob:{position:'absolute',top:-4,width:11,height:11,borderRadius:6,marginLeft:-5,backgroundColor:'#ff0033'},
 ytEndCard:{position:'absolute',top:0,left:0,right:0,bottom:0,alignItems:'center',justifyContent:'center',gap:4},
 ytEndKicker:{color:'#ffffffaa',fontSize:11,letterSpacing:4,fontWeight:'800'},
 ytEndTitle:{color:'#fff',fontFamily:BOLD,fontSize:40,letterSpacing:3},
 ytEndSub:{color:'#ffffffcc',fontSize:12,fontWeight:'700',letterSpacing:1},
 ytBody:{flex:1,padding:12,gap:7},
 ytTitle:{color:'#f1f1f1',fontWeight:'800',fontSize:16,lineHeight:21},
 ytMeta:{color:'#aaa',fontSize:12},
 ytChannel:{flexDirection:'row',alignItems:'center',gap:9,marginTop:2},
 ytChannelName:{color:'#f1f1f1',fontWeight:'800',fontSize:13.5},
 ytCheck:{color:'#aaa',fontSize:11},
 ytSub:{backgroundColor:'#f1f1f1',borderRadius:18,paddingHorizontal:13,paddingVertical:7},
 ytSubbed:{backgroundColor:'#272727'},
 ytSubText:{color:'#0f0f0f',fontWeight:'800',fontSize:12.5},
 ytActions:{flexDirection:'row',gap:20,paddingVertical:2},
 ytAction:{flexDirection:'row',alignItems:'center',gap:5},
 ytIcon:{fontSize:15},
 ytActionText:{color:'#f1f1f1',fontSize:12.5,fontWeight:'700'},
 ytComments:{gap:8,borderTopWidth:StyleSheet.hairlineWidth,borderTopColor:'#333',paddingTop:8},
 ytComment:{flexDirection:'row',gap:8},
 ytCommentName:{color:'#aaa',fontSize:11,fontWeight:'700'},
 ytCommentText:{color:'#f1f1f1',fontSize:13,lineHeight:17},
 // Live
 liveTopShade:{position:'absolute',top:0,left:0,right:0,height:110},
 liveBottomShade:{position:'absolute',bottom:0,left:0,right:0,height:'50%'},
 liveHead:{position:'absolute',top:14,left:12,right:12,flexDirection:'row',alignItems:'center',gap:8},
 liveName:{color:'#fff',fontWeight:'900',fontSize:13.5},
 liveCaption:{color:'#ffffffcc',fontSize:11.5},
 liveBadge:{backgroundColor:'#ff2d55',borderRadius:4,paddingHorizontal:7,paddingVertical:3},
 liveBadgeText:{color:'#fff',fontWeight:'900',fontSize:11,letterSpacing:.6},
 liveViewers:{backgroundColor:'rgba(0,0,0,.45)',borderRadius:4,paddingHorizontal:7,paddingVertical:3},
 liveViewersText:{color:'#fff',fontWeight:'800',fontSize:11},
 liveChat:{position:'absolute',left:12,right:70,bottom:64,gap:5},
 liveLine:{alignSelf:'flex-start',flexDirection:'row',gap:6,backgroundColor:'rgba(0,0,0,.35)',borderRadius:14,paddingHorizontal:10,paddingVertical:5,maxWidth:'100%'},
 liveLineName:{color:'#ffd6e4',fontSize:12,fontWeight:'800'},
 liveLineText:{color:'#fff',fontSize:12.5,flexShrink:1},
 liveHearts:{position:'absolute',right:18,bottom:70,width:40,height:200},
 liveFoot:{position:'absolute',left:12,right:12,bottom:14,flexDirection:'row',alignItems:'center',gap:12},
 liveInput:{flex:1,backgroundColor:'rgba(255,255,255,.18)',borderRadius:22,paddingHorizontal:14,paddingVertical:9},
 liveInputText:{color:'#ffffffcc',fontSize:13},
 // Fan-cam
 fcCorners:{position:'absolute',top:46,left:16,right:16,bottom:110},
 fcCorner:{position:'absolute',width:22,height:22,borderColor:'#ffffffcc'},
 fcTop:{position:'absolute',top:14,left:16,right:16,flexDirection:'row',alignItems:'center',gap:6},
 fcRec:{color:'#fff',fontWeight:'800',fontSize:12,fontVariant:['tabular-nums'],textShadowColor:'#000',textShadowRadius:3},
 fcSpec:{color:'#ffffffcc',fontSize:11,fontWeight:'800'},
 fcScream:{position:'absolute',top:'16%',left:16,right:16,alignItems:'center'},
 fcScreamText:{color:'#fff',fontFamily:BOLD,fontSize:40,letterSpacing:1,textAlign:'center',textShadowColor:'#000',textShadowRadius:6,textShadowOffset:{width:0,height:2}},
 fcZoom:{position:'absolute',bottom:120,alignSelf:'center',backgroundColor:'rgba(0,0,0,.45)',borderRadius:14,paddingHorizontal:9,paddingVertical:4},
 fcZoomText:{color:'#ffd23f',fontWeight:'900',fontSize:12},
 fcPost:{position:'absolute',left:10,right:10,bottom:12,backgroundColor:'rgba(12,10,18,.86)',borderRadius:16,padding:12,gap:2},
 fcPostName:{color:'#fff',fontWeight:'900',fontSize:13},
 fcPostText:{color:'#fff',fontSize:13,lineHeight:17},
 fcStat:{flexDirection:'row',alignItems:'center',gap:4},
 fcStatText:{color:'#ffffffcc',fontSize:12,fontWeight:'700',flexShrink:1},
 // Studio
 studio:{flex:1,backgroundColor:'#15101d',borderRadius:18,overflow:'hidden',borderWidth:1,borderColor:'#2c2338',...shadow},
 studioCam:{width:'100%',aspectRatio:16/9,backgroundColor:'#000',overflow:'hidden'},
 glass:{position:'absolute',top:0,left:0,right:0,bottom:0,backgroundColor:'rgba(140,190,255,.06)'},
 glassStreak:{position:'absolute',top:'-20%',height:'140%',backgroundColor:'rgba(255,255,255,.07)',transform:[{rotate:'18deg'}]},
 studioTag:{position:'absolute',top:10,left:10,flexDirection:'row',alignItems:'center',gap:6,backgroundColor:'rgba(0,0,0,.5)',borderRadius:4,paddingHorizontal:7,paddingVertical:3},
 studioTagText:{color:'#fff',fontWeight:'900',fontSize:11,letterSpacing:1},
 studioCamName:{position:'absolute',top:10,right:10},
 studioCamText:{color:'#ffffffb0',fontWeight:'800',fontSize:10.5,letterSpacing:1},
 studioTc:{position:'absolute',bottom:8,right:10},
 studioTcText:{color:'#fff',fontWeight:'700',fontSize:12,fontVariant:['tabular-nums'],textShadowColor:'#000',textShadowRadius:3},
 talkback:{position:'absolute',left:10,bottom:10,maxWidth:'70%',backgroundColor:'rgba(20,14,30,.85)',borderRadius:10,paddingHorizontal:10,paddingVertical:6,borderLeftWidth:3,borderLeftColor:'#3ee07a'},
 talkbackWho:{color:'#3ee07a',fontSize:9.5,fontWeight:'900',letterSpacing:1},
 talkbackText:{color:'#fff',fontSize:12.5},
 console:{flex:1,padding:12,gap:10,justifyContent:'space-between'},
 consoleHead:{gap:1},
 consoleTrack:{color:'#f3eefa',fontWeight:'900',fontSize:15},
 consoleSub:{color:'#9d8fb3',fontSize:11.5,fontWeight:'700'},
 consoleMeta:{color:'#7d7091',fontSize:11,fontWeight:'700'},
 transport:{flexDirection:'row',alignItems:'center',gap:8},
 tBtn:{width:30,height:24,borderRadius:6,backgroundColor:'#2a2236',alignItems:'center',justifyContent:'center'},
 tRec:{width:10,height:10,borderRadius:5,backgroundColor:'#fff'},
 tPlay:{width:0,height:0,borderLeftWidth:9,borderTopWidth:6,borderBottomWidth:6,borderLeftColor:'#d7cfe4',borderTopColor:'transparent',borderBottomColor:'transparent'},
 tStop:{width:9,height:9,backgroundColor:'#d7cfe4'},
 // TV
 tvWrap:{flex:1,gap:0},
 tvSet:{backgroundColor:'#0d0d10',borderRadius:14,padding:7,paddingBottom:0,borderWidth:1,borderColor:'#2a2a30',...shadow},
 bigSet:{backgroundColor:'#16161a',padding:10,paddingBottom:0,borderRadius:6,borderColor:'#444'},
 tvScreen:{width:'100%',aspectRatio:16/9,backgroundColor:'#000',overflow:'hidden',borderRadius:4},
 ledGrid:{position:'absolute',top:0,left:0,right:0,bottom:0,borderWidth:2,borderColor:'#ffd23f',backgroundColor:'rgba(0,0,0,.06)'},
 bigTop:{position:'absolute',top:8,alignSelf:'center',backgroundColor:'#ffd23f',paddingHorizontal:12,paddingVertical:3,borderRadius:3},
 bigTopText:{fontFamily:BOLD,fontSize:18,letterSpacing:3,color:'#111'},
 tvLive:{position:'absolute',top:9,left:9,backgroundColor:'#e3122b',paddingHorizontal:7,paddingVertical:2,borderRadius:2},
 tvLiveText:{color:'#fff',fontFamily:BOLD,fontSize:15,letterSpacing:1.5},
 tvBug:{position:'absolute',top:9,right:10,maxWidth:'45%',opacity:.85},
 tvBugText:{color:'#fff',fontFamily:BOLD,fontSize:15,letterSpacing:1,textShadowColor:'#000',textShadowRadius:4},
 tvStrip:{position:'absolute',left:12,bottom:30,maxWidth:'80%',backgroundColor:'#0f2a5c',borderLeftWidth:5,borderLeftColor:'#ffcc00',paddingHorizontal:10,paddingVertical:4},
 confStrip:{backgroundColor:'#ffffffee',borderLeftColor:'#ff5fa8',bottom:16},
 awardStrip:{backgroundColor:'#f3d27a',borderLeftColor:'#8a6514'},
 bigStrip:{backgroundColor:'#ffd23f',borderLeftColor:'#111',bottom:14,alignSelf:'center'},
 tvStripName:{color:'#fff',fontFamily:BOLD,fontSize:21,letterSpacing:1.2,lineHeight:23},
 tvStripSub:{color:'#c9d8ff',fontSize:11,fontWeight:'800'},
 tvTicker:{position:'absolute',left:0,right:0,bottom:0,height:20,flexDirection:'row',backgroundColor:'#081634'},
 tvTickerTag:{backgroundColor:'#ffcc00',paddingHorizontal:7,justifyContent:'center'},
 tvTickerTagText:{fontFamily:BOLD,fontSize:13,color:'#111',letterSpacing:1},
 tvTickerText:{color:'#fff',fontSize:11.5,fontWeight:'700',lineHeight:20,paddingLeft:8,width:1400},
 tvScan:{position:'absolute',top:0,left:0,right:0,bottom:0,backgroundColor:'rgba(255,255,255,.02)'},
 tvChin:{height:22,flexDirection:'row',alignItems:'center',justifyContent:'center'},
 tvBrand:{color:'#55555f',fontSize:8.5,fontWeight:'900',letterSpacing:3},
 tvLed:{position:'absolute',right:12,width:4,height:4,borderRadius:2,backgroundColor:'#333'},
 tvStand:{alignItems:'center'},
 tvNeck:{width:26,height:14,backgroundColor:'#1a1a1f'},
 tvFoot:{width:150,height:7,borderRadius:4,backgroundColor:'#1f1f25'},
 trend:{marginTop:12,backgroundColor:'rgba(255,255,255,.06)',borderRadius:14,padding:11,gap:8},
 trendHead:{color:'#b6a9cc',fontSize:11.5,fontWeight:'800'},
 trendRow:{flexDirection:'row',gap:8,alignItems:'center'},
 trendText:{color:'#f2ecfb',fontSize:12.5,flex:1},
 // Podcast
 pod:{flex:1,backgroundColor:'#121212',borderRadius:18,overflow:'hidden',...shadow},
 podVideo:{width:'100%',aspectRatio:16/9,backgroundColor:'#000',overflow:'hidden'},
 onAir:{position:'absolute',top:10,left:10,borderWidth:2,borderColor:'#5a1a1a',backgroundColor:'#2a0c0c',borderRadius:5,paddingHorizontal:8,paddingVertical:2},
 onAirLit:{backgroundColor:'#ff2b2b',borderColor:'#ff8a8a',shadowColor:'#ff2b2b',shadowOpacity:.9,shadowRadius:10},
 onAirText:{color:'#6a2a2a',fontFamily:BOLD,fontSize:15,letterSpacing:2},
 podWave:{position:'absolute',left:12,right:12,bottom:8,opacity:.85},
 podBody:{flex:1,padding:12,gap:12},
 podArt:{width:56,height:56,borderRadius:10,alignItems:'center',justifyContent:'center',padding:4},
 podArtText:{color:'#fff',fontFamily:BOLD,fontSize:22,letterSpacing:1,textAlign:'center'},
 podTitle:{color:'#fff',fontWeight:'900',fontSize:15,lineHeight:19},
 podShow:{color:'#b3b3b3',fontSize:12,fontWeight:'600'},
 podScrub:{height:4,borderRadius:2,backgroundColor:'#3a3a3a',overflow:'hidden'},
 podScrubFill:{height:4,backgroundColor:'#fff'},
 podTime:{color:'#a7a7a7',fontSize:10.5,fontVariant:['tabular-nums']},
 podComment:{backgroundColor:'#1f1f1f',borderRadius:10,paddingHorizontal:10,paddingVertical:7},
 podCommentText:{color:'#e9e9e9',fontSize:12.5},
 dial:{height:50,borderRadius:10,backgroundColor:'#1c140c',borderWidth:1,borderColor:'#4a3420',justifyContent:'center',paddingHorizontal:12},
 dialScale:{position:'absolute',top:6,left:12,right:12,flexDirection:'row',justifyContent:'space-between',alignItems:'flex-start'},
 dialTick:{width:1.5,height:7,backgroundColor:'#c79a5e'},
 dialNeedle:{position:'absolute',top:3,width:2,height:22,backgroundColor:'#ff5e3a'},
 dialText:{color:'#ffcf8a',fontWeight:'800',fontSize:12,marginTop:18,fontVariant:['tabular-nums']},
 // Film set
 film:{flex:1,gap:10},
 monitor:{backgroundColor:'#1b1c1f',borderRadius:10,padding:8,borderWidth:2,borderColor:'#2c2d31',...shadow},
 monitorScreen:{width:'100%',aspectRatio:16/9,backgroundColor:'#000',overflow:'hidden'},
 letterbox:{position:'absolute',left:0,right:0,height:'12%',backgroundColor:'rgba(0,0,0,.72)'},
 guideV:{position:'absolute',top:0,bottom:0,width:StyleSheet.hairlineWidth,backgroundColor:'rgba(255,255,255,.28)'},
 guideH:{position:'absolute',left:0,right:0,height:StyleSheet.hairlineWidth,backgroundColor:'rgba(255,255,255,.28)'},
 safe:{position:'absolute',top:'10%',left:'8%',right:'8%',bottom:'10%',borderWidth:1,borderColor:'rgba(255,255,255,.2)',borderStyle:'dashed'},
 monTop:{position:'absolute',top:'13%',left:10,right:10,flexDirection:'row',alignItems:'center',gap:6},
 monText:{color:'#e6e6e6',fontSize:10.5,fontWeight:'800',fontVariant:['tabular-nums'],letterSpacing:.5},
 clap:{position:'absolute',left:'50%',bottom:'14%',marginLeft:-66,width:132},
 clapArm:{height:18,backgroundColor:'#111',overflow:'hidden',borderTopLeftRadius:2,borderTopRightRadius:2},
 clapStripe:{position:'absolute',top:-6,width:12,height:30,backgroundColor:'#fff',transform:[{rotate:'35deg'}]},
 clapBoard:{backgroundColor:'#161616',paddingHorizontal:8,paddingVertical:6,borderWidth:2,borderColor:'#fff',borderTopWidth:0,flexDirection:'row',justifyContent:'space-between'},
 clapText:{color:'#fff',fontFamily:BOLD,fontSize:15,letterSpacing:1},
 cut:{position:'absolute',top:0,left:0,right:0,bottom:0,alignItems:'center',justifyContent:'center'},
 cutText:{color:'#fff',fontFamily:BOLD,fontSize:52,letterSpacing:4,textShadowColor:'#000',textShadowRadius:10,transform:[{rotate:'-6deg'}]},
 slate:{backgroundColor:'#f4f1ea',borderRadius:8,padding:12,gap:7,borderWidth:3,borderColor:'#1a1a1a'},
 slateRow:{flexDirection:'row',alignItems:'baseline',gap:8,borderBottomWidth:1,borderBottomColor:'#cfc9bb',paddingBottom:5},
 slateKey:{color:'#7a7466',fontSize:10,fontWeight:'900',letterSpacing:1.4},
 slateVal:{color:'#1a1a1a',fontFamily:BOLD,fontSize:18,letterSpacing:.8,flexShrink:1},
 crew:{marginTop:2},
 crewText:{color:'#3a352c',fontSize:13,fontStyle:'italic'},
 // Commercial
 ad:{flex:1,backgroundColor:'#0f0f0f',borderRadius:18,overflow:'hidden',...shadow},
 adVideo:{width:'100%',aspectRatio:16/9,backgroundColor:'#000',overflow:'hidden'},
 adBadge:{position:'absolute',left:10,bottom:10,backgroundColor:'#ffd23f',borderRadius:3,paddingHorizontal:6,paddingVertical:2},
 adBadgeText:{color:'#111',fontWeight:'900',fontSize:11},
 adBar:{position:'absolute',left:0,right:0,bottom:0,height:3,backgroundColor:'rgba(255,255,255,.25)'},
 adBarFill:{height:3,backgroundColor:'#ffd23f'},
 endCard:{flex:1,alignItems:'center',justifyContent:'center',gap:4,padding:12},
 endBrand:{color:'#fff',fontFamily:BOLD,fontSize:44,letterSpacing:3,textAlign:'center',lineHeight:46},
 endTag:{color:'#fff',fontSize:14,fontWeight:'800',fontStyle:'italic',textAlign:'center'},
 endWith:{color:'#ffffffcc',fontSize:10.5,fontWeight:'800',letterSpacing:2,marginTop:6,textTransform:'uppercase'},
 adFoot:{flexDirection:'row',alignItems:'center',gap:10,padding:12},
 adLogo:{width:38,height:38,borderRadius:19,alignItems:'center',justifyContent:'center'},
 adLogoText:{color:'#fff',fontFamily:BOLD,fontSize:22},
 adFootTitle:{color:'#f1f1f1',fontWeight:'800',fontSize:14},
 adFootMeta:{color:'#aaa',fontSize:11.5},
 adCta:{backgroundColor:'#3ea6ff',borderRadius:18,paddingHorizontal:13,paddingVertical:7},
 adCtaText:{color:'#0f0f0f',fontWeight:'900',fontSize:12.5},
 // Red carpet
 carpet:{flex:1,backgroundColor:'#f7f5f0',borderRadius:4,padding:8,paddingBottom:0,...shadow},
 carpetPhoto:{flex:1,backgroundColor:'#000',overflow:'hidden'},
 carpetPrinted:{},
 carpetWater:{position:'absolute',top:'45%',left:0,right:0,alignItems:'center',opacity:.22},
 carpetWaterText:{color:'#fff',fontFamily:BOLD,fontSize:34,letterSpacing:6},
 carpetCaption:{paddingVertical:9,paddingHorizontal:2,gap:2},
 carpetCredit:{color:'#8b857a',fontSize:9.5,fontWeight:'900',letterSpacing:1.2},
 carpetText:{color:'#1c1a17',fontSize:13,lineHeight:17,fontWeight:'600',minHeight:34},
});
export {SIGN};
