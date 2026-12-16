import {useState} from 'react';
import {Image,StyleSheet,View} from 'react-native';
import {StreamResult} from './StreamResult';
import {useViceFonts} from './vice/theme';

// Development on the web only (App.tsx): the after-deed card over a room.
//  ?streamresult=peak    the biggest crowd yet, bannermen, tales and tribute
//  ?streamresult=plain   no record, no tribute
//  ?streamresult=banned  banished from Westeros, so the deed was sung in Middle-earth with no tales
//  add &bare=1 for no room behind it (for screenshots over a real one)
const SAMPLES:Record<string,any>={
 peak:{platform:'twitch',platformName:'Westeros',viewers:18,followers:12,clips:3,clipsOn:'Middle-earth',tips:5,peak:true},
 plain:{platform:'twitch',platformName:'Westeros',viewers:82412,followers:318,clips:64,clipsOn:'Middle-earth',tips:0,peak:false},
 big:{platform:'youtube',platformName:'Middle-earth',viewers:184620,followers:12840,clips:2210,clipsOn:'Westeros',tips:4300,peak:true},
 banned:{platform:'youtube',platformName:'Middle-earth',viewers:640,followers:41,clips:0,clipsOn:'Westeros',tips:20,peak:false,banned:'Westeros'},
};
const ROOM=[require('../../assets/scene/locations/fw-bree/layer-0.webp'),require('../../assets/scene/locations/fw-bree/layer-1.webp'),require('../../assets/scene/locations/fw-bree/layer-2.webp'),require('../../assets/scene/locations/fw-bree/layer-3.webp')];
export default function StreamResultPreview({state}:{state:string}){
 useViceFonts();
 const [k,setK]=useState(0),bare=typeof location!=='undefined'&&new URLSearchParams(location.search).has('bare');
 return <View style={{flex:1,backgroundColor:bare?'transparent':'#21182e'}}>
  {!bare&&ROOM.map((src,i)=><Image key={i} source={src} resizeMode="cover" style={StyleSheet.absoluteFill}/>)}
  <View style={{position:'absolute',left:0,right:0,bottom:bare?24:0}}>
   <StreamResult key={k} rec={SAMPLES[state]||SAMPLES.peak} onContinue={()=>setK(k+1)}/>
  </View>
 </View>;
}
