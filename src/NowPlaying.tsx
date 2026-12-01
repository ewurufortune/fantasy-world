import Text from './CampaignText';
import {useSyncExternalStore} from 'react';
import {View} from 'react-native';
import {audioTrack,audioMuted,subscribeAudio} from './audio';
const tracks:Record<string,{title:string;artist:string}>={
 'track-chill-wave':{title:'Chill Wave',artist:'Kevin MacLeod'},
 'track-pixelland':{title:'Pixelland',artist:'Kevin MacLeod'},
 'track-funky-house':{title:'Funky House',artist:'Of Far Different Nature'},
 'track-local-forecast':{title:'Local Forecast - Elevator',artist:'Kevin MacLeod'},
 'track-electrodoodle':{title:'Electrodoodle',artist:'Kevin MacLeod'},
 'track-hep-cats':{title:'Hep Cats',artist:'Kevin MacLeod'},
 'track-midnight-drive':{title:'Midnight Drive',artist:'congusbongus'},
 'track-funkorama':{title:'Funkorama',artist:'Kevin MacLeod'},
 'track-neon-laser-horizon':{title:'Neon Laser Horizon',artist:'Kevin MacLeod'},
 'track-werq':{title:'Werq',artist:'Kevin MacLeod'},
 'track-cipher':{title:'Cipher',artist:'Kevin MacLeod'},
};
export default function NowPlaying(){
 const id=useSyncExternalStore(subscribeAudio,audioTrack,audioTrack);
 const muted=useSyncExternalStore(subscribeAudio,audioMuted,audioMuted);
 const track=id?tracks[id]:null;if(!track)return null;
 return <View pointerEvents="none" accessible accessibilityLabel={`${muted?'Music muted':'Now playing'}: ${track.title}, ${track.artist}`} style={{flexShrink:1,maxWidth:210,minWidth:0,marginLeft:8,paddingHorizontal:10,paddingVertical:5,borderRadius:12,borderWidth:1,borderColor:'#b6a4c3',backgroundColor:'#fff8fff0'}}>
  <Text style={{fontSize:9,fontWeight:'700',color:'#866491'}}>{muted?'MUSIC MUTED':'♪ NOW PLAYING'}</Text>
  <Text numberOfLines={1} style={{fontSize:12,fontWeight:'800',color:'#3f2a4e'}}>{track.title}</Text>
  <Text numberOfLines={1} style={{fontSize:10,color:'#786780'}}>{track.artist}</Text>
 </View>;
}
