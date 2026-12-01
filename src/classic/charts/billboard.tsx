import {useEffect,useState} from 'react';
import {Pressable,StyleSheet,View} from 'react-native';
import Text from '../../CampaignText';
import {loadSettings} from '../../strategy/settings-store';

// The in-game Billboard app's look (see Hot100 in MusicBusiness.tsx), shared by the chart moments
// so the reveal, chart run and first-week tracker read as pages of the same app.
export const BB={ink:'#080808',cell:'#141414',bar:'#101010',blue:'#164bee',green:'#00bd78',red:'#ef414a',grey:'#999',line:'#ddd',mine:'#eff7ff',soft:'#eef2fc',muted:'#555',modernIssue:'#00ed9b',modernLine:'#ededed'};

export function useBillboardStyle(){
 const [style,setStyle]=useState<'classic'|'modern'>('classic');
 useEffect(()=>{let active=true;loadSettings().then(s=>{if(active)setStyle(s.billboardStyle);}).catch(()=>{});return()=>{active=false;};},[]);
 return style;
}

export const MOVE_ARROW:Record<string,string>={up:'↑',down:'↓',same:'—',new:'NEW',reentry:'RE-ENTRY'};
export const moveColor=(m:string)=>m==='down'?BB.red:m==='same'?BB.grey:BB.green;

// Black masthead with the lowercase wordmark; `right` sits on the far side.
export function Masthead({modern,right,left}:{modern?:boolean;right?:React.ReactNode;left?:React.ReactNode}){
 return <View style={[b.masthead,modern&&b.mastheadModern]}>
  {left}
  <Text style={[b.brand,modern&&{color:BB.ink,fontSize:30}]}>billboard</Text>
  <View style={{flex:1,alignItems:'flex-end'}}>{right}</View>
 </View>;
}

// Big chart title over the thick black rule.
export function Banner({title,right,small}:{title:string;right?:React.ReactNode;small?:boolean}){
 return <View style={b.banner}><Text accessibilityRole="header" numberOfLines={1} adjustsFontSizeToFit style={[b.hot,small&&{fontSize:30}]}>{title}</Text>{right}</View>;
}

// Blue issue strip (green in the modern style).
export function IssueBar({left,right,modern}:{left:string;right?:string;modern?:boolean}){
 return <View style={[b.issue,modern&&{backgroundColor:BB.modernIssue,paddingVertical:11}]}><Text style={[b.issueText,modern&&{color:'#081b13'}]}>{left}</Text>{right?<Text style={[b.issueText,modern&&{color:'#081b13'}]}>{right}</Text>:null}</View>;
}

export function BBButton({label,onPress,primary,style}:{label:string;onPress:()=>void;primary?:boolean;style?:any}){
 return <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={({pressed})=>[{flex:1,opacity:pressed?.75:1},style]}>
  <View style={[b.btn,primary?{backgroundColor:BB.ink}:{borderWidth:2,borderColor:BB.ink,backgroundColor:'#fff'}]}><Text style={[b.btnText,{color:primary?'#fff':BB.ink}]}>{label}</Text></View>
 </Pressable>;
}

export const b=StyleSheet.create({
 masthead:{backgroundColor:BB.ink,paddingHorizontal:14,paddingVertical:7,flexDirection:'row',alignItems:'center',gap:8},
 mastheadModern:{backgroundColor:'#fff',paddingVertical:12,borderBottomWidth:1,borderColor:'#eee'},
 brand:{fontSize:27,fontWeight:'900',letterSpacing:-2,color:'white'},
 banner:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',gap:8,padding:12,borderBottomWidth:5,borderColor:'#111',backgroundColor:'#fff'},
 hot:{flexShrink:1,fontSize:38,fontWeight:'900',letterSpacing:-1.7,color:BB.ink},
 issue:{backgroundColor:BB.blue,padding:9,flexDirection:'row',justifyContent:'space-between'},
 issueText:{fontSize:9,fontWeight:'800',color:'white',letterSpacing:.4},
 columns:{flexDirection:'row',alignItems:'center',paddingVertical:7,paddingLeft:10,backgroundColor:BB.bar},
 colLabel:{width:36,fontSize:8,textAlign:'center',fontWeight:'800',color:'white'},
 btn:{height:48,borderRadius:4,alignItems:'center',justifyContent:'center'},
 btnText:{fontWeight:'900',fontSize:15,letterSpacing:.2},
 kicker:{fontSize:9,fontWeight:'900',letterSpacing:1.4,color:BB.muted},
});
