import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { bodyParts, bodyPartLayout } from './body-parts.mjs';
export type BodyPart = (typeof bodyParts)[number];
export default function BodyPartPicker({onSelect, selected}: {onSelect:(part:BodyPart)=>void; selected?:string}) {
  const [size,setSize]=useState({width:0,height:0});
  return <View pointerEvents="box-none" style={StyleSheet.absoluteFill}
    onLayout={event=>setSize(event.nativeEvent.layout)}>
    {size.width>0 && bodyParts.map(part=><Pressable key={part.id}
      accessibilityRole="button" accessibilityLabel={`Edit ${part.label.toLowerCase()}`}
      accessibilityState={{selected:selected===part.id}}
      onPress={()=>onSelect(part)}
      style={({pressed})=>[styles.part,bodyPartLayout(size.width,size.height,part.box),
        pressed && styles.pressed]} />)}
  </View>;
}
const styles=StyleSheet.create({part:{position:'absolute',borderRadius:8},pressed:{backgroundColor:'#fa7dac44',borderColor:'#fa7dac',borderWidth:1}});
