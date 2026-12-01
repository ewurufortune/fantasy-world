import {StyleSheet,View} from 'react-native';
import {LinearGradient} from 'expo-linear-gradient';

/** Where the water comes up to on someone standing or swimming in it, as a fraction of the character's 1238-unit box
 * from the top: a little under the shoulders, so the head, shoulders and a stroking arm stay above it. */
export const WATER_LINE=.43;

/** The water a swimming scene's people are in (Streamer Life's swimming activity, src/classic/stream-activities.mjs).
 * Drawn in front of everyone in the scene, from the waterline down past the bottom of the room, so whoever is in the
 * pool is in it up to the chest instead of standing on the deck. The camera sits at water level, so the far water and
 * the near water meet at one line. `top` is the waterline in stage pixels; it spans well past the room's sides and
 * bottom because story scenes zoom past them. */
export function SceneWater({top,x,scale,zIndex}:{top:number;x:number;scale:number;zIndex:number}){
 const w=1920*scale;
 return <View pointerEvents="none" style={{position:'absolute',zIndex,left:-w,width:3*w,top,height:1080*2*scale}}>
  <LinearGradient colors={['rgba(112,208,226,0.9)','rgba(56,168,202,0.95)','rgba(30,128,168,0.985)','rgba(22,104,146,1)']} locations={[0,.05,.14,.28]} style={StyleSheet.absoluteFill}/>
  {/* The surface: a bright edge and the glints just under it. */}
  <View style={{position:'absolute',left:0,right:0,top:0,height:Math.max(1,3*scale),backgroundColor:'rgba(236,250,255,0.7)'}}/>
  <View style={{position:'absolute',left:0,right:0,top:3*scale,height:22*scale,backgroundColor:'rgba(255,255,255,0.12)'}}/>
  {/* The splash round whoever is swimming. */}
  {FOAM.map(([dx,dy,rw,rh,o],k)=><View key={'f'+k} style={{position:'absolute',left:w+(x+dx-rw/2)*scale,top:(dy-rh/2)*scale,width:rw*scale,height:rh*scale,borderRadius:rw*scale,backgroundColor:`rgba(255,255,255,${o})`}}/>)}
  {GLINTS.map(([x,y,len],k)=><View key={k} style={{position:'absolute',left:w+x*scale,top:y*scale,width:len*scale,height:Math.max(1,4*scale),borderRadius:4*scale,backgroundColor:'rgba(255,255,255,0.42)'}}/>)}
 </View>;
}
// Foam at the waterline round the swimmer: [x from their middle, y, width, height, opacity] in stage pixels.
const FOAM:[number,number,number,number,number][]=[[-170,3,150,16,.32],[150,5,180,18,.3],[-10,2,110,10,.45]];
// Short highlights on the water across the room: [x, depth below the waterline, length] in stage pixels.
const GLINTS:[number,number,number][]=[[60,48,150],[330,84,90],[520,40,120],[760,120,170],[980,62,110],[1180,96,140],[1420,46,120],[1640,130,160],[1810,70,90],[140,170,120],[620,210,150],[1080,190,120],[1500,230,140],[-260,90,180],[2040,110,160]];
