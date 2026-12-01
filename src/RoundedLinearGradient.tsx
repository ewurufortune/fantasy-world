import {LinearGradient as ExpoLinearGradient,type LinearGradientProps} from 'expo-linear-gradient';
import {StyleSheet} from 'react-native';
// React Native only rounds a view's own drawing (the gradient) when it clips, so a
// bordered or recycled gradient can paint square corners behind its rounded border.
const radiusKeys=['borderRadius','borderTopLeftRadius','borderTopRightRadius','borderBottomLeftRadius','borderBottomRightRadius','borderTopStartRadius','borderTopEndRadius','borderBottomStartRadius','borderBottomEndRadius'] as const;
export function LinearGradient({style,...props}:LinearGradientProps){
 const flat:any=StyleSheet.flatten(style)||{};
 const clip=flat.overflow==null&&radiusKeys.some(key=>flat[key]);
 return <ExpoLinearGradient {...props} style={clip?[style,{overflow:'hidden'}]:style}/>;
}
