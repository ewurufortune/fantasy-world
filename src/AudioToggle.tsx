import Text from './CampaignText';
import {useSyncExternalStore} from 'react';
import {Pressable} from 'react-native';
import {audioMuted,subscribeAudio,toggleAudio} from './audio';
import {t} from './localization/index.mjs';
import {useLanguage} from './localization/useLanguage';
export default function AudioToggle(){useLanguage();const muted=useSyncExternalStore(subscribeAudio,audioMuted,audioMuted);return <Pressable accessibilityRole="button" accessibilityLabel={t(muted?'Turn sound on':'Mute sound')} hitSlop={8} onPress={toggleAudio} style={({pressed})=>({width:36,height:36,borderRadius:18,borderWidth:1,borderColor:'#897295',backgroundColor:'#f0e5fa',alignItems:'center',justifyContent:'center',opacity:pressed?.7:1})}><Text style={{fontSize:18}}>{muted?'🔇':'🔊'}</Text></Pressable>;}
