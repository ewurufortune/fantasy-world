import Text from './CampaignText';
import {Image,Pressable,StyleSheet,View,useWindowDimensions} from 'react-native';
import {LinearGradient} from './RoundedLinearGradient';
import type {Career} from './career';
import {firstReleaseQuest} from './quests.mjs';
const unchecked=require('../assets/ui/quests/unchecked.webp');
const checked=require('../assets/ui/quests/checked.webp');
export default function QuestTracker({career,top=120,collapsed,onToggle}:{career:Career;top?:number;collapsed:boolean;onToggle:()=>void}){
 const quest=firstReleaseQuest(career),{width}=useWindowDimensions();
 const compact=collapsed;
 return <View pointerEvents="box-none" style={{position:'absolute',top,left:12,width:Math.min(230,width-24),zIndex:30}}>
  <View style={styles.card}>
   <Pressable accessibilityRole="button" accessibilityLabel={`${quest.title}. ${quest.completed} of ${quest.total} complete. ${compact?'Expand':'Collapse'} quest reminder`} accessibilityState={{expanded:!compact}} onPress={onToggle} style={{minHeight:44}}>
    <LinearGradient colors={['#fff','#eadefc','#9d75cc','#ceaff2']} locations={[0,.43,.49,1]} style={styles.header}>
     <Image source={quest.next?unchecked:checked} style={{width:25,height:25}}/>
     <Text numberOfLines={1} style={styles.title}>{quest.title}</Text>
     <Text style={styles.count}>{quest.completed}/{quest.total}</Text>
     <View style={[styles.chevron,{transform:[{rotate:compact?'45deg':'225deg'}]}]}/>
    </LinearGradient>
   </Pressable>
   {compact?<Text numberOfLines={2} style={styles.hint}>{quest.next?.label??'Complete — your music is out!'}</Text>:<View style={{padding:9,gap:5}}>
    {quest.steps.map(step=><View key={step.id} accessible accessibilityLabel={`${step.label}: ${step.done?'complete':step===quest.next?'current objective':'not completed'}`} style={{flexDirection:'row',alignItems:'center',gap:7,minHeight:28}}>
     <Image source={step.done?checked:unchecked} style={{width:27,height:27}}/>
     <Text style={{flex:1,fontSize:12,lineHeight:16,color:step.done?'#807189':'#3e294e',fontWeight:step===quest.next?'800':'500',textDecorationLine:step.done?'line-through':'none'}}>{step.label}</Text>
    </View>)}
    <View style={{height:1,backgroundColor:'#dacde5',marginVertical:3}}/>
    <Text accessibilityLiveRegion="polite" style={{fontSize:11,lineHeight:15,color:'#685674'}}>{quest.next?.hint??'Your first release is out. Explore the city and build your career.'}</Text>
   </View>}
  </View>
 </View>;
}
const styles=StyleSheet.create({
 card:{borderRadius:15,borderWidth:1.5,borderColor:'#564161',backgroundColor:'rgba(255,251,255,0.96)',overflow:'hidden',shadowColor:'#23142e',shadowOffset:{width:0,height:3},shadowRadius:5,shadowOpacity:.22,elevation:4},
 header:{minHeight:44,flexDirection:'row',alignItems:'center',paddingHorizontal:8,gap:6},
 title:{flex:1,fontSize:12,fontWeight:'900',color:'#33203e'},
 count:{fontSize:11,fontWeight:'800',color:'#483255'},
 chevron:{width:7,height:7,borderRightWidth:2,borderBottomWidth:2,borderColor:'#503360',marginLeft:3,marginRight:3},
 hint:{fontSize:11,lineHeight:15,color:'#685674',paddingHorizontal:10,paddingVertical:7},
});
