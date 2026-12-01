import {ActivityIndicator,Modal,ScrollView,View} from 'react-native';
import {InsetView} from './SafeInsets';
import Text from './CampaignText';
import {ViceBackdrop,ViceButton as GameButton,VM} from './ViceMenu';
import {OFFERED_LANGUAGES} from './localization/index.mjs';
export default function FirstLanguage({busy,error,onChoose}:{busy:boolean;error:string;onChoose:(language:string)=>void}){
 return <ViceBackdrop><Modal visible transparent animationType="fade" onRequestClose={()=>{}}><InsetView style={{flex:1,backgroundColor:'rgba(16,17,19,.45)',justifyContent:'center',padding:24}}><ScrollView style={{flexGrow:0,borderRadius:24,backgroundColor:VM.velvet,borderWidth:1,borderColor:VM.edge}} contentContainerStyle={{padding:24,gap:18}}>
 <Text translate={false} style={{fontSize:24,fontWeight:'800',color:VM.moon,textAlign:'center'}}>Choose your language</Text>
 <Text translate={false} style={{fontSize:15,color:VM.mute,textAlign:'center'}}>Escolha seu idioma · Choisissez votre langue</Text>
 {OFFERED_LANGUAGES.map(l=><GameButton key={l.id} label={l.label} disabled={busy} onPress={()=>onChoose(l.id)}/>)}
 {busy?<ActivityIndicator color={VM.pink}/>:null}{error?<Text accessibilityRole="alert" style={{color:'#FF8A7E'}}>{error}</Text>:null}
 </ScrollView></InsetView></Modal></ViceBackdrop>;
}
