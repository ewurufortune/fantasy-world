import Text from './CampaignText';
import TextInput from './LocalizedTextInput';
import {formatFunds} from './strategy/currency.mjs';
import {useFonts} from 'expo-font';
import {clothingArt,makeupArt,skincareArt,productLayouts} from './product-line-art';
import {bottleArt,capArt} from './brand-art';
import {useState} from 'react';
import {View,Pressable,Image,ScrollView} from 'react-native';
import {LinearGradient} from './RoundedLinearGradient';
const labelFonts={BrandLuxury:require('../assets/fonts/branding/Italiana-Regular.ttf'),BrandBold:require('../assets/fonts/branding/BebasNeue-Regular.ttf'),BrandSignature:require('../assets/fonts/branding/Allura-Regular.ttf')};
const labelFamilies=['BrandLuxury','BrandBold','BrandSignature'];
export const defaultDesign={color:'#9c65d5',accent:'#f2c66d',shape:0,label:''};
const colors=['#9c65d5','#f1a8c4','#252838','#ece3ce','#36a3a0','#a52d47'];
const productCategory=(type:string)=>type==='Clothing'?'clothing':type==='Makeup'?'makeup':type==='Skincare'?'skincare':null;
const productArt={clothing:clothingArt,makeup:makeupArt,skincare:skincareArt};
export function ProductPreview({type,design=defaultDesign,name,compact=false,hero=false,displayHeight}:{type:string;design?:any;name:string;compact?:boolean;hero?:boolean;displayHeight?:number}){
 const [fontsReady]=useFonts(labelFonts);
 const d={...defaultDesign,...design};
 const fontIndex=Math.min(2,Math.max(0,d.typography||0));
 const labelFamily=fontsReady?labelFamilies[fontIndex]:undefined;
 const [size,setSize]=useState({width:300,height:360});
 const category=productCategory(type),bottle=!category;
 const productShape=Math.min(5,Math.max(0,d.productShape||0));
 const layout=category?productLayouts[category][productShape]:null;
 const shortLabel=(layout?.labelHeight??64)<30;
 const labelStyle=shortLabel?1:d.labelStyle??(category==='clothing'||category==='makeup'?1:0);
 const scale=Math.min(size.width/300,size.height/360);
 const body=Math.min(5,Math.max(0,d.bottleShape||0)),cap=Math.min(5,Math.max(0,d.capShape||0));
 const colorIndex=Math.max(0,colors.indexOf(d.color)),capIndex=Math.max(0,['#d4ae65','#c9cad6','#d58e94','#18141b'].indexOf(d.capColor));
 const labelWidth=layout?.labelWidth??[104,98,96,90,78,90][body],labelTop=layout?.labelTop??[185,175,170,174,180,157][body];
 return <View onLayout={e=>setSize(e.nativeEvent.layout)} style={{height:compact?76:hero?undefined:displayHeight??300,flex:hero?1:undefined,width:'100%',minHeight:hero?180:undefined,borderRadius:20,overflow:'hidden',backgroundColor:'#eee4f2',alignItems:'center',justifyContent:'center'}}>
 <LinearGradient colors={['#fcf5ed','#e5d6ef','#b9a6c9']} style={{position:'absolute',inset:0,alignItems:'center',justifyContent:'center'}}>
 <View style={{width:300,height:360,transform:[{scale}]}}>
 <View style={{position:'absolute',bottom:17,left:45,width:210,height:28,borderRadius:105,backgroundColor:'#5e416033',transform:[{scaleY:.45}]}}/>
 <Image source={category?productArt[category][productShape][colorIndex]:bottleArt[body][colorIndex]} resizeMode="contain" style={{position:'absolute',width:300,height:360}}/>
 <View style={{position:'absolute',top:labelTop,left:layout?.labelLeft??(300-labelWidth)/2,width:labelWidth,height:layout?.labelHeight??64,paddingHorizontal:8,paddingVertical:shortLabel?0:6,overflow:'hidden',alignItems:'center',justifyContent:'center',borderRadius:labelStyle===2?42:2,borderWidth:labelStyle===1?0:1,borderColor:d.accent,backgroundColor:labelStyle===1?'transparent':labelStyle===2?'#251a2bee':'#fffcf1f2'}}>
 {d.monogram&&!shortLabel?<Text numberOfLines={1} style={{fontFamily:labelFamily,fontSize:18,lineHeight:20,fontWeight:'400',color:d.accent}}>{(d.label||name||'P').trim().slice(0,1).toUpperCase()}</Text>:null}
 <Text numberOfLines={fontIndex===2||d.monogram||shortLabel?1:2} adjustsFontSizeToFit minimumFontScale={.45} ellipsizeMode="tail" style={{width:labelWidth-16,maxHeight:d.monogram?26:36,fontFamily:labelFamily,fontWeight:'400',fontSize:shortLabel?9:fontIndex===2?21:fontIndex===1?18:16,lineHeight:shortLabel?12:fontIndex===2?24:18,textAlign:'center',letterSpacing:fontIndex===2?0:fontIndex===1?.8:.5,includeFontPadding:false,color:labelStyle===2?'#fff5e6':d.inkColor||'#342038'}}>{d.label||name||'YOUR LABEL'}</Text>
 {!shortLabel?<View style={{width:24,height:1,backgroundColor:d.accent,marginTop:3}}/>:null}
 </View>
 {bottle?<Image source={capArt[cap][capIndex]} resizeMode="contain" style={{position:'absolute',width:300,height:360}}/>:null}
 </View></LinearGradient>
 </View>;
}
export default function ProductDesigner({type,name,value,onChange,productionCost,unitPrice,format=formatFunds}:{type:string;name:string;value:any;onChange:(v:any)=>void;productionCost:number;unitPrice:number;format?:(n:number)=>string}){
 const [fontsReady]=useFonts(labelFonts);
 const [tab,setTab]=useState(productCategory(type)?'Design':'Bottle');
 const d={...defaultDesign,...value},category=productCategory(type),bottle=!category;
 const options=(items:string[],key:string)=><View style={{flexDirection:'row',gap:8}}>{items.map((label,i)=><Pressable key={label} accessibilityRole="radio" accessibilityState={{checked:(d[key]??(key==='labelStyle'&&(category==='clothing'||category==='makeup')?1:0))===i}} onPress={()=>onChange({...d,[key]:i})} style={{flex:1,padding:12,borderRadius:14,backgroundColor:(d[key]??(key==='labelStyle'&&(category==='clothing'||category==='makeup')?1:0))===i?'#e9cdef':'#f2ebf3',borderWidth:1,borderColor:(d[key]??(key==='labelStyle'&&(category==='clothing'||category==='makeup')?1:0))===i?'#8d5897':'#e6d9e9'}}><Text style={{color:'#553663',textAlign:'center',fontWeight:'700'}}>{label}</Text></Pressable>)}</View>;
 return <View style={{flex:1,gap:10}}>
 <View style={{flexDirection:'row',justifyContent:'space-between',paddingVertical:6}}><Text style={{color:'#553663',fontWeight:'700'}}>Make · {format(productionCost)}</Text><Text style={{color:'#553663',fontWeight:'700'}}>Sell · {format(unitPrice)} each</Text></View><ProductPreview type={type} name={name} design={d} hero/>
 <View style={{flexDirection:'row',gap:5}}>{[...(category?['Design']:['Bottle','Cap']),'Color','Label','Type'].map(t=><Pressable key={t} onPress={()=>setTab(t)} accessibilityRole="tab" accessibilityState={{selected:tab===t}} style={{flex:1,paddingVertical:12,borderRadius:14,backgroundColor:tab===t?'#553663':'#f0e5f4'}}><Text style={{textAlign:'center',fontWeight:'800',color:tab===t?'#fff':'#785883'}}>{t}</Text></Pressable>)}</View>
 <View style={{minHeight:114,flexShrink:0,justifyContent:'center',gap:10}}>
 {tab==='Design'&&category?<ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{gap:8}}>{productLayouts[category].map((item,i)=><Pressable key={item.name} accessibilityRole="radio" accessibilityState={{checked:(d.productShape||0)===i}} onPress={()=>onChange({...d,productShape:i})} style={{width:90,borderRadius:12,borderWidth:2,borderColor:(d.productShape||0)===i?'#86549b':'#e5d9ec',alignItems:'center'}}><Image source={productArt[category][i][Math.max(0,colors.indexOf(d.color))]} style={{width:84,height:82}}/><Text translate={false} numberOfLines={1} style={{fontSize:10,color:'#553663'}}>{item.name}</Text></Pressable>)}</ScrollView>:null}
 {tab==='Bottle'?<ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{gap:8}}>{['Signature','Round','Faceted','Heart','Column','Fan'].map((label,i)=><Pressable key={label} accessibilityRole="radio" accessibilityState={{checked:(d.bottleShape||0)===i}} onPress={()=>onChange({...d,bottleShape:i})} style={{width:78,borderRadius:12,borderWidth:2,borderColor:(d.bottleShape||0)===i?'#86549b':'#e5d9ec',alignItems:'center'}}><Image source={bottleArt[i][Math.max(0,colors.indexOf(d.color))]} style={{width:72,height:82}}/><Text style={{fontSize:11,color:'#553663'}}>{label}</Text></Pressable>)}</ScrollView>:null}
 {tab==='Cap'?<><ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{gap:8}}>{['Crown','Crystal','Pearl','Bow','Block','Rose'].map((label,i)=><Pressable key={label} accessibilityRole="radio" accessibilityState={{checked:(d.capShape||0)===i}} onPress={()=>onChange({...d,capShape:i})} style={{width:66,height:64,overflow:'hidden',borderRadius:12,borderWidth:2,borderColor:(d.capShape||0)===i?'#86549b':'#e5d9ec',alignItems:'center'}}><Image source={capArt[i][0]} style={{position:'absolute',width:150,height:180,top:-18}}/><Text style={{position:'absolute',bottom:2,fontSize:10,color:'#553663'}}>{label}</Text></Pressable>)}</ScrollView><View style={{flexDirection:'row',gap:12,justifyContent:'center'}}>{['#d4ae65','#c9cad6','#d58e94','#18141b'].map(capColor=><Pressable key={capColor} accessibilityLabel={`Cap finish ${capColor}`} onPress={()=>onChange({...d,capColor})} style={{width:30,height:30,borderRadius:15,backgroundColor:capColor,borderWidth:2,borderColor:d.capColor===capColor?'#553663':'#ccc'}}/>)}</View></>:null}
 {tab==='Color'?<ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{alignItems:'center',gap:12,paddingHorizontal:4}}>{colors.map(color=><Pressable key={color} accessibilityRole="radio" accessibilityLabel={`Product color ${color}`} accessibilityState={{checked:d.color===color}} onPress={()=>onChange({...d,color})} style={{width:42,height:42,borderRadius:21,backgroundColor:color,borderWidth:d.color===color?4:1,borderColor:d.color===color?'#553663':'#ccc'}}/>)}</ScrollView>:null}



 {tab==='Type'?<><View style={{flexDirection:'row',justifyContent:'center',gap:12}}>{['#342038','#fff5e6','#d4ae65','#d58e94'].map(inkColor=><Pressable key={inkColor} accessibilityLabel={`Branding ink ${inkColor}`} onPress={()=>onChange({...d,inkColor})} style={{width:26,height:26,borderRadius:13,backgroundColor:inkColor,borderWidth:2,borderColor:d.inkColor===inkColor?'#86549b':'#ccc'}}/>)}</View><View style={{flexDirection:'row',gap:8}}>{['Luxury','Bold','Signature'].map((title,i)=><Pressable key={title} accessibilityRole="radio" accessibilityState={{checked:(d.typography||0)===i}} onPress={()=>onChange({...d,typography:i})} style={{flex:1,paddingVertical:10,borderRadius:12,borderWidth:1,borderColor:(d.typography||0)===i?'#86549b':'#e5d9ec',backgroundColor:(d.typography||0)===i?'#e9cdef':'#f2ebf3'}}><Text style={{fontFamily:fontsReady?labelFamilies[i]:undefined,fontSize:i===2?24:20,textAlign:'center',color:'#553663'}}>{title}</Text></Pressable>)}</View><Pressable accessibilityRole="switch" accessibilityState={{checked:!!d.monogram}} onPress={()=>onChange({...d,monogram:!d.monogram})} style={{padding:10}}><Text style={{textAlign:'center',color:'#553663'}}>Monogram {d.monogram?'on':'off'}</Text></Pressable></>:null}
 {tab==='Label'?<><TextInput accessibilityLabel="Label text" placeholder={name} maxLength={24} value={d.label} onChangeText={label=>onChange({...d,label})} style={{padding:10,borderWidth:1,borderColor:'#d5bddf',borderRadius:12,color:'#553663'}}/>{options(category==='clothing'?['Patch','Print','Badge']:['Ivory','Lettering','Dark seal'],'labelStyle')}</>:null}
 </View></View>;
}
