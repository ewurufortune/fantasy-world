import type {ReactNode} from 'react';
import {StyleSheet,View} from 'react-native';
import Text from '../CampaignText';
import {s as base} from './ui';
import {F,V} from './vice/theme';

// The shared Classic styles (./ui `s`) redrawn in Fantasy World's parchment look, for the screens off the name card
// (StarScreens, LoveScreens, DramaScreens): vellum cards with a raised lip, iron-gall ink, Cinzel headings.
export const s={...base,...StyleSheet.create({
 heading:{fontFamily:F.display,fontSize:18,lineHeight:24,color:V.moon},
 body:{fontFamily:F.body,fontSize:14.5,lineHeight:21,color:V.chrome},
 caption:{fontFamily:F.body,fontSize:12.5,color:V.chrome,lineHeight:17},
 listCard:{flexDirection:'row',alignItems:'center',padding:12,gap:10,backgroundColor:V.velvet,borderWidth:1,borderColor:V.paperEdge,borderBottomWidth:3,borderBottomColor:V.lip,borderRadius:14},
 cardTitle:{fontFamily:F.caps,fontSize:15,color:V.moon,lineHeight:20},
 chevron:{fontSize:24,color:V.dim},
 profile:{flexDirection:'row',gap:12,padding:14,borderRadius:16,backgroundColor:V.velvet,borderWidth:1.5,borderColor:'#C9A14A',alignItems:'center'},
 statValue:{fontFamily:F.heavy,fontSize:13,color:V.accentDeep},
 bar:{height:7,backgroundColor:V.water,borderRadius:4,overflow:'hidden',borderWidth:1,borderColor:V.paperEdge},
 barFill:{height:7,backgroundColor:V.cyan,borderRadius:3},
 input:{borderWidth:1,borderColor:V.paperEdge,borderRadius:12,paddingHorizontal:12,paddingVertical:9,backgroundColor:V.plush,color:V.moon,fontSize:14,fontFamily:F.body},
 result:{marginHorizontal:12,marginBottom:6,padding:10,borderRadius:12,backgroundColor:V.plush,borderWidth:1,borderColor:'#C9A14A',gap:2},
 resultTitle:{fontFamily:F.caps,fontSize:13.5,color:V.moon},
 resultBody:{fontFamily:F.body,fontSize:13,lineHeight:18,color:V.chrome},
 errorText:{fontFamily:F.semi,color:V.pink,fontSize:12.5},
})};

/** A titled group of cards, with its heading in Cinzel. */
export function Section({title,children,right}:{title:string;children:ReactNode;right?:ReactNode}){return <View style={{gap:7}}><View style={[s.row,{justifyContent:'space-between'}]}><Text style={s.heading}>{title}</Text>{right}</View>{children}</View>;}
