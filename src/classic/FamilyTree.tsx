import {Pressable,ScrollView,StyleSheet,View} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {Ionicons} from '@expo/vector-icons';
import {Modal} from './NoticeModal';
import Text from '../CampaignText';
import {tapHaptic} from '../haptics';
import {Avatar} from './ep1/kit';
import {F} from './vice/theme';
import * as Family from '../../strategy/classic-family.js';

// Anyone's family tree (strategy/classic-family.js): parents above, the person with their spouse and their brothers and
// sisters in the middle, children and grandchildren below. Opened from a person's card wherever you meet them, and from
// a place's ruler.
const FM:any=Family;
type P={name:string;madeUp?:boolean};

export function FamilyTree({visible,name,title,onClose}:{visible:boolean;name:string;title?:string;onClose:()=>void}){
 const insets=useSafeAreaInsets(),tree=visible?FM.familyOf(name):null;
 return <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
  {tree?<View style={{flex:1,backgroundColor:'#EFE5CF'}}>
   <View style={[s.head,{paddingTop:16}]}>
    <View style={{flex:1}}><Text style={s.kicker}>FAMILY TREE</Text><Text style={s.title}>{name}</Text></View>
    <Pressable accessibilityRole="button" accessibilityLabel="Close" hitSlop={12} onPress={()=>{tapHaptic();onClose();}} style={s.close}><Ionicons name="close" size={20} color="#24180F"/></Pressable>
   </View>
   <ScrollView contentContainerStyle={{padding:18,gap:14,paddingBottom:insets.bottom+28}}>
    <Gen label="PARENTS" people={tree.parents}/>
    {tree.parents.length?<Stem/>:null}
    <View style={s.row}>
     <Card p={{name}} role={title} me/>
     {tree.spouse.map((p:P)=><Card key={p.name} p={p} role="Spouse"/>)}
    </View>
    <Gen label="BROTHERS AND SISTERS" people={tree.siblings} small/>
    {tree.children.length?<Stem/>:null}
    <Gen label="CHILDREN" people={tree.children}/>
    {tree.grandchildren.length?<Stem/>:null}
    <Gen label="GRANDCHILDREN" people={tree.grandchildren}/>
    <Gen label="RAISED BY" people={tree.raisedBy} small/>
    <Gen label="RAISED" people={tree.raised} small/>
    {!tree.size?<Text style={s.note}>No family that anyone in the Realms knows of.</Text>:null}
   </ScrollView>
  </View>:null}
 </Modal>;
}

function Gen({label,people,small}:{label:string;people:P[];small?:boolean}){
 if(!people.length)return null;
 return <View style={{gap:8}}><Text style={s.label}>{label}</Text><View style={s.row}>{people.map(p=><Card key={p.name} p={p} small={small}/>)}</View></View>;
}
function Stem(){return <View style={s.stem}/>;}
function Card({p,role,me,small}:{p:P;role?:string;me?:boolean;small?:boolean}){
 return <View style={[s.card,me&&s.cardMe,small&&{width:92}]}>
  <Avatar name={p.name} size={me?60:small?38:46}/>
  <Text style={s.name} numberOfLines={2}>{p.name}</Text>
  {role?<Text style={s.role} numberOfLines={3}>{role}</Text>:null}
 </View>;
}

const s=StyleSheet.create({
 head:{flexDirection:'row',alignItems:'center',paddingHorizontal:18,paddingBottom:10,gap:12},
 kicker:{fontSize:10,fontFamily:F.caps,letterSpacing:1.2,color:'#6B5A45'},
 title:{fontSize:24,fontFamily:F.display,color:'#24180F'},
 close:{width:34,height:34,borderRadius:17,backgroundColor:'#24180F22',alignItems:'center',justifyContent:'center'},
 label:{fontSize:10,fontFamily:F.caps,letterSpacing:1.2,color:'#6B5A45',textAlign:'center'},
 row:{flexDirection:'row',flexWrap:'wrap',justifyContent:'center',gap:10},
 stem:{alignSelf:'center',width:2,height:16,backgroundColor:'#C9A24A'},
 card:{width:104,alignItems:'center',gap:4,padding:10,borderRadius:16,backgroundColor:'#FBF5E6',borderWidth:1,borderColor:'#DCCDAA'},
 cardMe:{width:150,borderColor:'#C9A24A',borderWidth:2},
 name:{fontSize:13,fontFamily:F.caps,color:'#24180F',textAlign:'center'},
 role:{fontSize:11,lineHeight:14,fontFamily:F.body,color:'#6B5A45',textAlign:'center'},
 note:{fontSize:13,lineHeight:19,fontFamily:F.body,color:'#6B5A45',textAlign:'center',fontStyle:'italic'},
});
