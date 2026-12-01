import {Image,Platform,Pressable,StyleSheet,View} from 'react-native';
import {LinearGradient} from '../RoundedLinearGradient';
import Text from '../CampaignText';
import MusicCover from '../MusicCover';

// The first screen of Create Song, Music Video, Tour and Album. Each one looks like the place the work happens,
// so the four bookings stop opening on the same blue card. The flows behind them are unchanged.
const art={
 song:require('../../assets/ui/create/song.webp'),
 video:require('../../assets/ui/create/video.webp'),
 tour:require('../../assets/ui/create/tour.webp'),
};
const mono=Platform.select({ios:'Menlo',android:'monospace',default:'monospace'});
const serif=Platform.select({ios:'Georgia',android:'serif',default:'Georgia'});

type Opener={kicker:string;title:string;sub:string;button:string;disabled?:boolean;alert?:string|null;onPress:()=>void};

function Button({label,disabled,onPress,style,text}:{label:string;disabled?:boolean;onPress:()=>void;style:any;text:any}){
 return <Pressable accessibilityRole="button" accessibilityLabel={label} disabled={disabled} accessibilityState={{disabled:!!disabled}} onPress={onPress} style={({pressed})=>[o.button,style,disabled&&{opacity:.45},pressed&&!disabled&&{opacity:.85}]}><Text style={[o.buttonText,text]}>{label}</Text></Pressable>;
}
const Alert=({text}:{text?:string|null})=>text?<Text accessibilityRole="alert" style={o.alert}>{text}</Text>:null;

/** Create Song: the vocal booth and desk, an on-air light and a level meter. */
export function SongOpener({kicker,title,sub,button,disabled,alert,onPress}:Opener){
 const levels=[5,9,14,11,18,22,16,12,19,24,17,10,7,13,20,15,9,6];
 return <View style={o.songCard}>
  <View style={o.songArt}>
   <Image source={art.song} style={o.photo} resizeMode="cover"/>
   <LinearGradient colors={['#1a0f0b00','#1a0f0bcc','#1a0f0b']} locations={[.35,.78,1]} style={StyleSheet.absoluteFill}/>
   <View style={[o.onAir,disabled&&o.onAirOff]}><View style={[o.onAirDot,disabled&&{backgroundColor:'#6b4a44'}]}/><Text style={[o.onAirText,disabled&&{color:'#a58a80'}]}>ON AIR</Text></View>
   <View style={o.artText}><Text style={o.songKicker}>{kicker}</Text><Text style={o.songTitle}>{title}</Text><Text style={o.songSub}>{sub}</Text></View>
  </View>
  <View style={o.songDesk}>
   <View accessible={false} style={o.meter}>{levels.map((h,i)=><View key={i} style={{width:4,height:h,borderRadius:1,backgroundColor:h>20?'#f06a3c':h>14?'#f2b33b':'#7cc06b'}}/>)}</View>
   <Button label={button} disabled={disabled} onPress={onPress} style={o.songButton} text={{color:'#2a160d'}}/>
  </View>
  <Alert text={alert}/>
 </View>;
}

/** Create Music Video: the set seen through a director's monitor, under a clapperboard stripe. */
export function VideoOpener({kicker,title,sub,button,disabled,alert,onPress}:Opener){
 const corner=(pos:any,edges:any)=><View style={[o.corner,pos,edges]}/>;
 return <View style={o.videoCard}>
  <View style={o.slate}>{Array.from({length:14},(_,i)=><View key={i} style={[o.slateBar,{backgroundColor:i%2?'#f4f4f4':'#141414'}]}/>)}</View>
  <View style={o.monitor}>
   <Image source={art.video} style={o.photo} resizeMode="cover"/>
   <View style={o.monitorTint}/>
   {corner({top:10,left:10},{borderTopWidth:2,borderLeftWidth:2})}{corner({top:10,right:10},{borderTopWidth:2,borderRightWidth:2})}
   {corner({bottom:10,left:10},{borderBottomWidth:2,borderLeftWidth:2})}{corner({bottom:10,right:10},{borderBottomWidth:2,borderRightWidth:2})}
   <View style={[o.osd,{top:16,left:20}]}><View style={o.recDot}/><Text style={o.osdText}>REC</Text></View>
   <Text style={[o.osdText,o.osd,{top:16,right:20}]}>4K · 24 FPS</Text>
   <Text style={[o.osdText,o.osd,{bottom:16,left:20}]}>00:00:00:00</Text>
   <Text style={[o.osdText,o.osd,{bottom:16,right:20}]}>TAKE 1</Text>
   <View style={o.cross}><View style={o.crossH}/><View style={o.crossV}/></View>
  </View>
  <View style={o.videoBody}>
   <Text style={o.videoKicker}>{kicker}</Text><Text style={o.videoTitle}>{title}</Text><Text style={o.videoSub}>{sub}</Text>
   <Button label={button} disabled={disabled} onPress={onPress} style={o.videoButton} text={{color:'#fff'}}/>
   <Alert text={alert}/>
  </View>
 </View>;
}

/** Create Tour: the bus at dusk with the road ahead drawn as a route, finished like a ticket. */
export function TourOpener({kicker,title,sub,button,disabled,alert,onPress,stops}:Opener&{stops:string[]}){
 return <View style={o.tourCard}>
  <View style={o.tourArt}>
   <Image source={art.tour} style={o.photo} resizeMode="cover"/>
   <LinearGradient colors={['#0d132a00','#0d132ab3','#0d132a']} locations={[.3,.72,1]} style={StyleSheet.absoluteFill}/>
   <View accessible accessibilityLabel={'Route: '+stops.join(', ')} style={o.route}>
    <View style={o.routeLine}/>
    {stops.map((name,i)=><View key={name} style={o.stop}><View style={[o.stopDot,i===0&&o.stopHere]}/><Text numberOfLines={1} style={[o.stopName,i===0&&{color:'#ffd65a'}]}>{name}</Text></View>)}
   </View>
  </View>
  <View style={o.perforation}><View style={[o.notch,{left:-10}]}/><View style={o.dashes}/><View style={[o.notch,{right:-10}]}/></View>
  <View style={o.tourBody}>
   <Text style={o.tourKicker}>{kicker}</Text><Text style={o.tourTitle}>{title}</Text><Text style={o.tourSub}>{sub}</Text>
   <Button label={button} disabled={disabled} onPress={onPress} style={o.tourButton} text={{color:'#1d1606'}}/>
   <Alert text={alert}/>
  </View>
 </View>;
}

/** Create Album: a sleeve with the record sliding out, and side A of what you've recorded. */
export function AlbumOpener({kicker,title,sub,button,disabled,alert,onPress,songs}:Opener&{songs:{id:string;name:string}[]}){
 const lead=songs[0],side=songs.slice(0,4);
 return <View style={o.albumCard}>
  <View style={o.albumStage}>
   <View style={o.vinyl}>
    {[104,88,72].map(d=><View key={d} style={[o.groove,{width:d,height:d,borderRadius:d/2}]}/>)}
    <View style={o.vinylLabel}><View style={o.spindle}/></View>
   </View>
   <View style={o.sleeve}>{lead?<MusicCover item={{id:lead.id,name:lead.name,kind:'track'}} size={124}/>:<LinearGradient colors={['#d9c3a0','#9c7b55']} start={{x:0,y:0}} end={{x:1,y:1}} style={{width:124,height:124,borderRadius:4}}/>}</View>
  </View>
  <Text style={o.albumKicker}>{kicker}</Text><Text style={o.albumTitle}>{title}</Text><Text style={o.albumSub}>{sub}</Text>
  <View style={o.side}>
   <Text style={o.sideLabel}>SIDE A</Text>
   {side.length?side.map((t,i)=><View key={t.id} style={o.trackRow}><Text style={o.trackNo}>A{i+1}</Text><Text numberOfLines={1} style={o.trackName}>{t.name}</Text></View>):[0,1].map(i=><View key={i} style={o.trackRow}><Text style={o.trackNo}>A{i+1}</Text><View style={o.blankTrack}/></View>)}
   {songs.length>4?<Text style={o.more}>+ {songs.length-4} more recorded</Text>:null}
  </View>
  <Button label={button} disabled={disabled} onPress={onPress} style={o.albumButton} text={{color:'#f3ece0'}}/>
  <Alert text={alert}/>
 </View>;
}

const o=StyleSheet.create({
 button:{paddingVertical:13,paddingHorizontal:18,borderRadius:8,alignItems:'center',justifyContent:'center'},
 buttonText:{fontSize:14,fontWeight:'800',letterSpacing:.3},
 alert:{fontSize:13,lineHeight:19,fontWeight:'800',color:'#8d253f',backgroundColor:'#fff0f3',borderColor:'#e8a7b7',borderWidth:1,borderRadius:10,padding:12,marginTop:10},
 photo:{position:'absolute',top:0,left:0,width:'100%',height:'100%'},
 artText:{position:'absolute',left:18,right:18,bottom:16,gap:4},
 // song
 songCard:{borderRadius:16,overflow:'hidden',backgroundColor:'#2a1a14'},
 songArt:{height:236,overflow:'hidden',justifyContent:'flex-end'},
 onAir:{position:'absolute',top:14,left:14,flexDirection:'row',alignItems:'center',gap:7,paddingHorizontal:10,paddingVertical:5,borderRadius:6,backgroundColor:'#2a0d0bdd',borderWidth:1,borderColor:'#ff4b3a'},
 onAirOff:{borderColor:'#6b4a44'},
 onAirDot:{width:8,height:8,borderRadius:4,backgroundColor:'#ff4b3a'},
 onAirText:{color:'#ffb0a6',fontSize:10,fontWeight:'900',letterSpacing:2},
 songKicker:{color:'#e7b98a',fontSize:10,fontWeight:'800',letterSpacing:2},
 songTitle:{color:'#fff6ec',fontSize:30,fontWeight:'900'},
 songSub:{color:'#e9d6c6',fontSize:13,lineHeight:18},
 songDesk:{flexDirection:'row',alignItems:'center',gap:14,paddingHorizontal:16,paddingVertical:14,borderTopWidth:1,borderColor:'#4a3024'},
 meter:{flexDirection:'row',alignItems:'flex-end',gap:2,height:24},
 songButton:{flex:1,backgroundColor:'#f2a93b'},
 // video
 videoCard:{borderRadius:16,overflow:'hidden',backgroundColor:'#0b0b0c'},
 slate:{flexDirection:'row',height:14,overflow:'hidden'},
 slateBar:{flex:1,transform:[{skewX:'-30deg'}],marginHorizontal:-2},
 monitor:{aspectRatio:16/9,margin:10,marginBottom:0,borderRadius:6,overflow:'hidden',borderWidth:1,borderColor:'#2c2c30'},
 monitorTint:{position:'absolute',top:0,left:0,right:0,bottom:0,backgroundColor:'#00000026'},
 corner:{position:'absolute',width:18,height:18,borderColor:'#ffffffcc'},
 osd:{position:'absolute',flexDirection:'row',alignItems:'center',gap:5},
 osdText:{color:'#ffffffe6',fontSize:10,fontWeight:'700',fontFamily:mono,letterSpacing:1},
 recDot:{width:8,height:8,borderRadius:4,backgroundColor:'#ff3b30'},
 cross:{position:'absolute',left:'50%',top:'50%',width:18,height:18,marginLeft:-9,marginTop:-9,alignItems:'center',justifyContent:'center'},
 crossH:{position:'absolute',width:18,height:1,backgroundColor:'#ffffff99'},
 crossV:{position:'absolute',width:1,height:18,backgroundColor:'#ffffff99'},
 videoBody:{padding:18,gap:5},
 videoKicker:{color:'#8e8e96',fontSize:10,fontWeight:'700',letterSpacing:2,fontFamily:mono},
 videoTitle:{color:'#fff',fontSize:30,fontWeight:'900'},
 videoSub:{color:'#b9b9c2',fontSize:13,lineHeight:18,marginBottom:8},
 videoButton:{backgroundColor:'#e3262f'},
 // tour
 tourCard:{borderRadius:16,overflow:'hidden',backgroundColor:'#0d132a'},
 tourArt:{height:214,overflow:'hidden',justifyContent:'flex-end'},
 route:{flexDirection:'row',justifyContent:'space-between',paddingHorizontal:14,paddingBottom:14},
 routeLine:{position:'absolute',left:50,right:50,top:5,height:0,borderTopWidth:2,borderStyle:'dashed',borderColor:'#ffd65a99'},
 stop:{alignItems:'center',gap:6,width:72},
 stopDot:{width:12,height:12,borderRadius:6,backgroundColor:'#0d132a',borderWidth:2,borderColor:'#ffd65a'},
 stopHere:{backgroundColor:'#ffd65a'},
 stopName:{color:'#d8def5',fontSize:10,fontWeight:'800',letterSpacing:.5},
 perforation:{height:20,justifyContent:'center'},
 notch:{position:'absolute',top:0,width:20,height:20,borderRadius:10,backgroundColor:'#f4f7fc'},
 dashes:{marginHorizontal:16,height:0,borderTopWidth:1,borderStyle:'dashed',borderColor:'#3b4670'},
 tourBody:{paddingHorizontal:18,paddingBottom:18,paddingTop:4,gap:5},
 tourKicker:{color:'#ffd65a',fontSize:10,fontWeight:'800',letterSpacing:2},
 tourTitle:{color:'#fff',fontSize:30,fontWeight:'900'},
 tourSub:{color:'#c3cbe6',fontSize:13,lineHeight:18,marginBottom:8},
 tourButton:{backgroundColor:'#ffd65a'},
 // album
 albumCard:{borderRadius:16,backgroundColor:'#f3ece0',padding:18,gap:5,borderWidth:1,borderColor:'#e2d6c2'},
 albumStage:{height:150,alignItems:'center',justifyContent:'center',marginBottom:10},
 vinyl:{position:'absolute',left:'50%',marginLeft:-28,width:124,height:124,borderRadius:62,backgroundColor:'#151213',alignItems:'center',justifyContent:'center',shadowColor:'#000',shadowOpacity:.25,shadowRadius:6,shadowOffset:{width:0,height:3},elevation:3},
 groove:{position:'absolute',borderWidth:1,borderColor:'#ffffff14'},
 vinylLabel:{width:40,height:40,borderRadius:20,backgroundColor:'#c8523a',alignItems:'center',justifyContent:'center'},
 spindle:{width:6,height:6,borderRadius:3,backgroundColor:'#f3ece0'},
 sleeve:{marginRight:76,borderRadius:4,shadowColor:'#3b2a14',shadowOpacity:.3,shadowRadius:8,shadowOffset:{width:0,height:4},elevation:5,backgroundColor:'#fff'},
 albumKicker:{color:'#9a6b3c',fontSize:10,fontWeight:'800',letterSpacing:2},
 albumTitle:{color:'#231a12',fontSize:28,fontWeight:'900',fontFamily:serif},
 albumSub:{color:'#6b5a48',fontSize:13,lineHeight:18},
 side:{marginTop:10,marginBottom:12,paddingTop:10,borderTopWidth:1,borderColor:'#d9cbb3',gap:7},
 sideLabel:{color:'#9a6b3c',fontSize:10,fontWeight:'900',letterSpacing:2},
 trackRow:{flexDirection:'row',alignItems:'center',gap:12},
 trackNo:{width:24,color:'#9a8a74',fontSize:12,fontWeight:'800',fontFamily:mono},
 trackName:{flex:1,color:'#2f241a',fontSize:14,fontWeight:'700'},
 blankTrack:{flex:1,height:8,borderRadius:4,backgroundColor:'#e4d8c4'},
 more:{color:'#9a8a74',fontSize:12,marginLeft:36},
 albumButton:{backgroundColor:'#231a12'},
});
