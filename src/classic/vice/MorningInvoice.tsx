import {Pressable,ScrollView,StyleSheet,View} from 'react-native';
import Text from '../../CampaignText';
import {usd} from '../ui';
import {F,V} from './theme';
import {ArtSlot,GhostButton,Kicker,Money,Title} from './kit';
import {tapHaptic} from '../../haptics';

// The morning after Next Week: what your ventures paid, as a note from the Iron Bank of Braavos.
// Flat print on Sun Paper, no glow. Only the money is here; stats and the rest wait in each operation's summary.
const NOUN:Record<string,string>={drugs:'product',club:'door',racket:'collection',cars:'cars',gambling:'house',heist:'job',laundering:'wash'};
const DAYS=['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];

/** The operations that paid this week, with each one's take before the crew's cut. */
export function invoiceLines(report:any,game:any){
 const paid=(report?.operations||[]).filter((e:any)=>e.event==='paid'&&e.amount>0);
 const list=game?.ops?.list||[];
 return paid.map((e:any)=>{const op=list.find((o:any)=>o.id===e.id)||{};const keep=Math.max(1,op.keep||100),gross=Math.round(e.amount*100/keep);
  return {id:e.id,name:e.name,kind:op.kind,net:e.amount,gross,crew:(op.crew||[]).map((c:any)=>({name:String(c.name).replace(/ “.*”/,''),amount:Math.round(gross*c.cut/100)}))};});
}
export const hasInvoice=(report:any,game:any)=>invoiceLines(report,game).length>0;

export default function MorningInvoice({report,game,onBank,onGrow}:{report:any;game:any;onBank:()=>void;onGrow:()=>void}){
 const lines=invoiceLines(report,game),total=lines.reduce((t:number,l:any)=>t+l.net,0);
 const day=DAYS[(game.week*3+5)%7];
 const one=lines.length===1?lines[0]:null;
 const rows:[string,string,boolean?][]=lines.flatMap((l:any)=>[[`${l.name} income`,usd(l.gross)],...l.crew.map((c:any)=>[`   ${c.name}`,`−${usd(c.amount)}`,true])]);
 return <View style={{flex:1,backgroundColor:V.paper}}><ScrollView style={{flex:1}} contentContainerStyle={st.page}>
  <Kicker color={V.roof}>{day} · first light</Kicker>
  <Title size={40} color={V.ink} style={{fontFamily:F.display,letterSpacing:0}}>{one?`Last night’s ${NOUN[one.kind]||'job'}`:'Last night'} <Text style={{fontFamily:F.displayItalic}}>came in.</Text></Title>
  <Text style={st.sub}>By first light it is only ink in a steward’s ledger.</Text>
  <ArtSlot optional paper name={one?`day.${one.kind}`:'day.invoice'} style={{height:120,marginTop:4}}/>
  <View style={st.slip}>
   <Text style={st.slipHead}>The Iron Bank of Braavos</Text>
   <Text style={st.slipSub}>Week {game.week} · Note {String(game.week*37+611).padStart(4,'0')} · Paid</Text>
   <View style={{gap:8,marginTop:16}}>{rows.map(([k,val,minus],i)=><View key={i} style={st.row}>
    <Text numberOfLines={1} style={[st.cell,{flex:1},minus&&{color:V.inkSoft}]}>{k}</Text>
    <Text style={[st.cell,minus&&{color:V.inkSoft}]}>{val}</Text>
   </View>)}</View>
   <View style={st.rule}/>
   <View style={[st.row,{alignItems:'flex-end'}]}>
    <View style={{gap:10}}><View style={st.stamp}><Text style={st.stampText}>Paid in gold</Text></View><Text style={st.keep}>Your share</Text></View>
    <Money size={46} color={V.ink}>{usd(total)}</Money>
   </View>
  </View>
 </ScrollView>
 {/* Bank it and Ride out again stay anchored at the foot of the screen, never scrolled away. */}
 <View style={st.foot}>
   <GhostButton paper label="Ride out again" onPress={onGrow} style={{flex:1}}/>
   <Pressable accessibilityRole="button" accessibilityLabel="Bank it" onPress={()=>{tapHaptic();onBank();}} style={({pressed})=>[st.bank,{opacity:pressed?.8:1}]}><Text style={st.bankText}>Bank it</Text></Pressable>
 </View></View>;
}

const st=StyleSheet.create({
 foot:{flexDirection:'row',gap:12,paddingHorizontal:22,paddingTop:10,paddingBottom:14,maxWidth:560,width:'100%',alignSelf:'center'},
 page:{padding:22,paddingTop:28,paddingBottom:20,gap:12,maxWidth:560,width:'100%',alignSelf:'center'},
 sub:{fontFamily:F.body,fontSize:14,color:V.inkSoft},
 slip:{backgroundColor:'#FFFDF8',padding:20,borderRadius:4,borderWidth:1,borderColor:V.paperEdge,transform:[{rotate:'-0.6deg'}],marginTop:6,shadowColor:'#5a4a30',shadowOpacity:.12,shadowRadius:10,shadowOffset:{width:0,height:4},elevation:2},
 slipHead:{fontFamily:F.caps,fontSize:12,letterSpacing:3.5,color:V.ink,textAlign:'center',textTransform:'uppercase'},
 slipSub:{fontFamily:F.receipt,fontSize:10.5,color:V.inkSoft,textAlign:'center',marginTop:4,textTransform:'uppercase'},
 row:{flexDirection:'row',justifyContent:'space-between',gap:10},
 cell:{fontFamily:F.receipt,fontSize:13,color:V.ink,textTransform:'uppercase'},
 rule:{borderBottomWidth:1,borderStyle:'dashed',borderColor:'rgba(27,26,58,.3)',marginVertical:14},
 stamp:{borderWidth:1.5,borderColor:V.roof,borderRadius:4,paddingHorizontal:8,paddingVertical:3,transform:[{rotate:'-8deg'}],alignSelf:'flex-start'},
 stampText:{fontFamily:F.caps,fontSize:10,letterSpacing:2,color:V.roof,textTransform:'uppercase'},
 keep:{fontFamily:F.caps,fontSize:11,letterSpacing:3,color:V.ink,textTransform:'uppercase'},
 bank:{flex:1,height:54,borderRadius:27,backgroundColor:V.ink,alignItems:'center',justifyContent:'center'},
 bankText:{fontFamily:F.caps,fontSize:13,letterSpacing:3.2,color:V.paper,textTransform:'uppercase'},
});
